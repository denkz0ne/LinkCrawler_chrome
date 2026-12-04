# LinkCrawler v0.1.2-alpha

- Fix Webshare.cz hash-routed and ordinary file links, legacy MEGA fragment links, broaden recognized hosting domains.
- Collect bare domain/path links even on unfamiliar hosts; surface plausible share/download routes and download labels as unchecked Possible download candidates in Useful.
- Collect current page URL, improve DOM scan scheduling on constantly changing pages, and prioritize usable candidates over unknown navigation noise in bounded baskets.
- Add regression tests for URL variants and large noisy batches.

Detection is heuristic, not a guarantee of JD2 plugin support. The extension still cannot access inaccessible frames or unopened messages. Browser/JD2 live tests remain pending. Folder Watch export from 0.1.1 is unchanged.