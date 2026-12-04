"""Set and inspect AI token budgets; settle stale reservations. Audited."""

from __future__ import annotations

from datetime import date

from django.core.management.base import BaseCommand, CommandError

from apps.ai.gateway import current_period, release_stale
from apps.ai.models import Budget
from apps.audit.services import record
from apps.identity.models import User, normalize_email
from apps.tenancy.models import Organization


class Command(BaseCommand):
    help = "Set or show monthly AI token budgets, or settle stale reservations."

    def add_arguments(self, parser):
        sub = parser.add_subparsers(dest="action", required=True)
        set_ = sub.add_parser("set")
        set_.add_argument("--scope", choices=Budget.Scope.values, required=True)
        set_.add_argument("--organization", help="organization slug (scope organization)")
        set_.add_argument("--user", help="account email (scope user)")
        set_.add_argument("--limit", type=int, required=True)
        set_.add_argument("--month", help="YYYY-MM (default: this month, UTC)")
        show = sub.add_parser("show")
        show.add_argument("--month")
        sub.add_parser("release-stale")

    def handle(self, *args, **options):
        action = options["action"]
        if action == "release-stale":
            self.stdout.write(f"Settled {release_stale()} stale reservation(s).")
            return
        period = self._month(options.get("month"))
        if action == "show":
            for budget in Budget.objects.filter(period_start=period).order_by("scope", "pk"):
                owner = budget.organization_id or budget.user_id or "-"
                self.stdout.write(
                    f"{budget.scope} {owner} {period:%Y-%m} limit={budget.limit_tokens} "
                    f"used={budget.used_tokens} reserved={budget.reserved_tokens}"
                )
            return
        if options["limit"] < 0:
            raise CommandError("--limit must not be negative.")
        owner = self._owner(options)
        budget, _ = Budget.objects.update_or_create(
            scope=options["scope"],
            period_start=period,
            **owner,
            defaults={"limit_tokens": options["limit"]},
        )
        record(
            "ai.budget_set",
            "success",
            organization=owner.get("organization"),
            target_user=owner.get("user"),
            metadata={"scope": budget.scope, "limit": budget.limit_tokens},
        )
        self.stdout.write(
            f"{budget.scope} budget for {period:%Y-%m}: {budget.limit_tokens} tokens."
        )

    def _month(self, value) -> date:
        if not value:
            return current_period()
        try:
            year, month = (int(part) for part in value.split("-"))
            return date(year, month, 1)
        except ValueError as exc:
            raise CommandError("--month must be YYYY-MM.") from exc

    def _owner(self, options) -> dict:
        scope = options["scope"]
        if scope == Budget.Scope.PLATFORM:
            return {"organization": None, "user": None}
        if scope == Budget.Scope.ORGANIZATION:
            organization = Organization.objects.filter(slug=options.get("organization")).first()
            if organization is None:
                raise CommandError("--organization must name an existing organization slug.")
            return {"organization": organization, "user": None}
        user = User.objects.filter(email=normalize_email(options.get("user") or "")).first()
        if user is None:
            raise CommandError("--user must name an existing account.")
        return {"organization": None, "user": user}
