from django.urls import path
from .views import GenerateFlashcardsView, DeckListView, DeckDetailView, ReviewFlashcardView

urlpatterns = [
    path("generate/<int:document_id>/", GenerateFlashcardsView.as_view(), name="flashcard-generate"),
    path("decks/", DeckListView.as_view(), name="deck-list"),
    path("decks/<int:pk>/", DeckDetailView.as_view(), name="deck-detail"),
    path("review/<int:card_id>/", ReviewFlashcardView.as_view(), name="flashcard-review"),
]
