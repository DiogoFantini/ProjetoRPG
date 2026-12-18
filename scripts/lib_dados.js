// Utilitários de arquivo compartilhados pelos scripts (Node).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ARQUIVOS_CATALOGO } from "../catalogo_dados.js";

export const PASTA_DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
export const TIPOS = Object.keys(ARQUIVOS_CATALOGO);

export function ler_json(caminho) {
  try {
    return JSON.parse(fs.readFileSync(caminho, "utf-8"));
  } catch (erro) {
    throw new Error(`Falha ao ler ${caminho}: ${erro.message}`);
  }
}

export function ler_catalogo_em_disco(pasta = PASTA_DATA) {
  const catalogo = {};
  for (const tipo of TIPOS) {
    catalogo[tipo] = ler_json(path.join(pasta, ARQUIVOS_CATALOGO[tipo]));
  }
  return catalogo;
}

export function salvar_json(caminho, objeto) {
  fs.writeFileSync(caminho, JSON.stringify(objeto, null, 2) + "\n", "utf-8");
}

export function imprimir_relatorio(relatorio) {
  relatorio.avisos.forEach((a) => console.log(`  aviso: ${a}`));
  relatorio.erros.forEach((e) => console.log(`  ERRO:  ${e}`));
}
