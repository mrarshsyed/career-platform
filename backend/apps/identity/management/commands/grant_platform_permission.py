"""Grant a named platform permission to a platform admin (Package 6A,
docs/package-6a/PROVISIONING.md). Never granted automatically."""

from django.core.management.base import CommandError

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity.models import PlatformPermissionGrant, User, normalize_email

PERMISSIONS = [choice.value for choice in PlatformPermissionGrant.Permission]


def locked_user(email: str) -> User:
    user = User.objects.select_for_update().filter(email=normalize_email(email)).first()
    if user is None:
        raise CommandError("No account with that email.")
    return user


class Command(AuditedCommand):
    help = "Grant a platform permission (e.g. verify_employers) to a platform administrator."

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)
        parser.add_argument("--permission", required=True, choices=PERMISSIONS)

    def handle_audited(self, *args, **options):
        user = locked_user(options["email"])
        permission = options["permission"]
        if not user.is_platform_admin:
            raise CommandError(
                "Only platform administrators can hold this permission. "
                "Run provision_platform_admin first."
            )
        _grant, created = PlatformPermissionGrant.objects.get_or_create(
            user=user, permission=permission
        )
        if not created:
            return f"Account {user.pk} already holds {permission}"
        record(
            "platform_permission.granted",
            "success",
            target_user=user,
            metadata={"permission": permission, "source": "grant_platform_permission"},
        )
        return f"Granted {permission} to account {user.pk}"
