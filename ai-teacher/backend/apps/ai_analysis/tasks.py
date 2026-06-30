import logging
from celery import shared_task

logger = logging.getLogger(__name__)

ANALYSIS_PROMPT = """
You are an expert academic content analyzer. Analyze the provided study material and return a JSON object with:
{{
  "short_summary": "2-3 sentence overview",
  "detailed_summary": "Comprehensive 5-8 paragraph summary covering all main topics",
  "key_concepts": [
    {{"concept": "concept name", "explanation": "clear explanation"}}
  ],
  "key_definitions": [
    {{"term": "term", "definition": "precise definition"}}
  ],
  "chapter_breakdown": [
    {{"title": "chapter/section title", "summary": "what this section covers"}}
  ],
  "subject": "main subject/discipline",
  "difficulty_level": "beginner|intermediate|advanced",
  "estimated_study_time": <minutes as integer>,
  "is_technical": <true|false>
}}

Include at least 10 key concepts, 10 definitions, and represent all major sections.
Keep entries concise but informative.

Document text (first 8000 chars):
{text}
"""


@shared_task(bind=True, max_retries=2)
def generate_analysis(self, document_id: int):
    from apps.documents.models import Document
    from apps.ai_analysis.models import DocumentAnalysis
    from utils.ai_service import ai_json

    try:
        doc = Document.objects.get(id=document_id)
        text = doc.extracted_text[:8000]

        result = ai_json(ANALYSIS_PROMPT.format(text=text), max_tokens=3000)

        DocumentAnalysis.objects.update_or_create(
            document=doc,
            defaults={
                "short_summary": result.get("short_summary", ""),
                "detailed_summary": result.get("detailed_summary", ""),
                "key_concepts": result.get("key_concepts", []),
                "key_definitions": result.get("key_definitions", []),
                "chapter_breakdown": result.get("chapter_breakdown", []),
                "subject": result.get("subject", ""),
                "difficulty_level": result.get("difficulty_level", "intermediate"),
                "estimated_study_time": result.get("estimated_study_time", 60),
                "is_technical": result.get("is_technical", False),
            },
        )
        logger.info("Analysis generated for document %s", document_id)
    except Exception as exc:
        logger.error("generate_analysis failed: %s", exc)
        raise self.retry(exc=exc, countdown=120)
