"""Basic CV generation from the candidate-confirmed profile (docs/package-3/CV_VERSIONS.md).

Template ``basic-v1``. The snapshot holds only confirmed facts; the renderers add
headings, layout and month formatting and write no other text. No AI is used. Phone
and email are left out of this template (contact details are a Package 5 decision).

- PDF: reportlab, A4, Noto Sans embedded (DEC-3-2). A value the font cannot draw
  raises ``UnsupportedCharacters`` naming the field; DOCX stays available.
- DOCX: a minimal WordprocessingML package written with the standard library.
Both renderers are deterministic for a given snapshot.
"""

from __future__ import annotations

import io
import re
import zipfile
from datetime import date
from functools import cache
from pathlib import Path
from xml.sax.saxutils import escape

from apps.candidates import codes
from apps.candidates.models import Language, Skill

TEMPLATE_VERSION = "basic-v1"
FONTS = Path(__file__).resolve().parent / "fonts"
SECTION_ORDER = ("experience", "education", "skills", "languages", "certifications")
HEADINGS = {
    "summary": "Profile",
    "experience": "Experience",
    "education": "Education",
    "skills": "Skills",
    "languages": "Languages",
    "certifications": "Certifications",
}
# Characters XML 1.0 cannot carry; validated profile text should never hold them.
_XML_INVALID = re.compile("[\x00-\x08\x0b\x0c\x0e-\x1f￾￿]")


class UnsupportedCharacters(Exception):
    def __init__(self, field: str):
        super().__init__(field)
        self.field = field


# Snapshot ---------------------------------------------------------------------------


def _month(value: date | None) -> str | None:
    return value.strftime("%Y-%m") if value else None


def snapshot(profile) -> dict:
    """The confirmed facts the template renders, copied at generation time."""
    country = codes.countries().get(profile.country, "") if profile.country else ""
    return {
        "full_name": profile.full_name,
        "headline": profile.headline,
        "city": profile.city,
        "country": profile.country,
        "country_name": country,
        "summary": profile.summary,
        "experience": [
            {
                "title": e.title,
                "company": e.company,
                "location": e.location,
                "start_month": _month(e.start_month),
                "end_month": _month(e.end_month),
                "is_current": e.is_current,
                "description": e.description,
            }
            for e in profile.experience.all()
        ],
        "education": [
            {
                "institution": e.institution,
                "qualification": e.qualification,
                "field_of_study": e.field_of_study,
                "start_month": _month(e.start_month),
                "end_month": _month(e.end_month),
                "description": e.description,
            }
            for e in profile.education.all()
        ],
        "skills": [{"name": s.name, "proficiency": s.proficiency} for s in profile.skills.all()],
        "languages": [
            {"name": lang.name, "proficiency": lang.proficiency} for lang in profile.languages.all()
        ],
        "certifications": [
            {
                "name": c.name,
                "issuer": c.issuer,
                "issued_month": _month(c.issued_month),
                "expires_month": _month(c.expires_month),
            }
            for c in profile.certifications.all()
        ],
    }


def missing(snap: dict) -> list[str]:
    """Minimum facts: a full name and at least one experience, education or skill."""
    result = []
    if not snap["full_name"].strip():
        result.append("full_name")
    if not (snap["experience"] or snap["education"] or snap["skills"]):
        result.append("experience_education_or_skills")
    return result


# Shared text layout -------------------------------------------------------------------


_MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


def month_text(value: str | None) -> str:
    if not value:
        return ""
    year, month = value.split("-")
    return f"{_MONTHS[int(month) - 1]} {year}"


def _period(start: str | None, end: str | None, current: bool = False) -> str:
    start_text = month_text(start)
    end_text = "Present" if current else month_text(end)
    if start_text and end_text:
        return f"{start_text} \u2013 {end_text}"
    return start_text or end_text


_SKILL_LABELS = dict(Skill.Proficiency.choices)
_LANGUAGE_LABELS = dict(Language.Proficiency.choices)


