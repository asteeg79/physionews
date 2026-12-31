/**
 * Schreib-Passwort für alle schreibenden API-Routen.
 *
 * Die App ist öffentlich erreichbar; Lesen bleibt offen, Schreiben nicht.
 * Jede Route mit POST, PATCH, PUT oder DELETE ruft als Erstes
 * `requireWriteKey(req)` auf (der Guard-Test in tests/lib/write-auth.test.ts
 * prüft das). Ohne gesetztes `WRITE_KEY` ist nichts gültig.
 */

import { createHash, timingSafeEqual } from 'node:crypto';
import { WRITE_KEY_HEADER } from '@/lib/write-auth-header';

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Gibt `null` zurück, wenn der Request das richtige Schreib-Passwort trägt,
 * sonst die passende Fehlerantwort (503 ohne Konfiguration, 401 sonst).
 */
export function requireWriteKey(req: Request): Response | null {
  const expected = process.env.WRITE_KEY;
  if (!expected) {
    return Response.json(
      {
        error: 'Änderungen sind gesperrt.',
        detail: 'WRITE_KEY ist nicht gesetzt. Ohne Schreib-Passwort nimmt die App keine Änderungen an.',
      },
      { status: 503 }
    );
  }
  const given = req.headers.get(WRITE_KEY_HEADER) ?? '';
  // Hashes gleicher Länge vergleichen, damit weder Inhalt noch Länge über die Laufzeit verraten werden.
  if (!timingSafeEqual(digest(given), digest(expected))) {
    return Response.json({ error: 'Schreib-Passwort fehlt oder ist falsch.' }, { status: 401 });
  }
  return null;
}
