-- Taxa de falha de cada squad, mês a mês.
-- A taxa é a soma das falhas sobre a soma dos casos (não a média das taxas dos lotes:
-- um lote de 40 casos não pode pesar o mesmo que um de 220).
SELECT
  c.mes,
  s.nome                                           AS squad,
  SUM(f.casos_falhos) * 1.0 / SUM(f.casos_executados) AS taxa_falha,
  SUM(f.casos_executados)                          AS casos,
  COUNT(*)                                         AS lotes
FROM fato_execucao f
JOIN dim_squad s      ON s.squad_id = f.squad_id
JOIN dim_calendario c ON c.data = f.data
GROUP BY c.mes, s.nome
ORDER BY c.mes, s.nome;
