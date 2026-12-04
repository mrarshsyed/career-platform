from django.core.management.base import CommandError
from django_otp.plugins.otp_static.models import StaticDevice
from django_otp.plugins.otp_totp.models import TOTPDevice

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity import sessions
from apps.identity.models import User, normalize_email


class Command(AuditedCommand):
    help = "Delete a user's MFA devices and sign them out everywhere (lost device)."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)

    def handle_audited(self, *args, **options):
        # Same account lock as enrollment and verification, so a reset cannot interleave.
        user = (
            User.objects.select_for_update().filter(email=normalize_email(options["email"])).first()
        )
        if user is None:
            raise CommandError("No account with that email.")
        removed = TOTPDevice.objects.filter(user=user).delete()[0]
        removed += StaticDevice.objects.filter(user=user).delete()[0]
        revoked = sessions.revoke(user)
        record(
            "mfa.reset",
            "success",
            target_user=user,
            metadata={"count": removed, "source": "reset_mfa"},
        )
        record(
            "session.revoked",
            "success",
            target_user=user,
            metadata={"reason": "mfa_reset", "count": revoked},
        )
        return f"Reset MFA for account {user.pk}"
