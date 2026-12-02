# Cluas: aural marking for Irish teachers

Cluas ("ear" in Irish) marks students' Cluastuiscint (aural) answers. A teacher types each student's answers once. Cluas marks them, flags fada and spelling slips for the teacher to decide, and shows which questions the class needs to re-teach.

Built by Cteic. It uses the Government of Ireland Design System with a Cteic theme. It is not a government service.

![Results screen](docs/screenshots/results.png)

## How it works

1. **Answer key.** Pick a saved key or type a new one: `label | marks | answer one; answer two`.
2. **Enter answers.** A grid with one row per student and one column per question. Students are initials or numbers, never full names.
3. **Results.** Each answer gets a verdict:

| Verdict | Example (accepted: "san ospidéal") | Marks |
|---|---|---|
| Correct | `San  Ospidéal.` (case, spacing and punctuation ignored) | Full |
| Near miss: fada | `san ospideal` | Teacher decides |
| Near miss: spelling | `san ospidal` (one letter off, 5+ letters only) | Teacher decides |
| Incorrect | `sa scoil` | None |
| Blank | | None |

Accepted near misses update the totals and the per-question table straight away. Results download as CSV.

## Architecture

```
web (React, webpack, port 5181)
 ├── /api/keys     → keys-service (Spring Boot, port 8093): stores answer keys (JPA, H2)
 └── /api/markings → marking-service (Spring Boot, port 8094): marks a batch, stores nothing
                          └── calls keys-service for the key
```

The marking service keeps no student data. Answers exist only in the request and the teacher's browser.

## Run it

Needs Java 17, Node 22 or later and Google Chrome.

```bash
./mvnw test
```

```bash
cd web && npm ci && npm run typecheck && npm test && npm run build
```

```bash
cd web && npx playwright test
```

The Playwright run starts both services and the web app itself. To run by hand, start each in its own terminal: `./mvnw -pl keys-service spring-boot:run`, `./mvnw -pl marking-service spring-boot:run`, then `cd web && npm run dev` and open <http://localhost:5181>.

## Deploy (Cloudflare)

Live demo: <https://cluas.pete-9c4.workers.dev>

`deploy/` holds one Cloudflare Worker and two Containers:

```
Worker (static React build, routes /api/*)
 ├── /api/keys     → KeysContainer: keys-service image
 └── /api/markings → MarkingContainer: marking-service image
                          └── calls http://keys.internal, which the Worker routes to KeysContainer
```

- Each container runs one instance and sleeps after 15 minutes idle. The first request after a sleep takes about 5 seconds while Spring Boot starts.
- Containers have no internet access. The marking service reaches the keys service only through the Worker.
- Keys live in H2 memory, so keys a teacher adds reset when the container sleeps. The sample key reloads on start.

```bash
cd deploy
npm install
npm run deploy      # builds both jars and the web bundle, then wrangler deploy
```

Docker must be running: Wrangler builds the images locally. `npm run dev` runs the same setup on <http://localhost:8787> with local containers.

Run the end-to-end tests against the live site:

```bash
cd web
BASE_URL=https://cluas.pete-9c4.workers.dev npx playwright test
```

## Tests

| Layer | Tool | What it covers |
|---|---|---|
| Marking rules | JUnit 5, parameterised | Every verdict, fada handling, edit distance, short-word guard |
| Services | MockMvc, Spring Boot test | Validation, unknown keys, class summaries, the key seed |
| Front-end logic | Jest with Babel | Key parsing, teacher decisions, CSV, API type guards, Redux reducer |
| Whole app | Playwright with axe | Marking a class end to end, adding a key, accessibility on every screen |

CI runs all four on every push (`.github/workflows/ci.yml`).

## Spec checklist

Where each skill in a typical government React role shows up in this repo.

| Skill | Where |
|---|---|
| React workflows: Redux and Flux | `web/src/store.ts`: Redux Toolkit slice, async thunks, one-way data flow |
| Material UI (MUI) | `web/src/components/results-step.tsx`: MUI DataGrid, themed in `web/src/index.tsx` |
| Node and npm | `web/package.json`, `web/package-lock.json` |
| JSX | `web/src/components/*.tsx` |
| Babel | `web/babel.config.js`: used by webpack and by Jest |
| Webpack | `web/webpack.config.js`: dev server with API proxy, production build with CSS extraction |
| JavaScript (ES6 and later) | Throughout `web/src`, written in TypeScript |
| MVC | Spring MVC controllers and JPA models in both services |
| Java 8 and later | Java 17: records, streams, lambdas, `Optional`, `Collectors.groupingBy` in `MarkingService.java` and `MarkingEngine.java` |
| Microservices (Java) | Two services talking over REST: `marking-service/.../KeysClient.java` |
| Spring Boot 2.6 | `pom.xml`: Spring Boot 2.6.15 with `javax.*` validation and persistence |
| CSS and HTML | `web/src/cteic-theme.css`, `web/src/index.html` |
| Government of Ireland Design System | `@ogcio/design-system-react` throughout, composable Header and Footer from `/next`, Cteic theme through the design-system CSS variables |
| Front-end unit testing | `web/src/**/*.test.ts` (Jest) |
| End-to-end testing (Playwright) | `web/e2e/mark-a-class.spec.ts`, with axe accessibility checks |

## Next

- Photo tally: photograph hand-marked papers and total the margin marks. See `docs/photo-tally.md`.
- Oral practice: record yourself describing a picture sequence and play it back.
