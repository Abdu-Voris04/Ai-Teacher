from django.db import models
from django.conf import settings


class DocumentAnalysis(models.Model):
    document = models.OneToOneField(
        "documents.Document", on_delete=models.CASCADE, related_name="analysis"
    )
    short_summary = models.TextField(blank=True)
    detailed_summary = models.TextField(blank=True)
    key_concepts = models.JSONField(default=list)   # [{"concept": ..., "explanation": ...}]
    key_definitions = models.JSONField(default=list)  # [{"term": ..., "definition": ...}]
    chapter_breakdown = models.JSONField(default=list)  # [{"title": ..., "summary": ...}]
    subject = models.CharField(max_length=128, blank=True)
    difficulty_level = models.CharField(max_length=20, blank=True)  # beginner/intermediate/advanced
    estimated_study_time = models.PositiveIntegerField(default=0)   # minutes
    is_technical = models.BooleanField(default=False)
    generated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "document_analyses"

    def __str__(self):
        return f"Analysis: {self.document.title}"
