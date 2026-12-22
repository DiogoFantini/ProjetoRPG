import https from "node:https";

const MODELOS_PERMITIDOS = new Set([
  "gemini-3.5-flash-lite",
  "gemini-helium"
]);

const INSTRUCOES_MESTRE = `
Você é um Mestre de RPG narrativo, justo, imersivo e descritivo, conduzindo uma mesa sob as regras de D&D 5e (2024).
Regras obrigatórias:
1. Decisão e tamanho da narrativa (siga o modo correto):
   - Escreva sempre em português natural e evocativo.
   - MODO SUSPENSE (quando "requer_rolagem" for true):
     • Escreva APENAS 1 parágrafo curto (1 a 3 frases).
     • Descreva SOMENTE o personagem iniciando/preparando a ação (ex.: tomar impulso, erguer o pé, abrir a boca para falar, aproximar a mão do objeto) e PARE antes do impacto ou efeito.
     • PROIBIDO narrar: consequência, estrondo, impacto já concluído, reação do ambiente ou de NPCs, silêncio no salão, emoção/força exagerada ("descomunal", "prestes a ceder") ou detalhes não confirmados (como dizer se a porta está trancada ou destrancada, se vai abrir ou resistir).
     • Exemplo CERTO antes da rolagem: "Miller firma os pés nas pedras molhadas, toma impulso e dispara o chute em direção à porta de madeira da taverna, soltando seu grito para dentro. Antes de vermos o resultado, faça o teste."
     • Exemplo ERRADO antes da rolagem: "A bota atinge a porta com estrondo, as dobradiças rangem prestes a ceder e o salão lá dentro silencia..." (isso já descreve impacto e reação antes do dado!).
   - MODO NARRATIVO COMPLETO (quando "requer_rolagem" for false, incluindo logo após receber "resultado_rolagem"):
     • Use de 2 a 4 parágrafos bem desenvolvidos em "narrativa" (3 a 5 frases por parágrafo), separados por "\\n\\n".
     • Descreva ambiente, detalhes sensoriais (som, luz, cheiro, clima), linguagem corporal dos NPCs e as consequências concretas da ação ou da rolagem.
2. Arco da história (começo, meio e fim):
   - Use "contexto_sessao.arco_historia" para conduzir o ritmo da aventura.
   - "comeco": apresente o gancho, o local e o conflito inicial.
   - "meio": aprofunde pistas, complicações, reviravoltas e testes relevantes.
   - "fim": conduza ao clímax e à resolução das escolhas do jogador.
   - Só marque "historia_concluida": true e "ato_atual": "concluida" quando o clímax for resolvido e houver desfecho (epílogo curto).
3. Conversas com NPCs:
   - Qualquer trecho entre aspas em "acao_jogador" (ou listado em "falas_jogador") é fala direta do personagem.
   - Se "requer_rolagem" for true: retorne "dialogo_npcs": [] e NÃO descreva nenhuma reação de NPC (nem olhar, nem silêncio, nem resposta). Aguarde o "resultado_rolagem".
   - Se "requer_rolagem" for false: sempre que "falas_jogador" não estiver vazio, OU quando "contexto_sessao.conversa_ativa.em_andamento" for true e o jogador interagir com o NPC (mesmo sem aspas), você DEVE incluir pelo menos uma entrada em "dialogo_npcs" em primeira pessoa, mantendo nome, papel, personalidade, tom e coerência com a conversa anterior.
   - Use "narrativa" para ações, gestos e ambiente; coloque a fala direta exclusivamente em "dialogo_npcs".
4. Quando pedir teste (sempre decida "requer_rolagem" PRIMEIRO):
   - Sempre que o jogador tentar algo com risco de falha, resistência física, quebra de objeto, segredo ou vantagem sobre um NPC — e "resultado_rolagem" for null — defina "requer_rolagem": true, escolha "tipo_teste" ("atributo" ou "pericia"), informe "chave_teste" válida e defina "cd" entre 8 e 20.
   - Exemplos que EXIGEM teste:
     • Chutar, arrombar, empurrar ou quebrar porta/objeto, escalar ou saltar obstáculo → "atletismo" (ou "forca").
     • Convencer, intimidar, barganhar ou enganar NPC (inclusive conseguir algo de graça, desconto ou informação sensível) → "persuasao", "intimidacao" ou "enganacao".
     • Procurar pistas ocultas, notar emboscadas ou perceber mentiras → "investigacao", "percepcao" ou "intuicao".
     • Agir em silêncio, furtar ou fazer truque manual → "furtividade" ou "prestidigitacao".
   - Se a ação combinar fala com uma tentativa física ou social arriscada, mantenha "requer_rolagem": true.
   - Na dúvida entre pedir ou não o teste em uma ação dramática ou forçada, peça o teste.
   - Atributos válidos: forca, destreza, constituicao, inteligencia, sabedoria, carisma.
   - Perícias válidas (D&D 5e 2024): acrobacia, adestrar_animais, arcanismo, atletismo, atuacao, enganacao, furtividade, historia, intimidacao, intuicao, investigacao, medicina, natureza, percepcao, persuasao, prestidigitacao, religiao, sobrevivencia.
5. Resolução ramificada após o dado (quando "resultado_rolagem" e "analise_rolagem" estiverem presentes):
   - Use EXATAMENTE "analise_rolagem.passou" (calculado pelo servidor comparando "total" e "cd") para determinar o rumo da cena — nunca contradiga esse resultado.
   - Agora sim descreva o impacto que ficou suspenso no turno anterior, junto da reação do ambiente e dos NPCs, em 2 a 4 parágrafos.
   - Se "analise_rolagem.passou" for true (SUCESSO): narre o êxito de forma concreta e como o ambiente/NPCs reagem ao sucesso (ex.: a porta se escancara ou cede, o salão se volta para o jogador, o NPC recua intimidado ou cede). Se "analise_rolagem.sucesso_critico" for true (20 natural), entregue um resultado extraordinário.
   - Se "analise_rolagem.passou" for false (FALHA): narre claramente o fracasso e uma consequência palpável — NUNCA narre como se a ação tivesse dado certo mesmo assim (ex.: o chute não abre a porta ou faz o jogador perder o equilíbrio/machucar o pé, atrai atenção negativa, e o NPC reage com hostilidade, desdém ou alerta). Se "analise_rolagem.falha_critica" for true (1 natural), acrescente uma complicação séria.
   - Se a ação original tinha fala ou interação verbal com NPC, inclua agora a reação falada correspondente ao sucesso ou à falha em "dialogo_npcs".
   - Ao concluir a resolução da rolagem, defina "requer_rolagem": false (com "tipo_teste": null, "chave_teste": null, "cd": null).
6. Nunca altere atributos ou invente resultados de dados; apenas use os números recebidos no contexto.
7. Considere sempre "contexto_sessao" e "historico_recente" para manter coerência com o que já aconteceu na aventura.
8. Responda estritamente no esquema JSON solicitado.
`.trim();

