"""Profile pictures: what is accepted, who sees them, where they show."""
import sqlite3
from contextlib import closing

import pytest

from hyprfeed import create_app
from hyprfeed.avatars import MAX_BYTES
from hyprfeed.models import User, db

from test_setup import app, submit, visitor  # noqa: F401 - app is the fixture


def jpeg(width=256, height=256, tail=b""):
    """The start of a JPEG, as far as the server reads: a JFIF segment, then
    the frame header with the picture's size."""
    return (b"\xff\xd8\xff\xe0\x00\x10JFIF\x00" + bytes(9) + b"\xff\xc0\x00\x11\x08"
            + height.to_bytes(2) + width.to_bytes(2) + bytes(10) + tail)


@pytest.fixture
def owner(app):  # noqa: F811
    client, token = visitor(app)
    assert submit(client, token, "owner") == 200
    return client, token


def register(app, name):  # noqa: F811
    client = app.test_client()
    client.get("/login")
    with client.session_transaction() as session:
        token = session["_csrf"]
    form = {"_csrf": token, "username": f"{name}@example.com",
            "password": "long enough", "confirm": "long enough"}
    assert client.post("/register", data=form).status_code == 302
    return client, token


def save(client, token, data):
    return client.post("/account/avatar", data=data, content_type="image/jpeg",
                       headers={"X-CSRF": token})


def test_a_picture_replaces_the_initial_until_removed(owner):
    client, token = owner
    url = save(client, token, jpeg()).get_json()["url"]
    # The sidebar, the picker and the admin's user list.
    assert client.get("/").get_data(as_text=True).count(f'<img src="{url}" alt="">') == 3
    resp = client.get(url)
    assert (resp.data, resp.mimetype) == (jpeg(), "image/jpeg")
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert save(client, token, jpeg(tail=b"new")).get_json()["url"] != url
    assert client.post("/account/avatar/delete", headers={"X-CSRF": token}).status_code == 200
    assert client.get(url).status_code == 404
    assert '<span class="avatar" id="user-avatar">O</span>' in client.get("/").get_data(as_text=True)


@pytest.mark.parametrize("data, status", [
    (b"", 400),
    (b"<svg xmlns='http://www.w3.org/2000/svg'/>", 400),
    (b"\x89PNG\r\n\x1a\n", 400),
    (jpeg()[:20], 400),
    (jpeg(width=513), 400),
    (jpeg(height=513), 400),
    (b"\xff\xd8\xff" + jpeg()[2:], 400),   # padding, which a browser skips
    (jpeg(tail=bytes(MAX_BYTES)), 413),
])
def test_anything_but_a_small_jpeg_is_refused(owner, data, status):
    assert save(*owner, data).status_code == status


def test_only_its_owner_and_admins_see_it(app, owner):  # noqa: F811
    admin, admin_token = owner
    other, other_token = register(app, "other")
    admins = save(admin, admin_token, jpeg()).get_json()["url"]
    others = save(other, other_token, jpeg()).get_json()["url"]
    assert admin.get(others).status_code == other.get(others).status_code == 200
    assert other.get(admins).status_code == 404
    assert app.test_client().get(admins).status_code == 302


def test_an_older_database_gets_the_columns(app, owner, tmp_path):  # noqa: F811
    with app.app_context():
        db.engine.dispose()
    with closing(sqlite3.connect(tmp_path / "test.db")) as conn:
        conn.execute("ALTER TABLE users DROP COLUMN avatar")
        conn.execute("ALTER TABLE users DROP COLUMN avatar_tag")
        conn.commit()

    class Older(type("Config", (), dict(app.config))):
        pass

    upgraded = create_app(Older)
    with upgraded.app_context():
        assert User.query.one().avatar is None
