const ENDPOINT_MESTRE = "/api/mestre";
const TEMPO_LIMITE_MS = 20000;

export function montar_resumo_ficha(ficha_calculada) {
  if (!ficha_calculada) return {};

  return {
    nome: ficha_calculada.nome || "Aventureiro",
    classe: ficha_calculada.classe || "Sem classe",
    nivel: ficha_calculada.nivel ?? 1,
    pv: `${ficha_calculada.pv_atual ?? 0}/${ficha_calculada.pv_maximo ?? 0}`,
    modificadores: ficha_calculada.modificadores || {},
    pericias: (ficha_calculada.pericias || []).map((p) => ({
      id: p.id,
      nome: p.nome,
      total: p.total,
      treinado: Boolean(p.treinado)
    }))
  };
}

export async function consultar_mestre_ia({
  ficha_calculada,
  acao_jogador = "",
  resultado_rolagem = null,
  pedido_anterior = null,
  historico_recente = [],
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
        resumo_ficha: montar_resumo_ficha(ficha_calculada),
        historico_recente,
        acao_jogador,
        pedido_anterior,
        resultado_rolagem
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados?.erro || `Erro HTTP ${resposta.status}`);
    }

    return {
      narrativa:
        typeof dados?.narrativa === "string" && dados.narrativa.trim()
          ? dados.narrativa.trim()
          : "O Mestre não retornou uma narrativa válida.",
      requer_rolagem: Boolean(dados?.requer_rolagem),
      tipo_teste: dados?.requer_rolagem ? dados?.tipo_teste || "pericia" : null,
      chave_teste: dados?.requer_rolagem ? dados?.chave_teste || "percepcao" : null,
      cd: dados?.requer_rolagem ? Number(dados?.cd) || 12 : null
    };
  } catch (erro) {
    const mensagem_erro =
      erro?.name === "AbortError"
        ? "A resposta do Mestre demorou além do tempo limite. Tente novamente."
        : `Não foi possível falar com o Mestre IA: ${erro?.message || "erro desconhecido"}`;

    return {
      narrativa: mensagem_erro,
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
