-- Quem carrega a execução de testes em cada squad.
-- De propósito, isto NÃO mede falha por pessoa: a falha é do código testado,
-- não de quem rodou o teste. O que interessa aqui é concentração: se uma pessoa
-- roda a maior parte dos casos, o squad depende dela (e ela está sobrecarregada).
WITH por_pessoa AS (
  SELECT
    s.nome                 AS squad,
    p.nome                 AS pessoa,
    COUNT(*)               AS lotes,
    SUM(f.casos_executados) AS casos,
    SUM(f.duracao_min) / 60.0 AS horas
  FROM fato_execucao f
  JOIN dim_squad s  ON s.squad_id = f.squad_id
  JOIN dim_pessoa p ON p.pessoa_id = f.pessoa_id
  GROUP BY s.nome, p.nome
)
SELECT
  squad,
  pessoa,
  lotes,
  casos,
  horas,
  casos * 1.0 / SUM(casos) OVER (PARTITION BY squad) AS parcela
FROM por_pessoa
ORDER BY squad, parcela DESC;