def _with_level(name: str, level: str, labels: dict) -> str:
    return f"{name} ({labels[level]})" if level in labels else name


def blocks(snap: dict) -> list[tuple[str, str, str]]:
    """The document as ``(kind, text, field)`` rows: kind is ``name``, ``subtitle``,
    ``heading``, ``title``, ``meta`` or ``body``; field names the snapshot path the
    text came from (for ``unsupported_characters``). Headings, separators and month
    names are the only text the template adds."""
    rows: list[tuple[str, str, str]] = [("name", snap["full_name"], "full_name")]
    if snap["headline"]:
        rows.append(("subtitle", snap["headline"], "headline"))
    place = ", ".join(part for part in (snap["city"], snap["country_name"]) if part)
    if place:
        rows.append(("meta", place, "city"))
    if snap["summary"]:
        rows.append(("heading", HEADINGS["summary"], ""))
        rows.extend(("body", para, "summary") for para in _paragraphs(snap["summary"]))
    for section in SECTION_ORDER:
        items = snap[section]
        if not items:
            continue
        rows.append(("heading", HEADINGS[section], ""))
        for index, item in enumerate(items):
            field = f"{section}.{index}"
            if section == "experience":
                rows.append(("title", f"{item['title']} · {item['company']}", field))
                meta = " · ".join(
                    p
                    for p in (
                        _period(item["start_month"], item["end_month"], item["is_current"]),
                        item["location"],
                    )
                    if p
                )
                if meta:
                    rows.append(("meta", meta, field))
                rows.extend(("body", para, field) for para in _paragraphs(item["description"]))
            elif section == "education":
                detail = ", ".join(p for p in (item["qualification"], item["field_of_study"]) if p)
                title = f"{detail} · {item['institution']}" if detail else item["institution"]
                rows.append(("title", title, field))
                period = _period(item["start_month"], item["end_month"])
                if period:
                    rows.append(("meta", period, field))
                rows.extend(("body", para, field) for para in _paragraphs(item["description"]))
            elif section == "certifications":
                title = f"{item['name']} · {item['issuer']}" if item["issuer"] else item["name"]
                rows.append(("title", title, field))
                dates = []
                if item["issued_month"]:
                    dates.append(f"Issued {month_text(item['issued_month'])}")
                if item["expires_month"]:
                    dates.append(f"Expires {month_text(item['expires_month'])}")
                if dates:
                    rows.append(("meta", " · ".join(dates), field))
        if section == "skills":
            text = ", ".join(_with_level(s["name"], s["proficiency"], _SKILL_LABELS) for s in items)
            rows.append(("body", text, "skills"))
        elif section == "languages":
            text = ", ".join(
                _with_level(lang["name"], lang["proficiency"], _LANGUAGE_LABELS) for lang in items
            )
            rows.append(("body", text, "languages"))
    return rows


def _paragraphs(text: str) -> list[str]:
    return [line.strip() for line in (text or "").splitlines() if line.strip()]


# PDF ----------------------------------------------------------------------------------


@cache
def _fonts() -> tuple[set[int], set[int]]:
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    regular = TTFont("CvSans", str(FONTS / "NotoSans-Regular.ttf"))
    bold = TTFont("CvSans-Bold", str(FONTS / "NotoSans-Bold.ttf"))
    pdfmetrics.registerFont(regular)
    pdfmetrics.registerFont(bold)
    pdfmetrics.registerFontFamily("CvSans", normal="CvSans", bold="CvSans-Bold")
    return set(regular.face.charToGlyph), set(bold.face.charToGlyph)


def check_pdf_characters(rows: list[tuple[str, str, str]]) -> None:
    regular, bold = _fonts()
    for kind, text, field in rows:
        glyphs = bold if kind in ("name", "heading", "title") else regular
        for char in text:
            if char in "\t\n\r":
                continue
            if ord(char) not in glyphs:
                raise UnsupportedCharacters(field or kind)


