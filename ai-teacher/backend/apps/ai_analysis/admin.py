from django.contrib import admin
from .models import DocumentAnalysis

@admin.register(DocumentAnalysis)
class DocumentAnalysisAdmin(admin.ModelAdmin):
    list_display = ("document", "subject", "difficulty_level", "estimated_study_time", "generated_at")
    list_filter = ("difficulty_level", "is_technical")
    search_fields = ("document__title",)
    readonly_fields = ("generated_at",)
