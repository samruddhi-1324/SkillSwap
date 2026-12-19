from email.message import EmailMessage
import smtplib

from app.core.config import get_settings
from app.core.exceptions import AppException


def is_smtp_configured() -> bool:
    settings = get_settings()
    return bool(settings.smtp_host.strip() and settings.smtp_user.strip() and settings.smtp_password.strip())


def send_otp_email(to_email: str, otp: str) -> bool:
    """Send a 6-digit 2FA OTP email via SMTP. Returns False if SMTP is not configured."""
    if not is_smtp_configured():
        return False

    settings = get_settings()
    sender = settings.smtp_from.strip() or settings.smtp_user.strip()

    msg = EmailMessage()
    msg["Subject"] = "SkillSwap Verification Code (2FA)"
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(
        f"Your SkillSwap two-factor authentication code is: {otp}\n\n"
        "This code expires in 5 minutes. If you did not request this, please ignore this email."
    )

    try:
        with smtplib.SMTP(settings.smtp_host.strip(), settings.smtp_port, timeout=15) as server:
            if settings.smtp_use_tls:
                server.starttls()
            server.login(settings.smtp_user.strip(), settings.smtp_password)
            server.send_message(msg)
        return True
    except Exception as exc:
        raise AppException(
            "Failed to send 2FA verification email. Check SMTP configuration.",
            status_code=502,
            code="EMAIL_DELIVERY_FAILED",
        ) from exc
