# qualidade-de-testes

[![Testes e painel](https://github.com/Educofseal/qualidade-de-testes/actions/workflows/painel.yml/badge.svg)](https://github.com/Educofseal/qualidade-de-testes/actions/workflows/painel.yml)
![32 testes](https://img.shields.io/badge/testes-32-2ea44f)
![Python 3.11 e 3.13](https://img.shields.io/badge/python-3.11%20%7C%203.13-3776AB?logo=python&logoColor=white)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](LICENSE)

**Quanto um indicador de qualidade de testes mente quando ninguém valida o dado?**

Um pipeline em Python e SQL que pega um export bruto de execuções de testes, valida linha por linha, carrega num modelo estrela e calcula os indicadores de cada squad. O painel mostra o número antes e depois de validar.

**[Ver o painel](https://educofseal.github.io/qualidade-de-testes/)**

[![O painel: a taxa de falha cai de 7,5% sem validar para 6,1% validada, e a Busca, que parecia o pior squad, cai de 9,9% para 5,2%](docs/painel.webp)](https://educofseal.github.io/qualidade-de-testes/)

`Python` · `pandas` · `SQL` · `SQLite` · `Power BI` · `pytest` · `GitHub Actions`

## O que a validação muda

Saída de `python -m qualidade.pipeline`:

```
1399 linhas brutas -> 1346 aceitas (108 corrigidas), 44 rejeitadas, 9 removidas
taxa de falha: 7.45% sem validar -> 6.08% validada
  App Mobile  7.60% -> 7.72%   (início 7.83%, fim 7.18%)
  Busca       9.90% -> 5.20%   (início 3.08%, fim 8.38%)
  Cadastro    3.94% -> 3.95%   (início 3.95%, fim 3.85%)
  Pagamentos  8.44% -> 8.10%   (início 12.96%, fim 5.18%)
```

Sem validar, a **Busca** parece o pior squad do ano, com 9,9% de falha. Vinte linhas do export dela vieram com as colunas trocadas (falhas no lugar de execuções), e cada uma soma centenas de "falhas" que não existiram. Validada, a taxa da Busca no ano é 5,2%.

Mas o problema da Busca existe, só que é outro: ela foi de 3,1% nos três primeiros meses para 8,4% nos três últimos. E **Pagamentos**, o pior do ano validado, é quem mais melhorou: de 13,0% para 5,2%. Olhando só o número do ano, sem validar, a conclusão seria a errada nos dois casos.

## As regras

Só se corrige o que tem uma leitura possível. Quando não dá pra saber qual valor está certo, a linha sai, e o motivo fica registrado com o número da linha no CSV.

| Regra | Ação | Linhas |
|---|---|---:|
| Linha idêntica a outra do mesmo export | removida | 9 |
| Campo obrigatório vazio (ou contagem que não é número) | rejeitada | 8 |
| Data que não existe ou não dá pra ler (`31/02/2026`, `ontem`) | rejeitada | 3 |
| Data fora do período analisado | rejeitada | 4 |
| Squad que não existe no cadastro | rejeitada | 3 |
| Contagem negativa | rejeitada | 6 |
| Mais falhas do que casos executados | rejeitada | 20 |
| Nome do squad com caixa ou espaço diferente (`" pagamentos "`) | corrigida | 56 |
| Data em `dd/mm/aaaa` | corrigida | 42 |
| Duração zero com casos executados (vira vazia, não entra na média) | corrigida | 10 |

A regra de falhas maiores que execuções também está no banco, como `CHECK`: mesmo que a validação falhe, o dado errado não entra.

## Como funciona

```
dados/brutos/execucoes.csv ─► validar.py (pandas) ─► SQLite, modelo estrela ─► sql/*.sql ─► site/dados.js   (painel)
                                    │                                            └────────► powerbi/*.csv   (Power BI)
                                    └─ uma ocorrência por regra disparada, com a linha do CSV
```

| Arquivo | O que faz |
|---|---|
| [`qualidade/gerar.py`](qualidade/gerar.py) | Gera o export bruto: 10 meses de lotes de teste de 4 squads, com a sujeira de um export real plantada (lista em `SUJEIRA`). Semente fixa. |
| [`qualidade/validar.py`](qualidade/validar.py) | As dez regras. Devolve as linhas limpas e uma tabela de ocorrências: linha, regra, ação, valor. |
| [`sql/00_esquema.sql`](sql/00_esquema.sql) | O modelo estrela: `fato_execucao` e as dimensões de squad, pessoa e calendário. |
| [`sql/taxa_mensal.sql`](sql/taxa_mensal.sql) | Taxa de falha por squad e mês, ponderada pelos casos (não média de taxas: um lote de 40 casos não pesa o mesmo que um de 220). |
| [`sql/resumo_squads.sql`](sql/resumo_squads.sql) | Taxa do ano, dos 3 primeiros e dos 3 últimos meses, duração média. |
| [`sql/carga_pessoas.sql`](sql/carga_pessoas.sql) | Parcela dos casos de cada pessoa no squad, com função de janela. |
| [`qualidade/pipeline.py`](qualidade/pipeline.py) | Liga tudo e exporta o painel e as tabelas do Power BI. |
| [`site/`](site/) | O painel: HTML, CSS e JavaScript, gráficos em SVG desenhados à mão, claro e escuro. |
| [`powerbi/`](powerbi/) | As tabelas validadas em CSV e as medidas em DAX equivalentes às consultas SQL. |

## Uma decisão de people analytics

O painel mostra quem carrega a execução de testes em cada squad, e de propósito **não mostra taxa de falha por pessoa**. A falha é do código testado, não de quem rodou o teste: um ranking de pessoas por falha mediria quem pegou as suítes mais difíceis e ensinaria o time a testar menos.

O que interessa é concentração. Na Busca, uma pessoa roda 80% dos casos: se ela sair de férias, o squad para de testar, e é provável que esteja sobrecarregada.

## Como sei que está certo

32 testes (`python -m pytest`):

- **Cada regra**, com uma linha boa mudando um campo de cada vez, incluindo os limites (falhas iguais às execuções é válido).
- **Cada sujeira plantada é encontrada**, na quantidade em que foi plantada.
- **Os lotes limpos passam sem nenhuma ocorrência**: a validação não rejeita dado bom.
- **As consultas SQL** contra um conjunto pequeno com resultados calculados à mão.
- **O banco recusa** falha maior que execução, mesmo sem passar pela validação.
- **O que está versionado bate com o que o código produz**: o CSV bruto, o `site/dados.js` e os CSVs do Power BI. O CI regera tudo e falha se houver diferença.

## Rodar no seu computador

Precisa de Python 3.11 ou mais novo.

```bash
git clone https://github.com/Educofseal/qualidade-de-testes.git
cd qualidade-de-testes
python -m pip install -r requirements.txt -r requirements-dev.txt

python -m qualidade.pipeline     # valida, carrega e gera o painel e o Power BI
python -m pytest                 # os testes
python -m http.server -d site    # o painel em http://localhost:8000
```

Para gerar outro export bruto: `python -m qualidade.gerar` (depois rode o pipeline de novo).

## Limitações

- Os dados são sintéticos e a sujeira foi plantada para mostrar o efeito de cada regra. Num export real, as proporções serão outras.
- O período é fixo (janeiro a outubro de 2026) e as janelas de tendência são de três meses.
- O `.pbix` não está no repositório; o modelo e as medidas em [`powerbi/LEIAME.md`](powerbi/LEIAME.md) são a fonte.

## Licença

MIT. Os squads e as pessoas são inventados.
