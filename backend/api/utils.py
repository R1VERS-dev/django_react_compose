import json
from django.http import JsonResponse

def parse_json(request):
    try:
        raw = request.body.decode("utf-8") if request.body else "{}"
        return json.loads(raw or "{}")
    except Exception:
        raise ValueError("Invalid JSON body")


def json_error(message: str, status: int = 400, **extra):
    payload = {"detail": message}
    payload.update(extra)
    return JsonResponse(payload, status=status)
