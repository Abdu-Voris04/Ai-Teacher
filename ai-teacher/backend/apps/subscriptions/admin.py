from django.contrib import admin
from .models import Subscription

@admin.register(Subscription)
class SubscriptionAdmin(admin.ModelAdmin):
    list_display = ("user", "plan", "status", "ai_tokens_used", "ai_tokens_limit", "started_at", "expires_at")
    list_filter = ("plan", "status")
    search_fields = ("user__email",)
    readonly_fields = ("started_at",)
