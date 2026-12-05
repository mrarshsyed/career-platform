"""The AI gateway's emergency switch (docs/package-2b/AI_GATEWAY.md). Audited."""

from __future__ import annotations

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.ai import controls
from apps.ai.gateway import is_enabled
from apps.ai.models import GatewayControl


class Command(BaseCommand):
    help = "Show, disable or enable the AI gateway at runtime."

    def add_arguments(self, parser):
        sub = parser.add_subparsers(dest="action", required=True)
        sub.add_parser("status")
        disable = sub.add_parser("disable")
        disable.add_argument("--reason", required=True)
        enable = sub.add_parser("enable")
        enable.add_argument("--reason", required=True)

    def handle(self, *args, **options):
        action = options["action"]
        if action == "status":
            control = GatewayControl.objects.filter(pk=1).first()
            self.stdout.write(
                f"configured: provider={settings.AI_PROVIDER} "
                f"enabled={settings.AI_GATEWAY_ENABLED}\n"
                f"emergency switch: {'enabled' if control and control.enabled else 'disabled'}"
                f"{f' ({control.reason})' if control and control.reason else ''}\n"
                f"effective: {'enabled' if is_enabled() else 'disabled'}"
            )
            return
        reason = options["reason"].strip()[:200]
        if not reason:
            raise CommandError("--reason must not be empty.")
        enabled = action == "enable"
        # The same service as the admin screen (Package 6C): audited with old and new
        # values; the system is the actor. Never changes the configuration switch.
        with transaction.atomic():
            changed = controls.set_switch(None, enabled=enabled, reason=reason, source="ai_gateway")
        state = "enabled" if enabled else "disabled"
        suffix = "" if changed else " (unchanged)"
        self.stdout.write(f"AI gateway emergency switch: {state}{suffix}.")
