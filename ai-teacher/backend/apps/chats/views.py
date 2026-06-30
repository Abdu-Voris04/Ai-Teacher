from rest_framework import serializers, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Chat, ChatMessage


# ── Serializers ───────────────────────────────────────────────────────────────

class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ("id", "role", "content", "created_at")


class ChatSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)

    class Meta:
        model = Chat
        fields = ("id", "title", "document", "messages", "created_at", "updated_at")


class ChatListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chat
        fields = ("id", "title", "document", "created_at", "updated_at")


# ── Views ─────────────────────────────────────────────────────────────────────

CHAT_SYSTEM = """You are an expert AI tutor helping a student understand their study material.
Always be helpful, clear, and pedagogically sound.
- Use simple language first, then introduce technical terms
- Provide concrete examples
- Break down complex ideas step by step
- Keep answers focused and not too long

Document context:
{context}
"""


class ChatListCreateView(generics.ListCreateAPIView):
    serializer_class = ChatListSerializer

    def get_queryset(self):
        return Chat.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        document_id = request.data.get("document_id")
        doc = None
        if document_id:
            from apps.documents.models import Document
            doc = Document.objects.filter(id=document_id, user=request.user).first()

        title = request.data.get("title") or (doc.title if doc else "New Chat")
        chat = Chat.objects.create(user=request.user, document=doc, title=title)
        return Response(ChatListSerializer(chat).data, status=201)


class ChatDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = ChatSerializer

    def get_queryset(self):
        return Chat.objects.filter(user=self.request.user)


class SendMessageView(APIView):
    def post(self, request, chat_id):
        from django.utils import timezone
        from django.conf import settings as conf_settings
        from utils.ai_service import ai_complete

        chat = Chat.objects.filter(id=chat_id, user=request.user).first()
        if not chat:
            return Response({"error": "Chat not found."}, status=404)

        user_content = request.data.get("content", "").strip()
        if not user_content:
            return Response({"error": "Message cannot be empty."}, status=400)

        # Plan limit check
        today = timezone.now().date()
        plan = getattr(request.user, "plan", "free")
        limit = conf_settings.PLAN_LIMITS.get(plan, {}).get("ai_chats_per_day", 5)
        if limit != -1:
            count = ChatMessage.objects.filter(
                chat__user=request.user, role="user", created_at__date=today,
            ).count()
            if count >= limit:
                return Response(
                    {"error": f"Daily chat limit ({limit}) reached. Upgrade to Pro."},
                    status=402,
                )

        # Build context
        context = ""
        if chat.document and chat.document.extracted_text:
            context = chat.document.extracted_text[:4000]

        # Build conversation history (last 20 turns)
        history = list(chat.messages.values("role", "content").order_by("created_at")[-20:])
        history_text = "\n".join(
            f"{'Student' if m['role'] == 'user' else 'Tutor'}: {m['content']}"
            for m in history
        )
        prompt = f"{history_text}\nStudent: {user_content}" if history_text else f"Student: {user_content}"

        # Save user message first
        ChatMessage.objects.create(chat=chat, role="user", content=user_content)

        try:
            reply = ai_complete(prompt, system=CHAT_SYSTEM.format(context=context), max_tokens=800)
        except Exception as exc:
            return Response({"error": f"AI error: {exc}"}, status=500)

        ai_msg = ChatMessage.objects.create(chat=chat, role="assistant", content=reply)
        chat.save(update_fields=["updated_at"])
        return Response(ChatMessageSerializer(ai_msg).data, status=201)
