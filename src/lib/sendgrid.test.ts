import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockEnv = vi.hoisted(() => ({
  SENDGRID_API_KEY: 'SG.test' as string | undefined,
  SENDGRID_FROM_EMAIL: 'noreply@duck.test' as string | undefined,
}));

vi.mock('@/env', () => ({ env: mockEnv }));
vi.mock('@sendgrid/mail', () => ({
  default: { setApiKey: vi.fn(), send: vi.fn().mockResolvedValue([{ statusCode: 202 }, {}]) },
}));

const message = { to: 'buyer@duck.test', subject: 'Hello', html: '<p>Hi</p>', text: 'Hi' };

// The module keeps a module-level "configured" flag, so each test gets a fresh copy.
async function loadSendEmail() {
  vi.resetModules();
  const mail = (await import('@sendgrid/mail')).default;
  vi.mocked(mail.setApiKey).mockClear();
  vi.mocked(mail.send).mockClear();
  const { sendEmail } = await import('./sendgrid');
  return { sendEmail, mail };
}

beforeEach(() => {
  mockEnv.SENDGRID_API_KEY = 'SG.test';
  mockEnv.SENDGRID_FROM_EMAIL = 'noreply@duck.test';
});

describe('sendEmail', () => {
  it('throws when SENDGRID_API_KEY is missing', async () => {
    mockEnv.SENDGRID_API_KEY = undefined;
    const { sendEmail, mail } = await loadSendEmail();
    await expect(sendEmail(message)).rejects.toThrow('SENDGRID_API_KEY is not configured');
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('throws when SENDGRID_FROM_EMAIL is missing', async () => {
    mockEnv.SENDGRID_FROM_EMAIL = undefined;
    const { sendEmail, mail } = await loadSendEmail();
    await expect(sendEmail(message)).rejects.toThrow('SENDGRID_FROM_EMAIL is not configured');
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('sets the API key once across multiple sends', async () => {
    const { sendEmail, mail } = await loadSendEmail();
    await sendEmail(message);
    await sendEmail(message);
    expect(mail.setApiKey).toHaveBeenCalledTimes(1);
    expect(mail.setApiKey).toHaveBeenCalledWith('SG.test');
    expect(mail.send).toHaveBeenCalledTimes(2);
  });

  it('sends to, from, subject, html and text', async () => {
    const { sendEmail, mail } = await loadSendEmail();
    await sendEmail(message);
    expect(mail.send).toHaveBeenCalledWith({
      to: 'buyer@duck.test',
      from: 'noreply@duck.test',
      subject: 'Hello',
      html: '<p>Hi</p>',
      text: 'Hi',
    });
  });
});
