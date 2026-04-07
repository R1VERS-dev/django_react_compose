import uuid
from datetime import timedelta
from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone

class Profile(models.Model):
    PROBLEM_TYPES = [
        ("classification", "Classification"),
        ("regression", "Regression"),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")

    # Sección: Identidad / Equipo
    full_name = models.CharField(max_length=120, blank=True)
    team_name = models.CharField(max_length=120, blank=True)
    university_id = models.CharField(max_length=60, blank=True)

    # Sección: Proyecto IA
    project_name = models.CharField(max_length=120, blank=True)
    dataset_name = models.CharField(max_length=120, blank=True)
    target_variable = models.CharField(max_length=120, blank=True)
    problem_type = models.CharField(max_length=20, choices=PROBLEM_TYPES, blank=True)
    model_choice = models.CharField(max_length=120, blank=True)

    # Sección: Notas
    notes = models.TextField(blank=True)

    def to_dict(self):
        return {
            "username": self.user.username,
            "email": self.user.email or "",
            "full_name": self.full_name,
            "team_name": self.team_name,
            "university_id": self.university_id,
            "project_name": self.project_name,
            "dataset_name": self.dataset_name,
            "target_variable": self.target_variable,
            "problem_type": self.problem_type,
            "model_choice": self.model_choice,
            "notes": self.notes,
        }

class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    token = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    used_at = models.DateTimeField(null=True, blank=True)

    def is_used(self) -> bool:
        return self.used_at is not None

    def is_expired(self) -> bool:
        return self.created_at < (timezone.now() - timedelta(hours=1))

def dataset_upload_path(instance, filename: str) -> str:
    return f"datasets/user_{instance.user_id}/{instance.dataset_id}/{filename}"

class UploadedDataset(models.Model):
    dataset_id = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    original_name = models.CharField(max_length=255)
    file = models.FileField(upload_to=dataset_upload_path)
    created_at = models.DateTimeField(auto_now_add=True)

    def to_dict(self):
        return {
            "dataset_id": str(self.dataset_id),
            "filename": self.original_name,
            "created_at": self.created_at.isoformat(),
        }
