"""Gera o export bruto de execuções de testes: dados sintéticos, com sujeira plantada.

Cada linha é um lote: uma suíte de testes rodada por alguém de um squad num dia.
Os problemas inseridos imitam os que aparecem em exports reais (planilha mesclada,
coluna trocada, semana exportada duas vezes) e estão listados em `SUJEIRA`, para
que os testes possam conferir que a validação pega cada um.

    python -m qualidade.gerar      # reescreve dados/brutos/execucoes.csv
"""
from __future__ import annotations

import csv
import random
from datetime import date, timedelta

from .config import BRUTO, COLUNAS, FIM, INICIO

SEMENTE = 2026

# squad -> (suítes, pessoas com o peso de cada uma na escala, taxa de falha por mês 1..10)
PERFIS = {
    "Pagamentos": (
        ("checkout", "estorno", "boleto"),
        {"Marina": 4, "Caio": 3, "Rafa": 3},
        # melhora ao longo do ano, com um incidente em março
        (0.11, 0.10, 0.13, 0.09, 0.08, 0.07, 0.06, 0.06, 0.05, 0.05),
    ),
    "Cadastro": (
        ("login", "perfil", "endereco"),
        {"Bia": 1, "Tomás": 1},
        (0.04, 0.04, 0.035, 0.04, 0.045, 0.04, 0.035, 0.04, 0.04, 0.035),
    ),
    "Busca": (
        ("indexacao", "filtros", "ranking"),
        {"Lucas": 8, "Ana": 1, "Duda": 1},
        # piora depois da migração do motor de busca em julho
        (0.03, 0.03, 0.035, 0.03, 0.035, 0.04, 0.07, 0.09, 0.085, 0.08),
    ),
    "App Mobile": (
        ("android", "ios"),
        {"Gabi": 1, "Nico": 1, "Iara": 1},
        (0.08, 0.07, 0.09, 0.07, 0.08, 0.09, 0.07, 0.08, 0.07, 0.08),
    ),
}

AMBIENTES = ("homologacao", "homologacao", "homologacao", "producao")
SEMANA_DUPLICADA = (date(2026, 3, 9), date(2026, 3, 13))  # a semana do incidente em Pagamentos

# o que foi plantado, para os testes conferirem
SUJEIRA = {
    "squad_variante": 0.04,
    "data_brasileira": 0.03,
    "falhas_maior_que_execucoes": 20,
    "numero_negativo": 6,
    "campo_vazio": 8,
    "data_invalida": 3,
    "data_fora_do_periodo": 4,
    "duracao_zero": 10,
    "squad_desconhecido": 3,
}


# feriados nacionais de 2026 que caem em dia útil (sem lote de teste nesses dias)
FERIADOS = {
    date(2026, 1, 1), date(2026, 2, 16), date(2026, 2, 17), date(2026, 4, 3), date(2026, 4, 21),
    date(2026, 5, 1), date(2026, 6, 4), date(2026, 9, 7), date(2026, 10, 12),
}


def dias_uteis():
    d = INICIO
    while d <= FIM:
        if d.weekday() < 5 and d not in FERIADOS:
            yield d
        d += timedelta(days=1)


def lotes_limpos(rnd: random.Random) -> list[dict]:
    linhas = []
    for dia in dias_uteis():
        for squad, (suites, pessoas, taxas) in PERFIS.items():
            for suite in suites:
                if rnd.random() > 0.6:
                    continue
                taxa = taxas[dia.month - 1]
                if squad == "Pagamentos" and SEMANA_DUPLICADA[0] <= dia <= SEMANA_DUPLICADA[1]:
                    taxa = 0.35  # o incidente
                executados = rnd.randint(40, 220)
                falhos = sum(rnd.random() < taxa for _ in range(executados))
                linhas.append({
                    "data": dia.isoformat(),
                    "squad": squad,
                    "suite": suite,
                    "responsavel": rnd.choices(list(pessoas), weights=list(pessoas.values()))[0],
                    "ambiente": rnd.choice(AMBIENTES),
                    "casos_executados": executados,
                    "casos_falhos": falhos,
                    "duracao_min": round(executados * rnd.uniform(0.15, 0.4), 1),
                })
    return linhas


