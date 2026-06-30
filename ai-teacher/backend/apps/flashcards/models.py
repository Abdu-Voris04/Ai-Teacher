from django.db import models
from django.conf import settings


class FlashcardDeck(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="decks"
    )
    document = models.ForeignKey(
        "documents.Document", on_delete=models.CASCADE, related_name="decks"
    )
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "flashcard_decks"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class Flashcard(models.Model):
    REVIEW_CHOICES = [
        ("new", "New"),
        ("learning", "Learning"),
        ("review", "Review"),
        ("mastered", "Mastered"),
    ]

    deck = models.ForeignKey(FlashcardDeck, on_delete=models.CASCADE, related_name="cards")
    front = models.TextField()
    back = models.TextField()
    hint = models.TextField(blank=True)
    review_status = models.CharField(max_length=15, choices=REVIEW_CHOICES, default="new")
    ease_factor = models.FloatField(default=2.5)
    interval = models.PositiveIntegerField(default=1)
    repetitions = models.PositiveIntegerField(default=0)
    next_review = models.DateField(null=True, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "flashcards"
        ordering = ["order"]

    def __str__(self):
        return self.front[:60]
