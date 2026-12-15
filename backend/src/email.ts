import { Resend } from 'resend';
import nodemailer, { Transporter } from 'nodemailer';

const resendApiKey = process.env.RESEND_API_KEY || '';
const resend = resendApiKey ? new Resend(resendApiKey) : null;

// Configuração SMTP alternativa (ex: Gmail com App Password ou Brevo / SendGrid / Custom SMTP)
const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER || '';
const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASS || '';
const smtpHost = process.env.SMTP_HOST || (process.env.GMAIL_USER ? 'smtp.gmail.com' : '');
const smtpPort = Number(process.env.SMTP_PORT) || 465;

const emailFrom = process.env.EMAIL_FROM || 'Fit Coach Hub <onboarding@resend.dev>';

let transporter: Transporter | null = null;
if (smtpUser && smtpPass && smtpHost) {
  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  mode: 'resend' | 'smtp' | 'dev';
  error?: string;
}

async function sendTransactionalEmail(
  toEmail: string,
  subject: string,
  html: string,
  devSummary?: string
): Promise<SendEmailResult> {
  const preferSmtp = process.env.EMAIL_SERVICE === 'gmail' || process.env.EMAIL_SERVICE === 'smtp';

  // 1. Enviar via SMTP / Gmail (se preferido como método principal)
  if (preferSmtp && transporter) {
    try {
      const fromAddr = smtpUser ? `Fit Coach Hub <${smtpUser}>` : emailFrom;
      const info = await transporter.sendMail({
        from: fromAddr,
        to: toEmail,
        subject,
        html,
      });
      console.log(`📧 [Gmail/SMTP] Email enviado com sucesso para ${toEmail} (ID: ${info.messageId})`);
      return { success: true, messageId: info.messageId, mode: 'smtp' };
    } catch (err: any) {
      console.error('❌ Falha no envio Gmail/SMTP:', err.message);
    }
  }

  // 2. Enviar via Resend (se chave API estiver configurada)
  if (resend) {
    try {
      const response = await resend.emails.send({
        from: emailFrom,
        to: toEmail,
        subject,
        html,
      });

      if (response.error) {
        console.warn('⚠️ Erro ao enviar email via Resend:', response.error);
      } else {
        console.log(`📧 [Resend] Email enviado com sucesso para ${toEmail} (ID: ${response.data?.id})`);
        return { success: true, messageId: response.data?.id, mode: 'resend' };
      }
    } catch (err: any) {
      console.error('❌ Falha na chamada da API Resend:', err.message);
    }
  }

  // 3. Fallback para SMTP / Gmail
  if (!preferSmtp && transporter) {
    try {
      const fromAddr = smtpUser ? `Fit Coach Hub <${smtpUser}>` : emailFrom;
      const info = await transporter.sendMail({
        from: fromAddr,
        to: toEmail,
        subject,
        html,
      });
      console.log(`📧 [Gmail/SMTP Fallback] Email enviado com sucesso para ${toEmail} (ID: ${info.messageId})`);
      return { success: true, messageId: info.messageId, mode: 'smtp' };
    } catch (err: any) {
      console.error('❌ Falha no envio Gmail/SMTP Fallback:', err.message);
    }
  }

  // 4. Modo Dev / Fallback Local (quando não há credenciais de email ativas)
  console.log(`\n======================================================`);
  console.log(`📧 [SIMULAÇÃO DE EMAIL - FIT COACH HUB]`);
  console.log(`📬 Para: ${toEmail}`);
  console.log(`📋 Assunto: ${subject}`);
  if (devSummary) console.log(`📝 Detalhe: ${devSummary}`);
  console.log(`💡 Dica: Para envio real, adiciona RESEND_API_KEY ou GMAIL_USER/GMAIL_APP_PASS no backend/.env`);
  console.log(`======================================================\n`);

  return { success: true, mode: 'dev' };
}

/**
 * Envia email de recuperação de palavra-passe com código de 6 dígitos
 */
