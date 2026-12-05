"""Test helpers for CV upload and extraction. Synthetic data only."""

from __future__ import annotations

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from apps.ai.models import GatewayControl
from apps.ai.providers.testing import test_provider
from apps.ai.testing import set_budget
from apps.core.testing import API
from apps.files import scanning
from apps.files.testing import FakeClamd, S3TestMixin

from . import extraction
from .synthetic import docx_bytes, pdf_bytes, synthetic_cv_lines

PDF_TYPE = "application/pdf"
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def synthetic_pdf(**kwargs) -> bytes:
    return pdf_bytes(synthetic_cv_lines(**kwargs))


def synthetic_docx(**kwargs) -> bytes:
    return docx_bytes(synthetic_cv_lines(**kwargs))


def upload(client, data: bytes, name="cv.pdf", content_type=PDF_TYPE, **extra):
    """Multipart upload through the browser-like client (session plus CSRF)."""
    payload = {"file": SimpleUploadedFile(name, data, content_type=content_type), **extra}
    return client.http.post(f"{API}/me/documents/cv", payload, HTTP_X_CSRFTOKEN=client.csrf())


def run_pipeline() -> None:
    """One pass of each worker sweep: scan, then extraction."""
    scanning.dispatch_due()
    extraction.dispatch_due()


class PipelineMixin(S3TestMixin):
    """Private bucket, a clean-answering fake clamd, the AI test provider with a
    funded platform budget (candidate budgets are created on first use)."""

    clamd_mode = "clean"

    def setUp(self):
        super().setUp()
        self.clamd = FakeClamd(self.clamd_mode)
        self.addCleanup(self.clamd.close)
        scanner = self.clamd.settings()
        scanner.enable()
        self.addCleanup(scanner.disable)
        ai = override_settings(AI_PROVIDER="test", AI_GATEWAY_ENABLED=True)
        ai.enable()
        self.addCleanup(ai.disable)
        GatewayControl.objects.update_or_create(pk=1, defaults={"enabled": True})
        set_budget("platform", 10_000_000)
        test_provider.reset()
        self.addCleanup(test_provider.reset)
