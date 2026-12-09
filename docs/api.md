# ClubDues API contract

Base URL (local): `http://localhost:3000`

The "Who can call" column is the target access rule. Authentication and role checks are added in M3; until then every endpoint is open.

## Error format (all endpoints)

```json
{ "statusCode": 400, "message": ["amount must be a positive number"], "error": "Bad Request" }
```

## Clubs

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /clubs | anyone logged in | - | 200 Club[] | 401 |
| GET | /clubs/:id | anyone logged in | - | 200 Club | 400, 401, 404 |
| POST | /clubs | treasurer | { name, description, duesAmount } (treasurer comes from the login) | 201 Club | 400, 401, 403 |
| PATCH | /clubs/:id | treasurer (owner of the club) | { name?, description?, duesAmount? } | 200 Club | 400, 401, 403, 404 |
| DELETE | /clubs/:id | treasurer (owner of the club) | - | 204 | 400, 401, 403, 404 |

`duesAmount` on a club is the default amount for new dues periods.

## Dues periods

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /dues-periods?clubId=1 | anyone logged in | - | 200 DuesPeriod[] | 400, 401 |
| GET | /dues-periods/:id | anyone logged in | - | 200 DuesPeriod | 400, 401, 404 |
| GET | /dues-periods/:id/balances?status=UNPAID&membershipId=1 | treasurer of the club; a member for their own membership | - | 200 Balance[] | 400, 401, 403, 404 |
| POST | /dues-periods | treasurer of the club | { clubId, name, amount, startDate, endDate } | 201 DuesPeriod | 400, 401, 403 |
| PATCH | /dues-periods/:id | treasurer of the club | { name?, amount?, startDate?, endDate? } | 200 DuesPeriod | 400, 401, 403, 404 |
| DELETE | /dues-periods/:id | treasurer of the club | - | 204 | 400, 401, 403, 404, 409 |

A **Balance** is `{ membershipId, user, amount, paid, remaining, status }` where status is `PAID` when `paid >= amount`, otherwise `UNPAID`. `409` on DELETE means the period already has payments.

## Memberships

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /memberships?clubId=1 | treasurer of that club | - | 200 Membership[] | 400, 401, 403 |
| GET | /memberships/:id | owner, treasurer of the club | - | 200 Membership | 400, 401, 403, 404 |
| POST | /memberships | member | { userId, clubId } | 201 Membership | 400, 401, 409 |
| PATCH | /memberships/:id | treasurer of the club | { status } (PENDING or ACTIVE) | 200 Membership | 400, 401, 403, 404 |
| DELETE | /memberships/:id | owner, treasurer of the club | - | 204 | 400, 401, 403, 404 |

`409` on POST means the user already joined that club.

## Payments

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /payments?membershipId=1 | owner, treasurer of the club | - | 200 Payment[] | 400, 401, 403 |
| GET | /payments/:id | owner, treasurer of the club | - | 200 Payment | 400, 401, 403, 404 |
| POST | /payments | treasurer of the club | { membershipId, duesPeriodId, amount, note? } | 201 Payment | 400, 401, 403 |
| PATCH | /payments/:id | treasurer of the club | { amount?, note? } | 200 Payment | 400, 401, 403, 404 |
| DELETE | /payments/:id | treasurer of the club | - | 204 | 400, 401, 403, 404 |

`400` on POST also covers a dues period that does not belong to the membership's club.

## Planned for M3

Registration and login (`POST /auth/register`, `POST /auth/login`). Registration always creates a member; treasurer accounts come from the seed script.