# Roadmap and acceptance tests

Design-only backlog. Priorities are proposed, not implemented.

## P0 – technical spikes (before committing to transport)
- [ ] Windows clipboard proof: Chrome foreground/background/minimized, side panel closed, native Outlook plain and HTML clipboard, rapid copy sequence, worker suspended, Stop, browser exit. Determine polling limitations and capture failures; manual paste fallback. Chrome-only cannot read after browser exit.
- [ ] JD2 local transport proof: exact JD2 build, loopback CNL, Folder Watch job and global archive DB via documented API or supported local mechanism. Confirm protected share PIN and archive password separately, password-only submission, multi-password archive candidates, extraction fixture, failure acknowledgments. No unapproved cloud or config-file edits.
- [ ] Chrome permissions and active-tab scope prototype; verify optional grants across navigation and SPA webmail.

## P1 – functional MVP
- [ ] MV3 scaffold, session controller and toolbar state.
- [ ] DOM initial scan and incremental MutationObserver with navigation/tab changes, bounded debounce, Start/Stop lifecycle.
- [ ] Clipboard offscreen watcher and manual paste; HTML anchor extraction.
- [ ] Shared URL and secret parser; service patterns, contextual association, dedup and source groups.
- [ ] Side panel checkboxes, bulk selection, search/group/filter, password review, status and clear session.
- [ ] Verified JD2 transport: send chosen links/PINs and selected archive passwords; preserve failed/unselected items, no auto-dispatch.
- [ ] Options: independent source toggles, scope, editable rules, whitelist/blacklist, user-selected transport preferences.
- [ ] Privacy review, unit tests and browser integration fixtures, install-unpacked instructions and ZIP build.

## P2 – refinements
Optional imports TXT/CSV/EML/HTML, user rule editor with test preview, multipart grouping, advanced filters, keyboard shortcut, localized UI, large-session ergonomics, configurable timeout; optional native helper only if explicitly approved after P0.

## Acceptance matrix
| Case | Expected |
|---|---|
| Start, open 20 webmail messages without reload | Newly rendered links accumulated once; no submissions |
| Gmail/Outlook web SPA, expanded thread and lazy load | New content collected; unrendered messages not claimed |
| Stop and keep browsing/copying | Zero new rows; existing basket preserved |
| Chrome running, copy native Outlook text/HTML | Relevant URLs and labeled secrets captured or explicit unsupported/fallback status |
| Same link on two pages + clipboard | Single row, multiple occurrences; manual checkbox unchanged |
| 100 mixed links, code blocks, raw text, rich anchors | Unique valid URLs and reasonable classification; responsive UI |
| Unknown host and signature | Unknown unchecked; footer filtered/reviewable |
| Signed queries, MEGA fragments, multipart archive | Exact usable URLs preserved |
| Generic password, multiple nearby URLs, separate unrelated mail | Candidate shown; no unsafe cross-message assignment |
| PIN 0042 plus archive password with spaces | Correct types/values, access scoped to link |
| Selected archive passwords without links | Global insertion if supported, otherwise clear fallback |
| Submit subset, JD2 offline/partial failure | Only selected data sent; failures retained; no fabricated acknowledgement |
| JD2 actual download and extract fixtures | Correct access and extraction when provider/plugin supports it |
| Worker suspend/restart, panel closes | Basket/active state consistent while browser session exists |
| Chrome restart or extension reload | Collector OFF, transient secrets cleared |
| Malicious DOM, huge input, regex abuse | No code execution, credential leakage or UI freeze |
| Disabled extension/permission revoked | Collection stops or clearly reports unavailable |

Use synthetic test data only. Unit-test pure parsing/dedup/association modules with a lightweight JS runner; browser integration tests using controlled DOM/SPA fixtures; mock transport tests and opt-in real local JD2 smoke tests. CI proposal: lint, unit tests, manifest validation, package ZIP; no secrets or real customer data in repo or CI artifacts. Define performance baseline on actual target Chrome/Windows machine; do not promise a polling frequency that cannot be sustained.
