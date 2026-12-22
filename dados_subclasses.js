// Subclasses: os dados vivem em data/subclasses.json.
// Este módulo só expõe consultas sobre o catálogo carregado.
// Convenção (igual à da progressão de classes): o "nível" é o nível usado pela ficha.
import { obter_catalogo } from "./catalogo_dados.js";

export function listar_subclasses_dnd() {
  return Object.values(obter_catalogo().subclasses);
}

export function listar_subclasses_da_classe(id_classe) {
  return listar_subclasses_dnd().filter((subclasse) => subclasse.classe_id === id_classe);
}

// Retorna null quando o id não existe (use para saber se algo foi realmente escolhido).
export function buscar_subclasse_dnd(id_subclasse) {
  return obter_catalogo().subclasses[id_subclasse] || null;
}

// Características que a subclasse concede exatamente neste nível.
export function obter_caracteristicas_subclasse_nivel(id_subclasse, nivel) {
  const subclasse = buscar_subclasse_dnd(id_subclasse);
  return subclasse?.caracteristicas?.[nivel] || [];
}

// Todas as características até o nível informado, em ordem de nível.
export function listar_caracteristicas_subclasse_ate_nivel(id_subclasse, nivel_maximo) {
  const subclasse = buscar_subclasse_dnd(id_subclasse);
  if (!subclasse) return [];

  const limite = Number(nivel_maximo) || 0;
  return Object.keys(subclasse.caracteristicas)
    .map(Number)
    .filter((nivel) => nivel <= limite)
    .sort((a, b) => a - b)
    .flatMap((nivel) =>
      subclasse.caracteristicas[nivel].map((item) => ({
        ...item,
        nivel_obtido: nivel,
        subclasse_id: subclasse.id
      }))
    );
}
