# src/modules/

Code owned by one application area. Each area is logically separated inside a single Next.js codebase (D-001). Host and subdomain routing is deferred to infrastructure setup.

| Folder       | Application                                                                       | Planned URL (D-001)                |
| ------------ | --------------------------------------------------------------------------------- | ---------------------------------- |
| `public/`    | Public website and SEO job listings                                               | apex domain                        |
| `candidate/` | Candidate application                                                             | `/career`                          |
| `employer/`  | Employer application                                                              | employer subdomain                 |
| `admin/`     | Super Admin application                                                           | admin subdomain                    |
| `identity/`  | Sign-in, registration, verification, password recovery and MFA pages (Package 2A) | apex domain (shared by every area) |

Rules: a module may import from `@/components`, `@/lib` and `@/config`, never from another module. Route files stay in `src/app/` and stay thin; they compose code from a module.

Package 1: `public/` holds the landing page. Navigation for every area is centralized in `src/config/navigation.ts`; the candidate, employer and admin modules have no screens yet (their routes render explicit unavailable states).
