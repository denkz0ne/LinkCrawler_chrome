# Functional specification

## Scope and requirements

A local-only Manifest V3 Chrome extension for deliberate, temporary bulk collection of download links and accompanying secrets from arbitrary web pages and clipboard content. Typical use: browse dozens of customer emails and shared-file portals, collect all candidates without interrupting work, review once, send the chosen batch to JD2.

### Session workflow
- Default state OFF after browser startup. Explicit Start/Stop; independent Page Crawler and Clipboard Watcher toggles. Stop freezes collection but preserves the basket; Start resumes it. Closing the side panel does not stop an active session. Clearly visible toolbar badge and status; optional auto-stop timeout.
- Default web scope: foreground active tab in the focused browser window; do not silently crawl background tabs. Optional explicitly enabled tab/domain scope. Scan current page on Start, navigation, tab activation and meaningful DOM changes.
- Clipboard source covers Chrome and native Windows Outlook, Teams, Word, PDF viewers and other apps while Chrome is running. Read text/plain and text/html when supported, never modify the clipboard merely to read it. Capture only changes during an active session; no ingestion of old contents unless explicitly requested.
- Manual paste/selected text/context-menu import is an explicit fallback. Clipboard-only mode is useful during desktop work.
- No automatic crawling of unopened messages, following links, logging in, fetching attachments or downloading. Capture only content already available to the user; attachment/import handling can be a later enhancement.
- Collection is not dispatch. Nothing is sent to JD2 until explicit user action.

### Basket UI (Chrome Side Panel)
- Start/Stop, independent sources, counters for unique URLs/passwords/duplicates, active scope, clipboard health.
- Each row: checkbox, domain/service, full URL (copy/reveal), label/file name if known, source page or clipboard event, grouping, linked password/PIN indicator, classification and status.
- Check/uncheck all, select visible/filter results, invert selection, search, sort, group by service or source; unknown links visible but unchecked by default. Recognized shares/direct download links checked by default. Keep manual selection across rescans and deduplication.
- Separate password candidates list with independent checkboxes, masked by default, reveal/edit/delete, type (archive/access/unknown), source and associated links. Select archive passwords even when no new link is selected. Allow manual assignment and adding missing values.
- Review uncertain candidates; user can override classification or association. Do not silently misclassify an access code as an archive password.
- Send selected to JD2; clear session separately; remove only acknowledged items, retain failed/uncertain and unselected items. Pending/dispatched/acknowledged/failed states are distinguishable; retry only failed items.
- Large batches (dozens or hundreds) must remain responsive; no per-link modal dialogs. Optional package naming/grouping and auto-start are user settings; default LinkGrabber review.

### Privacy and boundaries
No backend, paid service, AI, telemetry, browser-history sync, IMAP account, independent persistent password database, or download manager. No extraction of login forms, OTPs, cookies, hidden tokens or unrelated credentials. No scanning when disabled, no incognito by default, no credential logging. Session-only basket; warn on browser restart or extension reload if appropriate. Persistent settings contain rules/preferences only. Never persist full email/clipboard contents. No transmission to unrelated hosts. Treat page content as untrusted data; render text safely, never execute embedded code. Only selected URL/password data may be transmitted to configured JD2 destination. No authentication bypass; user-provided access credentials only.

### Later ideas (not MVP requirements)
Import TXT/CSV/EML/HTML locally; optional custom per-site rules; bulk grouping of multipart archives; keyboard shortcut; local native clipboard helper only if pure extension approach proves unreliable and explicitly approved. No autonomous mail harvesting or server deployment.
