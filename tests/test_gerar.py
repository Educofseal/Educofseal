import random

import pandas as pd

from qualidade.config import BRUTO
from qualidade.gerar import SUJEIRA, gerar, lotes_limpos, salvar
from qualidade.validar import validar


def test_mesma_semente_mesmos_dados():
    assert gerar(7) == gerar(7)
    assert gerar(7) != gerar(8)


def test_lotes_limpos_passam_sem_nenhuma_ocorrencia():
    limpos = pd.DataFrame(lotes_limpos(random.Random(1))).astype(str)
    assert validar(limpos).ocorrencias.empty


def test_cada_sujeira_plantada_e_encontrada():
    r = validar(pd.DataFrame(gerar()).astype(str))
    por_regra = r.ocorrencias.groupby("regra")["linha"].nunique()
    for regra in ("falhas_maior_que_execucoes", "numero_negativo", "campo_vazio",
                  "data_invalida", "data_fora_do_periodo", "duracao_zero", "squad_desconhecido"):
        assert por_regra[regra] == SUJEIRA[regra], regra
    assert por_regra["duplicada"] > 0
    assert por_regra["squad_variante"] > 0 and por_regra["data_brasileira"] > 0


def test_csv_versionado_e_o_que_o_gerador_produz(tmp_path):
    # se alguém mexer no gerador, o CSV do repositório tem que ser regerado junto
    salvar(gerar(), tmp_path / "execucoes.csv")
    assert (tmp_path / "execucoes.csv").read_bytes() == BRUTO.read_bytes()
