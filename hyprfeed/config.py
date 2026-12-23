import hashlib
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("DATA_DIR", BASE_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)


def _secret_key() -> str:
    """Use SECRET_KEY from the environment, otherwise persist one in the data dir
    so sessions survive restarts."""
    env = os.environ.get("SECRET_KEY")
    if env:
        return env
    keyfile = DATA_DIR / ".secret_key"
    if keyfile.exists():
        return keyfile.read_text().strip()
    key = secrets.token_hex(32)
    keyfile.write_text(key)
    keyfile.chmod(0o600)
    return key


def _cookie_name(kind: str, key: str) -> str:
    """Named after the secret key, so each install has its own. Browsers share
    cookies between the ports of one host: under Flask's default names, any
    other app at the same address signed this one out when it set its own."""
    return f"hyprfeed_{kind}_{hashlib.blake2b(key.encode(), digest_size=4).hexdigest()}"


class Config:
    SECRET_KEY = _secret_key()
    SESSION_COOKIE_NAME = _cookie_name("session", SECRET_KEY)
    REMEMBER_COOKIE_NAME = _cookie_name("remember", SECRET_KEY)
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", f"sqlite:///{DATA_DIR / 'hyprfeed.db'}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Cloudflare Turnstile — leave unset to disable the challenge (e.g. local dev).
    TURNSTILE_SITE_KEY = os.environ.get("TURNSTILE_SITE_KEY", "")
    TURNSTILE_SECRET_KEY = os.environ.get("TURNSTILE_SECRET_KEY", "")

    ALLOW_REGISTRATION = os.environ.get("ALLOW_REGISTRATION", "1") != "0"

    # Fetch feeds from loopback, LAN and other non-public addresses. Off by
    # default so a user can't make the server reach internal services (SSRF).
    ALLOW_PRIVATE_FEEDS = os.environ.get("ALLOW_PRIVATE_FEEDS", "0") == "1"

    # Background refresh cadence, in minutes. 0 disables the refresher thread.
    REFRESH_MINUTES = int(os.environ.get("REFRESH_MINUTES", "15"))

    ENTRIES_PER_PAGE = 36
    # Per-feed retention: older entries beyond this are pruned on refresh.
    MAX_ENTRIES_PER_FEED = int(os.environ.get("MAX_ENTRIES_PER_FEED", "300"))
