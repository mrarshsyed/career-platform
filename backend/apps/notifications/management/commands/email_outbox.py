"""Inspect and re-queue outbox emails (docs/package-2b/EMAIL_OUTBOX.md).

Never prints bodies, links or tokens (the outbox does not hold them). Recipient
addresses are masked unless --show-recipient is given.
"""

from __future__ import annotations

from datetime import datetime

from django.core.management.base import BaseCommand, CommandError
from django.utils.dateparse import parse_datetime

from apps.notifications import outbox
from apps.notifications.models import EmailMessage


def mask(address: str) -> str:
    local, _, domain = address.partition("@")
    return f"{local[:1]}***@{domain}" if domain else "***"


class Command(BaseCommand):
    help = "List, show or retry transactional emails in the outbox."

    def add_arguments(self, parser):
        sub = parser.add_subparsers(dest="action", required=True)
        listing = sub.add_parser("list", help="List messages (newest first).")
        listing.add_argument("--state", choices=EmailMessage.State.values)
        listing.add_argument("--kind", choices=EmailMessage.Kind.values)
        listing.add_argument("--since", help="ISO 8601 timestamp")
        listing.add_argument("--limit", type=int, default=50)
        listing.add_argument("--show-recipient", action="store_true")
        show = sub.add_parser("show", help="Show one message.")
        show.add_argument("id")
        show.add_argument("--show-recipient", action="store_true")
        retry = sub.add_parser("retry", help="Re-queue a failed message.")
        retry.add_argument("id")

    def handle(self, *args, **options):
        action = options["action"]
        if action == "list":
            return self._list(options)
        message = self._get(options["id"])
        if action == "show":
            self._print(message, options["show_recipient"], detail=True)
        elif not outbox.retry_failed(message.pk):
            raise CommandError(f"Only failed messages can be retried (state: {message.state}).")
        else:
            self.stdout.write(f"Re-queued {message.pk}.")

    def _get(self, pk) -> EmailMessage:
        try:
            return EmailMessage.objects.get(pk=pk)
        except (EmailMessage.DoesNotExist, ValueError, Exception) as exc:
            raise CommandError(f"No message {pk}.") from exc

    def _list(self, options):
        messages = EmailMessage.objects.order_by("-created_at")
        if options["state"]:
            messages = messages.filter(state=options["state"])
        if options["kind"]:
            messages = messages.filter(kind=options["kind"])
        if options["since"]:
            since = parse_datetime(options["since"])
            if not isinstance(since, datetime):
                raise CommandError("--since must be an ISO 8601 timestamp.")
            messages = messages.filter(created_at__gte=since)
        for message in messages[: options["limit"]]:
            self._print(message, options["show_recipient"])

    def _print(self, message: EmailMessage, show_recipient: bool, detail: bool = False):
        recipient = message.recipient if show_recipient else mask(message.recipient)
        line = (
            f"{message.pk} {message.kind} {message.state} attempts={message.attempts}/"
            f"{message.max_attempts} created={message.created_at.isoformat()} "
            f"recipient={recipient} last_error={message.last_error or '-'}"
        )
        if detail:
            line += (
                f" next_attempt={message.next_attempt_at.isoformat()}"
                f" sent={message.sent_at.isoformat() if message.sent_at else '-'}"
                f" finished={message.finished_at.isoformat() if message.finished_at else '-'}"
            )
        self.stdout.write(line)
