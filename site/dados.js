// gerado por qualidade/pipeline.py, não edite à mão
window.PAINEL = {
 "periodo": {
  "inicio": "2026-01-01",
  "fim": "2026-10-31"
 },
 "qualidade": {
  "brutas": 1399,
  "aceitas": 1346,
  "corrigidas": 108,
  "rejeitadas": 44,
  "removidas": 9,
  "regras": [
   {
    "regra": "duplicada",
    "acao": "removida",
    "descricao": "Linha idêntica a outra do mesmo export",
    "linhas": 9,
    "exemplos": [
     {
      "linha": 1392,
      "valor": "2026-03-09"
     },
     {
      "linha": 1393,
      "valor": "2026-03-09"
     },
     {
      "linha": 1394,
      "valor": "2026-03-10"
     }
    ]
   },
   {
    "regra": "campo_vazio",
    "acao": "rejeitada",
    "descricao": "Campo obrigatório vazio",
    "linhas": 8,
    "exemplos": [
     {
      "linha": 191,
      "valor": "casos_falhos"
     },
     {
      "linha": 451,
      "valor": "squad"
     },
     {
      "linha": 729,
      "valor": "squad"
     }
    ]
   },
   {
    "regra": "data_invalida",
    "acao": "rejeitada",
    "descricao": "Data que não existe ou não dá pra ler",
    "linhas": 3,
    "exemplos": [
     {
      "linha": 416,
      "valor": "31/02/2026"
     },
     {
      "linha": 1037,
      "valor": "2026-13-01"
     },
     {
      "linha": 1183,
      "valor": "ontem"
     }
    ]
   },
   {
    "regra": "data_fora_do_periodo",
    "acao": "rejeitada",
    "descricao": "Data fora do período analisado",
    "linhas": 4,
    "exemplos": [
     {
      "linha": 763,
      "valor": "2027-06-19"
     },
     {
      "linha": 945,
      "valor": "2027-07-28"
     },
     {
      "linha": 981,
      "valor": "2027-08-05"
     }
    ]
   },
   {
    "regra": "squad_desconhecido",
    "acao": "rejeitada",
    "descricao": "Squad que não existe no cadastro",
    "linhas": 3,
    "exemplos": [
     {
      "linha": 498,
      "valor": "Squad Teste"
     },
     {
      "linha": 883,
      "valor": "Squad Teste"
     },
     {
      "linha": 1208,
      "valor": "Squad Teste"
     }
    ]
   },
   {
    "regra": "numero_negativo",
    "acao": "rejeitada",
    "descricao": "Contagem negativa",
    "linhas": 6,
    "exemplos": [
     {
      "linha": 15,
      "valor": "202 / -11"
     },
     {
      "linha": 228,
      "valor": "75 / -5"
     },
     {
      "linha": 528,
      "valor": "179 / -18"
     }
    ]
   },
   {
    "regra": "falhas_maior_que_execucoes",
    "acao": "rejeitada",
    "descricao": "Mais falhas do que casos executados",
    "linhas": 20,
    "exemplos": [
     {
      "linha": 6,
      "valor": "128 falhas em 3"
     },
     {
      "linha": 73,
      "valor": "76 falhas em 3"
     },
     {
      "linha": 141,
      "valor": "188 falhas em 4"
     }
    ]
   },
   {
    "regra": "squad_variante",
    "acao": "corrigida",
    "descricao": "Nome do squad com caixa ou espaço diferente",
    "linhas": 56,
    "exemplos": [
     {
      "linha": 9,
      "valor": "'APP MOBILE'"
     },
     {
      "linha": 54,
      "valor": "'Pagamentos  '"
     },
     {
      "linha": 99,
      "valor": "' Pagamentos '"
     }
    ]
   },
   {
    "regra": "data_brasileira",
    "acao": "corrigida",
    "descricao": "Data em dd/mm/aaaa convertida para aaaa-mm-dd",
    "linhas": 42,
    "exemplos": [
     {
      "linha": 36,
      "valor": "09/01/2026"
     },
     {
      "linha": 129,
      "valor": "27/01/2026"
     },
     {
      "linha": 150,
      "valor": "29/01/2026"
     }
    ]
   },
   {
    "regra": "duracao_zero",
    "acao": "corrigida",
    "descricao": "Duração zero com casos executados: vira vazia",
    "linhas": 10,
    "exemplos": [
     {
      "linha": 39,
      "valor": "0"
     },
     {
      "linha": 70,
      "valor": "0"
     },
     {
      "linha": 303,
      "valor": "0"
     }
    ]
   }
  ]
 },
 "taxa_geral": {
  "ingenua": 0.074503,
  "validada": 0.060837
 },
 "mensal": [
  {
   "mes": "2026-01",
   "squad": "App Mobile",
   "taxa_falha": 0.077548,
   "casos": 3198,
   "lotes": 28
  },
  {
   "mes": "2026-01",
   "squad": "Busca",
   "taxa_falha": 0.030552,
   "casos": 5237,
   "lotes": 42
  },
  {
   "mes": "2026-01",
   "squad": "Cadastro",
   "taxa_falha": 0.041118,
   "casos": 6080,
   "lotes": 44
  },
  {
   "mes": "2026-01",
   "squad": "Pagamentos",
   "taxa_falha": 0.113586,
   "casos": 4983,
   "lotes": 39
  },
  {
   "mes": "2026-02",
   "squad": "App Mobile",
   "taxa_falha": 0.069543,
   "casos": 3523,
   "lotes": 27
  },
  {
   "mes": "2026-02",
   "squad": "Busca",
   "taxa_falha": 0.029377,
   "casos": 4221,
   "lotes": 33
  },
  {
   "mes": "2026-02",
   "squad": "Cadastro",
   "taxa_falha": 0.04099,
   "casos": 4001,
   "lotes": 31
  },
  {
   "mes": "2026-02",
   "squad": "Pagamentos",
   "taxa_falha": 0.100555,
   "casos": 3242,
   "lotes": 29
  },
  {
   "mes": "2026-03",
   "squad": "App Mobile",
   "taxa_falha": 0.087381,
   "casos": 3685,
   "lotes": 26
  },
  {
   "mes": "2026-03",
   "squad": "Busca",
   "taxa_falha": 0.032479,
   "casos": 4095,
   "lotes": 32
  },
  {
   "mes": "2026-03",
   "squad": "Cadastro",
   "taxa_falha": 0.036242,
   "casos": 4939,
   "lotes": 37
  },
  {
   "mes": "2026-03",
   "squad": "Pagamentos",
   "taxa_falha": 0.171197,
   "casos": 4194,
   "lotes": 35
  },
  {
   "mes": "2026-04",
   "squad": "App Mobile",
   "taxa_falha": 0.067609,
   "casos": 2618,
   "lotes": 23
  },
  {
   "mes": "2026-04",
   "squad": "Busca",
   "taxa_falha": 0.029813,
   "casos": 3958,
   "lotes": 33
  },
  {
   "mes": "2026-04",
   "squad": "Cadastro",
   "taxa_falha": 0.042236,
   "casos": 4025,
   "lotes": 33
  },
  {
   "mes": "2026-04",
   "squad": "Pagamentos",
   "taxa_falha": 0.087977,
   "casos": 4558,
   "lotes": 35
  },
  {
   "mes": "2026-05",
   "squad": "App Mobile",
   "taxa_falha": 0.085899,
   "casos": 3411,
   "lotes": 26
  },
  {
   "mes": "2026-05",
   "squad": "Busca",
   "taxa_falha": 0.030519,
   "casos": 3932,
   "lotes": 31
  },
  {
   "mes": "2026-05",
   "squad": "Cadastro",
   "taxa_falha": 0.047386,
   "casos": 4495,
   "lotes": 36
  },
  {
   "mes": "2026-05",
   "squad": "Pagamentos",
   "taxa_falha": 0.074561,
   "casos": 4560,
   "lotes": 33
  },
  {
   "mes": "2026-06",
   "squad": "App Mobile",
   "taxa_falha": 0.086898,
   "casos": 2969,
   "lotes": 26
  },
  {
   "mes": "2026-06",
   "squad": "Busca",
   "taxa_falha": 0.035451,
   "casos": 5416,
   "lotes": 42
  },
  {
   "mes": "2026-06",
   "squad": "Cadastro",
   "taxa_falha": 0.037165,
   "casos": 4332,
   "lotes": 30
  },
  {
   "mes": "2026-06",
   "squad": "Pagamentos",
   "taxa_falha": 0.064098,
   "casos": 5086,
   "lotes": 40
  },
  {
   "mes": "2026-07",
   "squad": "App Mobile",
   "taxa_falha": 0.077547,
   "casos": 3701,
   "lotes": 29
  },
  {
   "mes": "2026-07",
   "squad": "Busca",
   "taxa_falha": 0.067506,
   "casos": 5244,
   "lotes": 40
  },
  {
   "mes": "2026-07",
   "squad": "Cadastro",
   "taxa_falha": 0.034749,
   "casos": 4662,
   "lotes": 39
  },
  {
   "mes": "2026-07",
   "squad": "Pagamentos",
   "taxa_falha": 0.055967,
   "casos": 5539,
   "lotes": 43
  },
  {
   "mes": "2026-08",
   "squad": "App Mobile",
   "taxa_falha": 0.07812,
   "casos": 2957,
   "lotes": 23
  },
  {
   "mes": "2026-08",
   "squad": "Busca",
   "taxa_falha": 0.084374,
   "casos": 4326,
   "lotes": 31
  },
  {
   "mes": "2026-08",
   "squad": "Cadastro",
   "taxa_falha": 0.03462,
   "casos": 5777,
   "lotes": 43
  },
  {
   "mes": "2026-08",
   "squad": "Pagamentos",
   "taxa_falha": 0.055352,
   "casos": 3541,
   "lotes": 32
  },
  {
   "mes": "2026-09",
   "squad": "App Mobile",
   "taxa_falha": 0.064901,
   "casos": 3852,
   "lotes": 28
  },
  {
   "mes": "2026-09",
   "squad": "Busca",
   "taxa_falha": 0.081885,
   "casos": 4775,
   "lotes": 37
  },
  {
   "mes": "2026-09",
   "squad": "Cadastro",
   "taxa_falha": 0.042301,
   "casos": 5059,
   "lotes": 39
  },
  {
   "mes": "2026-09",
   "squad": "Pagamentos",
   "taxa_falha": 0.058011,
   "casos": 3982,
   "lotes": 29
  },
  {
   "mes": "2026-10",
   "squad": "App Mobile",
   "taxa_falha": 0.07664,
   "casos": 1631,
   "lotes": 17
  },
  {
   "mes": "2026-10",
   "squad": "Busca",
   "taxa_falha": 0.084904,
   "casos": 5677,
   "lotes": 42
  },
  {
   "mes": "2026-10",
   "squad": "Cadastro",
   "taxa_falha": 0.039304,
   "casos": 4198,
   "lotes": 36
  },
  {
   "mes": "2026-10",
   "squad": "Pagamentos",
   "taxa_falha": 0.044901,
   "casos": 5501,
   "lotes": 47
  }
 ],
 "squads": [
  {
   "squad": "App Mobile",
   "taxa_falha": 0.077223,
   "taxa_inicio": 0.07832,
   "taxa_fim": 0.071801,
   "casos": 31545,
   "lotes": 253,
   "duracao_media_min": 34.475,
   "horas": 144.795,
   "taxa_ingenua": 0.076003
  },
  {
   "squad": "Busca",
   "taxa_falha": 0.052025,
   "taxa_inicio": 0.030768,
   "taxa_fim": 0.083773,
   "casos": 46881,
   "lotes": 363,
   "duracao_media_min": 36.355923,
   "horas": 219.953333,
   "taxa_ingenua": 0.099009
  },
  {
   "squad": "Cadastro",
   "taxa_falha": 0.03948,
   "taxa_inicio": 0.039481,
   "taxa_fim": 0.038513,
   "casos": 47568,
   "lotes": 368,
   "duracao_media_min": 36.11326,
   "horas": 217.883333,
   "taxa_ingenua": 0.03944
  },
  {
   "squad": "Pagamentos",
   "taxa_falha": 0.081021,
   "taxa_inicio": 0.12964,
   "taxa_fim": 0.051751,
   "casos": 45186,
   "lotes": 362,
   "duracao_media_min": 34.232033,
   "horas": 204.821667,
   "taxa_ingenua": 0.084422
  }
 ],
 "carga": [
  {
   "squad": "App Mobile",
   "pessoa": "Nico",
   "lotes": 95,
   "casos": 11531,
   "horas": 53.323333,
   "parcela": 0.365541
  },
  {
   "squad": "App Mobile",
   "pessoa": "Gabi",
   "lotes": 82,
   "casos": 10349,
   "horas": 46.99,
   "parcela": 0.328071
  },
  {
   "squad": "App Mobile",
   "pessoa": "Iara",
   "lotes": 76,
   "casos": 9665,
   "horas": 44.481667,
   "parcela": 0.306388
  },
  {
   "squad": "Busca",
   "pessoa": "Lucas",
   "lotes": 289,
   "casos": 37388,
   "horas": 175.743333,
   "parcela": 0.797509
  },
  {
   "squad": "Busca",
   "pessoa": "Ana",
   "lotes": 42,
   "casos": 5521,
   "horas": 25.956667,
   "parcela": 0.117766
  },
  {
   "squad": "Busca",
   "pessoa": "Duda",
   "lotes": 32,
   "casos": 3972,
   "horas": 18.253333,
   "parcela": 0.084725
  },
  {
   "squad": "Cadastro",
   "pessoa": "Tomás",
   "lotes": 195,
   "casos": 24895,
   "horas": 113.888333,
   "parcela": 0.523356
  },
  {
   "squad": "Cadastro",
   "pessoa": "Bia",
   "lotes": 173,
   "casos": 22673,
   "horas": 103.995,
   "parcela": 0.476644
  },
  {
   "squad": "Pagamentos",
   "pessoa": "Marina",
   "lotes": 141,
   "casos": 17826,
   "horas": 78.593333,
   "parcela": 0.394503
  },
  {
   "squad": "Pagamentos",
   "pessoa": "Rafa",
   "lotes": 112,
   "casos": 14327,
   "horas": 65.558333,
   "parcela": 0.317067
  },
  {
   "squad": "Pagamentos",
   "pessoa": "Caio",
   "lotes": 109,
   "casos": 13033,
   "horas": 60.67,
   "parcela": 0.28843
  }
 ]
};