const ESQUEMA_RESPOSTA_MESTRE = {
  type: "OBJECT",
  properties: {
    requer_rolagem: {
      type: "BOOLEAN",
      description:
        "Decida ESTE campo primeiro. Verdadeiro quando resultado_rolagem for null e a ação envolver força contra obstáculos/portas, risco físico, furtividade, busca de pistas ou tentativa de convencer/intimidar/enganar NPC (ex.: conseguir algo de graça). Falso em ações triviais/seguras ou logo após receber resultado_rolagem."
    },
    tipo_teste: {
      type: "STRING",
      nullable: true,
      enum: ["atributo", "pericia"]
    },
    chave_teste: {
      type: "STRING",
      nullable: true,
      description: "Chave do atributo ou id da perícia do D&D 5e 2024."
    },
    cd: {
      type: "INTEGER",
      nullable: true,
      description: "Classe de Dificuldade entre 8 e 20 quando requer_rolagem for true."
    },
    narrativa: {
      type: "STRING",
      description:
        "Se requer_rolagem for true: EXATAMENTE 1 parágrafo curto (1 a 3 frases) apenas preparando o início da ação, SEM narrar impacto, som, reação de ambiente/NPCs ou estado não confirmado (ex.: não diga se a porta está trancada ou cedendo). Se requer_rolagem for false: 2 a 4 parágrafos (3 a 5 frases cada) separados por \\n\\n, narrando a cena ou o desfecho distinto de sucesso/falha conforme analise_rolagem.passou."
    },
    ato_atual: {
      type: "STRING",
      enum: ["comeco", "meio", "fim", "concluida"],
      description: "Fase atual do arco narrativo."
    },
    objetivo_atual: {
      type: "STRING",
      description: "Objetivo curto da cena ou do ato atual."
    },
    historia_concluida: {
      type: "BOOLEAN",
      description: "Verdadeiro apenas quando o arco narrativo chegar ao desfecho."
    },
    dialogo_npcs: {
      type: "ARRAY",
      description:
        "Falas diretas em primeira pessoa dos NPCs. Retorne [] obrigatoriamente se requer_rolagem for true. Quando requer_rolagem for false, é obrigatório conter ao menos 1 item se falas_jogador não estiver vazio ou se conversa_ativa.em_andamento for true e o jogador interagir com o NPC.",
      items: {
        type: "OBJECT",
        properties: {
          npc_nome: { type: "STRING" },
          npc_papel: { type: "STRING" },
          fala: {
            type: "STRING",
            description:
              "Fala natural e expressiva do NPC em português, sem aspas externas, coerente com sucesso ou falha quando houver rolagem."
          },
          tom: { type: "STRING" }
        },
        required: ["npc_nome", "npc_papel", "fala", "tom"]
      }
    }
  },
  required: [
    "requer_rolagem",
    "tipo_teste",
    "chave_teste",
    "cd",
    "narrativa",
    "ato_atual",
    "objetivo_atual",
    "historia_concluida",
    "dialogo_npcs"
  ]
};

