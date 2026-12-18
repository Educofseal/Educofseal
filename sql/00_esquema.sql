-- Modelo estrela: um fato (cada lote de testes) e as dimensões que o descrevem.
-- É o mesmo modelo exportado para o Power BI em powerbi/.
CREATE TABLE dim_squad (
  squad_id   INTEGER PRIMARY KEY,
  nome       TEXT NOT NULL UNIQUE
);

CREATE TABLE dim_pessoa (
  pessoa_id  INTEGER PRIMARY KEY,
  nome       TEXT NOT NULL,
  squad_id   INTEGER NOT NULL REFERENCES dim_squad (squad_id),
  UNIQUE (nome, squad_id)
);

CREATE TABLE dim_calendario (
  data       TEXT PRIMARY KEY,  -- aaaa-mm-dd
  mes        TEXT NOT NULL,     -- aaaa-mm
  semana_iso TEXT NOT NULL,     -- aaaa-Www
  dia_semana INTEGER NOT NULL   -- 1 = segunda
);

CREATE TABLE fato_execucao (
  execucao_id       INTEGER PRIMARY KEY,
  linha_origem      INTEGER NOT NULL,  -- linha no CSV bruto, para auditoria
  data              TEXT NOT NULL REFERENCES dim_calendario (data),
  squad_id          INTEGER NOT NULL REFERENCES dim_squad (squad_id),
  pessoa_id         INTEGER NOT NULL REFERENCES dim_pessoa (pessoa_id),
  suite             TEXT NOT NULL,
  ambiente          TEXT NOT NULL,
  casos_executados  INTEGER NOT NULL CHECK (casos_executados >= 0),
  casos_falhos      INTEGER NOT NULL CHECK (casos_falhos BETWEEN 0 AND casos_executados),
  duracao_min       REAL CHECK (duracao_min IS NULL OR duracao_min > 0)
);
