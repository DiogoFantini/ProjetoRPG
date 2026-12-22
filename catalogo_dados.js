// Catálogo de dados do jogo (classes, perícias, espécies, antecedentes, progressão, subclasses).
// Fonte única: os arquivos JSON em data/. Nada de regras fica "digitado" no código.
//
// Uso no app:
//   await carregar_catalogo();          // uma vez, antes de montar a ficha
//   obter_catalogo().classes            // depois, acesso síncrono
//
// Se algum JSON estiver inválido, o carregamento falha com ErroCatalogo
// (que traz a lista de erros) em vez de deixar a ficha rodar com dado quebrado.

import { validar_catalogo } from "./validador_dados.js";

export const ARQUIVOS_CATALOGO = {
  classes: "classes.json",
  pericias: "pericias.json",
  especies: "especies.json",
  antecedentes: "antecedentes.json",
  progressao: "progressao_classes.json",
  subclasses: "subclasses.json"
};

export class ErroCatalogo extends Error {
  constructor(mensagem, erros = [], avisos = []) {
    super(mensagem);
    this.name = "ErroCatalogo";
    this.erros = erros;
    this.avisos = avisos;
  }
}

let catalogo_ativo = null;

// Valida e ativa um catálogo já em memória (formato { classes: {_meta, dados}, ... }).
// Também é o ponto de entrada para testes e scripts em Node.
export function definir_catalogo(catalogo_bruto) {
  const relatorio = validar_catalogo(catalogo_bruto);
  if (!relatorio.ok) {
    throw new ErroCatalogo(
      `Dados inválidos (${relatorio.erros.length} erro(s)).`,
      relatorio.erros,
      relatorio.avisos
    );
  }

  catalogo_ativo = {
    classes: catalogo_bruto.classes.dados,
    pericias: catalogo_bruto.pericias.dados,
    especies: catalogo_bruto.especies.dados,
    antecedentes: catalogo_bruto.antecedentes.dados,
    progressao: catalogo_bruto.progressao.dados,
    subclasses: catalogo_bruto.subclasses.dados,
    metadados: {
      classes: catalogo_bruto.classes._meta,
      pericias: catalogo_bruto.pericias._meta,
      especies: catalogo_bruto.especies._meta,
      antecedentes: catalogo_bruto.antecedentes._meta,
      progressao: catalogo_bruto.progressao._meta,
      subclasses: catalogo_bruto.subclasses._meta
    }
  };

  return relatorio;
}

async function buscar_json(url, buscar) {
  let resposta;
  try {
    resposta = await buscar(url);
  } catch (erro) {
    throw new ErroCatalogo(`Não foi possível buscar ${url}: ${erro?.message || erro}`);
  }
  if (!resposta.ok) {
    throw new ErroCatalogo(`Não foi possível carregar ${url} (HTTP ${resposta.status}).`);
  }
  try {
    return await resposta.json();
  } catch (erro) {
    throw new ErroCatalogo(`${url} não contém um JSON válido: ${erro?.message || erro}`);
  }
}

export async function carregar_catalogo({ base = "./data/", buscar = fetch } = {}) {
  const chaves = Object.keys(ARQUIVOS_CATALOGO);
  const resultados = await Promise.all(
    chaves.map((chave) => buscar_json(`${base}${ARQUIVOS_CATALOGO[chave]}`, buscar))
  );

  const bruto = {};
  chaves.forEach((chave, i) => {
    bruto[chave] = resultados[i];
  });

  const relatorio = definir_catalogo(bruto);
  relatorio.avisos.forEach((aviso) => console.warn(`[catálogo] ${aviso}`));
  return relatorio;
}

export function catalogo_carregado() {
  return catalogo_ativo !== null;
}

export function obter_catalogo() {
  if (!catalogo_ativo) {
    throw new Error("Catálogo não carregado: chame `await carregar_catalogo()` antes de usar os dados.");
  }
  return catalogo_ativo;
}
