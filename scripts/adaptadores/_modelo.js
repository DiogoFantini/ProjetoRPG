// MODELO de adaptador. Copie este arquivo (ex.: open5e_especies.js) e preencha `adaptar`.
//
// Um adaptador transforma a resposta CRUA de uma API (em inglês, no formato que ela tiver)
// no formato interno do projeto. Quem valida o resultado é o validador: se algo sair
// errado, o importador recusa e mostra exatamente o que corrigir.
//
// Uso:
//   node scripts/importar_dados.js especies resposta_api.json --adaptador meu_adaptador \
//        --fonte "Open5e (SRD 5.2)" --licenca "CC-BY-4.0" --atribuicao "Texto de atribuição"
//
// Formato de saída esperado por tipo (cada item vira { id: item }):
//
//  classes       { id, nome, dado_vida: 8, media_fixa: 5 }
//  pericias      { id, nome, atributo_chave: "destreza", treinado_padrao?: true }
//  especies      { id, nome, deslocamento_metros: 9, tracos: [{ nome, descricao }] }
//  antecedentes  { id, nome, talento_origem, descricao_talento, pericias_sugeridas: [id, id] }
//  progressao    { <id_classe>: { "1": [{ nome, tipo: "habilidade"|"escolha", descricao }] } }
//  subclasses    { id, nome, classe_id, resumo?, caracteristicas: { "3": [{ nome, tipo, descricao }] } }
//                (classe_id precisa existir em classes.json; o nível é o nível de classe)
//
// Campos opcionais em qualquer item: nome_en (nome original) e id_externo (id na API de origem).
// Guarde sempre o nome original em `nome_en`: ajuda a achar o item depois e a revisar traduções.
//
// Dicas:
//  - Use o glossário para o que é fixo (atributos, perícias, classes) e gerar_id() para ids novos.
//  - Distâncias em pés viram metros: 30 pés = 9 m (divida por 3,33 e arredonde para 1,5 m).
//  - Textos em inglês devem ser traduzidos aqui (ou numa etapa anterior) ANTES de importar.

import { ATRIBUTOS, PERICIAS, CLASSES, traduzir, gerar_id } from "./glossario.js";

export default function adaptar(bruto /*, { tipo } */) {
  void ATRIBUTOS; void PERICIAS; void CLASSES; void traduzir; void gerar_id;
  throw new Error("Adaptador ainda não implementado: copie _modelo.js e preencha a função adaptar().");
}
