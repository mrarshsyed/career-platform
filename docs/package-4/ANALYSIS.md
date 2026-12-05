# Career analysis rules (`career-analysis-v1`)

Deterministic (DEC-4-1). Inputs are the candidate's **saved** Digital Twin only: profile fields and the experience, education, skill, language and certification entries. Entries with `source = cv` were extracted from a CV **and confirmed by the candidate**; unconfirmed extraction drafts are never read. The same profile and date always give the same result.

All thresholds below are **provisional** and versioned with the analysis. Changing them changes the version, not the data.

What the analysis is **not**: Profile Strength (completeness, Package 3, unchanged), Career Strength, Job Match, Opportunity Readiness, a score, a rank or a hiring probability. No number is shown except durations and counts taken from the profile.

## Evidence model

Every statement cites the facts it rests on. A fact is identified by a stable reference:

| Reference | Fact |
|---|---|
| `experience:<uuid>` | One experience entry |
| `education:<uuid>` | One education entry |
| `skill:<uuid>` | One skill entry |
| `language:<uuid>` | One language entry |
| `certification:<uuid>` | One certification entry |
| `profile:career_stage`, `profile:target_role`, `profile:desired_roles`, `profile:career_direction`, `profile:headline` | A profile field |

The response includes a `facts` map from reference to `{kind, label, source}`. `label` is built from the candidate's own saved text (for example *Data Analyst at Example Ltd*), `source` is `manual`, `cv_confirmed` or `profile`. Facts are listed only when cited.

## Matching text (shared)

- Text is compared after Unicode case folding, with punctuation turned into spaces and whitespace collapsed.
- A term matches a skill entry when the normalized names are equal or the catalogue lists the skill's name as an alias of the term.
- A term is **mentioned** in an experience entry when it appears as whole words in its title or description.

## 1. Career-level estimate

Levels: `entry`, `early_career`, `mid_level`, `senior`, `lead`. Labels: *Entry level*, *Early career*, *Mid-level*, *Senior*, *Lead or manager*.

**Experience time:** the union of all experience intervals, from `start_month` to `end_month`, or to the current month for a current role. Overlaps are counted once; future months are ignored.

| Months | Band |
|---|---|
| under 12 | `entry` |
| 12–35 | `early_career` |
| 36–83 | `mid_level` |
| 84 and more | `senior` |

**Title signal (most recent role:** current, otherwise the latest end month):
- a lead word (*lead, principal, staff, manager, head, director, chief, vp*) with at least 60 months raises the band by one (`mid_level` to `senior`, `senior` to `lead`);
- a senior word (*senior, sr*) with at least 60 months raises `mid_level` to `senior`;
- an entry word (*intern, trainee, apprentice, junior, graduate*) with under 24 months sets `entry`.

A title can move the estimate by at most one band, and the months always remain the main basis.

**Insufficient information** (`status: "insufficient_information"`, no level):
- no experience entries, unless the candidate states `career_stage = graduate` **and** has an education entry. That case gives `entry`, citing the stated stage and the education;
- otherwise `missing` lists what would allow an estimate (add experience, or set the career stage).

**Notes added to the basis:**
- `career_direction = change` or `career_stage = career_changer`: *This estimate reflects your past roles; a move to a new field can start at a different level.*
- `career_stage = returner`: *This counts your earlier experience; time away is not counted against you.*

Output: `{status, level, label, basis: [sentences], evidence: [references], missing: [...]}`. Sentences state the counted time in years and months (*About 4 years 2 months of experience across 3 roles*), never a score.

## 2. Strengths

Each strength has a `kind`, a sentence and its evidence. At most six, in this order:

| Kind | Rule |
|---|---|
| `sustained_experience` | 36 months or more of experience time |
| `leadership` | a lead word in any experience title |
| `skill_in_practice` | a listed skill also mentioned in an experience entry (strongest evidence: skill and the role that used it). Up to three |
| `advanced_skill` | a skill marked `advanced` or `expert` (self-declared, labelled so). Up to two, skipping skills already shown in practice |
| `credential` | a certification that is not expired |
| `languages` | two or more languages at `professional_working` or above |
| `education` | an education entry with a qualification |

None of these → `status: "insufficient_information"` with the inputs that would help.

## 3. Missing profile information

Inputs that would make the analysis better. This is **not** Profile Strength, which stays the completeness measure. Each item has a `key`, a sentence and a link to an existing screen.

| Key | When | Link |
|---|---|---|
| `experience` | no experience entries and not a graduate | `/career/onboarding?step=experience` |
| `experience_detail` | an experience entry without a description (skills cannot be corroborated) | `/career/profile#profile-experience` |
| `skills` | no skills | `/career/onboarding?step=skills` |
| `skill_levels` | skills without a proficiency | `/career/profile#profile-skills` |
| `target_role` | neither a target role nor desired roles | `/career/profile#profile-direction` |
| `career_stage` | no career stage | `/career/profile#profile-personal` |
| `education` | graduate stage without education | `/career/onboarding?step=education` |

