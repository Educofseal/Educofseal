-- Uma linha por squad: taxa no período, tendência e ritmo.
-- Tendência = taxa dos últimos 3 meses menos a dos 3 primeiros, em pontos percentuais.
WITH limites AS (
  SELECT MIN(mes) AS primeiro, MAX(mes) AS ultimo FROM dim_calendario
),
marcado AS (
  SELECT
    f.*,
    c.mes,
    CASE
      WHEN c.mes <= strftime('%Y-%m', date((SELECT primeiro FROM limites) || '-01', '+2 months')) THEN 'inicio'
      WHEN c.mes >= strftime('%Y-%m', date((SELECT ultimo FROM limites) || '-01', '-2 months'))   THEN 'fim'
    END AS janela
  FROM fato_execucao f
  JOIN dim_calendario c ON c.data = f.data
)
SELECT
  s.nome                                                                       AS squad,
  SUM(m.casos_falhos) * 1.0 / SUM(m.casos_executados)                          AS taxa_falha,
  SUM(CASE WHEN janela = 'inicio' THEN m.casos_falhos END) * 1.0
    / SUM(CASE WHEN janela = 'inicio' THEN m.casos_executados END)             AS taxa_inicio,
  SUM(CASE WHEN janela = 'fim' THEN m.casos_falhos END) * 1.0
    / SUM(CASE WHEN janela = 'fim' THEN m.casos_executados END)                AS taxa_fim,
  SUM(m.casos_executados)                                                      AS casos,
  COUNT(*)                                                                     AS lotes,
  AVG(m.duracao_min)                                                           AS duracao_media_min,
  SUM(m.duracao_min) / 60.0                                                    AS horas
FROM marcado m
JOIN dim_squad s ON s.squad_id = m.squad_id
GROUP BY s.nome
ORDER BY s.nome;
