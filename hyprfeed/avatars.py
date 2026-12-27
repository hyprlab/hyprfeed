"""Profile pictures: a small square JPEG on the account's own row, so it is
backed up and deleted with the account.

The browser crops and scales the picture before sending it (ui/js/avatar.js),
so the server needs no image library: it takes only a JPEG and reads its
dimensions, which keeps out scripts (SVG) and pictures that are small to send
but huge to draw.
"""

import hashlib

from flask import Blueprint, Response, abort, jsonify, request
from flask_login import current_user, login_required

from .models import User, db

bp = Blueprint("avatars", __name__)

MAX_BYTES = 256 * 1024
MAX_SIDE = 512
# Tables (DHT, DAC, DQT, DRI), application data and comments.
SEGMENTS = {0xC4, 0xCC, 0xDB, 0xDD, *range(0xE0, 0xF0), 0xFE}


def jpeg_size(data: bytes) -> tuple[int, int] | None:
    """A JPEG's width and height, from its frame header; None for anything
    else, down to padding a browser would skip and so read a different header."""
    if not data.startswith(b"\xff\xd8"):
        return None
    at = 2
    while at + 9 <= len(data) and data[at] == 0xFF:
        marker = data[at + 1]
        # SOF0 to SOF15, less the three of that range that aren't frames.
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(data[at + 7 : at + 9]), int.from_bytes(data[at + 5 : at + 7])
        # Only the segments that may stand before the frame, each with a length.
        if marker not in SEGMENTS:
            return None
        at += 2 + int.from_bytes(data[at + 2 : at + 4])
    return None


@bp.post("/account/avatar")
@login_required
def save():
    data = request.stream.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        return jsonify(error="That picture is too large."), 413
    size = jpeg_size(data)
    if not size or not all(0 < side <= MAX_SIDE for side in size):
        return jsonify(error="A profile picture must be a JPEG of at most "
                             f"{MAX_SIDE} by {MAX_SIDE} pixels."), 400
    current_user.avatar = data
    current_user.avatar_tag = hashlib.sha256(data).hexdigest()[:12]
    db.session.commit()
    return jsonify(ok=True, url=current_user.avatar_url)


@bp.post("/account/avatar/delete")
@login_required
def remove():
    current_user.avatar = current_user.avatar_tag = None
    db.session.commit()
    return jsonify(ok=True)


@bp.get("/avatars/<int:user_id>")
@login_required
def picture(user_id: int):
    """One's own picture, or anyone's for an admin, who sees them in the user
    list. An app that shows people to each other widens this."""
    if user_id != current_user.id and not current_user.is_admin:
        abort(404)
    user = db.session.get(User, user_id)
    if user is None or not user.avatar:
        abort(404)
    resp = Response(user.avatar, mimetype="image/jpeg")
    # The URL carries the picture's tag, so a new picture has a new URL.
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Cache-Control"] = "private, max-age=31536000, immutable"
    return resp
