import os
import sys
import unittest

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.data_loader.mimic_loader import MIMICDataLoader
from backend.pipeline.orchestrator import build_mimic_pipeline


class TestMIMICPipeline(unittest.TestCase):
    def test_loader_discovers_mimic_tables(self):
        loader = MIMICDataLoader(data_root=os.path.join("database", "mimic-iv-clinical-database-demo-2.2"))
        tables = loader.discover_tables()
        self.assertIn("patients", tables)
        self.assertIn("admissions", tables)
        self.assertIn("diagnoses_icd", tables)
        self.assertIn("labevents", tables)

    def test_pipeline_builds_database(self):
        db_path = os.path.join("backend", "data", "cache.db")
        if os.path.exists(db_path):
            os.remove(db_path)

        summary = build_mimic_pipeline(force_rebuild=True)
        self.assertTrue(os.path.exists(db_path))
        self.assertGreater(summary["patient_count"], 0)
        self.assertGreater(summary["admission_count"], 0)
        self.assertGreater(summary["timeline_count"], 0)


if __name__ == "__main__":
    unittest.main()
