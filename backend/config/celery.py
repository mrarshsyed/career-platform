"""Celery application (Package 2B, docs/package-2b/EMAIL_OUTBOX.md).

Workers: ``celery -A config worker``. Scheduler: ``celery -A config beat``.
Job state lives in PostgreSQL (outbox and file tables), so there is no result
backend; task arguments carry only row IDs.
"""

from __future__ import annotations

import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

app = Celery("career_platform")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