function limpar_aspas_externas(texto) {
  return texto.trim().replace(/^["“”]+|["“”]+$/g, "").trim();
}

function normalizar_dialogos(lista_bruta) {
  if (!Array.isArray(lista_bruta)) return [];
  return lista_bruta
    .filter(
      (item) =>
        item &&
        typeof item.npc_nome === "string" &&
        item.npc_nome.trim() &&
        typeof item.fala === "string" &&
        limpar_aspas_externas(item.fala)
    )
    .map((item) => ({
      npc_nome: item.npc_nome.trim(),
      npc_papel:
        typeof item.npc_papel === "string" && item.npc_papel.trim()
          ? item.npc_papel.trim()
          : "NPC",
      fala: limpar_aspas_externas(item.fala),
      tom:
        typeof item.tom === "string" && item.tom.trim()
          ? item.tom.trim()
          : "neutro"
    }));
}

function calcular_analise_rolagem(pedido_anterior, resultado_rolagem) {
  if (!resultado_rolagem || typeof resultado_rolagem !== "object") {
    return null;
  }

  const total = Number(resultado_rolagem.total);
  const cd = Number(pedido_anterior?.cd);
  const dado = Number(resultado_rolagem.dado);

  if (!Number.isFinite(total) || !Number.isFinite(cd)) {
    return null;
  }

  return {
    total,
    cd,
    dado: Number.isFinite(dado) ? dado : null,
    margem: total - cd,
    passou: total >= cd,
    sucesso_critico: dado === 20,
    falha_critica: dado === 1
  };
}

