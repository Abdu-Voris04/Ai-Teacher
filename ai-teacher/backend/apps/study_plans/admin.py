from django.contrib import admin
from .models import StudyPlan, StudySession

class StudySessionInline(admin.TabularInline):
    model = StudySession
    extra = 0

@admin.register(StudyPlan)
class StudyPlanAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "plan_type", "is_active", "created_at")
    list_filter = ("plan_type", "is_active")
    inlines = [StudySessionInline]
