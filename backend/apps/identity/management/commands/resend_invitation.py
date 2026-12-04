from django.core.management.base import CommandError

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity.access import is_privileged
from apps.identity.models import User, normalize_email
from apps.identity.provisioning import invitation_pending, require_invitation


class Command(AuditedCommand):
    help = "Send a new invitation to a provisioned account that has not completed one."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)

    def handle_audited(self, *args, **options):
        user = (
            User.objects.select_for_update()
            .filter(email=normalize_email(options["email"]), is_active=True)
            .first()
        )
        if user is None or not is_privileged(user):
            raise CommandError("No active provisioned account with that email.")
        if not invitation_pending(user):
            raise CommandError("That account has already completed its invitation.")
        # Replacing the unusable password invalidates the previous invitation link.
        user.set_unusable_password()
        user.save(update_fields=["password"])
        require_invitation(user, "Here is a new link to set up your account.")
        record("invitation.resent", "success", target_user=user, metadata={"source": "resend"})
        return f"Sent a new invitation to account {user.pk}"
