from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Count, Avg, Max
from datetime import timedelta


class DashboardStatsView(APIView):
    def get(self, request):
        user = request.user
        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)

        from apps.documents.models import Document
        from apps.quizzes.models import QuizResult
        from apps.flashcards.models import FlashcardDeck, Flashcard
        from apps.chats.models import Chat, ChatMessage

        # Documents
        total_docs = Document.objects.filter(user=user).count()
        docs_this_month = Document.objects.filter(user=user, created_at__gte=thirty_days_ago).count()
        doc_types = list(
            Document.objects.filter(user=user)
            .values("file_type")
            .annotate(count=Count("id"))
        )

        # Quizzes
        quiz_results = QuizResult.objects.filter(user=user)
        total_quizzes = quiz_results.count()
        agg = quiz_results.aggregate(avg=Avg("score"), best=Max("score"))
        avg_score = round(agg["avg"] or 0, 1)
        best_score = round(agg["best"] or 0, 1)
        recent_results = list(
            quiz_results.order_by("-completed_at")[:10]
            .values("score", "completed_at", "quiz__title")
        )

        # Flashcards
        total_reviewed = Flashcard.objects.filter(deck__user=user, repetitions__gt=0).count()
        mastered = Flashcard.objects.filter(deck__user=user, review_status="mastered").count()

        # Chats
        total_chats = Chat.objects.filter(user=user).count()
        total_messages = ChatMessage.objects.filter(chat__user=user, role="user").count()

        return Response({
            "documents": {
                "total": total_docs,
                "this_month": docs_this_month,
                "by_type": doc_types,
            },
            "quizzes": {
                "total_taken": total_quizzes,
                "average_score": avg_score,
                "best_score": best_score,
                "recent_results": recent_results,
            },
            "flashcards": {
                "total_reviewed": total_reviewed,
                "mastered": mastered,
            },
            "chats": {
                "total_sessions": total_chats,
                "total_questions": total_messages,
            },
            "study_streak": _calculate_streak(user),
            "plan": getattr(user, "plan", "free"),
        })


def _calculate_streak(user) -> int:
    from apps.quizzes.models import QuizResult
    from apps.chats.models import ChatMessage
    from django.db.models.functions import TruncDate

    today = timezone.now().date()
    active_dates: set = set()

    for d in QuizResult.objects.filter(user=user).annotate(d=TruncDate("completed_at")).values_list("d", flat=True):
        active_dates.add(d)
    for d in ChatMessage.objects.filter(chat__user=user, role="user").annotate(d=TruncDate("created_at")).values_list("d", flat=True):
        active_dates.add(d)

    streak = 0
    check = today
    while check in active_dates:
        streak += 1
        check -= timedelta(days=1)
    return streak
