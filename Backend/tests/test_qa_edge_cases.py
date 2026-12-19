from tests.test_helpers import BaseAPITestCase


class TestQAEdgeCasesAndRegression(BaseAPITestCase):
    """Comprehensive negative, security, authorization, and edge-case QA tests."""

    def _bootstrap(self):
        admin, admin_token = self.create_admin_and_token()
        alice, alice_token = self.register_user("Alice", "alice.qa@example.com")
        bob, bob_token = self.register_user("Bob", "bob.qa@example.com")
        charlie, charlie_token = self.register_user("Charlie", "charlie.qa@example.com")

        py = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Python", "category": "Software Engineering"},
        ).json()["skill_id"]
        design = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Graphic Designing", "category": "Design & UI/UX"},
        ).json()["skill_id"]
        java = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Java", "category": "Software Engineering"},
        ).json()["skill_id"]

        return (
            (admin, admin_token),
            (alice, alice_token),
            (bob, bob_token),
            (charlie, charlie_token),
            py,
            design,
            java,
        )

    def test_skill_constraints_admin_exclusion_and_category_update_validation(self) -> None:
        (admin, admin_token), (alice, alice_token), (bob, bob_token), _, py, _, java = self._bootstrap()

        # Admin adds Python TEACHING — must NOT appear in discovery/tutors
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(admin_token),
            json={"skill_id": py, "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        tutors = self.client.get("/api/v1/discovery/tutors", headers=self.auth_header(alice_token)).json()
        self.assertFalse(any(t["user_id"] == admin["user_id"] for t in tutors))

        # Admin cannot update Java category to Photography & Video
        bad_upd = self.client.put(
            f"/api/v1/skills/{java}",
            headers=self.auth_header(admin_token),
            json={"category": "Photography & Video"},
        )
        self.assertEqual(bad_upd.status_code, 400)

        # Same user can hold same skill under BOTH TEACHING and LEARNING, but no duplicate of same type
        t_add = self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(bob_token),
            json={"skill_id": py, "skill_type": "TEACHING", "proficiency_level": "ADVANCED"},
        )
        l_add = self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(bob_token),
            json={"skill_id": py, "skill_type": "LEARNING", "proficiency_level": "BEGINNER"},
        )
        dup_add = self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(bob_token),
            json={"skill_id": py, "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        self.assertEqual(t_add.status_code, 201)
        self.assertEqual(l_add.status_code, 201)
        self.assertEqual(dup_add.status_code, 409)

    def test_invalid_requests_duplicate_requests_and_authorization_guards(self) -> None:
        _, (alice, alice_token), (bob, bob_token), (charlie, charlie_token), py, design, _ = self._bootstrap()

        # Request to self rejected
        self_req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": alice["user_id"], "skill_id": py, "request_type": "PAID"},
        )
        self.assertEqual(self_req.status_code, 400)

        # Invalid skill ID rejected (404)
        bad_skill = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": bob["user_id"], "skill_id": 999999, "request_type": "PAID"},
        )
        self.assertEqual(bad_skill.status_code, 404)

        # Teacher does NOT teach Python -> 400 TEACHER_SKILL_MISMATCH
        no_teach = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": bob["user_id"], "skill_id": py, "request_type": "PAID"},
        )
        self.assertEqual(no_teach.status_code, 400)

        # Bob adds Python TEACHING + Wednesday 17-20 availability
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(bob_token),
            json={"skill_id": py, "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(bob_token),
            json={"day_of_week": "WEDNESDAY", "start_time": "17:00:00", "end_time": "20:00:00", "timezone": "UTC"},
        )

        # First pending request succeeds; duplicate pending request rejected (409)
        req1 = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": bob["user_id"], "skill_id": py, "request_type": "PAID", "planned_sessions_count": 1},
        )
        self.assertEqual(req1.status_code, 201)
        req1_id = req1.json()["request_id"]

        dup_req = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": bob["user_id"], "skill_id": py, "request_type": "PAID"},
        )
        self.assertEqual(dup_req.status_code, 409)

        # Reject request -> cannot schedule session for rejected request
        self.client.patch(f"/api/v1/requests/{req1_id}/reject", headers=self.auth_header(bob_token))
        rej_ses = self.client.post(
            "/api/v1/sessions",
            headers=self.auth_header(alice_token),
            json={
                "request_id": req1_id,
                "session_skill_id": py,
                "teacher_id": bob["user_id"],
                "learner_id": alice["user_id"],
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        )
        self.assertEqual(rej_ses.status_code, 400)

        # New request -> booking outside availability rejected
        outside = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={
                "teacher_id": bob["user_id"],
                "skill_id": py,
                "request_type": "PAID",
                "session_date": "2026-12-23",
                "start_time": "10:00:00",
                "duration_minutes": 60,
            },
        )
        self.assertEqual(outside.status_code, 400)

        # Accept valid request, schedule, confirm, complete -> test authorization & terminal state guards
        req2 = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={
                "teacher_id": bob["user_id"],
                "skill_id": py,
                "request_type": "PAID",
                "planned_sessions_count": 1,
                "session_date": "2026-12-23",
                "start_time": "17:00:00",
                "duration_minutes": 60,
            },
        ).json()
        req2_id = req2["request_id"]
        self.client.patch(f"/api/v1/requests/{req2_id}/accept", headers=self.auth_header(bob_token))
        pay = self.client.post(
            "/api/v1/payments/initiate",
            headers=self.auth_header(alice_token),
            json={"request_id": req2_id, "amount": "500.00", "currency": "INR"},
        ).json()
        self.client.post(
            f"/api/v1/payments/{pay['payment_id']}/verify",
            headers=self.auth_header(alice_token),
            json={"payment_status": "SUCCESS"},
        )
        ses = self.client.get("/api/v1/sessions/upcoming", headers=self.auth_header(alice_token)).json()[0]
        ses_id = ses["session_id"]

        # Unrelated user Charlie cannot view or complete Alice/Bob's session
        self.assertEqual(
            self.client.get(f"/api/v1/sessions/{ses_id}", headers=self.auth_header(charlie_token)).status_code,
            403,
        )
        self.assertEqual(
            self.client.patch(f"/api/v1/sessions/{ses_id}/complete", headers=self.auth_header(charlie_token)).status_code,
            403,
        )

        # Complete session -> cannot cancel a completed session
        self.client.patch(f"/api/v1/sessions/{ses_id}/complete", headers=self.auth_header(bob_token))
        self.assertEqual(
            self.client.patch(f"/api/v1/sessions/{ses_id}/cancel", headers=self.auth_header(bob_token)).status_code,
            400,
        )

        # Learner cannot self-award badge (only teacher can confirm proficiency)
        self.assertEqual(
            self.client.post(
                f"/api/v1/requests/{req2_id}/complete-skill",
                headers=self.auth_header(alice_token),
                json={"skill_id": py, "learner_id": alice["user_id"], "achieved_proficiency": "EXPERT"},
            ).status_code,
            403,
        )

        # Teacher awards Bronze badge for BEGINNER
        badge = self.client.post(
            f"/api/v1/requests/{req2_id}/complete-skill",
            headers=self.auth_header(bob_token),
            json={"skill_id": py, "learner_id": alice["user_id"], "achieved_proficiency": "BEGINNER"},
        )
        self.assertEqual(badge.status_code, 201)
        self.assertEqual(badge.json()["badge"]["badge_level"], "BRONZE")

        # Duplicate review rejected
        self.assertEqual(
            self.client.post(
                "/api/v1/reviews",
                headers=self.auth_header(alice_token),
                json={"session_id": ses_id, "rating": 5, "comment": "First review"},
            ).status_code,
            201,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/reviews",
                headers=self.auth_header(alice_token),
                json={"session_id": ses_id, "rating": 4, "comment": "Duplicate"},
            ).status_code,
            409,
        )

        # Teacher cannot accept as SWAP with missing skill or non-existent offered_skill_id
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(bob_token),
            json={"skill_id": design, "skill_type": "TEACHING", "proficiency_level": "ADVANCED"},
        )
        req3 = self.client.post(
            "/api/v1/requests",
            headers=self.auth_header(alice_token),
            json={"teacher_id": bob["user_id"], "skill_id": design, "request_type": "PAID"},
        ).json()
        bad_swap_acc = self.client.patch(
            f"/api/v1/requests/{req3['request_id']}/accept",
            headers=self.auth_header(bob_token),
            json={"request_type": "SWAP", "offered_skill_id": 999999},
        )
        self.assertEqual(bad_swap_acc.status_code, 404)
