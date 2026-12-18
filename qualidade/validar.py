"""Validação do export bruto: cada linha é aceita, corrigida, rejeitada ou removida.

A regra de ouro: só se corrige o que tem uma única leitura possível ("pagamentos "
só pode ser Pagamentos). Quando o certo não dá pra saber (falhas maiores que
execuções: qual das duas está errada?), a linha sai, e o motivo fica registrado.
Nada é descartado em silêncio.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime

import pandas as pd

from .config import COLUNAS, FIM, INICIO, OBRIGATORIAS, SQUADS

REGRAS = {
    # removidas: a linha é cópia de outra
    "duplicada": ("removida", "Linha idêntica a outra do mesmo export"),
    # rejeitadas: o valor está errado e não há como saber o certo
    "campo_vazio": ("rejeitada", "Campo obrigatório vazio"),
    "data_invalida": ("rejeitada", "Data que não existe ou não dá pra ler"),
    "data_fora_do_periodo": ("rejeitada", "Data fora do período analisado"),
    "squad_desconhecido": ("rejeitada", "Squad que não existe no cadastro"),
    "numero_negativo": ("rejeitada", "Contagem negativa"),
    "falhas_maior_que_execucoes": ("rejeitada", "Mais falhas do que casos executados"),
    # corrigidas: a linha fica, com o valor normalizado
    "squad_variante": ("corrigida", "Nome do squad com caixa ou espaço diferente"),
    "data_brasileira": ("corrigida", "Data em dd/mm/aaaa convertida para aaaa-mm-dd"),
    "duracao_zero": ("corrigida", "Duração zero com casos executados: vira vazia"),
}

_SQUAD_CANONICO = {s.casefold(): s for s in SQUADS}


@dataclass
class Resultado:
    limpo: pd.DataFrame       # linhas aceitas e corrigidas, com tipos certos
    ocorrencias: pd.DataFrame  # uma linha por regra disparada: linha, regra, acao, valor
    total_bruto: int

    def contagem(self) -> dict[str, int]:
        afetadas = self.ocorrencias.groupby("acao")["linha"].nunique()
        return {
            "brutas": self.total_bruto,
            "aceitas": len(self.limpo),
            "corrigidas": int(afetadas.get("corrigida", 0)),
            "rejeitadas": int(afetadas.get("rejeitada", 0)),
            "removidas": int(afetadas.get("removida", 0)),
        }


def _ler_data(texto: str) -> tuple[date | None, bool]:
    """Devolve (data, veio_em_formato_brasileiro). None quando não dá pra ler."""
    for formato, brasileiro in (("%Y-%m-%d", False), ("%d/%m/%Y", True)):
        try:
            return datetime.strptime(texto, formato).date(), brasileiro
        except ValueError:
            pass
    return None, False


def _inteiro(texto: str) -> int | None:
    try:
        return int(texto)
    except ValueError:
        return None


def ler_bruto(caminho) -> pd.DataFrame:
    # tudo como texto: o tipo é decidido pela validação, não pelo leitor de CSV
    df = pd.read_csv(caminho, dtype=str, keep_default_na=False)
    faltando = set(COLUNAS) - set(df.columns)
    if faltando:
        raise ValueError(f"export sem as colunas: {', '.join(sorted(faltando))}")
    return df[list(COLUNAS)]


def validar(bruto: pd.DataFrame) -> Resultado:
    ocorrencias = []
    limpas = []

    def anotar(linha: int, regra: str, valor) -> None:
        ocorrencias.append({"linha": linha, "regra": regra, "acao": REGRAS[regra][0], "valor": str(valor)})

    # linha = número no arquivo (1 é o cabeçalho), pra quem for conferir no CSV
    duplicadas = bruto.duplicated(keep="first")
    for pos, (_, reg) in enumerate(bruto.iterrows()):
        linha = pos + 2
        if duplicadas.iloc[pos]:
            anotar(linha, "duplicada", reg["data"])
            continue

        vazios = [c for c in OBRIGATORIAS if not reg[c].strip()]
        if vazios:
            anotar(linha, "campo_vazio", ", ".join(vazios))
            continue

        dia, brasileira = _ler_data(reg["data"].strip())
        if dia is None:
            anotar(linha, "data_invalida", reg["data"])
            continue
        if not INICIO <= dia <= FIM:
            anotar(linha, "data_fora_do_periodo", dia.isoformat())
            continue

        squad = _SQUAD_CANONICO.get(" ".join(reg["squad"].split()).casefold())
        if squad is None:
            anotar(linha, "squad_desconhecido", reg["squad"])
            continue

        executados, falhos = _inteiro(reg["casos_executados"]), _inteiro(reg["casos_falhos"])
        if executados is None or falhos is None:
            anotar(linha, "campo_vazio", "contagem não numérica")
            continue
        if executados < 0 or falhos < 0:
            anotar(linha, "numero_negativo", f"{executados} / {falhos}")
            continue
        if falhos > executados:
            anotar(linha, "falhas_maior_que_execucoes", f"{falhos} falhas em {executados}")
            continue

        # daqui pra baixo a linha fica; só se normaliza
        if squad != reg["squad"]:
            anotar(linha, "squad_variante", repr(reg["squad"]))
        if brasileira:
            anotar(linha, "data_brasileira", reg["data"])
        try:
            duracao = float(reg["duracao_min"]) if reg["duracao_min"].strip() else None
        except ValueError:
            duracao = None
        if duracao == 0 and executados > 0:
            anotar(linha, "duracao_zero", reg["duracao_min"])
            duracao = None

        limpas.append({
            "linha": linha,
            "data": dia.isoformat(),
            "squad": squad,
            "suite": reg["suite"].strip(),
            "responsavel": reg["responsavel"].strip(),
            "ambiente": reg["ambiente"].strip(),
            "casos_executados": executados,
            "casos_falhos": falhos,
            "duracao_min": duracao,
        })

    colunas = ["linha", "data", "squad", "suite", "responsavel", "ambiente",
               "casos_executados", "casos_falhos", "duracao_min"]
    limpo = pd.DataFrame(limpas, columns=colunas).astype({"casos_executados": "int64", "casos_falhos": "int64", "duracao_min": "float64"})
    return Resultado(
        limpo=limpo,
        ocorrencias=pd.DataFrame(ocorrencias, columns=["linha", "regra", "acao", "valor"]),
        total_bruto=len(bruto),
    )


def taxa_ingenua(bruto: pd.DataFrame) -> pd.Series:
    """O que sai se ninguém validar: soma o que parecer número, agrupa pelo squad escrito do jeito que vier
    (só a caixa e os espaços acertados, pra comparar squad com squad)."""
    df = bruto.copy()
    df["squad"] = df["squad"].map(lambda s: _SQUAD_CANONICO.get(" ".join(s.split()).casefold(), s))
    for c in ("casos_executados", "casos_falhos"):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    df = df[df["squad"].isin(SQUADS)]
    por_squad = df.groupby("squad")[["casos_falhos", "casos_executados"]].sum()
    taxas = por_squad["casos_falhos"] / por_squad["casos_executados"]
    taxas["Geral"] = por_squad["casos_falhos"].sum() / por_squad["casos_executados"].sum()
    return taxas
