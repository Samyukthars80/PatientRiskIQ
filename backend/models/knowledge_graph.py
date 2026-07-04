import os
import json
import sqlite3
import pandas as pd
import numpy as np
import networkx as nx

# Define disease categories and base risk scores for ICD codes in MIMIC-IV demo
DISEASE_METADATA = {
    # RISK 5
    "4280": {"category": "Cardiovascular", "base_risk": 5, "description": "Congestive heart failure"},
    "I509": {"category": "Cardiovascular", "base_risk": 5, "description": "Heart failure"},
    "N186": {"category": "Renal", "base_risk": 5, "description": "End-stage renal disease"},
    "5856": {"category": "Renal", "base_risk": 5, "description": "End-stage renal disease"},
    "A419": {"category": "Infectious", "base_risk": 5, "description": "Sepsis"},
    "99591": {"category": "Infectious", "base_risk": 5, "description": "Sepsis"},
    
    # RISK 4
    "42731": {"category": "Cardiovascular", "base_risk": 4, "description": "Atrial fibrillation"},
    "I4891": {"category": "Cardiovascular", "base_risk": 4, "description": "Atrial fibrillation"},
    "N179": {"category": "Renal", "base_risk": 4, "description": "Acute kidney failure"},
    "5849": {"category": "Renal", "base_risk": 4, "description": "Acute kidney failure"},
    "40390": {"category": "Cardiovascular", "base_risk": 4, "description": "Hypertensive CKD"},
    
    # RISK 3
    "E119": {"category": "Metabolic", "base_risk": 3, "description": "Type 2 diabetes"},
    "25000": {"category": "Metabolic", "base_risk": 3, "description": "Diabetes mellitus"},
    "I2510": {"category": "Cardiovascular", "base_risk": 3, "description": "Coronary artery disease"},
    "41401": {"category": "Cardiovascular", "base_risk": 3, "description": "Coronary atherosclerosis"},
    "F329": {"category": "Mental Health", "base_risk": 3, "description": "Depressive disorder"},
    "311": {"category": "Mental Health", "base_risk": 3, "description": "Depressive disorder"},
    
    # RISK 2
    "I10": {"category": "Cardiovascular", "base_risk": 2, "description": "Essential hypertension"},
    "4019": {"category": "Cardiovascular", "base_risk": 2, "description": "Hypertension"},
    "E785": {"category": "Metabolic", "base_risk": 2, "description": "Hyperlipidemia"},
    "2724": {"category": "Metabolic", "base_risk": 2, "description": "Hyperlipidemia"},
    "F419": {"category": "Mental Health", "base_risk": 2, "description": "Anxiety disorder"},
    
    # RISK 1
    "Z794": {"category": "Preventive", "base_risk": 1, "description": "Long-term insulin use"},
    "V5867": {"category": "Preventive", "base_risk": 1, "description": "Long-term insulin use"},
    "Z87891": {"category": "Preventive", "base_risk": 1, "description": "History of nicotine dependence"},
    "V1582": {"category": "Preventive", "base_risk": 1, "description": "History of tobacco use"}
}

