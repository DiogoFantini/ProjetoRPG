import {
  rolar_atributo,
  rolar_pericia,
  formatar_sinal
} from "./calculo_ficha.js";

export const ESTADOS_TURNO = {
  AGUARDANDO_ACAO: "aguardando_acao",
  AGUARDANDO_ROLAGEM: "aguardando_rolagem",
  PROCESSANDO_MESTRE: "processando_mestre"
};

function limpar_destaques_ficha() {
  document
    .querySelectorAll(".destaque_teste")
    .forEach((elemento) => elemento.classList.remove("destaque_teste"));
}

function destacar_alvo_ficha(pedido_teste) {
  limpar_destaques_ficha();
  if (!pedido_teste) return;

  if (pedido_teste.tipo_teste === "atributo") {
    const cartao = document.querySelector(
      `[data-atributo="${pedido_teste.chave_teste}"]`
    );
    if (cartao) cartao.classList.add("destaque_teste");
  } else if (pedido_teste.tipo_teste === "pericia") {
    const item = document.querySelector(
      `[data-pericia="${pedido_teste.chave_teste}"]`
    );
    if (item) item.classList.add("destaque_teste");
  }
}

function obter_bonus_e_rotulo(ficha_calculada, pedido_teste) {
  if (pedido_teste.tipo_teste === "atributo") {
    const chave = pedido_teste.chave_teste;
    const bonus = ficha_calculada.modificadores?.[chave] ?? 0;
    const rotulo_dom = document.querySelector(
      `[data-atributo="${chave}"] .rotulo_atributo`
    );
    const nome = rotulo_dom ? rotulo_dom.textContent.trim() : chave;
    return { bonus, nome };
  }

  const pericia = ficha_calculada.pericias.find(
    (p) => p.id === pedido_teste.chave_teste
  );
  return {
    bonus: pericia ? pericia.total : 0,
    nome: pericia ? pericia.nome : pedido_teste.chave_teste
  };
}

function simular_resposta_mestre(acao_texto, resultado_rolagem, pedido_anterior) {
  if (resultado_rolagem && pedido_anterior) {
    const passou = resultado_rolagem.total >= pedido_anterior.cd;
    if (passou) {
      return {
        narrativa: `Com ${resultado_rolagem.total} no teste de ${resultado_rolagem.nome_teste} (CD ${pedido_anterior.cd}), você executa "${acao_texto}" com precisão e encontra uma brecha útil na cena sem chamar atenção. O que você faz em seguida?`,
        requer_rolagem: false,
        tipo_teste: null,
        chave_teste: null,
        cd: null
      };
    }

    return {
      narrativa: `Você soma ${resultado_rolagem.total} no teste de ${resultado_rolagem.nome_teste} contra CD ${pedido_anterior.cd}. A tentativa falha e gera um imprevisto imediato na cena, exigindo cautela. Como você reage?`,
      requer_rolagem: false,
      tipo_teste: null,
      chave_teste: null,
      cd: null
    };
  }

  const texto_minusculo = acao_texto.toLowerCase();

  if (texto_minusculo.includes("esconder") || texto_minusculo.includes("furtiv") || texto_minusculo.includes("escalar")) {
    return {
      narrativa: "A chuva abafa parte do som, mas o piso molhado e as sombras exigem cuidado para não alertar quem está por perto.",
      requer_rolagem: true,
      tipo_teste: "pericia",
      chave_teste: "furtividade",
      cd: 13
    };
  }

  if (texto_minusculo.includes("observar") || texto_minusculo.includes("olhar") || texto_minusculo.includes("escutar") || texto_minusculo.includes("perceb")) {
    return {
      narrativa: "Você concentra os sentidos na penumbra e nos ruídos abafados ao redor antes de avançar.",
      requer_rolagem: true,
      tipo_teste: "pericia",
      chave_teste: "percepcao",
      cd: 12
    };
  }

  if (texto_minusculo.includes("investigar") || texto_minusculo.includes("examinar") || texto_minusculo.includes("pista")) {
    return {
      narrativa: "Há detalhes sutis nos rastros e na fechadura que exigem análise atenta para não passar despercebidos.",
      requer_rolagem: true,
      tipo_teste: "pericia",
      chave_teste: "investigacao",
      cd: 14
    };
  }

  if (texto_minusculo.includes("convencer") || texto_minusculo.includes("falar") || texto_minusculo.includes("mentir") || texto_minusculo.includes("persuad")) {
    return {
      narrativa: "A postura de quem está à sua frente deixa claro que apenas boas palavras ou firmeza vão abrir caminho.",
      requer_rolagem: true,
      tipo_teste: "pericia",
      chave_teste: "persuasao",
      cd: 13
    };
  }

  if (texto_minusculo.includes("forçar") || texto_minusculo.includes("empurrar") || texto_minusculo.includes("quebrar")) {
    return {
      narrativa: "A resistência exige esforço físico direto para mover ou romper o obstáculo.",
      requer_rolagem: true,
      tipo_teste: "atributo",
      chave_teste: "forca",
      cd: 13
    };
  }

  return {
    narrativa: `Você decide: "${acao_texto}". A cena responde ao seu movimento, revelando novos detalhes à frente. Qual é o seu próximo passo?`,
    requer_rolagem: false,
    tipo_teste: null,
    chave_teste: null,
    cd: null
  };
}

