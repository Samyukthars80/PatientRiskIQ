import gzip
import logging
import os
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import pandas as pd


logger = logging.getLogger(__name__)


class MIMICDataLoader:
    """Load MIMIC-IV CSV/CSV.GZ files into reusable pandas DataFrames."""

    def __init__(self, data_root: Optional[str] = None) -> None:
        self.data_root = Path(data_root or os.path.join("database", "mimic-iv-clinical-database-demo-2.2"))
        self._tables: Dict[str, pd.DataFrame] = {}
        self._loaded_files: List[str] = []

    def discover_tables(self) -> List[str]:
        tables: List[str] = []
        for folder in [self.data_root / "hosp", self.data_root / "icu"]:
            if not folder.exists():
                continue
            for item in sorted(folder.iterdir()):
                if item.is_file() and item.name.endswith((".csv", ".csv.gz")):
                    tables.append(item.stem.replace(".csv", ""))
        return sorted(dict.fromkeys(tables))

    def _read_csv(self, path: Path) -> pd.DataFrame:
        logger.info("Loading %s", path)
        if path.suffix == ".gz":
            with gzip.open(path, "rt", encoding="utf-8") as handle:
                return pd.read_csv(handle)
        return pd.read_csv(path)

    def load_table(self, table_name: str) -> pd.DataFrame:
        candidates = [
            self.data_root / "hosp" / f"{table_name}.csv",
            self.data_root / "hosp" / f"{table_name}.csv.gz",
            self.data_root / "icu" / f"{table_name}.csv",
            self.data_root / "icu" / f"{table_name}.csv.gz",
        ]
        for candidate in candidates:
            if candidate.exists():
                df = self._read_csv(candidate)
                self._validate_schema(table_name, df)
                df = self._clean_dataframe(df)
                self._tables[table_name] = df
                self._loaded_files.append(str(candidate))
                logger.info("Loaded %s with %d rows", table_name, len(df))
                return df
        raise FileNotFoundError(f"MIMIC table '{table_name}' was not found in {self.data_root}")

    def load_available_tables(self, table_names: Optional[List[str]] = None) -> Dict[str, pd.DataFrame]:
        requested = table_names or self.discover_tables()
        for table_name in requested:
            self.load_table(table_name)
        return self._tables

    def _validate_schema(self, table_name: str, df: pd.DataFrame) -> None:
        if df.empty:
            logger.warning("Table %s is empty", table_name)
        if "subject_id" not in df.columns and table_name != "provider":
            logger.warning("Table %s is missing subject_id", table_name)

    def _clean_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        cleaned = df.copy()
        cleaned = cleaned.drop_duplicates()
        for column in cleaned.columns:
            if cleaned[column].dtype == object:
                cleaned[column] = cleaned[column].astype(str).replace({"nan": pd.NA, "None": pd.NA, "": pd.NA})
        cleaned = cleaned.reset_index(drop=True)
        return cleaned

    def get_table(self, table_name: str) -> pd.DataFrame:
        if table_name not in self._tables:
            return self.load_table(table_name)
        return self._tables[table_name]
