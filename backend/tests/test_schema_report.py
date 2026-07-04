import json
import os
import sys
import unittest

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.data_loader.schema_profiler import generate_schema_report
from backend.pipeline.orchestrator import build_mimic_pipeline


class TestMIMICSchemaReport(unittest.TestCase):
    def test_schema_report_is_generated_from_real_tables(self):
        report = generate_schema_report(
            data_root=os.path.join("database", "mimic-iv-clinical-database-demo-2.2")
        )
        self.assertIn("patients", report["tables"])
        self.assertIn("admissions", report["tables"])
        self.assertIn("diagnoses_icd", report["tables"])
        self.assertGreater(report["tables"]["patients"]["rows"], 0)
        self.assertTrue(any(table in report["relationships"]["subject_id"] for table in ["patients", "admissions", "diagnoses_icd"]))

    def test_pipeline_builds_real_analysis_artifacts(self):
        build_mimic_pipeline(force_rebuild=True)
        report_path = os.path.join("backend", "data", "mimic_schema_report.json")
        self.assertTrue(os.path.exists(report_path))
        with open(report_path, "r", encoding="utf-8") as handle:
            payload = json.load(handle)
        self.assertIn("tables", payload)
        self.assertIn("relationships", payload)


if __name__ == "__main__":
    unittest.main()
