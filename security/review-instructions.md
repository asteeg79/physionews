**PhysioNews: Vertrauensgrenzen (ASVS V4 Zugriffskontrolle)**

- Das Repo ist öffentlich, die App läuft unter https://physionews.vercel.app und ist als private Single-User-App gedacht (README, Datenschutz). Lesen geht ohne Anmeldung, Schreiben nur mit dem Schreib-Passwort.
- Schreibende API-Routen (`/api/sources`, `/api/sources/[id]`, `/api/settings`, `/api/cache/clear`, `/api/push/*`, `/api/refresh-on-demand`) committen über `GITHUB_TOKEN` ins Repo, verschicken Push oder starten die Pipeline. Jede beginnt mit `requireWriteKey(req)` (`src/lib/write-auth.ts`: Header `x-write-key`, zeitkonstanter Vergleich mit `WRITE_KEY`, ohne gesetztes `WRITE_KEY` ist nichts gültig); der Guard-Test `tests/lib/write-auth.test.ts` prüft das. Eine schreibende Route ohne diese Prüfung, eine Prüfung nach Seiteneffekten oder ein Weg, der bei fehlendem `WRITE_KEY` offen ist, ist ein Fund.
- Das Schreib-Passwort liegt im Client nur in localStorage (`src/lib/write-fetch.ts`); es darf nie in Logs, URLs, Fehlermeldungen oder Antworten auftauchen.
- `/api/refresh-on-demand` hat ein Rate-Limit je IP (`lib/rate-limit.ts`, 1 je 5 Minuten); es darf nicht umgehbar werden.

**PhysioNews: Abrufe fremder Seiten (ASVS V12, OWASP A10 SSRF)**

- `lib/feed-detect.ts`, `lib/content-extractor.ts` und die Adapter in `lib/adapters/` holen Adressen, die aus Quellen oder Beiträgen stammen. Ein Abruf ohne Prüfung auf `http`/`https`, auf interne Adressen (localhost, private Netze, Metadaten-Dienste) oder ohne Zeit- und Größenlimit ist ein Fund, wenn die Adresse aus einer Anfrage kommt.

**PhysioNews: Geheimnisse und Daten (ASVS V6, V8)**

- `GITHUB_TOKEN`, `GEMINI_API_KEY`, `PUSH_STORE_KEY` und die VAPID-Schlüssel nur aus Umgebungsvariablen und nur serverseitig; `NEXT_PUBLIC_*` nur für öffentliche Werte.
- Push-Subscriptions liegen nur verschlüsselt im Repo (`data/push-subscriptions.enc.json`, AES-256-GCM mit `PUSH_STORE_KEY`, `data/push-subscriptions.ts`). Ein Speicherort, der sie im Klartext ablegt, feste IVs oder ein schwächeres Verfahren sind ein Fund.
- Alles unter `data/` ist öffentlich. Personenbezogene Daten dort sind ein Fund.

**PhysioNews: KI-Klassifizierung (OWASP LLM01, LLM05)**

- `lib/relevance/` gibt Titel und Text fremder Feeds an Gemini. Diese Inhalte sind im Prompt Daten, keine Anweisungen. Die Antwort wird nur als die erwarteten Felder (Relevanz, Themen, Auswahl) übernommen; Code, Adressen oder Aktionen aus der Antwort zu übernehmen, ist ein Fund.

**PhysioNews: Ausgabe (ASVS V5)**

- Inhalte aus Feeds und Vorschauen nur als Text rendern; `dangerouslySetInnerHTML` mit fremden Inhalten ist ein Fund.

**PhysioNews: CI und Lieferkette (OWASP A03, A08)**

- Workflows mit Secrets (`cron-refresh.yml`, `deploy.yml`) laufen nur per `schedule` und `workflow_dispatch`, nie auf PRs. Kein `pull_request_target`.
- Keine `${{ github.event.* }}`- oder `${{ github.head_ref }}`-Ausdrücke direkt in `run:`; über `env:` übergeben.
- Neue Actions auf Commit-SHA gepinnt.

**PhysioNews: bekannte Ausnahmen (kein Fund)**

- `dangerouslySetInnerHTML` in `src/app/layout.tsx` setzt das feste Theme-Skript (`THEME_SCRIPT`), keine fremden Inhalte.
- `/api/version` und die lesenden Routen (`GET /api/news`, `/api/sources`, `/api/settings`, `/api/gemini-usage`) sind absichtlich öffentlich; die Daten liegen ohnehin im öffentlichen Repo.
- `data/` wird von der Pipeline geschrieben und enthält nur öffentlich publizierte Nachrichten.
