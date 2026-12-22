// Importa dados novos para data/ com validação. Por segurança, SÓ ESCREVE com --aplicar.
//
// Uso:
//   node scripts/importar_dados.js <tipo> <arquivo.json> [opções]
//
//   tipo: classes | pericias | especies | antecedentes | progressao | subclasses
//   --adaptador <nome>   usa scripts/adaptadores/<nome>.js para converter dados de uma API
//                        (sem isso, o arquivo precisa já estar no formato interno)
//   --fonte "texto"      origem dos dados (vai para _meta.fonte)
//   --licenca "CC-BY-4.0"  --atribuicao "texto"   (vão para _meta)
//   --substituir         sobrescreve itens que já existem (padrão: pula e avisa)
//   --aplicar            grava em data/ (padrão: apenas simula e mostra o resultado)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { ARQUIVOS_CATALOGO } from "../catalogo_dados.js";
import { validar_catalogo } from "../validador_dados.js";
import {
  PASTA_DATA, TIPOS, ler_json, ler_catalogo_em_disco, salvar_json, imprimir_relatorio
} from "./lib_dados.js";

function ler_argumentos(argv) {
  const posicionais = [];
  const opcoes = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { posicionais.push(a); continue; }
    const nome = a.slice(2);
    if (["substituir", "aplicar"].includes(nome)) opcoes[nome] = true;
    else opcoes[nome] = argv[++i];
  }
  return { posicionais, opcoes };
}

function falhar(msg) {
  console.error(msg);
  process.exit(1);
}

// Aceita { _meta, dados }, { id: item } ou [ item, ... ] e devolve { id: item }.
function extrair_itens(entrada, tipo) {
  const conteudo = entrada && typeof entrada === "object" && "dados" in entrada ? entrada.dados : entrada;
  if (Array.isArray(conteudo)) {
    if (tipo === "progressao") falhar("Para progressao use o formato { id_classe: { nivel: [...] } }.");
    const itens = {};
    for (const item of conteudo) {
      if (!item?.id) falhar("Item sem campo id na lista importada.");
      itens[item.id] = item;
    }
    return itens;
  }
  if (!conteudo || typeof conteudo !== "object") falhar("O arquivo deve conter um objeto ou uma lista.");
  return conteudo;
}

function mesclar(tipo, existente, novos, substituir) {
  const resultado = structuredClone(existente);
  const relatorio = { adicionados: [], substituidos: [], ignorados: [] };

  if (tipo === "progressao") {
    for (const [classe, niveis] of Object.entries(novos)) {
      resultado[classe] ??= {};
      for (const [nivel, habilidades] of Object.entries(niveis || {})) {
        const rotulo = `${classe}.${nivel}`;
        if (nivel in (existente[classe] || {})) {
          if (!substituir) { relatorio.ignorados.push(rotulo); continue; }
          relatorio.substituidos.push(rotulo);
        } else relatorio.adicionados.push(rotulo);
        resultado[classe][nivel] = habilidades;
      }
    }
    return { resultado, relatorio };
  }

  for (const [id, item] of Object.entries(novos)) {
    if (id in existente) {
      if (!substituir) { relatorio.ignorados.push(id); continue; }
      relatorio.substituidos.push(id);
    } else relatorio.adicionados.push(id);
    resultado[id] = item;
  }
  return { resultado, relatorio };
}

function juntar_texto(atual, novo) {
  if (!novo) return atual ?? null;
  if (!atual) return novo;
  return atual.includes(novo) ? atual : `${atual}; ${novo}`;
}

const { posicionais, opcoes } = ler_argumentos(process.argv.slice(2));
const [tipo, arquivo_entrada] = posicionais;
if (!TIPOS.includes(tipo) || !arquivo_entrada) {
  falhar(`Uso: node scripts/importar_dados.js <${TIPOS.join("|")}> <arquivo.json> [--adaptador nome] [--fonte ...] [--aplicar]`);
}

let bruto = ler_json(arquivo_entrada);
if (opcoes.adaptador) {
  const caminho = path.join(path.dirname(fileURLToPath(import.meta.url)), "adaptadores", `${opcoes.adaptador}.js`);
  if (!fs.existsSync(caminho)) falhar(`Adaptador não encontrado: ${caminho}`);
  const modulo = await import(pathToFileURL(caminho).href);
  try {
    bruto = modulo.default(bruto, { tipo });
  } catch (erro) {
    falhar(`Erro no adaptador "${opcoes.adaptador}": ${erro.message}`);
  }
}

const novos = extrair_itens(bruto, tipo);
const catalogo = ler_catalogo_em_disco();
const { resultado, relatorio: mescla } = mesclar(tipo, catalogo[tipo].dados, novos, Boolean(opcoes.substituir));

const meta = { ...catalogo[tipo]._meta };
if (mescla.adicionados.length + mescla.substituidos.length > 0) {
  meta.fonte = juntar_texto(meta.fonte, opcoes.fonte || "Importação sem fonte informada");
  meta.licenca = juntar_texto(meta.licenca, opcoes.licenca);
  meta.atribuicao = juntar_texto(meta.atribuicao, opcoes.atribuicao);
  meta.revisado = false; // conteúdo novo sempre começa como "não revisado"
}
const catalogo_novo = { ...catalogo, [tipo]: { _meta: meta, dados: resultado } };

console.log(`Importação de "${tipo}" a partir de ${arquivo_entrada}`);
console.log(`  adicionados: ${mescla.adicionados.length} ${mescla.adicionados.join(", ")}`);
console.log(`  substituídos: ${mescla.substituidos.length} ${mescla.substituidos.join(", ")}`);
console.log(`  ignorados (já existem; use --substituir): ${mescla.ignorados.length} ${mescla.ignorados.join(", ")}`);

const validacao = validar_catalogo(catalogo_novo);
imprimir_relatorio(validacao);
if (!validacao.ok) falhar(`Nada foi gravado: o resultado teria ${validacao.erros.length} erro(s).`);

if (!opcoes.aplicar) {
  console.log("Simulação concluída: os dados são válidos. Rode de novo com --aplicar para gravar.");
  process.exit(0);
}

const destino = path.join(PASTA_DATA, ARQUIVOS_CATALOGO[tipo]);
const pasta_backup = path.join(PASTA_DATA, "_backup");
fs.mkdirSync(pasta_backup, { recursive: true });
const carimbo = new Date().toISOString().replace(/[:.]/g, "-");
fs.copyFileSync(destino, path.join(pasta_backup, `${carimbo}_${ARQUIVOS_CATALOGO[tipo]}`));
salvar_json(destino, catalogo_novo[tipo]);
console.log(`Gravado em ${destino} (backup em data/_backup/).`);
