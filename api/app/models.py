from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager, AbstractBaseUser, PermissionsMixin
from django .db.models.signals import post_save
import uuid
from django.contrib.contenttypes.models import ContentType
from django.contrib.contenttypes.fields import GenericForeignKey

from django.conf import settings
    
    
class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)

        return self.create_user(email, password, **extra_fields)

class PasswordResetOTP(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    def __str__(self):
        return f"OTP for {self.user.email}"
    
class User(AbstractBaseUser, PermissionsMixin):
    user_id = models.CharField(primary_key=True, default=uuid.uuid4, editable=False, max_length=36)
    first_name = models.CharField(max_length=100, blank=False, null=False)
    last_name = models.CharField(max_length=100, blank=False, null=False)
    email = models.EmailField(unique=True)
    role_choices = [('Journalist', 'Journalist'), ('Neighbour', 'Neighbour'), ('Admin', 'Admin')]
    role = models.CharField(max_length=10, choices=role_choices)
    created_date = models.DateTimeField(auto_now_add=True)

    
    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email
    
    class Meta:
        db_table = "user"


class Admin(models.Model):
    admin_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField("User", on_delete=models.CASCADE, db_column='user_id')
    created_by = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL,
        related_name="created_admins",
        db_column="created_by"
    )
    
    class Meta:
        db_table = "admin"

class Neighbour(models.Model):
    neighbour_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField("User", on_delete=models.CASCADE, db_column='user_id')
    address = models.CharField(max_length=255, null=True, blank=True)
    identification_number = models.CharField(max_length=13, null=True, blank=True, unique=True)
    language_choices = [
        ('en', 'English'),
        ('xh', 'Xhosa'),
        ('zu', 'Zulu'),
        ('af', 'Afrikaans')
    ]
    language = models.CharField(max_length=5, choices=language_choices, default='en')
    profilePicture = models.BinaryField(null=True, blank=True)
    phone_number = models.IntegerField(null=True, blank=True)
    
    class Meta:
        db_table = "neighbour"

class Journalist(models.Model):
    journalist_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField("User", on_delete=models.CASCADE, db_column='user_id')
    admin = models.ForeignKey("Admin", on_delete=models.CASCADE, db_column='admin_id')
    phone_number = models.IntegerField(null=True, blank=True)
    profilePicture = models.BinaryField(null=True, blank=True)
    class Meta:
        db_table = "journalist"

class Message(models.Model):
    message_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    neighbour = models.ForeignKey("Neighbour", on_delete=models.CASCADE)
    journalist = models.ForeignKey("Journalist", on_delete=models.CASCADE, null=True, blank=True, related_name='messages')
    created_date = models.DateTimeField(auto_now_add=True)
    longitude = models.FloatField()
    latitude = models.FloatField()
    content = models.CharField(max_length=500, null=True, blank=True)
    status_choices = [('Unverified', 'Unverified'), ('Pending', 'Pending'), ('Verified', 'Verified')]
    status = models.CharField(max_length=10, choices=status_choices, default='Unverified')
    
    class Meta:
        db_table = "message"

class UserResponse(models.Model):
    response_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    neighbour = models.ForeignKey("Neighbour", on_delete=models.CASCADE)
    message = models.ForeignKey("Message", on_delete=models.CASCADE)
    created_date = models.DateTimeField(auto_now_add=True)
    longitude = models.FloatField()
    latitude = models.FloatField()
    content = models.CharField(max_length=500, null=True, blank=True)
    status_choices = [('Unverified', 'Unverified'), ('Pending', 'Pending'), ('Verified', 'Verified')]
    status = models.CharField(max_length=10, choices=status_choices, default='Unverified')
    
    class Meta:
        db_table = "response"
        
class NewsArticleImage(models.Model):
    image_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    article = models.ForeignKey("NewsArticle", related_name="images", on_delete=models.CASCADE)
    image = models.BinaryField(null=False, blank=False)
    created_date = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "news_article_image"
        ordering = ['created_date']

class NewsArticle(models.Model):
    article_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    journalist = models.ForeignKey("Journalist", on_delete=models.CASCADE, db_column='journalist_id')
    message = models.ForeignKey("Message", on_delete=models.CASCADE, db_column='message_id')
    title = models.CharField(max_length=100, null=True, blank=True)
    content = models.TextField(max_length=500, null=False, blank=False)  # Changed to TextField for longer content
    created_date = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "news_article"
        ordering = ['-created_date']

    def __str__(self):
        return f"News Article by {self.journalist.user.email} on {self.created_date}"
    
class AuditLog(models.Model):
    ACTION_CHOICES = [
        ('CREATE', 'Create'),
        ('UPDATE', 'Update'),
        ('DELETE', 'Delete'),
        ('LOGIN', 'Login'),
        ('LOGOUT', 'Logout'),
        ('OTHER', 'Other'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=10, choices=ACTION_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    details = models.TextField(blank=True)
    
    # For tracking changes to specific models
    content_type = models.ForeignKey(ContentType, on_delete=models.SET_NULL, null=True)
    object_id = models.CharField(max_length=36, null=True, blank=True)  # Matches your UUID fields
    content_object = GenericForeignKey('content_type', 'object_id')
    
    class Meta:
        ordering = ['-timestamp']
        db_table = "audit_log"
        
    def __str__(self):
        return f"{self.get_action_display()} by {self.user.email if self.user else 'System'} at {self.timestamp}"
