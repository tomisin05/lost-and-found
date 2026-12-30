# Potomac Heights lost and found

Implementation specification for a mobile-first lost-and-found web application serving Potomac Heights. Residents use the app without accounts. Staff manage posts through one shared admin login, and all physical returns happen at the office.

1. [Product requirements and user journeys](docs/product.md)
2. [Technical design, API, and data model](docs/technical-design.md)
3. [Delivery plan and zero-cost operation](docs/delivery-plan.md)
4. [Repository and boilerplate specification](docs/scaffolding.md)

These documents incorporate the owner's decisions from 29 December 2026. Those decisions supersede conflicting proposals in the supplied PDFs. This repository currently contains documentation; application implementation has not started.

The selected stack is React + TypeScript + Vite for the frontend, TypeScript + Hono on Cloudflare Workers for the backend, D1 for SQL, and R2 for photos. The next implementation stage creates boilerplate only, as defined in the scaffolding specification.
