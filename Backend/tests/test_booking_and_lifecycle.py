from datetime import datetime, timedelta, timezone
from tests.test_helpers import BaseAPITestCase
from app.models.learning import LearningSession


class TestBookingAndLifecycleScenarios(BaseAPITestCase):
    """Covers Scenarios A, B, C, D, and E from the Booking & Session specification."""

    def _setup_skills_and_users(self):
        _, admin_token = self.create_admin_and_token()
        rakesh, rakesh_token = self.register_user("Rakesh", "rakesh@example.com")
        learner1, learner1_token = self.register_user("Learner One", "learner1@example.com")
        learner2, learner2_token = self.register_user("Learner Two", "learner2@example.com")

        python_id = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Python", "category": "Software Engineering"},
        ).json()["skill_id"]
        design_id = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Graphic Designing", "category": "Design & UI/UX"},
        ).json()["skill_id"]

        # Rakesh teaches Python (Mon 18-21, Wed 17-20, Sat 10-13) and wants to learn Graphic Designing
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(rakesh_token),
            json={"skill_id": python_id, "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(rakesh_token),
            json={"skill_id": design_id, "skill_type": "LEARNING", "proficiency_level": "BEGINNER"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "WEDNESDAY", "start_time": "17:00:00", "end_time": "20:00:00", "timezone": "UTC"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "SATURDAY", "start_time": "10:00:00", "end_time": "13:00:00", "timezone": "UTC"},
        )

        # Learner1 learns Python & teaches Graphic Designing (Sat 10-13)
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(learner1_token),
            json={"skill_id": python_id, "skill_type": "LEARNING", "proficiency_level": "BEGINNER"},
        )
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(learner1_token),
            json={"skill_id": design_id, "skill_type": "TEACHING", "proficiency_level": "ADVANCED"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(learner1_token),
            json={"day_of_week": "SATURDAY", "start_time": "10:00:00", "end_time": "13:00:00", "timezone": "UTC"},
        )

        return (rakesh, rakesh_token), (learner1, learner1_token), (learner2, learner2_token), python_id, design_id

    def test_scenario_a_paid_booking_lifecycle(self) -> None:
        (rakesh, rakesh_token), (l1, l1_token), _, python_id, _ = self._setup_skills_and_users()

        # 2026-12-23 is Wednesday (Rakesh available 17:00 - 20:00 -> 5 slots for 60m)
        slots = self.client.get(
            f"/api/v1/availability/{rakesh['user_id']}/slots?target_date=2026-12-23&duration_minutes=60",
            headers=self.auth_header(l1_token),
        ).json()
        self.assertEqual(len(slots), 5)

        # Learner1 sends PAID booking request for 17:00-18:00
        req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l1_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
                "session_mode": "ONLINE",
                "meeting_link": "https://meet.example.com/py-1",
            },
        )
        self.assertEqual(req.status_code, 201, req.text)
        req_id = req.json()["request_id"]

        # Rakesh accepts -> session becomes PENDING_PAYMENT
        self.client.patch(f"/api/v1/requests/{req_id}/accept", headers=self.auth_header(rakesh_token))
        pending_sessions = self.client.get("/api/v1/sessions/pending", headers=self.auth_header(l1_token)).json()
        self.assertEqual(len(pending_sessions), 1)
        self.assertEqual(pending_sessions[0]["session_status"], "PENDING_PAYMENT")
        ses_id = pending_sessions[0]["session_id"]

        # Learner1 pays -> session automatically becomes SCHEDULED
        pay = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(l1_token),
            json={"request_id": req_id, "session_id": ses_id, "amount": "1000.00", "currency": "INR"},
        ).json()
        self.client.post(
            f"/api/v1/payments/{pay['payment_id']}/verify",
            headers=self.auth_header(l1_token),
            json={"payment_status": "SUCCESS"},
        )

        upcoming = self.client.get("/api/v1/sessions/upcoming", headers=self.auth_header(l1_token)).json()
        self.assertEqual(len(upcoming), 1)
        self.assertEqual(upcoming[0]["session_status"], "SCHEDULED")

        # Start -> Complete -> Review
        self.client.patch(f"/api/v1/sessions/{ses_id}/start", headers=self.auth_header(rakesh_token))
        comp = self.client.patch(f"/api/v1/sessions/{ses_id}/complete", headers=self.auth_header(rakesh_token))
        self.assertEqual(comp.json()["session_status"], "COMPLETED")
        rev = self.client.post(
            "/api/v1/reviews",
            headers=self.auth_header(l1_token),
            json={"session_id": ses_id, "rating": 5, "comment": "Awesome paid session!"},
        )
        self.assertEqual(rev.status_code, 201)

    def test_scenario_b_swap_two_directions_and_course_progress(self) -> None:
        (rakesh, rakesh_token), (l1, l1_token), _, python_id, design_id = self._setup_skills_and_users()

        req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l1_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "offered_skill_id": design_id,
                "request_type": "SWAP",
                "planned_duration_weeks": 4,
                "planned_sessions_per_week": 2,
            },
        ).json()
        req_id = req["request_id"]
        self.client.patch(f"/api/v1/requests/{req_id}/accept", headers=self.auth_header(rakesh_token))

        # Direction 1: Rakesh teaches Python to Learner1 (Wed 17:00)
        s1 = self.client.post(
            f"/api/v1/requests/{req_id}/sessions",
            headers=self.auth_header(l1_token),
            json={
                "request_id": req_id,
                "session_skill_id": python_id,
                "teacher_id": rakesh["user_id"],
                "learner_id": l1["user_id"],
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        ).json()
        self.client.patch(f"/api/v1/sessions/{s1['session_id']}/confirm", headers=self.auth_header(rakesh_token))
        # Learner cannot mark teacher's session as completed
        wrong_complete = self.client.patch(f"/api/v1/sessions/{s1['session_id']}/complete", headers=self.auth_header(l1_token))
        self.assertEqual(wrong_complete.status_code, 403)
        ok_complete = self.client.patch(f"/api/v1/sessions/{s1['session_id']}/complete", headers=self.auth_header(rakesh_token))
        self.assertEqual(ok_complete.status_code, 200)

        # Direction 2: Learner1 teaches Graphic Designing to Rakesh (Sat 10:00)
        s2 = self.client.post(
            f"/api/v1/requests/{req_id}/sessions",
            headers=self.auth_header(rakesh_token),
            json={
                "request_id": req_id,
                "session_skill_id": design_id,
                "teacher_id": l1["user_id"],
                "learner_id": rakesh["user_id"],
                "session_date": "2026-12-26",
                "start_time": "10:00:00",
                "duration_minutes": 60,
            },
        ).json()
        self.client.patch(f"/api/v1/sessions/{s2['session_id']}/confirm", headers=self.auth_header(l1_token))
        # Rakesh (learner in direction 2) cannot mark Learner1's session as completed
        wrong_complete_2 = self.client.patch(f"/api/v1/sessions/{s2['session_id']}/complete", headers=self.auth_header(rakesh_token))
        self.assertEqual(wrong_complete_2.status_code, 403)
        ok_complete_2 = self.client.patch(f"/api/v1/sessions/{s2['session_id']}/complete", headers=self.auth_header(l1_token))
        self.assertEqual(ok_complete_2.status_code, 200)

        progress = self.client.get(
            f"/api/v1/requests/{req_id}/progress",
            headers=self.auth_header(l1_token),
        ).json()
        self.assertEqual(progress["total_planned_sessions"], 8)
        self.assertEqual(progress["completed_sessions"], 2)
        self.assertEqual(progress["progress_percentage"], 25.0)
        self.assertEqual(progress["main_direction"]["completed_sessions"], 1)
        self.assertEqual(progress["exchange_direction"]["completed_sessions"], 1)

    def test_scenario_c_double_booking_and_scenario_d_reschedule_and_e_expiration(self) -> None:
        (rakesh, rakesh_token), (_, l1_token), (_, l2_token), python_id, _ = self._setup_skills_and_users()

        # Scenario C: Learner1 holds Wed 17:00-18:00
        req1 = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l1_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        )
        self.assertEqual(req1.status_code, 201)

        # Learner2 tries same slot -> 409 conflict & slot missing from /slots
        slots_after = self.client.get(
            f"/api/v1/availability/{rakesh['user_id']}/slots?target_date=2026-12-23&duration_minutes=60",
            headers=self.auth_header(l2_token),
        ).json()
        self.assertFalse(any(s["start_time"] == "17:00:00" for s in slots_after))

        dup = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l2_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        )
        self.assertEqual(dup.status_code, 409)

        # Scenario E: Simulate 24h expiration on req1's pending session -> releases slot!
        with self.TestingSessionLocal() as db:
            ses = db.query(LearningSession).filter(LearningSession.request_id == req1.json()["request_id"]).first()
            ses.confirmation_expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
            db.add(ses)
            db.commit()

        # Accepting expired request fails 409 and slot is free again
        accept_exp = self.client.patch(
            f"/api/v1/requests/{req1.json()['request_id']}/accept",
            headers=self.auth_header(rakesh_token),
        )
        self.assertEqual(accept_exp.status_code, 409)

        slots_released = self.client.get(
            f"/api/v1/availability/{rakesh['user_id']}/slots?target_date=2026-12-23&duration_minutes=60",
            headers=self.auth_header(l2_token),
        ).json()
        self.assertTrue(any(s["start_time"] == "17:00:00" for s in slots_released))

        # Scenario D: Learner2 books 17:00, Rakesh accepts & pays -> reschedules to 18:00
        req2 = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l2_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        ).json()
        self.client.patch(f"/api/v1/requests/{req2['request_id']}/accept", headers=self.auth_header(rakesh_token))
        pay2 = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(l2_token),
            json={"request_id": req2["request_id"], "amount": "900.00", "currency": "INR"},
        ).json()
        self.client.post(
            f"/api/v1/payments/{pay2['payment_id']}/verify",
            headers=self.auth_header(l2_token),
            json={"payment_status": "SUCCESS"},
        )
        orig_ses = self.client.get("/api/v1/sessions/upcoming", headers=self.auth_header(l2_token)).json()[0]

        resched = self.client.post(
            f"/api/v1/sessions/{orig_ses['session_id']}/reschedule",
            headers=self.auth_header(l2_token),
            json={"session_date": "2026-12-23", "start_time": "18:00:00", "duration_minutes": 60},
        )
        self.assertEqual(resched.status_code, 200, resched.text)
        new_ses_id = resched.json()["session_id"]

        # Confirm rescheduled session -> old is CANCELLED, new is SCHEDULED
        self.client.patch(f"/api/v1/sessions/{new_ses_id}/confirm", headers=self.auth_header(rakesh_token))
        cancelled = self.client.get("/api/v1/sessions/cancelled", headers=self.auth_header(l2_token)).json()
        upcoming = self.client.get("/api/v1/sessions/upcoming", headers=self.auth_header(l2_token)).json()
        self.assertEqual(len(cancelled), 1)
        self.assertEqual(cancelled[0]["session_id"], orig_ses["session_id"])
        self.assertEqual(len(upcoming), 1)
        self.assertEqual(upcoming[0]["session_id"], new_ses_id)

    def test_full_journey_accept_as_swap_batch_schedule_today_and_badge_upgrade(self) -> None:
        (rakesh, rakesh_token), (l1, l1_token), _, python_id, design_id = self._setup_skills_and_users()

        # Learner1 sends request with 3 planned sessions (default recommendation)
        req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(l1_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "planned_sessions_count": 3,
                "request_message": "Would like to learn Python in 3 sessions!",
            },
        )
        self.assertEqual(req.status_code, 201, req.text)
        req_id = req.json()["request_id"]
        self.assertEqual(req.json()["planned_sessions_count"], 3)

        # Rakesh chooses to accept it as SWAP and selects Graphic Designing as offered skill
        acc = self.client.patch(
            f"/api/v1/requests/{req_id}/accept",
            headers=self.auth_header(rakesh_token),
            json={"request_type": "SWAP", "offered_skill_id": design_id},
        )
        self.assertEqual(acc.status_code, 200, acc.text)
        self.assertEqual(acc.json()["request_type"], "SWAP")
        self.assertEqual(acc.json()["offered_skill_id"], design_id)

        # Learner1 books 3 Python sessions across multiple Wednesdays in one batch
        batch = self.client.post(
            f"/api/v1/requests/{req_id}/sessions/batch",
            headers=self.auth_header(l1_token),
            json={
                "sessions": [
                    {
                        "session_skill_id": python_id,
                        "teacher_id": rakesh["user_id"],
                        "learner_id": l1["user_id"],
                        "session_date": "2026-12-23",
                        "start_time": "17:00:00",
                        "duration_minutes": 60,
                    },
                    {
                        "session_skill_id": python_id,
                        "teacher_id": rakesh["user_id"],
                        "learner_id": l1["user_id"],
                        "session_date": "2026-12-30",
                        "start_time": "17:00:00",
                        "duration_minutes": 60,
                    },
                    {
                        "session_skill_id": python_id,
                        "teacher_id": rakesh["user_id"],
                        "learner_id": l1["user_id"],
                        "session_date": "2027-01-06",
                        "start_time": "17:00:00",
                        "duration_minutes": 60,
                    },
                ]
            },
        )
        self.assertEqual(batch.status_code, 201, batch.text)
        sessions = batch.json()
        self.assertEqual(len(sessions), 3)

        # Verify today vs upcoming separation
        today_list = self.client.get(
            "/api/v1/sessions/today?timezone=UTC",
            headers=self.auth_header(l1_token),
        ).json()
        future_list = self.client.get(
            "/api/v1/sessions/upcoming?timezone=UTC",
            headers=self.auth_header(l1_token),
        ).json()
        self.assertEqual(len(today_list), 0)
        self.assertEqual(len(future_list), 3)

        # Cannot award badge before all 3 sessions are completed
        early_badge = self.client.post(
            f"/api/v1/requests/{req_id}/complete-skill",
            headers=self.auth_header(rakesh_token),
            json={
                "skill_id": python_id,
                "learner_id": l1["user_id"],
                "achieved_proficiency": "INTERMEDIATE",
            },
        )
        self.assertEqual(early_badge.status_code, 400)

        # Rakesh marks all 3 sessions completed
        for ses in sessions:
            comp = self.client.patch(
                f"/api/v1/sessions/{ses['session_id']}/complete",
                headers=self.auth_header(rakesh_token),
            )
            self.assertEqual(comp.status_code, 200)

        # Learner1 rates Rakesh
        rev = self.client.post(
            "/api/v1/reviews",
            headers=self.auth_header(l1_token),
            json={"session_id": sessions[-1]["session_id"], "rating": 5, "comment": "Great course!"},
        )
        self.assertEqual(rev.status_code, 201)

        # Learner cannot award themselves a badge
        wrong_badge = self.client.post(
            f"/api/v1/requests/{req_id}/complete-skill",
            headers=self.auth_header(l1_token),
            json={
                "skill_id": python_id,
                "learner_id": l1["user_id"],
                "achieved_proficiency": "INTERMEDIATE",
            },
        )
        self.assertEqual(wrong_badge.status_code, 403)

        # Rakesh confirms INTERMEDIATE proficiency -> Silver badge awarded
        silver = self.client.post(
            f"/api/v1/requests/{req_id}/complete-skill",
            headers=self.auth_header(rakesh_token),
            json={
                "skill_id": python_id,
                "learner_id": l1["user_id"],
                "achieved_proficiency": "INTERMEDIATE",
            },
        )
        self.assertEqual(silver.status_code, 201, silver.text)
        self.assertEqual(silver.json()["badge"]["badge_level"], "SILVER")
        self.assertEqual(silver.json()["achieved_proficiency"], "INTERMEDIATE")

        # Upgrade to ADVANCED -> Gold badge replaces Silver
        gold = self.client.post(
            f"/api/v1/requests/{req_id}/complete-skill",
            headers=self.auth_header(rakesh_token),
            json={
                "skill_id": python_id,
                "learner_id": l1["user_id"],
                "achieved_proficiency": "ADVANCED",
            },
        )
        self.assertEqual(gold.status_code, 201, gold.text)
        self.assertEqual(gold.json()["badge"]["badge_level"], "GOLD")

        # Progress overview reflects completed Python skill + Gold badge + review
        overview = self.client.get(
            "/api/v1/progress/overview",
            headers=self.auth_header(l1_token),
        ).json()
        self.assertEqual(overview["overall"]["completed_skills_count"], 1)
        self.assertEqual(len(overview["completed_learning"]), 1)
        self.assertEqual(overview["completed_learning"][0]["badge_level"], "GOLD")
        self.assertEqual(overview["completed_learning"][0]["rating"], 5)
        self.assertEqual(len(overview["earned_badges"]), 1)

        # Teacher's progress overview shows Python under active_teaching with awarded GOLD badge
        teacher_overview = self.client.get(
            "/api/v1/progress/overview",
            headers=self.auth_header(rakesh_token),
        ).json()
        self.assertEqual(len(teacher_overview["active_teaching"]), 1)
        self.assertEqual(teacher_overview["active_teaching"][0]["skill_name"], "Python")
        self.assertTrue(teacher_overview["active_teaching"][0]["all_completed"])
        self.assertEqual(teacher_overview["active_teaching"][0]["awarded_badge_level"], "GOLD")
