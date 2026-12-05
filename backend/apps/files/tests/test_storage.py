"""Checkpoint 2: private storage and scanning (docs/package-2b/ACCEPTANCE_TESTS.md,
S1 to S12, S14). Synthetic files on a local S3 server and a fake clamd."""

from __future__ import annotations

import io
from datetime import timedelta
from unittest import mock
from urllib.parse import parse_qs, urlsplit

import urllib3
from django.core.management import CommandError, call_command
from django.test import override_settings
from django.utils import timezone

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase
from apps.files import scanning, services
from apps.files.models import StoredFile
from apps.files.scanner import default_scanner
from apps.files.services import FileRejected, NotAllowed
from apps.files.storage import S3Storage, StorageUnavailable
from apps.files.testing import PDF, PNG, FakeClamd, S3TestMixin, eicar, request_for
from apps.tenancy.models import Membership
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in

State = StoredFile.State


class StorageTestCase(S3TestMixin, ApiTestCase):
    def setUp(self):
        super().setUp()
        self.clamd = FakeClamd("clean")
        self.addCleanup(self.clamd.close)
        scanner_settings = self.clamd.settings()
        scanner_settings.enable()
        self.addCleanup(scanner_settings.disable)
        self.candidate = make_user("cand@example.test", candidate=True)
        self.other = make_user("other@example.test", candidate=True)
        self.acme, self.globex = make_org("acme"), make_org("globex")
        self.member = make_user("rec@acme.test")
        add_member(self.member, self.acme)
        self.outsider = make_user("rec@globex.test")
        add_member(self.outsider, self.globex)

    def store_candidate(self, data=PDF, content_type="application/pdf", **kw) -> StoredFile:
        return services.store(
            data=data,
            name="CV final.pdf",
            content_type=content_type,
            owner_user=self.candidate,
            **kw,
        )

    def store_org(self, data=PDF) -> StoredFile:
        return services.store(
            data=data, name="brief.pdf", content_type="application/pdf", organization=self.acme
        )

    def make_due(self, stored):
        StoredFile.objects.filter(pk=stored.pk).update(
            next_scan_at=timezone.now() - timedelta(seconds=1)
        )

    def download(self, client, stored):
        return client.post(f"/files/{stored.pk}/download-url")


class StoreTests(StorageTestCase):
    def test_valid_file_enters_quarantine_encrypted(self):  # S1
        with self.captureOnCommitCallbacks() as callbacks:
            stored = self.store_candidate()
        self.assertEqual(stored.state, State.QUARANTINED)
        self.assertEqual(self.keys(), {f"quarantine/{stored.pk}"})
        head = self.s3.head_object(Bucket=self.bucket, Key=stored.quarantine_key)
        self.assertEqual(head["ServerSideEncryption"], "AES256")
        self.assertEqual(head["ContentType"], "application/octet-stream")
        self.assertEqual(stored.original_name, "CV final.pdf")
        # Package 3 (IMP-069): nothing is published or queued from the caller; the
        # scan sweep picks the file up.
        self.assertEqual(len(callbacks), 0)
        self.assertTrue(
            AuditEvent.objects.filter(event_type="file.stored", target_user=self.candidate).exists()
        )

    def test_invalid_files_are_refused_before_any_write(self):  # S2
        cases = [
            (b"", "application/pdf", "empty"),
            (PDF + b"x" * (1024 * 1024), "application/pdf", "too_large"),
            (b"MZ\x90\x00 executable", "application/x-msdownload", "type_not_allowed"),
            (PNG, "application/pdf", "content_mismatch"),
            (b"text with a \x00 byte", "text/plain", "content_mismatch"),
        ]
        with override_settings(FILES_MAX_BYTES=1024 * 1024):
            for data, content_type, code in cases:
                with self.subTest(code=code), self.assertRaises(FileRejected) as ctx:
                    self.store_candidate(data=data, content_type=content_type)
                self.assertEqual(ctx.exception.code, code)
        self.assertEqual(self.keys(), set())
        self.assertFalse(StoredFile.objects.exists())

    def test_names_are_sanitized_and_never_used_as_keys(self):
        stored = services.store(
            data=PDF,
            name="../../etc/\x00passwd\n.pdf",
            content_type="application/pdf",
            owner_user=self.candidate,
        )
        self.assertEqual(stored.original_name, "passwd.pdf")
        self.assertEqual(self.keys(), {f"quarantine/{stored.pk}"})

    def test_writer_authorization(self):  # S3
        own = request_for(signed_in(self.candidate))
        self.store_candidate(request=own)
        with self.assertRaises(NotAllowed):
            self.store_candidate(request=request_for(signed_in(self.other)))
        member = request_for(mfa_client(self.member))
        services.store(
            data=PDF,
            name="a.pdf",
            content_type="application/pdf",
            organization=self.acme,
            request=member,
        )
        for client in (mfa_client(self.outsider), signed_in(self.member)):  # other org; no MFA
            with self.subTest(), self.assertRaises(NotAllowed):
                services.store(
                    data=PDF,
                    name="a.pdf",
                    content_type="application/pdf",
                    organization=self.acme,
                    request=request_for(client),
                )
        self.assertEqual(StoredFile.objects.count(), 2)

    def test_storage_not_configured_fails_closed(self):  # S12
        with override_settings(S3_BUCKET=""), self.assertRaises(StorageUnavailable):
            self.store_candidate()
        self.assertFalse(StoredFile.objects.exists())


