# PostHog Audit Report

## Summary

The browser-only `posthog-js` integration is installed, current, initialized once in the canonical Next.js client instrumentation entry point, and configured through environment variables. No project source files were changed by this read-only audit; only `posthog-audit-report.md` was updated. The main follow-ups are adding a first-party reverse proxy and addressing four open PostHog configuration findings.

**Counts**

- **Errors**: 0 (must fix)
- **Warnings**: 2 (should fix)
- **Suggestions**: 3 (nice to have)
- **Passes**: 11

**Problematic items** _(only `error`, `warning`, `suggestion` — no passes)_

| Severity | Area | Check | File | Details |
|----------|------|-------|------|---------|
| `warning` | Event Capture | Captures route through a reverse proxy | `instrumentation-client.ts:4` | Browser PostHog uses the direct PostHog ingest host rather than a first-party reverse proxy, so blockers may drop captures. |
| `warning` | Live Data | Authorized URLs not configured | — | Add each owned production and staging domain under Project settings → Authorized URLs; confirm ownership before adding domains. |
| `suggestion` | Live Data | Error alerts not wired | — | No alert is wired for issue-created, issue-reopened, or issue-spiking events. |
| `suggestion` | Live Data | Issue summaries disabled | — | Issue summaries are disabled in Error Tracking. |
| `suggestion` | Live Data | Rate limits not configured | — | No project or per-issue ingestion rate limit is configured. |

## Recommended actions

