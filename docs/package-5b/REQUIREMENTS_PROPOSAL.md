# Proposed contract: structured job requirements (not implemented)

**Status: proposal awaiting owner decision.** Package 5A jobs have no structured requirements, so Package 5B compares only stated conditions. Nothing below is built, and the employer job form is unchanged.

## Proposed fields on `Job`

A `requirements` list, at most 30 items, edited in the job form and required to be confirmed by a human (D-045: no AI-only criteria):

| Field | Values |
|---|---|
| `kind` | `skill`, `experience`, `education`, `language`, `certification` |
| `name` | free text ≤ 100 (skill, language, certification name; field of study), until Package 6 master data supplies codes |
| `importance` | `mandatory`, `preferred`, `trainable` (D-045) |
| `minimum` | by kind: skill proficiency (`beginner`…`expert`), years of experience (0–40), qualification level, language proficiency (`elementary`…`native`); optional |

Rules: published jobs keep their requirements under the 5A publishing rules; changing requirements on a published job is audited like other edits (field names only).

## How 5B would compare them (`comparison-v2`)

Per requirement, from the candidate's saved facts only: `met` (a saved fact with the same name, case-insensitive, at or above the minimum), `below_minimum`, `level_unconfirmed` (fact saved without a level), `not_in_profile` (the profile does not mention it; never presented as "lacking"), with the facts cited, as in Package 4. Mandatory items are shown first. Still no score, rank or probability, and no hard filtering: candidates can apply regardless.

## Questions for the owner

1. Approve adding structured requirements to the employer job form (5A screens) in this package, or defer to a later checkpoint?
2. Free-text names until master data, or wait for Package 6 codes?
3. Should `mandatory` requirements ever block applying, or only be shown?
