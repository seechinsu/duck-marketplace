import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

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
  const msg = {
    to,
    from: process.env.SENDGRID_FROM_EMAIL || 'noreply@duck.com',
    subject,
    html,
    text,
  };
  return sgMail.send(msg);
} 