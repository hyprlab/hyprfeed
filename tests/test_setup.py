"""The setup wizard makes one admin, however the requests are timed."""

import io
import json
import os
import re
import tempfile
import threading

import pytest

# The config makes its data folder and secret key on import: keep them out of
# the working tree.
os.environ.setdefault("DATA_DIR", tempfile.mkdtemp(prefix="hyprfeed-test-"))

from hyprfeed import create_app, setup  # noqa: E402
from hyprfeed.config import Config  # noqa: E402
from hyprfeed.models import User  # noqa: E402


@pytest.fixture
def app(tmp_path, monkeypatch):
    class TestConfig(Config):
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{tmp_path / 'test.db'}"
        REFRESH_MINUTES = 0

    monkeypatch.setitem(setup._completed, "done", False)
    return create_app(TestConfig)


def visitor(app):
    """A client with its own session, and its CSRF token."""
    client = app.test_client()
    page = client.get("/setup").get_data(as_text=True)
    return client, re.search(r'name="csrf" content="([^"]+)"', page).group(1)


def body(name):
    return json.dumps({"username": f"{name}@example.com", "password": "long enough"}).encode()


def submit(client, token, name, **kwargs):
    kwargs.setdefault("data", body(name))
    return client.post("/setup", headers={"X-CSRF": token},
                       content_type="application/json", **kwargs).status_code


def admins(app):
    with app.app_context():
        return [u.username for u in User.query.filter_by(is_admin=True)]


def test_a_request_held_open_during_setup_gets_no_account(app):
    owner, late = visitor(app), visitor(app)

    class HeldBody(io.BytesIO):
        """Arrives only once the owner has finished the wizard."""
        def _wait(self):
            if not self.tell():
                thread = threading.Thread(target=lambda: codes.append(submit(*owner, "owner")))
                thread.start()
                thread.join()

        def read(self, *args):
            self._wait()
            return super().read(*args)

        def readinto(self, buffer):
            self._wait()
            return super().readinto(buffer)

    codes = []
    data = body("late")
    held = submit(*late, "late", data=None, input_stream=HeldBody(data), content_length=len(data))
    assert codes[0] == 200
    assert held == 409
    assert admins(app) == ["owner@example.com"]


def test_parallel_requests_make_one_admin(app):
    visitors = [visitor(app) for _ in range(8)]
    together = threading.Barrier(len(visitors))
    codes = []

    def go(number, client, token):
        together.wait()
        codes.append(submit(client, token, f"user{number}"))

    threads = [threading.Thread(target=go, args=(i, *v)) for i, v in enumerate(visitors)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert sorted(codes) == [200] + [409] * 7
    assert len(admins(app)) == 1


def test_registering_never_makes_an_admin(app):
    client, token = visitor(app)
    form = {"_csrf": token, "username": "new@example.com",
            "password": "long enough", "confirm": "long enough"}
    assert client.post("/register", data=form).location == "/setup"
    assert submit(*visitor(app), "owner") == 200
    assert client.post("/register", data=form).status_code == 302
    assert admins(app) == ["owner@example.com"]


def test_sign_out_asks_first(app):
    client, token = visitor(app)
    assert submit(client, token, "owner") == 200
    html = client.get("/").get_data(as_text=True)
    assert 'popovertarget="sign-out-ask"' in html and "Sign out of Hyprfeed?" in html
    assert "ui/js/popover.js" in html  # what places the question over the account card
