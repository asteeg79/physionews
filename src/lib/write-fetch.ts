/**
 * `fetch` für schreibende API-Routen: schickt das Schreib-Passwort mit.
 *
 * Das Passwort wird einmal abgefragt und auf diesem Gerät in localStorage
 * gespeichert. Lehnt der Server es ab (401), fragt die Funktion einmal neu.
 * Bricht der Nutzer die Abfrage ab, kommt eine 401-Antwort zurück, damit die
 * Aufrufer ihren üblichen Fehlerweg nehmen.
 *
 * Mit `{ ask: false }` (für Aufrufe im Hintergrund) wird nie gefragt; ohne
 * gespeichertes Passwort unterbleibt der Aufruf dann und es kommt `null`.
 */

import { toast } from 'sonner';
import { WRITE_KEY_HEADER } from '@/lib/write-auth-header';

const STORAGE_KEY = 'physionews-write-key';
const REJECTED = 'Schreib-Passwort fehlt oder ist falsch.';

function askForKey(): string | null {
  const key = window.prompt('Schreib-Passwort für PhysioNews:')?.trim();
  if (!key) return null;
  localStorage.setItem(STORAGE_KEY, key);
  return key;
}

function send(input: string, init: RequestInit, key: string): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set(WRITE_KEY_HEADER, key);
  return fetch(input, { ...init, headers });
}

function rejected(): Response {
  toast.error(REJECTED);
  return Response.json({ error: REJECTED }, { status: 401 });
}

export async function writeFetch(input: string, init: RequestInit): Promise<Response>;
export async function writeFetch(
  input: string,
  init: RequestInit,
  options: { ask: false }
): Promise<Response | null>;
export async function writeFetch(
  input: string,
  init: RequestInit,
  options: { ask?: boolean } = {}
): Promise<Response | null> {
  const ask = options.ask ?? true;
  let key = localStorage.getItem(STORAGE_KEY) ?? (ask ? askForKey() : null);
  if (!key) return ask ? rejected() : null;

  const res = await send(input, init, key);
  if (res.status !== 401) return res;

  localStorage.removeItem(STORAGE_KEY);
  if (!ask) return null;
  key = askForKey();
  if (!key) return rejected();
  const retry = await send(input, init, key);
  if (retry.status !== 401) return retry;
  localStorage.removeItem(STORAGE_KEY);
  return rejected();
}
