// Progressão de classes: os dados vivem em data/progressao_classes.json.
// Este módulo só expõe consultas sobre o catálogo carregado.
import { obter_catalogo } from "./catalogo_dados.js";

export function obter_ganhos_nivel_classe(id_classe, nivel) {
  const tabela = obter_catalogo().progressao[id_classe];
  if (!tabela) return [];
  return tabela[nivel] || [];
}

// Maior nível com habilidades cadastradas para a classe (0 se não houver).
export function obter_nivel_maximo_cadastrado(id_classe) {
  const tabela = obter_catalogo().progressao[id_classe];
  if (!tabela) return 0;
  return Math.max(0, ...Object.keys(tabela).map(Number));
}

export function listar_habilidades_ate_nivel(id_classe, nivel_maximo) {
  const tabela = obter_catalogo().progressao[id_classe];
  if (!tabela) return [];

  const limite = Math.max(
    1,
    Math.min(obter_nivel_maximo_cadastrado(id_classe), Number(nivel_maximo) || 1)
  );
  const acumuladas = [];

  for (let n = 1; n <= limite; n++) {
    (tabela[n] || []).forEach((item) => {
      acumuladas.push({
        ...item,
        nivel_obtido: n,
        classe_id: id_classe
      });
    });
  }

  return acumuladas;
}
