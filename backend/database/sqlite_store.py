import logging
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd
from sqlalchemy import Column, DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.pool import NullPool
from sqlalchemy.orm import declarative_base, sessionmaker

logger = logging.getLogger(__name__)
Base = declarative_base()


class PatientRecord(Base):
    __tablename__ = "patients"
    subject_id = Column(Integer, primary_key=True, index=True)
    gender = Column(String(10), nullable=True)
    age = Column(Integer, nullable=True)
    race = Column(String(200), nullable=True)
    insurance = Column(String(200), nullable=True)
    marital_status = Column(String(100), nullable=True)
    admission_count = Column(Integer, default=0)
    icu_stay_count = Column(Integer, default=0)
    disease_count = Column(Integer, default=0)
    procedure_count = Column(Integer, default=0)
    medication_count = Column(Integer, default=0)
    lab_count = Column(Integer, default=0)
    transfer_count = Column(Integer, default=0)
    readmission_count = Column(Integer, default=0)
    mortality_flag = Column(Integer, default=0)
    length_of_stay = Column(Float, nullable=True)
    overall_risk_score = Column(Float, nullable=True)
    hospitalization_risk = Column(Float, nullable=True)
    readmission_risk = Column(Float, nullable=True)
    mortality_risk = Column(Float, nullable=True)
    icu_risk = Column(Float, nullable=True)
    confidence_score = Column(Float, nullable=True)
    summary = Column(Text, nullable=True)


class AdmissionRecord(Base):
    __tablename__ = "admissions"
    hadm_id = Column(Integer, primary_key=True, index=True)
    subject_id = Column(Integer, index=True)
    admittime = Column(DateTime, nullable=True)
    dischtime = Column(DateTime, nullable=True)
    admission_type = Column(String(100), nullable=True)
    insurance = Column(String(100), nullable=True)
    maritals_status = Column(String(100), nullable=True)
    los = Column(Float, nullable=True)
    mortality_flag = Column(Integer, default=0)


class TimelineRecord(Base):
    __tablename__ = "timelines"
    id = Column(Integer, primary_key=True, autoincrement=True)
    subject_id = Column(Integer, index=True)
    hadm_id = Column(Integer, index=True)
    event_time = Column(DateTime, nullable=True)
    event_type = Column(String(50), nullable=True)
    event_code = Column(String(100), nullable=True)
    event_description = Column(Text, nullable=True)
    magnitude = Column(Float, nullable=True)