export async function sendPasswordResetEmail(
  toEmail: string,
  code: string,
  userName?: string
): Promise<SendEmailResult> {
  const subject = `🔑 Código de Recuperação de Palavra-Passe: ${code} · Fit Coach Hub`;

  const html = `
    <!DOCTYPE html>
    <html lang="pt">
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0B0D10; color: #FFFFFF; margin: 0; padding: 20px; }
        .container { max-width: 520px; margin: 0 auto; background-color: #12151A; border: 1px solid #1E242C; border-radius: 16px; overflow: hidden; padding: 32px 28px; }
        .logo { font-size: 24px; font-weight: 800; color: #4F46E5; letter-spacing: -0.5px; margin-bottom: 24px; }
        .title { font-size: 20px; font-weight: 700; color: #FFFFFF; margin-bottom: 12px; }
        .text { font-size: 15px; line-height: 1.6; color: #94A3B8; margin-bottom: 24px; }
        .code-box { background: linear-gradient(135deg, #18202A 0%, #151A22 100%); border: 2px dashed #4F46E5; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px; }
        .code { font-size: 36px; font-weight: 800; color: #10B981; letter-spacing: 8px; font-family: 'Courier New', Courier, monospace; }
        .expiry { font-size: 13px; color: #64748B; margin-top: 8px; }
        .footer { font-size: 12px; color: #475569; border-top: 1px solid #1E242C; padding-top: 20px; margin-top: 20px; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">⚡ Fit Coach Hub</div>
        <div class="title">Recuperação de Palavra-Passe</div>
        <p class="text">
          Olá${userName ? ` <strong>${userName}</strong>` : ''},<br>
          Recebemos um pedido para redefinir a palavra-passe associada à tua conta <strong>Fit Coach Hub</strong>. Utiliza o código de verificação abaixo para avançar:
        </p>
        
        <div class="code-box">
          <div class="code">${code}</div>
          <div class="expiry">⏳ Válido durante os próximos 15 minutos</div>
        </div>

        <p class="text">
          Se não solicitaste esta alteração, podes ignorar com segurança este email — a tua palavra-passe atual continuará segura e nada será alterado.
        </p>

        <div class="footer">
          Fit Coach Hub · Plataforma Inteligente para Personal Trainers & Alunos<br>
          Este é um email automático de segurança. Por favor, não respondas a esta mensagem.
        </div>
      </div>
    </body>
    </html>
  `;

  return sendTransactionalEmail(toEmail, subject, html, `Código: ${code}`);
}

/**
 * Envia lembrete automático ao Personal Trainer quando faltam <= 3 dias para o fim do trial de 14 dias
 */
