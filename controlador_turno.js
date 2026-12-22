import {
  rolar_atributo,
  rolar_pericia,
  formatar_sinal
} from "./calculo_ficha.js";
import { abrir_bandeja_d20 } from "./bandeja_dados.js";
import { consultar_mestre_ia } from "./mestre_ia.js";
import { criar_gerenciador_memoria } from "./memoria_sessao.js";
import { obter_cenario_por_id } from "./cenarios_e_exportacao.js";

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

export function criar_controlador_turno({
  obter_ficha,
  adicionar_mensagem,
  ao_atualizar_estado,
  obter_historico
}) {
  let estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
  let pedido_pendente = null;
  let ultima_acao = "";
  const memoria = criar_gerenciador_memoria();
  const historico_interno = [];

  const elementos = {
    status_turno: document.getElementById("status_turno"),
    formulario_acao: document.getElementById("formulario_acao"),
    entrada_acao: document.getElementById("entrada_acao"),
    botao_enviar_acao: document.getElementById("botao_enviar_acao"),
    area_rolagem: document.getElementById("area_rolagem_solicitada"),
    texto_pedido_teste: document.getElementById("texto_pedido_teste"),
    botao_rolar_teste: document.getElementById("botao_rolar_teste"),
    botao_nova_cena: document.getElementById("botao_nova_cena"),
    seletor_cenario: document.getElementById("seletor_cenario"),
    historico_mensagens: document.getElementById("historico_mensagens")
  };

  function registrar_e_exibir_mensagem(mensagem) {
    memoria.registrar_mensagem(mensagem);
    historico_interno.push({
      tipo: mensagem.tipo,
      autor: mensagem.autor,
      texto: mensagem.texto
    });
    if (historico_interno.length > 24) {
      historico_interno.shift();
    }
    adicionar_mensagem(mensagem);
  }

  function montar_historico_envio() {
    if (typeof obter_historico === "function") {
      return obter_historico();
    }
    return [...historico_interno];
  }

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
    registrar_e_exibir_mensagem({
      tipo: "mestre",
      autor: "Mestre (IA)",
      texto: resposta.narrativa
    });

    if (resposta.erro) {
      pedido_pendente = null;
      estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
      atualizar_interface_estado();
      elementos.entrada_acao.focus();
      return;
    }

    const dialogos = Array.isArray(resposta.dialogo_npcs)
      ? resposta.dialogo_npcs
      : [];

    dialogos.forEach((linha) => {
      const rotulo_papel = linha.npc_papel ? ` (${linha.npc_papel})` : "";
      const rotulo_tom = linha.tom ? ` [${linha.tom}]` : "";
      registrar_e_exibir_mensagem({
        tipo: "npc",
        autor: `${linha.npc_nome}${rotulo_papel}${rotulo_tom}`,
        texto: `“${linha.fala}”`
      });
    });

    const ultimo_npc = dialogos[dialogos.length - 1] || null;
    memoria.atualizar_arco_e_conversa({
      arco_historia: {
        ato_atual: resposta.ato_atual || "comeco",
        objetivo_atual: resposta.objetivo_atual || "",
        concluida: Boolean(resposta.historia_concluida)
      },
      conversa_ativa: ultimo_npc
        ? {
          em_andamento: true,
          npc_nome: ultimo_npc.npc_nome,
          npc_papel: ultimo_npc.npc_papel || null,
          topico: resposta.objetivo_atual || null
        }
        : resposta.requer_rolagem
          ? undefined
          : {
            em_andamento: false,
            npc_nome: null,
            npc_papel: null,
            topico: null
          }
    });

    if (resposta.historia_concluida) {
      registrar_e_exibir_mensagem({
        tipo: "sistema",
        autor: "Fim da Aventura",
        texto: "A história chegou ao seu desfecho. Você pode continuar conversando ou iniciar uma Nova Cena."
      });
    }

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

  function extrair_falas_entre_aspas(texto) {
    const falas = [];
    const regex = /["“]([^"”]+)["”]/g;
    let match = regex.exec(texto);
    while (match) {
      const limpa = match[1].trim();
      if (limpa) falas.push(limpa);
      match = regex.exec(texto);
    }
    return falas;
  }

  async function enviar_acao(texto_acao) {
    if (estado_atual !== ESTADOS_TURNO.AGUARDANDO_ACAO) return;

    const acao_limpa = texto_acao.trim();
    if (!acao_limpa) return;

    const falas_jogador = extrair_falas_entre_aspas(acao_limpa);
    ultima_acao = acao_limpa;

    registrar_e_exibir_mensagem({
      tipo: "jogador",
      autor: obter_ficha().nome || "Jogador",
      texto: acao_limpa
    });

    elementos.entrada_acao.value = "";
    estado_atual = ESTADOS_TURNO.PROCESSANDO_MESTRE;
    atualizar_interface_estado();

    const resposta = await consultar_mestre_ia({
      ficha_calculada: obter_ficha(),
      acao_jogador: ultima_acao,
      falas_jogador,
      historico_recente: montar_historico_envio(),
      contexto_sessao: memoria.montar_contexto_ia()
    });

    aplicar_resposta_mestre(resposta);
  }

  async function executar_rolagem_pendente() {
    if (estado_atual !== ESTADOS_TURNO.AGUARDANDO_ROLAGEM || !pedido_pendente) {
      return;
    }

    const ficha = obter_ficha();
    const pedido_atual = { ...pedido_pendente };
    const { bonus, nome } = obter_bonus_e_rotulo(ficha, pedido_atual);

    elementos.botao_rolar_teste.disabled = true;

    const resultado = await abrir_bandeja_d20({
      tipo_teste: pedido_atual.tipo_teste,
      chave_teste: pedido_atual.chave_teste,
      nome_teste: nome,
      bonus,
      cd: pedido_atual.cd,
      sortear_dado: () =>
        pedido_atual.tipo_teste === "atributo"
          ? rolar_atributo(ficha, pedido_atual.chave_teste).dado
          : rolar_pericia(ficha, pedido_atual.chave_teste).dado
    });

    const passou = resultado.total >= pedido_atual.cd;
    const status_texto = passou ? "Sucesso" : "Falha";

    registrar_e_exibir_mensagem({
      tipo: "sistema",
      autor: "Teste Solicitado",
      texto: `${resultado.nome_teste} (CD ${pedido_atual.cd}): ${resultado.formula} — ${status_texto}`
    });

    pedido_pendente = null;
    estado_atual = ESTADOS_TURNO.PROCESSANDO_MESTRE;
    atualizar_interface_estado();

    const resposta = await consultar_mestre_ia({
      ficha_calculada: obter_ficha(),
      acao_jogador: ultima_acao,
      falas_jogador: extrair_falas_entre_aspas(ultima_acao),
      pedido_anterior: pedido_atual,
      resultado_rolagem: resultado,
      historico_recente: montar_historico_envio(),
      contexto_sessao: memoria.montar_contexto_ia()
    });

    aplicar_resposta_mestre(resposta);
  }

  function reiniciar_cena() {
    pedido_pendente = null;
    ultima_acao = "";
    historico_interno.length = 0;
    const cenario = obter_cenario_por_id(
      elementos.seletor_cenario?.value || "fantasia_medieval"
    );
    memoria.limpar_sessao(cenario.rotulo, cenario.descricao_inicial);
    if (elementos.historico_mensagens) {
      elementos.historico_mensagens.innerHTML = "";
    }
    estado_atual = ESTADOS_TURNO.AGUARDANDO_ACAO;
    atualizar_interface_estado();
    registrar_e_exibir_mensagem({
      tipo: "mestre",
      autor: "Mestre (IA)",
      texto: cenario.descricao_inicial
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
    obter_memoria: () => memoria,
    enviar_acao,
    executar_rolagem_pendente,
    reiniciar_cena,
    sincronizar_ficha_visual: atualizar_interface_estado
  };
}