class DiseaseKnowledgeGraph:
    def __init__(self):
        self.graph = nx.Graph()
        
    def build_graph(self, db_path="backend/data/cache.db"):
        if not os.path.exists(db_path):
            os.makedirs(os.path.dirname(db_path), exist_ok=True)
            conn = sqlite3.connect(db_path)
            conn.close()
            
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='timelines';")
        if not cursor.fetchone():
            conn.close()
            print("timelines table not found, skipping graph build.")
            return
            
        diagnoses_df = pd.read_sql_query("SELECT subject_id, event_code AS icd_code FROM timelines WHERE event_type = 'Diagnosis';", conn)
        patients_df = pd.read_sql_query("SELECT subject_id FROM patients;", conn)
        conn.close()
        
        total_patients = len(patients_df)
        if total_patients == 0:
            print("No patients in database, cannot build comorbidity graph.")
            return
            
        # Parse all unique ICD codes
        all_codes = set(diagnoses_df["icd_code"].dropna().unique())
        all_codes = {c for c in all_codes if c != ""}
        
        # Add nodes with metadata
        for code in all_codes:
            meta = DISEASE_METADATA.get(code, {"category": "General", "base_risk": 2, "description": f"Diagnosis {code}"})
            
            # Compute prevalence: % of patients with this code
            patients_with_code = set(diagnoses_df[diagnoses_df["icd_code"] == code]["subject_id"])
            prevalence = len(patients_with_code) / total_patients if total_patients > 0 else 0.0
            
            self.graph.add_node(
                code,
                base_risk_score=int(meta["base_risk"]),
                disease_category=meta["category"],
                description=meta["description"],
                prevalence=float(prevalence)
            )
            
        # Compute pairwise co-occurrence Jaccard weights across patients
        patient_disease_map = {}
        for code in all_codes:
            patient_disease_map[code] = set(diagnoses_df[diagnoses_df["icd_code"] == code]["subject_id"])
            
        code_list = list(all_codes)
        for i in range(len(code_list)):
            for j in range(i + 1, len(code_list)):
                code_a = code_list[i]
                code_b = code_list[j]
                
                patients_a = patient_disease_map[code_a]
                patients_b = patient_disease_map[code_b]
                
                intersection = len(patients_a & patients_b)
                union = len(patients_a | patients_b)
                
                if union > 0:
                    jaccard = intersection / union
                    if jaccard >= 0.05:  # lower threshold for real cohort size
                        risk_amp = float(round(1.0 + jaccard * 0.5, 2))
                        self.graph.add_edge(
                            code_a,
                            code_b,
                            co_occurrence_weight=float(round(jaccard, 3)),
                            risk_amplification=risk_amp,
                            direction="bidirectional"
                        )
                        
        # Merge with clinical comorbidity edges
        clinical_edges = [
            # Diabetes (E119, 25000) -> CKD (N186, 5856)
            ("E119", "N186", 0.45, 1.6), ("25000", "5856", 0.45, 1.6),
            # Diabetes (E119, 25000) -> Heart Failure (4280, I509)
            ("E119", "4280", 0.40, 1.7), ("25000", "I509", 0.40, 1.7),
            # Hypertension (I10, 4019) -> Heart Failure (4280, I509)
            ("I10", "I509", 0.50, 1.5), ("4019", "4280", 0.50, 1.5),
            # Hypertension (I10, 4019) -> CKD (40390)
            ("I10", "40390", 0.48, 1.5), ("4019", "40390", 0.48, 1.5),
            # Atrial Fibrillation (42731, I4891) -> Heart Failure (4280, I509)
            ("42731", "4280", 0.55, 1.8), ("I4891", "I509", 0.55, 1.8)
        ]
        
        for u, v, w, amp in clinical_edges:
            if self.graph.has_node(u) and self.graph.has_node(v):
                if self.graph.has_edge(u, v):
                    current_w = self.graph[u][v]["co_occurrence_weight"]
                    current_amp = self.graph[u][v]["risk_amplification"]
                    self.graph[u][v]["co_occurrence_weight"] = float(max(current_w, w))
                    self.graph[u][v]["risk_amplification"] = float(max(current_amp, amp))
                else:
                    self.graph.add_edge(
                        u, v,
                        co_occurrence_weight=float(w),
                        risk_amplification=float(amp),
                        direction="bidirectional"
                    )
                    
        print(f"Knowledge graph constructed with {self.graph.number_of_nodes()} nodes and {self.graph.number_of_edges()} edges.")
        
    def to_json(self):
        nodes = []
        for node_id, data in self.graph.nodes(data=True):
            nodes.append({
                "id": node_id,
                "base_risk_score": data.get("base_risk_score", 1),
                "disease_category": data.get("disease_category", "General"),
                "description": data.get("description", f"ICD {node_id}"),
                "prevalence": float(round(data.get("prevalence", 0.0), 4))
            })
            
        edges = []
        for u, v, data in self.graph.edges(data=True):
            edges.append({
                "source": u,
                "target": v,
                "co_occurrence_weight": float(data.get("co_occurrence_weight", 0.0)),
                "risk_amplification": float(data.get("risk_amplification", 1.0)),
                "direction": data.get("direction", "bidirectional")
            })
            
        return {"nodes": nodes, "links": edges}
        
    def save_json(self, output_path="backend/data/knowledge_graph.json"):
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        data = self.to_json()
        with open(output_path, "w") as f:
            json.dump(data, f, indent=2)
        print(f"Knowledge graph exported to {output_path}")

if __name__ == "__main__":
    kg = DiseaseKnowledgeGraph()
    kg.build_graph()
    kg.save_json()
