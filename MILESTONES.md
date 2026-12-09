# Milestones

## M0 Proposal (week 3)

**Which story did you cut from the MVP, and why?**

After the lecturer's feedback I moved story 7 (unpaid list) and story 8 (search and pagination) into the must-have scope, because the unpaid list is the core of the app and a stretch feature is required by M4. The only story left as nice-to-have is story 10 (total collected per dues period), because the treasurer can already see every payment without it.

## M1 Frontend prototype (week 5)

**What state lives in the store and what stays inside a component? Why?**

The Pinia store holds data that more than one page needs: the list of clubs, the selected club, and their loading and error flags. This way the data is fetched in one place and every page shows the same thing, instead of each page fetching and tracking its own copy. State that only one component uses stays inside that component, such as what the user types in the login form and its validation error messages. No other page needs them, so keeping them local keeps the store small and easy to understand.

### Checklist
- Wireframes: `docs/wireframes/`
- Vue 3 + TypeScript app with Vite in `web/`, strict mode on, ESLint passes (`npm run lint`)
- Routes: `/clubs`, `/clubs/:id` (detail page with route parameter), `/my-payments`, `/login`
- Form with client-side validation: login form (`LoginView.vue`)
- Pinia store (`stores/clubs.ts`) and service layer (`services/clubService.ts`) calling a mock API (json-server, `web/db.json`)
- Loading, empty and error states: club list and club detail pages

### How to run
1. `cd web`
2. `npm install`
3. `npm run mock` (fake API on port 3000)
4. In a second terminal: `npm run dev` (app on http://localhost:5173)

## M2 Backend API (week 7)

**Why did you choose this relation (1-N or N-N) between two of your entities?**

Users and clubs have an N-N relation: a user can join many clubs and a club has many users. A direct N-N cannot be stored in a relational database, so I resolved it with a Membership table that holds one row per (user, club) pair, which makes two 1-N relations. This also gives me a place to store the status (PENDING or ACTIVE) so a treasurer can approve requests, and a unique constraint on (userId, clubId) stops a user joining the same club twice. Payments are 1-N from Membership: one membership has many payments, because dues are paid every month, and each payment belongs to exactly one membership.

Payments also belong to a DuesPeriod (another 1-N relation), so partial payments add up per member and per period, and "unpaid" is calculated as the period amount minus the sum of the member's payments.

### Checklist
- API contract: `docs/api.md`, ERD: `docs/erd.md`
- NestJS API in `api/`, one module per resource (clubs, memberships, payments) with controller, service and DTOs
- Prisma schema, migration (`api/prisma/migrations`) and seed script (`api/prisma/seed.ts`), PostgreSQL runs in Docker (`docker-compose.yml`)
- CRUD on 3 entities with server-side validation (ValidationPipe + class-validator)
- Status codes 200, 201, 204, 400, 404 (and 409), consistent error JSON

### How to run
1. `docker compose up -d`
2. `cd api`, then `npm install`
3. Copy `.env.example` to `.env`
4. `npx prisma migrate dev` then `npm run seed`
5. `npm run start:dev` (API on http://localhost:3000)