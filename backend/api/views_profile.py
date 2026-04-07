from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required

from .models import Profile
from .utils import parse_json, json_error


def validate_profile_payload(payload: dict):
    errors = {}

    # Reglas mínimas (se pueden endurecer)
    project_name = (payload.get("project_name") or "").strip()
    dataset_name = (payload.get("dataset_name") or "").strip()
    target_variable = (payload.get("target_variable") or "").strip()
    problem_type = (payload.get("problem_type") or "").strip()
    notes = payload.get("notes") or ""
    email = (payload.get("email") or "").strip()

    if project_name and len(project_name) < 3:
        errors["project_name"] = "Min 3 characters"
    if dataset_name and len(dataset_name) < 3:
        errors["dataset_name"] = "Min 3 characters"
    if target_variable and len(target_variable) < 2:
        errors["target_variable"] = "Min 2 characters"

    if problem_type and problem_type not in ("classification", "regression"):
        errors["problem_type"] = "Must be classification or regression"

    if notes and len(notes) > 500:
        errors["notes"] = "Max 500 characters"

    if email and "@" not in email:
        errors["email"] = "Invalid email"

    return errors


@login_required
@require_http_methods(["GET", "PATCH"])
def profile_view(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)

    if request.method == "GET":
        return JsonResponse(profile.to_dict())

    # PATCH
    try:
        payload = parse_json(request)
    except ValueError:
        return json_error("Invalid JSON")

    errors = validate_profile_payload(payload)
    if errors:
        return json_error("Validation error", status=400, errors=errors)

    # Actualiza campos de Profile
    for field in [
        "full_name",
        "team_name",
        "university_id",
        "project_name",
        "dataset_name",
        "target_variable",
        "problem_type",
        "model_choice",
        "notes",
    ]:
        if field in payload:
            setattr(profile, field, (payload.get(field) or "").strip() if isinstance(payload.get(field), str) else payload.get(field))

    profile.save()

    # Email vive en User (si viene, se actualiza)
    if "email" in payload:
        request.user.email = (payload.get("email") or "").strip()
        request.user.save()

    return JsonResponse({"detail": "Profile updated", "profile": profile.to_dict()})
