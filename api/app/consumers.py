# app/consumer.py
import uuid
from channels.generic.websocket import AsyncWebsocketConsumer
import json
from channels.db import database_sync_to_async # For DB operations if needed directly in consumer
from .models import Message, UserResponse # If you plan to create/modify from consumer
from .serializers import MessageSerializer, UserResponseSerializer # For serializing data to send

GROUP_NAME = "live_updates" # Define a group name

def convert_uuids_to_str(data):
        """
        Recursively convert UUID objects to strings in a dict.
        """
        if isinstance(data, dict):
            return {k: convert_uuids_to_str(v) for k, v in data.items()}
        elif isinstance(data, list):
            return [convert_uuids_to_str(item) for item in data]
        elif isinstance(data, uuid.UUID):
            return str(data)
        return data

class PostConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user") # Get user from AuthMiddlewareStack

        # Reject connection if user is not authenticated (optional, but good practice)
        # if not self.user or not self.user.is_authenticated:
        #     await self.close()
        #     return

        # Add user to the 'live_updates' group
        await self.channel_layer.group_add(
            GROUP_NAME,
            self.channel_name
        )
        await self.accept()
        await self.send(text_data=json.dumps({
            "type": "connection_established",
            "message": "Connected to live updates."
        }))

    async def disconnect(self, close_code):
        # Remove user from the 'live_updates' group
        if hasattr(self, 'channel_layer') and self.channel_layer is not None: # Check if channel_layer exists
            await self.channel_layer.group_discard(
                GROUP_NAME,
                self.channel_name
            )

    async def receive(self, text_data):
        """
        Handles messages received directly from the WebSocket client.
        For now, we'll just echo it back, but you could extend this
        to allow clients to post data directly via WebSockets.
        If they do, you'd save to DB here and then broadcast.
        """
        data = json.loads(text_data)
        # Example: if client sends a message to be broadcasted
        # await self.channel_layer.group_send(
        #     GROUP_NAME,
        #     {
        #         "type": "broadcast.update", # This will call broadcast_update method
        #         "payload": data,
        #         "sender_channel_name": self.channel_name # To avoid sending back to sender if needed
        #     }
        # )
        await self.send(text_data=json.dumps({"response_to_your_message": data}))

    # Method to handle messages sent to the group (e.g., from Django signals)
    async def broadcast_update(self, event):
        """
        This method is called when a message is sent to the group.
        'event' will contain the data sent from the signal (or view).
        """
        try:
            print("Received event in consumer:", event)  # Add this
            payload = convert_uuids_to_str(event.get("payload", {}))
            message_event_type = event.get("message_event_type", "new_data") # e.g. "new_message", "new_response"

            # Send message to WebSocket client
            await self.send(text_data=json.dumps({
                "type": message_event_type,
                "data": payload
            }))
        except Exception as e:
            print("WebSocket error in broadcast_update:", e)
    # You can have more specific handlers if you send different "type" in group_send
    # For example, if your group_send from signals had "type": "new.message.broadcast"
    # async def new_message_broadcast(self, event):
    #     message_data = event["data"]
    #     await self.send(text_data=json.dumps({
    #         "type": "new_message", # Client uses this to identify the update
    #         "message": message_data
    #     }))
    

class MessageConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.message_id = self.scope['url_route']['kwargs']['message_id']
        self.group_name = f"message_{self.message_id}"
        
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def news_article_created(self, event):
        try:
            # Convert UUIDs to strings in the content
            content = convert_uuids_to_str(event["content"])
            await self.send(text_data=json.dumps(content))
        except Exception as e:
            print(f"Error in news_article_created: {e}")


# In your consumers.py
class PersonalNotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Get user ID from URL route
        self.user_id = self.scope["url_route"]["kwargs"]["user_id"]
        
        # User is already authenticated by the middleware
        user = self.scope.get('user')
        
        print(f"Connecting socket. Scope user id: {getattr(user, 'user_id', None)}, URL user_id: {self.user_id}")

       # Verify the authenticated user matches the requested user ID
        if not user.is_authenticated:
            print("User not authenticated")
            await self.close(code=4001)  # Unauthorized
            return
            
        print(f"Scope user_id: {repr(user.user_id)} (type: {type(user.user_id)})")
        print(f"URL user_id: {repr(self.user_id)} (type: {type(self.user_id)})")

            
        if str(user.user_id).strip() != str(self.user_id).strip():
            print(f"User ID mismatch: {user.user_id} != {self.user_id}")
            await self.close(code=4003)  # Forbidden
            return

        self.group_name = f"notifications_user_{self.user_id}"
        
        try:
            # Add to group before accepting
            await self.channel_layer.group_add(
                self.group_name,
                self.channel_name
            )
            await self.accept()
            print("WebSocket connection accepted")
        except Exception as e:
            print(f"Connection error: {e}")
            await self.close(code=4002) # Bad request

    async def personal_notification(self, event):
        print(f"[Consumer] Received personal_notification: {event}")
        try:
            content = convert_uuids_to_str(event.get("content", {}))
            await self.send(text_data=json.dumps({
                "type": "personal_notification",
                "data": content
            }))
        except Exception as e:
            print(f"Error in personal_notification: {e}")