export async function sendTrialEndingSoonEmail(
  toEmail: string,
  userName: string,
  daysLeft: number,
  activateUrl: string
): Promise<SendEmailResult> {
  const safeDays = Math.max(1, daysLeft);
  const daysLabel = safeDays === 1 ? '1 dia' : `${safeDays} dias`;
  const subject = `⏳ Faltam ${daysLabel} no teu período experimental · Fit Coach Hub`;

  const html = `
    <!DOCTYPE html>
    <html lang="pt">
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0B0D10; color: #FFFFFF; margin: 0; padding: 20px; }
        .container { max-width: 540px; margin: 0 auto; background-color: #12151A; border: 1px solid #1E242C; border-radius: 16px; overflow: hidden; padding: 32px 28px; }
        .logo { font-size: 22px; font-weight: 800; color: #10B981; letter-spacing: -0.4px; margin-bottom: 22px; }
        .badge { display: inline-block; background-color: rgba(16, 185, 129, 0.14); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; margin-bottom: 16px; }
        .title { font-size: 21px; font-weight: 700; color: #FFFFFF; margin-bottom: 12px; }
        .text { font-size: 15px; line-height: 1.65; color: #94A3B8; margin-bottom: 18px; }
        .price-box { background-color: #161B24; border: 1px solid #263042; border-radius: 12px; padding: 18px; margin: 22px 0; }
        .price-title { font-size: 16px; font-weight: 700; color: #FFFFFF; margin-bottom: 6px; }
        .price-sub { font-size: 13px; color: #94A3B8; margin: 0; }
        .cta-wrap { text-align: center; margin: 26px 0; }
        .cta-btn { display: inline-block; background-color: #10B981; color: #0B0D10 !important; text-decoration: none; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 10px; }
        .footer { font-size: 12px; color: #475569; border-top: 1px solid #1E242C; padding-top: 18px; margin-top: 24px; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">⚡ Fit Coach Hub</div>
        <div class="badge">Período Experimental · ${daysLabel} restantes</div>
        <div class="title">O teu período experimental está quase a terminar</div>
        <p class="text">
          Olá <strong>${userName}</strong>,<br><br>
          Faltam apenas <strong>${daysLabel}</strong> para terminar o teu período experimental gratuito de 14 dias no <strong>Fit Coach Hub</strong>.
        </p>
        <p class="text">
          Para continuares a gerir os teus alunos, prescrever treinos, acompanhar check-ins semanais e enviar relatórios em PDF sem interrupções, ativa a tua subscrição diretamente na versão web.
        </p>

        <div class="price-box">
          <div class="price-title">Fit Coach Pro — 19,99 €/mês (+ IVA)</div>
          <p class="price-sub">Alunos ilimitados · Sem fidelização · Cancela quando quiseres</p>
        </div>

        <div class="cta-wrap">
          <a class="cta-btn" href="${activateUrl}">Ativar Subscrição na Web</a>
        </div>

        <p class="text" style="font-size: 13px;">
          Assim que ativares a subscrição na web, o acesso na aplicação móvel desbloqueia automaticamente (ou toca em <em>"Atualizar Estado"</em> no teu Perfil).
        </p>

        <div class="footer">
          Fit Coach Hub · Plataforma para Personal Trainers<br>
          Dúvidas? Responde para <a href="mailto:suporte@fitcoachhub.com" style="color: #10B981;">suporte@fitcoachhub.com</a>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendTransactionalEmail(toEmail, subject, html, `Trial a terminar em ${daysLabel} -> ${activateUrl}`);
}

/**
 * Envia email automático ao Personal Trainer no dia em que o período experimental de 14 dias expira
 */
export async function sendTrialExpiredEmail(
  toEmail: string,
  userName: string,
  activateUrl: string
): Promise<SendEmailResult> {
  const subject = `🔒 O teu período experimental terminou · Fit Coach Hub`;

  const html = `
    <!DOCTYPE html>
    <html lang="pt">
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0B0D10; color: #FFFFFF; margin: 0; padding: 20px; }
        .container { max-width: 540px; margin: 0 auto; background-color: #12151A; border: 1px solid #1E242C; border-radius: 16px; overflow: hidden; padding: 32px 28px; }
        .logo { font-size: 22px; font-weight: 800; color: #10B981; letter-spacing: -0.4px; margin-bottom: 22px; }
        .badge { display: inline-block; background-color: rgba(239, 68, 68, 0.14); color: #F87171; border: 1px solid rgba(239, 68, 68, 0.35); border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; margin-bottom: 16px; }
        .title { font-size: 21px; font-weight: 700; color: #FFFFFF; margin-bottom: 12px; }
        .text { font-size: 15px; line-height: 1.65; color: #94A3B8; margin-bottom: 18px; }
        .price-box { background-color: #161B24; border: 1px solid #263042; border-radius: 12px; padding: 18px; margin: 22px 0; }
        .price-title { font-size: 16px; font-weight: 700; color: #FFFFFF; margin-bottom: 6px; }
        .price-sub { font-size: 13px; color: #94A3B8; margin: 0; }
        .cta-wrap { text-align: center; margin: 26px 0; }
        .cta-btn { display: inline-block; background-color: #10B981; color: #0B0D10 !important; text-decoration: none; font-weight: 700; font-size: 15px; padding: 14px 28px; border-radius: 10px; }
        .footer { font-size: 12px; color: #475569; border-top: 1px solid #1E242C; padding-top: 18px; margin-top: 24px; text-align: center; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="logo">⚡ Fit Coach Hub</div>
        <div class="badge">Período Experimental Terminado</div>
        <div class="title">Reativa a tua conta de Personal Trainer</div>
        <p class="text">
          Olá <strong>${userName}</strong>,<br><br>
          O teu período experimental gratuito de 14 dias no <strong>Fit Coach Hub</strong> terminou hoje e o painel de treinador foi temporariamente pausado.
        </p>
        <p class="text">
          <strong>Não perdeste nada:</strong> todos os teus alunos, planos de treino, modelos e histórico de check-ins continuam guardados em segurança. Assim que ativares a subscrição na web, tudo volta a ficar disponível de imediato.
        </p>

        <div class="price-box">
          <div class="price-title">Fit Coach Pro — 19,99 €/mês (+ IVA)</div>
          <p class="price-sub">Alunos ilimitados · Sem fidelização · Cancela quando quiseres</p>
        </div>

        <div class="cta-wrap">
          <a class="cta-btn" href="${activateUrl}">Ativar Subscrição Agora</a>
        </div>

        <p class="text" style="font-size: 13px;">
          Depois de concluíres o pagamento na web, abre a aplicação móvel e toca em <em>"Atualizar Estado"</em> para desbloquear o acesso instantaneamente.
        </p>

        <div class="footer">
          Fit Coach Hub · Plataforma para Personal Trainers<br>
          Precisas de ajuda? Contacta <a href="mailto:suporte@fitcoachhub.com" style="color: #10B981;">suporte@fitcoachhub.com</a>
        </div>
      </div>
    </body>
    </html>
  `;

  return sendTransactionalEmail(toEmail, subject, html, `Trial expirado -> ${activateUrl}`);
}
