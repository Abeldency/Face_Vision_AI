"""
End-to-end integration test for FaceVisionAI backend.
Tests: login → enroll person → upload photo → recognize image → history
"""
import sys, requests, json, os

BASE_URL = "http://127.0.0.1:8000"
TEST_IMAGE = r"D:\AI_PROJECTS\FaceVisionAI\test_images\Tom_Hanks.png"
PERSON_NAME = "Tom Hanks Test"

PASS = "[PASS]"
FAIL = "[FAIL]"
INFO = "[INFO]"

results = []

def check(label, condition, detail=""):
    icon = PASS if condition else FAIL
    msg = f"{icon} {label}"
    if detail:
        msg += f" — {detail}"
    print(msg)
    results.append((label, condition))
    return condition

# ── 1. Health check ──────────────────────────────────────────────────────────
resp = requests.get(f"{BASE_URL}/health")
check("Health endpoint", resp.status_code == 200, resp.json().get("face_recognition", "?"))

# ── 2. Login ─────────────────────────────────────────────────────────────────
resp = requests.post(f"{BASE_URL}/auth/login", data={"username": "admin", "password": "admin123"})
ok = check("Admin login", resp.status_code == 200, f"HTTP {resp.status_code}")
if not ok:
    print("  Response:", resp.text)
    sys.exit(1)

token = resp.json()["access_token"]
headers = {"Authorization": f"Bearer {token}"}

# ── 3. List people ────────────────────────────────────────────────────────────
resp = requests.get(f"{BASE_URL}/people/", headers=headers)
check("List people", resp.status_code == 200, f"{len(resp.json())} person(s) found")
people = resp.json()

# ── 4. Enroll new person (skip if already exists) ────────────────────────────
existing = next((p for p in people if p["name"] == PERSON_NAME), None)
if existing:
    person_id = existing["id"]
    print(f"{INFO} Person '{PERSON_NAME}' already exists (id={person_id}), skipping enroll")
else:
    resp = requests.post(f"{BASE_URL}/people/", json={"name": PERSON_NAME}, headers=headers)
    ok = check("Enroll new person", resp.status_code == 201, resp.json().get("name", resp.text))
    if not ok:
        print("  Response:", resp.text)
        sys.exit(1)
    person_id = resp.json()["id"]

# ── 5. Upload face photo ──────────────────────────────────────────────────────
if not os.path.exists(TEST_IMAGE):
    print(f"{FAIL} Test image not found: {TEST_IMAGE}")
    sys.exit(1)

with open(TEST_IMAGE, "rb") as f:
    resp = requests.post(
        f"{BASE_URL}/people/{person_id}/photos",
        files={"files": ("tom_hanks.png", f, "image/png")},
        headers=headers,
    )
ok = check("Upload face photo", resp.status_code == 200, resp.text[:120])

# Give the DB a moment
import time; time.sleep(0.5)

# ── 6. Verify embedding was extracted ────────────────────────────────────────
resp = requests.get(f"{BASE_URL}/people/", headers=headers)
updated = next((p for p in resp.json() if p["id"] == person_id), {})
emb_count = updated.get("embedding_count", 0)
img_count  = updated.get("image_count", 0)
check("Photo saved (image_count > 0)", img_count > 0, f"image_count={img_count}")
check("Face embedding extracted (embedding_count > 0)", emb_count > 0,
      f"embedding_count={emb_count}  <- 0 means no face detected in photo")

# ── 7. Recognize same image ───────────────────────────────────────────────────
with open(TEST_IMAGE, "rb") as f:
    resp = requests.post(
        f"{BASE_URL}/recognize/image",
        files={"file": ("tom_hanks.png", f, "image/png")},
        headers=headers,
    )
ok = check("Recognize image endpoint", resp.status_code == 200, f"HTTP {resp.status_code}")
if ok:
    rec_results = resp.json()
    check("At least one face result returned", len(rec_results) > 0, f"{len(rec_results)} result(s)")
    if rec_results:
        best = rec_results[0]
        name_match = best.get("name") == PERSON_NAME
        conf = best.get("confidence", 0)
        check("Person correctly identified", name_match,
              f"name='{best.get('name')}' conf={conf:.2%}")
        check("Bounding box present", len(best.get("bbox", [])) == 4,
              f"bbox={best.get('bbox')}")
else:
    print("  Response:", resp.text[:300])

# ── 8. History logged ─────────────────────────────────────────────────────────
resp = requests.get(f"{BASE_URL}/history/", headers=headers)
check("History endpoint", resp.status_code == 200, f"{len(resp.json())} event(s)")

# ── Summary ───────────────────────────────────────────────────────────────────
print("\n" + "-" * 50)
passed = sum(1 for _, ok in results if ok)
total  = len(results)
print(f"Results: {passed}/{total} checks passed")
if passed == total:
    print("[SUCCESS] All checks passed — FaceVisionAI is fully operational!")
else:
    failed = [label for label, ok in results if not ok]
    print("Failed checks:", failed)
