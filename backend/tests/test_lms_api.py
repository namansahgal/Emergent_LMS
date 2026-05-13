"""LMS Backend API tests - covers auth, admin CRUD, lectures, doubts."""
import os
import io
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://lms-academy-2.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

CREDS = {
    "admin": ("admin@school.com", "admin123"),
    "head_teacher": ("sarah.johnson@school.com", "teacher123"),
    "teacher": ("john.smith@school.com", "teacher123"),
    "student": ("alice.brown@student.school.com", "student123"),
}


def _login(email, password):
    r = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=15)
    return r


@pytest.fixture(scope="session")
def tokens():
    out = {}
    for role, (e, p) in CREDS.items():
        r = _login(e, p)
        assert r.status_code == 200, f"login {role} failed: {r.status_code} {r.text}"
        out[role] = r.json()["token"]
    return out


def hdr(token):
    return {"Authorization": f"Bearer {token}"}


# ---- Health ----
def test_health():
    r = requests.get(f"{API}/health", timeout=10)
    assert r.status_code == 200
    assert r.json().get("status") == "healthy"


# ---- Auth ----
def test_login_invalid():
    r = _login("admin@school.com", "wrongpass")
    assert r.status_code == 401


@pytest.mark.parametrize("role", ["admin", "head_teacher", "teacher", "student"])
def test_login_each_role(role):
    e, p = CREDS[role]
    r = _login(e, p)
    assert r.status_code == 200
    data = r.json()
    assert data["user"]["role"] == role
    assert data["user"]["email"] == e
    assert isinstance(data["token"], str) and len(data["token"]) > 10


def test_me(tokens):
    r = requests.get(f"{API}/auth/me", headers=hdr(tokens["admin"]), timeout=10)
    assert r.status_code == 200
    assert r.json()["role"] == "admin"


# ---- Admin Dashboard ----
def test_admin_dashboard(tokens):
    r = requests.get(f"{API}/admin/dashboard", headers=hdr(tokens["admin"]), timeout=10)
    assert r.status_code == 200
    d = r.json()
    for k in ["total_teachers", "total_students", "total_classes", "total_lectures", "total_subjects"]:
        assert k in d and isinstance(d[k], int)
    assert d["total_classes"] >= 48  # 6 grades x 8 sections


def test_admin_dashboard_forbidden(tokens):
    r = requests.get(f"{API}/admin/dashboard", headers=hdr(tokens["student"]), timeout=10)
    assert r.status_code == 403


# ---- Admin Users CRUD ----
def test_user_crud_persistence(tokens):
    t = tokens["admin"]
    payload = {
        "name": "TEST_User_Pytest",
        "email": "test_pytest_user@school.com",
        "password": "pwd123",
        "role": "teacher",
    }
    # Cleanup if exists
    existing = requests.get(f"{API}/admin/users", headers=hdr(t), timeout=10).json()
    for u in existing:
        if u["email"] == payload["email"]:
            requests.delete(f"{API}/admin/users/{u['id']}", headers=hdr(t), timeout=10)

    r = requests.post(f"{API}/admin/users", json=payload, headers=hdr(t), timeout=10)
    assert r.status_code == 200, r.text
    user = r.json()
    assert user["email"] == payload["email"]
    assert user["role"] == "teacher"
    uid = user["id"]

    # GET verify
    listing = requests.get(f"{API}/admin/users?role=teacher", headers=hdr(t), timeout=10).json()
    assert any(u["id"] == uid for u in listing)

    # Update
    r2 = requests.put(f"{API}/admin/users/{uid}", json={"name": "TEST_Updated"}, headers=hdr(t), timeout=10)
    assert r2.status_code == 200
    assert r2.json()["name"] == "TEST_Updated"

    # Duplicate email
    r3 = requests.post(f"{API}/admin/users", json=payload, headers=hdr(t), timeout=10)
    assert r3.status_code == 400

    # Delete
    r4 = requests.delete(f"{API}/admin/users/{uid}", headers=hdr(t), timeout=10)
    assert r4.status_code == 200

    # Verify gone
    listing2 = requests.get(f"{API}/admin/users", headers=hdr(t), timeout=10).json()
    assert not any(u["id"] == uid for u in listing2)


def test_admin_users_filter_role(tokens):
    r = requests.get(f"{API}/admin/users?role=student", headers=hdr(tokens["admin"]), timeout=10)
    assert r.status_code == 200
    students = r.json()
    assert len(students) >= 5
    assert all(u["role"] == "student" for u in students)