class ScanTests(StorageTestCase):
    def test_clean_scan_moves_the_file_out_of_quarantine(self):  # S4
        stored = self.store_candidate()
        self.assertEqual(scanning.dispatch_due(), 1)
        stored.refresh_from_db()
        self.assertEqual((stored.state, stored.scan_attempts), (State.CLEAN, 1))
        self.assertEqual(self.keys(), {f"clean/{stored.pk}"})
        self.assertEqual(self.clamd.received, [PDF])  # clamd saw exactly the stored bytes
        head = self.s3.head_object(Bucket=self.bucket, Key=stored.clean_key)
        self.assertEqual(head["ServerSideEncryption"], "AES256")
        self.assertTrue(AuditEvent.objects.filter(event_type="file.scan_clean").exists())

    def test_infected_file_is_deleted_and_never_served(self):  # S5
        self.clamd.mode = "infected"
        stored = self.store_candidate(data=b"synthetic infected sample", content_type="text/plain")
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(
            (stored.state, stored.detection), (State.INFECTED, "Synthetic.Test.Signature")
        )
        self.assertEqual(self.keys(), set())
        event = AuditEvent.objects.get(event_type="file.scan_infected")
        self.assertEqual(event.metadata["detection"], "Synthetic.Test.Signature")
        self.assertError(self.download(signed_in(self.candidate), stored), 409, "file_unavailable")

    def test_scanner_failures_keep_the_file_quarantined_then_fail_closed(self):  # S6
        for mode in ("error", "garbage", "close", "slow", "unreachable"):
            with self.subTest(mode=mode):
                stored = self.store_candidate()
                if mode == "unreachable":
                    context = override_settings(CLAMAV_PORT=1)
                else:
                    self.clamd.mode = mode
                    context = override_settings()
                with context:
                    scanning.dispatch_due()
                stored.refresh_from_db()
                self.assertEqual((stored.state, stored.scan_attempts), (State.QUARANTINED, 1))
                self.assertGreater(stored.next_scan_at, timezone.now())
                self.assertTrue(stored.last_error)
                self.assertIn(f"quarantine/{stored.pk}", self.keys())
                self.assertError(
                    self.download(signed_in(self.candidate), stored), 409, "file_unavailable"
                )
                StoredFile.objects.filter(pk=stored.pk).delete()

    def test_retries_are_bounded_and_end_in_scan_failed(self):  # S6
        self.clamd.mode = "error"
        stored = self.store_candidate()
        for _ in range(stored.max_scan_attempts):
            self.make_due(stored)
            self.assertEqual(scanning.dispatch_due(), 1)
        self.make_due(stored)
        self.assertEqual(scanning.dispatch_due(), 0)
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.SCAN_FAILED)
        self.assertEqual(stored.scan_attempts, stored.max_scan_attempts)
        self.assertEqual(self.keys(), {f"quarantine/{stored.pk}"})  # still quarantined
        self.assertTrue(AuditEvent.objects.filter(event_type="file.scan_failed").exists())
        self.assertError(self.download(signed_in(self.candidate), stored), 409, "file_unavailable")

    def test_unconfigured_scanner_fails_closed(self):  # S6
        stored = self.store_candidate()
        with override_settings(CLAMAV_HOST=""):
            scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(
            (stored.state, stored.last_error),
            (State.QUARANTINED, "ScannerUnavailable not_configured"),
        )

    def test_rescan_after_recovery_reaches_clean(self):  # S7
        self.clamd.mode = "error"
        stored = self.store_candidate()
        StoredFile.objects.filter(pk=stored.pk).update(scan_attempts=stored.max_scan_attempts - 1)
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.SCAN_FAILED)

        self.clamd.mode = "clean"
        out = io.StringIO()
        with self.captureOnCommitCallbacks(execute=True):
            call_command("files_rescan", str(stored.pk), stdout=out)
        self.assertIn("Re-queued", out.getvalue())
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.CLEAN)  # eager worker scanned it
        self.assertTrue(AuditEvent.objects.filter(event_type="file.rescan_requested").exists())
        with self.assertRaises(CommandError):
            call_command("files_rescan", str(stored.pk), stdout=out)  # clean: refused
        listing = io.StringIO()
        call_command("files_scan_status", "--state", "clean", stdout=listing)
        self.assertIn(str(stored.pk), listing.getvalue())
        self.assertNotIn("CV final", listing.getvalue())

    def test_object_altered_in_quarantine_is_never_clean(self):  # S8
        stored = self.store_candidate()
        self.s3.put_object(Bucket=self.bucket, Key=stored.quarantine_key, Body=PDF + b"tampered")
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual((stored.state, stored.detection), (State.INFECTED, "digest_mismatch"))
        self.assertEqual(self.keys(), {f"quarantine/{stored.pk}"})  # kept for investigation

    def test_crash_after_copy_is_finished_safely(self):  # S14
        stored = self.store_candidate()
        claimed = scanning.claim()
        # The worker copied the object, deleted the quarantine copy and died.
        self.s3.copy_object(
            Bucket=self.bucket,
            Key=stored.clean_key,
            CopySource={"Bucket": self.bucket, "Key": stored.quarantine_key},
        )
        self.s3.delete_object(Bucket=self.bucket, Key=stored.quarantine_key)
        self.assertError(self.download(signed_in(self.candidate), stored), 409, "file_unavailable")
        StoredFile.objects.filter(pk=claimed.pk).update(
            lease_expires_at=timezone.now() - timedelta(seconds=1)
        )
        self.assertEqual(scanning.dispatch_due(), 1)
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.CLEAN)

    def test_crash_with_no_object_left_never_becomes_clean(self):  # S14
        stored = self.store_candidate()
        self.s3.delete_object(Bucket=self.bucket, Key=stored.quarantine_key)
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.QUARANTINED)
        self.assertEqual(stored.last_error, "ObjectMissing")

    def test_abandoned_final_attempt_ends_in_scan_failed(self):
        stored = self.store_candidate()
        StoredFile.objects.filter(pk=stored.pk).update(
            state=State.SCANNING,
            scan_attempts=stored.max_scan_attempts,
            lease_expires_at=timezone.now() - timedelta(seconds=1),
        )
        self.assertEqual(scanning.dispatch_due(), 0)
        stored.refresh_from_db()
        self.assertEqual((stored.state, stored.last_error), (State.SCAN_FAILED, "lease_expired"))


