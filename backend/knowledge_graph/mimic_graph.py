import logging
from typing import Dict, List

import networkx as nx
import pandas as pd

logger = logging.getLogger(__name__)


class MIMICKnowledgeGraph:
    """Build a heterogeneous knowledge graph directly from MIMIC-IV data."""

    def __init__(self) -> None:
        self.graph = nx.Graph()

    def build(self, patients_df: pd.DataFrame, admissions_df: pd.DataFrame, diagnoses_df: pd.DataFrame, procedures_df: pd.DataFrame, prescriptions_df: pd.DataFrame, labevents_df: pd.DataFrame) -> nx.Graph:
        logger.info("Building knowledge graph from MIMIC-IV evidence")
        self.graph = nx.Graph()
        for _, row in patients_df.iterrows():
            self.graph.add_node(int(row["subject_id"]), type="Patient")
        for _, row in admissions_df.iterrows():
            self.graph.add_node(int(row["hadm_id"]), type="Hospital Stay")
            self.graph.add_edge(int(row["subject_id"]), int(row["hadm_id"]), relation="Hospitalized", weight=1.0)
        for _, row in diagnoses_df.iterrows():
            disease = str(row["icd_code"])
            self.graph.add_node(disease, type="Disease")
            self.graph.add_edge(int(row["subject_id"]), disease, relation="Diagnosed With", weight=1.0)
        for _, row in procedures_df.iterrows():
            procedure = str(row["icd_code"])
            self.graph.add_node(procedure, type="Procedure")
            self.graph.add_edge(int(row["subject_id"]), procedure, relation="Underwent Procedure", weight=1.0)
        for _, row in prescriptions_df.iterrows():
            medication = str(row.get("drug", "Unknown"))
            self.graph.add_node(medication, type="Medication")
            self.graph.add_edge(int(row["subject_id"]), medication, relation="Received Medication", weight=1.0)
        for _, row in labevents_df.iterrows():
            lab = str(row.get("itemid", "lab"))
            self.graph.add_node(lab, type="Lab")
            self.graph.add_edge(int(row["subject_id"]), lab, relation="Lab Performed", weight=1.0)
        return self.graph

    def to_dict(self) -> Dict[str, List[Dict[str, object]]]:
        nodes = [{"id": node, "type": self.graph.nodes[node].get("type", "Unknown")} for node in self.graph.nodes]
        edges = [{"source": source, "target": target, "relation": data.get("relation", "related"), "weight": data.get("weight", 1.0)} for source, target, data in self.graph.edges(data=True)]
        return {"nodes": nodes, "edges": edges}
