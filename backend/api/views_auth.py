import secrets
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import ensure_csrf_cookie
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.utils import timezone

from .models import Profile, PasswordResetToken
from .utils import parse_json, json_error


@ensure_csrf_cookie
@require_http_methods(["GET"])
def csrf_view(request):
    # Solo asegura que se envíe la cookie "csrftoken"
    return JsonResponse({"detail": "CSRF cookie set"})


@require_http_methods(["GET"])
def me_view(request):
    if not request.user.is_authenticated:
        return json_error("Not authenticated", status=401)

    # Asegura perfil existente
    Profile.objects.get_or_create(user=request.user)

    return JsonResponse({
        "username": request.user.username,
        "email": request.user.email or "",
    })


@require_http_methods(["POST"])
def login_view(request):
    try:
        data = parse_json(request)
    except ValueError:
        return json_error("Invalid JSON")

    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if not username or not password:
        return json_error("username and password are required", status=400)

    user = authenticate(request, username=username, password=password)
    if not user:
        return json_error("Invalid credentials", status=401)

    login(request, user)
    Profile.objects.get_or_create(user=user)
    return JsonResponse({"detail": "Logged in"})


@require_http_methods(["POST"])
def logout_view(request):
    if request.user.is_authenticated:
        logout(request)
    return JsonResponse({"detail": "Logged out"})


@require_http_methods(["POST"])
def register_view(request):
    try:
        data = parse_json(request)
    except ValueError:
        return json_error("Invalid JSON")

    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip()
    password1 = data.get("password1") or ""
    password2 = data.get("password2") or ""

    if not username or len(username) < 3:
        return json_error("username must be at least 3 characters", status=400)
    if email and "@" not in email:
        return json_error("email is invalid", status=400)
    if not password1 or len(password1) < 6:
        return json_error("password must be at least 6 characters", status=400)
    if password1 != password2:
        return json_error("passwords do not match", status=400)
    if User.objects.filter(username=username).exists():
        return json_error("username already exists", status=400)

    user = User.objects.create_user(username=username, email=email, password=password1)
    Profile.objects.get_or_create(user=user)

    # En proyecto académico, se puede auto-loguear para UX:
    login(request, user)

    return JsonResponse({"detail": "Registered", "username": username}, status=201)


@require_http_methods(["POST"])
def recovery_request_view(request):
    try:
        data = parse_json(request)
    except ValueError:
        return json_error("Invalid JSON")

    email = (data.get("email") or "").strip()
    if not email or "@" not in email:
        return json_error("email is required", status=400)

    user = User.objects.filter(email=email).first()
    token_value = None

    if user:
        token_value = secrets.token_hex(16)  # 32 chars hex
        PasswordResetToken.objects.create(user=user, token=token_value)

    payload = {"detail": "If the account exists, a recovery token was generated."}
    if settings.DEBUG and token_value:
        payload["token"] = token_value  # solo para pruebas en dev

    return JsonResponse(payload)


@require_http_methods(["POST"])
def recovery_confirm_view(request):
    try:
        data = parse_json(request)
    except ValueError:
        return json_error("Invalid JSON")

    token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""

    if not token:
        return json_error("token is required", status=400)
    if not new_password or len(new_password) < 6:
        return json_error("new_password must be at least 6 characters", status=400)

    reset = PasswordResetToken.objects.filter(token=token).first()
    if not reset:
        return json_error("Invalid token", status=400)
    if reset.is_used():
        return json_error("Token already used", status=400)
    if reset.is_expired():
        return json_error("Token expired", status=400)

    user = reset.user
    user.set_password(new_password)
    user.save()

    reset.used_at = timezone.now()
    reset.save()

    return JsonResponse({"detail": "Password updated"})
