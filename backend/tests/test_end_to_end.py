import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from main import app


def test_full_undo_workflows():
    with TestClient(app) as client:
        # 1. Health & Demo Profiles
        r_health = client.get("/api/health")
        assert r_health.status_code == 200
        assert r_health.json()["status"] == "ok"

        r_demo = client.get("/api/demo/profiles")
        assert r_demo.status_code == 200
        profiles = r_demo.json()["profiles"]
        assert len(profiles) == 5

        # 2. Verify Elderly Mobility Demo Profile blocks Jumping Jacks & adapts workout
        tok_elderly = client.post("/api/auth/demo-login", json={"demo_key": "elderly_mobility"}).json()["access_token"]
        h_elderly = {"Authorization": f"Bearer {tok_elderly}"}

        r_wk_elderly = client.post(
            "/api/exercises/build-workout",
            json={"exercise_id": "jumping_jacks", "target_calories": 100},
            headers=h_elderly,
        )
        assert r_wk_elderly.status_code == 200
        wk_e = r_wk_elderly.json()
        assert wk_e["alternative_used"] is True
        assert wk_e["selected_exercise_id"] != "jumping_jacks"
        assert wk_e["estimated_calories_max"] >= wk_e["estimated_calories_min"]

        # 3. Verify Bedridden Demo Profile blocks standing & adjusts unrealistic target
        tok_bed = client.post("/api/auth/demo-login", json={"demo_key": "bedridden_post_op"}).json()["access_token"]
        h_bed = {"Authorization": f"Bearer {tok_bed}"}
        wk_b = client.post(
            "/api/exercises/build-workout",
            json={"exercise_id": "walking", "target_calories": 150},
            headers=h_bed,
        ).json()
        assert wk_b["alternative_used"] is True
        assert wk_b["selected_exercise_id"] in ("bed_mobility", "breathing_exercises")
        assert wk_b["clearance_required"] is True
        assert wk_b["target_warning"] is not None

        # 4. Verify Food Analyzer differentiates between Diabetic vs Office Worker & respects Allergies
        tok_diab = client.post("/api/auth/demo-login", json={"demo_key": "young_adult_diabetes"}).json()["access_token"]
        h_diab = {"Authorization": f"Bearer {tok_diab}"}
        food_diab = client.post("/api/food/analyze", json={"food_name": "Banana"}, headers=h_diab).json()
        assert food_diab["rating"] == "YELLOW"

        tok_office = client.post("/api/auth/demo-login", json={"demo_key": "office_worker_limited_time"}).json()["access_token"]
        h_office = {"Authorization": f"Bearer {tok_office}"}
        food_office = client.post("/api/food/analyze", json={"food_name": "Banana"}, headers=h_office).json()
        assert food_office["rating"] == "GREEN"

        tok_preg = client.post("/api/auth/demo-login", json={"demo_key": "pregnant_profile"}).json()["access_token"]
        h_preg = {"Authorization": f"Bearer {tok_preg}"}
        food_allergy = client.post("/api/food/analyze", json={"food_name": "Peanut Chutney"}, headers=h_preg).json()
        assert food_allergy["rating"] == "RED"

        # 5. Register fresh patient, run Diagnosis Upload -> Confirm -> AI Assistant Adaptation -> UNDO History
        reg = client.post(
            "/api/auth/register",
            json={"full_name": "Test Patient", "email": "test.patient.undo@example.com", "password": "password123"},
        )
        assert reg.status_code == 200
        tok_new = reg.json()["access_token"]
        h_new = {"Authorization": f"Bearer {tok_new}"}

        # Upload sample diagnosis sheet
        sample_text = r_demo.json()["sample_sheets"][0]["text"]
        up = client.post(
            "/api/diagnosis/upload",
            data={"document_kind": "diagnosis_sheet", "ocr_text": sample_text, "sample_title": "test_sheet.txt"},
            headers=h_new,
        )
        assert up.status_code == 200
        doc_id = up.json()["document_id"]
        assert "Diabetes" in up.json()["extracted"]["detected_condition"]

        # Confirm condition
        conf = client.post(
            "/api/diagnosis/confirm-document",
            json={
                "document_id": doc_id,
                "condition_name": "Type 2 Diabetes Mellitus",
                "status": "confirmed_diagnosis",
                "diagnosed_by": "Dr. Test",
                "selected_medications": up.json()["extracted"]["medications"],
            },
            headers=h_new,
        )
        assert conf.status_code == 200
        assert conf.json()["status"] == "confirmed_diagnosis"

        # Lab report must NOT auto-confirm as confirmed_diagnosis without doctor attribution
        up_lab = client.post(
            "/api/diagnosis/upload",
            data={"document_kind": "lab_report", "ocr_text": "HbA1c: 6.8%", "sample_title": "lab.txt"},
            headers=h_new,
        )
        assert up_lab.json()["extracted"]["diagnosis_certainty"] == "unclear_or_lab_only"

        # AI Assistant: Emergency guard
        chat_emerg = client.post(
            "/api/assistant/chat",
            json={"message": "I suddenly have severe chest pain and difficulty breathing"},
            headers=h_new,
        ).json()
        assert chat_emerg["safety_flag"] == "emergency"
        assert "emergency" in chat_emerg["reply"].lower()

        # AI Assistant: Adaptive knee pain + 10-minute window
        chat_knee = client.post(
            "/api/assistant/chat",
            json={"message": "I cannot do jumping jacks because my knees hurt."},
            headers=h_new,
        ).json()
        assert any(a["type"] == "adaptive_reassessment" for a in chat_knee["actions_taken"])

        chat_time = client.post(
            "/api/assistant/chat",
            json={"message": "I have only 10 minutes today."},
            headers=h_new,
        ).json()
        assert any(a["type"] == "routine_time_updated" and a["minutes"] == 10 for a in chat_time["actions_taken"])

        # UNDO Health History: Undo reversible time change, verify clinical record cannot be silently undone
        hist = client.get("/api/history", headers=h_new).json()["events"]
        rev_ev = next(e for e in hist if e["reversible"] and not e["undone"])
        undo_res = client.post(f"/api/history/undo/{rev_ev['id']}", headers=h_new)
        assert undo_res.status_code == 200
        assert undo_res.json()["undone"] is True

        clin_ev = next(e for e in hist if e["is_clinical_record"])
        undo_clin = client.post(f"/api/history/undo/{clin_ev['id']}", headers=h_new)
        assert undo_clin.status_code == 400

        # Appointments & Medications
        appt = client.post(
            "/api/reminders/appointments",
            json={"doctor_name": "Dr. Rao", "appointment_date": "2026-12-20", "hospital_name": "City Care"},
            headers=h_new,
        )
        assert appt.status_code == 200

        # Name + Password Registration & Login + Daily AI Workout + Pantry Diet + Closed-Loop Health Update
        reg_name = client.post(
            "/api/auth/register",
            json={"full_name": "Priya Nair Test", "password": "secret123"},
        )
        assert reg_name.status_code == 200
        assert reg_name.json()["onboarding_completed"] is False

        login_name = client.post(
            "/api/auth/login",
            json={"identifier": "Priya Nair Test", "password": "secret123"},
        )
        assert login_name.status_code == 200
        h_name = {"Authorization": f"Bearer {login_name.json()['access_token']}"}

        # 2-option AI daily workout suggestion
        wk_daily = client.post(
            "/api/exercises/suggest-daily",
            json={"available_minutes": 20, "selected_exercise_ids": ["walking", "stretching", "chair_exercises"]},
            headers=h_name,
        )
        assert wk_daily.status_code == 200
        assert wk_daily.json()["total_minutes"] == 20
        assert len(wk_daily.json()["blocks"]) >= 1

        # Pantry commodities AI diet plan
        pantry = client.post(
            "/api/food/pantry-diet-plan",
            json={"commodities": ["Idli / Dosa Batter", "Dal / Lentils", "Vegetables / Sabzi", "Eggs"]},
            headers=h_name,
        )
        assert pantry.status_code == 200
        assert len(pantry.json()["meals"]) == 4

        # Closed-loop health update after completing workout & meal
        hs_before = client.get("/api/profile/health-summary", headers=h_name).json()
        log_wk = client.post(
            "/api/profile/log-activity",
            json={"activity_type": "workout", "title": "Walking + Stretching", "minutes": 20},
            headers=h_name,
        )
        assert log_wk.status_code == 200
        hs_after = log_wk.json()["health_summary"]
        assert hs_after["completed_workout_minutes"] >= hs_before["completed_workout_minutes"] + 20
        assert hs_after["readiness_score"] >= hs_before["readiness_score"]

        # Clean up both test users via account deletion endpoint
        assert client.delete("/api/auth/account", headers=h_name).status_code == 200
        del_res = client.delete("/api/auth/account", headers=h_new)
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True

        print("ALL END-TO-END UNDO VERIFICATION CHECKS PASSED!")


if __name__ == "__main__":
    test_full_undo_workflows()
