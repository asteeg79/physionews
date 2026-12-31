import { listPushSubscriptions } from '@/data/push-subscriptions';
import { sendPushToAllSubscriptions } from '@/lib/push-sender';
import { requireWriteKey } from '@/lib/write-auth';

/**
 * Sendet eine Test-Push-Benachrichtigung an alle angemeldeten Geräte.
 * Wird vom „Test-Push senden"-Button in den Einstellungen aufgerufen.
 * Braucht wie alle schreibenden Routen das Schreib-Passwort (WRITE_KEY).
 */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const denied = requireWriteKey(req);
  if (denied) return denied;
  const subs = await listPushSubscriptions();
  if (subs.length === 0) {
    return Response.json({ ok: false, reason: 'no-subscriptions' }, { status: 400 });
  }

  const sent = await sendPushToAllSubscriptions({
    title: 'PhysioNews — Test-Benachrichtigung',
    body: 'Wenn du das siehst, sind Push-Benachrichtigungen korrekt eingerichtet.',
    url: '/',
  });

  return Response.json({ ok: true, sentTo: sent });
}
