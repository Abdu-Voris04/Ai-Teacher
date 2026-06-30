from django.urls import path
from .views import DocumentAnalysisView, RegenerateAnalysisView

urlpatterns = [
    path("<int:document_id>/", DocumentAnalysisView.as_view(), name="analysis-detail"),
    path("<int:document_id>/regenerate/", RegenerateAnalysisView.as_view(), name="analysis-regenerate"),
]