class MIMICSQLiteStore:
    def __init__(self, db_path: Optional[str] = None) -> None:
        self.db_path = Path(db_path or os.path.join("backend", "data", "cache.db"))
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.engine = create_engine(f"sqlite:///{self.db_path}", poolclass=NullPool)
        self.Session = sessionmaker(bind=self.engine)
        Base.metadata.create_all(self.engine)
        self._seed_default_users()

    def _seed_default_users(self) -> None:
        import hashlib
        with self.Session() as session:
            try:
                if session.query(UserRecord).count() == 0:
                    defaults = [
                        ("admin", "admin123", "Admin"),
                        ("doctor", "doctor123", "Doctor"),
                        ("nurse", "nurse123", "Nurse")
                    ]
                    for u, p, r in defaults:
                        h = hashlib.sha256(p.encode('utf-8')).hexdigest()
                        session.add(UserRecord(username=u, password_hash=h, role=r))
                    session.commit()
            except Exception as e:
                logger.error(f"Failed to seed default users: {e}")

    @staticmethod
    def _parse_datetime(value: Any) -> Optional[datetime]:
        if value is None or pd.isna(value):
            return None
        if isinstance(value, datetime):
            return value
        if isinstance(value, str):
            text = value.strip()
            if not text:
                return None
            try:
                return datetime.fromisoformat(text.replace("Z", "+00:00"))
            except ValueError:
                return None
        return None

    def _prepare_records(self, records: List[Dict[str, Any]], datetime_fields: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        prepared: List[Dict[str, Any]] = []
        for record in records:
            converted = dict(record)
            for field in datetime_fields or []:
                converted[field] = self._parse_datetime(converted.get(field))
            prepared.append(converted)
        return prepared

    def save_patient_frame(self, patients_df: pd.DataFrame) -> None:
        with self.Session() as session:
            session.query(PatientRecord).delete()
            session.bulk_insert_mappings(PatientRecord, patients_df.to_dict(orient="records"))
            session.commit()

    def save_admission_frame(self, admissions_df: pd.DataFrame) -> None:
        with self.Session() as session:
            session.query(AdmissionRecord).delete()
            records = self._prepare_records(admissions_df.to_dict(orient="records"), ["admittime", "dischtime"])
            session.bulk_insert_mappings(AdmissionRecord, records)
            session.commit()

    def save_timeline_frame(self, timeline_df: pd.DataFrame) -> None:
        with self.Session() as session:
            session.query(TimelineRecord).delete()
            records = self._prepare_records(timeline_df.to_dict(orient="records"), ["event_time"])
            session.bulk_insert_mappings(TimelineRecord, records)
            session.commit()

    @staticmethod
    def _serialize_row(row: Any) -> Dict[str, Any]:
        if row is None:
            return {}
        payload = row.__dict__.copy()
        payload.pop("_sa_instance_state", None)
        return payload

    def get_patient(self, subject_id: int) -> Optional[Dict[str, Any]]:
        with self.Session() as session:
            record = session.query(PatientRecord).filter(PatientRecord.subject_id == subject_id).first()
            return self._serialize_row(record) or None

    def list_patients(self, limit: int = 100) -> List[Dict[str, Any]]:
        with self.Session() as session:
            rows = session.query(PatientRecord).limit(limit).all()
            return [self._serialize_row(row) for row in rows]

    def get_timeline(self, subject_id: int) -> List[Dict[str, Any]]:
        with self.Session() as session:
            rows = session.query(TimelineRecord).filter(TimelineRecord.subject_id == subject_id).order_by(TimelineRecord.event_time).all()
            return [self._serialize_row(row) for row in rows]

    def save_predictions(self, predictions: List[Dict[str, Any]]) -> None:
        with self.Session() as session:
            # Delete old predictions for the same subject_ids
            subject_ids = {int(p["subject_id"]) for p in predictions}
            session.query(PatientPrediction).filter(PatientPrediction.subject_id.in_(list(subject_ids))).delete(synchronize_session=False)
            session.bulk_insert_mappings(PatientPrediction, predictions)
            session.commit()

    def save_features(self, features: List[Dict[str, Any]]) -> None:
        with self.Session() as session:
            subject_ids = {int(f["subject_id"]) for f in features}
            session.query(PatientFeature).filter(PatientFeature.subject_id.in_(list(subject_ids))).delete(synchronize_session=False)
            session.bulk_insert_mappings(PatientFeature, features)
            session.commit()

    def get_latest_prediction(self, subject_id: int) -> Optional[Dict[str, Any]]:
        with self.Session() as session:
            row = session.query(PatientPrediction).filter(PatientPrediction.subject_id == subject_id).order_by(PatientPrediction.prediction_id.desc()).first()
            return self._serialize_row(row) or None

    def get_features(self, subject_id: int) -> Optional[Dict[str, Any]]:
        with self.Session() as session:
            row = session.query(PatientFeature).filter(PatientFeature.subject_id == subject_id).first()
            return self._serialize_row(row) or None


class PatientPrediction(Base):
    __tablename__ = "patient_predictions"
    prediction_id = Column(Integer, primary_key=True, autoincrement=True)
    subject_id = Column(Integer, index=True)
    hadm_id = Column(Integer, index=True)
    prediction_timestamp = Column(Text, nullable=True)
    overall_risk = Column(Float, nullable=True)
    hospitalization_risk = Column(Float, nullable=True)
    mortality_risk = Column(Float, nullable=True)
    readmission_risk = Column(Float, nullable=True)
    icu_risk = Column(Float, nullable=True)
    confidence_score = Column(Float, nullable=True)
    length_of_stay_prediction = Column(Float, nullable=True)
    recommended_actions = Column(Text, nullable=True)
    explanation_json = Column(Text, nullable=True)
    feature_importance_json = Column(Text, nullable=True)
    model_version = Column(String(50), nullable=True)
    status = Column(String(50), nullable=True)


class PatientFeature(Base):
    __tablename__ = "patient_features"
    subject_id = Column(Integer, primary_key=True)
    age = Column(Integer, nullable=True)
    gender = Column(String(50), nullable=True)
    admission_count = Column(Integer, default=0)
    diagnosis_count = Column(Integer, default=0)
    procedure_count = Column(Integer, default=0)
    medication_count = Column(Integer, default=0)
    lab_features = Column(Text, nullable=True)
    vital_features = Column(Text, nullable=True)
    temporal_embedding = Column(Text, nullable=True)
    graph_embedding = Column(Text, nullable=True)
    last_updated = Column(Text, nullable=True)


class UserRecord(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(100), unique=True, index=True)
    password_hash = Column(String(200))
    role = Column(String(50)) # Admin, Doctor, Nurse


class AuditLogRecord(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    username = Column(String(100))
    action = Column(String(200))
    details = Column(Text, nullable=True)
