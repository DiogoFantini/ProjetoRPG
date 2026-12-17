const CHAVE_STORAGE_FICHA = "rpg_mestre_ia_ficha_v1";

export const CLASSES_DND_2024 = {
  barbaro: { id: "barbaro", nome: "Bárbaro", dado_vida: 12, media_fixa: 7 },
  bardo: { id: "bardo", nome: "Bardo", dado_vida: 8, media_fixa: 5 },
  bruxo: { id: "bruxo", nome: "Bruxo", dado_vida: 8, media_fixa: 5 },
  clerigo: { id: "clerigo", nome: "Clérigo", dado_vida: 8, media_fixa: 5 },
  druida: { id: "druida", nome: "Druida", dado_vida: 8, media_fixa: 5 },
  feiticeiro: { id: "feiticeiro", nome: "Feiticeiro", dado_vida: 6, media_fixa: 4 },
  guerreiro: { id: "guerreiro", nome: "Guerreiro", dado_vida: 10, media_fixa: 6 },
  ladino: { id: "ladino", nome: "Ladino", dado_vida: 8, media_fixa: 5 },
  mago: { id: "mago", nome: "Mago", dado_vida: 6, media_fixa: 4 },
  monge: { id: "monge", nome: "Monge", dado_vida: 8, media_fixa: 5 },
  paladino: { id: "paladino", nome: "Paladino", dado_vida: 10, media_fixa: 6 },
  patrulheiro: { id: "patrulheiro", nome: "Patrulheiro", dado_vida: 10, media_fixa: 6 }
};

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
  { id: "acrobacia", nome: "Acrobacia", atributo_chave: "destreza", treinado: false, bonus_extra: 0 },
  { id: "adestrar_animais", nome: "Adestrar Animais", atributo_chave: "sabedoria", treinado: false, bonus_extra: 0 },
  { id: "arcanismo", nome: "Arcanismo", atributo_chave: "inteligencia", treinado: false, bonus_extra: 0 },
  { id: "atletismo", nome: "Atletismo", atributo_chave: "forca", treinado: false, bonus_extra: 0 },
  { id: "atuacao", nome: "Atuação", atributo_chave: "carisma", treinado: false, bonus_extra: 0 },
  { id: "enganacao", nome: "Enganação", atributo_chave: "carisma", treinado: false, bonus_extra: 0 },
  { id: "furtividade", nome: "Furtividade", atributo_chave: "destreza", treinado: true, bonus_extra: 0 },
  { id: "historia", nome: "História", atributo_chave: "inteligencia", treinado: false, bonus_extra: 0 },
  { id: "intimidacao", nome: "Intimidação", atributo_chave: "carisma", treinado: false, bonus_extra: 0 },
  { id: "intuicao", nome: "Intuição", atributo_chave: "sabedoria", treinado: false, bonus_extra: 0 },
  { id: "investigacao", nome: "Investigação", atributo_chave: "inteligencia", treinado: false, bonus_extra: 0 },
  { id: "medicina", nome: "Medicina", atributo_chave: "sabedoria", treinado: false, bonus_extra: 0 },
  { id: "natureza", nome: "Natureza", atributo_chave: "inteligencia", treinado: false, bonus_extra: 0 },
  { id: "percepcao", nome: "Percepção", atributo_chave: "sabedoria", treinado: true, bonus_extra: 0 },
  { id: "persuasao", nome: "Persuasão", atributo_chave: "carisma", treinado: false, bonus_extra: 0 },
  { id: "prestidigitacao", nome: "Prestidigitação", atributo_chave: "destreza", treinado: false, bonus_extra: 0 },
  { id: "religiao", nome: "Religião", atributo_chave: "inteligencia", treinado: false, bonus_extra: 0 },
  { id: "sobrevivencia", nome: "Sobrevivência", atributo_chave: "sabedoria", treinado: false, bonus_extra: 0 }
];

