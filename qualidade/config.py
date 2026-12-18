"""Constantes compartilhadas pelo gerador, pela validação e pelos indicadores."""
from __future__ import annotations

from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BRUTO = RAIZ / "dados" / "brutos" / "execucoes.csv"
BANCO = RAIZ / "dados" / "qualidade.db"
SITE_DADOS = RAIZ / "site" / "dados.js"
POWERBI = RAIZ / "powerbi"
SQL = RAIZ / "sql"

INICIO = date(2026, 1, 1)
FIM = date(2026, 10, 31)

# nome canônico de cada squad; a validação corrige variações de caixa e espaço
SQUADS = ("Pagamentos", "Cadastro", "Busca", "App Mobile")

COLUNAS = (
    "data", "squad", "suite", "responsavel", "ambiente",
    "casos_executados", "casos_falhos", "duracao_min",
)
OBRIGATORIAS = ("data", "squad", "casos_executados", "casos_falhos")