1. **Event Capture · Captures route through a reverse proxy** — Browser events are sent directly to PostHog rather than through a first-party reverse proxy. _Why it matters:_ Tracking blockers can drop browser events, biasing funnels, experiments, and replay coverage toward users without blockers. _Fix:_ Configure a supported first-party proxy and point `api_host` at it from `instrumentation-client.ts:4`. See [proxy docs](https://posthog.com/docs/advanced/proxy).
2. **Live Data · Authorized URLs not configured** — The project has no authorized URL allowlist. _Why it matters:_ Web analytics filters and toolbar redirects may behave incorrectly, while adding unverified domains would weaken a security boundary. _Fix:_ Add only explicitly confirmed production and staging domains under Project settings → Authorized URLs. See [web analytics docs](https://posthog.com/docs/web-analytics).
3. **Live Data · Error alerts not wired** — No issue-created, issue-reopened, or issue-spiking alert is configured. _Why it matters:_ Newly introduced or rapidly worsening exceptions can remain unnoticed and affect users longer. _Fix:_ Configure the relevant Error Tracking alerts and route them to a monitored destination. See [alert docs](https://posthog.com/docs/error-tracking/alerts).
4. **Live Data · Issue summaries disabled** — AI-assisted issue summaries are disabled. _Why it matters:_ Error triage can take longer without generated context for grouped exceptions. _Fix:_ Enable issue summaries if they fit the team's Error Tracking workflow. See [error tracking docs](https://posthog.com/docs/error-tracking).
5. **Live Data · Rate limits not configured** — Project and per-issue ingestion rate limits are absent. _Why it matters:_ An exception storm can consume ingestion capacity and obscure the underlying failure. _Fix:_ Configure project and per-issue limits under Error Tracking → Settings. See [error tracking docs](https://posthog.com/docs/error-tracking).

## Full audit

### Installation

Whether the PostHog SDK is present, current, and initialized the way the framework expects. Everything downstream depends on this: a missing or stale SDK silently changes which events exist and which config options are honoured.

| Check | Status | File | Details |
|-------|--------|------|---------|
| PostHog SDK installed | `pass` | `package.json:16` | `posthog-js@^1.456.6` |
| SDK version up to date | `pass` | `package.json:16` | Installed ^1.456.6, latest 1.456.7 (same minor). |
| Initialization is correct | `pass` | `instrumentation-client.ts:3` | Browser SDK initializes at top level in the canonical Next.js 15.3+ client instrumentation file using configured environment variables. |
| One initialization per runtime | `pass` | `instrumentation-client.ts:3` | One browser-runtime initialization site found. |

#### Assumptions and blind spots

_No findings to qualify; the standard checks for this area passed cleanly._

### Identification

Whether the same human maps to one stable `distinct_id` across sessions, runtimes, and logins. Identity defects are the most expensive kind to fix after the fact, because they corrupt person counts, funnels, and retention retroactively rather than going forward.

| Check | Status | File | Details |
|-------|--------|------|---------|
| Stable `distinct_id` (not session UUID) | `pass` | — | No `posthog.identify()` call exists, so no unstable distinct ID was found. |
| `identify()` called before captures / flag evals | `pass` | — | No identify, custom capture, or identity-dependent feature-flag evaluation calls were found; not applicable. |
| Same `distinct_id` across client and server | `pass` | `instrumentation-client.ts:3` | Single runtime: only the browser runtime initializes PostHog. |
| `reset()` called on logout / account switch | `pass` | `components/Navbar.tsx:4` | No logout or account-switch flow found. |

#### Assumptions and blind spots

_No findings to qualify; the standard checks for this area passed cleanly._

### Event Capture

Whether events are named consistently, reach PostHog reliably, and cover the moments the business actually reasons about. Gaps here don't break anything visibly; they just leave the questions you want to ask unanswerable.

| Check | Status | File | Details |
|-------|--------|------|---------|
| Event names are static and consistent | `pass` | — | No explicit `posthog.capture()` calls found; no dynamic event names are present. |
| Captures route through a reverse proxy | `warning` | `instrumentation-client.ts:4` | Browser PostHog uses the direct PostHog ingest host rather than a first-party reverse proxy, so blockers may drop captures. |
| Key activation events captured | `pass` | — | No authentication or billing paths were detected; growth-event coverage is not applicable. |

#### Assumptions and blind spots

The scan checked explicit SDK calls and recognizable growth surfaces, but wrappers, tag managers, or externally emitted events may not be represented. The configured host confirms direct delivery in source, while actual blocker loss rates were not measured. Verify in live PostHog that expected pageviews and replays arrive after deploying a proxy.

### Live Data

What PostHog itself has already flagged for this project, read from its recommendations and health checks. These come from ingested data rather than source code, so they catch problems no static scan can see — stack frames that never resolve, syncs that keep failing, alerts nobody wired up.

| Check | Status | File | Details |
|-------|--------|------|---------|
| Open findings in PostHog | `pass` | — | 4 open findings from PostHog. |
| Error alerts not wired | `suggestion` | — | No alert is wired for: error-tracking-issue-created, error-tracking-issue-reopened, error-tracking-issue-spiking. Set them up in Error tracking → Alerts. |
| Issue summaries disabled | `suggestion` | — | Issue summaries are disabled in Error Tracking; enable them if AI-assisted summaries are desired. |
| Rate limits not configured | `suggestion` | — | No ingestion rate limit set for: project, per_issue. Set them in Error Tracking → Settings. |
| Authorized URLs not configured | `warning` | — | Add each owned production and staging domain under Project settings → Authorized URLs; confirm ownership before adding domains. |

#### Assumptions and blind spots

These findings reflect what PostHog has observed in the recent lookback window, so a project that has just started sending data, or one whose findings have not been recomputed yet, can show a clean area without being clean. The authorized-URL finding establishes only that the allowlist is empty, not which observed domains are owned. Confirm domains manually before adding them and re-run the audit after settings changes.

### Write report

This workflow check verifies that the local markdown report was created.

| Check | Status | File | Details |
|-------|--------|------|---------|
| Create posthog-audit-report.md | `pending` | — | Awaiting resolution immediately after this report is written. |

#### Assumptions and blind spots

This row is necessarily pending in the ledger snapshot used to render the report and is resolved after the file exists.

### Upload notebook

This workflow check verifies that the report was mirrored into a PostHog notebook.

| Check | Status | File | Details |
|-------|--------|------|---------|
| Write the report into a PostHog notebook | `pending` | — | Awaiting notebook upload and verification. |

#### Assumptions and blind spots

The notebook upload happens after the local report is complete, so this row is pending in the rendered snapshot. The notebook is read back to verify every section before the row is resolved.

## About this audit

The PostHog wizard runs this audit in stages: SDK installation → init correctness → identification → event capture → live data → this report. The early stages resolve checks against the project's source tree. The live-data stage reads what PostHog already computed from your ingested data — things no source scan can see, like whether stack frames actually resolve. Every result, pass or otherwise, is recorded in the ledger this report was generated from.

- `error` items break correctness now (events lost, identity broken). Fix first.
- `warning` items work today but cause subtle data-quality bugs. Fix when convenient.
- `suggestion` items are best-practice improvements with measurable upside.

Re-run `posthog-wizard audit` after applying fixes to refresh the ledger.
