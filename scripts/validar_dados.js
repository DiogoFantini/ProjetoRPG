// Uso: npm run validar   (ou: node scripts/validar_dados.js [pasta])
// Sai com código 1 se houver erros, então pode ser usado em CI ou hook de commit.
import { validar_catalogo } from "../validador_dados.js";
import { ler_catalogo_em_disco, imprimir_relatorio, PASTA_DATA } from "./lib_dados.js";

const pasta = process.argv[2] || PASTA_DATA;
let catalogo;
try {
  catalogo = ler_catalogo_em_disco(pasta);
} catch (erro) {
  console.error(erro.message);
  process.exit(1);
}

const relatorio = validar_catalogo(catalogo);
imprimir_relatorio(relatorio);

if (relatorio.ok) {
  const resumo = Object.entries(catalogo)
    .map(([tipo, arq]) => `${tipo}: ${Object.keys(arq.dados).length}`)
    .join(" | ");
  console.log(`Dados válidos. ${resumo} | avisos: ${relatorio.avisos.length}`);
} else {
  console.log(`Dados INVÁLIDOS: ${relatorio.erros.length} erro(s), ${relatorio.avisos.length} aviso(s).`);
  process.exit(1);
}
