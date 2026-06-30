from rest_framework import serializers
from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = (
            "id", "title", "file", "file_name", "file_size",
            "file_type", "word_count", "page_count", "status",
            "error_message", "created_at",
        )
        read_only_fields = (
            "id", "file_name", "file_size", "file_type",
            "word_count", "page_count", "status", "error_message", "created_at",
        )

    def validate_file(self, value):
        allowed_types = {"pdf", "docx", "pptx", "txt"}
        ext = value.name.rsplit(".", 1)[-1].lower()
        if ext not in allowed_types:
            raise serializers.ValidationError(
                f"Unsupported file type '{ext}'. Allowed: {', '.join(allowed_types)}"
            )
        max_size = 50 * 1024 * 1024  # 50 MB
        if value.size > max_size:
            raise serializers.ValidationError("File size must be under 50 MB.")
        return value


class DocumentListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ("id", "title", "file_type", "file_size", "word_count", "status", "created_at")
