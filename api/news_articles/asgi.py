import os
import django # Import Django
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'news_articles.settings')

# Initialize Django's settings and populate the app registry.
# This MUST be done before importing any of your app's modules that depend on settings.
# Calling get_asgi_application() here will also run django.setup().
django_asgi_app = get_asgi_application()

# Now that Django is set up, you can safely import your app's routing.
from news_articles.middleware import JWTAuthMiddleware
import app.routing  # Make sure 'app' is the correct name of your Django app

application = ProtocolTypeRouter({
    "http": django_asgi_app,  # Use the initialized Django ASGI app
    "websocket": JWTAuthMiddleware(
        URLRouter(
            app.routing.websocket_urlpatterns
        )
    ),
})