def render_pdf(snap: dict) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer

    rows = blocks(snap)
    check_pdf_characters(rows)
    ink = colors.HexColor("#1f2933")
    muted = colors.HexColor("#52606d")
    styles = {
        "name": ParagraphStyle("name", fontName="CvSans-Bold", fontSize=20, leading=24),
        "subtitle": ParagraphStyle(
            "subtitle", fontName="CvSans", fontSize=12, leading=16, textColor=muted
        ),
        "heading": ParagraphStyle(
            "heading", fontName="CvSans-Bold", fontSize=12, leading=16, spaceBefore=10
        ),
        "title": ParagraphStyle(
            "title", fontName="CvSans-Bold", fontSize=10.5, leading=14, spaceBefore=6
        ),
        "meta": ParagraphStyle("meta", fontName="CvSans", fontSize=9, leading=12, textColor=muted),
        "body": ParagraphStyle(
            "body", fontName="CvSans", fontSize=10, leading=14, spaceBefore=2, textColor=ink
        ),
    }
    story = []
    for kind, text, _field in rows:
        if kind == "heading":
            story.append(Spacer(1, 2 * mm))
            story.append(Paragraph(escape(text), styles["heading"]))
            story.append(HRFlowable(width="100%", thickness=0.5, color=muted, spaceAfter=2))
        else:
            story.append(Paragraph(escape(text), styles[kind]))
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="Curriculum vitae",
        author="",
        subject="",
        creator="Career Platform basic CV",
        invariant=1,
    )
    doc.build(story)
    return buffer.getvalue()


# DOCX ---------------------------------------------------------------------------------

_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
_CONTENT_TYPES = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Default Extension="rels" '
    'ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    '<Default Extension="xml" ContentType="application/xml"/>'
    '<Override PartName="/word/document.xml" ContentType="application/'
    'vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
    "</Types>"
)
_RELS = (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/'
    'relationships/officeDocument" Target="word/document.xml"/>'
    "</Relationships>"
)
# kind -> (bold, size in half-points, colour, space before in twentieths of a point)
_DOCX_STYLE = {
    "name": (True, 40, "1F2933", 0),
    "subtitle": (False, 24, "52606D", 0),
    "heading": (True, 24, "1F2933", 240),
    "title": (True, 21, "1F2933", 120),
    "meta": (False, 18, "52606D", 0),
    "body": (False, 20, "1F2933", 40),
}


def _docx_paragraph(kind: str, text: str) -> str:
    bold, size, colour, before = _DOCX_STYLE[kind]
    border = (
        '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="52606D"/></w:pBdr>'
        if kind == "heading"
        else ""
    )
    run_props = (
        f'<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>{"<w:b/>" if bold else ""}'
        f'<w:color w:val="{colour}"/><w:sz w:val="{size}"/><w:szCs w:val="{size}"/>'
    )
    clean = _XML_INVALID.sub("", text)
    return (
        f'<w:p><w:pPr>{border}<w:spacing w:before="{before}" w:after="0"/></w:pPr>'
        f"<w:r><w:rPr>{run_props}</w:rPr>"
        f'<w:t xml:space="preserve">{escape(clean)}</w:t></w:r></w:p>'
    )


def render_docx(snap: dict) -> bytes:
    body = "".join(_docx_paragraph(kind, text) for kind, text, _field in blocks(snap))
    document = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{_W}"><w:body>{body}'
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="907" w:right="1020" w:bottom="907" w:left="1020" '
        'w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>'
        "</w:body></w:document>"
    )
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, content in (
            ("[Content_Types].xml", _CONTENT_TYPES),
            ("_rels/.rels", _RELS),
            ("word/document.xml", document),
        ):
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, content.encode("utf-8"))
    return buffer.getvalue()


RENDERERS = {
    "pdf": ("application/pdf", render_pdf),
    "docx": (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        render_docx,
    ),
}
