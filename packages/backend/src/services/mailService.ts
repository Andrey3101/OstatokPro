import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config';
import { logger } from '../utils/logger';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!config.smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      ...(config.smtp.user ? { auth: { user: config.smtp.user, pass: config.smtp.pass ?? '' } } : {}),
    });
  }
  return transporter;
}

/** Отправка письма. Без SMTP письмо пишется в лог (только для разработки). */
export async function sendMail(msg: { to: string; subject: string; text: string }): Promise<void> {
  const t = getTransporter();
  if (!t) {
    if (config.isProduction) logger.error('SMTP не настроен — письмо не отправлено', { subject: msg.subject });
    else logger.info('[mail:dev] письмо не отправлено (SMTP не настроен)', msg);
    return;
  }
  try {
    await t.sendMail({ from: config.smtp.from, ...msg });
  } catch (error) {
    logger.error('Ошибка отправки письма', { error: (error as Error).message, subject: msg.subject });
  }
}
