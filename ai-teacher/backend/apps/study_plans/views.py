from rest_framework import serializers, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import StudyPlan, StudySession


# ── Serializers ───────────────────────────────────────────────────────────────

class StudySessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudySession
        fields = ("id", "session_date", "topic", "duration_minutes", "status", "notes")


class StudyPlanSerializer(serializers.ModelSerializer):
    tracked_sessions = StudySessionSerializer(many=True, read_only=True)

    class Meta:
        model = StudyPlan
        fields = ("id", "title", "plan_type", "overview", "exam_date",
                  "sessions", "tracked_sessions", "is_active", "created_at")


class StudyPlanListSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyPlan
        fields = ("id", "title", "plan_type", "exam_date", "is_active", "created_at")


# ── AI Generation ─────────────────────────────────────────────────────────────

PLAN_PROMPT = """
Create a structured {plan_type} study plan for the following material.
{exam_info}
Return a JSON object with:
- "title": plan title
- "overview": 2-3 sentence learning strategy overview
- "sessions": array of session objects, each with:
  - "day": day label (e.g. "Day 1", "Monday", "Week 1 - Monday")
  - "topic": what to study
  - "duration_min": minutes as integer (30-120)
  - "tasks": array of 3-5 specific tasks to complete that session

Include between {min_sessions} and {max_sessions} sessions.
Balance review, practice, and new material.

Subject: {subject}
Difficulty: {difficulty}
Estimated total study time: {study_time} minutes

Document summary:
{summary}
"""


def _generate_plan(doc, plan_type: str, exam_date=None) -> dict:
    from utils.ai_service import ai_json

    try:
        analysis = doc.analysis
        summary = analysis.short_summary or doc.extracted_text[:1000]
        subject = analysis.subject or "General"
        difficulty = analysis.difficulty_level or "intermediate"
        study_time = analysis.estimated_study_time or 120
    except Exception:
        summary = doc.extracted_text[:1000]
        subject = "General"
        difficulty = "intermediate"
        study_time = 120

    ranges = {"daily": (5, 7), "weekly": (14, 21), "exam_prep": (20, 35)}
    min_s, max_s = ranges.get(plan_type, (10, 14))
    exam_info = f"The exam is on {exam_date}. Pace the plan to be ready by then." if exam_date else ""

    return ai_json(
        PLAN_PROMPT.format(
            plan_type=plan_type, exam_info=exam_info,
            min_sessions=min_s, max_sessions=max_s,
            summary=summary, subject=subject,
            difficulty=difficulty, study_time=study_time,
        ),
        max_tokens=3000,
    )


# ── Views ─────────────────────────────────────────────────────────────────────

class GenerateStudyPlanView(APIView):
    def post(self, request, document_id):
        from apps.documents.models import Document

        doc = Document.objects.filter(id=document_id, user=request.user, status="ready").first()
        if not doc:
            return Response({"error": "Document not found or not ready."}, status=404)

        plan_type = request.data.get("plan_type", "weekly")
        exam_date = request.data.get("exam_date")

        try:
            result = _generate_plan(doc, plan_type, exam_date)
        except Exception as exc:
            return Response({"error": str(exc)}, status=500)

        plan = StudyPlan.objects.create(
            user=request.user, document=doc, plan_type=plan_type,
            title=result.get("title", f"{doc.title} Study Plan"),
            overview=result.get("overview", ""),
            exam_date=exam_date or None,
            sessions=result.get("sessions", []),
        )
        return Response(StudyPlanSerializer(plan).data, status=201)


class StudyPlanListView(generics.ListAPIView):
    serializer_class = StudyPlanListSerializer

    def get_queryset(self):
        return StudyPlan.objects.filter(user=self.request.user)


class StudyPlanDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = StudyPlanSerializer

    def get_queryset(self):
        return StudyPlan.objects.filter(user=self.request.user)


class UpdateSessionStatusView(APIView):
    def patch(self, request, session_id):
        try:
            session = StudySession.objects.get(id=session_id, plan__user=request.user)
        except StudySession.DoesNotExist:
            return Response({"error": "Session not found."}, status=404)
        new_status = request.data.get("status")
        if new_status not in ("pending", "in_progress", "done"):
            return Response({"error": "Invalid status."}, status=400)
        session.status = new_status
        session.notes = request.data.get("notes", session.notes)
        session.save()
        return Response(StudySessionSerializer(session).data)