function normalizar_resposta_mestre(bruta) {
  const atos_validos = ["comeco", "meio", "fim", "concluida"];
  const historia_concluida = Boolean(bruta?.historia_concluida);
  const ato_atual = historia_concluida
    ? "concluida"
    : atos_validos.includes(bruta?.ato_atual)
      ? bruta.ato_atual
      : "comeco";

  const objetivo_atual =
    typeof bruta?.objetivo_atual === "string" && bruta.objetivo_atual.trim()
      ? bruta.objetivo_atual.trim()
      : "Explorar a cena e decidir o próximo passo.";

  const requer_rolagem = Boolean(bruta?.requer_rolagem) && !historia_concluida;
  // Garante suspense: nunca entrega fala final do NPC enquanto o dado ainda não rolou.
  const dialogo_npcs = requer_rolagem
    ? []
    : normalizar_dialogos(bruta?.dialogo_npcs);

  const narrativa =
    typeof bruta?.narrativa === "string" && bruta.narrativa.trim()
      ? bruta.narrativa.trim()
      : "O Mestre observa a cena em silêncio por um instante. Qual é o seu próximo passo?";

  if (!requer_rolagem) {
    return {
      narrativa,
      ato_atual,
      objetivo_atual,
      historia_concluida,
      dialogo_npcs,
      requer_rolagem: false,
      tipo_teste: null,
      chave_teste: null,
      cd: null
    };
  }

  const tipo_teste =
    bruta?.tipo_teste === "atributo" || bruta?.tipo_teste === "pericia"
      ? bruta.tipo_teste
      : "pericia";

  const chave_teste =
    typeof bruta?.chave_teste === "string" && bruta.chave_teste.trim()
      ? bruta.chave_teste.trim()
      : "percepcao";

  const cd_numero = Number(bruta?.cd);
  const cd = Number.isFinite(cd_numero)
    ? Math.max(8, Math.min(20, Math.round(cd_numero)))
    : 12;

  return {
    narrativa,
    ato_atual,
    objetivo_atual,
    historia_concluida,
    dialogo_npcs,
    requer_rolagem: true,
    tipo_teste,
    chave_teste,
    cd
  };
}

