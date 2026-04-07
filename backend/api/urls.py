from django.urls import path
from .views_auth import (
    csrf_view, me_view, login_view, logout_view,
    register_view, recovery_request_view, recovery_confirm_view
)
from .views_profile import profile_view
from .views_data import (
    upload_csv_view, dataset_meta_view,
    plot_churn_distribution_view, plot_internet_vs_churn_view, plot_tenure_vs_churn_view
)

urlpatterns = [
    # Auth
    path("auth/csrf/", csrf_view),
    path("auth/me/", me_view),
    path("auth/login/", login_view),
    path("auth/logout/", logout_view),
    path("auth/register/", register_view),
    path("auth/recovery/request/", recovery_request_view),
    path("auth/recovery/confirm/", recovery_confirm_view),

    # Profile
    path("profile/", profile_view),

    # Data / Analysis
    path("data/upload/", upload_csv_view),
    path("data/<uuid:dataset_id>/meta/", dataset_meta_view),
    # Adjusting the paths to use the previous URL endings so frontend maps correctly if needed, 
    # but pointing them to the new views for Telco Churn.
    path("data/<uuid:dataset_id>/plot/missing/", plot_churn_distribution_view),
    path("data/<uuid:dataset_id>/plot/histogram/", plot_internet_vs_churn_view),
    path("data/<uuid:dataset_id>/plot/correlation/", plot_tenure_vs_churn_view),
]
