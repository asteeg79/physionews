import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requireWriteKey } from '@/lib/write-auth';
import { WRITE_KEY_HEADER } from '@/lib/write-auth-header';

function request(key?: string): Request {
  const headers = new Headers();
  if (key !== undefined) headers.set(WRITE_KEY_HEADER, key);
  return new Request('https://example.test/api/sources', { method: 'POST', headers });
}

describe('requireWriteKey', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('sperrt alles, wenn WRITE_KEY nicht gesetzt ist', () => {
    vi.stubEnv('WRITE_KEY', '');
    expect(requireWriteKey(request('irgendwas'))?.status).toBe(503);
    expect(requireWriteKey(request(''))?.status).toBe(503);
  });

  it('lehnt fehlendes und falsches Passwort ab', () => {
    vi.stubEnv('WRITE_KEY', 'richtig-und-lang');
    expect(requireWriteKey(request())?.status).toBe(401);
    expect(requireWriteKey(request(''))?.status).toBe(401);
    expect(requireWriteKey(request('falsch'))?.status).toBe(401);
    expect(requireWriteKey(request('richtig-und-lan'))?.status).toBe(401);
  });

  it('lässt das richtige Passwort durch', () => {
    vi.stubEnv('WRITE_KEY', 'richtig-und-lang');
    expect(requireWriteKey(request('richtig-und-lang'))).toBeNull();
  });
});

// Guard: Jede API-Route mit schreibender Methode muss das Schreib-Passwort prüfen.
function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return name === 'route.ts' ? [full] : [];
  });
}

describe('Guard: schreibende API-Routen', () => {
  const apiDir = path.resolve(__dirname, '../../src/app/api');

  for (const file of routeFiles(apiDir)) {
    const source = readFileSync(file, 'utf8');
    const methods = [...source.matchAll(/export (?:async )?function (POST|PATCH|PUT|DELETE)\b/g)];
    if (methods.length === 0) continue;
    it(`${path.relative(apiDir, file)} prüft das Schreib-Passwort`, () => {
      const checks = source.match(/const denied = requireWriteKey\(req\);\s*if \(denied\) return denied;/g) ?? [];
      expect(checks.length).toBe(methods.length);
    });
  }
});
