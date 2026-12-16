const CENARIOS_INICIAIS = {
  fantasia_medieval: {
    id: "fantasia_medieval",
    rotulo: "Fantasia Medieval",
    descricao_inicial:
      "A chuva fina cai sobre os telhados de pedra da vila fronteiriça. Diante de você, a taverna O Javali Adormecido mantém apenas uma lanterna acesa na janela superior. O que você faz?"
  },
  investigacao_misterio: {
    id: "investigacao_misterio",
    rotulo: "Investigação e Mistério",
    descricao_inicial:
      "A névoa cobre o cais antigo após a meia-noite. No armazém número 4, a porta entreaberta range ao vento e um diário molhado repousa sobre a bancada. Como você procede?"
  },
  ficcao_cientifica: {
    id: "ficcao_cientifica",
    rotulo: "Ficção Científica",
    descricao_inicial:
      "Luzes de emergência piscam em âmbar no corredor pressurizado do Setor 7 da estação orbital. O painel de diagnóstico indica falha parcial no suporte de vida além da antepara. O que você faz?"
  }
};

export function obter_cenarios_disponiveis() {
  return Object.values(CENARIOS_INICIAIS);
}

export function obter_cenario_por_id(id_cenario) {
  return CENARIOS_INICIAIS[id_cenario] || CENARIOS_INICIAIS.fantasia_medieval;
}

export function baixar_arquivo_json(nome_arquivo, objeto_dados) {
  const conteudo = JSON.stringify(objeto_dados, null, 2);
  const blob = new Blob([conteudo], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = nome_arquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ler_arquivo_json(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo) {
      reject(new Error("Nenhum arquivo selecionado."));
      return;
    }

    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const dados = JSON.parse(String(leitor.result || ""));
        resolve(dados);
      } catch {
        reject(new Error("O arquivo selecionado não contém um JSON válido."));
      }
    };
    leitor.onerror = () => {
      reject(new Error("Falha ao ler o arquivo no navegador."));
    };
    leitor.readAsText(arquivo, "utf-8");
  });
}

export function iniciar_seletor_e_json({
  obter_ficha,
  aplicar_ficha_importada,
  obter_memoria,
  ao_trocar_cenario,
  ao_importar_campanha,
  ao_notificar_sistema
}) {
  const seletor_cenario = document.getElementById("seletor_cenario");
  const botao_exportar_ficha = document.getElementById("botao_exportar_ficha");
  const botao_importar_ficha = document.getElementById("botao_importar_ficha");
  const input_arquivo_ficha = document.getElementById("input_arquivo_ficha");

  const botao_exportar_campanha = document.getElementById("botao_exportar_campanha");
  const botao_importar_campanha = document.getElementById("botao_importar_campanha");
  const input_arquivo_campanha = document.getElementById("input_arquivo_campanha");

  if (seletor_cenario) {
    const memoria = obter_memoria?.();
    const cenario_atual = memoria?.obter_sessao?.()?.tema_cenario;
    const encontrado = Object.values(CENARIOS_INICIAIS).find(
      (c) => c.rotulo === cenario_atual || c.id === cenario_atual
    );
    if (encontrado) {
      seletor_cenario.value = encontrado.id;
    }

    seletor_cenario.addEventListener("change", (evento) => {
      const cenario = obter_cenario_por_id(evento.target.value);
      if (typeof ao_trocar_cenario === "function") {
        ao_trocar_cenario(cenario);
      }
    });
  }

  if (botao_exportar_ficha) {
    botao_exportar_ficha.addEventListener("click", () => {
      const ficha = obter_ficha?.();
      const nome_seguro = (ficha?.nome || "personagem")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      baixar_arquivo_json(`ficha_${nome_seguro || "personagem"}.json`, ficha);
      ao_notificar_sistema?.("Ficha exportada em JSON.");
    });
  }

  if (botao_importar_ficha && input_arquivo_ficha) {
    botao_importar_ficha.addEventListener("click", () => {
      input_arquivo_ficha.click();
    });

    input_arquivo_ficha.addEventListener("change", async (evento) => {
      const arquivo = evento.target.files?.[0];
      evento.target.value = "";
      if (!arquivo) return;

      try {
        const dados = await ler_arquivo_json(arquivo);
        if (!dados || typeof dados !== "object" || !dados.atributos) {
          throw new Error("JSON não parece ser uma ficha válida.");
        }
        aplicar_ficha_importada?.(dados);
        ao_notificar_sistema?.(`Ficha importada de "${arquivo.name}".`);
      } catch (erro) {
        ao_notificar_sistema?.(`Erro ao importar ficha: ${erro.message}`);
      }
    });
  }

  if (botao_exportar_campanha) {
    botao_exportar_campanha.addEventListener("click", () => {
      const sessao = obter_memoria?.()?.obter_sessao?.() || {};
      baixar_arquivo_json("campanha_rpg.json", sessao);
      ao_notificar_sistema?.("Campanha exportada em JSON.");
    });
  }

  if (botao_importar_campanha && input_arquivo_campanha) {
    botao_importar_campanha.addEventListener("click", () => {
      input_arquivo_campanha.click();
    });

    input_arquivo_campanha.addEventListener("change", async (evento) => {
      const arquivo = evento.target.files?.[0];
      evento.target.value = "";
      if (!arquivo) return;

      try {
        const dados = await ler_arquivo_json(arquivo);
        if (!dados || typeof dados !== "object" || !Array.isArray(dados.mensagens_completas)) {
          throw new Error("JSON não parece ser uma campanha válida.");
        }
        if (typeof ao_importar_campanha === "function") {
          ao_importar_campanha(dados);
        }
        ao_notificar_sistema?.(`Campanha importada de "${arquivo.name}".`);
      } catch (erro) {
        ao_notificar_sistema?.(`Erro ao importar campanha: ${erro.message}`);
      }
    });
  }
}
