from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path("posts/", consumers.PostConsumer.as_asgi()),
    path("articles/<message_id>/", consumers.MessageConsumer.as_asgi()),
    path("notifications/<uuid:user_id>/", consumers.PersonalNotificationConsumer.as_asgi()),
]
