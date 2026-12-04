from django.db import transaction

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity import emails
from apps.identity.models import User
from apps.identity.provisioning import get_or_create_provisioned_user


class Command(AuditedCommand):
    help = "Grant platform_admin to an account (created if needed) and send an invitation."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--name", default="")

    def handle_audited(self, *args, **options):
        user, created = get_or_create_provisioned_user(options["email"], options["name"])
        if user.is_platform_admin:
            return f"Account {user.pk} is already a platform administrator"
        user.platform_role = User.PlatformRole.PLATFORM_ADMIN
        user.save(update_fields=["platform_role"])
        record(
            "platform_role.granted",
            "success",
            target_user=user,
            metadata={"role": user.platform_role, "source": "provision_platform_admin"},
        )
        if not user.has_usable_password():
            transaction.on_commit(
                lambda: emails.send_invitation(
                    user, "You have been given platform administrator access."
                )
            )
        return f"Granted platform_admin to account {user.pk}{' (new)' if created else ''}"
