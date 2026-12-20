from tests.test_helpers import BaseAPITestCase


class TestPaidTutoringJourney(BaseAPITestCase):
    """End-to-end test for Example 2: Paid Tutoring with payment retry, session, and admin stats."""

    def test_complete_paid_journey(self) -> None:
        _, admin_token = self.create_admin_and_token()
        rakesh, rakesh_token = self.register_user("Rakesh", "rakesh@example.com")
        student, student_token = self.register_user("Aarav", "aarav@example.com")

        python_id = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Python", "category": "Programming"},
        ).json()["skill_id"]
        design_id = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Graphic Designing", "category": "Design"},
        ).json()["skill_id"]

        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(rakesh_token),
            json={"skill_id": python_id, "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        # 2026-12-27 is Sunday
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "SUNDAY", "start_time": "15:00:00", "end_time": "18:00:00", "timezone": "UTC"},
        )

        # PAID request must NOT include offered_skill_id
        bad_paid = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(student_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "offered_skill_id": design_id,
            },
        )
        self.assertEqual(bad_paid.status_code, 422)

        # Valid PAID request without offered_skill_id
        paid_req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(student_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "PAID",
                "request_message": "Would like paid Python tutoring.",
            },
        )
        self.assertEqual(paid_req.status_code, 201, paid_req.text)
        request_id = paid_req.json()["request_id"]

        # Rakesh accepts
        self.client.patch(
            f"/api/v1/requests/{request_id}/status",
            headers=self.auth_header(rakesh_token),
            json={"request_status": "ACCEPTED"},
        )

        # Attempt 1: Initiate payment and mark FAILED
        p1 = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(student_token),
            json={"request_id": request_id, "amount": "1500.00", "currency": "INR"},
        ).json()
        self.assertEqual(p1["payment_status"], "PENDING")

        p1_failed = self.client.post(
            f"/api/v1/payments/{p1['payment_id']}/verify",
            headers=self.auth_header(student_token),
            json={"payment_status": "FAILED"},
        )
        self.assertEqual(p1_failed.status_code, 200)
        self.assertEqual(p1_failed.json()["payment_status"], "FAILED")

        # Attempt 2: Retry payment and verify SUCCESS
        p2 = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(student_token),
            json={"request_id": request_id, "amount": "1500.00", "currency": "INR"},
        ).json()
        p2_ok = self.client.post(
            f"/api/v1/payments/{p2['payment_id']}/verify",
            headers=self.auth_header(student_token),
            json={"payment_status": "SUCCESS"},
        )
        self.assertEqual(p2_ok.status_code, 200)
        self.assertEqual(p2_ok.json()["payment_status"], "SUCCESS")
        self.assertIsNotNone(p2_ok.json()["paid_at"])

        # Duplicate payment after SUCCESS blocked
        p3 = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(student_token),
            json={"request_id": request_id, "amount": "1500.00", "currency": "INR"},
        )
        self.assertEqual(p3.status_code, 409)

        # Schedule Python session (main direction)
        session = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(rakesh_token),
            json={
                "request_id": request_id,
                "session_skill_id": python_id,
                "teacher_id": rakesh["user_id"],
                "learner_id": student["user_id"],
                "session_date": "2026-12-27",
                "start_time": "16:00:00",
                "end_time": "17:00:00",
            },
        )
        self.assertEqual(session.status_code, 201, session.text)

        # Admin creates & awards badge and checks dashboard stats
        badge = self.client.post(
            "/api/v1/badges",
            headers=self.auth_header(admin_token),
            json={"badge_name": "First Session", "description": "Completed first session", "points": 50},
        ).json()
        award = self.client.post(
            "/api/v1/badges/award",
            headers=self.auth_header(admin_token),
            json={"user_id": student["user_id"], "badge_id": badge["badge_id"]},
        )
        self.assertEqual(award.status_code, 201)

        stats = self.client.get("/api/v1/admin/stats", headers=self.auth_header(admin_token)).json()
        self.assertEqual(stats["paid_requests"], 1)
        self.assertEqual(stats["successful_payments"], 1)
        self.assertEqual(float(stats["total_revenue"]), 1500.0)