export function criar_controlador_turno({
  obter_ficha,
  adicionar_mensagem,
  ao_atualizar_estado
}) {
  let estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
  let pedido_pendente = null;
  let ultima_acao = "";

  const elementos = {
    status_turno: document.getElementById("status_turno"),
    formulario_acao: document.getElementById("formulario_acao"),
    entrada_acao: document.getElementById("entrada_acao"),
    botao_enviar_acao: document.getElementById("botao_enviar_acao"),
    area_rolagem: document.getElementById("area_rolagem_solicitada"),
    texto_pedido_teste: document.getElementById("texto_pedido_teste"),
    botao_rolar_teste: document.getElementById("botao_rolar_teste"),
    botao_nova_cena: document.getElementById("botao_nova_cena")
  };

  function atualizar_interface_estado() {
    const ficha = obter_ficha();

    if (estado_atual === ESTADOS_TURNO.AGUARDANDO_ACAO) {
      limpar_destaques_ficha();
      elementos.status_turno.textContent = "Aguardando ação do jogador";
      elementos.entrada_acao.disabled = false;
      elementos.botao_enviar_acao.disabled = false;
      elementos.area_rolagem.classList.add("oculto");
      elementos.botao_rolar_teste.disabled = true;
    } else if (estado_atual === ESTADOS_TURNO.AGUARDANDO_ROLAGEM && pedido_pendente) {
      const { bonus, nome } = obter_bonus_e_rotulo(ficha, pedido_pendente);
      elementos.status_turno.textContent = "Aguardando rolagem solicitada";
      elementos.entrada_acao.disabled = true;
      elementos.botao_enviar_acao.disabled = true;
      elementos.area_rolagem.classList.remove("oculto");
      elementos.botao_rolar_teste.disabled = false;
      elementos.texto_pedido_teste.textContent = `Teste pedido: ${nome} (${formatar_sinal(bonus)}) — CD ${pedido_pendente.cd}`;
      elementos.botao_rolar_teste.textContent = `Rolar ${nome} (${formatar_sinal(bonus)})`;
      destacar_alvo_ficha(pedido_pendente);
    } else if (estado_atual === ESTADOS_TURNO.PROCESSANDO_MESTRE) {
      limpar_destaques_ficha();
      elementos.status_turno.textContent = "Mestre narrando...";
      elementos.entrada_acao.disabled = true;
      elementos.botao_enviar_acao.disabled = true;
      elementos.area_rolagem.classList.add("oculto");
      elementos.botao_rolar_teste.disabled = true;
    }

    if (typeof ao_atualizar_estado === "function") {
      ao_atualizar_estado({
        estado: estado_atual,
        pedido: pedido_pendente
      });
    }
  }

  function aplicar_resposta_mestre(resposta) {
    adicionar_mensagem({
      tipo: "mestre",
      autor: "Mestre (Simulado)",
      texto: resposta.narrativa
    });

    if (resposta.requer_rolagem) {
      pedido_pendente = {
        tipo_teste: resposta.tipo_teste,
        chave_teste: resposta.chave_teste,
        cd: resposta.cd
      };
      estado_atual = ESTADOS_TURNO.AGUARDANDO_ROLAGEM;
    } else {
      pedido_pendente = null;
      estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
      elementos.entrada_acao.focus();
    }

    atualizar_interface_estado();
  }

  function enviar_acao(texto_acao) {
    if (estado_atual !== ESTADOS_TURNO.AGUARDANDO_ACAO) return;

    const acao_limpa = texto_acao.trim();
    if (!acao_limpa) return;

    ultima_acao = acao_limpa;
    adicionar_mensagem({
      tipo: "jogador",
      autor: obter_ficha().nome || "Jogador",
      texto: acao_limpa
    });

    elementos.entrada_acao.value = "";
    estado_atual = ESTADOS_TURNO.PROCESSANDO_MESTRE;
    atualizar_interface_estado();

    setTimeout(() => {
      const resposta = simular_resposta_mestre(ultima_acao, null, null);
      aplicar_resposta_mestre(resposta);
    }, 350);
  }

  function executar_rolagem_pendente() {
    if (estado_atual !== ESTADOS_TURNO.AGUARDANDO_ROLAGEM || !pedido_pendente) {
      return;
    }

    const ficha = obter_ficha();
    const pedido_atual = { ...pedido_pendente };

    const resultado =
      pedido_atual.tipo_teste === "atributo"
        ? rolar_atributo(ficha, pedido_atual.chave_teste)
        : rolar_pericia(ficha, pedido_atual.chave_teste);

    const passou = resultado.total >= pedido_atual.cd;
    const status_texto = passou ? "Sucesso" : "Falha";

    adicionar_mensagem({
      tipo: "sistema",
      autor: "Teste Solicitado",
      texto: `${resultado.nome_teste} (CD ${pedido_atual.cd}): ${resultado.formula} — ${status_texto}`
    });

    pedido_pendente = null;
    estado_atual = ESTADOS_TURNO.PROCESSANDO_MESTRE;
    atualizar_interface_estado();

    setTimeout(() => {
      const resposta = simular_resposta_mestre(
        ultima_acao,
        resultado,
        pedido_atual
      );
      aplicar_resposta_mestre(resposta);
    }, 350);
  }

  function reiniciar_cena() {
    pedido_pendente = null;
    ultima_acao = "";
    estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
    atualizar_interface_estado();
    adicionar_mensagem({
      tipo: "mestre",
      autor: "Mestre (Simulado)",
      texto:
        "A cena recomeça na entrada da taverna O Javali Adormecido sob a chuva fina. Qual é a sua ação?"
    });
  }

  elementos.formulario_acao.addEventListener("submit", (evento) => {
    evento.preventDefault();
    enviar_acao(elementos.entrada_acao.value);
  });

  elementos.botao_rolar_teste.addEventListener("click", () => {
    executar_rolagem_pendente();
  });

  elementos.botao_nova_cena.addEventListener("click", () => {
    reiniciar_cena();
  });

  atualizar_interface_estado();

  return {
    obter_estado: () => estado_atual,
    obter_pedido_pendente: () => pedido_pendente,
    enviar_acao,
    executar_rolagem_pendente,
    reiniciar_cena,
    sincronizar_ficha_visual: atualizar_interface_estado
  };
}
