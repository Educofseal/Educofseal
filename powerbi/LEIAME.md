# Power BI

As quatro tabelas desta pasta são o mesmo modelo estrela do SQLite (`sql/00_esquema.sql`),
exportadas pelo pipeline já validadas. Dá pra montar o painel no Power BI sem rodar Python.

## Importar

1. **Obter dados → Texto/CSV** e importe os quatro arquivos.
2. Em `dim_calendario`, mude a coluna `data` para o tipo **Data** e marque a tabela como tabela de datas.
   Faça o mesmo com `fato_execucao[data]`.
3. Relacionamentos (todos muitos-para-um, filtro em direção única):

| De (muitos) | Para (um) |
|---|---|
| `fato_execucao[data]` | `dim_calendario[data]` |
| `fato_execucao[squad_id]` | `dim_squad[squad_id]` |
| `fato_execucao[pessoa_id]` | `dim_pessoa[pessoa_id]` |

## Medidas

Cada medida corresponde a uma consulta em `sql/`, que é onde os números são testados.

```dax
Casos = SUM ( fato_execucao[casos_executados] )

Falhas = SUM ( fato_execucao[casos_falhos] )

-- sql/taxa_mensal.sql: soma das falhas sobre soma dos casos, nunca média de taxas
Taxa de falha = DIVIDE ( [Falhas], [Casos] )

-- sql/resumo_squads.sql: janelas de 3 meses no começo e no fim do período
Taxa início =
    CALCULATE ( [Taxa de falha], dim_calendario[mes] <= "2026-03" )

Taxa fim =
    CALCULATE ( [Taxa de falha], dim_calendario[mes] >= "2026-08" )

Variação (p.p.) = ( [Taxa fim] - [Taxa início] ) * 100

-- sql/carga_pessoas.sql: parcela dentro do squad (o filtro de squad continua valendo)
Parcela da pessoa =
    DIVIDE ( [Casos], CALCULATE ( [Casos], REMOVEFILTERS ( dim_pessoa ) ) )

Concentração do squad =
    MAXX ( VALUES ( dim_pessoa[nome] ), [Parcela da pessoa] )

Depende de uma pessoa = IF ( [Concentração do squad] >= 0.6, "⚠ sim", "não" )
```

## Visuais sugeridos

- **Linha:** eixo `dim_calendario[mes]`, valor `[Taxa de falha]`, legenda `dim_squad[nome]`.
- **Tabela:** `dim_squad[nome]`, `[Taxa início]`, `[Taxa fim]`, `[Variação (p.p.)]`.
- **Barras:** `dim_squad[nome]` por `[Concentração do squad]`, com uma linha constante em 60%.

O arquivo `.pbix` não está no repositório: o modelo e as medidas acima são a fonte, e cabem num diff.
