import gzip
import json
import os
from pathlib import Path
from typing import Any, Dict, List

import pandas as pd


class SchemaProfiler:
    def __init__(self, data_root: str) -> None:
        self.data_root = Path(data_root)

    def _read_table(self, table_name: str) -> pd.DataFrame:
        candidates = [
            self.data_root / "hosp" / f"{table_name}.csv",
            self.data_root / "hosp" / f"{table_name}.csv.gz",
            self.data_root / "icu" / f"{table_name}.csv",
            self.data_root / "icu" / f"{table_name}.csv.gz",
        ]
        for candidate in candidates:
            if candidate.exists():
                if candidate.suffix == ".gz":
                    with gzip.open(candidate, "rt", encoding="utf-8") as handle:
                        return pd.read_csv(handle, low_memory=False)
                return pd.read_csv(candidate, low_memory=False)
        raise FileNotFoundError(table_name)

    def profile(self) -> Dict[str, Any]:
        tables: Dict[str, Dict[str, Any]] = {}
        table_names = []
        for folder in [self.data_root / "hosp", self.data_root / "icu"]:
            if not folder.exists():
                continue
            for path in sorted(folder.iterdir()):
                if path.is_file() and path.name.endswith((".csv", ".csv.gz")):
                    table_names.append(path.stem.replace(".csv", ""))
        table_names = sorted(set(table_names))
        for table_name in table_names:
            try:
                df = self._read_table(table_name)
            except FileNotFoundError:
                continue
            missing_pct = (df.isna().mean() * 100).round(2).to_dict()
            tables[table_name] = {
                "rows": int(len(df)),
                "columns": list(df.columns),
                "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
                "missing_pct": {k: float(v) for k, v in missing_pct.items()},
                "duplicate_pct": round(float(df.duplicated().mean() * 100), 2),
            }

        relationships = {
            "subject_id": [name for name in tables if "subject_id" in tables[name]["columns"]],
            "hadm_id": [name for name in tables if "hadm_id" in tables[name]["columns"]],
            "stay_id": [name for name in tables if "stay_id" in tables[name]["columns"]],
            "provider_id": [name for name in tables if "provider_id" in tables[name]["columns"]],
            "icd_code": [name for name in tables if "icd_code" in tables[name]["columns"]],
            "itemid": [name for name in tables if "itemid" in tables[name]["columns"]],
            "charttime": [name for name in tables if "charttime" in tables[name]["columns"]],
        }
        return {"table_count": len(tables), "tables": tables, "relationships": relationships}


def generate_schema_report(data_root: str = os.path.join("database", "mimic-iv-clinical-database-demo-2.2")) -> Dict[str, Any]:
    profiler = SchemaProfiler(data_root=data_root)
    return profiler.profile()
