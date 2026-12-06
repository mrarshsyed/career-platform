"""Startup environment validation."""

from __future__ import annotations

from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

from config.env import DEV_SECRET_KEY, load_settings

DEPLOYED = {
    "DJANGO_ENV": "production",
    "DJANGO_SECRET_KEY": "k" * 64,
    "DJANGO_ALLOWED_HOSTS": "app.example.test",
    "DJANGO_CSRF_TRUSTED_ORIGINS": "https://app.example.test",
    "FRONTEND_BASE_URL": "https://app.example.test",
    "POSTGRES_DB": "cp",
    "POSTGRES_USER": "cp",
    "POSTGRES_HOST": "db",
    "EMAIL_HOST": "smtp.example.test",
    "DEFAULT_FROM_EMAIL": "no-reply@example.test",
    "REDIS_URL": "rediss://cache.internal.example.test:6379/0",
}


class EnvValidationTests(SimpleTestCase):
    def assertInvalid(self, env, fragment):
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings(env)
        self.assertIn(fragment, str(ctx.exception))

    def test_environment_must_be_known(self):
        self.assertInvalid({}, "DJANGO_ENV must be one of")
        self.assertInvalid({"DJANGO_ENV": "prod"}, "DJANGO_ENV must be one of")

    def test_valid_production(self):
        settings = load_settings(DEPLOYED)
        self.assertTrue(settings.is_deployed)
        self.assertFalse(settings.debug)

    def test_staging_has_same_rules(self):
        self.assertTrue(load_settings({**DEPLOYED, "DJANGO_ENV": "staging"}).is_deployed)
        self.assertInvalid(
            {**DEPLOYED, "DJANGO_ENV": "staging", "DJANGO_SECRET_KEY": ""},
            "DJANGO_SECRET_KEY is required",
        )

    def test_secret_key_rules(self):
        self.assertInvalid({**DEPLOYED, "DJANGO_SECRET_KEY": ""}, "DJANGO_SECRET_KEY is required")
        self.assertInvalid({**DEPLOYED, "DJANGO_SECRET_KEY": "short"}, "at least 50")
        self.assertInvalid({**DEPLOYED, "DJANGO_SECRET_KEY": DEV_SECRET_KEY}, "at least 50")

    def test_debug_only_in_development(self):
        self.assertInvalid({**DEPLOYED, "DJANGO_DEBUG": "true"}, "DJANGO_DEBUG")
        self.assertInvalid({"DJANGO_ENV": "test", "DJANGO_DEBUG": "1"}, "DJANGO_DEBUG")
        dev = {
            "DJANGO_ENV": "development",
            "DJANGO_DEBUG": "true",
            "POSTGRES_DB": "d",
            "POSTGRES_USER": "u",
            "POSTGRES_HOST": "h",
        }
        self.assertTrue(load_settings(dev).debug)

    def test_hosts_origins_and_https(self):
        self.assertInvalid({**DEPLOYED, "DJANGO_ALLOWED_HOSTS": ""}, "DJANGO_ALLOWED_HOSTS")
        self.assertInvalid(
            {**DEPLOYED, "DJANGO_CSRF_TRUSTED_ORIGINS": "http://app.example.test"}, "https origins"
        )
        self.assertInvalid(
            {**DEPLOYED, "FRONTEND_BASE_URL": "http://app.example.test"}, "FRONTEND_BASE_URL"
        )

    def test_database_and_email_required(self):
        self.assertInvalid({**DEPLOYED, "POSTGRES_HOST": ""}, "POSTGRES_HOST")
        self.assertInvalid({"DJANGO_ENV": "development"}, "PostgreSQL settings missing")
        self.assertInvalid({**DEPLOYED, "EMAIL_HOST": ""}, "EMAIL_HOST")

    def test_redis_required_when_deployed(self):
        self.assertInvalid({**DEPLOYED, "REDIS_URL": ""}, "REDIS_URL is required")
        self.assertInvalid({**DEPLOYED, "REDIS_URL": "http://cache:6379"}, "redis:// or rediss://")
        self.assertEqual(
            load_settings({"DJANGO_ENV": "test"}).redis_url, "redis://127.0.0.1:6379/0"
        )

    def test_storage_and_scanner_settings(self):
        self.assertEqual(load_settings(DEPLOYED).s3_bucket, "")  # optional: fails closed
        self.assertInvalid({**DEPLOYED, "S3_BUCKET": "b"}, "S3_REGION is required")
        self.assertInvalid(
            {**DEPLOYED, "S3_ENDPOINT_URL": "http://s3.internal.example.test"}, "S3_ENDPOINT_URL"
        )
        dev = {"DJANGO_ENV": "test", "S3_ENDPOINT_URL": "http://127.0.0.1:9000"}
        self.assertEqual(load_settings(dev).s3_endpoint_url, "http://127.0.0.1:9000")
        self.assertInvalid({**DEPLOYED, "S3_SSE": "none"}, "S3_SSE")
        self.assertInvalid({**DEPLOYED, "S3_SSE": "aws:kms"}, "S3_KMS_KEY_ID")
        self.assertInvalid({**DEPLOYED, "CLAMAV_PORT": "99999"}, "CLAMAV_PORT")

    def test_ai_gateway_settings(self):
        settings = load_settings(DEPLOYED)
        self.assertEqual((settings.ai_provider, settings.ai_gateway_enabled), ("disabled", False))
        self.assertInvalid({**DEPLOYED, "AI_PROVIDER": "openai"}, "AI_PROVIDER must be")
        self.assertInvalid({**DEPLOYED, "AI_PROVIDER": "test"}, "AI_PROVIDER=test is not allowed")
        self.assertEqual(
            load_settings({"DJANGO_ENV": "test", "AI_PROVIDER": "test"}).ai_provider, "test"
        )
        self.assertInvalid({**DEPLOYED, "AI_PROVIDER": "kimi"}, "AI_KIMI_MODEL and AI_KIMI_API_KEY")
        kimi = {**DEPLOYED, "AI_PROVIDER": "kimi", "AI_KIMI_MODEL": "m", "AI_KIMI_API_KEY": "k"}
        self.assertEqual(load_settings(kimi).ai_kimi_base_url, "https://api.moonshot.ai/v1")
        self.assertInvalid({**kimi, "AI_KIMI_BASE_URL": "http://api.example.test/v1"}, "https://")
        secret = "sk-synthetic-value-that-must-never-appear"
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings({**kimi, "AI_KIMI_API_KEY": secret, "AI_KIMI_BASE_URL": "http://x"})
        self.assertNotIn(secret, str(ctx.exception))

    def test_integers(self):
        self.assertInvalid({**DEPLOYED, "TRUSTED_PROXY_COUNT": "-1"}, "TRUSTED_PROXY_COUNT")
        self.assertInvalid({**DEPLOYED, "EMAIL_PORT": "x"}, "EMAIL_PORT")

    def test_reports_every_problem(self):
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings({"DJANGO_ENV": "production"})
        message = str(ctx.exception)
        for fragment in (
            "DJANGO_SECRET_KEY",
            "DJANGO_ALLOWED_HOSTS",
            "FRONTEND_BASE_URL",
            "PostgreSQL",
            "EMAIL_HOST",
        ):
            self.assertIn(fragment, message)

    def test_test_environment_defaults(self):
        settings = load_settings({"DJANGO_ENV": "test"})
        self.assertEqual(settings.secret_key, DEV_SECRET_KEY)
        self.assertFalse(settings.is_deployed)