export function obter_classe_dnd(id_classe) {
  return CLASSES_DND_2024[id_classe] || CLASSES_DND_2024.guerreiro;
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

export function calcular_pv_maximo_dnd(ficha) {
  const mod_con = calcular_modificador(ficha.atributos?.constituicao ?? 10);
  const classe_base = obter_classe_dnd(ficha.classe_id);
  const nivel = Math.max(1, Math.min(20, Number(ficha.nivel) || 1));

  // Nível 1: dado de vida máximo da classe base + CON (mínimo 1)
  const pv_nivel_1 = Math.max(1, classe_base.dado_vida + mod_con);

  const ganhos_extras = Array.isArray(ficha.ganhos_pv_niveis)
    ? ficha.ganhos_pv_niveis
    : [];

  let total_extra = 0;
  for (let n = 2; n <= nivel; n++) {
    const registro = ganhos_extras.find((item) => item.nivel === n);
    if (registro) {
      const classe_ganho = obter_classe_dnd(registro.classe_id || ficha.classe_id);
      const base_ganho =
        registro.modo === "dado"
          ? Math.max(1, Math.min(classe_ganho.dado_vida, Number(registro.rolagem_dado) || 1))
          : classe_ganho.media_fixa;
      total_extra += Math.max(1, base_ganho + mod_con);
    } else {
      const classe_ativa =
        ficha.multiclasse_ativa && ficha.classe_secundaria_id
          ? obter_classe_dnd(ficha.classe_secundaria_id)
          : classe_base;
      total_extra += Math.max(1, classe_ativa.media_fixa + mod_con);
    }
  }

  return pv_nivel_1 + total_extra;
}

export function aplicar_ganho_nivel_pv(ficha, novo_nivel, modo, classe_alvo_id) {
  const mod_con = calcular_modificador(ficha.atributos?.constituicao ?? 10);
  const classe_alvo = obter_classe_dnd(classe_alvo_id || ficha.classe_id);

  let valor_dado = classe_alvo.media_fixa;
  let ganho_liquido = Math.max(1, classe_alvo.media_fixa + mod_con);

  if (modo === "dado") {
    valor_dado = Math.floor(Math.random() * classe_alvo.dado_vida) + 1;
    ganho_liquido = Math.max(1, valor_dado + mod_con);
  }

  const filtrados = (ficha.ganhos_pv_niveis || []).filter(
    (item) => item.nivel !== novo_nivel
  );

  filtrados.push({
    nivel: novo_nivel,
    classe_id: classe_alvo.id,
    modo: modo === "dado" ? "dado" : "media",
    rolagem_dado: valor_dado,
    ganho_liquido
  });

  const pv_anterior_max = ficha.pv_maximo ?? 0;
  const ficha_atualizada = recalcular_ficha({
    ...ficha,
    nivel: novo_nivel,
    ganhos_pv_niveis: filtrados
  });

  const diferenca_max = Math.max(0, ficha_atualizada.pv_maximo - pv_anterior_max);
  ficha_atualizada.pv_atual = Math.min(
    ficha_atualizada.pv_maximo,
    Math.max(0, (ficha.pv_atual ?? 0) + diferenca_max)
  );

  return {
    ficha: ficha_atualizada,
    detalhes_ganho: {
      nivel: novo_nivel,
      classe_nome: classe_alvo.nome,
      dado_vida: classe_alvo.dado_vida,
      media_fixa: classe_alvo.media_fixa,
      modo: modo === "dado" ? "dado" : "media",
      valor_dado,
      mod_con,
      ganho_liquido
    }
  };
}

export function criar_ficha_padrao() {
  const base = {
    sistema: "dnd_5e_2024",
    nome: "",
    classe_id: "guerreiro",
    classe: "Guerreiro",
    multiclasse_ativa: false,
    classe_secundaria_id: "bardo",
    antecedente: "",
    nivel: 1,
    pv_base_nivel_1: 11,
    pv_atual: 11,
    pv_maximo: 11,
    bonus_proficiencia: 2,
    ganhos_pv_niveis: [],
    atributos: { ...ATRIBUTOS_PADRAO },
    pericias: PERICIAS_PADRAO.map((pericia) => ({ ...pericia }))
  };
  base.pv_base_nivel_1 = calcular_pv_maximo_dnd({ ...base, nivel: 1 });
  base.pv_maximo = base.pv_base_nivel_1;
  base.pv_atual = base.pv_base_nivel_1;
  return base;
}

function mesclar_pericias_dnd5e(pericias_entrada) {
  const mapa_entrada = new Map();
  if (Array.isArray(pericias_entrada)) {
    pericias_entrada.forEach((p) => {
      if (p && p.id) mapa_entrada.set(p.id, p);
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
  const classe_principal = obter_classe_dnd(
    ficha_entrada?.classe_id || base.classe_id
  );
  const nivel = Math.max(1, Math.min(20, Number(ficha_entrada?.nivel) || 1));
  const multiclasse_ativa = nivel > 1 ? Boolean(ficha_entrada?.multiclasse_ativa) : false;

  const ficha = {
    ...base,
    ...ficha_entrada,
    sistema: "dnd_5e_2024",
    classe_id: classe_principal.id,
    classe: classe_principal.nome,
    multiclasse_ativa,
    classe_secundaria_id: ficha_entrada?.classe_secundaria_id || base.classe_secundaria_id,
    nivel,
    ganhos_pv_niveis: Array.isArray(ficha_entrada?.ganhos_pv_niveis)
      ? ficha_entrada.ganhos_pv_niveis
      : [],
    atributos: {
      ...base.atributos,
      ...(ficha_entrada?.atributos || {})
    },
    pericias: mesclar_pericias_dnd5e(ficha_entrada?.pericias)
  };

  const bonus_proficiencia = calcular_bonus_proficiencia(nivel);
  const modificadores = {};
  for (const [chave, valor] of Object.entries(ficha.atributos)) {
    modificadores[chave] = calcular_modificador(valor);
  }

  const pv_base_nivel_1 = calcular_pv_maximo_dnd({ ...ficha, nivel: 1 });
  const pv_maximo = calcular_pv_maximo_dnd(ficha);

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
    bonus_proficiencia,
    pv_base_nivel_1,
    pv_maximo,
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
    return recalcular_ficha(JSON.parse(bruto));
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
