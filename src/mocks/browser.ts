import {setupWorker} from 'msw/browser';
import {MOCK_PASSWORD, SEED_ACCOUNTS} from './data/seed';
import {resetDb} from './db';
import {handlers} from './handlers';
import {outbox} from './lib/emailLinks';
import {resetThrottles} from './lib/throttle';

/**
 * Starts the in-browser mock backend (Mock Service Worker). Requests keep their real URLs
 * ({VITE_API_URL}/api/v1/…, /o/token/), so switching to the real backend is only
 * VITE_API_MOCK=false — no code change.
 */
export async function startMocking(): Promise<void> {
  const worker = setupWorker(...handlers);
  await worker.start({
    onUnhandledFrame: 'bypass', // app assets, fonts…
    quiet: true,
  });

  const tools = {
    /** Restore the seed data and clear rate limits / lockouts. */
    reset() {
      resetDb();
      resetThrottles();
      console.info('[mock] Data restored to the seed. Reload the page.');
    },
    resetThrottles,
    /** Emails the mock "sent" (reset password, invitations) with their links. */
    outbox,
  };
  Object.assign(window, {__mock: tools});

  console.info(
    `%c[mock] API giả lập đang bật%c — mật khẩu chung: ${MOCK_PASSWORD}`,
    'font-weight:bold;color:#f58220',
    '',
  );
  console.table(SEED_ACCOUNTS);
  console.info(
    '[mock] Link thử nhanh: /reset-password?uid=u-an&token=demo · /set-password?uid=u-dung&token=demo · token=expired để thử link hỏng. Tiện ích: __mock.reset(), __mock.outbox',
  );
}
