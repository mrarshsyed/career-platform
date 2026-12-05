"""Remove a named platform permission (Package 6A, docs/package-6a/PROVISIONING.md).
Takes effect on the account's next request, including in open sessions."""

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity.models import PlatformPermissionGrant

from .grant_platform_permission import PERMISSIONS, locked_user


class Command(AuditedCommand):
    help = "Remove a platform permission (e.g. verify_employers) from an account."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--permission", required=True, choices=PERMISSIONS)

    def handle_audited(self, *args, **options):
        user = locked_user(options["email"])
        permission = options["permission"]
        removed, _ = PlatformPermissionGrant.objects.filter(
            user=user, permission=permission
        ).delete()
        if not removed:
            return f"Account {user.pk} does not hold {permission}"
        record(
            "platform_permission.revoked",
            "success",
            target_user=user,
            metadata={"permission": permission, "source": "revoke_platform_permission"},
        )
        return f"Removed {permission} from account {user.pk}"
