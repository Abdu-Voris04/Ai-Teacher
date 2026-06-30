from django.db import models
from django.conf import settings


class StudyPlan(models.Model):
    TYPE_CHOICES = [
        ("daily", "Daily"),
        ("weekly", "Weekly"),
        ("exam_prep", "Exam Preparation"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="study_plans"
    )
    document = models.ForeignKey(
        "documents.Document", on_delete=models.CASCADE, related_name="study_plans"
    )
    plan_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    title = models.CharField(max_length=255)
    overview = models.TextField(blank=True)
    exam_date = models.DateField(null=True, blank=True)
    sessions = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "study_plans"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class StudySession(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("in_progress", "In Progress"),
        ("done", "Done"),
    ]

    plan = models.ForeignKey(StudyPlan, on_delete=models.CASCADE, related_name="tracked_sessions")
    session_date = models.DateField()
    topic = models.CharField(max_length=255)
    duration_minutes = models.PositiveIntegerField(default=30)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default="pending")
    notes = models.TextField(blank=True)

    class Meta:
        db_table = "study_sessions"
        ordering = ["session_date"]

    def __str__(self):
        return f"{self.session_date} — {self.topic}"
