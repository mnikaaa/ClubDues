# ClubDues

## Problem
Student clubs usually track members and dues in paper notebooks or messy spreadsheets, so treasurers lose track of who has paid and members cannot check their own status. This causes arguments, missed payments and extra work for the treasurer every semester.

## Users and roles
- **Member**: registers and logs in, joins clubs, and sees their own memberships, payments and remaining balance for each dues period.
- **Treasurer**: creates and manages their own clubs and dues periods, approves or removes members, records payments, and sees who is unpaid.

Registration always creates a Member. Treasurer accounts are created by the seed script, not by self-registration, and the server rejects club creation by anyone who is not a treasurer.

## User stories
1. As a **member**, I want to register and log in so that I have my own account.
   Accepted when: the password is stored hashed; an invalid email or a password shorter than 8 characters shows an error; after login I see my own dashboard; registering can never create a treasurer.

2. As a **treasurer**, I want to create and edit a club (name, description, default dues amount) so that members can join it.
   Accepted when: only a treasurer can create a club; the creator is the club's treasurer (taken from the login, not from the request); the default dues amount is a positive number; I can only edit or delete my own clubs.

3. As a **treasurer**, I want to record a payment for a member in a dues period so that the club knows who has paid, even when they pay in parts.
   Accepted when: the amount is positive; the membership and the dues period belong to the same club; only the treasurer of that club can record it; the member's total paid and remaining balance for that period update.

4. As a **member**, I want to browse clubs and request to join one so that I can become part of it.
   Accepted when: I can see the list of clubs; I cannot join the same club twice; a new request starts as pending.

5. As a **treasurer**, I want to approve or remove membership requests so that only real members are in my club.
   Accepted when: only the treasurer of that club can approve or remove; the member sees the updated status.

6. As a **member**, I want to see my payment history and my remaining balance for each dues period so that I know what I still owe.
   Accepted when: I only see my own payments, never another member's; each period shows the amount due, the total paid, the remaining balance and PAID or UNPAID.

7. As a **treasurer**, I want to see the members who have not paid for a dues period so that I can remind them.
   Accepted when: the list shows member name, paid so far and remaining balance; members who are paid for that period do not appear.

8. As a **treasurer**, I want to search members by name and filter by paid or unpaid, with pages, so that I can find people quickly in a large club.
   Accepted when: results are paginated (10 per page); search by name works; the filter works together with the search.

9. As a **treasurer**, I want to create a dues period for my club (for example "Semester 2 2026") with an amount and dates so that "unpaid" always means unpaid for a specific period.
   Accepted when: only the treasurer of that club can create it; the amount is positive; the end date is after the start date; a club can have many periods.

10. As a **treasurer**, I want to see the total collected for a dues period so that I can report to the club.
    Accepted when: the total equals the sum of all payments in that period.

## Business rules
- **Paid or unpaid:** a member is **paid** for a dues period when the sum of their payments in that period is at least the period's amount. Otherwise they are **unpaid**, and the remaining balance is the period's amount minus the sum of their payments. Paid status is calculated, never stored.
- **Who becomes a treasurer:** registration always creates a member. Treasurer accounts are created by the seed script. The server checks the role on every club or period action, and a treasurer can only manage clubs they own.
- **Ownership:** a member only sees their own memberships and payments; a treasurer only manages their own clubs, periods, memberships and payments.

## MVP scope
Must have:
1. Register and log in (story 1)
2. Treasurer creates and edits a club (story 2)
3. Treasurer records a payment, partial payments allowed (story 3)
4. Member browses and joins clubs (story 4)
5. Treasurer approves or removes members (story 5)
6. Member views payment history and remaining balance (story 6)
7. Treasurer sees the unpaid members list (story 7)
8. Search, filter and pagination, the stretch feature (story 8)
9. Treasurer creates dues periods (story 9)

Nice to have:
10. Total collected per dues period (story 10)

## Entities
| Entity | Main attributes | Relations |
|---|---|---|
| User | name, email, passwordHash, role (MEMBER / TREASURER) | has many Memberships; has many Clubs (as treasurer) |
| Club | name, description, default duesAmount, treasurerId | belongs to a User (treasurer); has many Memberships; has many DuesPeriods |
| DuesPeriod | name, amount, startDate, endDate, clubId | belongs to a Club; has many Payments |
| Membership | userId, clubId, status (PENDING / ACTIVE), joinedAt | belongs to a User and a Club; has many Payments |
| Payment | amount, paidAt, note, membershipId, duesPeriodId | belongs to a Membership and a DuesPeriod |

## Stretch feature
Search + pagination.
What it does in this app: the treasurer can search the members of a club by name, filter by paid or unpaid for a dues period, and browse results 10 per page. The club list for members is also paginated.

## Repository
https://github.com/mnikaaa/ClubDues