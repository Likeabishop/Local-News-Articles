# app/signals.py

from django.db.models.signals import post_save
from django.dispatch import receiver
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync # To call async channel layer methods from sync signal handlers
import sys

# Assuming your models and serializers are in the current app's 'models.py' and 'serializers.py'
from .models import Message, NewsArticle, UserResponse
from .serializers import MessageSerializer, NewsArticleSerializer, UserResponseSerializer

# Define the group name. This MUST match the group name used in your consumer.py
GROUP_NAME = "live_updates"

@receiver(post_save, sender=Message)
def broadcast_new_message(sender, instance, created, **kwargs):
    """
    Signal handler to broadcast a new message or an update to a message
    when a Message instance is saved.
    """
    # We are interested in broadcasting only when a new message is created.
    # If you also want to broadcast updates to existing messages, you can modify this condition
    # or handle 'created is False' in an 'else' block.
    if created:
        # Get the default channel layer instance
        channel_layer = get_channel_layer()

        # Serialize the Message instance to prepare it for sending as JSON
        # This uses the MessageSerializer you've defined in serializers.py
        serialized_data = MessageSerializer(instance).data

        # Send a message to the group.
        # The 'type' key in the dictionary corresponds to a method name in your consumer
        # that will handle this message (e.g., 'broadcast_update').
        async_to_sync(channel_layer.group_send)(
            GROUP_NAME,  # The name of the group to send to
            {
                "type": "broadcast.update",       # Corresponds to `broadcast_update` method in consumer
                "message_event_type": "new_message", # Custom field to help client identify the update type
                "payload": serialized_data,       # The actual data to send
            }
        )
        # If you wanted to log this, you could add:
        # print(f"Sent new message broadcast for message ID: {instance.message_id}")

@receiver(post_save, sender=UserResponse)
def broadcast_new_user_response(sender, instance, created, **kwargs):
    """
    Signal handler to broadcast a new user response or an update to a user response
    when a UserResponse instance is saved.
    """
    # We are interested in broadcasting only when a new user response is created.
    if created:
        # Get the default channel layer instance
        channel_layer = get_channel_layer()

        # Serialize the UserResponse instance
        # This uses the UserResponseSerializer you've defined in serializers.py
        serialized_data = UserResponseSerializer(instance).data

        # Send a message to the group
        async_to_sync(channel_layer.group_send)(
            GROUP_NAME,  # The name of the group to send to
            {
                "type": "broadcast.update",         # Corresponds to `broadcast_update` method in consumer
                "message_event_type": "new_user_response", # Custom field for client
                "payload": serialized_data,         # The actual data to send
            }
        )
        # Optional logging:
        # print(f"Sent new user response broadcast for response ID: {instance.response_id}")

@receiver(post_save, sender=NewsArticle)
def broadcast_new_news_article(sender, instance, created, **kwargs):
    """
    Signal handler to broadcast a new news article creation.
    """
    if not created:
        return

    try:
        channel_layer = get_channel_layer()
        article_data = NewsArticleSerializer(instance).data
        message_id = instance.message_id

        # 1. Send to message-specific group
        message_group = f"message_{message_id}"
        
        async_to_sync(channel_layer.group_send)(
            message_group,
            {
                "type": "news_article_created",
                "content": {
                    "article": article_data,
                    "message": f"New article for message {message_id}"
                }
            }
        )

        # 2. Send personal notification to message owner
        if hasattr(instance.message, 'neighbour') and hasattr(instance.message.neighbour, 'user'):
            neighbour_user_id = str(instance.message.neighbour.user.user_id)
            print("neighbour_user_id:", neighbour_user_id)
            neighbour_group = f"notifications_user_{neighbour_user_id}"
            print(f"Sending to user group: {neighbour_group}")
            print(f"str(instance.article_id): {str(instance.article_id)}")
            
            async_to_sync(channel_layer.group_send)(
                neighbour_group,
                {
                    "type": "personal_notification",
                    "content": {
                        "title": "New Article Created",
                        "article_id": str(instance.article_id),
                        "message": article_data.get("title", "New article published")
                    }
                }
            )
        else:
            print("Warning: Could not find message owner for notification")

    except Exception as e:
        print(f"Error in broadcast_new_news_article: {str(e)}")
        raise  # Re-raise if you want to see the error in console
# Note: Make sure these signals are registered when Django starts.
# This is typically done by importing this 'signals' module in your app's 'apps.py' file
# within the ready() method of your AppConfig class.
# Example (in app/apps.py):
#
# from django.apps import AppConfig
#
# class YourAppConfig(AppConfig): # Replace YourAppConfig with your actual app's config name
#     default_auto_field = 'django.db.models.BigAutoField'
#     name = 'app' # Replace 'app' with your actual app's name
#
#     def ready(self):
#         import app.signals  # Import signals to connect them
# signals.py
from django.db.models.signals import post_save, post_delete, pre_save
from django.dispatch import receiver
from django.contrib.auth.signals import user_logged_in, user_logged_out
from django.contrib.contenttypes.models import ContentType
from .models import AuditLog, User
import inspect

@receiver(post_delete)
def log_delete(sender, instance, **kwargs):
    if sender.__name__ in ['AuditLog', 'LogEntry']:
        return
        
    request = None
    for frame_record in inspect.stack():
        if frame_record[3] == 'get_response':
            request = frame_record[0].f_locals['request']
            break
    
    user = request.user if request and hasattr(request, 'user') else None
    
    AuditLog.objects.create(
        user=user,
        action='DELETE',
        content_type=ContentType.objects.get_for_model(sender),
        object_id=str(instance.pk),
        details=f"{sender.__name__} {instance.pk} was deleted",
        ip_address=request.META.get('REMOTE_ADDR') if request else None
    )

@receiver(user_logged_in)
def log_user_login(sender, request, user, **kwargs):
    AuditLog.objects.create(
        user=user,
        action='LOGIN',
        details="User logged in",
        ip_address=request.META.get('REMOTE_ADDR')
    )

@receiver(user_logged_out)
def log_user_logout(sender, request, user, **kwargs):
    AuditLog.objects.create(
        user=user,
        action='LOGOUT',
        details="User logged out",
        ip_address=request.META.get('REMOTE_ADDR')
    )
    
if 'makemigrations' not in sys.argv and 'migrate' not in sys.argv:
    from django.db.models.signals import post_save
    from django.dispatch import receiver
    from .models import AuditLog

    @receiver(post_save)
    def log_create_update(sender, instance, created, **kwargs):
        if sender.__name__ in ['AuditLog', 'LogEntry']:
            return
        try:
            request = None
            for frame in inspect.stack():
                if frame.function == 'get_response':
                    request = frame.frame.f_locals.get('request')
                    break
            user = getattr(request, 'user', None)
            AuditLog.objects.create(
                user=user,
                action='CREATE' if created else 'UPDATE',
                content_object=instance,
                details=f"{sender.__name__} {instance.pk} was {'created' if created else 'updated'}",
                ip_address=request.META.get('REMOTE_ADDR') if request else None
            )
        except Exception as e:
            print(f"AuditLog error: {e}")
