from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from .models import Document
from .serializers import DocumentSerializer, DocumentListSerializer
from .tasks import process_document


class DocumentListCreateView(generics.ListCreateAPIView):
    parser_classes = (MultiPartParser, FormParser)

    def get_serializer_class(self):
        if self.request.method == "GET":
            return DocumentListSerializer
        return DocumentSerializer

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)

    def _check_upload_limit(self, user):
        from django.conf import settings
        from apps.subscriptions.models import Subscription

        plan = getattr(user, "plan", "free")
        limit = settings.PLAN_LIMITS.get(plan, {}).get("uploads_per_month", 3)
        if limit == -1:
            return  # unlimited

        month_start = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        count = Document.objects.filter(user=user, created_at__gte=month_start).count()
        if count >= limit:
            raise PermissionError(f"Upload limit reached ({limit}/month). Upgrade to Pro.")

    def create(self, request, *args, **kwargs):
        try:
            self._check_upload_limit(request.user)
        except PermissionError as e:
            return Response({"error": str(e)}, status=status.HTTP_402_PAYMENT_REQUIRED)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        file = serializer.validated_data["file"]

        doc = serializer.save(
            user=request.user,
            file_name=file.name,
            file_size=file.size,
            file_type=file.name.rsplit(".", 1)[-1].lower(),
            status="uploading",
        )
        process_document.delay(doc.id)
        return Response(DocumentSerializer(doc).data, status=status.HTTP_201_CREATED)


class DocumentDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = DocumentSerializer

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)
