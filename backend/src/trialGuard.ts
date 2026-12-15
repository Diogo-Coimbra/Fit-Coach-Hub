import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const TRIAL_HASH_PEPPER = 'fit-coach-hub-trial-guard-v1';

export interface TrialIdentifiers {
  email?: string | null;
  googleId?: string | null;
  appleId?: string | null;
}

/**
 * Normaliza o email para evitar contorno de trial com aliases (+1) ou pontos no Gmail.
 */
export function normalizeEmailForTrial(rawEmail: string): string {
  const clean = rawEmail.trim().toLowerCase();
  const atIndex = clean.indexOf('@');
  if (atIndex === -1) return clean;

  let local = clean.slice(0, atIndex);
  let domain = clean.slice(atIndex + 1);

  if (domain === 'googlemail.com') {
    domain = 'gmail.com';
  }

  // Remover sufixo "+alias" (suportado por Gmail, Outlook, iCloud, Proton, etc.)
  const plusIndex = local.indexOf('+');
  if (plusIndex !== -1) {
    local = local.slice(0, plusIndex);
  }

  // No Gmail, os pontos na parte local são ignorados
  if (domain === 'gmail.com') {
    local = local.replace(/\./g, '');
  }

  return `${local}@${domain}`;
}

function sha256(value: string): string {
  return crypto
    .createHash('sha256')
    .update(`${TRIAL_HASH_PEPPER}:${value}`)
    .digest('hex');
}

/**
 * Constrói a lista de hashes irreversíveis (sem PII) para verificação de trial prévio.
 */
export function buildTrialHashes(ids: TrialIdentifiers): string[] {
  const hashes: string[] = [];

  if (ids.email && ids.email.includes('@')) {
    const normalized = normalizeEmailForTrial(ids.email);
    if (normalized && !normalized.endsWith('.local') && !normalized.endsWith('@fit.ai')) {
      hashes.push(sha256(`email:${normalized}`));
    }
  }

  if (ids.googleId) {
    hashes.push(sha256(`google:${ids.googleId.trim()}`));
  }

  if (ids.appleId) {
    hashes.push(sha256(`apple:${ids.appleId.trim()}`));
  }

  return Array.from(new Set(hashes));
}

/**
 * Verifica se algum dos identificadores fornecidos já usufruiu de um período experimental COACH.
 */
export async function hasUsedCoachTrial(
  prisma: PrismaClient,
  ids: TrialIdentifiers
): Promise<boolean> {
  const hashes = buildTrialHashes(ids);
  if (hashes.length === 0) return false;

  const existing = await prisma.trialHistory.findFirst({
    where: {
      identifierHash: { in: hashes },
    },
    select: { id: true },
  });

  return !!existing;
}

/**
 * Regista os hashes anónimos em TrialHistory para impedir repetição do período experimental.
 */
export async function recordCoachTrialUsed(
  prisma: PrismaClient,
  ids: TrialIdentifiers
): Promise<void> {
  const hashes = buildTrialHashes(ids);
  if (hashes.length === 0) return;

  await prisma.trialHistory.createMany({
    data: hashes.map((identifierHash) => ({ identifierHash })),
    skipDuplicates: true,
  });
}
