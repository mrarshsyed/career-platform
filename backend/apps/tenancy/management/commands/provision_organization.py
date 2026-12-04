from django.core.management.base import CommandError
from django.db import transaction

from apps.audit.services import record
from apps.core.management.base import AuditedCommand
from apps.identity import emails
from apps.identity.provisioning import get_or_create_provisioned_user
from apps.tenancy.models import Membership, Organization


class Command(AuditedCommand):
    help = "Create an organization and its owner membership, inviting the owner."

    def add_arguments(self, parser):
        parser.add_argument("--name", required=True)
        parser.add_argument("--slug", required=True)
        parser.add_argument("--owner-email", required=True)
        parser.add_argument("--owner-name", default="")

    def handle_audited(self, *args, **options):
        if Organization.objects.filter(slug=options["slug"]).exists():
            raise CommandError("An organization with that slug already exists.")
        organization = Organization(name=options["name"], slug=options["slug"])
        organization.full_clean()
        organization.save()
        record(
            "organization.created",
            "success",
            organization=organization,
            metadata={"slug": organization.slug, "source": "provision_organization"},
        )
        user, _ = get_or_create_provisioned_user(options["owner_email"], options["owner_name"])
        membership = Membership.objects.create(
            user=user, organization=organization, role=Membership.Role.OWNER
        )
        record(
            "membership.created",
            "success",
            target_user=user,
            organization=organization,
            metadata={
                "role": membership.role,
                "status": membership.status,
                "source": "provision_organization",
            },
        )
        if not user.has_usable_password():
            transaction.on_commit(
                lambda: emails.send_invitation(
                    user, f"You have been made the owner of {organization.name}."
                )
            )
        return f"Created organization {organization.id} with owner account {user.pk}"
