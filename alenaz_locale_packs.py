"""Reusable, server-side pretranslated UI label packs for Alenaz.

Pack data contains only public interface text, never conversations.
Once a standard language has been translated, future browsers can load its
labels without asking a model. An optional curated prebuilt pack can be committed
at static/locale_packs/<code>.json using the same JSON envelope.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import threading

_PACK_LOCK = threading.RLock()
_PACK_VERSION = 1
_MAX_PACK_BYTES = 500_000
_CODE_RE = re.compile(r"^[a-z]{2}$")
_PREBUILT_ROOT = Path(__file__).resolve().parent / "static" / "locale_packs"


def _source_hash(source):
    """Changes in the UI source invalidate outdated machine translations."""
    raw = json.dumps(source, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]


def _valid_code(code, supported):
    return isinstance(code, str) and bool(_CODE_RE.fullmatch(code)) and code in supported and code != "en"


def _local_pack_dir():
    value = os.getenv("ALENAZ_LOCALE_PACK_CACHE_DIR", "").strip()
    return Path(value).expanduser() if value else Path(__file__).resolve().parent / "locale_cache"


def _pack_contents(path, expected_hash, source):
    try:
        if not path.is_file() or path.stat().st_size > _MAX_PACK_BYTES:
            return {}
        data = json.loads(path.read_text(encoding="utf-8"))
        if (not isinstance(data, dict) or data.get("version") != _PACK_VERSION
                or data.get("source_hash") != expected_hash
                or not isinstance(data.get("translations"), dict)):
            return {}
        return {
            key: value for key, value in data["translations"].items()
            if key in source and isinstance(value, str)
            and 0 < len(value.strip()) <= 900
            and all(ord(c) >= 32 or c in "\n\t" for c in value)
        }
    except (OSError, ValueError, TypeError, UnicodeError):
        return {}


def read_pack(code, source, supported):
    if not _valid_code(code, supported):
        return {}
    digest = _source_hash(source)
    with _PACK_LOCK:
        # Checked-in curated translations are the baseline; runtime translations
        # fill gaps but do not override the curated labels.
        curated = _pack_contents(_PREBUILT_ROOT / (code + ".json"), digest, source)
        if os.getenv("VERCEL"):
            return curated
        generated = _pack_contents(_local_pack_dir() / (code + ".json"), digest, source)
        return {**generated, **curated}


def save_pack(code, translated, source, supported):
    """Save one bounded JSON pack atomically; ignored on serverless hosts."""
    if os.getenv("VERCEL") or not _valid_code(code, supported) or not translated:
        return False
    clean = {
        key: value for key, value in translated.items()
        if key in source and isinstance(value, str)
        and 0 < len(value.strip()) <= 900
        and all(ord(c) >= 32 or c in "\n\t" for c in value)
    }
    if not clean:
        return False
    root = _local_pack_dir()
    digest = _source_hash(source)
    with _PACK_LOCK:
        try:
            root.mkdir(parents=True, exist_ok=True)
            path = root / (code + ".json")
            before = _pack_contents(path, digest, source)
            merged = {**before, **clean}
            data = {
                "version": _PACK_VERSION,
                "source_hash": digest,
                "translations": merged
            }
            encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            if len(encoded) > _MAX_PACK_BYTES:
                return False
            tmp = root / ("." + code + ".tmp")
            tmp.write_bytes(encoded)
            tmp.replace(path)
            return True
        except OSError:
            return False
