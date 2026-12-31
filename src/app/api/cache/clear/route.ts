import { loadNews, saveNews } from '@/data/news';
import { updateSettings } from '@/data/settings';
import { writeErrorResponse } from '@/lib/write-guard';
import { requireWriteKey } from '@/lib/write-auth';

/**
 * Löscht alle gespeicherten News-Items.
 * `lastGlobalRefreshAt` wird auf null gesetzt, damit der nächste Refresh
 * sofort durchläuft statt am Intervall-Check zu scheitern.
 */
export async function POST(req: Request) {
  const denied = requireWriteKey(req);
  if (denied) return denied;
  try {
    const deleted = (await loadNews()).length;
    await saveNews([], 'chore(data): News-Cache geleert');
    await updateSettings({ lastGlobalRefreshAt: null });
    return Response.json({ ok: true, deleted });
  } catch (err) {
    return writeErrorResponse(err);
  }
}
