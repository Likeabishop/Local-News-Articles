from app.models import User
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework import serializers
from rest_framework import serializers
from .models import Admin, Journalist, Neighbour, Message, NewsArticle, NewsArticleImage, UserResponse
import base64

class AdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Admin
        fields = '__all__'  # or explicitly list the fields

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('user_id', 'first_name', 'last_name', 'email', 'password', 'role')
        extra_kwargs = {
            'user_id': {'read_only': True},
            'password': {'write_only': True, 'required': False}
        }
    

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        print(f"Password received: {password}")
        # Update all other fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        # Update password only if it's not None and not empty
        if password is not None and password.strip() != "":
            instance.set_password(password)  # Hash the password
            
        instance.save()
        return instance


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        token['first_name'] = user.first_name
        token['last_name'] = user.last_name
        token['email'] = user.email
        token['password'] = user.password
        token['role'] = user.role
        # ...
        return token


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ('user_id', 'first_name', 'last_name', 'email', 'password', 'role')
        extra_kwargs = {'user_id': {'read_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            role=validated_data['role'],
        )
        
        if user.role == 'Admin':
            user.is_staff = True
            user.is_superuser = True

        user.set_password(validated_data['password'])
        user.save()

        return user
    
class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message  # Use string reference
        fields = '__all__'

class UserResponseSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserResponse
        fields = '__all__'  # Ensure all fields are included
        
        
class NeighbourSerializer(serializers.ModelSerializer):
    # Handle profilePicture as base64 for safe transfer
    profilePicture = serializers.SerializerMethodField()
    profilePictureUpload = serializers.ImageField(write_only=True, required=False)
    class Meta:
        model = Neighbour
        fields = '__all__'
        
    def get_profilePicture(self, obj):
        if obj.profilePicture:
            return base64.b64encode(obj.profilePicture).decode('utf-8') if obj.profilePicture else None


    def update(self, instance, validated_data):
        if 'profilePictureUpload' in self.initial_data:
            image_file = self.initial_data['profilePictureUpload']
            instance.profilePicture = image_file.read()
        return super().update(instance, validated_data)

    def create(self, validated_data):
        if 'profilePictureUpload' in self.initial_data:
            image_file = self.initial_data['profilePictureUpload']
            validated_data['profilePicture'] = image_file.read()
        return super().create(validated_data)
        
class JournalistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Journalist
        fields = '__all__'

        
class NewsArticleImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsArticleImage
        fields = ['image_id', 'image', 'created_date']
        read_only_fields = ['image_id', 'created_date']

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Convert binary image to base64 for API response
        representation['image'] = base64.b64encode(instance.image).decode('utf-8') if instance.image else None
        return representation

class NewsArticleSerializer(serializers.ModelSerializer):
    images = NewsArticleImageSerializer(many=True, read_only=True)
    uploaded_images = serializers.ListField(
        child=serializers.ImageField(max_length=100000, allow_empty_file=False, use_url=False),
        write_only=True,
        required=False
    )

    class Meta:
        model = NewsArticle
        fields = ['article_id', 'journalist', 'message', 'title', 'content', 'created_date', 'images', 'uploaded_images']
        read_only_fields = ['article_id', 'created_date']

    def create(self, validated_data):
        uploaded_images = validated_data.pop('uploaded_images', [])
        article = NewsArticle.objects.create(**validated_data)
        
        for image in uploaded_images:
            NewsArticleImage.objects.create(
                article=article,
                image=image.read()
            )
        
        return article
    
from .models import AuditLog

class AuditLogSerializer(serializers.ModelSerializer):
    user = serializers.SerializerMethodField()
    content_type = serializers.SerializerMethodField()
    object_id = serializers.SerializerMethodField()
    
    class Meta:
        model = AuditLog
        fields = ['id', 'user', 'action', 'timestamp', 'ip_address', 'details', 
                 'content_type', 'object_id']
    
    def get_user(self, obj):
        return obj.user.email if obj.user else 'System'
    
    def get_content_type(self, obj):
        return obj.content_type.model if obj.content_type else None
    
    def get_object_id(self, obj):
        return obj.object_id