"""Optional Apple Silicon image inference through Draw Things' local HTTP API.

The Alenaz image gateway calls Draw Things on this SAME Mac, not a cloud provider.
No remote URLs or browser-specified endpoints are allowed.
"""
import base64
import binascii
import json
import os
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

IMAGE_BACKENDS = frozenset({"openai", "drawthings"})
DRAWTHINGS_DEFAULT_URL = "http://127.0.0.1:7860"
MAX_DRAWTHINGS_RESPONSE_BYTES = 16 * 1024 * 1024
MAX_IMAGE_DECODED_BYTES = 6 * 1024 * 1024


def image_backend():
    return os.getenv("ALENAZ_IMAGE_BACKEND", "openai").strip().lower()


def drawthings_endpoint():
    """Draw Things must only be called on loopback; never create an SSRF proxy."""
    url = os.getenv("ALENAZ_DRAWTHINGS_URL", DRAWTHINGS_DEFAULT_URL).strip()
    try:
        parsed = urlsplit(url)
        valid = (
            parsed.scheme == "http"
            and parsed.hostname in {"localhost", "127.0.0.1", "::1"}
            and parsed.port is not None
            and 1 <= parsed.port <= 65535
            and parsed.path in {"", "/"}
            and not parsed.username
            and not parsed.password
            and not parsed.query
            and not parsed.fragment
        )
    except ValueError:
        valid = False
    if not valid:
        raise ValueError("Draw Things must run on an HTTP localhost port, without URL paths or credentials.")
    if os.getenv("VERCEL"):
        raise ValueError("Vercel cannot reach Draw Things running on your Mac's localhost.")
    return url.rstrip("/") + "/sdapi/v1/txt2img"


def drawthings_configured():
    if image_backend() != "drawthings":
        return False
    try:
        drawthings_endpoint()
        return True
    except ValueError:
        return False


def generate_drawthings_image(prompt):
    """Generate one small image; avoid large model workloads on an 8 GB Mac.

    Draw Things uses the standard Stable Diffusion WebUI-compatible txt2img
    endpoint. Model selection happens inside the Draw Things app.
    """
    endpoint = drawthings_endpoint()
    data = json.dumps({
        "prompt": prompt,
        "width": 512,
        "height": 512,
        "steps": 16,
        "cfg_scale": 6.5,
        "batch_size": 1,
        "n_iter": 1,
    }).encode("utf-8")
    req = Request(
        endpoint,
        data=data,
        method="POST",
        headers={"Content-Type": "application/json", "Accept": "application/json"},
    )
    with urlopen(req, timeout=240) as resp:
        result_bytes = resp.read(MAX_DRAWTHINGS_RESPONSE_BYTES + 1)
    if not result_bytes or len(result_bytes) > MAX_DRAWTHINGS_RESPONSE_BYTES:
        raise ValueError("Draw Things response was empty or too large.")
    payload = json.loads(result_bytes)
    images = payload.get("images") if isinstance(payload, dict) else None
    if not isinstance(images, list) or not images or not isinstance(images[0], str):
        raise ValueError("Draw Things did not return an image. Open a project and load a model in Draw Things.")
    encoded = images[0].strip()
    if encoded.startswith("data:image/png;base64,"):
        encoded = encoded[len("data:image/png;base64,"):]
    elif encoded.startswith("data:image/jpeg;base64,"):
        encoded = encoded[len("data:image/jpeg;base64,"):]
    if len(encoded) > (MAX_IMAGE_DECODED_BYTES * 4 // 3 + 8):
        raise ValueError("Generated image exceeded the size limit.")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except binascii.Error as exc:
        raise ValueError("Draw Things returned invalid image data.") from exc
    if not raw or len(raw) > MAX_IMAGE_DECODED_BYTES:
        raise ValueError("Generated image exceeded the size limit.")
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        mime = "image/png"
    elif raw.startswith(b"\xff\xd8\xff"):
        mime = "image/jpeg"
    else:
        raise ValueError("Draw Things returned an unsupported image format.")
    return "data:" + mime + ";base64," + encoded
