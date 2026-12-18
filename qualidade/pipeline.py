"""Do CSV bruto ao painel: validar -> carregar no SQLite -> calcular indicadores -> exportar.

    python -m qualidade.pipeline

Saídas:
    dados/qualidade.db   banco SQLite no modelo estrela (sql/00_esquema.sql)
    site/dados.js        tudo que o painel mostra
    powerbi/*.csv        as mesmas tabelas, prontas para importar no Power BI
"""
from __future__ import annotations

import json
import sqlite3
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

from .config import BANCO, BRUTO, FIM, INICIO, POWERBI, SITE_DADOS, SQL
from .validar import REGRAS, Resultado, ler_bruto, taxa_ingenua, validar


def consulta(conexao: sqlite3.Connection, nome: str) -> pd.DataFrame:
    return pd.read_sql_query((SQL / f"{nome}.sql").read_text(encoding="utf-8"), conexao)


def carregar(limpo: pd.DataFrame, caminho: Path | str = ":memory:") -> sqlite3.Connection:
    if caminho != ":memory:":
        Path(caminho).unlink(missing_ok=True)
    con = sqlite3.connect(caminho)
    con.execute("PRAGMA foreign_keys = ON")
    con.executescript((SQL / "00_esquema.sql").read_text(encoding="utf-8"))

    squads = {nome: i for i, nome in enumerate(sorted(limpo["squad"].unique()), start=1)}
    con.executemany("INSERT INTO dim_squad VALUES (?, ?)", [(i, n) for n, i in squads.items()])

    pares = sorted(set(zip(limpo["responsavel"], limpo["squad"])), key=lambda p: (p[1], p[0]))
    pessoas = {par: i for i, par in enumerate(pares, start=1)}
    con.executemany("INSERT INTO dim_pessoa VALUES (?, ?, ?)",
                    [(i, nome, squads[squad]) for (nome, squad), i in pessoas.items()])

    dias = []
    d = INICIO
    while d <= FIM:
        ano, semana, dia_semana = d.isocalendar()
        dias.append((d.isoformat(), d.strftime("%Y-%m"), f"{ano}-W{semana:02d}", dia_semana))
        d += timedelta(days=1)
    con.executemany("INSERT INTO dim_calendario VALUES (?, ?, ?, ?)", dias)

    con.executemany(
        "INSERT INTO fato_execucao (linha_origem, data, squad_id, pessoa_id, suite, ambiente,"
        " casos_executados, casos_falhos, duracao_min) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [(
            int(r.linha), r.data, squads[r.squad], pessoas[(r.responsavel, r.squad)], r.suite, r.ambiente,
            int(r.casos_executados), int(r.casos_falhos), None if pd.isna(r.duracao_min) else float(r.duracao_min),
        ) for r in limpo.itertuples()],
    )
    con.commit()
    return con


def _registros(df: pd.DataFrame) -> list[dict]:
    """DataFrame -> lista de dicts com float arredondado e NaN virando null."""
    saida = []
    for registro in df.to_dict("records"):
        saida.append({k: (None if isinstance(v, float) and pd.isna(v) else round(v, 6) if isinstance(v, float) else v)
                      for k, v in registro.items()})
    return saida


def montar_painel(con: sqlite3.Connection, resultado: Resultado, ingenua: pd.Series) -> dict:
    por_regra = (resultado.ocorrencias.groupby("regra")["linha"].nunique()
                 .reindex(list(REGRAS), fill_value=0))
    exemplos = resultado.ocorrencias.groupby("regra").head(3).groupby("regra")
    resumo = consulta(con, "resumo_squads")
    geral = pd.read_sql_query(
        "SELECT SUM(casos_falhos) * 1.0 / SUM(casos_executados) AS taxa FROM fato_execucao", con
    )["taxa"].iloc[0]
    resumo["taxa_ingenua"] = resumo["squad"].map(ingenua)

    return {
        "periodo": {"inicio": INICIO.isoformat(), "fim": FIM.isoformat()},
        "qualidade": {
            **resultado.contagem(),
            "regras": [
                {
                    "regra": regra,
                    "acao": REGRAS[regra][0],
                    "descricao": REGRAS[regra][1],
                    "linhas": int(n),
                    "exemplos": [{"linha": int(e.linha), "valor": e.valor}
                                 for e in exemplos.get_group(regra).itertuples()] if n else [],
                }
                for regra, n in por_regra.items()
            ],
        },
        "taxa_geral": {"ingenua": round(float(ingenua["Geral"]), 6), "validada": round(float(geral), 6)},
        "mensal": _registros(consulta(con, "taxa_mensal")),
        "squads": _registros(resumo),
        "carga": _registros(consulta(con, "carga_pessoas")),
    }


def exportar_powerbi(con: sqlite3.Connection, pasta: Path = POWERBI) -> list[str]:
    pasta.mkdir(parents=True, exist_ok=True)
    nomes = []
    for tabela in ("dim_squad", "dim_pessoa", "dim_calendario", "fato_execucao"):
        pd.read_sql_query(f"SELECT * FROM {tabela}", con).to_csv(pasta / f"{tabela}.csv", index=False)
        nomes.append(f"{tabela}.csv")
    return nomes


def rodar(bruto: Path = BRUTO, banco: Path = BANCO, site: Path = SITE_DADOS, powerbi: Path = POWERBI) -> dict:
    df_bruto = ler_bruto(bruto)
    resultado = validar(df_bruto)
    con = carregar(resultado.limpo, banco)
    painel = montar_painel(con, resultado, taxa_ingenua(df_bruto))
    exportar_powerbi(con, powerbi)
    con.close()

    site.parent.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(painel, ensure_ascii=False, indent=1)
    site.write_text(f"// gerado por qualidade/pipeline.py, não edite à mão\nwindow.PAINEL = {texto};\n", encoding="utf-8")
    return painel


if __name__ == "__main__":
    p = rodar()
    q = p["qualidade"]
    print(f"{q['brutas']} linhas brutas -> {q['aceitas']} aceitas "
          f"({q['corrigidas']} corrigidas), {q['rejeitadas']} rejeitadas, {q['removidas']} removidas")
    t = p["taxa_geral"]
    print(f"taxa de falha: {t['ingenua']:.2%} sem validar -> {t['validada']:.2%} validada")
    for s in p["squads"]:
        print(f"  {s['squad']:<11} {s['taxa_ingenua']:.2%} -> {s['taxa_falha']:.2%}"
              f"   (início {s['taxa_inicio']:.2%}, fim {s['taxa_fim']:.2%})")
