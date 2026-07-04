import os
import sqlite3
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from sentence_transformers import SentenceTransformer

# Load sentence transformer model globally or on demand
_sentence_model = None

def get_sentence_model():
    global _sentence_model
    if _sentence_model is None:
        _sentence_model = SentenceTransformer("all-MiniLM-L6-v2")
    return _sentence_model

class TemporalClaimEncoder(nn.Module):
    def __init__(self, input_dim=185, hidden_dim=256, output_dim=512):
        super(TemporalClaimEncoder, self).__init__()
        
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=2,
            batch_first=True,
            bidirectional=True,
            dropout=0.3
        )
        
        lstm_out_dim = hidden_dim * 2
        
        # Attention network
        self.attn_weight = nn.Sequential(
            nn.Linear(lstm_out_dim, 128),
            nn.Tanh(),
            nn.Linear(128, 1)
        )
        
        # Final projection to 512-dim trajectory embedding
        self.fc = nn.Sequential(
            nn.Linear(lstm_out_dim, output_dim),
            nn.ReLU(),
            nn.Dropout(0.2)
        )
        
    def forward(self, x):
        if len(x.shape) == 2:
            x = x.unsqueeze(0)
            
        lstm_out, _ = self.lstm(x)  # (batch_size, seq_len, 512)
        
        scores = self.attn_weight(lstm_out)  # (batch_size, seq_len, 1)
        attn_weights = torch.softmax(scores, dim=1)  # (batch_size, seq_len, 1)
        
        context = torch.sum(attn_weights * lstm_out, dim=1)  # (batch_size, 512)
        trajectory_emb = self.fc(context)  # (batch_size, 512)
        
        return trajectory_emb, attn_weights.squeeze(-1)

class ClaimFeatureExtractor:
    def __init__(self, data_dir="backend/data"):
        self.data_dir = data_dir
        self.top_event_codes = []
        self.event_types = ["Admission", "Diagnosis", "Procedure", "Medication", "Lab"]
        self.icd_embeddings_cache = {}
        
    def fit(self, db_path="backend/data/cache.db"):
        if not os.path.exists(db_path):
            return
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='timelines';")
        if not cursor.fetchone():
            conn.close()
            return
            
        timelines_df = pd.read_sql_query("SELECT event_code FROM timelines;", conn)
        conn.close()
        
        # Find top 50 event codes
        code_counts = timelines_df["event_code"].value_counts()
        self.top_event_codes = list(code_counts.index[:49])
        
    def get_code_one_hot(self, code):
        vec = np.zeros(50)
        if code in self.top_event_codes:
            idx = self.top_event_codes.index(code)
            vec[idx] = 1.0
        else:
            vec[49] = 1.0
        return vec
        
    def get_type_one_hot(self, event_type):
        vec = np.zeros(5)
        if event_type in self.event_types:
            idx = self.event_types.index(event_type)
            vec[idx] = 1.0
        else:
            vec[1] = 1.0  # default to Diagnosis
        return vec
        
    def precompute_icd_embeddings(self, db_path="backend/data/cache.db"):
        print("Pre-computing ICD and text description embeddings from DB...")
        if not os.path.exists(db_path):
            return
            
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='timelines';")
        if not cursor.fetchone():
            conn.close()
            return
            
        timelines_df = pd.read_sql_query("SELECT DISTINCT event_code, event_description FROM timelines;", conn)
        conn.close()
        
        model = get_sentence_model()
        codes = timelines_df["event_code"].tolist()
        descriptions = timelines_df["event_description"].tolist()
        
        # Filter duplicates or empty descriptions
        filtered_descriptions = []
        filtered_codes = []
        for c, d in zip(codes, descriptions):
            if c and d and c not in self.icd_embeddings_cache:
                filtered_codes.append(c)
                filtered_descriptions.append(str(d))
                
        if not filtered_descriptions:
            return
            
        embeddings = model.encode(filtered_descriptions, show_progress_bar=False)
        
        np.random.seed(42)
        projection_matrix = np.random.randn(384, 128) / np.sqrt(384)
        projected_embeddings = np.dot(embeddings, projection_matrix)
        
        for code, emb in zip(filtered_codes, projected_embeddings):
            self.icd_embeddings_cache[code] = emb
            
    def get_icd_embedding(self, code):
        return self.icd_embeddings_cache.get(code, np.zeros(128))

    def extract_member_sequence(self, member_id, db_path="backend/data/cache.db", conn=None):
        subject_id = int(member_id)
        close_conn = False
        if conn is None:
            if not os.path.exists(db_path):
                return torch.zeros((1, 185)), 0.0
            conn = sqlite3.connect(db_path)
            close_conn = True
            
        # Verify timelines table exists
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='timelines';")
        if not cursor.fetchone():
            if close_conn:
                conn.close()
            return torch.zeros((1, 185)), 0.0
            
        timelines_df = pd.read_sql_query(
            "SELECT event_time, event_type, event_code, event_description, magnitude FROM timelines WHERE subject_id = ? ORDER BY event_time ASC;",
            conn,
            params=(subject_id,)
        )
        if close_conn:
            conn.close()
        
        if len(timelines_df) == 0:
            return torch.zeros((1, 185)), 0.0
            
        # Extract features
        seq_features = []
        event_risks = []
        from backend.models.knowledge_graph import DISEASE_METADATA
        
        for _, row in timelines_df.iterrows():
            code = row["event_code"]
            event_type = row["event_type"]
            
            icd_emb = self.get_icd_embedding(code)
            code_oh = self.get_code_one_hot(code)
            type_oh = self.get_type_one_hot(event_type)
            
            # Normalized magnitude
            mag = float(row["magnitude"]) if row["magnitude"] is not None else 0.0
            mag_norm = np.log1p(mag) / 10.0
            
            # Time delta normalized
            time_norm = 0.1  # default baseline
            
            # Combine to 185 features
            feat = np.concatenate([icd_emb, code_oh, type_oh, [mag_norm], [time_norm]])
            seq_features.append(feat)
            
            # Correlation risk trace
            if event_type == "Diagnosis":
                risk_meta = DISEASE_METADATA.get(code, {"base_risk": 2})
                event_risks.append(risk_meta["base_risk"])
                
        # Calculate trend correlation
        n = len(event_risks)
        if n <= 1:
            trend_score = 0.0
        else:
            indices = np.arange(n)
            corr_matrix = np.corrcoef(indices, event_risks)
            if np.isnan(corr_matrix[0, 1]):
                trend_score = 0.0
            else:
                trend_score = float(corr_matrix[0, 1])
                
        return torch.tensor(np.array(seq_features), dtype=torch.float32), trend_score
