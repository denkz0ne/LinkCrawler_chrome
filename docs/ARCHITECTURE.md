# Technical architecture

Proposed, not yet implemented. Prefer vanilla JS modules, HTML/CSS, Manifest V3, minimal dependencies, Windows/Chrome first. Keep browser APIs behind testable adapters.

## Components and event flow
- Content script: initial DOM scan, MutationObserver for added/changed nodes/attributes, debounce ~300–500 ms, navigation/SPA awareness, scan only accessible rendered content and relevant anchor targets. Browser navigation/tab/window focus events coordinate scope; disconnect observers immediately at Stop. Content scripts never read session secrets directly.
- Offscreen document: CLIPBOARD reason, clipboardRead permission; polling only when active, compare content fingerprint, plain and HTML ingestion. Test supported clipboard API/focus behavior rather than assume navigator.clipboard or deprecated paste APIs work. Close offscreen document on Stop; expose health and manual-paste fallback. No guarantee while Chrome is fully closed.
- Service worker: authoritative session controller, validate sender/active session, serialize batched updates, deduplicate, handle dispatch, persist ephemeral state using chrome.storage.session (trusted contexts only; survives worker suspension but not browser restart, extension update/reload/disable). chrome.storage.local for non-sensitive settings only; no sync. Avoid relying on long-lived worker timers.
- Shared pure parser: extraction -> normalization -> classification -> secret candidate extraction -> contextual association -> deduplication. No network during parsing; bounded work, input length and mutation limits; no eval or remote code.
- Side panel: reactive basket view; UI sends validated commands, renders strings with textContent, no raw HTML injection. Toolbar badge shows active status/count. Options page edits host rules, exclusions, source preferences and transport settings.
- Transport abstraction: capability probe, addLinks, addArchivePasswords, return per-operation status, no secrets in logs. Prefer local integration; separate archive-password storage from per-link access password.

## Permissions
storage, sidePanel, scripting, offscreen, clipboardRead, contextMenus and optional host permissions for user-approved web scope; local JD endpoint permission only if chosen. Evaluate tabs/webNavigation/downloads only where necessary. activeTab alone cannot grant continuous access across arbitrary navigations; use explicit optional host grants for broader crawling and explain permission scope. Restricted chrome:// pages, Chrome Web Store, inaccessible frames, closed shadow roots, virtualized/offscreen messages and enterprise policies are real limits. Do not attempt to bypass browser restrictions. Frame support only with appropriate permission and visibility scope.

## JD2 integration: feasibility gate first
User requires global archive password DB in JD2, not an extension-owned persistent store. A download PIN/password is distinct and must accompany its relevant URL. Multiple archive password candidates may also be attached to a job; never spray PINs across unrelated hosts.

Evaluate these adapters in order of suitability, not as guaranteed equivalent:
1. Local Click'n'Load (typically loopback port 9666): test current JD2 endpoint, extension host access, POST/CORS/auth/origin rules and accepted fields; validate real link and password transfer. Local CNL does not automatically imply access to the full MyJDownloader API.
2. Folder Watch .crawljob: documented fields text, downloadPassword, extractPasswords, packageName, autoConfirm, autoStart, extractAfterDownload. Candidate reliable no-cloud link transport with per-job secrets. Test exact JSON/text format against current JD2. Chrome downloads API can write only relative to the configured Downloads folder, so configure JD2 watch directory accordingly. Jobs can contain plaintext secrets: cleanup processed files/history responsibly, document residual artifacts. File export success is not proof of JD2 ingestion.
3. MyJDownloader API: documented /linkgrabberv2/addLinks and /extraction/addArchivePassword. The latter is the intended global password DB operation. Test whether a supported local/direct path exists without cloud account; if not, MyJDownloader authentication is optional and requires user approval. Do not claim CNL or crawljob writes the global password DB. Possible JD2 EventScripter-assisted import or optional native bridge only after investigating supported interfaces; never edit live JD2 configuration files directly.

MVP integration must prove archive password insertion and subsequent extraction of a known fixture, plus protected share access where supported. If local global insertion cannot be confirmed, expose a clearly labeled manual password export/import or per-job extraction fallback, not a false success. Do not silently send secrets to cloud. Disable JD2 built-in clipboard monitoring when needed to prevent competing automatic ingestion; user configuration, not forced.

Link support depends on JD2 plugins and provider access. Google Drive, Dropbox, OneDrive, SharePoint, WeTransfer, SwissTransfer, TransferNow, MEGA, MediaFire, Úschovna, Ulož.to, Stiahni.to and unknown hosts are detection examples, not claims of downloader support. Never strip signed queries or MEGA fragment keys, bypass authentication, or download during collection.

## Official references
- https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- https://developer.chrome.com/docs/extensions/reference/api/offscreen
- https://developer.chrome.com/docs/extensions/reference/api/storage
- https://developer.chrome.com/docs/extensions/reference/api/downloads
- https://support.jdownloader.org/en/knowledgebase/category/folder-watch
- https://my.jdownloader.org/developers/index.html

Document live compatibility findings (Chrome version, JD2 build, OS, transport, tested capabilities) before implementation decisions are finalized.
