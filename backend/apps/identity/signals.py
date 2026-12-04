from django.contrib.auth.signals import user_logged_in, user_logged_out
from django.dispatch import receiver

from .models import UserSession
from .sessions import register


@receiver(user_logged_in)
def _register_session(sender, request, user, **kwargs):
    register(user, request.session.session_key)


@receiver(user_logged_out)
def _forget_session(sender, request, user, **kwargs):
    if request.session.session_key:
        UserSession.objects.filter(session_key=request.session.session_key).delete()
