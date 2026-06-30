from django.contrib import admin
from .models import Quiz, Question, QuizResult

class QuestionInline(admin.TabularInline):
    model = Question
    extra = 0
    fields = ("question_type", "text", "correct_answer", "order")

@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "difficulty", "quiz_type", "question_count", "created_at")
    list_filter = ("difficulty", "quiz_type")
    inlines = [QuestionInline]

@admin.register(QuizResult)
class QuizResultAdmin(admin.ModelAdmin):
    list_display = ("user", "quiz", "score", "correct_answers", "total_questions", "completed_at")
    list_filter = ("completed_at",)
    readonly_fields = ("score", "completed_at")
