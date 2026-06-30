from django.db import models
from django.conf import settings


class Subscription(models.Model):
    PLAN_CHOICES = [("free", "Free"), ("pro", "Pro"), ("enterprise", "Enterprise")]
    STATUS_CHOICES = [("active", "Active"), ("cancelled", "Cancelled"), ("expired", "Expired")]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscription"
    )
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES, default="free")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="active")
    started_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    stripe_subscription_id = models.CharField(max_length=128, blank=True)
    ai_tokens_used = models.PositiveIntegerField(default=0)
    ai_tokens_limit = models.PositiveIntegerField(default=50000)

    class Meta:
        db_table = "subscriptions"

    def __str__(self):
        return f"{self.user.email} — {self.plan}"

    def is_active(self):
        from django.utils import timezone

        if self.status != "active":
            return False
        if self.expires_at and timezone.now() > self.expires_at:
            return False
        return True
