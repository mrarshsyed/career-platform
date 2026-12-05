"""Explainable comparison of a job's stated conditions with the candidate's saved
preferences (docs/package-5b/README.md, ``comparison-v1``).

Deterministic and computed on read. Each aspect states its status, the job's value
and the profile facts it used. Nothing is aggregated into a score or rank, nothing is
inferred from the job's free-text description, and no AI is called."""

from __future__ import annotations

from apps.candidates.models import CandidateProfile

from .models import Job

RULES = "comparison-v1"
PROFILE_HREF = "/career/profile"

EMPLOYMENT = dict(Job.EmploymentType.choices)
WORKPLACE = dict(Job.WorkplaceType.choices)
PERIOD = dict(Job.SalaryPeriod.choices)

FIELD_LABEL = {
    "employment_types": "Preferred employment types",
    "work_arrangements": "Preferred work arrangements",
    "country": "Country",
    "city": "City",
    "preferred_locations": "Preferred locations",
    "willing_to_relocate": "Willing to relocate",
    "salary_min": "Minimum salary expectation",
    "salary_currency": "Salary currency",
    "salary_period": "Salary period",
    "desired_roles": "Desired roles",
    "target_role": "Target role",
}

MISSING_TEXT = {
    "employment_types": "Add the employment types you want to compare them with each job.",
    "work_arrangements": "Add your preferred work arrangements to compare them with each job.",
    "location": "Add your country or preferred locations to compare job locations.",
    "salary_min": "Add your salary expectation to compare pay.",
    "desired_roles": "Add desired roles or a target role to compare job titles.",
}


def _fact(field: str, value) -> dict:
    return {"field": field, "label": FIELD_LABEL[field], "value": value}


def _labels(values, table) -> str:
    return ", ".join(table.get(v, v).lower() for v in values)


def _aspect(aspect, status, job_value, facts, text) -> dict:
    return {
        "aspect": aspect,
        "status": status,
        "job_value": job_value,
        "facts": facts,
        "text": text,
    }


def _preference(aspect, job_value, saved, field, table, noun) -> tuple[dict, str | None]:
    job_label = table.get(job_value, job_value).lower()
    if not saved:
        return (
            _aspect(
                aspect,
                "no_preference_saved",
                job_value,
                [],
                f"This job is {job_label}. You have not saved preferred {noun}.",
            ),
            field,
        )
    facts = [_fact(field, list(saved))]
    if job_value in saved:
        return (
            _aspect(
                aspect,
                "matches_preference",
                job_value,
                facts,
                f"You prefer {_labels(saved, table)}, and this job is {job_label}.",
            ),
            None,
        )
    return (
        _aspect(
            aspect,
            "differs_from_preference",
            job_value,
            facts,
            f"You prefer {_labels(saved, table)}, but this job is {job_label}.",
        ),
        None,
    )


def _location(job: Job, p: CandidateProfile, country_names: dict) -> tuple[dict, str | None]:
    job_value = {"city": job.location_city, "country": job.location_country}
    country_name = country_names.get(job.location_country, job.location_country)
    place = ", ".join(v for v in (job.location_city, country_name) if v)
    if job.workplace_type == Job.WorkplaceType.REMOTE:
        # The employer states a location but not where remote candidates may work
        # from, so nothing is claimed about the candidate's eligibility (review fix 3).
        listed = f"lists its location as {place}" if place else "lists no location"
        return (
            _aspect(
                "location",
                "remote_eligibility_unspecified",
                job_value,
                [],
                f"This job is remote. The employer {listed} and has not stated where "
                "candidates may work from, so whether your location is eligible is "
                "unspecified.",
            ),
            None,
        )
    preferred = [v for v in p.preferred_locations if v.strip()]
    wanted = {v.strip().casefold() for v in preferred}
    names = {
        v.casefold()
        for v in (job.location_city, job.location_country, country_name)
        if v and v.strip()
    }
    if wanted & names:
        return (
            _aspect(
                "location",
                "in_preferred_locations",
                job_value,
                [_fact("preferred_locations", preferred)],
                f"This job is in {place}, one of your preferred locations.",
            ),
            None,
        )
    if not p.country:
        facts = [_fact("preferred_locations", preferred)] if preferred else []
        if preferred:
            return (
                _aspect(
                    "location",
                    "different_country",
                    job_value,
                    facts,
                    f"This job is in {place}, which is not one of your preferred locations.",
                ),
                None,
            )
        return (
            _aspect(
                "location",
                "no_location_saved",
                job_value,
                [],
                f"This job is in {place}. You have not saved where you are or want to work.",
            ),
            "location",
        )
    facts = [_fact("country", p.country)]
    if p.city:
        facts.append(_fact("city", p.city))
    if p.country == job.location_country:
        return (
            _aspect(
                "location",
                "same_country",
                job_value,
                facts,
                f"This job is in {place}, the country you are in.",
            ),
            None,
        )
    facts.append(_fact("willing_to_relocate", p.willing_to_relocate))
    relocation = {
        True: "You said you are willing to relocate.",
        False: "You said you are not willing to relocate.",
        None: "You have not said whether you would relocate.",
    }[p.willing_to_relocate]
    return (
        _aspect(
            "location",
            "different_country",
            job_value,
            facts,
            f"This job is in {place}, a different country from yours. {relocation}",
        ),
        None,
    )


