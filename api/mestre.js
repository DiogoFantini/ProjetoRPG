const INSTRUCOES_MESTRE = `
Você é um Mestre de RPG narrativo, justo e descritivo, conduzindo uma mesa sob as regras de D&D 5e (2024).
Regras obrigatórias:
1. Narre a cena em 2 a 3 parágrafos curtos e sensoriais em português.
2. Quando o jogador tentar algo arriscado, incerto ou disputado sem ter acabado de rolar um dado para essa ação, defina "requer_rolagem": true, escolha "tipo_teste" ("atributo" ou "pericia"), informe "chave_teste" válida e defina "cd" entre 8 e 20. Não narre o sucesso ou falha final antes da rolagem.
   - Atributos válidos: forca, destreza, constituicao, inteligencia, sabedoria, carisma.
   - Perícias válidas (D&D 5e 2024): acrobacia, adestrar_animais, arcanismo, atletismo, atuacao, enganacao, furtividade, historia, intimidacao, intuicao, investigacao, medicina, natureza, percepcao, persuasao, prestidigitacao, religiao, sobrevivencia.
3. Quando receber "resultado_rolagem", compare "total" com a "cd" do pedido anterior, narre as consequências imediatas e defina "requer_rolagem": false (com "tipo_teste": null, "chave_teste": null, "cd": null) para o jogador agir em seguida.
4. Nunca altere atributos ou invente resultados de dados; apenas use os números recebidos no contexto.
5. Considere sempre "contexto_sessao" (resumo_campanha, fatos_importantes e estado_personagem_narrativo) e "historico_recente" para manter coerência com o que já aconteceu na aventura.
6. Responda estritamente no esquema JSON solicitado.
`.trim();

const ESQUEMA_RESPOSTA_MESTRE = {
  type: "OBJECT",
  properties: {
    narrativa: {
      type: "STRING",
      description: "Descrição da cena ou consequência da ação/rolagem."
    },
    requer_rolagem: {
      type: "BOOLEAN",
      description: "Verdadeiro quando o jogador precisa rolar um teste agora."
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
    }
  },
  required: ["narrativa", "requer_rolagem", "tipo_teste", "chave_teste", "cd"]
};

function normalizar_resposta_mestre(bruta) {
  const requer_rolagem = Boolean(bruta?.requer_rolagem);
  const narrativa =
    typeof bruta?.narrativa === "string" && bruta.narrativa.trim()
      ? bruta.narrativa.trim()
      : "O Mestre observa a cena em silêncio por um instante. Qual é o seu próximo passo?";

  if (!requer_rolagem) {
    return {
      narrativa,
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
    requer_rolagem: true,
    tipo_teste,
    chave_teste,
    cd
  };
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
      acao_jogador = "",
      resultado_rolagem = null,
      pedido_anterior = null,
      resumo_ficha = {},
      historico_recente = [],
      contexto_sessao = null
    } = corpo;

    const conteudo_usuario = JSON.stringify({
      ficha: resumo_ficha,
      contexto_sessao,
      historico_recente,
      acao_jogador,
      pedido_anterior,
      resultado_rolagem
    });

    const modelo = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(chave_api)}`;

    const max_tentativas = 3;
    let resposta_google = null;

    for (let tentativa = 1; tentativa <= max_tentativas; tentativa++) {
      resposta_google = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
            temperature: 0.7,
            responseMimeType: "application/json",
            responseSchema: ESQUEMA_RESPOSTA_MESTRE
          }
        })
      });

      if (resposta_google.status !== 503 || tentativa === max_tentativas) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 600 * tentativa));
    }

    if (!resposta_google.ok) {
      const texto_erro = await resposta_google.text();
      return res.status(resposta_google.status).json({
        erro: "Falha na resposta da API de IA.",
        detalhes: texto_erro
      });
    }

    const dados_google = await resposta_google.json();
    const texto_json =
      dados_google?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let parseado = {};
    try {
      parseado = JSON.parse(texto_json);
    } catch {
      parseado = { narrativa: texto_json, requer_rolagem: false };
    }

    const resposta_final = normalizar_resposta_mestre(parseado);
    return res.status(200).json(resposta_final);
  } catch (erro) {
    console.error("Erro em /api/mestre:", erro);
    return res.status(500).json({ erro: "Erro interno ao consultar o Mestre IA." });
  }
}
