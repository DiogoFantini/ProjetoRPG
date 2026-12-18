// Glossário inglês -> ids em português usados no projeto.
// Cobre só o que é fixo nas regras (atributos, perícias, classes). Nomes de espécies,
// antecedentes e habilidades variam muito por fonte: traduza-os no adaptador
// ou revise o JSON depois da importação.

export const ATRIBUTOS = {
  strength: "forca", str: "forca",
  dexterity: "destreza", dex: "destreza",
  constitution: "constituicao", con: "constituicao",
  intelligence: "inteligencia", int: "inteligencia",
  wisdom: "sabedoria", wis: "sabedoria",
  charisma: "carisma", cha: "carisma"
};

export const PERICIAS = {
  acrobatics: "acrobacia",
  "animal handling": "adestrar_animais",
  arcana: "arcanismo",
  athletics: "atletismo",
  performance: "atuacao",
  deception: "enganacao",
  stealth: "furtividade",
  history: "historia",
  intimidation: "intimidacao",
  insight: "intuicao",
  investigation: "investigacao",
  medicine: "medicina",
  nature: "natureza",
  perception: "percepcao",
  persuasion: "persuasao",
  "sleight of hand": "prestidigitacao",
  religion: "religiao",
  survival: "sobrevivencia"
};

export const CLASSES = {
  barbarian: "barbaro",
  bard: "bardo",
  warlock: "bruxo",
  cleric: "clerigo",
  druid: "druida",
  sorcerer: "feiticeiro",
  fighter: "guerreiro",
  rogue: "ladino",
  wizard: "mago",
  monk: "monge",
  paladin: "paladino",
  ranger: "patrulheiro"
};

// "Animal Handling" -> "animal handling" (minúsculas, sem espaços nas pontas).
const normalizar = (texto) => String(texto ?? "").trim().toLowerCase();

// Traduz usando um dos mapas acima. Lança erro se não souber: melhor falhar do que gerar id errado.
export function traduzir(mapa, valor, contexto = "valor") {
  const resultado = mapa[normalizar(valor)];
  if (!resultado) throw new Error(`Glossário: ${contexto} desconhecido: ${JSON.stringify(valor)}`);
  return resultado;
}

// "Dragonborn Heritage" -> "dragonborn_heritage" (sem acentos). Útil para ids novos.
export function gerar_id(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^(\d)/, "n$1");
}
