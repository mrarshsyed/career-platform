# src/modules/admin/

The admin application area. `organizations.tsx`: organization list and manual employer verification (Package 5A); verify and revoke controls only when the API reports `permissions.verify_organizations` (Package 6A).

`catalogue.tsx`: occupation and skill master data (Package 6B) on `/admin/master-data`: create, edit, approve and retire entries, link skills to occupations with a basis, and show each record's history. Needs the `manage_catalogue` grant; otherwise a notice and no data.

`ai-controls.tsx`: AI controls and usage (Package 6C) on `/admin/ai`: effective gateway state (environment configuration and emergency switch shown separately), the emergency switch with a reason and confirmation, the platform and candidate monthly token budgets, usage by AI feature from the gateway ledger, and recent changes. Needs the `manage_ai` grant; otherwise a notice and no data.
