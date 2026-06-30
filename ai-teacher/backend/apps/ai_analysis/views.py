from rest_framework import serializers, generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import DocumentAnalysis
from apps.documents.models import Document


class DocumentAnalysisSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentAnalysis
        fields = "__all__"


class DocumentAnalysisView(generics.RetrieveAPIView):
    serializer_class = DocumentAnalysisSerializer

    def get_object(self):
        doc_id = self.kwargs["document_id"]
        doc = Document.objects.get(id=doc_id, user=self.request.user)
        try:
            return doc.analysis
        except DocumentAnalysis.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Analysis not ready yet. Please wait a moment.")


class RegenerateAnalysisView(APIView):
    def post(self, request, document_id):
        doc = Document.objects.filter(id=document_id, user=request.user).first()
        if not doc:
            return Response({"error": "Document not found."}, status=404)
        if doc.status != "ready":
            return Response({"error": "Document is still processing."}, status=400)
        from .tasks import generate_analysis
        generate_analysis.delay(document_id)
        return Response({"message": "Analysis regeneration started."})
