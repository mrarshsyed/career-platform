# Package 3 dependencies

Approved by the owner on 2026-12-05 (DEC-3-1, DEC-3-2). Versions were checked against PyPI on 2026-12-05 and installed together without conflicts (`pip check` is clean). The frontend gains **no** new dependencies.

## Runtime (backend)

| Package | Version | Licence | Purpose |
|---|---|---|---|
| pypdf | 7.2.0 | BSD-3-Clause | Text extraction from uploaded PDFs, in a resource-limited subprocess. Pure Python, no dependencies |
| reportlab | 5.1.3 | BSD | Generating basic PDF CVs with an embedded TrueType font |

Installed with reportlab (not pinned directly, as for earlier transitive dependencies; hash pinning remains IMP-049): pillow 13.0.0 (MIT-CMU) and charset-normalizer 3.5.3 (MIT).

## Written in-house instead of adding a library

| Need | Approach | Reason |
|---|---|---|
| DOCX text extraction | `zipfile` plus `xml.etree.ElementTree` read only `word/document.xml` (and nothing else), with limits on archive members and uncompressed size, and a refusal of any XML declaring a DTD | Avoids lxml, a large C extension, on the untrusted-upload path. A refused DTD prevents entity-expansion attacks; ElementTree never fetches external resources |
| DOCX generation | `zipfile` writes a minimal WordprocessingML package (content types, relationships, styles, document) | A basic CV needs headings, paragraphs and bullet lists only |
| Untrusted-file isolation | The text extractor runs as `python -I <script>` in a subprocess with CPU, memory and file-size limits (`resource.setrlimit`) and a wall-clock timeout. The script imports no Django code | A parser crash, hang or memory blow-up kills only the subprocess |

## Bundled font

| File | Source | Licence | SHA-256 |
|---|---|---|---|
| `backend/apps/documents/fonts/NotoSans-Regular.ttf` | notofonts/notofonts.github.io, `fonts/NotoSans/hinted/ttf/` | SIL Open Font License 1.1 (`OFL.txt` alongside) | `478c558ea716033cd60c03438f628dfa75694dcf6b5f6d505a2f05fd2b4f3823` |
| `backend/apps/documents/fonts/NotoSans-Bold.ttf` | as above | as above | `1df075a380fc7cb898acf64c1f7b3b4dd780de3caa860178bf929de35817a913` |

Noto Sans covers Latin, Greek and Cyrillic. Characters it cannot draw (for example Arabic, CJK) make PDF generation return `409 unsupported_characters` naming the field. DOCX does not embed fonts, so the reader's fonts render it, and it stays available. Arabic shaping and right-to-left layout are a recorded limitation (IMP register).
