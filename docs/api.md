# ClubDues API contract

Base URL (local): `http://localhost:3000`

The "Who can call" column is the target access rule. Authentication and role checks are added in M3; in M2 every endpoint is open.

## Error format (all endpoints)

```json
{ "statusCode": 400, "message": ["duesAmount must be a positive number"], "error": "Bad Request" }
```

## Clubs

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /clubs | anyone logged in | - | 200 Club[] | 401 |
| GET | /clubs/:id | anyone logged in | - | 200 Club | 400, 401, 404 |
| POST | /clubs | treasurer | { name, description, duesAmount, treasurerId } | 201 Club | 400, 401, 403 |
| PATCH | /clubs/:id | treasurer (owner of the club) | { name?, description?, duesAmount? } | 200 Club | 400, 401, 403, 404 |
| DELETE | /clubs/:id | treasurer (owner of the club) | - | 204 | 400, 401, 403, 404 |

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
| POST | /payments | treasurer of the club | { membershipId, amount, note? } | 201 Payment | 400, 401, 403 |
| PATCH | /payments/:id | treasurer of the club | { amount?, note? } | 200 Payment | 400, 401, 403, 404 |
| DELETE | /payments/:id | treasurer of the club | - | 204 | 400, 401, 403, 404 |

## Planned for M3

Registration and login (`POST /auth/register`, `POST /auth/login`) and user endpoints are added together with JWT authentication.