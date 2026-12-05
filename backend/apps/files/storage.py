"""Private S3 adapter (docs/package-2b/PRIVATE_STORAGE.md).

Objects are private, server-side encrypted and stored as application/octet-stream
under ``quarantine/<id>`` or ``clean/<id>``. The only URL ever issued is a short-lived
presigned GET for a ``clean/`` object. AWS credentials come from boto3's standard
chain and are never read into settings.
"""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass
from datetime import datetime
from urllib.parse import quote

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings

CLEAN_PREFIX = "clean/"
QUARANTINE_PREFIX = "quarantine/"


class StorageUnavailable(Exception):
    """Storage is not configured, or S3 failed."""


class ObjectMissing(Exception):
    pass


class SourceChanged(Exception):
    """A conditional copy was refused: the source is no longer the object that was read."""


@dataclass
class ObjectRead:
    """One GET of an object: its ETag and its bytes, from the same response, so the
    ETag identifies exactly the bytes that were read."""

    etag: str
    chunks: Iterator[bytes]


def _wrap(exc: Exception) -> StorageUnavailable:
    if isinstance(exc, ClientError):
        return StorageUnavailable(f"ClientError {exc.response.get('Error', {}).get('Code', '')}")
    return StorageUnavailable(type(exc).__name__)


class S3Storage:
    def __init__(self, bucket: str, region: str, endpoint_url: str | None, sse: str, kms_key: str):
        self.bucket = bucket
        self._sse = {"ServerSideEncryption": sse}
        if sse == "aws:kms":
            self._sse["SSEKMSKeyId"] = kms_key
        self.client = boto3.client(
            "s3",
            region_name=region,
            endpoint_url=endpoint_url,
            config=Config(
                signature_version="s3v4",
                connect_timeout=5,
                read_timeout=30,
                retries={"max_attempts": 3, "mode": "standard"},
                s3={"addressing_style": "path" if endpoint_url else "auto"},
            ),
        )

    def put(self, key: str, data: bytes) -> None:
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=key,
                Body=data,
                ContentType="application/octet-stream",
                **self._sse,
            )
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc

    def exists(self, key: str) -> bool:
        try:
            self.client.head_object(Bucket=self.bucket, Key=key)
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey", "NotFound"):
                return False
            raise _wrap(exc) from exc
        except BotoCoreError as exc:
            raise _wrap(exc) from exc
        return True

    def read(self, key: str, chunk_size: int) -> ObjectRead:
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey"):
                raise ObjectMissing(key) from exc
            raise _wrap(exc) from exc
        except BotoCoreError as exc:
            raise _wrap(exc) from exc
        return ObjectRead(
            etag=response["ETag"],
            chunks=self._stream(response["Body"], chunk_size),
        )

    @staticmethod
    def _stream(body, chunk_size: int) -> Iterator[bytes]:
        try:
            yield from body.iter_chunks(chunk_size)
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc
        finally:
            body.close()

    def iter_chunks(self, key: str, chunk_size: int) -> Iterator[bytes]:
        yield from self.read(key, chunk_size).chunks

    def copy(self, source: str, destination: str, *, etag: str) -> None:
        """Copy the source only while it is still the object that was read: S3 checks
        ``CopySourceIfMatch`` against the source's current ETag and refuses the copy
        (412) if it changed. A refused condition raises ``SourceChanged``; nothing is
        written."""
        try:
            self.client.copy_object(
                Bucket=self.bucket,
                Key=destination,
                CopySource={"Bucket": self.bucket, "Key": source},
                CopySourceIfMatch=etag,
                ContentType="application/octet-stream",
                MetadataDirective="REPLACE",
                **self._sse,
            )
        except ClientError as exc:
            error = exc.response.get("Error", {}).get("Code")
            status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
            if error in ("PreconditionFailed", "412") or status == 412:
                raise SourceChanged(source) from exc
            if error in ("NoSuchKey", "404"):
                raise SourceChanged(source) from exc
            raise _wrap(exc) from exc
        except BotoCoreError as exc:
            raise _wrap(exc) from exc

    def delete(self, key: str) -> None:
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc

    def list_objects(self, prefix: str) -> Iterator[tuple[str, datetime]]:
        """Yield ``(key, last_modified)`` for every object under ``prefix``, page by page.
        Used only by the orphan reconciliation sweep."""
        token = None
        while True:
            params = {"Bucket": self.bucket, "Prefix": prefix, "MaxKeys": 1000}
            if token:
                params["ContinuationToken"] = token
            try:
                page = self.client.list_objects_v2(**params)
            except (BotoCoreError, ClientError) as exc:
                raise _wrap(exc) from exc
            for item in page.get("Contents", []):
                yield item["Key"], item["LastModified"]
            if not page.get("IsTruncated"):
                return
            token = page.get("NextContinuationToken")

    def presign_clean(self, key: str, filename: str, content_type: str, seconds: int) -> str:
        if not key.startswith(CLEAN_PREFIX):
            raise ValueError("Only clean objects can be presigned.")
        disposition = f"attachment; filename*=UTF-8''{quote(filename, safe='')}"
        try:
            return self.client.generate_presigned_url(
                "get_object",
                Params={
                    "Bucket": self.bucket,
                    "Key": key,
                    "ResponseContentType": content_type,
                    "ResponseContentDisposition": disposition,
                },
                ExpiresIn=seconds,
            )
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc


def get_storage() -> S3Storage:
    if not settings.S3_BUCKET:
        raise StorageUnavailable("not_configured")
    return S3Storage(
        settings.S3_BUCKET,
        settings.S3_REGION,
        settings.S3_ENDPOINT_URL,
        settings.S3_SSE,
        settings.S3_KMS_KEY_ID,
    )
