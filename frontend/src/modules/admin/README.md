# src/modules/admin/

The admin application area. `organizations.tsx`: organization list and manual employer verification (Package 5A); verify and revoke controls only when the API reports `permissions.verify_organizations` (Package 6A).

`catalogue.tsx`: occupation and skill master data (Package 6B) on `/admin/master-data`: create, edit, approve and retire entries, link skills to occupations with a basis, and show each record's history. Needs the `manage_catalogue` grant; otherwise a notice and no data.
