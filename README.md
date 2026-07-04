# PatientRiskIQ (CATK-ERP Dashboard)

PatientRiskIQ is a Patient Risk Calculator prototype using a unique methodology called **Claim-Aware Temporal Knowledge Graph with Explainable Risk Propagation (CATK-ERP)**. It integrates insurance claims data, constructs a comorbidity knowledge graph, encodes claim histories temporally, propagates risk scores using a Graph Attention Network (GAT) structure, recommends preventive care interventions, and displays analytics on aReact dashboard.

---

## 5-Layer AI Pipeline

### Layer 1 — Synthetic Data Generation
Generates correlated synthetic insurance claim logs (`members.csv`, `claims.csv`, `pharmacy.csv`) with 500 members and 5000+ claim entries representing different comorbidity severity profiles (Healthy, Mild, Chronic, Severe, Critical).

### Layer 2 — Knowledge Graph Construction
Builds a NetworkX Disease Comorbidity Knowledge Graph. Computes data-driven Jaccard co-occurrence weights from claims across members, and merges them with hardcoded clinical comorbidity edges (e.g. Diabetes → CKD, Atrial Fibrillation → Stroke), taking the maximum weight when they overlap.

### Layer 3 — Temporal Claim Encoder
A PyTorch deep neural network that embeds claim timelines.
- Uses `sentence-transformers` (`all-MiniLM-L6-v2`) to embed diagnosis code descriptions into 128-dimensional projected vectors.
- One-hot encodes CPT codes and Place of Service categories.
- Normalizes cost and relative days since enrollment.
- Feeds chronologically sorted claims into a **Bidirectional LSTM** with a **Temporal Attention Layer** to yield a 512-dimensional Health Trajectory Embedding and a Health Trend score (-1 to +1).

### Layer 4 — GNN Risk Propagation
A Graph Attention Network (GAT) implemented in PyTorch.
- Extracts a 2-hop neighborhood of a member's active disease nodes.
- Injects the trajectory embedding as a Patient node connected to their active diagnoses.
- Runs 3 layers of GAT to aggregate patient state and neighbor nodes, and classifies the patient into a risk score (1–5).
- **Dual-Mode GAT Fallback**: Uses standard PyTorch geometric operations where available, but implements a pure PyTorch dense GAT layer by default to prevent pre-compiled binary installer failures on Windows machines.
- **Propagation Tracing**: Traces active comorbidity edges and computes exact mathematical contributions for explainability (e.g. `Diabetes -> CKD` contribution = 1.6 × 0.72 = 1.15).

### Layer 5 — Preventive Care Recommender
- **USPSTF Rule Engine**: Maps age, gender, and conditions to Grade A/B preventive screening protocols.
- **Collaborative Filtering**: Identifies top-5 similar members (same risk score, age ±10, Jaccard comorbidity overlap > 0.4) and recommends preventive CPT procedures they received that the patient hasn't.
- Generates clinical **counterfactual narratives** (e.g., *"If MEM00001 had received quarterly glycemic adjustments and early ACE inhibitor therapy in 2022, estimated risk score would be 3 instead of 5"*).

---

## Folder Structure

```
patientriskiq/
├── backend/
│   ├── data/
│   │   ├── generate_synthetic_data.py   # Layer 1
│   │   ├── members.csv (generated)
│   │   ├── claims.csv (generated)
│   │   ├── pharmacy.csv (generated)
│   │   └── cache.db (generated SQLite DB)
│   ├── models/
│   │   ├── knowledge_graph.py           # Layer 2
│   │   ├── temporal_encoder.py          # Layer 3
│   │   ├── gnn_risk_propagator.py       # Layer 4
│   │   └── preventive_recommender.py     # Layer 5
│   ├── pipeline/
│   │   └── orchestrator.py              # Orchestration & Training
│   ├── api/
│   │   └── main.py                      # FastAPI server
│   ├── tests/
│   │   └── test_pipeline.py             # Unit tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── PopulationOverview.jsx
│   │   │   ├── DiseaseDrillDown.jsx
│   │   │   ├── Member360.jsx
│   │   │   ├── KnowledgeGraphView.jsx
│   │   │   └── PreventiveCareAnalytics.jsx
│   │   ├── App.jsx
│   │   ├── api.js                       # Axios API Layer
│   │   └── index.css                    # Global Styles (Tailwind)
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## Execution Guide

### 1. Backend Setup & Pipeline Run

Install the required Python packages:
```bash
py -m pip install -r backend/requirements.txt
```

Pre-download the SentenceTransformer model to prevent execution timeouts:
```bash
py -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"
```

Run the pipeline orchestrator (shuffled training on 100 members, inference and caching for all 500 members):
```bash
$env:FORCE_REBUILD="true"; py -m backend.pipeline.orchestrator
```

### 2. Verify Backend Pipeline
Run the unit test suite to verify data structures, knowledge graph merging, and GNN forward passes:
```bash
py -m unittest backend/tests/test_pipeline.py
```

### 3. Launch FastAPI Server
Run uvicorn server on port 8000:
```bash
py -m uvicorn backend.api.main:app --host 127.0.0.1 --port 8000
```

### 4. Launch React Frontend
Navigate to `frontend/`, install npm packages, and boot up Vite:
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173/** in your browser to view the interactive dashboard.
