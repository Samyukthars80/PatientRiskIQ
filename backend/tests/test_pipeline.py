import os
import sys
import unittest

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.database.sqlite_store import MIMICSQLiteStore
from backend.pipeline.orchestrator import build_mimic_pipeline


class TestPatientRiskIQPipeline(unittest.TestCase):
    def test_mimic_pipeline_builds_database(self):
        db_path = os.path.join("backend", "data", "cache.db")
        if os.path.exists(db_path):
            try:
                os.remove(db_path)
            except PermissionError:
                pass
        summary = build_mimic_pipeline(force_rebuild=True)
        self.assertTrue(os.path.exists(db_path))
        self.assertGreater(summary["patient_count"], 0)
        self.assertGreater(summary["admission_count"], 0)
        self.assertGreater(summary["timeline_count"], 0)

    def test_store_serializes_patient_rows_without_sqlalchemy_state(self):
        build_mimic_pipeline(force_rebuild=True)
        store = MIMICSQLiteStore(db_path=os.path.join("backend", "data", "cache.db"))
        rows = store.list_patients(limit=1)
        self.assertTrue(rows)
        patient = store.get_patient(rows[0]["subject_id"])
        self.assertIsInstance(patient, dict)
        self.assertNotIn("_sa_instance_state", patient)
        self.assertIn("subject_id", patient)


if __name__ == "__main__":
    unittest.main()
