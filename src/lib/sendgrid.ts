import 'server-only';
import sgMail from '@sendgrid/mail';
import { env } from '@/env';

let configured = false;

/** `html` must be built from escaped values: user input is never interpolated raw. */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  const { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL } = env;
  if (!SENDGRID_API_KEY) {
    throw new Error('SENDGRID_API_KEY is not configured');
  }
  if (!SENDGRID_FROM_EMAIL) {
    throw new Error('SENDGRID_FROM_EMAIL is not configured');
  }
  if (!configured) {
    sgMail.setApiKey(SENDGRID_API_KEY);
    configured = true;
  }
  return sgMail.send({ to, from: SENDGRID_FROM_EMAIL, subject, html, text });
}