class SwappingScanner:
    """Answers with the real (fake clamd) verdict, then replaces the quarantined
    object before the worker promotes it: the race between scan and promotion."""

    def __init__(self, s3, bucket, key, replacement):
        self.s3, self.bucket, self.key, self.replacement = s3, bucket, key, replacement

    def scan(self, chunks):
        result = default_scanner().scan(chunks)
        self.s3.put_object(Bucket=self.bucket, Key=self.key, Body=self.replacement)
        return result


class PromotionBindingTests(StorageTestCase):
    """Review finding 1: promotion is bound to the object that was scanned."""

    def scan_with_swap(self, stored, replacement):
        claimed = scanning.claim(stored.pk)
        scanner = SwappingScanner(self.s3, self.bucket, stored.quarantine_key, replacement)
        return scanning.scan(claimed, scanner=scanner)

    def assert_quarantined_and_unservable(self, stored):
        stored.refresh_from_db()
        self.assertEqual((stored.state, stored.last_error), (State.QUARANTINED, "source_changed"))
        self.assertNotIn(stored.clean_key, self.keys())
        self.assertIn(stored.quarantine_key, self.keys())
        self.assertFalse(AuditEvent.objects.filter(event_type="file.scan_clean").exists())
        self.assertError(self.download(signed_in(self.candidate), stored), 409, "file_unavailable")

    def test_object_replaced_between_scan_and_promotion_stays_quarantined(self):
        stored = self.store_candidate()
        replacement = PDF + b"\nreplaced after the scan"
        self.assertEqual(self.scan_with_swap(stored, replacement), State.QUARANTINED)
        self.assert_quarantined_and_unservable(stored)
        # The retry reads the replaced bytes: they never match the upload, never clean.
        self.make_due(stored)
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual((stored.state, stored.detection), (State.INFECTED, "digest_mismatch"))
        self.assertError(self.download(signed_in(self.candidate), stored), 409, "file_unavailable")

    def test_copy_is_conditional_on_the_etag_of_the_scanned_read(self):
        stored = self.store_candidate()
        uploaded = self.s3.head_object(Bucket=self.bucket, Key=stored.quarantine_key)["ETag"]
        sent = []
        real_copy = S3Storage.copy

        def spy(storage, source, destination, *, etag):
            storage.client.meta.events.register(
                "before-call.s3.CopyObject", lambda params, **kw: sent.append(params)
            )
            return real_copy(storage, source, destination, etag=etag)

        with mock.patch.object(S3Storage, "copy", spy):
            scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.CLEAN)
        (params,) = sent
        self.assertEqual(params["headers"]["x-amz-copy-source-if-match"], uploaded)

    def test_refused_copy_condition_keeps_the_file_quarantined(self):
        from botocore.exceptions import ClientError

        stored = self.store_candidate()
        refused = ClientError(
            {
                "Error": {"Code": "PreconditionFailed", "Message": "synthetic"},
                "ResponseMetadata": {"HTTPStatusCode": 412},
            },
            "CopyObject",
        )
        real_get = scanning.get_storage

        def storage_refusing_copies():
            storage = real_get()
            storage.client.copy_object = mock.Mock(side_effect=refused)
            return storage

        with mock.patch.object(scanning, "get_storage", storage_refusing_copies):
            self.assertEqual(scanning.dispatch_due(), 1)
        self.assert_quarantined_and_unservable(stored)

    def test_promoted_copy_is_verified_even_if_the_store_ignores_the_condition(self):
        # moto, like any store that ignores CopySourceIfMatch, copies the replacement;
        # the post-copy digest check removes it.
        stored = self.store_candidate()
        replacement = b"%PDF-1.4 a different synthetic document"
        real_copy = S3Storage.copy

        def drop_condition(params, **kwargs):
            del params["headers"]["x-amz-copy-source-if-match"]

        def copy_after_swap(storage, source, destination, *, etag):
            self.s3.put_object(Bucket=self.bucket, Key=source, Body=replacement)
            storage.client.meta.events.register("before-call.s3.CopyObject", drop_condition)
            return real_copy(storage, source, destination, etag=etag)

        with mock.patch.object(S3Storage, "copy", copy_after_swap):
            scanning.dispatch_due()
        self.assert_quarantined_and_unservable(stored)


