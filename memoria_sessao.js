const CHAVE_STORAGE_SESSAO = "rpg_mestre_ia_sessao_v1";
const LIMITE_JANELA_RECENTE = 10;
const LIMITE_MARCOS_CAMPANHA = 12;

export function criar_sessao_padrao() {
  return {
    tema_cenario: "Fantasia Medieval",
    resumo_campanha:
      "A aventura começa na vila fronteiriça, diante da taverna O Javali Adormecido sob uma chuva fina.",
    fatos_importantes: [],
    estado_personagem_narrativo: {
      local_atual: "Entrada da taverna O Javali Adormecido",
      condicoes: [],
      itens_relevantes: []
    },
    mensagens_completas: [],
    janela_recente: []
  };
}

export function carregar_sessao_local() {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE_SESSAO);
    if (!bruto) {
      return criar_sessao_padrao();
    }

    const dados = JSON.parse(bruto);
    const padrao = criar_sessao_padrao();

    return {
      ...padrao,
      ...dados,
      estado_personagem_narrativo: {
        ...padrao.estado_personagem_narrativo,
        ...(dados?.estado_personagem_narrativo || {})
      },
      fatos_importantes: Array.isArray(dados?.fatos_importantes)
        ? dados.fatos_importantes
        : [],
      mensagens_completas: Array.isArray(dados?.mensagens_completas)
        ? dados.mensagens_completas
        : [],
      janela_recente: Array.isArray(dados?.janela_recente)
        ? dados.janela_recente.slice(-LIMITE_JANELA_RECENTE)
        : []
    };
  } catch (erro) {
    console.error("Erro ao carregar sessão do localStorage:", erro);
    return criar_sessao_padrao();
  }
}

export function salvar_sessao_local(sessao) {
  try {
    localStorage.setItem(CHAVE_STORAGE_SESSAO, JSON.stringify(sessao));
    return true;
  } catch (erro) {
    console.error("Erro ao salvar sessão no localStorage:", erro);
    return false;
  }
}

function condensar_mensagem_antiga(sessao, mensagem_antiga) {
  if (!mensagem_antiga || !mensagem_antiga.texto) return;

  const trecho = mensagem_antiga.texto.replace(/\s+/g, " ").trim();
  const trecho_curto =
    trecho.length > 140 ? `${trecho.slice(0, 137)}...` : trecho;

  if (mensagem_antiga.tipo === "sistema" || mensagem_antiga.tipo === "jogador") {
    sessao.fatos_importantes.push(`${mensagem_antiga.autor}: ${trecho_curto}`);
    if (sessao.fatos_importantes.length > LIMITE_MARCOS_CAMPANHA) {
      sessao.fatos_importantes.shift();
    }
  }

  if (mensagem_antiga.tipo === "mestre") {
    sessao.resumo_campanha = `${sessao.resumo_campanha} ${trecho_curto}`.trim();
    if (sessao.resumo_campanha.length > 900) {
      sessao.resumo_campanha = `...${sessao.resumo_campanha.slice(-880)}`;
    }
  }
}

export function criar_gerenciador_memoria() {
  let sessao = carregar_sessao_local();

  function registrar_mensagem({ tipo, autor, texto }) {
    const entrada = {
      tipo,
      autor,
      texto,
      timestamp: new Date().toISOString()
    };

    sessao.mensagens_completas.push(entrada);
    sessao.janela_recente.push({
      tipo: entrada.tipo,
      autor: entrada.autor,
      texto: entrada.texto
    });

    while (sessao.janela_recente.length > LIMITE_JANELA_RECENTE) {
      const removida = sessao.janela_recente.shift();
      condensar_mensagem_antiga(sessao, removida);
    }

    salvar_sessao_local(sessao);
    return entrada;
  }

  function atualizar_estado_narrativo(parcial) {
    sessao.estado_personagem_narrativo = {
      ...sessao.estado_personagem_narrativo,
      ...parcial
    };
    salvar_sessao_local(sessao);
  }

  function atualizar_resumo_campanha(novo_resumo) {
    if (typeof novo_resumo === "string" && novo_resumo.trim()) {
      sessao.resumo_campanha = novo_resumo.trim();
      salvar_sessao_local(sessao);
    }
  }

  function montar_contexto_ia() {
    return {
      tema_cenario: sessao.tema_cenario,
      resumo_campanha: sessao.resumo_campanha,
      fatos_importantes: [...sessao.fatos_importantes],
      estado_personagem_narrativo: {
        ...sessao.estado_personagem_narrativo
      },
      historico_recente: [...sessao.janela_recente]
    };
  }

  function limpar_sessao(novo_tema = "Fantasia Medieval", texto_inicial = "") {
    sessao = criar_sessao_padrao();
    sessao.tema_cenario = novo_tema;
    if (texto_inicial.trim()) {
      sessao.resumo_campanha = texto_inicial.trim();
    }
    salvar_sessao_local(sessao);
    return sessao;
  }

  return {
    obter_sessao: () => sessao,
    registrar_mensagem,
    atualizar_estado_narrativo,
    atualizar_resumo_campanha,
    montar_contexto_ia,
    limpar_sessao
  };
}
