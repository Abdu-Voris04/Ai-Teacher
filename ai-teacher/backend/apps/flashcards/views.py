from rest_framework import serializers, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import FlashcardDeck, Flashcard


# ── Serializers ───────────────────────────────────────────────────────────────

class FlashcardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Flashcard
        fields = ("id", "front", "back", "hint", "review_status",
                  "ease_factor", "interval", "next_review", "order")


class FlashcardDeckSerializer(serializers.ModelSerializer):
    cards = FlashcardSerializer(many=True, read_only=True)
    card_count = serializers.SerializerMethodField()

    class Meta:
        model = FlashcardDeck
        fields = ("id", "title", "card_count", "cards", "created_at")

    def get_card_count(self, obj):
        return obj.cards.count()


class FlashcardDeckListSerializer(serializers.ModelSerializer):
    card_count = serializers.SerializerMethodField()

    class Meta:
        model = FlashcardDeck
        fields = ("id", "title", "card_count", "created_at")

    def get_card_count(self, obj):
        return obj.cards.count()


class ReviewFlashcardSerializer(serializers.Serializer):
    quality = serializers.IntegerField(min_value=0, max_value=5)


# ── SM-2 Spaced Repetition ────────────────────────────────────────────────────

def _sm2_update(card: Flashcard, quality: int):
    from datetime import date, timedelta

    if quality >= 3:
        if card.repetitions == 0:
            interval = 1
        elif card.repetitions == 1:
            interval = 6
        else:
            interval = round(card.interval * card.ease_factor)
        card.repetitions += 1
        ef = card.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        card.ease_factor = max(1.3, ef)
        card.interval = interval
        card.review_status = "mastered" if card.repetitions >= 5 and quality >= 4 else "review" if quality >= 4 else "learning"
    else:
        card.repetitions = 0
        card.interval = 1
        card.review_status = "learning"

    card.next_review = date.today() + timedelta(days=card.interval)
    card.save()


# ── AI Generation ─────────────────────────────────────────────────────────────

FLASHCARD_PROMPT = """
Create {count} high-quality flashcards from the study material below.
Return a JSON array where each object has:
- "front": the question or concept (concise, max 1 sentence)
- "back": the answer or explanation (clear, max 2-3 sentences)
- "hint": an optional memory hint (can be empty string)

Focus on key concepts, definitions, and important facts.

Study material (first 6000 chars):
{text}
"""


# ── Views ─────────────────────────────────────────────────────────────────────

class GenerateFlashcardsView(APIView):
    def post(self, request, document_id):
        from apps.documents.models import Document
        from utils.ai_service import ai_json

        doc = Document.objects.filter(id=document_id, user=request.user, status="ready").first()
        if not doc:
            return Response({"error": "Document not found or not ready."}, status=404)

        count = min(int(request.data.get("count", 20)), 50)
        try:
            raw = ai_json(FLASHCARD_PROMPT.format(count=count, text=doc.extracted_text[:6000]),
                          max_tokens=3000)
        except Exception as exc:
            return Response({"error": str(exc)}, status=500)

        if isinstance(raw, dict) and "flashcards" in raw:
            raw = raw["flashcards"]

        deck = FlashcardDeck.objects.create(
            user=request.user, document=doc,
            title=f"{doc.title} — Flashcards",
        )
        for i, card in enumerate(raw[:count]):
            Flashcard.objects.create(
                deck=deck,
                front=card.get("front", ""),
                back=card.get("back", ""),
                hint=card.get("hint", ""),
                order=i,
            )
        return Response(FlashcardDeckSerializer(deck).data, status=201)


class DeckListView(generics.ListAPIView):
    serializer_class = FlashcardDeckListSerializer

    def get_queryset(self):
        return FlashcardDeck.objects.filter(user=self.request.user)


class DeckDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = FlashcardDeckSerializer

    def get_queryset(self):
        return FlashcardDeck.objects.filter(user=self.request.user)


class ReviewFlashcardView(APIView):
    def post(self, request, card_id):
        try:
            card = Flashcard.objects.get(id=card_id, deck__user=request.user)
        except Flashcard.DoesNotExist:
            return Response({"error": "Card not found."}, status=404)
        ser = ReviewFlashcardSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        _sm2_update(card, ser.validated_data["quality"])
        return Response(FlashcardSerializer(card).data)
