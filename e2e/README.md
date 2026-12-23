# pp365-e2e

Playwright tests that run against the test tenant after the test channel has been deployed
(`.github/workflows/ci-channel-test.yml`, job "End-to-end smoke (test channel)"). The smoke tests
(`tests/smoke`) open the hub, a project and a program, wait for the SPFx canvas, check that the
expected web parts mount, and fail on browser errors that mean a bundle is broken. They only read,
apart from `document-template-dialog.spec.ts`, which creates a folder when the project's library has
none and deletes it again. The flows (`tests/flows`) follow user journeys; those that write to the
tenant, the idea flow among them, clean up after themselves. Which test covers which component:
`.development-guide/spfx/testoversikt.md`.

Before the tests, two setup steps run: `tests/auth.setup.ts` signs in, and
`tests/deployment.setup.ts` waits, for at most ten minutes, until the hub and the project home load
every bundle from the app catalog. Right after an upgrade SharePoint can still hand a page a
component's previous manifest, whose bundle the upgrade has removed; without the wait, the first
tests after a deployment fail on "Could not load ... in require".

No test sends usage statistics or catalog events to Prosjektportalen Assist: a test run is no
customer's usage. The `test` of `tests/fixtures/pp365.ts` gives every browser context the guard
(`guardTelemetry`): each page starts with the session flag `PP_DISABLE_TELEMETRY` set to `1`, and a
request to `assist.prosjektportalen.no/api/telemetry/**` that goes out all the same is answered with
204 in Assist's place. The two setup steps and the contexts a test makes itself
(`browser.newContext`) need it called by hand. Only `tests/smoke/usage-statistics.spec.ts` turns it
off (`test.use({ telemetryGuard: false })`): it captures what the hub and a project send, answers
with 204 itself, and checks the batch against the contract and the never-list at the hub's level,
and that a page with usage statistics on keeps nothing in the browser's storage that one with them
off lacks.

Local run:

```bash
cp .env.example .env   # fill in the values
npx playwright install chromium
npm test               # or: npm run test:ui
```

The Playwright CLI skill in `.claude/skills/playwright-cli` documents how to plan, generate and heal
tests interactively. See `.development-guide/spfx/testing.md` for the testing regime.

## Reports

In CI the job publishes the HTML report, traces included, to the test report site: a private GitHub
Pages site that only those with read access to its repository (every Puzzlepart member) can open
(`.tasks/publish-test-report.js`; setup in `.development-guide/ci/kontinuerlig-integrasjon.md`
«Testrapportsiden»). The link is under «End-to-end report» in the job summary on the run's page, and
the site keeps 7 days of runs. The artifact `playwright-report-test-channel` holds the same report
without the traces, since anyone signed in to GitHub can download this public repository's artifacts.

A report keeps every step of every test, passed ones too, and a trace every action's arguments:

- Never type a secret with `fill()`, `type()`, `pressSequentially()` or `insertText()`: the step's
  title holds the value (`Fill "<value>"`), and until 2026-10-14 every CI report held the test
  user's password. Use `enterSecret` in `tests/auth.setup.ts`: `fill('')`, then Chromium's
  `Input.insertText`, a protocol call that is no step of the report.
- A failed test's `error-context.md` holds an ARIA snapshot of the page with every input's value,
  password fields too: an `afterEach` in `tests/auth.setup.ts` blanks them before it is taken, and
  the public artifact leaves the sign-in's results (`test-results/auth.setup*`) out.
- The `setup` project, the sign-in, is not traced in CI (`trace: 'off'` in `playwright.config.ts`;
  locally `--trace on` and UI mode override it).

## Checking a fix on the tenant before it is deployed

`tests/local/*` load a solution's *local* bundle onto the real page through SPFx's debug manifests
and make the same assertions as their `tests/smoke/*` counterparts. They are ignored unless asked
for, since they need a dev server:

```bash
cd SharePointFramework/ProjectWebParts && npx heft start --nobrowser   # serves https://localhost:4321
cd e2e && npx playwright test tests/local/timeline-list.spec.ts          # with E2E_LOCAL_BUNDLE=1 in e2e/.env
```

The browser is launched with the self-signed dev certificate accepted and Chromium's local-network
check disabled, which is what makes a public SharePoint page able to load scripts from localhost.

