# ClubDues ERD

```mermaid
erDiagram
    USER ||--o{ CLUB : "is treasurer of"
    USER ||--o{ MEMBERSHIP : "has"
    CLUB ||--o{ MEMBERSHIP : "has"
    CLUB ||--o{ DUES_PERIOD : "has"
    MEMBERSHIP ||--o{ PAYMENT : "has"
    DUES_PERIOD ||--o{ PAYMENT : "receives"

    USER {
        int id PK
        string name
        string email UK
        string passwordHash
        enum role "MEMBER or TREASURER"
        datetime createdAt
    }
    CLUB {
        int id PK
        string name
        string description
        float duesAmount "default for new periods"
        int treasurerId FK
        datetime createdAt
    }
    DUES_PERIOD {
        int id PK
        int clubId FK
        string name
        float amount
        datetime startDate
        datetime endDate
    }
    MEMBERSHIP {
        int id PK
        int userId FK
        int clubId FK
        enum status "PENDING or ACTIVE"
        datetime joinedAt
    }
    PAYMENT {
        int id PK
        int membershipId FK
        int duesPeriodId FK
        float amount
        datetime paidAt
        string note
    }
```

## Relations

- **User 1-N Club**: one treasurer manages many clubs; each club has exactly one treasurer.
- **User N-N Club**: a user can join many clubs and a club has many users. This is resolved with the **Membership** table (one row per user and club pair). A unique constraint on (userId, clubId) stops a user joining the same club twice.
- **Club 1-N DuesPeriod**: a club has many dues periods (for example one per semester).
- **Membership 1-N Payment** and **DuesPeriod 1-N Payment**: every payment belongs to one membership and one dues period, so partial payments add up per member and per period.

## Paid or unpaid

Paid status is not stored. A member is paid for a period when the sum of their payments in that period is at least the period's amount; the remaining balance is the amount minus that sum.