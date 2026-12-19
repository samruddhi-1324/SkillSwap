from unittest.mock import MagicMock, patch
from tests.test_helpers import BaseAPITestCase


class TestAuthAndUsers(BaseAPITestCase):
    def test_register_login_logout_and_profile_update(self) -> None:
        user, token = self.register_user("Maya Chen", "maya@example.com")
        self.assertNotIn("password_hash", user)
        self.assertEqual(user["role"], "USER")

        # Duplicate email rejected
        dup = self.client.post(
            "/api/v1/auth/register",
            json={"name": "Maya 2", "email": "maya@example.com", "password": "Password123!"},
        )
        self.assertEqual(dup.status_code, 409)

        # Invalid login rejected
        bad_login = self.client.post(
            "/api/v1/auth/login",
            json={"email": "maya@example.com", "password": "WrongPassword"},
        )
        self.assertEqual(bad_login.status_code, 401)

        # Update own profile
        upd = self.client.put(
            "/api/v1/users/me",
            headers=self.auth_header(token),
            json={"bio": "Product designer", "phone": "+91-9876543210"},
        )
        self.assertEqual(upd.status_code, 200)
        self.assertEqual(upd.json()["bio"], "Product designer")
        self.assertNotIn("password_hash", upd.json())

        # Non-admin cannot access admin endpoints
        admin_resp = self.client.get("/api/v1/admin/stats", headers=self.auth_header(token))
        self.assertEqual(admin_resp.status_code, 403)

        # Logout revokes token
        logout = self.client.post("/api/v1/auth/logout", headers=self.auth_header(token))
        self.assertEqual(logout.status_code, 200)
        me_after = self.client.get("/api/v1/auth/me", headers=self.auth_header(token))
        self.assertEqual(me_after.status_code, 401)

    def test_delete_profile_requires_correct_password(self) -> None:
        _, token = self.register_user("Delete Me", "deleteme@example.com", password="Password123!")

        bad_del = self.client.request(
            "DELETE",
            "/api/v1/users/me",
            headers=self.auth_header(token),
            json={"password": "WrongPassword"},
        )
        self.assertEqual(bad_del.status_code, 401)

        ok_del = self.client.request(
            "DELETE",
            "/api/v1/users/me",
            headers=self.auth_header(token),
            json={"password": "Password123!"},
        )
        self.assertEqual(ok_del.status_code, 200)

        me_after = self.client.get("/api/v1/auth/me", headers=self.auth_header(token))
        self.assertEqual(me_after.status_code, 401)

    def test_two_factor_auth_email_and_sms(self) -> None:
        self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "Maya Chen",
                "email": "maya2fa@example.com",
                "password": "Password123!",
                "phone": "+919876543210",
            },
        )

        # Email 2FA
        send_email = self.client.post(
            "/api/v1/auth/2fa/send",
            json={"email": "maya2fa@example.com", "password": "Password123!", "channel": "EMAIL"},
        )
        self.assertEqual(send_email.status_code, 200)
        otp = send_email.json()["dev_otp"]
        self.assertEqual(len(otp), 6)

        bad_verify = self.client.post(
            "/api/v1/auth/2fa/verify",
            json={"email": "maya2fa@example.com", "otp": "000000"},
        )
        self.assertEqual(bad_verify.status_code, 401)

        ok_verify = self.client.post(
            "/api/v1/auth/2fa/verify",
            json={"email": "maya2fa@example.com", "otp": otp},
        )
        self.assertEqual(ok_verify.status_code, 200)
        self.assertIn("access_token", ok_verify.json())

        # SMS 2FA
        send_sms = self.client.post(
            "/api/v1/auth/2fa/send",
            json={"email": "maya2fa@example.com", "password": "Password123!", "channel": "SMS"},
        )
        self.assertEqual(send_sms.status_code, 200)
        self.assertEqual(send_sms.json()["channel"], "SMS")
        sms_otp = send_sms.json()["dev_otp"]
        ok_sms = self.client.post(
            "/api/v1/auth/2fa/verify",
            json={"email": "maya2fa@example.com", "otp": sms_otp},
        )
        self.assertEqual(ok_sms.status_code, 200)

    def test_two_factor_real_smtp_delivery_when_configured(self) -> None:
        self.client.post(
            "/api/v1/auth/register",
            json={
                "name": "SMTP User",
                "email": "smtpuser@example.com",
                "password": "Password123!",
            },
        )

        mock_smtp_instance = MagicMock()
        mock_smtp_cls = MagicMock()
        mock_smtp_cls.return_value.__enter__.return_value = mock_smtp_instance

        with (
            patch("app.core.email.get_settings") as mock_settings,
            patch("app.core.email.smtplib.SMTP", mock_smtp_cls),
        ):
            cfg = MagicMock()
            cfg.smtp_host = "smtp.gmail.com"
            cfg.smtp_port = 587
            cfg.smtp_user = "sender@gmail.com"
            cfg.smtp_password = "app-password"
            cfg.smtp_from = "sender@gmail.com"
            cfg.smtp_use_tls = True
            mock_settings.return_value = cfg

            resp = self.client.post(
                "/api/v1/auth/2fa/send",
                json={"email": "smtpuser@example.com", "password": "Password123!", "channel": "EMAIL"},
            )
            self.assertEqual(resp.status_code, 200, resp.text)
            self.assertEqual(resp.json()["delivery_mode"], "smtp")
            self.assertIsNone(resp.json()["dev_otp"])
            mock_smtp_instance.starttls.assert_called_once()
            mock_smtp_instance.login.assert_called_once_with("sender@gmail.com", "app-password")
            mock_smtp_instance.send_message.assert_called_once()
