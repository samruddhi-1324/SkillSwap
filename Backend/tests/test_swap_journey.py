from tests.test_helpers import BaseAPITestCase


class TestSkillSwapJourney(BaseAPITestCase):
    """End-to-end test for Example 1: Skill Swap with two directional sessions."""

    def test_complete_swap_journey(self) -> None:
        _, admin_token = self.create_admin_and_token()
        rakesh, rakesh_token = self.register_user("Rakesh", "rakesh@example.com")
        maya, maya_token = self.register_user("Maya", "maya@example.com")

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

        # Rakesh: Python TEACHING, Graphic Designing LEARNING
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

        # Maya: Graphic Designing TEACHING, Python LEARNING
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(maya_token),
            json={"skill_id": design_id, "skill_type": "TEACHING", "proficiency_level": "ADVANCED"},
        )
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(maya_token),
            json={"skill_id": python_id, "skill_type": "LEARNING", "proficiency_level": "BEGINNER"},
        )

        # Add Saturday availability for both Rakesh and Maya (2026-12-26 is Saturday)
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "SATURDAY", "start_time": "09:00:00", "end_time": "14:00:00", "timezone": "UTC"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(maya_token),
            json={"day_of_week": "SATURDAY", "start_time": "09:00:00", "end_time": "14:00:00", "timezone": "UTC"},
        )

        # Maya creates SWAP request: learn Python from Rakesh, offer Graphic Designing
        req_resp = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(maya_token),
            json={
                "teacher_id": rakesh["user_id"],
                "skill_id": python_id,
                "request_type": "SWAP",
                "offered_skill_id": design_id,
                "request_message": "Let's swap Python for Graphic Designing!",
            },
        )
        self.assertEqual(req_resp.status_code, 201, req_resp.text)
        request_id = req_resp.json()["request_id"]

        # Cannot schedule before request is ACCEPTED
        pre_accept_session = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(rakesh_token),
            json={
                "request_id": request_id,
                "session_skill_id": python_id,
                "teacher_id": rakesh["user_id"],
                "learner_id": maya["user_id"],
                "session_date": "2026-12-26",
                "start_time": "10:00:00",
                "end_time": "11:00:00",
            },
        )
        self.assertEqual(pre_accept_session.status_code, 400)

        # Rakesh accepts the SWAP request
        accept_resp = self.client.patch(
            f"/api/v1/requests/{request_id}/status",
            headers=self.auth_header(rakesh_token),
            json={"request_status": "ACCEPTED"},
        )
        self.assertEqual(accept_resp.status_code, 200)
        self.assertEqual(accept_resp.json()["request_status"], "ACCEPTED")

        # Payments must NEVER be created for SWAP requests
        swap_pay = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(maya_token),
            json={"request_id": request_id, "amount": "500.00", "currency": "INR"},
        )
        self.assertEqual(swap_pay.status_code, 400)

        # Session 1 (Main direction): Rakesh teaches Python to Maya
        s1 = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(rakesh_token),
            json={
                "request_id": request_id,
                "session_skill_id": python_id,
                "teacher_id": rakesh["user_id"],
                "learner_id": maya["user_id"],
                "session_date": "2026-12-26",
                "start_time": "10:00:00",
                "end_time": "11:00:00",
            },
        )
        self.assertEqual(s1.status_code, 201, s1.text)
        s1_id = s1.json()["session_id"]

        # Overlapping session time should be rejected (conflict check)
        conflict = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(maya_token),
            json={
                "request_id": request_id,
                "session_skill_id": design_id,
                "teacher_id": maya["user_id"],
                "learner_id": rakesh["user_id"],
                "session_date": "2026-12-26",
                "start_time": "10:30:00",
                "end_time": "11:30:00",
            },
        )
        self.assertEqual(conflict.status_code, 409)

        # Session 2 (Exchange direction): Maya teaches Graphic Designing to Rakesh
        s2 = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(maya_token),
            json={
                "request_id": request_id,
                "session_skill_id": design_id,
                "teacher_id": maya["user_id"],
                "learner_id": rakesh["user_id"],
                "session_date": "2026-12-26",
                "start_time": "11:30:00",
                "end_time": "12:30:00",
            },
        )
        self.assertEqual(s2.status_code, 201, s2.text)

        # Messaging between participants
        msg = self.client.post(
            "/api/v1/messages",
            headers=self.auth_header(maya_token),
            json={
                "receiver_id": rakesh["user_id"],
                "request_id": request_id,
                "message_content": "See you at 10 AM!",
            },
        )
        self.assertEqual(msg.status_code, 201)
        msg_id = msg.json()["message_id"]
        read_resp = self.client.patch(
            f"/api/v1/messages/{msg_id}/read",
            headers=self.auth_header(rakesh_token),
        )
        self.assertEqual(read_resp.status_code, 200)
        self.assertTrue(read_resp.json()["is_read"])

        # Confirm Session 1, then Complete Session 1 and review
        self.client.patch(
            f"/api/v1/sessions/{s1_id}/confirm",
            headers=self.auth_header(maya_token),
        )
        self.client.patch(
            f"/api/v1/sessions/{s1_id}/status",
            headers=self.auth_header(rakesh_token),
            json={"session_status": "COMPLETED"},
        )
        rev = self.client.post(
            "/api/v1/reviews",
            headers=self.auth_header(maya_token),
            json={"session_id": s1_id, "rating": 5, "comment": "Great Python session!"},
        )
        self.assertEqual(rev.status_code, 201)

        # Duplicate review rejected
        dup_rev = self.client.post(
            "/api/v1/reviews",
            headers=self.auth_header(maya_token),
            json={"session_id": s1_id, "rating": 4, "comment": "Again"},
        )
        self.assertEqual(dup_rev.status_code, 409)

        rating_summary = self.client.get(
            f"/api/v1/reviews/users/{rakesh['user_id']}",
            headers=self.auth_header(maya_token),
        ).json()
        self.assertEqual(rating_summary["average_rating"], 5.0)
        self.assertEqual(rating_summary["review_count"], 1)
