# LinkCrawler v0.1.3-alpha

- Provider-independent candidate classification: opaque identifiers, query/hash shares, download context and offline Outlook Safe Links decoding.
- Optional localhost-only JD2 plugin catalog sync via documented /plugins/getAllPluginRegex, domain and literal alias hints, cached fallback and automatic refresh on Start after opt-in. No collected links/passwords sent during sync; no remote Java regex execution.
- Scan accessible frames and detect downloadable anchors; report bounded capture truncation instead of hiding it. Search also reveals hidden links, with compact useful-first default UI.
- Regression tests for unknown hosts, redirect decoding, duplicate promotion and mocked catalog import.

JD2 catalog endpoint must be tested with the user's local installation; catalog domains are hints, not proof of working downloads. Folder Watch export is unchanged. Closed or inaccessible content and some browser restrictions still limit capture.