For the compact command bars, serve `PortfolioWebParts` instead and run
`npx playwright test tests/local/overview-command-bar.spec.ts`. This read-only spec checks the
portfolio overview, aggregated overview, benefit overview on both the hub and the project,
portfolio timeline and resource allocation at 1440, 1024, 768 and 320 px. It checks the same 8 px
top spacing as the portfolio overview, proves that each uses its local bundle and scans the
command bars with axe. To check the project timeline, serve `ProjectWebParts` and run
`npx playwright test tests/local/project-command-bar.spec.ts`.
The same layout assertions run against deployed pages in `tests/flows/list-layout.spec.ts`,
including the program overviews and the project and program timelines.

`tests/local/idea-module.spec.ts` runs the idea flow of `tests/flows/idea-module.spec.ts` with the
local `PortfolioWebParts` bundle, twice: in the hub's own idea process and in one the flow adds,
as on the shared test hub. It writes to the hub, so point `E2E_BASE_URL` at a hub with the
templates of 1.16 that is safe to write to, serve the bundle with the channel of its idea module's
page and name that channel in `E2E_CHANNEL` (`main` on a hub installed from the main channel's
package: the flow finds the module by the channel's id, since its page is a single web part app
page with no feature tag), and run it on a stored session without signing in again
(`--project=chromium --no-deps`).
A dev server on another port than 4321 takes `DEBUG_MANIFESTS` with its manifests' address.

The dev build must carry the component ids of the channel the page uses (the test tenant's hub
and program pages are on the test channel), or the page never asks the dev server for a bundle:
`npm run watch` applies them through `prewatch`. Before a bare `npx heft start`, run
`npm run prewatch` first, and `npm run postwatch` after stopping it, with `SERVE_CHANNEL=test`
in the solution's `.env`. This also generates the solution configuration the channel swap needs.
Setting the variables in the `.env` files works in every shell; a
`VAR=value command` prefix works only in bash and zsh.

## Measuring the footer's placeholders on list pages

On some loads of a list page SharePoint never defines its placeholders (SharePoint/sp-dev-docs#11070).
It still hands the footer, an application customizer, content for the bottom placeholder, but in
an element that is not in the page, so the footer renders where no one sees it. Measured on
2026-11-04: the footer showed in exactly the loads where SharePoint raised the placeholders'
change event.
`tests/diagnostics/placeholders.spec.ts` measures how often, and keeps the logs Microsoft asked
for. It loads a custom list on the hub and the project's document library 20 times each
(`PLACEHOLDER_LOADS`), in one browser context (a warm cache) and in a fresh context for each load
(a cold cache), with the footer's placeholder trace on. A load that had to sign in again (the
test user's session lasts about ten minutes) is made again and not counted. It asserts nothing,
takes half an hour or more, and never runs in CI:

```bash
cd e2e && npx playwright test tests/diagnostics   # with E2E_PLACEHOLDER_DIAGNOSTICS=1 in e2e/.env
```

The results go to `e2e/placeholder-diagnostics/<time>/`, which git ignores. `summary.md` holds the
counts, and the trace of each load where the footer did not show. The footer counts as shown when
a button a user can see is in the bottom placeholder. Until 2026-11-05 the spec waited for the
first button, the hub's site settings, which is hidden on a project, so the library's earlier
counts say «missing» for every load: read «Its content in the page» there. «Bottom placeholder taken»
counts what SharePoint reported; «Its content in the page» counts the loads where that content
really was in the document (the trace's `connected`, in builds from 2026-11-05). Next to it are
each page and cache's loads as JSON. `logs/` holds the console of those loads, and of the first
load with the footer for comparison. The tenant's name, the sites' paths, e-mail addresses and
tokens are replaced. The console logs still hold the tenant's trusted script sources (in Content
Security Policy errors), its Microsoft Clarity tag and the URLs of SPFx's sign-in frames: take
those lines out before you share a log, as was done for the reply on #11070.

The trace is in the footer itself (PortfolioExtensions, `src/extensions/footer/placeholderTrace.ts`),
so it needs a deployed build that has it. In a browser of your own, run
`localStorage.setItem('pp365.debug.placeholders', '1')` in DevTools on the site, open the list in
new tabs, and read the console lines that start with `[pp365 placeholders]`.
`localStorage.removeItem('pp365.debug.placeholders')` turns it off again.
