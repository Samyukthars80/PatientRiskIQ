import logging
from typing import Dict, List, Tuple

import torch
from torch import nn

logger = logging.getLogger(__name__)


class PatientTransformer(nn.Module):
    """A lightweight transformer-based patient risk encoder."""

    def __init__(self, input_dim: int = 64, hidden_dim: int = 128, num_layers: int = 2) -> None:
        super().__init__()
        self.embedding = nn.Linear(input_dim, hidden_dim)
        encoder_layer = nn.TransformerEncoderLayer(d_model=hidden_dim, nhead=4, dropout=0.1, batch_first=True)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.output_head = nn.Linear(hidden_dim, 1)

    def forward(self, features: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        embedded = self.embedding(features)
        context = self.transformer(embedded)
        pooled = context.mean(dim=1)
        logits = self.output_head(pooled).squeeze(-1)
        return logits, context
