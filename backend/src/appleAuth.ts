import crypto from 'crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';

const APPLE_JWKS_URL = 'https://appleid.apple.com/auth/keys';
const APPLE_ISSUER = 'https://appleid.apple.com';
const JWKS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 horas

interface AppleJwk {
  kty: string;
  kid: string;
  use: string;
  alg: string;
  n: string;
  e: string;
}

interface AppleJwksResponse {
  keys: AppleJwk[];
}

export interface VerifiedAppleToken {
  sub: string;
  email?: string;
  emailVerified?: boolean;
  isPrivateEmail?: boolean;
}

let cachedKeys: AppleJwk[] = [];
let cacheTimestamp = 0;

async function fetchAppleJwks(forceRefresh = false): Promise<AppleJwk[]> {
  const now = Date.now();
  if (!forceRefresh && cachedKeys.length > 0 && now - cacheTimestamp < JWKS_CACHE_TTL_MS) {
    return cachedKeys;
  }

  const res = await fetch(APPLE_JWKS_URL);
  if (!res.ok) {
    throw new Error(`Falha ao obter chaves públicas da Apple (HTTP ${res.status}).`);
  }

  const data = (await res.json()) as AppleJwksResponse;
  if (!data?.keys || !Array.isArray(data.keys) || data.keys.length === 0) {
    throw new Error('Resposta JWKS da Apple inválida ou vazia.');
  }

  cachedKeys = data.keys;
  cacheTimestamp = now;
  return cachedKeys;
}

function getAllowedAppleAudiences(): string[] {
  const fromEnv = (process.env.APPLE_CLIENT_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const defaults = ['com.diogocoimbra.fitcoachhub'];
  if (process.env.NODE_ENV !== 'production') {
    defaults.push('host.exp.Exponent');
  }

  return Array.from(new Set([...fromEnv, ...defaults]));
}

/**
 * Verifica criptograficamente um Apple Identity Token (JWT) usando as chaves públicas JWKS da Apple.
 */
export async function verifyAppleIdentityToken(identityToken: string): Promise<VerifiedAppleToken> {
  const decodedHeader = jwt.decode(identityToken, { complete: true });
  if (!decodedHeader || typeof decodedHeader === 'string' || !decodedHeader.header?.kid) {
    throw new Error('Identity token da Apple malformado (header/kid em falta).');
  }

  const { kid, alg } = decodedHeader.header;
  if (alg !== 'RS256') {
    throw new Error(`Algoritmo JWT da Apple não suportado: ${alg}`);
  }

  let keys = await fetchAppleJwks(false);
  let matchingKey = keys.find((k) => k.kid === kid);

  // Se a Apple rodou as chaves, forçar refresh da cache JWKS uma vez
  if (!matchingKey) {
    keys = await fetchAppleJwks(true);
    matchingKey = keys.find((k) => k.kid === kid);
  }

  if (!matchingKey) {
    throw new Error('Chave pública da Apple (kid) não encontrada.');
  }

  const publicKey = crypto.createPublicKey({
    key: matchingKey as unknown as crypto.JsonWebKeyInput['key'],
    format: 'jwk',
  });

  const allowedAudiences = getAllowedAppleAudiences();

  const verified = jwt.verify(identityToken, publicKey, {
    algorithms: ['RS256'],
    issuer: APPLE_ISSUER,
    audience: allowedAudiences.length === 1 ? allowedAudiences[0] : (allowedAudiences as [string, ...string[]]),
  }) as JwtPayload;

  if (!verified?.sub || typeof verified.sub !== 'string') {
    throw new Error('Token da Apple sem identificador de utilizador (sub).');
  }

  const emailVerified =
    verified.email_verified === true || verified.email_verified === 'true';
  const isPrivateEmail =
    verified.is_private_email === true || verified.is_private_email === 'true';

  return {
    sub: verified.sub,
    email: typeof verified.email === 'string' ? verified.email.trim().toLowerCase() : undefined,
    emailVerified,
    isPrivateEmail,
  };
}
