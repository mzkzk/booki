import nodemailer from 'nodemailer';
import { env } from '../config/env';

export const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
});

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_USER && env.SMTP_PASS);
}

export async function sendMail({ to, subject, html }: SendMailOptions): Promise<void> {
  if (!isSmtpConfigured()) {
    console.warn('[MAIL] SMTP not configured — skipping email send to:', to, '| Subject:', subject);
    return;
  }

  console.log('[MAIL] Attempting to send email...');
  console.log('[MAIL] To:', to, '| Subject:', subject);

  try {
    const info = await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html,
    });
    console.log('[MAIL] Email sent successfully. Message ID:', info.messageId);
  } catch (err) {
    console.error('[MAIL] Failed to send email:', err);
    throw err;
  }
}

export function buildResetPasswordEmail(code: string): { subject: string; html: string } {
  return {
    subject: 'BookStore - Reset Your Password',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#0a0a1a;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a1a;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#111127;border-radius:16px;border:1px solid rgba(255,255,255,0.1);overflow:hidden;">
                <tr>
                  <td style="padding:40px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:24px;margin:0 0 8px 0;">BookStore</h1>
                    <p style="color:rgba(255,255,255,0.5);margin:0 0 32px 0;">Reset your password</p>
                    <p style="color:rgba(255,255,255,0.7);font-size:16px;line-height:1.6;margin:0 0 24px 0;">
                      You requested a password reset. Use the code below to set a new password. This code expires in 1 hour.
                    </p>
                    <div style="background-color:#1e1b4b;border:2px solid #7c3aed;border-radius:12px;padding:20px 0;margin:0 0 24px 0;">
                      <span style="color:#ffffff;font-size:36px;font-weight:bold;letter-spacing:8px;font-family:'Courier New',monospace;">${code}</span>
                    </div>
                    <p style="color:rgba(255,255,255,0.4);font-size:13px;margin:0 0 0 0;line-height:1.5;">
                      If you didn't request this, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };
}
