from django.urls import path
from .views import ChatListCreateView, ChatDetailView, SendMessageView

urlpatterns = [
    path("", ChatListCreateView.as_view(), name="chat-list"),
    path("<int:pk>/", ChatDetailView.as_view(), name="chat-detail"),
    path("<int:chat_id>/send/", SendMessageView.as_view(), name="chat-send"),
]
