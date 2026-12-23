# UpdateHub compatibility tracking

Status: planned, not enabled. Profile: Chrome MV3.

Implementation and acceptance criteria: [tracking issue](https://github.com/denkz0ne/LinkCrawler_chrome/issues/6).

- Before every release, review the shared UHDS protocol, SDK/adapter, supported schema and security requirements, pin the tested revision, and record compatibility test results.
- Preserve native installation/update policy and stable application identity; use immutable, verified full packages, separate credentials, approved installer or adapter.
- Automatic updates must be independently disableable per installation, persist across updates and reboots, and leave manual updates available. No server override.
- No production automatic update until the shared security/recovery and platform acceptance gates pass. Public installations must not depend on a private update service.
- Use supported extension update channel only; preserve local storage and pending collection; no transfer of collected links/passwords; no browser policy bypass.

Internal service details, credentials and private repository URLs are intentionally not published.
