# LinkCrawler v0.1.1-alpha

- Fix export: binary MIME, explicit .crawljob filename, saveAs disabled, completed destination validation and persistent export status. Failed exports keep selected links for retry.
- Redesigned compact side panel: Useful links by default, Other/All/Selected/Exported filters, groups by domain, counters, collapsed password and advanced sections, light/dark theme.
- Common provider homepages and navigation no longer selected as share links.
- Regression tests for filename, payload and navigation filtering.

JD2 import of the previous JSON content after manual renaming was confirmed by the user. The new browser filename behavior still requires live Chrome verification. Chrome download settings or policies may force a dialog. Folder Watch export is not a JD2 acknowledgment. Global password DB insertion remains a manual fallback; no server or cloud API.