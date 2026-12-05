# API v1 (Package 6B): catalogue administration

All routes under `/api/v1`, session plus CSRF as elsewhere. Every route: `401 not_authenticated`; `403 permission_denied` for non-admins; `403 mfa_required` without MFA in the session; `403 permission_denied` without the `manage_catalogue` grant (writes audited as `catalogue.access_denied`).

`<kind>` is `occupations` or `skills`.

| Method and path | Body | Result |
|---|---|---|
| `GET /admin/catalogue/<kind>?status=&q=&order=&limit=` | | `{items: [entry], truncated}`. `status`: one status or a comma-separated list (`draft,approved` excludes retired); `q`: substring of the normalized name **or any alias**; `order`: `updated` (default, newest first) or `name`; `limit`: 1–500 (default 500). All filters run in the database before the limit; `truncated` is true when more rows match |
| `POST /admin/catalogue/<kind>` | `{name, aliases?: [], description?}` | `201` entry (draft) |
| `GET /admin/catalogue/<kind>/<id>` | | entry with `links` (all states) and `history` |
| `PATCH /admin/catalogue/<kind>/<id>` | `{revision, name?, aliases?, description?}` | entry |
| `POST /admin/catalogue/<kind>/<id>/approve` | `{revision}` | entry |
| `POST /admin/catalogue/<kind>/<id>/retire` | `{revision}` | entry |
| `GET /admin/catalogue/links?occupation_id=&skill_id=&status=` | | `{items: [link]}` |
| `POST /admin/catalogue/links` | `{occupation_id, skill_id, basis?}` | `201` link (draft) |
| `GET /admin/catalogue/links/<id>` | | link with `history` |
| `PATCH /admin/catalogue/links/<id>` | `{revision, basis}` | link |
| `POST /admin/catalogue/links/<id>/approve` | `{revision}` | link |
| `POST /admin/catalogue/links/<id>/retire` | `{revision}` | link |

Entry: `{id, kind, name, aliases, description, status, revision, created_at, created_by, updated_at, updated_by, approved_at, approved_by, retired_at, retired_by}` (people as `{id, full_name}`).

Link: `{id, occupation: {id, name, status}, skill: {id, name, status}, basis, status, revision, …timestamps and people}`.

History item: `{event, at, actor, from_status, to_status, changes, reason}`.

## Errors

| Code | Status | When |
|---|---|---|
| `invalid_request` | 400 | unknown `status`, `order` or out-of-range `limit`; validation (blank name, too long, too many aliases, alias repeating the entry's own terms, unknown field) |
| `duplicate_name` | 409 | a term is already a name or alias of another draft or approved entry of the same kind (`error.fields.conflicts`: `[{term, id, name, status}]`) |
| `duplicate_link` | 409 | an open link for that pair exists |
| `basis_required` | 400 | approving a link without basis, or clearing an approved link's basis |
| `entry_not_approved` | 409 | approving a link whose occupation or skill is not approved |
| `entry_retired` | 409 | linking a retired entry |
| `invalid_transition` | 409 | approving a non-draft, retiring a retired record, editing a retired record |
| `stale_revision` | 409 | `revision` differs from the stored one |
| `not_found` | 404 | unknown ID, unknown kind or action (after the permission checks, so nothing is revealed to callers without the grant) |

## Read interface (`apps.catalogue.published`, Python)

| Function | Returns |
|---|---|
| `approved_occupations()` / `approved_skills()` | approved entries: `id`, `name`, `aliases`, `description` |
| `approved_links(occupation_id=None)` | approved links whose occupation and skill are approved: `occupation_id`, `skill_id`, `basis` |
| `resolve_occupation(term)` / `resolve_skill(term)` | the approved entry whose name or alias matches the normalized term, or `None` |

Never returns draft or retired records. Not wired to any consumer in this package.
