from tests.test_helpers import BaseAPITestCase


class TestDiscoveryAndAvailability(BaseAPITestCase):
    def test_discovery_swap_compatibility_and_overlapping_availability(self) -> None:
        _, admin_token = self.create_admin_and_token()
        rakesh, rakesh_token = self.register_user("Rakesh", "rakesh@example.com")
        maya, maya_token = self.register_user("Maya", "maya@example.com")

        python_skill = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Python", "category": "Programming"},
        ).json()

        # Mismatched category-subcategory rejected (Java under Photography & Video)
        bad_skill = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Java", "category": "Photography & Video"},
        )
        self.assertEqual(bad_skill.status_code, 400)

        # Admin can configure reward points for a course/skill
        reward_upd = self.client.put(
            f"/api/v1/admin/course-rewards/{python_skill['skill_id']}",
            headers=self.auth_header(admin_token),
            json={"reward_points": 120, "active": True},
        )
        self.assertEqual(reward_upd.status_code, 200)
        self.assertEqual(reward_upd.json()["reward_points"], 120)
        design_skill = self.client.post(
            "/api/v1/skills",
            headers=self.auth_header(admin_token),
            json={"skill_name": "Graphic Designing", "category": "Design"},
        ).json()

        # Rakesh teaches Python, wants to learn Graphic Designing
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(rakesh_token),
            json={"skill_id": python_skill["skill_id"], "skill_type": "TEACHING", "proficiency_level": "EXPERT"},
        )
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(rakesh_token),
            json={"skill_id": design_skill["skill_id"], "skill_type": "LEARNING", "proficiency_level": "BEGINNER"},
        )

        # Maya teaches Graphic Designing
        self.client.post(
            "/api/v1/user-skills",
            headers=self.auth_header(maya_token),
            json={"skill_id": design_skill["skill_id"], "skill_type": "TEACHING", "proficiency_level": "ADVANCED"},
        )

        # Discovery for Python tutors from Maya's perspective should show Rakesh as SWAP compatible
        tutors = self.client.get(
            f"/api/v1/discovery/tutors?skill_id={python_skill['skill_id']}&offered_skill_id={design_skill['skill_id']}&compatible_swap_only=true",
            headers=self.auth_header(maya_token),
        )
        self.assertEqual(tutors.status_code, 200)
        data = tutors.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["user_id"], rakesh["user_id"])
        self.assertTrue(data[0]["is_swap_compatible"])

        # Invalid availability (end_time <= start_time) rejected
        bad_avail = self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "SATURDAY", "start_time": "14:00:00", "end_time": "12:00:00", "timezone": "Asia/Kolkata"},
        )
        self.assertEqual(bad_avail.status_code, 422)

        # Overlapping availability: Rakesh 10-13, Maya 11-14 => overlap 11-13
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(rakesh_token),
            json={"day_of_week": "SATURDAY", "start_time": "10:00:00", "end_time": "13:00:00", "timezone": "Asia/Kolkata"},
        )
        self.client.post(
            "/api/v1/availability",
            headers=self.auth_header(maya_token),
            json={"day_of_week": "SATURDAY", "start_time": "11:00:00", "end_time": "14:00:00", "timezone": "Asia/Kolkata"},
        )
        overlap = self.client.get(
            f"/api/v1/availability/overlap/{rakesh['user_id']}",
            headers=self.auth_header(maya_token),
        )
        self.assertEqual(overlap.status_code, 200)
        slots = overlap.json()
        self.assertEqual(len(slots), 1)
        self.assertEqual(slots[0]["start_time"], "11:00:00")
        self.assertEqual(slots[0]["end_time"], "13:00:00")
