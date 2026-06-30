from rest_framework import generics, serializers
from .models import Subscription


class SubscriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subscription
        fields = ("plan", "status", "started_at", "expires_at", "ai_tokens_used", "ai_tokens_limit")
        read_only_fields = fields


class SubscriptionView(generics.RetrieveAPIView):
    serializer_class = SubscriptionSerializer

    def get_object(self):
        sub, _ = Subscription.objects.get_or_create(user=self.request.user)
        return sub
