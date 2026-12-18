import pandas as pd
import pytest

from qualidade.config import COLUNAS
from qualidade.validar import taxa_ingenua, validar

BASE = {"data": "2026-05-04", "squad": "Busca", "suite": "filtros", "responsavel": "Ana",
        "ambiente": "homologacao", "casos_executados": "100", "casos_falhos": "5", "duracao_min": "30.0"}


def bruto(*mudancas):
    return pd.DataFrame([{**BASE, **m} for m in mudancas], columns=list(COLUNAS))


def regras(resultado):
    return list(resultado.ocorrencias["regra"])


def test_linha_boa_passa_sem_ocorrencia():
    r = validar(bruto({}))
    assert regras(r) == []
    linha = r.limpo.iloc[0]
    assert (linha["squad"], linha["casos_executados"], linha["casos_falhos"]) == ("Busca", 100, 5)


@pytest.mark.parametrize("mudanca, regra", [
    ({"casos_executados": ""}, "campo_vazio"),
    ({"squad": "  "}, "campo_vazio"),
    ({"casos_falhos": "cinco"}, "campo_vazio"),
    ({"data": "31/02/2026"}, "data_invalida"),
    ({"data": "ontem"}, "data_invalida"),
    ({"data": "2027-05-04"}, "data_fora_do_periodo"),
    ({"data": "2025-12-31"}, "data_fora_do_periodo"),
    ({"squad": "Squad Teste"}, "squad_desconhecido"),
    ({"casos_falhos": "-1"}, "numero_negativo"),
    ({"casos_falhos": "101"}, "falhas_maior_que_execucoes"),
])
def test_rejeicoes(mudanca, regra):
    r = validar(bruto(mudanca))
    assert regras(r) == [regra]
    assert r.limpo.empty
    assert r.contagem()["rejeitadas"] == 1


def test_falhas_iguais_as_execucoes_e_valido():
    assert regras(validar(bruto({"casos_falhos": "100"}))) == []


@pytest.mark.parametrize("squad", ["busca", "BUSCA", " Busca ", "Busca  "])
def test_squad_com_caixa_ou_espaco_e_corrigido(squad):
    r = validar(bruto({"squad": squad}))
    assert regras(r) == ["squad_variante"]
    assert r.limpo.iloc[0]["squad"] == "Busca"


def test_squad_com_espaco_interno_e_normalizado():
    r = validar(bruto({"squad": "app   mobile"}))
    assert r.limpo.iloc[0]["squad"] == "App Mobile"


def test_data_brasileira_e_convertida():
    r = validar(bruto({"data": "04/05/2026"}))
    assert regras(r) == ["data_brasileira"]
    assert r.limpo.iloc[0]["data"] == "2026-05-04"


def test_duracao_zero_vira_vazia_e_a_linha_fica():
    r = validar(bruto({"duracao_min": "0"}))
    assert regras(r) == ["duracao_zero"]
    assert pd.isna(r.limpo.iloc[0]["duracao_min"])


def test_varias_correcoes_na_mesma_linha_contam_uma_linha_corrigida():
    r = validar(bruto({"squad": "busca", "data": "04/05/2026"}))
    assert sorted(regras(r)) == ["data_brasileira", "squad_variante"]
    assert r.contagem()["corrigidas"] == 1


def test_duplicada_fica_so_a_primeira():
    r = validar(bruto({}, {}, {"suite": "ranking"}))
    assert regras(r) == ["duplicada"]
    assert r.ocorrencias.iloc[0]["linha"] == 3  # segunda linha de dados = linha 3 do arquivo
    assert len(r.limpo) == 2


def test_contagem_fecha_com_o_total():
    r = validar(bruto({}, {}, {"casos_falhos": "999"}, {"squad": "busca"}))
    c = r.contagem()
    assert c["aceitas"] + c["rejeitadas"] + c["removidas"] == c["brutas"] == 4


def test_taxa_ingenua_soma_o_que_estiver_errado():
    # colunas trocadas: 100 falhas em 5 casos entram na conta sem validação
    df = bruto({}, {"casos_executados": "5", "casos_falhos": "100"})
    assert taxa_ingenua(df)["Busca"] == pytest.approx(105 / 105)
    assert validar(df).limpo["casos_falhos"].sum() / validar(df).limpo["casos_executados"].sum() == pytest.approx(0.05)
