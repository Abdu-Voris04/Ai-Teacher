from django.db import models
from django.conf import settings


class Quiz(models.Model):
    DIFFICULTY_CHOICES = [("easy", "Easy"), ("medium", "Medium"), ("hard", "Hard")]
    TYPE_CHOICES = [
        ("multiple_choice", "Multiple Choice"),
        ("true_false", "True/False"),
        ("fill_blank", "Fill in the Blank"),
        ("mixed", "Mixed"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quizzes")
    document = models.ForeignKey("documents.Document", on_delete=models.CASCADE, related_name="quizzes")
    title = models.CharField(max_length=255)
    quiz_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default="mixed")
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY_CHOICES, default="medium")
    question_count = models.PositiveIntegerField(default=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "quizzes"
        ordering = ["-created_at"]


class Question(models.Model):
    TYPE_CHOICES = [
        ("multiple_choice", "Multiple Choice"),
        ("true_false", "True/False"),
        ("fill_blank", "Fill in the Blank"),
    ]

    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="questions")
    question_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    text = models.TextField()
    options = models.JSONField(default=list)        # ["option A", "option B", ...]
    correct_answer = models.TextField()
    explanation = models.TextField(blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "questions"
        ordering = ["order"]


class QuizResult(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quiz_results")
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="results")
    score = models.FloatField()          # 0-100 percentage
    total_questions = models.PositiveIntegerField()
    correct_answers = models.PositiveIntegerField()
    answers = models.JSONField(default=dict)         # {question_id: user_answer}
    time_taken = models.PositiveIntegerField(default=0)  # seconds
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "quiz_results"
        ordering = ["-completed_at"]
