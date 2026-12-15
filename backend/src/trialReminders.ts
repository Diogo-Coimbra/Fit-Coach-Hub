import { PrismaClient } from '@prisma/client';
import { sendTrialEndingSoonEmail, sendTrialExpiredEmail } from './email';

export interface TrialRemindersSummary {
  checkedEndingSoon: number;
  reminders3dSent: number;
  checkedExpired: number;
  expiredSent: number;
  errors: number;
}

function isDeliverableEmail(email: string): boolean {
  const lower = email.trim().toLowerCase();
  if (!lower || !lower.includes('@')) return false;
  if (lower.endsWith('.local')) return false;
  if (lower.endsWith('@fit.ai')) return false;
  return true;
}

/**
 * Processa e envia emails automáticos de fim de período experimental (idempotente):
 * 1. Aviso de 3 dias restantes (quando 0 < trialEndsAt - now <= 3 dias e ainda não enviado)
 * 2. Aviso de expiração (quando trialEndsAt <= now e ainda não enviado)
 */
export async function processTrialReminders(prisma: PrismaClient): Promise<TrialRemindersSummary> {
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const activateUrl = (process.env.FRONTEND_URL || 'http://localhost:8081').replace(/\/+$/, '');

  const summary: TrialRemindersSummary = {
    checkedEndingSoon: 0,
    reminders3dSent: 0,
    checkedExpired: 0,
    expiredSent: 0,
    errors: 0,
  };

  // 1. Coaches cujo trial termina nos próximos 3 dias
  const endingSoonCoaches = await prisma.user.findMany({
    where: {
      role: 'COACH',
      NOT: { subscriptionStatus: 'active' },
      trialEndsAt: {
        gt: now,
        lte: threeDaysFromNow,
      },
      trialReminder3dSentAt: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      trialEndsAt: true,
    },
  });

  summary.checkedEndingSoon = endingSoonCoaches.length;

  for (const coach of endingSoonCoaches) {
    if (!isDeliverableEmail(coach.email) || !coach.trialEndsAt) continue;

    try {
      const daysLeft = Math.max(
        1,
        Math.ceil((coach.trialEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      );

      const result = await sendTrialEndingSoonEmail(coach.email, coach.name, daysLeft, activateUrl);
      if (result.success) {
        await prisma.user.update({
          where: { id: coach.id },
          data: { trialReminder3dSentAt: new Date() },
        });
        summary.reminders3dSent += 1;
      } else {
        summary.errors += 1;
      }
    } catch (err) {
      console.error(`❌ Erro ao enviar lembrete de 3 dias para ${coach.email}:`, err);
      summary.errors += 1;
    }
  }

  // 2. Coaches cujo trial já expirou e ainda não receberam email de expiração
  const expiredCoaches = await prisma.user.findMany({
    where: {
      role: 'COACH',
      NOT: { subscriptionStatus: 'active' },
      trialEndsAt: {
        lte: now,
      },
      trialExpiredEmailSentAt: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  summary.checkedExpired = expiredCoaches.length;

  for (const coach of expiredCoaches) {
    if (!isDeliverableEmail(coach.email)) continue;

    try {
      const result = await sendTrialExpiredEmail(coach.email, coach.name, activateUrl);
      if (result.success) {
        await prisma.user.update({
          where: { id: coach.id },
          data: { trialExpiredEmailSentAt: new Date() },
        });
        summary.expiredSent += 1;
      } else {
        summary.errors += 1;
      }
    } catch (err) {
      console.error(`❌ Erro ao enviar email de trial expirado para ${coach.email}:`, err);
      summary.errors += 1;
    }
  }

  console.log(
    `📬 [Trial Reminders] 3d: ${summary.reminders3dSent}/${summary.checkedEndingSoon} | Expirados: ${summary.expiredSent}/${summary.checkedExpired} | Erros: ${summary.errors}`
  );

  return summary;
}
