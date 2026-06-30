from django.contrib import admin
from .models import FlashcardDeck, Flashcard

class FlashcardInline(admin.TabularInline):
    model = Flashcard
    extra = 0
    fields = ("front", "back", "review_status", "repetitions")

@admin.register(FlashcardDeck)
class FlashcardDeckAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "created_at")
    inlines = [FlashcardInline]

@admin.register(Flashcard)
class FlashcardAdmin(admin.ModelAdmin):
    list_display = ("front", "review_status", "repetitions", "ease_factor", "next_review")
    list_filter = ("review_status",)
