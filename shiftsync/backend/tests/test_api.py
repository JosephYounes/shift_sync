import pytest
from app import create_app, db as _db

TEST_CONFIG = {
    "TESTING": True,
    "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
    "JWT_SECRET_KEY": "test-secret-key-that-is-long-enough-for-hmac",
    "JWT_TOKEN_LOCATION": ["cookies"],
    "JWT_COOKIE_SECURE": False,
    "JWT_COOKIE_SAMESITE": "Lax",
    "JWT_COOKIE_CSRF_PROTECT": False,
}


@pytest.fixture
def app():
    app = create_app(TEST_CONFIG)
    with app.app_context():
        _db.create_all()
        yield app
        _db.drop_all()


@pytest.fixture
def client(app):
    # Use session-aware test client so cookies persist between requests
    return app.test_client(use_cookies=True)


def signup(client, email="worker@test.com", role="worker", password="pass123", location="Store A"):
    return client.post("/api/auth/signup", json={
        "name": "Test User",
        "email": email,
        "password": password,
        "role": role,
        "location": location,
    })


def login(client, email, password="pass123"):
    return client.post("/api/auth/login", json={"email": email, "password": password})


# --- Auth Tests ---

def test_signup(client):
    r = signup(client)
    assert r.status_code == 201
    data = r.get_json()
    assert data["user"]["email"] == "worker@test.com"
    assert data["user"]["role"] == "worker"


def test_signup_duplicate_email(client):
    signup(client)
    r = signup(client)
    assert r.status_code == 409


def test_signup_invalid_role(client):
    r = client.post("/api/auth/signup", json={
        "name": "Bad Role", "email": "bad@test.com",
        "password": "pass123", "role": "admin", "location": "Store A",
    })
    assert r.status_code == 400


def test_login_success(client):
    signup(client)
    r = login(client, "worker@test.com")
    assert r.status_code == 200
    assert r.get_json()["user"]["email"] == "worker@test.com"


def test_login_wrong_password(client):
    signup(client)
    r = login(client, "worker@test.com", "wrong")
    assert r.status_code == 401


def test_me_authenticated(client):
    signup(client)
    login(client, "worker@test.com")
    r = client.get("/api/auth/me")
    assert r.status_code == 200
    assert r.get_json()["user"]["role"] == "worker"


# --- Shift Tests ---

def test_create_shift(client):
    signup(client, email="worker@test.com", role="worker")
    login(client, "worker@test.com")
    r = client.post("/api/shifts/", json={
        "date": "2025-08-01", "start_time": "09:00", "end_time": "17:00", "note": "Need coverage",
    })
    assert r.status_code == 201
    assert r.get_json()["shift"]["status"] == "open"


def test_get_open_shifts(client):
    signup(client, email="worker@test.com", role="worker")
    login(client, "worker@test.com")
    client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    r = client.get("/api/shifts/")
    assert r.status_code == 200
    assert "shifts" in r.get_json()


def test_delete_own_shift(client):
    signup(client, email="worker@test.com", role="worker")
    login(client, "worker@test.com")
    r = client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    shift_id = r.get_json()["shift"]["id"]
    r = client.delete(f"/api/shifts/{shift_id}")
    assert r.status_code == 200


def test_worker_cannot_see_all_shifts(client):
    signup(client, email="worker@test.com", role="worker")
    login(client, "worker@test.com")
    r = client.get("/api/shifts/all")
    assert r.status_code == 403


def test_manager_can_see_all_shifts(client):
    signup(client, email="manager@test.com", role="manager")
    login(client, "manager@test.com")
    r = client.get("/api/shifts/all")
    assert r.status_code == 200


# --- Swap Request Tests ---

def test_volunteer_for_shift(client):
    # Worker 1 posts shift
    signup(client, email="worker1@test.com", role="worker")
    login(client, "worker1@test.com")
    r = client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    shift_id = r.get_json()["shift"]["id"]

    # Worker 2 volunteers
    signup(client, email="worker2@test.com", role="worker")
    login(client, "worker2@test.com")
    r = client.post("/api/swaps/", json={"shift_id": shift_id})
    assert r.status_code == 201
    assert r.get_json()["swap_request"]["status"] == "pending"


def test_cannot_cover_own_shift(client):
    signup(client, email="worker@test.com", role="worker")
    login(client, "worker@test.com")
    r = client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    shift_id = r.get_json()["shift"]["id"]
    r = client.post("/api/swaps/", json={"shift_id": shift_id})
    assert r.status_code == 400


def test_worker_cannot_approve_swap(client):
    signup(client, email="worker1@test.com", role="worker")
    login(client, "worker1@test.com")
    r = client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    shift_id = r.get_json()["shift"]["id"]

    signup(client, email="worker2@test.com", role="worker")
    login(client, "worker2@test.com")
    r = client.post("/api/swaps/", json={"shift_id": shift_id})
    swap_id = r.get_json()["swap_request"]["id"]

    r = client.patch(f"/api/swaps/{swap_id}/approve")
    assert r.status_code == 403


def test_manager_approve_swap_covers_shift(client):
    # Worker posts shift
    signup(client, email="worker1@test.com", role="worker")
    login(client, "worker1@test.com")
    r = client.post("/api/shifts/", json={"date": "2025-08-01", "start_time": "09:00", "end_time": "17:00"})
    shift_id = r.get_json()["shift"]["id"]

    # Worker 2 volunteers
    signup(client, email="worker2@test.com", role="worker")
    login(client, "worker2@test.com")
    r = client.post("/api/swaps/", json={"shift_id": shift_id})
    swap_id = r.get_json()["swap_request"]["id"]

    # Manager approves
    signup(client, email="manager@test.com", role="manager")
    login(client, "manager@test.com")
    r = client.patch(f"/api/swaps/{swap_id}/approve", json={"manager_note": "Approved!"})
    assert r.status_code == 200
    assert r.get_json()["swap_request"]["status"] == "approved"

    # Shift should now be covered
    r = client.get(f"/api/shifts/{shift_id}")
    assert r.get_json()["shift"]["status"] == "covered"
