# ClubDues ERD

```mermaid
erDiagram
    USER ||--o{ CLUB : "is treasurer of"
    USER ||--o{ MEMBERSHIP : "has"
    CLUB ||--o{ MEMBERSHIP : "has"
    MEMBERSHIP ||--o{ PAYMENT : "has"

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
        float duesAmount
        int treasurerId FK
        datetime createdAt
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
        float amount
        datetime paidAt
        string note
    }
```

## Relations

- **User 1-N Club**: one treasurer manages many clubs; each club has exactly one treasurer.
- **User N-N Club**: a user can join many clubs and a club has many users. This is resolved with the **Membership** table, which holds one row per (user, club) pair. A unique constraint on (userId, clubId) stops a user joining the same club twice.
- **Membership 1-N Payment**: one membership has many payments (one per month of dues). Deleting a membership deletes its payments.