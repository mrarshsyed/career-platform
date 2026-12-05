"""Career analysis v1 (docs/package-4/ANALYSIS.md): deterministic rules over the
candidate's saved Digital Twin.

Reads confirmed facts only (manual entries and CV extraction the candidate
confirmed). Every statement cites fact references. No score, rank or probability is
produced. Thresholds are provisional (DEC-4-1); changing them changes VERSION.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date
from functools import cache
from pathlib import Path

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.candidates.models import CandidateProfile, CareerStage, Language, Skill, Source

VERSION = "career-analysis-v1"
CATALOGUE_FILE = Path(__file__).parent / "data" / "fixture_roles_v1.json"

LEVELS = ["entry", "early_career", "mid_level", "senior", "lead"]
LEVEL_LABELS = {
    "entry": "Entry level",
    "early_career": "Early career",
    "mid_level": "Mid-level",
    "senior": "Senior",
    "lead": "Lead or manager",
}
BANDS = [(12, "entry"), (36, "early_career"), (84, "mid_level")]  # else senior
LEAD_WORDS = {"lead", "principal", "staff", "manager", "head", "director", "chief", "vp"}
SENIOR_WORDS = {"senior", "sr"}
ENTRY_WORDS = {"intern", "trainee", "apprentice", "junior", "graduate"}
TITLE_RAISE_MONTHS = 60
ENTRY_TITLE_MONTHS = 24
SUSTAINED_MONTHS = 36
PROFICIENCY_ORDER = [p.value for p in Skill.Proficiency]
PROFESSIONAL_LANGUAGE = {
    Language.Proficiency.PROFESSIONAL_WORKING,
    Language.Proficiency.FULL_PROFESSIONAL,
    Language.Proficiency.NATIVE,
}
MAX_PATHS = 4
MAX_ACTIONS = 5
GAP_STATUSES = ("below_level", "insufficient_experience", "expired", "not_matched")
UNCONFIRMED_STATUSES = ("level_unconfirmed", "unconfirmed")
# Production never loads the fixture catalogue (DEC-4-2, IMP-086).
CATALOGUE_UNAVAILABLE = {
    "id": None,
    "fixture": False,
    "available": False,
    "notice": "Career path recommendations are not available yet: no approved role "
    "catalogue is configured. Your level, strengths and missing information come from "
    "your profile alone.",
}
# Qualification levels recognised in free text, most specific first. Provisional.
QUALIFICATION_LEVELS = [
    ("doctorate", {"phd", "dphil", "doctorate", "doctor of philosophy", "edd"}),
    ("master", {"master", "masters", "msc", "ma", "mba", "meng", "mphil", "mres", "llm"}),
    (
        "bachelor",
        {"bachelor", "bachelors", "bsc", "ba", "beng", "bba", "bs", "llb", "bcom"},
    ),
    ("bootcamp", {"bootcamp", "boot camp"}),
    (
        "below_degree",
        {
            "diploma",
            "certificate",
            "high school",
            "secondary school",
            "a level",
            "a levels",
            "gcse",
            "associate",
            "foundation",
        },
    ),
    ("degree", {"degree"}),
]
DEGREE_LEVELS = {"doctorate", "master", "bachelor", "degree"}
LEVEL_NAMES = {
    "doctorate": "a doctorate",
    "master": "a master's degree",
    "bachelor": "a bachelor's degree",
    "degree": "a degree",
    "bootcamp": "a bootcamp",
    "below_degree": "a qualification below degree level",
}


# Text matching -------------------------------------------------------------------


def norm(text: str) -> str:
    text = unicodedata.normalize("NFKC", text or "").casefold()
    text = re.sub(r"[^\w#+]+", " ", text)  # keep "c#" and "c++"
    return " ".join(text.split())


def contains(haystack: str, term: str) -> bool:
    """Whole-word match of a normalized term in normalized text."""
    return bool(term) and f" {term} " in f" {haystack} "


def words(text: str) -> set[str]:
    return set(norm(text).split())


def catalogue_allowed() -> bool:
    return bool(settings.CAREER_FIXTURE_CATALOGUE_ALLOWED)


class CatalogueUnavailable(RuntimeError):
    """Raised if anything tries to read the fixture catalogue where it is not allowed."""


def catalogue() -> dict:
    if not catalogue_allowed():
        raise CatalogueUnavailable("The fixture role catalogue is not allowed here.")
    return _load_catalogue()


@cache
def _load_catalogue() -> dict:
    with open(CATALOGUE_FILE, encoding="utf-8") as fh:
        data = json.load(fh)
    for role in data["roles"]:
        role["_aliases"] = sorted({norm(a) for a in [role["title"], *role["aliases"]]}, key=len)
        for req in role["requirements"]:
            req["_terms"] = {norm(t) for t in [req["name"], *req.get("aliases", [])]}
            req["_fields"] = {norm(t) for t in req.get("fields", [])}
    return data


def roles_by_id() -> dict:
    return {role["id"]: role for role in catalogue()["roles"]}


def match_role(text: str) -> dict | None:
    """The catalogue role whose longest alias appears in ``text``."""
    text = norm(text)
    best, best_len = None, 0
    for role in catalogue()["roles"]:
        for alias in role["_aliases"]:
            if len(alias) > best_len and contains(text, alias):
                best, best_len = role, len(alias)
    return best


# Months --------------------------------------------------------------------------


def month_index(value: date) -> int:
    return value.year * 12 + value.month - 1


def union_months(intervals: list[tuple[int, int]]) -> int:
    total, end = 0, None
    for start, stop in sorted(intervals):
        if end is None or start > end:
            total += stop - start + 1
            end = stop
        elif stop > end:
            total += stop - end
            end = stop
    return total


def describe_months(months: int) -> str:
    years, rest = divmod(months, 12)
    parts = []
    if years:
        parts.append(f"{years} year{'s' if years != 1 else ''}")
    if rest or not years:
        parts.append(f"{rest} month{'s' if rest != 1 else ''}")
    return " ".join(parts)


# Profile snapshot ------------------------------------------------------------------


@dataclass
class Snapshot:
    profile: CandidateProfile
    today: int
    experience: list = field(default_factory=list)
    education: list = field(default_factory=list)
    skills: list = field(default_factory=list)
    languages: list = field(default_factory=list)
    certifications: list = field(default_factory=list)
    facts: dict = field(default_factory=dict)  # every available fact, by reference
    cited: set = field(default_factory=set)

    def cite(self, *refs: str) -> list[str]:
        # Known facts only, each once, in first-cited order.
        refs = list(dict.fromkeys(r for r in refs if r in self.facts))
        self.cited.update(refs)
        return refs

    def interval(self, exp) -> tuple[int, int] | None:
        start = month_index(exp.start_month)
        stop = self.today if exp.is_current or exp.end_month is None else month_index(exp.end_month)
        stop = min(stop, self.today)
        return (start, stop) if start <= stop else None


def _source(entry) -> str:
    return "cv_confirmed" if entry.source == Source.CV else "manual"


def snapshot(profile: CandidateProfile, today: date | None = None) -> Snapshot:
    today = today or timezone.now().date()
    snap = Snapshot(profile=profile, today=month_index(today))
    snap.experience = list(profile.experience.all().order_by("position", "start_month"))
    snap.education = list(profile.education.all().order_by("position"))
    snap.skills = list(profile.skills.all().order_by("name"))
    snap.languages = list(profile.languages.all().order_by("name"))
    snap.certifications = list(profile.certifications.all().order_by("name"))
    for exp in snap.experience:
        snap.facts[f"experience:{exp.pk}"] = {
            "kind": "experience",
            "label": f"{exp.title} at {exp.company}",
            "source": _source(exp),
        }
    for edu in snap.education:
        label = " ".join(p for p in [edu.qualification, edu.field_of_study] if p) or "Education"
        snap.facts[f"education:{edu.pk}"] = {
            "kind": "education",
            "label": f"{label}, {edu.institution}",
            "source": _source(edu),
        }
    for kind, rows in (("skill", snap.skills), ("language", snap.languages)):
        for row in rows:
            level = row.get_proficiency_display() if row.proficiency else ""
            snap.facts[f"{kind}:{row.pk}"] = {
                "kind": kind,
                "label": f"{row.name} ({level})" if level else row.name,
                "source": _source(row),
            }
    for cert in snap.certifications:
        snap.facts[f"certification:{cert.pk}"] = {
            "kind": "certification",
            "label": cert.name,
            "source": _source(cert),
        }
    p = profile
    profile_facts = {
        "career_stage": p.get_career_stage_display() if p.career_stage else "",
        "career_direction": p.get_career_direction_display() if p.career_direction else "",
        "target_role": p.target_role,
        "desired_roles": ", ".join(p.desired_roles),
        "headline": p.headline,
    }
    names = {
        "career_stage": "Career stage",
        "career_direction": "Career direction",
        "target_role": "Target role",
        "desired_roles": "Desired roles",
        "headline": "Headline",
    }
    for key, value in profile_facts.items():
        if value:
            snap.facts[f"profile:{key}"] = {
                "kind": "profile",
                "label": f"{names[key]}: {value}",
                "source": "profile",
            }
    return snap


def capture(profile: CandidateProfile, today: date | None = None) -> Snapshot:
    """One consistent snapshot of the saved profile, with its revision.

    Every profile write locks the profile row first (``candidates.services``), so
    reading the row and its entries under the same lock sees one committed state:
    no edit can land between the row and its entries. The lock is released when this
    returns, before any slow work such as an AI provider call. Everything derived
    from the snapshot (analysis, agent input, citation labels, revision) is then
    computed from memory.
    """
    with transaction.atomic():
        locked = CandidateProfile.objects.select_for_update().get(pk=profile.pk)
        return snapshot(locked, today)


def exp_ref(exp) -> str:
    return f"experience:{exp.pk}"


def most_recent(snap: Snapshot):
    dated = [(snap.interval(e), e) for e in snap.experience]
    dated = [(iv, e) for iv, e in dated if iv]
    if not dated:
        return None
    return max(dated, key=lambda item: (item[0][1], item[0][0]))[1]


def experience_months(snap: Snapshot, entries=None) -> int:
    entries = snap.experience if entries is None else entries
    return union_months([iv for iv in (snap.interval(e) for e in entries) if iv])


# 1. Career level -------------------------------------------------------------------


def career_level(snap: Snapshot) -> dict:
    p = snap.profile
    result = {
        "status": "insufficient_information",
        "level": None,
        "label": None,
        "basis": [],
        "evidence": [],
        "missing": [],
    }
    if not snap.experience:
        if p.career_stage == CareerStage.GRADUATE and snap.education:
            result.update(status="estimated", level="entry", label=LEVEL_LABELS["entry"])
            result["basis"] = [
                "You describe yourself as a graduate and list your education, with no "
                "professional experience recorded yet."
            ]
            result["evidence"] = snap.cite(
                "profile:career_stage", *[f"education:{e.pk}" for e in snap.education]
            )
            return result
        result["missing"] = ["experience"] + ([] if p.career_stage else ["career_stage"])
        result["basis"] = [
            "Your profile has no experience entries, so there is nothing to base a level on."
        ]
        return result

    months = experience_months(snap)
    band = next((name for limit, name in BANDS if months < limit), "senior")
    level = band
    roles = len(snap.experience)
    basis = [
        f"About {describe_months(months)} of experience across {roles} "
        f"role{'s' if roles != 1 else ''}, with overlapping periods counted once."
    ]
    evidence = [exp_ref(e) for e in snap.experience]
    recent = most_recent(snap)
    title_words = words(recent.title) if recent else set()
    if recent and title_words & LEAD_WORDS and months >= TITLE_RAISE_MONTHS and band != "lead":
        level = LEVELS[LEVELS.index(band) + 1]  # at most one band
        basis.append(
            f"Your most recent title, {recent.title}, indicates a lead or management role."
        )
    elif (
        recent
        and title_words & SENIOR_WORDS
        and months >= TITLE_RAISE_MONTHS
        and band == "mid_level"
    ):
        level = "senior"
        basis.append(f"Your most recent title, {recent.title}, indicates a senior role.")
    elif recent and title_words & ENTRY_WORDS and months < ENTRY_TITLE_MONTHS and band != "entry":
        level = "entry"
        basis.append(f"Your most recent title, {recent.title}, indicates an entry-level role.")
    if p.career_direction == "change" or p.career_stage == CareerStage.CAREER_CHANGER:
        basis.append(
            "This estimate reflects your past roles; a move to a new field can start "
            "at a different level."
        )
        evidence += ["profile:career_direction", "profile:career_stage"]
    if p.career_stage == CareerStage.RETURNER:
        basis.append("This counts your earlier experience; time away is not counted against you.")
        evidence.append("profile:career_stage")
    result.update(
        status="estimated",
        level=level,
        label=LEVEL_LABELS[level],
        basis=basis,
        evidence=snap.cite(*evidence),
    )
    return result


# 2. Strengths ----------------------------------------------------------------------


def mentions(snap: Snapshot, terms: set[str]) -> list:
    """Experience entries whose title or description mentions any term."""
    found = []
    for exp in snap.experience:
        text = norm(f"{exp.title} {exp.description}")
        if any(contains(text, t) for t in terms):
            found.append(exp)
    return found


def cert_expired(snap: Snapshot, cert) -> bool:
    return cert.expires_month is not None and month_index(cert.expires_month) < snap.today


def strengths(snap: Snapshot) -> dict:
    items = []
    months = experience_months(snap)
    if months >= SUSTAINED_MONTHS:
        items.append(
            {
                "kind": "sustained_experience",
                "text": f"Sustained experience: about {describe_months(months)} in total.",
                "evidence": snap.cite(*[exp_ref(e) for e in snap.experience]),
            }
        )
    leaders = [e for e in snap.experience if words(e.title) & LEAD_WORDS]
    if leaders:
        items.append(
            {
                "kind": "leadership",
                "text": f"Leadership experience as {leaders[0].title}.",
                "evidence": snap.cite(*[exp_ref(e) for e in leaders]),
            }
        )
    practised = []
    for skill in snap.skills:
        used = mentions(snap, {norm(skill.name)})
        if used:
            practised.append(skill.pk)
            if len([i for i in items if i["kind"] == "skill_in_practice"]) < 3:
                items.append(
                    {
                        "kind": "skill_in_practice",
                        "text": f"{skill.name}, used in your role as {used[0].title}.",
                        "evidence": snap.cite(f"skill:{skill.pk}", *[exp_ref(e) for e in used]),
                    }
                )
    advanced = [
        s for s in snap.skills if s.proficiency in ("advanced", "expert") and s.pk not in practised
    ][:2]
    for skill in advanced:
        items.append(
            {
                "kind": "advanced_skill",
                "text": f"{skill.name} at {skill.get_proficiency_display().lower()} level "
                "(your own assessment).",
                "evidence": snap.cite(f"skill:{skill.pk}"),
            }
        )
    current = [c for c in snap.certifications if not cert_expired(snap, c)]
    if current:
        items.append(
            {
                "kind": "credential",
                "text": f"Current certification: {current[0].name}.",
                "evidence": snap.cite(*[f"certification:{c.pk}" for c in current]),
            }
        )
    fluent = [lang for lang in snap.languages if lang.proficiency in PROFESSIONAL_LANGUAGE]
    if len(fluent) >= 2:
        items.append(
            {
                "kind": "languages",
                "text": f"Works professionally in {len(fluent)} languages.",
                "evidence": snap.cite(*[f"language:{lang.pk}" for lang in fluent]),
            }
        )
    qualified = [e for e in snap.education if e.qualification]
    if qualified:
        edu = qualified[0]
        items.append(
            {
                "kind": "education",
                "text": f"Qualification: {edu.qualification}"
                + (f" in {edu.field_of_study}." if edu.field_of_study else "."),
                "evidence": snap.cite(*[f"education:{e.pk}" for e in qualified]),
            }
        )
    items = items[:6]
    return {"status": "available" if items else "insufficient_information", "items": items}


# 3. Missing information ------------------------------------------------------------

MISSING = {
    "experience": (
        "Add your work experience so your level and paths can be estimated.",
        "Add experience",
        "/career/onboarding?step=experience",
    ),
    "experience_detail": (
        "Describe what you did in each role, so your skills can be linked to real experience.",
        "Describe your roles",
        "/career/profile#profile-experience",
    ),
    "skills": (
        "List your skills so they can be compared with role requirements.",
        "Add skills",
        "/career/onboarding?step=skills",
    ),
    "skill_levels": (
        "Add a level to each skill, so requirements with a minimum level can be checked.",
        "Add skill levels",
        "/career/profile#profile-skills",
    ),
    "target_role": (
        "Name a target role or desired roles, so paths can follow your goals.",
        "Set your career direction",
        "/career/profile#profile-direction",
    ),
    "career_stage": (
        "Choose your career stage, so the estimate can take it into account.",
        "Set your career stage",
        "/career/profile#profile-personal",
    ),
    "education": (
        "Add your education: as a graduate it is your main evidence.",
        "Add education",
        "/career/onboarding?step=education",
    ),
}


def missing_keys(snap: Snapshot) -> list[str]:
    p = snap.profile
    keys = []
    graduate = p.career_stage == CareerStage.GRADUATE
    if not snap.experience and not graduate:
        keys.append("experience")
    if any(not e.description.strip() for e in snap.experience):
        keys.append("experience_detail")
    if not snap.skills:
        keys.append("skills")
    elif any(not s.proficiency for s in snap.skills):
        keys.append("skill_levels")
    if not p.target_role and not p.desired_roles:
        keys.append("target_role")
    if not p.career_stage:
        keys.append("career_stage")
    if graduate and not snap.education:
        keys.append("education")
    return keys


def missing_item(key: str) -> dict:
    text, label, href = MISSING[key]
    return {"key": key, "text": text, "link": {"label": label, "href": href}}


# 4-5. Paths and requirements ---------------------------------------------------------


def family_months(snap: Snapshot, family: str) -> tuple[int, list]:
    entries = [
        e for e in snap.experience if (role := match_role(e.title)) and role["family"] == family
    ]
    return experience_months(snap, entries), entries


def evaluate(snap: Snapshot, role: dict, req: dict) -> dict:
    terms = req["_terms"]
    out = {key: req[key] for key in ("id", "kind", "name", "importance", "basis")}
    status, detail, evidence = "not_mentioned", "Your profile does not mention this.", []
    if req["kind"] == "skill":
        listed = [s for s in snap.skills if norm(s.name) in terms]
        if listed:
            skill = listed[0]
            evidence = [f"skill:{skill.pk}"]
            need = req.get("min_proficiency")
            if (
                need
                and skill.proficiency
                and (PROFICIENCY_ORDER.index(skill.proficiency) < PROFICIENCY_ORDER.index(need))
            ):
                status = "below_level"
                detail = (
                    f"You list {skill.name} at {skill.get_proficiency_display().lower()} "
                    f"level; this role asks for at least {need}."
                )
            elif need and not skill.proficiency:
                # Listed, but the profile cannot show the minimum level: not met.
                status = "level_unconfirmed"
                detail = (
                    f"You list {skill.name} without a level; this role asks for at least "
                    f"{need}. Add your level to confirm it."
                )
            else:
                status, detail = "met", f"You list {skill.name}."
        elif used := mentions(snap, terms):
            status = "mentioned_not_listed"
            detail = f"Mentioned in your role as {used[0].title}, but not listed as a skill."
            evidence = [exp_ref(e) for e in used]
    elif req["kind"] == "experience":
        months, entries = family_months(snap, role["family"])
        family = catalogue()["families"].get(role["family"], role["family"])
        need = req["min_months"]
        evidence = [exp_ref(e) for e in entries]
        if months >= need:
            status = "met"
            detail = f"About {describe_months(months)} in {family.lower()} roles."
        elif months > 0:
            status = "insufficient_experience"
            detail = (
                f"About {describe_months(months)} in {family.lower()} roles; this role "
                f"asks for {describe_months(need)}."
            )
        elif snap.experience:
            detail = (
                f"None of your listed roles matched {family.lower()} roles in the test catalogue."
            )
    elif req["kind"] == "certification":
        found = [c for c in snap.certifications if any(contains(norm(c.name), t) for t in terms)]
        if found:
            cert = found[0]
            evidence = [f"certification:{cert.pk}"]
            if cert_expired(snap, cert):
                status, detail = "expired", f"Your {cert.name} certification has expired."
            else:
                status, detail = "met", f"You hold {cert.name}."
    elif req["kind"] == "education" and snap.education:
        status, detail, evidence = evaluate_education(snap, req)
    out.update(status=status, detail=detail, evidence=snap.cite(*evidence))
    return out


def qualification_level(text: str) -> str | None:
    text = norm(text)
    for level, terms in QUALIFICATION_LEVELS:
        if any(contains(text, term) for term in terms):
            return level
    return None


EDUCATION_ORDER = {"met": 0, "unconfirmed": 1, "not_matched": 2}


def education_entry(edu, req: dict) -> tuple[str, str]:
    """Compare one education entry with the stated requirement (level and field).
    ``met`` only when the saved entry shows both; ``unconfirmed`` when it lacks the
    detail to tell; ``not_matched`` when its detail differs from the requirement."""
    accepted = set(req.get("accepted_levels", []))
    accepted_levels = (DEGREE_LEVELS if "degree" in accepted else set()) | (accepted - {"degree"})
    fields = req["_fields"]
    level = qualification_level(edu.qualification)
    stated_field = edu.field_of_study.strip()
    field_text = norm(f"{edu.field_of_study} {edu.qualification}")
    field_hit = not fields or any(contains(field_text, f) for f in fields)
    field_known = bool(stated_field) or field_hit
    shown = edu.qualification or "an education entry"
    if stated_field:
        shown += f" in {stated_field}"
    if level is not None and accepted_levels and level not in accepted_levels:
        return "not_matched", (
            f"You list {shown}, which reads as {LEVEL_NAMES[level]}; this role asks for: "
            f"{req['name']}."
        )
    if field_known and not field_hit:
        return "not_matched", (
            f"You list {shown}; the field differs from what this role asks for: {req['name']}."
        )
    if level is None and field_hit and fields:
        return "unconfirmed", (
            f"You list {shown}, but the qualification level is not clear from your "
            f"profile; this role asks for: {req['name']}. Add the qualification to confirm it."
        )
    if level is None:
        return "unconfirmed", (
            f"Your education entry does not say the qualification or field; this role "
            f"asks for: {req['name']}. Add them to confirm it."
        )
    if not field_hit:  # degree level shown, field not stated
        return "unconfirmed", (
            f"You list {shown}, without a field of study; this role asks for: "
            f"{req['name']}. Add the field to confirm it."
        )
    return "met", f"You list {shown}, which matches: {req['name']}."


def evaluate_education(snap: Snapshot, req: dict) -> tuple[str, str, list[str]]:
    results = [(education_entry(edu, req), edu) for edu in snap.education]
    best = min(EDUCATION_ORDER[status] for (status, _), _ in results)
    chosen = [(detail, edu) for (status, detail), edu in results if EDUCATION_ORDER[status] == best]
    status = next(s for s, rank in EDUCATION_ORDER.items() if rank == best)
    return status, chosen[0][0], [f"education:{edu.pk}" for _, edu in chosen]


def skill_coverage(snap: Snapshot, role: dict) -> tuple[int, int, list]:
    core = [r for r in role["requirements"] if r["kind"] == "skill" and r["importance"] == "core"]
    hits, refs = 0, []
    for req in core:
        listed = [s for s in snap.skills if norm(s.name) in req["_terms"]]
        used = mentions(snap, req["_terms"])
        if listed or used:
            hits += 1
            refs += [f"skill:{s.pk}" for s in listed] + [exp_ref(e) for e in used]
        # skills only; experience requirements are evaluated separately
    return hits, len(core), refs


def paths(snap: Snapshot) -> dict:
    if not catalogue_allowed():
        # No approved role data: nothing fixture-derived, and say so explicitly.
        return {
            "status": "unavailable",
            "reason": "no_approved_catalogue",
            "unmatched_targets": [],
            "items": [],
            "missing": [],
        }
    p = snap.profile
    chosen: dict[str, list] = {}
    order: list[str] = []

    def add(role, reason):
        if role["id"] not in chosen:
            chosen[role["id"]] = []
            order.append(role["id"])
        if reason["text"] not in [r["text"] for r in chosen[role["id"]]]:
            chosen[role["id"]].append(reason)

    unmatched = []
    targets = ([("profile:target_role", p.target_role)] if p.target_role else []) + [
        ("profile:desired_roles", r) for r in p.desired_roles
    ]
    for ref, text in targets:
        role = match_role(text)
        if role:
            add(role, {"text": "You named this as a target.", "evidence": snap.cite(ref)})
        elif text not in unmatched:
            unmatched.append(text)

    recent = most_recent(snap)
    current = match_role(recent.title) if recent else None
    if current:
        for next_id in current["next"]:
            role = roles_by_id().get(next_id)
            if role:
                add(
                    role,
                    {
                        "text": f"A common next step from your role as {recent.title}.",
                        "evidence": snap.cite(exp_ref(recent)),
                    },
                )

    overlap = []
    for role in catalogue()["roles"]:
        hits, total, refs = skill_coverage(snap, role)
        if total and hits and hits * 2 >= total:
            overlap.append((hits / total, hits, role, total, refs))
    for _, hits, role, total, refs in sorted(overlap, key=lambda o: (-o[0], -o[1])):
        add(
            role,
            {
                "text": f"Your profile shows {hits} of {total} core skills for this role.",
                "evidence": snap.cite(*refs),
            },
        )

    items = []
    for role_id in order[:MAX_PATHS]:
        role = roles_by_id()[role_id]
        items.append(
            {
                "role": {key: role[key] for key in ("id", "title", "family", "level")},
                "fit": chosen[role_id],
                "requirements": [evaluate(snap, role, req) for req in role["requirements"]],
            }
        )
    result = {
        "status": "available" if items else "insufficient_information",
        "reason": None,
        "unmatched_targets": unmatched,
        "items": items,
        "missing": [],
    }
    if not items:
        result["missing"] = [
            k for k in ("target_role", "skills", "experience") if k in missing_keys(snap)
        ]
    return result


# 6. Action plan --------------------------------------------------------------------


def action_plan(snap: Snapshot, path_result: dict, missing: list[str]) -> list[dict]:
    actions: list[dict] = []

    def add(action_id, title, reason, evidence=(), link=None):
        if action_id not in [a["id"] for a in actions]:
            actions.append(
                {
                    "id": action_id,
                    "title": title,
                    "reason": reason,
                    "evidence": list(evidence),
                    "link": link,
                }
            )

    p = snap.profile
    has_data = snap.experience or snap.skills or snap.education or p.target_role or p.desired_roles
    if not has_data:
        add(
            "complete-setup",
            "Set up your career profile",
            "Your profile is empty, so nothing can be analysed yet.",
            link={"label": "Start setting up", "href": "/career/onboarding"},
        )
    for key in ("experience", "skills", "target_role"):
        if key in missing:
            item = missing_item(key)
            add(f"missing-{key}", item["link"]["label"], item["text"], link=item["link"])
    top = path_result["items"][0] if path_result["items"] else None
    if top:
        title = top["role"]["title"]
        reqs = top["requirements"]
        ordered = sorted(reqs, key=lambda r: r["importance"] != "core")
        for req in ordered:
            if req["status"] == "mentioned_not_listed" and req["importance"] == "core":
                add(
                    f"list-{req['id']}",
                    f"List {req['name']} as a skill",
                    f"{req['detail']} It is a core requirement for {title} in the test catalogue.",
                    req["evidence"],
                    {"label": "Edit skills", "href": "/career/profile#profile-skills"},
                )
        for req in ordered:
            if req["status"] == "level_unconfirmed":
                add(
                    f"confirm-{req['id']}",
                    f"Add your {req['name']} level",
                    f"{req['detail']} ({req['importance']} requirement for {title}).",
                    req["evidence"],
                    {"label": "Edit skills", "href": "/career/profile#profile-skills"},
                )
            elif req["status"] == "unconfirmed" and req["kind"] == "education":
                add(
                    f"confirm-{req['id']}",
                    "Add detail to your education",
                    f"{req['detail']} ({req['importance']} requirement for {title}).",
                    req["evidence"],
                    {"label": "Edit education", "href": "/career/profile#profile-education"},
                )
        for req in ordered:
            # A different qualification is shown on the path, not turned into a "build" step.
            if req["status"] in GAP_STATUSES and req["kind"] != "education":
                add(
                    f"build-{req['id']}",
                    f"Build {req['name']}",
                    f"{req['detail']} ({req['importance']} requirement for {title}).",
                    req["evidence"],
                    {"label": "See the path", "href": "/career/grow"},
                )
        for req in ordered:
            if req["status"] == "not_mentioned" and req["importance"] == "core":
                add(
                    f"add-{req['id']}",
                    f"Add {req['name']} if you have it, or plan to build it",
                    f"Your profile does not mention {req['name']}, a core requirement for "
                    f"{title} in the test catalogue.",
                    link={"label": "Edit skills", "href": "/career/profile#profile-skills"},
                )
    for key in ("experience_detail", "skill_levels", "career_stage", "education"):
        if key in missing:
            item = missing_item(key)
            add(f"missing-{key}", item["link"]["label"], item["text"], link=item["link"])
    actions = actions[:MAX_ACTIONS]
    for number, action in enumerate(actions, start=1):
        action["priority"] = number
    return actions


# Entry point -----------------------------------------------------------------------


def analyse(
    profile: CandidateProfile, today: date | None = None, snap: Snapshot | None = None
) -> dict:
    """The analysis of one consistent snapshot (``capture``), never of live rows read
    piecemeal. Pass ``snap`` to analyse a snapshot already captured."""
    snap = snap or capture(profile, today)
    missing = missing_keys(snap)
    level = career_level(snap)
    strength = strengths(snap)
    path_result = paths(snap)
    plan = action_plan(snap, path_result, missing)
    for action in plan:
        snap.cite(*action["evidence"])
    if catalogue_allowed():
        data = catalogue()
        catalogue_info = {
            "id": data["id"],
            "fixture": data["fixture"],
            "available": True,
            "notice": data["notice"],
        }
    else:
        catalogue_info = dict(CATALOGUE_UNAVAILABLE)
    return {
        "version": VERSION,
        "profile_revision": snap.profile.revision,
        "computed_at": timezone.now().isoformat().replace("+00:00", "Z"),
        "catalogue": catalogue_info,
        "level": level,
        "strengths": strength,
        "missing_information": [missing_item(k) for k in missing],
        "paths": path_result,
        "action_plan": plan,
        "facts": {ref: snap.facts[ref] for ref in sorted(snap.cited)},
    }
