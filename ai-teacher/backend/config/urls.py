from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi

schema_view = get_schema_view(
    openapi.Info(
        title="AI Teacher API",
        default_version="v1",
        description="AI-powered study assistant platform",
        contact=openapi.Contact(email="support@aiteacher.com"),
        license=openapi.License(name="MIT"),
    ),
    public=True,
    permission_classes=(permissions.AllowAny,),
)

urlpatterns = [
    path("admin/", admin.site.urls),
    # Swagger
    path("api/docs/", schema_view.with_ui("swagger", cache_timeout=0), name="swagger-ui"),
    path("api/redoc/", schema_view.with_ui("redoc", cache_timeout=0), name="redoc"),
    # API v1
    path("api/auth/", include("apps.users.urls")),
    path("api/documents/", include("apps.documents.urls")),
    path("api/analysis/", include("apps.ai_analysis.urls")),
    path("api/quizzes/", include("apps.quizzes.urls")),
    path("api/flashcards/", include("apps.flashcards.urls")),
    path("api/chats/", include("apps.chats.urls")),
    path("api/study-plans/", include("apps.study_plans.urls")),
    path("api/analytics/", include("apps.analytics.urls")),
    path("api/subscriptions/", include("apps.subscriptions.urls")),
]

if not settings.USE_S3:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    