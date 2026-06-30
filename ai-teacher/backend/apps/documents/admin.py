from django.contrib import admin
from .models import Document

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "file_type", "status", "word_count", "created_at")
    list_filter = ("status", "file_type")
    search_fields = ("title", "user__email")
    readonly_fields = ("extracted_text", "word_count", "file_size", "created_at")
    ordering = ("-created_at",)
