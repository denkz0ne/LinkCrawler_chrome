# LinkCrawler v0.1.2 — alpha

1. Download the repository ZIP and extract it.
2. Open chrome://extensions, enable Developer mode, click Load unpacked and select the extension directory.
3. Click the LinkCrawler toolbar icon to open its side panel. Start and approve optional website permissions if you want DOM collection. The clipboard watcher is experimental; manual paste is always available.
4. In JDownloader 2 enable Settings → Extensions → Folder Watch. Configure its watched folder to the Chrome Downloads/LinkCrawler folder. If it does not exist yet, create it or export a test batch. Disable JD2's own clipboard monitor to avoid duplicate/early imports.
5. Collect, Stop, review links and password candidates. Change unknown password types explicitly; assign passwords to selected links if needed. Export to JD2. Automatic download start is off by default. Verify imported links in JD2.

Folder Watch supports per-job downloadPassword and extractPasswords. This alpha does NOT insert into JD2's global archive password DB; use Copy selected archive passwords and manually paste into JD2's archive password list. No cloud API or background server is used. Chrome export completion is not JD2 acceptance; JD2 moves processed files to added even on some errors. Remove processed crawljob files containing plaintext passwords from the watched folder/added when no longer needed; Chrome download history may also retain export data. Keep Chrome's download location local.

Known alpha limits: top-level active tab only; full visible text snapshot on debounced DOM changes (incremental optimization later); heuristic password association; some links in iframes or inaccessible DOM not collected; clipboard polling can miss rapid changes or fail when unfocused; no live Windows/JD2 integration validation yet. Website rules affect future scans only. Browser restart clears temporary basket. No actual provider download verification. Use synthetic data for smoke tests first.

## Export troubleshooting
Version 0.1.2 uses binary MIME instead of application/json to avoid the unwanted JSON suffix. A completed export is checked for its actual LinkCrawler/batch-*.crawljob filename. Chrome download policies or other extensions may still force a dialog or rename; disable "Ask where to save each file before downloading" in chrome://settings/downloads if necessary. Check the displayed full destination against the JD2 watched folder. Failed exports remain selected for retry. The Useful filter shows known share/download candidates only; Other links remain accessible.