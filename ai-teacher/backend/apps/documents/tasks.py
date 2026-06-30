import logging
from celery import shared_task
from django.conf import settings

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def process_document(self, document_id: int):
    """Extract text from a document and trigger AI analysis."""
    from apps.documents.models import Document
    from utils.text_extractor import extract_text

    try:
        doc = Document.objects.get(id=document_id)
        doc.status = "processing"
        doc.save(update_fields=["status"])

        # Resolve file path
        file_path = doc.file.path if not settings.USE_S3 else doc.file.url
        if settings.USE_S3:
            import tempfile, urllib.request
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix=f".{doc.file_type}")
            urllib.request.urlretrieve(file_path, tmp.name)
            file_path = tmp.name

        text = extract_text(file_path, doc.file_name)
        doc.extracted_text = text
        doc.word_count = len(text.split())
        doc.status = "ready"
        doc.save(update_fields=["extracted_text", "word_count", "status"])

        # Kick off AI analysis
        from apps.ai_analysis.tasks import generate_analysis
        generate_analysis.delay(document_id)

    except Exception as exc:
        logger.error("process_document failed for doc %s: %s", document_id, exc)
        try:
            doc = Document.objects.get(id=document_id)
            doc.status = "error"
            doc.error_message = str(exc)
            doc.save(update_fields=["status", "error_message"])
        except Exception:
            pass
        raise self.retry(exc=exc, countdown=60)
