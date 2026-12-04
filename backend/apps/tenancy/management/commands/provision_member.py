from django.core.management.base import CommandError
from django.db import transaction

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity import emails
from apps.identity.provisioning import get_or_create_provisioned_user
from apps.tenancy.models import Membership, Organization


class Command(AuditedCommand):
    help = "Add a member to an organization (one membership per user per organization)."

    def add_arguments(self, parser):
        parser.add_argument("--organization", required=True, help="Organization slug")
        parser.add_argument("--email", required=True)
        parser.add_argument("--name", default="")
        parser.add_argument("--role", required=True, choices=Membership.Role.values)

    def handle_audited(self, *args, **options):
        organization = Organization.objects.filter(slug=options["organization"]).first()
        if organization is None:
            raise CommandError("No organization with that slug.")
        user, _ = get_or_create_provisioned_user(options["email"], options["name"])
        if Membership.objects.filter(user=user, organization=organization).exists():
            raise CommandError("That account already has a membership in this organization.")
        membership = Membership.objects.create(
            user=user, organization=organization, role=options["role"]
        )
        record(
            "membership.created",
            "success",
            target_user=user,
            organization=organization,
            metadata={
                "role": membership.role,
                "status": membership.status,
                "source": "provision_member",
            },
        )
        if not user.has_usable_password():
            transaction.on_commit(
                lambda: emails.send_invitation(user, f"You have been added to {organization.name}.")
            )
        return f"Added account {user.pk} to organization {organization.id} as {membership.role}"
