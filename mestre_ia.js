const ENDPOINT_MESTRE = "/api/mestre";
const TEMPO_LIMITE_MS = 60000;
const CHAVE_STORAGE_MODELO = "rpg_mestre_ia_modelo_v1";
const MODELO_PADRAO = "gemini-3.5-flash-lite";

function obter_modelo_selecionado() {
  try {
    return localStorage.getItem(CHAVE_STORAGE_MODELO) || MODELO_PADRAO;
  } catch {
    return MODELO_PADRAO;
  }
}

export function montar_resumo_ficha(ficha_calculada) {
  if (!ficha_calculada) return {};

  return {
    sistema: ficha_calculada.sistema || "dnd_5e_2024",
    nome: ficha_calculada.nome || "Aventureiro",
    genero: ficha_calculada.genero || "",
    classe: ficha_calculada.classe || "Sem classe",
    especie: ficha_calculada.especie || "",
    subclasse: ficha_calculada.subclasse || "",
    antecedente: ficha_calculada.antecedente || "",
    nivel: ficha_calculada.nivel ?? 1,
    bonus_proficiencia: ficha_calculada.bonus_proficiencia ?? 2,
    pv: `${ficha_calculada.pv_atual ?? 0}/${ficha_calculada.pv_maximo ?? 0}`,
    modificadores: ficha_calculada.modificadores || {},
    pericias: (ficha_calculada.pericias || []).map((p) => ({
      id: p.id,
      nome: p.nome,
      atributo_chave: p.atributo_chave,
      total: p.total,
      treinado: Boolean(p.treinado)
    }))
  };
}

function extrair_mensagem_erro(dados, texto_bruto, status_http) {
  if (dados && typeof dados === "object") {
    const erro_principal = dados.erro || dados.error || dados.message;
    const detalhes =
      typeof dados.detalhes === "string"
        ? dados.detalhes.slice(0, 240)
        : "";

    if (erro_principal && detalhes) {
      return `Erro HTTP ${status_http} — ${erro_principal}: ${detalhes}`;
    }
    if (erro_principal) {
      return `Erro HTTP ${status_http} — ${erro_principal}`;
    }
  }

  if (texto_bruto && texto_bruto.trim()) {
    return `Erro HTTP ${status_http} — Resposta sem JSON válido: ${texto_bruto.trim().slice(0, 220)}`;
  }

  return `Erro HTTP ${status_http} — Servidor retornou corpo vazio.`;
}

export async function consultar_mestre_ia({
  ficha_calculada,
  acao_jogador = "",
  falas_jogador = [],
  resultado_rolagem = null,
  pedido_anterior = null,
  historico_recente = [],
  contexto_sessao = null,
  endpoint = ENDPOINT_MESTRE
}) {
  const controlador_abort = new AbortController();
  const temporizador = setTimeout(
    () => controlador_abort.abort(),
    TEMPO_LIMITE_MS
  );

  try {
    const resposta = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controlador_abort.signal,
      body: JSON.stringify({
        modelo: obter_modelo_selecionado(),
        resumo_ficha: montar_resumo_ficha(ficha_calculada),
        historico_recente: contexto_sessao?.historico_recente
          ? []
          : historico_recente,
        contexto_sessao,
        acao_jogador,
        falas_jogador,
        pedido_anterior,
        resultado_rolagem
      })
    });

    const texto_resposta = await resposta.text();
    let dados = {};

    if (texto_resposta.trim()) {
      try {
        dados = JSON.parse(texto_resposta);
      } catch {
        if (!resposta.ok) {
          throw new Error(
            extrair_mensagem_erro(null, texto_resposta, resposta.status)
          );
        }
        throw new Error(
          `Resposta 200 não-JSON recebida de ${endpoint}: ${texto_resposta.slice(0, 180)}`
        );
      }
    }

    if (!resposta.ok) {
      throw new Error(
        extrair_mensagem_erro(dados, texto_resposta, resposta.status)
      );
    }

    return {
      narrativa:
        typeof dados?.narrativa === "string" && dados.narrativa.trim()
          ? dados.narrativa.trim()
          : "O Mestre não retornou uma narrativa válida.",
      ato_atual: dados?.ato_atual || "comeco",
      objetivo_atual:
        typeof dados?.objetivo_atual === "string" ? dados.objetivo_atual : "",
      historia_concluida: Boolean(dados?.historia_concluida),
      dialogo_npcs: Array.isArray(dados?.dialogo_npcs)
        ? dados.dialogo_npcs
        : [],
      requer_rolagem: Boolean(dados?.requer_rolagem),
      tipo_teste: dados?.requer_rolagem ? dados?.tipo_teste || "pericia" : null,
      chave_teste: dados?.requer_rolagem
        ? dados?.chave_teste || "percepcao"
        : null,
      cd: dados?.requer_rolagem ? Number(dados?.cd) || 12 : null
    };
  } catch (erro) {
    const mensagem_erro =
      erro?.name === "AbortError"
        ? `Tempo limite esgotado (${TEMPO_LIMITE_MS / 1000}s) ao aguardar resposta de ${endpoint}.`
        : `Não foi possível falar com o Mestre IA: ${erro?.message || "erro desconhecido"}`;

    return {
      narrativa: mensagem_erro,
      ato_atual: null,
      objetivo_atual: "",
      historia_concluida: false,
      dialogo_npcs: [],
      requer_rolagem: false,
      tipo_teste: null,
      chave_teste: null,
      cd: null,
      erro: true
    };
  } finally {
    clearTimeout(temporizador);
  }
}