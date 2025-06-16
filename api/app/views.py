import random
import uuid
from django.http import HttpResponse
from rest_framework import viewsets, generics, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.views import APIView
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import action
from datetime import datetime
from django.core.mail import EmailMultiAlternatives, BadHeaderError
from django.utils.html import strip_tags
from django.template.loader import render_to_string
from django.utils.crypto import get_random_string
from datetime import timedelta
from django.conf import settings


from .permissions import IsAdmin, IsJournalist, IsNeighbour
from news_articles.settings import GOOGLE_GEOCODE_API_KEY
from .models import Admin, Journalist, NewsArticle, PasswordResetOTP, User, Message, UserResponse, Neighbour
from .serializers import AdminSerializer, MessageSerializer, NewsArticleSerializer, UserResponseSerializer, UserSerializer, MyTokenObtainPairSerializer, RegisterSerializer, NeighbourSerializer, JournalistSerializer
from django.template.response import TemplateResponse
from django.contrib.admin.views.decorators import staff_member_required

import logging
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect, csrf_exempt
from django.utils.decorators import method_decorator
import speech_recognition as sr

from .utils import translate_text
import requests

from pydub import AudioSegment
from pydub.utils import which
import io
import traceback
from django.db.models import Count, Q, F, Value as V
from django.db.models.functions import Concat
from datetime import datetime, timedelta
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.template.loader import render_to_string
from django.core.mail import send_mail
# views.py
from rest_framework import viewsets, permissions
from .models import AuditLog
from .serializers import AuditLogSerializer
from django.contrib.contenttypes.models import ContentType
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .permissions import IsAdmin
from datetime import datetime, timedelta
from django.utils import timezone

# Set up the logger
logger = logging.getLogger(__name__)

@staff_member_required
def news_articles_report(request):
    from django.http import HttpResponse
    import csv

    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="lecturer_evaluation.csv"'

    writer = csv.writer(response)
    writer.writerow(['Lecturer Email', 'Total Articles', 'Verified Reports', 'Total Messages', 'Last Active'])

    lecturers = User.objects.filter(role='Journalist')
    for user in lecturers:
        verified = Message.objects.filter(journalist=user.journalist, status="Verified").count()
        total_articles = NewsArticle.objects.filter(journalist=user.journalist).count()
        total_messages = Message.objects.filter(journalist=user.journalist).count()
        last_active = Message.objects.filter(journalist=user.journalist).order_by('-created_at').first()
        writer.writerow([
            user.email,
            total_articles,
            verified,
            total_messages,
            last_active.created_at if last_active else 'N/A'
        ])

    return response

@staff_member_required
def download_report(request, format):
    # Dummy content for now
    content = "Report Content for Local News App"

    if format == 'excel':
        response = HttpResponse(content, content_type='application/vnd.ms-excel')
        response['Content-Disposition'] = 'attachment; filename="report.xls"'
    elif format == 'word':
        response = HttpResponse(content, content_type='application/msword')
        response['Content-Disposition'] = 'attachment; filename="report.doc"'
    elif format == 'pdf':
        response = HttpResponse(content, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="report.pdf"'
    else:
        return HttpResponse("Invalid format", status=400)
    
    return response

@api_view(['GET'])
@permission_classes([AllowAny])  # Or IsAuthenticated if you want to protect it
def check_admin_exists(request):
    exists = Admin.objects.exists()
    return Response({'admin_exists': exists}, status=status.HTTP_200_OK)

@method_decorator(csrf_protect, name='dispatch')
@method_decorator(ensure_csrf_cookie, name='dispatch')
class GetCSRFToken(APIView):
    permission_classes = (AllowAny, )
    
    def get(self, request, format=None):
        return Response({'success': 'CSRF cookie set'})
    

# New API endpoint to check if Neighbour exists
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_neighbour(request, user_id):
    try:
        # Fetch the Neighbour object by the user_id
        neighbour = Neighbour.objects.get(user_id=user_id)
        return Response({
            "message": "Neighbour exists",
            "neighbour_id": neighbour.neighbour_id,
            "address": neighbour.address
        }, status=status.HTTP_200_OK)
    except Neighbour.DoesNotExist:
        return Response({
            "message": "Neighbour not found"
        }, status=status.HTTP_404_NOT_FOUND)
        

@api_view(['GET'])
def getRoutes(request):
    routes = [
        '/api/token/',
        '/api/register/',
        '/api/token/refresh/'
    ]
    return Response(routes)

@api_view(['POST'])
def translate_view(request):
    """
    Translates provided text into the target language.
    Expects a JSON body with 'text' and 'target_language' fields.
    """
    text = request.data.get('text')
    target_language = request.data.get('target_language')
    
    if not text or not target_language:
        return Response({'error': 'Both "text" and "target_language" are required.'}, status=status.HTTP_400_BAD_REQUEST)

    translated_text = translate_text(text, target_language)

    return Response({'translated_text': translated_text}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])  # Adjust if you want public access
