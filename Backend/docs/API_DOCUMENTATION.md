# SkillSwap REST API Documentation

Base URL: `/api/v1`

Authentication: Bearer JWT (`Authorization: Bearer <access_token>`).

Error response format:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

## 1. Health
- `GET /health` — Service health check.

## 2. Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Register a new `USER` account. Returns `{ access_token, token_type, expires_at, user }`.
- `POST /api/v1/auth/login` — Authenticate with `{ email, password }`. Returns `{ access_token, token_type, expires_at, user }`.
- `POST /api/v1/auth/logout` — Revoke current Bearer token.
- `GET /api/v1/auth/me` — Get current authenticated user profile (`password_hash` never exposed).

## 3. Users (`/api/v1/users`)
- `GET /api/v1/users/me` — Get authenticated user's profile.
- `PUT /api/v1/users/me` — Update `name`, `phone`, `bio`, `location`.
- `GET /api/v1/users/{user_id}` — Get public profile of another user.

## 4. Skills (`/api/v1/skills`, `/api/v1/user-skills`)
- `GET /api/v1/skills?search=&category=` — List/search skill catalog.
- `POST /api/v1/skills` *(Admin)* — Create a skill (`skill_name`, `description`, `category`).
- `PUT /api/v1/skills/{skill_id}` *(Admin)* — Update a skill.
- `DELETE /api/v1/skills/{skill_id}` *(Admin)* — Delete a skill.
- `GET /api/v1/user-skills?skill_type=` — List current user's `TEACHING` / `LEARNING` skills.
- `GET /api/v1/user-skills/users/{user_id}?skill_type=` — List another user's skills.
- `POST /api/v1/user-skills` — Add a skill (`skill_id`, `skill_type`, `proficiency_level`).
- `PUT /api/v1/user-skills/{user_skill_id}` — Update `proficiency_level`.
- `DELETE /api/v1/user-skills/{user_skill_id}` — Remove user skill.

## 5. Tutor Discovery (`/api/v1/discovery`)
- `GET /api/v1/discovery/tutors?skill_id=&category=&proficiency_level=&offered_skill_id=&compatible_swap_only=` — Search tutors teaching matching skills, with `is_swap_compatible` indicator and average rating.

## 6. Availability (`/api/v1/availability`)
- `GET /api/v1/availability/me` — List current user's availability slots.
- `POST /api/v1/availability` — Add availability (`day_of_week`, `start_time`, `end_time`, `timezone`).
- `PUT /api/v1/availability/{availability_id}` — Update availability slot.
- `DELETE /api/v1/availability/{availability_id}` — Delete availability slot.
- `GET /api/v1/availability/users/{user_id}` — View another user's availability.
- `GET /api/v1/availability/overlap/{other_user_id}` — Find overlapping availability windows with another user.

## 7. Learning Requests (`/api/v1/requests`)
- `POST /api/v1/requests` — Create `SWAP` (requires `offered_skill_id`) or `PAID` (`offered_skill_id` must be null) request.
- `GET /api/v1/requests?direction=sent|received&request_status=` — List requests involving current user.
- `GET /api/v1/requests/{request_id}` — View request details (participants/admin only).
- `PATCH /api/v1/requests/{request_id}/status` — Transition request status (`ACCEPTED`/`REJECTED` by teacher, `CANCELLED`, `COMPLETED`).

## 8. Learning Sessions (`/api/v1/sessions`)
- `POST /api/v1/sessions` — Schedule a session for an `ACCEPTED` request. Supports both main and exchange directions for `SWAP`, and main direction only for `PAID`. Prevents participant time conflicts.
- `GET /api/v1/sessions?session_status=&request_id=` — List user's sessions.
- `GET /api/v1/sessions/{session_id}` — View session details.
- `PATCH /api/v1/sessions/{session_id}/reschedule` — Reschedule a `SCHEDULED` session with conflict checks.
- `PATCH /api/v1/sessions/{session_id}/status` — Update status (`COMPLETED`, `CANCELLED`, `NO_SHOW`).

## 9. Payments (`/api/v1/payments`)
- `POST /api/v1/payments/initiate` — Initiate a `PENDING` payment for a `PAID` request (strictly forbidden for `SWAP`).
- `POST /api/v1/payments/{payment_id}/verify` — Verify payment (`SUCCESS`, `FAILED`, `CANCELLED`). Failed/cancelled attempts allow retrying via `initiate`.
- `GET /api/v1/payments` — List user's payment history.
- `GET /api/v1/payments/{payment_id}` — View single payment record.

## 10. Messages (`/api/v1/messages`)
- `POST /api/v1/messages` — Send a message (validates request participant membership if `request_id` is supplied).
- `GET /api/v1/messages?request_id=&peer_id=` — Retrieve message history.
- `PATCH /api/v1/messages/{message_id}/read` — Mark message as read (receiver only).

## 11. Reviews (`/api/v1/reviews`)
- `POST /api/v1/reviews` — Review a `COMPLETED` session (`rating` 1–5, one review per participant per session).
- `GET /api/v1/reviews/users/{user_id}` — Get user's reviews and calculated `average_rating`.

## 12. Badges (`/api/v1/badges`)
- `GET /api/v1/badges` — List available badges.
- `GET /api/v1/badges/me` — List current user's earned badges.
- `GET /api/v1/badges/users/{user_id}` — List a user's earned badges.
- `POST /api/v1/badges` *(Admin)* — Create badge.
- `PUT /api/v1/badges/{badge_id}` *(Admin)* — Update badge.
- `DELETE /api/v1/badges/{badge_id}` *(Admin)* — Delete badge.
- `POST /api/v1/badges/award` *(Admin)* — Award a badge to a user.

## 13. Admin Dashboard (`/api/v1/admin`)
- `GET /api/v1/admin/stats` — Platform counts and total revenue from `SUCCESS` payments.
- `GET /api/v1/admin/users` — List all users.
- `PATCH /api/v1/admin/users/{user_id}/role` — Update a user's role (`USER` / `ADMIN`).
- `GET /api/v1/admin/requests` — List all learning requests.
- `GET /api/v1/admin/sessions` — List all learning sessions.
- `GET /api/v1/admin/payments` — List all payments.
