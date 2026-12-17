const CHAVE_STORAGE_FICHA = "rpg_mestre_ia_ficha_v1";

export const ATRIBUTOS_PADRAO = {
  forca: 10,
  destreza: 14,
  constituicao: 12,
  inteligencia: 12,
  sabedoria: 13,
  carisma: 10
};

export const SIGLAS_ATRIBUTOS = {
  forca: "FOR",
  destreza: "DES",
  constituicao: "CON",
  inteligencia: "INT",
  sabedoria: "SAB",
  carisma: "CAR"
};

export const PERICIAS_PADRAO = [
  {
    id: "acrobacia",
    nome: "Acrobacia",
    atributo_chave: "destreza",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "adestrar_animais",
    nome: "Adestrar Animais",
    atributo_chave: "sabedoria",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "arcanismo",
    nome: "Arcanismo",
    atributo_chave: "inteligencia",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "atletismo",
    nome: "Atletismo",
    atributo_chave: "forca",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "atuacao",
    nome: "Atuação",
    atributo_chave: "carisma",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "enganacao",
    nome: "Enganação",
    atributo_chave: "carisma",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "furtividade",
    nome: "Furtividade",
    atributo_chave: "destreza",
    treinado: true,
    bonus_extra: 0
  },
  {
    id: "historia",
    nome: "História",
    atributo_chave: "inteligencia",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "intimidacao",
    nome: "Intimidação",
    atributo_chave: "carisma",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "intuicao",
    nome: "Intuição",
    atributo_chave: "sabedoria",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "investigacao",
    nome: "Investigação",
    atributo_chave: "inteligencia",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "medicina",
    nome: "Medicina",
    atributo_chave: "sabedoria",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "natureza",
    nome: "Natureza",
    atributo_chave: "inteligencia",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "percepcao",
    nome: "Percepção",
    atributo_chave: "sabedoria",
    treinado: true,
    bonus_extra: 0
  },
  {
    id: "persuasao",
    nome: "Persuasão",
    atributo_chave: "carisma",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "prestidigitacao",
    nome: "Prestidigitação",
    atributo_chave: "destreza",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "religiao",
    nome: "Religião",
    atributo_chave: "inteligencia",
    treinado: false,
    bonus_extra: 0
  },
  {
    id: "sobrevivencia",
    nome: "Sobrevivência",
    atributo_chave: "sabedoria",
    treinado: false,
    bonus_extra: 0
  }
];

export function criar_ficha_padrao() {
  return {
    sistema: "dnd_5e_2024",
    nome: "",
    classe: "",
    antecedente: "",
    nivel: 1,
    pv_atual: 12,
    pv_maximo: 12,
    bonus_proficiencia: 2,
    atributos: { ...ATRIBUTOS_PADRAO },
    pericias: PERICIAS_PADRAO.map((pericia) => ({ ...pericia }))
  };
}

export function formatar_sinal(valor) {
  const numero = Number(valor) || 0;
  return numero >= 0 ? `+${numero}` : `${numero}`;
}

export function calcular_modificador(valor_atributo) {
  const valor_limpo = Math.max(1, Math.min(30, Number(valor_atributo) || 10));
  return Math.floor((valor_limpo - 10) / 2);
}

export function calcular_bonus_proficiencia(nivel) {
  const nivel_limpo = Math.max(1, Math.min(20, Number(nivel) || 1));
  return Math.floor((nivel_limpo - 1) / 4) + 2;
}

function mesclar_pericias_dnd5e(pericias_entrada) {
  const mapa_entrada = new Map();
  if (Array.isArray(pericias_entrada)) {
    pericias_entrada.forEach((p) => {
      if (p && p.id) {
        mapa_entrada.set(p.id, p);
      }
    });
  }

  return PERICIAS_PADRAO.map((padrao) => {
    const salva = mapa_entrada.get(padrao.id) || {};
    return {
      ...padrao,
      treinado: Boolean(salva.treinado ?? padrao.treinado),
      bonus_extra: Number(salva.bonus_extra ?? padrao.bonus_extra) || 0
    };
  });
}

export function recalcular_ficha(ficha_entrada) {
  const base = criar_ficha_padrao();
  const ficha = {
    ...base,
    ...ficha_entrada,
    sistema: "dnd_5e_2024",
    atributos: {
      ...base.atributos,
      ...(ficha_entrada?.atributos || {})
    },
    pericias: mesclar_pericias_dnd5e(ficha_entrada?.pericias)
  };

  const nivel = Math.max(1, Math.min(20, Number(ficha.nivel) || 1));
  const bonus_proficiencia = calcular_bonus_proficiencia(nivel);

  const modificadores = {};
  for (const [chave, valor] of Object.entries(ficha.atributos)) {
    modificadores[chave] = calcular_modificador(valor);
  }

  const pericias_calculadas = ficha.pericias.map((pericia) => {
    const mod_base = modificadores[pericia.atributo_chave] ?? 0;
    const bonus_treino = pericia.treinado ? bonus_proficiencia : 0;
    const bonus_extra = Number(pericia.bonus_extra) || 0;
    const total = mod_base + bonus_treino + bonus_extra;

    return {
      ...pericia,
      mod_base,
      bonus_treino,
      bonus_extra,
      total
    };
  });

  return {
    ...ficha,
    nivel,
    bonus_proficiencia,
    modificadores,
    pericias: pericias_calculadas
  };
}

export function rolar_d20() {
  return Math.floor(Math.random() * 20) + 1;
}

export function rolar_atributo(ficha_calculada, chave_atributo) {
  const dado = rolar_d20();
  const bonus = ficha_calculada.modificadores?.[chave_atributo] ?? 0;
  const total = dado + bonus;

  return {
    tipo_teste: "atributo",
    chave_teste: chave_atributo,
    nome_teste: chave_atributo,
    dado,
    bonus,
    total,
    formula: `1d20 (${dado}) ${formatar_sinal(bonus)} = ${total}`
  };
}

export function rolar_pericia(ficha_calculada, id_pericia) {
  const pericia = ficha_calculada.pericias.find((p) => p.id === id_pericia);
  const dado = rolar_d20();
  const bonus = pericia ? pericia.total : 0;
  const total = dado + bonus;

  return {
    tipo_teste: "pericia",
    chave_teste: id_pericia,
    nome_teste: pericia ? pericia.nome : id_pericia,
    dado,
    bonus,
    total,
    formula: `1d20 (${dado}) ${formatar_sinal(bonus)} = ${total}`
  };
}

export function salvar_ficha_local(ficha) {
  try {
    localStorage.setItem(CHAVE_STORAGE_FICHA, JSON.stringify(ficha));
    return true;
  } catch (erro) {
    console.error("Erro ao salvar ficha no localStorage:", erro);
    return false;
  }
}

export function carregar_ficha_local() {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE_FICHA);
    if (!bruto) {
      return recalcular_ficha(criar_ficha_padrao());
    }
    const dados = JSON.parse(bruto);
    return recalcular_ficha(dados);
  } catch (erro) {
    console.error("Erro ao carregar ficha do localStorage:", erro);
    return recalcular_ficha(criar_ficha_padrao());
  }
}

export function limpar_ficha_local() {
  try {
    localStorage.removeItem(CHAVE_STORAGE_FICHA);
  } catch (erro) {
    console.error("Erro ao limpar ficha do localStorage:", erro);
  }
}
