# LinkCrawler_chrome

Local Chrome extension for collecting download/share links and archive passwords from web pages and the Windows clipboard, then sending a user-selected batch to JDownloader 2 (JD2).

**Status:** v0.1.4 alpha source available; live Windows/Chrome and JD2 verification pending.

## Install the alpha

Download the repository ZIP, extract it, then load the `extension/` folder via Chrome Developer mode → Load unpacked. See [installation and JD2 setup](extension/INSTALL.md). The current transport is Folder Watch (.crawljob), written directly into the user's selected directory rather than the Chrome Downloads manager; direct global password DB insertion is not yet implemented. Use the manual archive-password copy fallback. Run `npm test` for parser tests.

## Workflow

1. Start a temporary collection session in the Chrome side panel.
2. Browse webmail, customer portals, chats, archives and Pastebin-like pages. The crawler scans newly displayed content, including dynamically opened messages.
3. Optionally copy text or rich HTML from Outlook, Teams, Word or other desktop apps into the system clipboard. The clipboard watcher adds the results to the same basket.
4. Stop collecting. Review, filter, check/uncheck individual links and passwords.
5. Explicitly send selected links, associated access PINs and archive passwords to JD2. JD2 handles link resolution, downloading and extraction.

No automatic download submission during collection. No server, Docker, external database, AI, telemetry or mandatory cloud service. The browser must remain running for browser-only clipboard monitoring.

## Optional JD2 detection catalog

In Detection settings, choose Sync local JD2 to import host and crawler plugin domains and aliases from the local JD2 API. This is opt-in and refreshes on Start, with a cached fallback. New/uncertain candidates are shown unchecked. Search in Useful also searches hidden candidates. See INSTALL.md for localhost-only setup and limits.

## Documentation

- [Functional specification](docs/SPECIFICATION.md)
- [Technical architecture and JD2 integration](docs/ARCHITECTURE.md)
- [Parser and classification rules](docs/PARSER.md)
- [Implementation roadmap and acceptance tests](docs/ROADMAP.md)

The extension is a collection and review layer, not a replacement for JD2 LinkGrabber or a download engine. All captured material is local and temporary; JD2 is the authoritative persistent archive-password store.

Examples in this repository must use synthetic links and secrets only.