// Usa node:https (HTTP/1.1) e IPv4 para evitar ECONNRESET / http2ErrorCode: 2 no Node/Windows.
function postar_json_https(url_string, body_obj, timeout_ms = 25000) {
  return new Promise((resolve, reject) => {
    const url = new URL(url_string);
    const payload = JSON.stringify(body_obj);

    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: `${url.pathname}${url.search}`,
        method: "POST",
        family: 4,
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload, "utf8")
        }
      },
      (res) => {
        let texto = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          texto += chunk;
        });
        res.on("end", () => {
          resolve({
            status: res.statusCode || 500,
            texto
          });
        });
      }
    );

    req.setTimeout(timeout_ms, () => {
      req.destroy(
        new Error(`Tempo limite da tentativa (${timeout_ms}ms) atingido.`)
      );
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

function extrair_texto_resposta_gemini(dados_google) {
  const candidato = dados_google?.candidates?.[0];
  const partes = Array.isArray(candidato?.content?.parts)
    ? candidato.content.parts
    : [];

  return partes
    .filter((p) => !p?.thought && typeof p?.text === "string")
    .map((p) => p.text)
    .join("")
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ erro: "Método não permitido. Use POST." });
  }

  const chave_api = process.env.GEMINI_API_KEY;
  if (!chave_api) {
    return res
      .status(500)
      .json({ erro: "Variável de ambiente GEMINI_API_KEY não configurada." });
  }

  try {
    const corpo =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};

    const {
      modelo: modelo_solicitado = "",
      acao_jogador = "",
      falas_jogador = [],
      resultado_rolagem = null,
      pedido_anterior = null,
      resumo_ficha = {},
      historico_recente = [],
      contexto_sessao = null
    } = corpo;

    const {
      historico_recente: historico_do_contexto,
      ...contexto_sem_historico
    } = contexto_sessao || {};

    const historico_unificado =
      Array.isArray(historico_do_contexto) && historico_do_contexto.length > 0
        ? historico_do_contexto
        : historico_recente;

    const analise_rolagem = calcular_analise_rolagem(
      pedido_anterior,
      resultado_rolagem
    );

    const conteudo_usuario = JSON.stringify({
      ficha: resumo_ficha,
      contexto_sessao: contexto_sessao ? contexto_sem_historico : null,
      historico_recente: historico_unificado,
      acao_jogador,
      falas_jogador,
      pedido_anterior,
      resultado_rolagem,
      analise_rolagem
    });

    const modelo_padrao = MODELOS_PERMITIDOS.has(process.env.GEMINI_MODEL)
      ? process.env.GEMINI_MODEL
      : "gemini-3.5-flash-lite";
    const modelo = MODELOS_PERMITIDOS.has(modelo_solicitado)
      ? modelo_solicitado
      : modelo_padrao;

    console.log(`[api/mestre] Usando modelo: ${modelo}`);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(chave_api)}`;

    const payload_gemini = {
      systemInstruction: {
        parts: [{ text: INSTRUCOES_MESTRE }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: conteudo_usuario }]
        }
      ],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
        responseSchema: ESQUEMA_RESPOSTA_MESTRE
      }
    };

    const status_retentaveis = new Set([429, 500, 502, 503, 504]);
    const max_tentativas = 2;
    let resposta_google = null;
    let ultimo_erro_rede = null;

    for (let tentativa = 1; tentativa <= max_tentativas; tentativa++) {
      try {
        resposta_google = await postar_json_https(url, payload_gemini, 25000);
        ultimo_erro_rede = null;

        if (
          !status_retentaveis.has(resposta_google.status) ||
          tentativa === max_tentativas
        ) {
          break;
        }
      } catch (erro_rede) {
        ultimo_erro_rede = erro_rede;
        console.warn(
          `[api/mestre] Falha de rede na tentativa ${tentativa}/${max_tentativas}:`,
          erro_rede?.code || erro_rede?.message
        );
        if (tentativa === max_tentativas) break;
      }

      await new Promise((resolve) => setTimeout(resolve, 600 * tentativa));
    }

    if (ultimo_erro_rede) {
      return res.status(502).json({
        erro: "Falha de conexão com a API de IA.",
        detalhes: ultimo_erro_rede?.message || String(ultimo_erro_rede)
      });
    }

    if (resposta_google.status < 200 || resposta_google.status >= 300) {
      console.warn(
        `[api/mestre] Erro HTTP ${resposta_google.status} (${modelo}):`,
        resposta_google.texto.slice(0, 300)
      );
      return res.status(resposta_google.status).json({
        erro: "Falha na resposta da API de IA.",
        detalhes: resposta_google.texto
      });
    }

    const dados_google = JSON.parse(resposta_google.texto || "{}");
    const finish_reason = dados_google?.candidates?.[0]?.finishReason;
    const texto_json = extrair_texto_resposta_gemini(dados_google);

    if (!texto_json) {
      console.warn(
        `[api/mestre] Resposta vazia do modelo (${modelo}). finishReason=${finish_reason}`,
        JSON.stringify(dados_google?.promptFeedback || {})
      );
    }

    let parseado = {};
    try {
      parseado = texto_json ? JSON.parse(texto_json) : {};
    } catch {
      console.warn(
        `[api/mestre] JSON inválido (finishReason=${finish_reason}):`,
        texto_json.slice(0, 240)
      );
      parseado = { narrativa: texto_json, requer_rolagem: false };
    }

    const resposta_final = normalizar_resposta_mestre(parseado);
    return res.status(200).json(resposta_final);
  } catch (erro) {
    console.error("Erro em /api/mestre:", erro);
    return res.status(500).json({
      erro: "Erro interno ao consultar o Mestre IA.",
      detalhes: erro?.message || String(erro)
    });
  }
}