from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import UntypedToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import close_old_connections
from asgiref.sync import sync_to_async  # Import this

class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        close_old_connections()  # Move this to the beginning
        query_string = parse_qs(scope["query_string"].decode())
        token = query_string.get("token", [None])[0]

        if token:
            try:
                print(f"Attempting to validate token: {token[:20]}...")
                validated_token = await sync_to_async(JWTAuthentication().get_validated_token)(token)
                user = await sync_to_async(JWTAuthentication().get_user)(validated_token)
                scope["user"] = user
                print(f"Authenticated user: {user.user_id} (is_authenticated: {user.is_authenticated})")
            except Exception as e:
                print(f"JWT authentication failed: {str(e)}")
                scope["user"] = AnonymousUser()
                print(f"Set anonymous user: {scope['user']}")
        else:
            print("No token provided in WebSocket connection")
            scope["user"] = AnonymousUser()
            print(f"Set anonymous user: {scope['user']}")

        return await super().__call__(scope, receive, send)