def get_location_from_coordinates(request):
    lat = request.GET.get('lat')
    lon = request.GET.get('lon')

    if not lat or not lon:
        return Response({"error": "Latitude and Longitude are required."}, status=400)

    try:
        # Check if lat and lon are valid numbers (floating point)
        lat = float(lat)
        lon = float(lon)
    except ValueError:
        return Response({"error": "Latitude and Longitude must be valid numbers."}, status=400)

   
    url = f"https://maps.googleapis.com/maps/api/geocode/json?latlng={lat},{lon}&key={GOOGLE_GEOCODE_API_KEY}"

    try:
        # Call Google Maps Geocoding API to get location data
        response = requests.get(url)
        
        # Check if the request was successful
        if response.status_code != 200:
            return Response({"error": "Failed to fetch location from Google Maps."}, status=500)

        data = response.json()

        if data.get('status') == 'OK' and 'results' in data:
            # Extract the city and suburb (from address components)
            for result in data['results']:
                address_components = result.get('address_components', [])
                city = None
                suburb = None
                
                # Look through address components to find city and suburb
                for component in address_components:
                    if 'locality' in component['types']:  # City
                        city = component['long_name']
                    if 'sublocality' in component['types']:  # Suburb
                        suburb = component['long_name']
                
                if city and suburb:
                    return Response({
                        "city": city,
                        "suburb": suburb
                    }, status=200)

            return Response({"error": "City and suburb not found in address components."}, status=404)
        else:
            return Response({"error": "Location not found from Google Maps."}, status=404)

    except Exception as e:
        logger.error(f"Error fetching location: {str(e)}")  # Log the error
        return Response({"error": f"Error fetching location: {str(e)}"}, status=500)


