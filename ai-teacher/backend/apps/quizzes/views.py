from rest_framework import serializers, generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.urls import path
from .models import Quiz, Question, QuizResult
from apps.documents.models import Document


# ──────────────── Serializers ────────────────────────────────────────────────

class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ("id", "question_type", "text", "options", "correct_answer", "explanation", "order")


class QuestionPublicSerializer(serializers.ModelSerializer):
    """Hides correct answer for active quiz taking."""
    class Meta:
        model = Question
        fields = ("id", "question_type", "text", "options", "order")


class QuizSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = ("id", "title", "quiz_type", "difficulty", "question_count", "questions", "created_at")


class QuizListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Quiz
        fields = ("id", "title", "quiz_type", "difficulty", "question_count", "created_at")


class QuizResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizResult
        fields = ("id", "quiz", "score", "total_questions", "correct_answers", "answers", "time_taken", "completed_at")
        read_only_fields = ("id", "score", "total_questions", "correct_answers", "completed_at")

    def create(self, validated_data):
        quiz = validated_data["quiz"]
        answers = validated_data.get("answers", {})
        questions = quiz.questions.all()
        correct = 0
        for q in questions:
            user_ans = str(answers.get(str(q.id), "")).strip().lower()
            if user_ans == str(q.correct_answer).strip().lower():
                correct += 1
        total = questions.count() or 1
        score = round(correct / total * 100, 1)
        return QuizResult.objects.create(
            user=self.context["request"].user,
            quiz=quiz,
            score=score,
            total_questions=total,
            correct_answers=correct,
            answers=answers,
            time_taken=validated_data.get("time_taken", 0),
        )


# ──────────────── AI generation ──────────────────────────────────────────────

QUIZ_PROMPT = """
Generate a {count} question quiz about the following study material.
Quiz type: {quiz_type}
Difficulty: {difficulty}

Return a JSON array of question objects. Each object must have:
- "question_type": "multiple_choice" | "true_false" | "fill_blank"
- "text": question text
- "options": array of 4 strings for multiple_choice, ["True","False"] for true_false, [] for fill_blank
- "correct_answer": the correct answer as a string
- "explanation": brief explanation why that's correct

Study material (first 6000 chars):
{text}
"""


def generate_quiz_questions(document: Document, quiz_type: str, difficulty: str, count: int):
    from utils.ai_service import ai_json

    text = document.extracted_text[:6000]
    result = ai_json(
        QUIZ_PROMPT.format(
            count=count, quiz_type=quiz_type, difficulty=difficulty, text=text
        ),
        max_tokens=3000,
    )
    if isinstance(result, dict) and "questions" in result:
        result = result["questions"]
    return result[:count]


# ──────────────── Views ──────────────────────────────────────────────────────

class GenerateQuizView(APIView):
    def post(self, request, document_id):
        doc = Document.objects.filter(id=document_id, user=request.user, status="ready").first()
        if not doc:
            return Response({"error": "Document not found or not ready."}, status=404)

        quiz_type = request.data.get("quiz_type", "mixed")
        difficulty = request.data.get("difficulty", "medium")
        count = min(int(request.data.get("count", 10)), 30)

        try:
            raw_questions = generate_quiz_questions(doc, quiz_type, difficulty, count)
        except Exception as exc:
            return Response({"error": f"AI generation failed: {exc}"}, status=500)

        quiz = Quiz.objects.create(
            user=request.user,
            document=doc,
            title=f"{doc.title} — {difficulty.title()} Quiz",
            quiz_type=quiz_type,
            difficulty=difficulty,
            question_count=len(raw_questions),
        )
        for i, q in enumerate(raw_questions):
            Question.objects.create(
                quiz=quiz,
                question_type=q.get("question_type", "multiple_choice"),
                text=q.get("text", ""),
                options=q.get("options", []),
                correct_answer=q.get("correct_answer", ""),
                explanation=q.get("explanation", ""),
                order=i,
            )
        return Response(QuizSerializer(quiz).data, status=201)


class QuizListView(generics.ListAPIView):
    serializer_class = QuizListSerializer

    def get_queryset(self):
        qs = Quiz.objects.filter(user=self.request.user)
        doc_id = self.request.query_params.get("document_id")
        if doc_id:
            qs = qs.filter(document_id=doc_id)
        return qs


class QuizDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = QuizSerializer

    def get_queryset(self):
        return Quiz.objects.filter(user=self.request.user)


class SubmitQuizView(generics.CreateAPIView):
    serializer_class = QuizResultSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        return ctx


class QuizResultListView(generics.ListAPIView):
    serializer_class = QuizResultSerializer

    def get_queryset(self):
        return QuizResult.objects.filter(user=self.request.user).select_related("quiz")


# ──────────────── URLs ───────────────────────────────────────────────────────

urlpatterns = [
    path("generate/<int:document_id>/", GenerateQuizView.as_view(), name="quiz-generate"),
    path("", QuizListView.as_view(), name="quiz-list"),
    path("<int:pk>/", QuizDetailView.as_view(), name="quiz-detail"),
    path("submit/", SubmitQuizView.as_view(), name="quiz-submit"),
    path("results/", QuizResultListView.as_view(), name="quiz-results"),
]