class RegistrationSwitchTests(SimpleTestCase):
    """Owner decision: public registration is closed by default in staging and production."""

    def test_closed_by_default_when_deployed(self):
        self.assertFalse(load_settings(DEPLOYED).public_registration_enabled)
        staging = {**DEPLOYED, "DJANGO_ENV": "staging"}
        self.assertFalse(load_settings(staging).public_registration_enabled)

    def test_open_by_default_in_development_and_test(self):
        for environment in ("development", "test"):
            env = {"DJANGO_ENV": environment, "POSTGRES_DB": "d", "POSTGRES_USER": "u"}
            env["POSTGRES_HOST"] = "h"
            self.assertTrue(load_settings(env).public_registration_enabled, environment)

    def test_explicit_values(self):
        opened = {**DEPLOYED, "PUBLIC_REGISTRATION_ENABLED": "true"}
        self.assertTrue(load_settings(opened).public_registration_enabled)
        closed = {"DJANGO_ENV": "test", "PUBLIC_REGISTRATION_ENABLED": "false"}
        self.assertFalse(load_settings(closed).public_registration_enabled)
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings({**DEPLOYED, "PUBLIC_REGISTRATION_ENABLED": "maybe"})
        self.assertIn("PUBLIC_REGISTRATION_ENABLED must be true or false", str(ctx.exception))


