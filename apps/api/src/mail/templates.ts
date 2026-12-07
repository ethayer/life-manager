import type { Mail } from './mail.service.js';

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** One calm layout for every email: a short note and one button. */
function layout(
  to: string,
  subject: string,
  lines: string[],
  button?: { label: string; url: string },
): Mail {
  const text = [
    ...lines,
    ...(button ? ['', `${button.label}: ${button.url}`] : []),
    '',
    '— Sage',
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#E7EFE2;font-family:Inter,system-ui,sans-serif;color:#1F2A1F">
<div style="max-width:480px;margin:0 auto;padding:32px 16px">
<div style="background:#fff;border-radius:20px;padding:28px">
<p style="font-family:Newsreader,Georgia,serif;font-size:24px;margin:0 0 16px">Sage</p>
${lines.map((l) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px">${escape(l)}</p>`).join('\n')}
${button ? `<p style="margin:24px 0 8px"><a href="${escape(button.url)}" style="display:inline-block;background:#7A9677;color:#1F2A1F;text-decoration:none;font-weight:500;padding:12px 20px;border-radius:12px">${escape(button.label)}</a></p>` : ''}
</div></div></body></html>`;
  return { to, subject, text, html };
}

export const signInLinkMail = (to: string, url: string) =>
  layout(
    to,
    'Your Sage sign-in link',
    [
      'Here’s your link to sign in to Sage. It works once, for the next 15 minutes.',
      'If you didn’t ask for this, you can ignore this email.',
    ],
    { label: 'Sign in to Sage', url },
  );

export const passwordResetMail = (to: string, url: string) =>
  layout(
    to,
    'Reset your Sage password',
    [
      'Someone asked to reset the password for this Sage account. The link works once, for the next hour.',
      'If that wasn’t you, you can ignore this email; your password stays the same.',
    ],
    { label: 'Choose a new password', url },
  );

export const inviteMail = (
  to: string,
  invitedBy: string,
  where: string | null,
  url: string,
  days: number,
) =>
  layout(
    to,
    `${invitedBy} invited you to Sage`,
    [
      where
        ? `${invitedBy} invited you to join ${where} on Sage, a calm place for the things you want to do.`
        : `${invitedBy} invited you to start your own household on Sage, a calm place for the things you want to do.`,
      `The link works once, for the next ${days} days.`,
    ],
    { label: 'Join Sage', url },
  );

export const testMail = (to: string) =>
  layout(to, 'Sage can send email', [
    'This is a test from your Sage server. Email is working.',
  ]);

export const signInCodeMail = (to: string, code: string) =>
  layout(to, `${code} is your Sage code`, [
    `Your code to finish signing in to Sage is ${code}. It works for the next 10 minutes.`,
    'If you didn’t just try to sign in, someone may know your password. You can change it in Settings.',
  ]);

export const twoFactorResetMail = (to: string, by: string) =>
  layout(to, 'Your Sage two-factor was reset', [
    `${by} removed the authenticator app, passkeys and recovery codes from your Sage account, probably because you lost your phone.`,
    'Next time you sign in, Sage will ask you for a code by email or to set up an authenticator again.',
    'If you didn’t ask for this, talk to them.',
  ]);
