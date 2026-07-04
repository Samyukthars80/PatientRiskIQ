import logging
from typing import Dict, List

import pandas as pd

logger = logging.getLogger(__name__)


class RecommendationEngine:
    """Generate clinically meaningful recommendations from patient features."""

    def generate(self, patient_row: Dict[str, object]) -> List[Dict[str, object]]:
        risk = float(patient_row.get("overall_risk_score", 0.0))
        recommendations: List[Dict[str, object]] = []
        if risk >= 0.7:
            recommendations.append({"category": "Medication review", "priority": "high", "text": "Review current medications and consider medication reconciliation."})
            recommendations.append({"category": "Lab follow-up", "priority": "high", "text": "Order repeat laboratory assessment for renal and metabolic markers."})
        else:
            recommendations.append({"category": "Preventive care", "priority": "medium", "text": "Continue routine preventive screening and monitor for escalation."})
        recommendations.append({"category": "Lifestyle advice", "priority": "medium", "text": "Encourage hydration, mobility, and adherence to follow-up visits."})
        return recommendations
