from django.urls import path
from .views import GenerateQuizView, QuizListView, QuizDetailView, SubmitQuizView, QuizResultListView

urlpatterns = [
    path("generate/<int:document_id>/", GenerateQuizView.as_view(), name="quiz-generate"),
    path("", QuizListView.as_view(), name="quiz-list"),
    path("<int:pk>/", QuizDetailView.as_view(), name="quiz-detail"),
    path("submit/", SubmitQuizView.as_view(), name="quiz-submit"),
    path("results/", QuizResultListView.as_view(), name="quiz-results"),
]
