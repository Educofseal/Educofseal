import json

import pandas as pd
import pytest

from qualidade.pipeline import carregar, consulta, rodar


def lote(data, squad, pessoa, executados, falhos, duracao=10.0, linha=2):
    return {"linha": linha, "data": data, "squad": squad, "suite": "s", "responsavel": pessoa,
            "ambiente": "homologacao", "casos_executados": executados, "casos_falhos": falhos,
            "duracao_min": duracao}


@pytest.fixture
def con():
    limpo = pd.DataFrame([
        lote("2026-01-05", "Busca", "Ana", 100, 10),
        lote("2026-01-06", "Busca", "Lucas", 300, 0),
        lote("2026-10-05", "Busca", "Lucas", 100, 20, duracao=None),
        lote("2026-01-07", "Cadastro", "Bia", 50, 1),
    ])
    return carregar(limpo)


def test_taxa_mensal_pondera_pelo_numero_de_casos(con):
    df = consulta(con, "taxa_mensal").set_index(["mes", "squad"])
    # 10 falhas em 400 casos = 2,5%; a média das taxas dos lotes daria 5%
    assert df.loc[("2026-01", "Busca"), "taxa_falha"] == pytest.approx(10 / 400)
    assert df.loc[("2026-10", "Busca"), "taxa_falha"] == pytest.approx(0.20)
    assert df.loc[("2026-01", "Busca"), "lotes"] == 2


def test_resumo_compara_o_inicio_com_o_fim(con):
    busca = consulta(con, "resumo_squads").set_index("squad").loc["Busca"]
    assert busca["taxa_inicio"] == pytest.approx(10 / 400)
    assert busca["taxa_fim"] == pytest.approx(0.20)
    assert busca["taxa_falha"] == pytest.approx(30 / 500)
    assert busca["duracao_media_min"] == pytest.approx(10.0)  # duração vazia não entra na média


def test_carga_por_pessoa_soma_um_em_cada_squad(con):
    df = consulta(con, "carga_pessoas")
    assert df.groupby("squad")["parcela"].sum().tolist() == pytest.approx([1.0, 1.0])
    busca = df[df["squad"] == "Busca"].set_index("pessoa")
    assert busca.loc["Lucas", "parcela"] == pytest.approx(400 / 500)
    assert "taxa_falha" not in df.columns  # carga não é ranking de falha por pessoa


def test_banco_recusa_falha_maior_que_execucao(con):
    with pytest.raises(Exception):
        con.execute("INSERT INTO fato_execucao (linha_origem, data, squad_id, pessoa_id, suite, ambiente,"
                    " casos_executados, casos_falhos) VALUES (9, '2026-01-05', 1, 1, 's', 'h', 5, 6)")


def test_pipeline_completo(tmp_path):
    painel = rodar(banco=tmp_path / "q.db", site=tmp_path / "dados.js", powerbi=tmp_path / "pbi")
    q = painel["qualidade"]
    assert q["aceitas"] + q["rejeitadas"] + q["removidas"] == q["brutas"]
    assert painel["taxa_geral"]["ingenua"] > painel["taxa_geral"]["validada"]

    texto = (tmp_path / "dados.js").read_text(encoding="utf-8")
    js = json.loads(texto[texto.index("{"):texto.rindex("}") + 1])
    assert js == json.loads(json.dumps(painel))
    assert len(js["mensal"]) == 10 * 4
    assert sorted(p.name for p in (tmp_path / "pbi").iterdir()) == [
        "dim_calendario.csv", "dim_pessoa.csv", "dim_squad.csv", "fato_execucao.csv"]