## 4. Fixture role catalogue (`fixture-roles-v1`, DEC-4-2)

`backend/apps/careers/data/fixture_roles_v1.json`. **Synthetic test data**, written for this package, not market data. Every API response that uses it says so (`catalogue.fixture = true`, `catalogue.notice`), and the UI shows a *Test fixture data* label wherever a role or requirement appears.

**Production gate (review finding 1):** where `CAREER_FIXTURE_CATALOGUE_ALLOWED` is false (always in production), the catalogue is never loaded (`analysis.catalogue()` raises), paths are `unavailable` with reason `no_approved_catalogue`, path-derived actions are omitted, and the Agent context carries no path titles. Development, CI and staging keep it, labelled.

About ten roles in three families (data, software, operations/people), at several levels. Each role has:
- `id`, `title`, `family`, `level`, `aliases` (title phrases that match it), `next` (roles it commonly leads to);
- `requirements`: `{id, kind: skill | experience | certification | education, name, importance: core | helpful, min_proficiency?, min_months?, aliases?, accepted_levels?, fields?}`. Education requirements state the qualification levels they accept (`degree`, `bootcamp`) and the fields of study that match;
- `basis`: *Synthetic requirement written for testing (fixture-roles-v1). Not derived from job postings or market data.*

## 5. Career paths

Up to four paths, chosen and ordered as follows:
1. **Stated targets:** catalogue roles whose title or aliases match the target role or a desired role. Fit reason: *You named this as a target* (cites `profile:target_role` or `profile:desired_roles`). A stated target that matches no catalogue role is reported in `unmatched_targets`, with the note that its requirements cannot be compared.
2. **Progression:** a role in the same family as the most recent experience title (matched by alias), at the same level or one level up, or listed in that role's `next`. Fit reason: *A common next step from your role as …* (cites the experience).
3. **Skill overlap:** roles where at least half of the core skill requirements are met or mentioned. Fit reason: *Your profile shows N of M core skills* (cites the skills).

Duplicates are merged and their reasons combined. No candidate data → `status: "insufficient_information"`, with the missing inputs (target role, skills, experience).

### Requirement status (the gap rules)

A profile can show that a skill is present. It **cannot** prove that a skill is absent. So *missing* is used only when the profile holds measurable evidence below the requirement; silence is reported as silence.

| Status | Meaning | Group in the UI |
|---|---|---|
| `met` | Saved evidence shows it: a listed skill (with a stated level at or above `min_proficiency` when one is set); enough months in matching roles; a current matching certification; an education entry whose level and field both match | Met |
| `mentioned_not_listed` | Not a listed skill, but mentioned in an experience entry | Mentioned but not listed: add it if you have it |
| `level_unconfirmed` | Skill listed **without a level** while the role sets `min_proficiency`: present, but the minimum cannot be confirmed | Not yet confirmed |
| `unconfirmed` | Education entry that lacks the detail to compare: no recognisable qualification level, or a degree level with no field of study | Not yet confirmed |
| `below_level` | Listed, but the stated proficiency is below the requirement's minimum | **Gap to build** |
| `insufficient_experience` | Experience requirement with a measurable shortfall (for example 14 of 36 months in the family) | **Gap to build** |
| `expired` | The matching certification has expired | **Gap to build** |
| `not_matched` | Education entry with enough detail that differs from the requirement: a level it does not accept (for example a diploma for a degree) or another field | **Gap to build** (shown on the path; no "build" action) |
| `not_mentioned` | The profile says nothing about it | Not in your profile: add it if you have it, or build it |

Each requirement carries its `basis` (from the catalogue) and its evidence (the facts that met or partly met it).

**Education matching.** The qualification text is read for a level (doctorate, master's, bachelor's, generic degree, bootcamp, below degree; provisional word lists in `analysis.QUALIFICATION_LEVELS`); the field is read from the field of study, or from the qualification text when no field is stated (for example *BSc Mathematics*). With several entries the best result wins (`met`, then `unconfirmed`, then `not_matched`) and only those entries are cited.

## 6. Action plan

At most five actions, ordered by priority. Each has `{id, priority, title, reason, evidence, link?}`; links point only to existing screens (`/career/profile#…`, `/career/onboarding?step=…`, `/career/grow`).

1. Missing inputs that block an estimate or the paths (`experience`, `skills`, `target_role`).
2. `mentioned_not_listed` core skills on the top path: *List X as a skill*, citing the experience that mentions it.
3. Unconfirmed requirements on the top path: *Add your X level* (`level_unconfirmed`, links to skills) and *Add detail to your education* (`unconfirmed` education, links to education).
4. Gaps to build on the top path (`below_level`, `insufficient_experience`, `expired`), core before helpful. A `not_matched` qualification is shown on the path but gets no action.
5. `not_mentioned` core skills on the top path: *Add X if you have it, or plan to build it.*
6. Other missing information (`experience_detail`, `skill_levels`, `career_stage`, `education`).

No profile data → a single action: complete the profile set-up.
