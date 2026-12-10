from collections import defaultdict
import time
import uuid
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)


class SecurityAndRequestIdMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        req_id = request.headers.get("X-Request-Id") or f"req_{uuid.uuid4().hex[:12]}"
        request.state.request_id = req_id

        # Rate limiting on mutating auth & makkal endpoints (60 req/min per IP+path prefix)
        if request.method == "POST" and (
            request.url.path.startswith("/api/v1/auth/") or request.url.path.startswith("/api/v1/makkal/")
        ):
            client_ip = request.client.host if request.client else "unknown"
            key = f"{client_ip}:{request.url.path}"
            now = time.time()
            window = [t for t in _RATE_BUCKETS[key] if now - t < 60.0]
            if len(window) >= 60:
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": {
                            "code": "RATE_LIMIT_EXCEEDED",
                            "message_en": "Too many requests. Please wait a minute before retrying.",
                            "message_ta": "அதிக கோரிக்கைகள். தயவுசெய்து ஒரு நிமிடம் கழித்து முயற்சிக்கவும்.",
                        }
                    },
                    headers={"X-Request-Id": req_id, "Retry-After": "60"},
                )
            window.append(now)
            _RATE_BUCKETS[key] = window

        response = await call_next(request)
        response.headers["X-Request-Id"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(self), microphone=(self)"
        return response