def _money(value) -> str:
    return f"{value:,.2f}".rstrip("0").rstrip(".")


def _salary(job: Job, p: CandidateProfile) -> tuple[dict, str | None]:
    job_value = None
    if job.salary_min is not None:
        job_value = {
            "min": str(job.salary_min),
            "max": str(job.salary_max) if job.salary_max is not None else None,
            "currency": job.salary_currency,
            "period": job.salary_period,
        }
    if job_value is None:
        return (
            _aspect("salary", "not_stated", None, [], "This job does not state a salary."),
            None,
        )
    if p.salary_min is None:
        return (
            _aspect(
                "salary",
                "no_expectation_saved",
                job_value,
                [],
                "This job states a salary. You have not saved a salary expectation.",
            ),
            "salary_min",
        )
    facts = [
        _fact("salary_min", str(p.salary_min)),
        _fact("salary_currency", p.salary_currency),
        _fact("salary_period", p.salary_period),
    ]
    yours = f"{_money(p.salary_min)} {p.salary_currency} {PERIOD.get(p.salary_period, '').lower()}"
    if p.salary_currency != job.salary_currency or p.salary_period != job.salary_period:
        return (
            _aspect(
                "salary",
                "not_comparable",
                job_value,
                facts,
                f"Your expectation ({yours}) uses a different currency or period from this "
                "job's salary; amounts are not converted.",
            ),
            None,
        )
    top = job.salary_max if job.salary_max is not None else job.salary_min
    if top >= p.salary_min:
        return (
            _aspect(
                "salary",
                "meets_expectation",
                job_value,
                facts,
                f"This job's salary reaches your expectation of {yours}.",
            ),
            None,
        )
    return (
        _aspect(
            "salary",
            "below_expectation",
            job_value,
            facts,
            f"This job's salary is below your expectation of {yours}.",
        ),
        None,
    )


def _title(job: Job, p: CandidateProfile) -> tuple[dict, str | None]:
    targets = [v for v in [*p.desired_roles, p.target_role] if v and v.strip()]
    if not targets:
        return (
            _aspect(
                "title",
                "no_targets_saved",
                job.title,
                [],
                "You have not saved desired roles or a target role.",
            ),
            "desired_roles",
        )
    facts = []
    if p.desired_roles:
        facts.append(_fact("desired_roles", list(p.desired_roles)))
    if p.target_role:
        facts.append(_fact("target_role", p.target_role))
    title = job.title.strip().casefold()
    if any(t.strip().casefold() == title for t in targets):
        return (
            _aspect(
                "title",
                "among_your_targets",
                job.title,
                facts,
                f"“{job.title}” is one of the roles you saved.",
            ),
            None,
        )
    return (
        _aspect(
            "title",
            "not_among_your_targets",
            job.title,
            facts,
            f"“{job.title}” is not one of the roles you saved.",
        ),
        None,
    )


REQUIREMENTS = _aspect(
    "requirements",
    "not_stated",
    None,
    [],
    "This job does not list structured skill or experience requirements, so your skills "
    "and experience were not compared.",
)


def compare(job: Job, profile: CandidateProfile, country_names: dict) -> dict:
    results = [
        _preference(
            "employment_type",
            job.employment_type,
            profile.employment_types,
            "employment_types",
            EMPLOYMENT,
            "employment types",
        ),
        _preference(
            "workplace_type",
            job.workplace_type,
            profile.work_arrangements,
            "work_arrangements",
            WORKPLACE,
            "work arrangements",
        ),
        _location(job, profile, country_names),
        _salary(job, profile),
        _title(job, profile),
    ]
    missing = [field for _, field in results if field]
    return {
        "rules": RULES,
        "aspects": [aspect for aspect, _ in results] + [REQUIREMENTS],
        "missing_information": [
            {"field": field, "text": MISSING_TEXT[field], "href": PROFILE_HREF} for field in missing
        ],
    }
