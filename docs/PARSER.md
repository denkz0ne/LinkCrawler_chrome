# Parser design and rules

## Input and output
Sources: DOM anchor href and visible labels, visible text nodes including pre/code, tables/lists, plain URLs, scheme-less recognized hosts, clipboard text/plain and text/html (parse inertly; never fetch embedded resources), manual input. Selected safe data-url/data-href attributes may be inspected; not arbitrary scripts, hidden credentials or forms. Use DOM URL resolution for relative links, retaining only relevant HTTP(S) candidates; reject javascript:, data:, file:, blob: and mailto: for dispatch. Optional explicit rule-based deobfuscation of hxxps or [.] and recognized redirect wrappers; do not blindly decode entire URLs or resolve redirects over the network.

Each result stores ID, original URL, conservative dedup key, service/type, display label, source event/tab/document, first/last seen, occurrence count, group ID, selected flag, associated candidate IDs, dispatch state. Password candidate stores exact string, kind archive/access/unknown, source/group, associated link IDs, confidence/reason, selected flag. Keep only minimal contextual metadata, not raw messages. For clipboard avoid falsely attributing content to foreground browser page.

## Classification
Known share patterns by service (host and path, not substring spoofing), direct file extensions in URL paths, unknown HTTP(S) candidates. Separate source domain from target domain. Whitelist/blacklist and editable rule sets; known/download candidates selected by default, unknown candidates unchecked; suppress obvious signature/social/tracking/navigation/assets via rules, allow user to reveal excluded candidates. Do not promise support for every host; JD2 resolves selected URLs.

## Normalization and dedup
Extract from both href and visible text without double counting. Resolve HTML entity encoding only in the appropriate HTML layer, trim surrounding punctuation carefully (balanced parentheses), preserve case-sensitive paths, query parameters, signed tokens and fragment keys. Normalize hostname and scheme where safe; do not remove query keys, fragments, trailing slashes or reorder parameters globally. Keep original exact dispatch URL. Provider-specific canonicalization only where proven equivalent. Preserve distinct protected shares, versions and multipart links. Repeated pages/clipboard content merge source occurrences without resetting user selection. Reject malformed or unsafe schemes. Allow explicit re-add after dispatch.

## Password/PIN rules
Dictionary initially SK/CZ/EN, later DE/PL; examples: heslo, password, pass, pwd, pw, PIN, access code, prístupový kód, heslo na stiahnutie, heslo na rozbalenie, ZIP/RAR/7z password, extract password. Preserve case, punctuation, spaces inside quoted values, Unicode and leading zeroes in PINs. Never auto-correct. Do not collect unrelated login/password fields, MFA/OTP or codes without download context.
- Explicit archive wording -> archive; explicit access wording -> access; generic wording -> unknown until context/manual review.
- Same line or table row, nearby labeled block, explicit reference/name and grouping outrank mere proximity. Shared-password wording can associate with all links in a bounded group; explicit exceptions override. Different messages and unrelated pages are not one password group merely because collected in one session.
- Delayed clipboard password: retain bounded recent group metadata within session, propose association when ambiguous, require review before using as access PIN. Password-only clipboard events allowed when clearly labeled; no arbitrary clipboard string harvesting.
- Archive candidates selected by user go to JD2 global store via verified adapter; if linked, optionally also per-job. Access PINs only to linked URL(s), no global archive DB unless user explicitly reclassifies. Unknown candidates unchecked until resolved by user. No persistent extension password history.
- Keep rules deterministic, editable and versioned; regex validation and limits (avoid catastrophic backtracking); test fixtures cover false positives and unusual formatting.

## Examples (synthetic)
- Two share URLs followed by "heslo k obom: 0012" -> two links, one ambiguous shared candidate; user sets archive/access.
- URL + "PIN: 0042" + "ZIP heslo: A b!#" -> preserve both exactly, separate access and extraction.
- Anchor "Stiahnuť TU" with href -> link despite absent URL in plain text.
- Code block with 50 links -> 50 unique candidates, no navigation required.
- MEGA URL with #key and signed link with ?token=... -> preserve full input.
- Same URL in DOM and clipboard -> one row, both occurrences.
- Footer/social link -> excluded or unchecked; login form and OTP ignored.
- Different mail with same PIN text -> separate association groups, global archive password dedup only after explicit selection.
