"""Synthetic CVs for development and tests, never real people.

- ``synthetic_cv_lines`` writes a fictional CV in a simple, fixed layout;
- ``pdf_bytes`` and ``docx_bytes`` render those lines as a real PDF or DOCX;
- ``respond`` is the AI ``test`` provider's answer to ``cv.extract``: a deterministic,
  rule-based reading of that layout. It never follows instructions in the text; it
  only parses it. Drafts it produces record ``provider = test`` and are labelled
  synthetic in the UI.
"""

from __future__ import annotations

import io
import json
import re
import zipfile
from xml.sax.saxutils import escape

SECTIONS = ("SUMMARY", "EXPERIENCE", "EDUCATION", "SKILLS", "LANGUAGES", "CERTIFICATIONS")
_RANGE = re.compile(r"^(\d{4}-\d{2})?\s*to\s*(\d{4}-\d{2}|present)?$", re.IGNORECASE)
_LEVELS = {
    "elementary": "elementary",
    "limited working": "limited_working",
    "professional working": "professional_working",
    "full professional": "full_professional",
    "native": "native",
}


def synthetic_cv_lines(
    *,
    name="Layla Example",
    headline="Data Analyst",
    location="Dubai, United Arab Emirates",
    summary="Analyst with three years of experience in retail reporting.",
    extra_summary: str = "",
) -> list[str]:
    lines = [name, headline, location, "SUMMARY", summary]
    if extra_summary:
        lines.append(extra_summary)
    lines += [
        "EXPERIENCE",
        "Data Analyst | Example Retail LLC | Dubai | 2021-03 to Present",
        "Built weekly sales dashboards.",
        "Junior Analyst | Sample Trading Co | Sharjah | 2019-06 to 2021-02",
        "Prepared monthly stock reports.",
        "EDUCATION",
        "BSc | Statistics | Example University | 2015-09 to 2019-06",
        "SKILLS",
        "SQL, Python, Excel, Power BI, sql",
        "LANGUAGES",
        "English (full professional), Arabic (native)",
        "CERTIFICATIONS",
        "Example Data Certificate | Example Institute | 2022-05",
    ]
    return lines


def pdf_bytes(lines: list[str]) -> bytes:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4, invariant=1)
    pdf.setTitle("Synthetic CV")
    y = A4[1] - 60
    for line in lines:
        if y < 60:
            pdf.showPage()
            y = A4[1] - 60
        pdf.setFont("Helvetica", 10)
        pdf.drawString(50, y, line)
        y -= 16
    pdf.save()
    return buffer.getvalue()


def docx_bytes(lines: list[str], *, document_xml: bytes | None = None, extra=None) -> bytes:
    """A minimal valid DOCX. ``document_xml`` replaces the body (for hostile cases);
    ``extra`` adds members as {name: bytes}."""
    ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    body = "".join(f"<w:p><w:r><w:t>{escape(line)}</w:t></w:r></w:p>" for line in lines)
    xml = (
        document_xml
        or (
            f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            f'<w:document xmlns:w="{ns}"><w:body>{body}</w:body></w:document>'
        ).encode()
    )
    pkg = "http://schemas.openxmlformats.org/package/2006"
    office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    main = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"
    rels_type = "application/vnd.openxmlformats-package.relationships+xml"
    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f'<Types xmlns="{pkg}/content-types">'
        f'<Default Extension="rels" ContentType="{rels_type}"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        f'<Override PartName="/word/document.xml" ContentType="{main}"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        f'<Relationships xmlns="{pkg}/relationships">'
        f'<Relationship Id="rId1" Type="{office}/officeDocument" Target="word/document.xml"/>'
        "</Relationships>"
    )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, data in (
            ("[Content_Types].xml", content_types.encode()),
            ("_rels/.rels", rels.encode()),
            ("word/document.xml", xml),
            *((extra or {}).items()),
        ):
            info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, data)
    return buffer.getvalue()


# The test provider's reading ---------------------------------------------------------


def _cv_text(request) -> str | None:
    messages = request.messages
    from .ai_task import SYSTEM_MARKER

    if not messages or not str(messages[0].get("content", "")).startswith(SYSTEM_MARKER):
        return None
    user = str(messages[-1].get("content", ""))
    match = re.search(r"<cv_text>\n(.*)\n</cv_text>", user, re.DOTALL)
    return match.group(1) if match else ""


def _range(text: str):
    match = _RANGE.match(text.strip())
    if not match:
        return None, None, False
    end = match.group(2)
    current = bool(end and end.lower() == "present")
    return match.group(1), None if current else end, current


def parse(text: str) -> dict:
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    result = {
        "personal": {},
        "experience": [],
        "education": [],
        "skills": [],
        "languages": [],
        "certifications": [],
    }
    header = []
    section = None
    summary = []
    for line in lines:
        if line.upper() in SECTIONS:
            section = line.upper()
            continue
        if section is None:
            header.append(line)
        elif section == "SUMMARY":
            summary.append(line)
        elif section == "EXPERIENCE":
            parts = [p.strip() for p in line.split("|")]
            if len(parts) == 4:
                start, end, current = _range(parts[3])
                result["experience"].append(
                    {
                        "title": parts[0],
                        "company": parts[1],
                        "location": parts[2],
                        "start": start,
                        "end": end,
                        "is_current": current,
                        "description": None,
                    }
                )
            elif result["experience"]:
                last = result["experience"][-1]
                last["description"] = "\n".join(filter(None, [last["description"], line]))
        elif section == "EDUCATION":
            parts = [p.strip() for p in line.split("|")]
            if len(parts) == 4:
                start, end, _ = _range(parts[3])
                result["education"].append(
                    {
                        "qualification": parts[0],
                        "field_of_study": parts[1],
                        "institution": parts[2],
                        "start": start,
                        "end": end,
                    }
                )
        elif section == "SKILLS":
            result["skills"] += [s.strip() for s in line.split(",") if s.strip()]
        elif section == "LANGUAGES":
            for chunk in line.split(","):
                match = re.match(r"^\s*([^()]+?)\s*(?:\(([^)]*)\))?\s*$", chunk)
                if match:
                    level = _LEVELS.get((match.group(2) or "").strip().lower())
                    result["languages"].append({"name": match.group(1), "proficiency": level})
        elif section == "CERTIFICATIONS":
            parts = [p.strip() for p in line.split("|")]
            if len(parts) == 3:
                result["certifications"].append(
                    {"name": parts[0], "issuer": parts[1], "issued": parts[2]}
                )
    city, _, country = (header[2] if len(header) > 2 else "").partition(",")
    result["personal"] = {
        "full_name": header[0] if header else None,
        "headline": header[1] if len(header) > 1 else None,
        "city": city.strip() or None,
        "country": country.strip() or None,
        "phone": None,
        "summary": " ".join(summary) or None,
    }
    return result


def respond(request) -> str | None:
    text = _cv_text(request)
    if text is None:
        return None
    return json.dumps(parse(text))