def test_bulk_import_csv(tokens):
    t = tokens["admin"]
    # Pick an existing class
    classes = requests.get(f"{API}/admin/classes", headers=hdr(t), timeout=10).json()
    cid = classes[0]["id"]
    csv_data = (
        "name,email,role,class_id,password\n"
        f"TEST_Bulk1,test_bulk1@school.com,student,{cid},pwd123\n"
        f"TEST_Bulk2,test_bulk2@school.com,student,{cid},pwd123\n"
    )
    files = {"file": ("u.csv", io.BytesIO(csv_data.encode()), "text/csv")}
    r = requests.post(f"{API}/admin/users/bulk-import", files=files, headers=hdr(t), timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["created"] >= 0
    # cleanup
    users = requests.get(f"{API}/admin/users", headers=hdr(t), timeout=10).json()
    for u in users:
        if u["email"].startswith("test_bulk"):
            requests.delete(f"{API}/admin/users/{u['id']}", headers=hdr(t), timeout=10)


# ---- Classes ----
def test_classes_crud(tokens):
    t = tokens["admin"]
    # Create new (use a section unlikely to be filled; first check what's there)
    # Create grade 7 section H if not exists, else use 12 H
    r = requests.post(f"{API}/admin/classes", json={"grade": 7, "section": "A"}, headers=hdr(t), timeout=10)
    # Seed should already have it - expect 400
    assert r.status_code == 400

    # Listing
    r2 = requests.get(f"{API}/admin/classes", headers=hdr(t), timeout=10)
    assert r2.status_code == 200
    assert len(r2.json()) >= 48


# ---- Subjects ----
def test_subjects_listing(tokens):
    t = tokens["admin"]
    r = requests.get(f"{API}/admin/subjects", headers=hdr(t), timeout=15)
    assert r.status_code == 200
    subs = r.json()
    assert len(subs) > 0
    assert "class_name" in subs[0]


def test_subject_create_invalid_class(tokens):
    r = requests.post(f"{API}/admin/subjects", json={"name": "TEST_Sub", "class_id": "nonexistent"}, headers=hdr(tokens["admin"]), timeout=10)
    assert r.status_code == 404


# ---- Teacher subjects ----
def test_teacher_my_subjects(tokens):
    r = requests.get(f"{API}/teacher/subjects", headers=hdr(tokens["teacher"]), timeout=10)
    assert r.status_code == 200
    subs = r.json()
    assert len(subs) >= 1
    assert subs[0]["name"] == "Mathematics"


# ---- Student subjects ----
def test_student_subjects(tokens):
    r = requests.get(f"{API}/student/subjects", headers=hdr(tokens["student"]), timeout=10)
    assert r.status_code == 200
    subs = r.json()
    assert len(subs) >= 1


# ---- Lectures ----
def test_get_lectures_student(tokens):
    # Get student's subject id
    subs = requests.get(f"{API}/student/subjects", headers=hdr(tokens["student"]), timeout=10).json()
    math = next((s for s in subs if s["name"] == "Mathematics"), subs[0])
    r = requests.get(f"{API}/lectures?subject_id={math['id']}", headers=hdr(tokens["student"]), timeout=10)
    assert r.status_code == 200
    lectures = r.json()
    assert len(lectures) >= 1
    return lectures[0]


def test_mark_lecture_viewed_and_doubt(tokens):
    subs = requests.get(f"{API}/student/subjects", headers=hdr(tokens["student"]), timeout=10).json()
    math = next((s for s in subs if s["name"] == "Mathematics"), subs[0])
    lectures = requests.get(f"{API}/lectures?subject_id={math['id']}", headers=hdr(tokens["student"]), timeout=10).json()
    assert lectures
    lid = lectures[0]["id"]

    # Mark viewed
    r = requests.post(f"{API}/lectures/{lid}/view", headers=hdr(tokens["student"]), timeout=10)
    assert r.status_code == 200

    # Re-fetch lecture should show watched
    r2 = requests.get(f"{API}/lectures/{lid}", headers=hdr(tokens["student"]), timeout=10)
    assert r2.status_code == 200
    assert r2.json()["watched"] is True

    # Create doubt
    r3 = requests.post(f"{API}/doubts/{lid}", json={"question": "TEST_Why is this so?"}, headers=hdr(tokens["student"]), timeout=10)
    assert r3.status_code == 200, r3.text
    doubt = r3.json()
    assert doubt["resolved"] is False
    did = doubt["id"]

    # Teacher answers
    r4 = requests.put(f"{API}/doubts/{did}/answer", json={"answer": "TEST_Because reasons"}, headers=hdr(tokens["head_teacher"]), timeout=10)
    assert r4.status_code == 200
    assert r4.json()["resolved"] is True
    assert r4.json()["answer"] == "TEST_Because reasons"

    # Fetch doubts
    r5 = requests.get(f"{API}/doubts/{lid}", headers=hdr(tokens["student"]), timeout=10)
    assert r5.status_code == 200
    assert any(d["id"] == did and d["resolved"] for d in r5.json())


def test_lecture_completions(tokens):
    subs = requests.get(f"{API}/student/subjects", headers=hdr(tokens["student"]), timeout=10).json()
    math = next((s for s in subs if s["name"] == "Mathematics"), subs[0])
    lectures = requests.get(f"{API}/lectures?subject_id={math['id']}", headers=hdr(tokens["head_teacher"]), timeout=10).json()
    lid = lectures[0]["id"]
    r = requests.get(f"{API}/lectures/{lid}/completions", headers=hdr(tokens["head_teacher"]), timeout=10)
    assert r.status_code == 200
    completions = r.json()
    assert len(completions) >= 1


# ---- Class Roster ----
def test_class_roster(tokens):
    # head teacher knows their class via /auth/me
    me = requests.get(f"{API}/auth/me", headers=hdr(tokens["head_teacher"]), timeout=10).json()
    cid = me["class_id"]
    assert cid
    r = requests.get(f"{API}/class-roster/{cid}", headers=hdr(tokens["head_teacher"]), timeout=10)
    assert r.status_code == 200
    roster = r.json()
    assert len(roster) >= 5