def sujar(linhas: list[dict], rnd: random.Random) -> list[dict]:
    linhas = [dict(l) for l in linhas]
    candidatas = list(range(len(linhas)))
    rnd.shuffle(candidatas)
    usar = iter(candidatas)

    def pegar(n: int, filtro=lambda l: True) -> list[dict]:
        escolhidas = []
        while len(escolhidas) < n:
            l = linhas[next(usar)]
            if filtro(l):
                escolhidas.append(l)
        return escolhidas

    def fora_da_semana(l):  # para não misturar com a semana duplicada
        return not (SEMANA_DUPLICADA[0].isoformat() <= l["data"] <= SEMANA_DUPLICADA[1].isoformat())

    # correções: o dado está lá, só escrito de outro jeito
    for l in pegar(round(len(linhas) * SUJEIRA["squad_variante"]), fora_da_semana):
        l["squad"] = rnd.choice([l["squad"].lower(), l["squad"].upper(), f" {l['squad']} ", f"{l['squad']}  "])
    for l in pegar(round(len(linhas) * SUJEIRA["data_brasileira"]), fora_da_semana):
        a, m, d = l["data"].split("-")
        l["data"] = f"{d}/{m}/{a}"
    for l in pegar(SUJEIRA["duracao_zero"], fora_da_semana):
        l["duracao_min"] = 0

    # rejeições: o dado está errado e não dá pra adivinhar o certo
    # colunas trocadas no export da Busca: falhas e execuções invertidas, inflando a taxa
    for l in pegar(SUJEIRA["falhas_maior_que_execucoes"], lambda l: l["squad"] == "Busca" and fora_da_semana(l)):
        l["casos_executados"], l["casos_falhos"] = max(l["casos_falhos"], 3), l["casos_executados"]
    for l in pegar(SUJEIRA["numero_negativo"], fora_da_semana):
        l["casos_falhos"] = -l["casos_falhos"] - 1
    for l in pegar(SUJEIRA["campo_vazio"], fora_da_semana):
        l[rnd.choice(["casos_executados", "casos_falhos", "squad"])] = ""
    for l, texto in zip(pegar(SUJEIRA["data_invalida"], fora_da_semana), ["31/02/2026", "2026-13-01", "ontem"]):
        l["data"] = texto
    for l in pegar(SUJEIRA["data_fora_do_periodo"], fora_da_semana):
        l["data"] = l["data"].replace("2026", "2027", 1)
    for l in pegar(SUJEIRA["squad_desconhecido"], fora_da_semana):
        l["squad"] = "Squad Teste"

    # a semana do incidente foi exportada duas vezes
    semana = [l for l in linhas
              if l["squad"] == "Pagamentos"
              and SEMANA_DUPLICADA[0].isoformat() <= l["data"] <= SEMANA_DUPLICADA[1].isoformat()]
    linhas.extend(dict(l) for l in semana)  # no fim do arquivo, como um segundo export colado
    return linhas


def gerar(semente: int = SEMENTE) -> list[dict]:
    rnd = random.Random(semente)
    return sujar(lotes_limpos(rnd), rnd)


def salvar(linhas: list[dict], caminho=BRUTO) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with open(caminho, "w", newline="", encoding="utf-8") as f:
        escritor = csv.DictWriter(f, fieldnames=COLUNAS)
        escritor.writeheader()
        escritor.writerows(linhas)


if __name__ == "__main__":
    linhas = gerar()
    salvar(linhas)
    print(f"{len(linhas)} linhas em {BRUTO.relative_to(BRUTO.parents[2])}")
