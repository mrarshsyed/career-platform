"""Private S3 adapter (docs/package-2b/PRIVATE_STORAGE.md).

Objects are private, server-side encrypted and stored as application/octet-stream
under ``quarantine/<id>`` or ``clean/<id>``. The only URL ever issued is a short-lived
presigned GET for a ``clean/`` object. AWS credentials come from boto3's standard
chain and are never read into settings.
"""

from __future__ import annotations

from collections.abc import Iterator
from urllib.parse import quote

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings

CLEAN_PREFIX = "clean/"


class StorageUnavailable(Exception):
    """Storage is not configured, or S3 failed."""


class ObjectMissing(Exception):
    pass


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

    def iter_chunks(self, key: str, chunk_size: int) -> Iterator[bytes]:
        try:
            body = self.client.get_object(Bucket=self.bucket, Key=key)["Body"]
        except ClientError as exc:
            if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey"):
                raise ObjectMissing(key) from exc
            raise _wrap(exc) from exc
        except BotoCoreError as exc:
            raise _wrap(exc) from exc
        try:
            yield from body.iter_chunks(chunk_size)
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc
        finally:
            body.close()

    def copy(self, source: str, destination: str) -> None:
        try:
            self.client.copy_object(
                Bucket=self.bucket,
                Key=destination,
                CopySource={"Bucket": self.bucket, "Key": source},
                ContentType="application/octet-stream",
                MetadataDirective="REPLACE",
                **self._sse,
            )
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc

    def delete(self, key: str) -> None:
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
        except (BotoCoreError, ClientError) as exc:
            raise _wrap(exc) from exc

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