class RetrievalTests(StorageTestCase):
    def clean_file(self, organization=False) -> StoredFile:
        stored = self.store_org() if organization else self.store_candidate()
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.CLEAN)
        return stored

    def test_owner_gets_a_short_lived_url_for_the_clean_object(self):  # S10, S11
        stored = self.clean_file()
        response = self.download(signed_in(self.candidate), stored)
        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()
        self.assertEqual(body["expires_in"], 60)
        parts = urlsplit(body["url"])
        self.assertTrue(parts.path.endswith(f"/clean/{stored.pk}"))
        self.assertEqual(parse_qs(parts.query)["X-Amz-Expires"], ["60"])
        fetched = urllib3.request("GET", body["url"])
        self.assertEqual(fetched.status, 200)
        self.assertEqual(fetched.data, PDF)
        self.assertEqual(fetched.headers["Content-Type"], "application/pdf")
        self.assertIn("attachment", fetched.headers["Content-Disposition"])
        self.assertTrue(
            AuditEvent.objects.filter(
                event_type="file.download_url_issued", actor=self.candidate
            ).exists()
        )

    def test_unauthorized_callers_get_the_same_404_as_an_unknown_file(self):  # S10
        stored = self.clean_file()
        unknown = StoredFile(pk="00000000-0000-0000-0000-000000000000")
        self.assertError(self.download(ApiClient(), stored), 401, "not_authenticated")
        for client in (signed_in(self.other), mfa_client(self.member)):
            with self.subTest():
                self.assertError(self.download(client, stored), 404, "not_found")
                self.assertError(self.download(client, unknown), 404, "not_found")
        self.assertFalse(AuditEvent.objects.filter(event_type="file.download_url_issued").exists())

    def test_organization_files_need_membership_mfa_and_the_active_organization(self):  # S10
        stored = self.clean_file(organization=True)
        self.assertEqual(self.download(mfa_client(self.member), stored).status_code, 200)
        self.assertError(self.download(signed_in(self.member), stored), 404, "not_found")  # no MFA
        self.assertError(self.download(mfa_client(self.outsider), stored), 404, "not_found")
        self.assertError(self.download(signed_in(self.candidate), stored), 404, "not_found")

        # A member of both organizations with Globex active cannot read Acme's file.
        both = make_user("both@example.test")
        add_member(both, self.acme)
        add_member(both, self.globex)
        client = mfa_client(both)  # two memberships: nothing auto-selected
        self.assertError(self.download(client, stored), 404, "not_found")
        client.put("/session/organization", {"organization_id": str(self.globex.pk)})
        self.assertError(self.download(client, stored), 404, "not_found")
        client.put("/session/organization", {"organization_id": str(self.acme.pk)})
        self.assertEqual(self.download(client, stored).status_code, 200)

        # A suspended membership loses access on the next request.
        member_client = mfa_client(self.member)
        Membership.objects.filter(user=self.member).update(status="suspended")
        self.assertError(self.download(member_client, stored), 404, "not_found")

    def test_platform_admin_has_no_access_to_candidate_files(self):  # S10
        stored = self.clean_file()
        admin = make_user("root@platform.test", platform_admin=True)
        self.assertError(self.download(mfa_client(admin), stored), 404, "not_found")

    def test_files_that_are_not_clean_are_never_served(self):  # S10, S11
        stored = self.store_candidate()
        owner = signed_in(self.candidate)
        presign = mock.patch(
            "apps.files.storage.S3Storage.presign_clean", side_effect=AssertionError("presigned")
        )
        with presign:
            for state in (State.QUARANTINED, State.SCANNING, State.INFECTED, State.SCAN_FAILED):
                with self.subTest(state=state):
                    StoredFile.objects.filter(pk=stored.pk).update(state=state)
                    body = self.assertError(self.download(owner, stored), 409, "file_unavailable")
                    self.assertEqual(body["error"]["fields"], {"state": [state]})

    def test_quarantine_objects_cannot_be_presigned(self):  # S11
        from apps.files.storage import get_storage

        with self.assertRaises(ValueError):
            get_storage().presign_clean("quarantine/x", "x.pdf", "application/pdf", 60)

    def test_storage_outage_on_retrieval_is_503_after_authorization(self):  # S12
        stored = self.clean_file()
        with override_settings(S3_BUCKET=""):
            self.assertError(
                self.download(signed_in(self.candidate), stored), 503, "storage_unavailable"
            )
            self.assertError(self.download(signed_in(self.other), stored), 404, "not_found")

    def test_eicar_never_reaches_clean_with_the_fake_scanner_answering_found(self):  # S5
        self.clamd.mode = "infected"
        stored = self.store_candidate(data=eicar(), content_type="text/plain")
        scanning.dispatch_due()
        stored.refresh_from_db()
        self.assertEqual(stored.state, State.INFECTED)