class PublicJobsSwitchTests(SimpleTestCase):
    """Launch preparation: anonymous job browsing is off by default when deployed."""

    def test_off_by_default_when_deployed(self):
        self.assertFalse(load_settings(DEPLOYED).public_jobs_enabled)
        staging = {**DEPLOYED, "DJANGO_ENV": "staging"}
        self.assertFalse(load_settings(staging).public_jobs_enabled)

    def test_on_by_default_in_development_and_test(self):
        for environment in ("development", "test"):
            env = {"DJANGO_ENV": environment, "POSTGRES_DB": "d", "POSTGRES_USER": "u"}
            env["POSTGRES_HOST"] = "h"
            self.assertTrue(load_settings(env).public_jobs_enabled, environment)

    def test_explicit_values(self):
        self.assertTrue(
            load_settings({**DEPLOYED, "PUBLIC_JOBS_ENABLED": "true"}).public_jobs_enabled
        )
        closed = {"DJANGO_ENV": "test", "PUBLIC_JOBS_ENABLED": "false"}
        self.assertFalse(load_settings(closed).public_jobs_enabled)
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings({**DEPLOYED, "PUBLIC_JOBS_ENABLED": "maybe"})
        self.assertIn("PUBLIC_JOBS_ENABLED must be true or false", str(ctx.exception))


class PublicEmployerRegistrationSwitchTests(SimpleTestCase):
    """LP-6: employer self-signup is off by default when deployed."""

    def test_off_by_default_when_deployed(self):
        self.assertFalse(load_settings(DEPLOYED).public_employer_registration_enabled)
        staging = {**DEPLOYED, "DJANGO_ENV": "staging"}
        self.assertFalse(load_settings(staging).public_employer_registration_enabled)

    def test_on_by_default_in_development_and_test(self):
        for environment in ("development", "test"):
            env = {"DJANGO_ENV": environment, "POSTGRES_DB": "d", "POSTGRES_USER": "u"}
            env["POSTGRES_HOST"] = "h"
            self.assertTrue(load_settings(env).public_employer_registration_enabled, environment)

    def test_explicit_values_and_independence(self):
        opened = {**DEPLOYED, "PUBLIC_EMPLOYER_REGISTRATION_ENABLED": "true"}
        settings = load_settings(opened)
        self.assertTrue(settings.public_employer_registration_enabled)
        self.assertFalse(settings.public_registration_enabled)
        closed = {"DJANGO_ENV": "test", "PUBLIC_EMPLOYER_REGISTRATION_ENABLED": "false"}
        self.assertFalse(load_settings(closed).public_employer_registration_enabled)
        with self.assertRaises(ImproperlyConfigured) as ctx:
            load_settings({**DEPLOYED, "PUBLIC_EMPLOYER_REGISTRATION_ENABLED": "maybe"})
        self.assertIn(
            "PUBLIC_EMPLOYER_REGISTRATION_ENABLED must be true or false", str(ctx.exception)
        )