@api_view(['POST'])
@parser_classes([MultiPartParser])
def speech_to_text(request):
    audio_file = request.FILES.get("audio")
    language = request.POST.get("language", "en-ZA")  # Default to English (South Africa)

    if not audio_file:
        return Response({"error": "No audio file uploaded."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        from pydub import AudioSegment
        from pydub.utils import which

        AudioSegment.converter = which("ffmpeg")
        AudioSegment.ffprobe = which("ffprobe")

        # Convert to WAV
        sound = AudioSegment.from_file(audio_file)
        wav_io = io.BytesIO()
        sound.export(wav_io, format="wav")
        wav_io.seek(0)

        recognizer = sr.Recognizer()
        with sr.AudioFile(wav_io) as source:
            audio = recognizer.record(source)
            text = recognizer.recognize_google(audio, language=language)
            return Response({"text": text}, status=status.HTTP_200_OK)

    except Exception as e:
        print("Speech recognition error:", traceback.format_exc())
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def journalist_dashboard_stats(request):
    try:
        journalist = request.user.journalist
    except:
        return Response({"error": "Journalist profile not found"}, status=403)

    # Get date filters from query params
    year = request.GET.get("year")
    month = request.GET.get("month")
    day = request.GET.get("day")

    # Validate parameters
    try:
        year = int(year) if year else datetime.now().year
        month = int(month) if month else None
        day = int(day) if day else None
        
        # Create date range filters
        filters = {
            'journalist': journalist,
            'created_date__year': year
        }
        
        if month:
            filters['created_date__month'] = month
            if day:
                filters['created_date__day'] = day
    except ValueError:
        return Response({"error": "Invalid date parameters"}, status=400)

    # Get counts for posts reviewed by status
    status_counts = {
        'Verified': Message.objects.filter(
            **filters,
            status='Verified'
        ).count(),
        'Unverified': Message.objects.filter(
            **filters,
            status='Unverified'
        ).count(),
        'Pending': Message.objects.filter(
            **filters,
            status='Pending'
        ).count()
    }

    # Get total posts reviewed
    total_posts_reviewed = sum(status_counts.values())

    # Get total articles created
    total_articles = NewsArticle.objects.filter(
        **filters
    ).count()

    return Response({
        'total_posts_reviewed': total_posts_reviewed,
        'total_articles': total_articles,
        'status_counts': status_counts
    })


def send_password_reset_email(user, otp):
    # Send email
    subject = "Your Password Reset OTP"
    html_message = render_to_string('password_reset_email.html', {
        'user': user,
        'otp': otp,
        'site_name': 'Local News Articles'
    })
    plain_message = strip_tags(html_message)

    email = EmailMultiAlternatives(
        subject=subject,
        body=plain_message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[user.email]
    )
    email.attach_alternative(html_message, "text/html")

    email.send(fail_silently=False)


@api_view(['POST'])
@permission_classes([AllowAny])
def request_password_reset(request):
    email = request.data.get('email')

    if not email:
        return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'error': 'User with this email does not exist'}, status=status.HTTP_404_NOT_FOUND)

    # Clean old OTPs
    PasswordResetOTP.objects.filter(user=user).delete()

    # Create new OTP
    otp = get_random_string(length=6, allowed_chars='0123456789')
    expires_at = timezone.now() + timezone.timedelta(minutes=15)

    PasswordResetOTP.objects.create(user=user, otp=otp, expires_at=expires_at)

    # Generate verification tokens
    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)

    # Send email
    try:
        send_password_reset_email(user, otp)
    except BadHeaderError:
        return Response({'error': 'Invalid email header'}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response({'error': f'Failed to send email: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({
        'message': 'OTP has been sent to your email',
        'uidb64': uidb64,
        'token': token,
        'expires_at': expires_at
    }, status=status.HTTP_200_OK)



@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request, uidb64, token):
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None
    
    if user is not None and default_token_generator.check_token(user, token):
        new_password = request.data.get('new_password')
        
        if not new_password:
            return Response({'error': 'New password is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new_password)
        user.save()
        return Response({'message': 'Password has been reset successfully'}, status=status.HTTP_200_OK)
    else:
        return Response({'error': 'Invalid reset link'}, status=status.HTTP_400_BAD_REQUEST)

def generate_and_save_otp(user):
    # Delete any existing OTPs
    PasswordResetOTP.objects.filter(user=user).delete()
    
    # Generate 6-digit OTP
    otp = str(random.randint(100000, 999999))
    
    # Save with 15-minute expiration
    PasswordResetOTP.objects.create(
        user=user,
        otp=otp,
        expires_at=timezone.now() + timedelta(minutes=15)
    )
    
    return otp

@api_view(['POST'])
@permission_classes([AllowAny])
def validate_otp(request):
    uidb64 = request.data.get('uidb64')
    token = request.data.get('token')
    otp = request.data.get('otp')
    
    print(f"\n--- OTP Validation Attempt ---")
    print(f"UID: {uidb64}")
    print(f"Token: {token}")
    print(f"OTP: {otp}")
    print(f"Current Time: {timezone.now()}\n")

    if not all([uidb64, token, otp]):
        return Response({'error': 'All fields are required'}, status=400)

    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        print(f"Decoded UID: {uid}")
        user = User.objects.get(pk=uid)
        print(f"Found User: {user.email}")
    except (TypeError, ValueError, OverflowError, User.DoesNotExist) as e:
        print(f"User lookup error: {str(e)}")
        return Response({'error': 'Invalid user'}, status=400)

    if not default_token_generator.check_token(user, token):
        print("Token validation failed")
        return Response({'error': 'Invalid token'}, status=400)
    
    # Check all OTPs for this user (for debugging)
    user_otps = PasswordResetOTP.objects.filter(user=user)
    print(f"All OTPs for user: {list(user_otps.values())}")
    
    try:
        otp_entry = PasswordResetOTP.objects.get(user=user, otp=otp)
        print(f"Found matching OTP: {otp_entry.otp}")
        print(f"OTP expires at: {otp_entry.expires_at}")
    except PasswordResetOTP.DoesNotExist:
        print("No matching OTP found in database")
        return Response({'error': 'Invalid OTP'}, status=400)

    if timezone.now() > otp_entry.expires_at:
        print(f"OTP expired! Current: {timezone.now()}, Expired at: {otp_entry.expires_at}")
        return Response({'error': 'OTP expired'}, status=400)

    otp_entry.delete()
    print("OTP validation successful!")
    return Response({'message': 'OTP validated successfully'})

    
class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer
    
    def post(self, request, *args, **kwargs):
        logger.debug("Received token request with data: %s", request.data)  # Log the incoming request data
        
        # Call the parent method to generate the token
        response = super().post(request, *args, **kwargs)
        
        if response.status_code == 200:
            logger.debug("Token obtained successfully: %s", response.data)  # Log the token response
        else:
            logger.error("Token generation failed: %s", response.data)  # Log an error if token generation fails
        
        return response


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = ([AllowAny])
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {"message": "User registered successfully", "user": UserSerializer(user).data},
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer


class MessageViewSet(viewsets.ModelViewSet):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    # Allow journalists to update status and text
    @action(detail=True, methods=['PATCH'])
    def update_status(self, request, pk=None):
        try:
            message = self.get_object()
            journalist = request.user.journalist  # Ensure only journalists can edit

            # Get status and text_input from request
            status_value = request.data.get("status", message.status)
            content = request.data.get("content", message.text_input)

            # Validate status choices
            valid_statuses = ["Unverified", "Pending", "Verified"]
            if status_value not in valid_statuses:
                return Response({"error": "Invalid status"}, status=status.HTTP_400_BAD_REQUEST)

            # Update the message fields
            message.content = content
            message.status = status_value
            message.journalist = journalist  # Assign journalist who verified it
            message.save()

            return Response({"message": "Message updated successfully"}, status=status.HTTP_200_OK)
        except Journalist.DoesNotExist:
            return Response({"error": "Only journalists can update messages"}, status=status.HTTP_403_FORBIDDEN)
    
    def create(self, request, *args, **kwargs):
        audio_file = request.FILES.get("audio_input")

        # Ensure that the audio file is properly included in the request data
        if audio_file:
            # Add the file to request.data if it's present
            request.data['audio_input'] = audio_file

        # Proceed with normal serializer handling
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class UserResponseViewSet(viewsets.ModelViewSet):
    queryset = UserResponse.objects.all()
    serializer_class = UserResponseSerializer
    parser_classes = (MultiPartParser, FormParser)# Allow journalists to update status and text

class NeighbourViewSet(viewsets.ModelViewSet):
    queryset = Neighbour.objects.all()
    serializer_class = NeighbourSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Neighbour.objects.all()


    def perform_create(self, serializer):
        # Automatically assign the logged-in user
        serializer.save(user=self.request.user)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.user != request.user:
            return Response({'error': 'You can only update your own profile.'}, status=403)
        return super().update(request, *args, **kwargs)
    
class JournalistViewSet(viewsets.ModelViewSet):
    queryset = Journalist.objects.all()
    serializer_class = JournalistSerializer
    permission_classes = [IsAuthenticated]
    
class NewsArticleViewSet(viewsets.ModelViewSet):
    queryset = NewsArticle.objects.all()
    serializer_class = NewsArticleSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_create(self, serializer):
        # Automatically set the journalist based on the authenticated user
        journalist = Journalist.objects.get(user=self.request.user)
        serializer.save(journalist=journalist)

class AdminViewSet(viewsets.ModelViewSet):
    queryset = Admin.objects.all()
    serializer_class = AdminSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    
    def post(self, request):
        if not request.user.is_superuser:  # Only superusers can create admins
            return Response(
                {'error': 'You are not authorized to perform this action.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AdminSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)  # This will raise a ValidationError if user_id is missing
        
        user_id = serializer.validated_data.get("user_id")
           
        # Ensure the user exists
        try:
            user_obj = User.objects.get(user_id=user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        # Update user role and permissions
        user_obj.role = "Admin"
        user_obj.is_staff = True
        user_obj.is_superuser = True
        user_obj.save()

        # Insert into Admin table
        admin, created = Admin.objects.get_or_create(user_id=user_obj.user_id)

        return Response(
            {"message": "Admin onboarded successfully", "admin_id": admin.admin_id, "user_id": admin.user_id},
            status=status.HTTP_201_CREATED
        )
        

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    
    def get_queryset(self):
        queryset = AuditLog.objects.all()
        
        # Filtering
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(user__email__icontains=search) |
                Q(action__icontains=search) |
                Q(ip_address__icontains=search) |
                Q(details__icontains=search)
            )
            
        # Filter by model type if specified
        model_type = self.request.query_params.get('model_type', None)
        if model_type:
            try:
                content_type = ContentType.objects.get(model=model_type.lower())
                queryset = queryset.filter(content_type=content_type)
            except ContentType.DoesNotExist:
                pass
                
        return queryset.order_by('-timestamp')
 
def get_article_date_field():
    """Helper function to determine which date field to use for NewsArticle filtering"""
    # Try common date field names, adjust based on your actual model
    if hasattr(NewsArticle, 'created_date'):
        return 'created_date'
    elif hasattr(NewsArticle, 'publish_date'):
        return 'publish_date'
    elif hasattr(NewsArticle, 'date_created'):
        return 'date_created'
    else:
        # Fallback to whatever date field exists
        return 'date'
    

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdmin])
def admin_reports_view(request):
    try:
        # Params
        time_range = request.GET.get("time_range", "last30")
        report_type = request.GET.get("report_type", "all")
        search_query = request.GET.get("search", "")

        now = timezone.now()

        if time_range == "last7":
            start_date = now - timedelta(days=7)
        elif time_range == "last30":
            start_date = now - timedelta(days=30)
        elif time_range == "last90":
            start_date = now - timedelta(days=90)
        else:
            start_date = None  # custom range not handled here yet

        # Filter base query
        article_filter = Q()
        message_filter = Q()

        if start_date:
            article_filter &= Q(created_date__gte=start_date)
            message_filter &= Q(created_date__gte=start_date)

        if search_query:
            article_filter &= Q(title__icontains=search_query)
            message_filter &= Q(content__icontains=search_query)

        response_data = {}

        if report_type in ["all", "journalists"]:
            # === Message Stats per Journalist ===
            journalist_message_stats = (
                Journalist.objects
                .annotate(
                    name=Concat(F('user__first_name'), V(' '), F('user__last_name')),
                    verified=Count('messages', filter=Q(messages__status='Verified')),
                    pending=Count('messages', filter=Q(messages__status='Pending')),
                    unverified=Count('messages', filter=Q(messages__status='Unverified')),
                    total_messages=Count('messages'),
                )
                .values('name', 'verified', 'pending', 'unverified', 'total_messages')
                .order_by('-total_messages')
            )
            response_data["journalistMessageStats"] = list(journalist_message_stats)

            # === Article Stats per Journalist ===
            journalist_articles = (
                NewsArticle.objects
                .filter(article_filter)
                .values("journalist_id", "journalist__user__first_name", "journalist__user__last_name")
                .annotate(
                    total_articles=Count("article_id"),
                    verified=Count("article_id", filter=Q(message__status="verified")),
                    pending=Count("article_id", filter=Q(message__status="pending")),
                )
                .order_by("-total_articles")
            )

            response_data["journalistArticleStats"] = [
                {
                    "name": f"{j['journalist__user__first_name']} {j['journalist__user__last_name']}",
                    "total_articles": j["total_articles"],
                    "verified": j["verified"],
                    "pending": j["pending"],
                }
                for j in journalist_articles
            ]

            
        

        # === Message Stats (Verification) ===
        if report_type in ["all", "verification"]:
            message_qs = Message.objects.filter(message_filter)

            verified = message_qs.filter(status="verified").count()
            pending = message_qs.filter(status="pending").count()
            unverified = message_qs.filter(status="unverified").count()

            response_data["verificationStats"] = {
                "verified": verified,
                "pending": pending,
                "unverified": unverified
            }

        # === Article Stats ===
        if report_type in ["all", "journalists", "categories"]:
            article_stats = (
                NewsArticle.objects.filter(article_filter)
                .values("journalist__user__first_name", "journalist__user__last_name")
                .annotate(count=Count("article_id"))
            )
            response_data["articleStats"] = [
                {
                    "name": f"{a['journalist__user__first_name']} {a['journalist__user__last_name']}",
                    "count": a["count"]
                }
                for a in article_stats
            ]

        return Response(response_data)

    except Exception as e:
        import traceback
        traceback.print_exc()
        return Response({"error": "Error generating admin report."}, status=500)