import logging
from typing import Dict, List

import pandas as pd

logger = logging.getLogger(__name__)


class FeatureEngineer:
    """Create patient-level features from MIMIC-IV tables."""

    def __init__(self) -> None:
        self.patient_features: List[Dict[str, object]] = []

    def build_patient_features(self, patients_df: pd.DataFrame, admissions_df: pd.DataFrame, diagnoses_df: pd.DataFrame, procedures_df: pd.DataFrame, prescriptions_df: pd.DataFrame, labevents_df: pd.DataFrame, transfers_df: pd.DataFrame, icustays_df: pd.DataFrame) -> pd.DataFrame:
        logger.info("Building patient features from MIMIC-IV tables")
        features: List[Dict[str, object]] = []
        patient_ids = sorted(set(patients_df["subject_id"].tolist()))
        for subject_id in patient_ids:
            patient_admissions = admissions_df[admissions_df["subject_id"] == subject_id]
            diagnoses = diagnoses_df[diagnoses_df["subject_id"] == subject_id]
            procedures = procedures_df[procedures_df["subject_id"] == subject_id]
            medications = prescriptions_df[prescriptions_df["subject_id"] == subject_id]
            labs = labevents_df[labevents_df["subject_id"] == subject_id]
            transfers = transfers_df[transfers_df["subject_id"] == subject_id] if "subject_id" in transfers_df.columns else pd.DataFrame()
            icu_stays = icustays_df[icustays_df["subject_id"] == subject_id] if "subject_id" in icustays_df.columns else pd.DataFrame()

            patient_row = patients_df[patients_df["subject_id"] == subject_id].iloc[0]
            age = int(patient_row.get("anchor_age", 0)) if pd.notna(patient_row.get("anchor_age", 0)) else 0
            gender = str(patient_row.get("gender", "Unknown"))
            race = str(patient_row.get("race", "Unknown")) if "race" in patients_df.columns else "Unknown"
            insurance = str(patient_admissions["insurance"].mode().iloc[0]) if not patient_admissions.empty and "insurance" in patient_admissions.columns else "Unknown"
            admission_count = int(len(patient_admissions))
            length_of_stay = float(patient_admissions["los"].sum()) if "los" in patient_admissions.columns and not patient_admissions.empty else 0.0
            disease_count = int(diagnoses["icd_code"].nunique()) if not diagnoses.empty else 0
            procedure_count = int(procedures["icd_code"].nunique()) if not procedures.empty else 0
            medication_count = int(medications["drug"].nunique()) if not medications.empty else 0
            lab_count = int(labs["itemid"].nunique()) if not labs.empty else 0
            transfer_count = int(len(transfers))
            icu_stay_count = int(len(icu_stays))
            readmission_count = max(0, admission_count - 1)
            mortality_flag = int(patient_admissions["mortality_flag"].max()) if "mortality_flag" in patient_admissions.columns and not patient_admissions.empty else 0
            features.append({
                "subject_id": int(subject_id),
                "gender": gender,
                "age": age,
                "race": race,
                "insurance": insurance,
                "admission_count": admission_count,
                "icu_stay_count": icu_stay_count,
                "disease_count": disease_count,
                "procedure_count": procedure_count,
                "medication_count": medication_count,
                "lab_count": lab_count,
                "transfer_count": transfer_count,
                "readmission_count": readmission_count,
                "mortality_flag": mortality_flag,
                "length_of_stay": length_of_stay,
                "overall_risk_score": round(min(1.0, max(0.0, 0.2 + (disease_count * 0.03) + (readmission_count * 0.05) + (mortality_flag * 0.15))), 3),
                "hospitalization_risk": round(min(1.0, max(0.0, 0.1 + (admission_count * 0.04))), 3),
                "readmission_risk": round(min(1.0, max(0.0, 0.05 + (readmission_count * 0.08))), 3),
                "mortality_risk": round(min(1.0, max(0.0, 0.03 + (mortality_flag * 0.2))), 3),
                "icu_risk": round(min(1.0, max(0.0, 0.1 + (icu_stay_count * 0.12))), 3),
                "confidence_score": round(min(1.0, max(0.2, 0.5 + (disease_count * 0.01))), 3),
                "summary": f"{age}-year-old {gender} patient with {admission_count} admissions and {disease_count} diagnoses.",
            })
        self.patient_features = features
        return pd.DataFrame(features)
