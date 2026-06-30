from django.urls import path
from .views import GenerateStudyPlanView, StudyPlanListView, StudyPlanDetailView, UpdateSessionStatusView

urlpatterns = [
    path("generate/<int:document_id>/", GenerateStudyPlanView.as_view(), name="plan-generate"),
    path("", StudyPlanListView.as_view(), name="plan-list"),
    path("<int:pk>/", StudyPlanDetailView.as_view(), name="plan-detail"),
    path("sessions/<int:session_id>/", UpdateSessionStatusView.as_view(), name="session-update"),
]
