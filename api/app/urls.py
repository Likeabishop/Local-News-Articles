from django.urls import path
from . import views
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenRefreshView,
)
from .views import AuditLogViewSet

# Create router instance
router = DefaultRouter()
router.register(r'neighbours', views.NeighbourViewSet)
router.register(r'userresponses', views.UserResponseViewSet)
router.register(r'messages', views.MessageViewSet)
router.register(r'users', views.UserViewSet)  # Register user endpoint
router.register(r'journalists', views.JournalistViewSet)
router.register(r'newsarticles', views.NewsArticleViewSet)
router.register(r'admins', views.AdminViewSet)
router.register(r'audit-logs', AuditLogViewSet, basename='audit-logs')

urlpatterns = [
    path('token/', views.MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/', views.RegisterView.as_view(), name='auth_register'),
    path('neighbours/check/<str:user_id>/', views.check_neighbour, name='check_neighbour'),
    path('admin/reports/', views.admin_reports_view, name='admin-reports'),
    path('admin/download-report/<str:format>/', views.download_report, name='download_report'),
    path('', views.getRoutes),
    path('csrf_cookie/', views.GetCSRFToken.as_view()),
    path('translate/', views.translate_view, name='translate-text'),
    path('get-location/', views.get_location_from_coordinates, name='get_location_from_coordinates'),
    path("speech-to-text/", views.speech_to_text),
    path('check-admin-exists/', views.check_admin_exists, name='check-admin-exists'),
    path('journalist_dashboard_stats/', views.journalist_dashboard_stats, name='journalist-dashboard-stats'),
    path('request-password-reset/', views.request_password_reset, name='request-password-reset'),
    path('reset-password/<uidb64>/<token>/', views.reset_password, name='reset-password'),
    path('validate-otp/', views.validate_otp, name='validate_otp'),

]

# Append router URLs
urlpatterns += router.urls