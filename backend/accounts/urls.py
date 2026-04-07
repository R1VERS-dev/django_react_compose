from django.urls import path
from . import views

urlpatterns = [
    path("csrf/", views.csrf),
    path("login/", views.api_login),
    path("logout/", views.api_logout),
    path("me/", views.api_me),
]
