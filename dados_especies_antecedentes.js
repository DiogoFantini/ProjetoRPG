// Espécies e antecedentes: os dados vivem em data/especies.json e data/antecedentes.json.
// Este módulo só expõe consultas sobre o catálogo carregado.
import { obter_catalogo } from "./catalogo_dados.js";

export function listar_especies_dnd() {
  return Object.values(obter_catalogo().especies);
}

export function listar_antecedentes_dnd() {
  return Object.values(obter_catalogo().antecedentes);
}

// Retorna null quando o id não existe (use para saber se algo foi realmente escolhido).
export function buscar_especie_dnd(id_especie) {
  return obter_catalogo().especies[id_especie] || null;
}

export function buscar_antecedente_dnd(id_antecedente) {
  return obter_catalogo().antecedentes[id_antecedente] || null;
}

// Encontra um antecedente pelo nome digitado (ignora maiúsculas/minúsculas e espaços nas pontas).
export function buscar_antecedente_por_nome(nome) {
  const alvo = String(nome || "").trim().toLowerCase();
  if (!alvo) return null;
  return (
    listar_antecedentes_dnd().find((a) => a.nome.trim().toLowerCase() === alvo) || null
  );
}

// Versões antigas, que caem no primeiro item quando o id não existe.
export function obter_especie_dnd(id_especie) {
  const especies = obter_catalogo().especies;
  return especies[id_especie] || especies.humano || Object.values(especies)[0];
}

export function obter_antecedente_dnd(id_antecedente) {
  const antecedentes = obter_catalogo().antecedentes;
  return antecedentes[id_antecedente] || antecedentes.guia || Object.values(antecedentes)[0];
}
