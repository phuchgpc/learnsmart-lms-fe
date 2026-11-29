import {paths} from '@/app/router/paths';
import type {EmailLinkRecord, UserRecord} from '../data/records';
import {commit, db} from '../db';

/**
 * Emailed links (reset password: 1 hour, invitation: 72 hours; single use; a new link
 * cancels the previous one). The mock "sends" mail to the console and to `__mock.outbox`.
 *
 * Shortcuts for manual testing: token `demo` is always valid for the uid's account
 * (active account for reset, pending account for invitation); token `expired` never is.
 */
export const DEMO_TOKEN = 'demo';

const TTL = {reset: 60 * 60_000, invitation: 72 * 60 * 60_000} as const;

export interface SentEmail {
  to: string;
  subject: string;
  link: string;
  /** Plain-text content, for mails that carry more than a link. */
  body?: string;
  sentAt: string;
}

export const outbox: SentEmail[] = [];

/** Any other transactional mail (e.g. a copy of survey answers). */
export function sendMail(mail: Omit<SentEmail, 'sentAt'>): void {
  outbox.push({...mail, sentAt: new Date().toISOString()});
  console.info(`[mock mail] ${mail.subject} → ${mail.to}\n${mail.body ?? ''}\n${mail.link}`);
}

/** Absolute app URL for links in mails. */
export function appUrl(path: string): string {
  return `${origin()}${path}`;
}

function origin(): string {
  return typeof window === 'undefined' ? 'http://localhost:5173' : window.location.origin;
}

export function issueLink(kind: EmailLinkRecord['kind'], user: UserRecord): string {
  db.emailLinks = db.emailLinks.filter(link => !(link.kind === kind && link.user_id === user.id));
  const token = crypto.randomUUID().replaceAll('-', '');
  db.emailLinks.push({
    kind,
    user_id: user.id,
    token,
    expires_at: Date.now() + TTL[kind],
    used: false,
  });
  commit();

  const path = kind === 'reset' ? paths.resetPassword : paths.setPassword;
  const link = `${origin()}${path}?uid=${encodeURIComponent(user.id)}&token=${token}`;
  const subject =
    kind === 'reset' ? 'Đặt lại mật khẩu LearnSmart' : 'Chào mừng đến LearnSmart: đặt mật khẩu';
  outbox.push({to: user.email, subject, link, sentAt: new Date().toISOString()});
  console.info(`[mock mail] ${subject} → ${user.email}\n${link}`);
  return link;
}

/** The link's record if usable; `demo` / `expired` shortcuts included. */
export function checkLink(
  kind: EmailLinkRecord['kind'],
  uid: string,
  token: string,
  isEligible: (user: UserRecord) => boolean,
): UserRecord | null {
  const user = db.users.find(candidate => candidate.id === uid);
  if (!user || !user.is_active || !isEligible(user) || token === 'expired') return null;
  if (token === DEMO_TOKEN) return user;
  const record = db.emailLinks.find(
    link => link.kind === kind && link.user_id === uid && link.token === token,
  );
  return record && !record.used && record.expires_at > Date.now() ? user : null;
}

export function consumeLink(kind: EmailLinkRecord['kind'], uid: string, token: string): void {
  db.emailLinks.forEach(link => {
    if (link.kind === kind && link.user_id === uid && link.token === token) link.used = true;
  });
}
