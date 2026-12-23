// Introdução para novos jogadores (tela preta, narração e cartas).
// Para rever a qualquer momento: abra o site com ?intro no endereço.
const CARTAS = {
  mulher: ["M12 3a5 6 0 0 0-5 6c0 4-1 6-2 8h4m3-14a5 6 0 0 1 5 6c0 4 1 6 2 8h-4M9 9a3 4 0 0 0 6 0M6 22c1-4 11-4 12 0", "O reflexo de uma aventureira."],
  homem: ["M8 8a4 5 0 0 0 8 0a4 5 0 0 0-8 0M8 7c2 0 5-1 6-2l2 3M9 12v2l3 2 3-2v-2M4 22c1-8 15-8 16 0", "O reflexo de um aventureiro."],
  barbaro: ["M6 21L17 5M14 3c5-1 8 3 6 8l-5-2zM12 8L8 7C6 10 7 13 10 14z", "Fúria e resistência na linha de frente."],
  bardo: ["M8 4c-4 5-3 13 4 16 7-3 8-11 4-16M7 6h10M10 6v11M12 6v13M14 6v11", "Música, lábia e magia que inspira."],
  clerigo: ["M12 2v20M5 8h14M8 5l8 6M16 5l-8 6", "Poder divino que cura e protege."],
  druida: ["M5 19C3 9 10 3 20 4c1 10-5 17-15 15zM4 21L15 9M9 15H8m4-3V8m0 4h4", "Guardião da natureza e de suas formas."],
  guerreiro: ["M19 3l-1 4-9 9-2-2 9-9zM5 12l7 7M8 16l-4 4", "Mestre das armas e das táticas."],
  monge: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 2c7 3 3 8 0 10s-7 7 0 10M12 7v1m0 8v1", "Corpo e espírito em disciplina."],
  paladino: ["M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM12 6v12M8 10h8", "Um juramento sagrado em aço."],
  patrulheiro: ["M6 3c9 2 14 9 15 18M6 3l15 18M3 21L17 7M13 7h4v4M3 17v4h4", "Rastreador e arqueiro das terras selvagens."],
  ladino: ["M12 2l2 4v10h-4V6zM7 16h10M12 16v6", "Furtividade, astúcia e golpes precisos."],
  feiticeiro: ["M12 22c-9-3-6-10-2-13 0 3 1 4 2 4-1-5 1-9 4-11-1 6 5 8 3 14-1 4-4 6-7 6z", "Magia que corre no próprio sangue."],
  bruxo: ["M2 12c5-9 15-9 20 0-5 9-15 9-20 0zM12 8c3 2 3 6 0 8-3-2-3-6 0-8zM12 2v2m0 16v2", "Um pacto em troca de poder."],
  mago: ["M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1zM12 6v14M6 9l3 1m6 0l3-1", "O arcano aprendido nos livros."],
  draconato: ["", "Sangue de dragão e sopro elemental."],
  anao: ["", "Firme como a pedra das montanhas."],
  elfo: ["", "Graça antiga e sentidos aguçados."],
  gnomo: ["", "Pequeno, curioso e engenhoso."],
  golias: ["", "Herança de gigantes e força colossal."],
  halfling: ["", "Pés leves e sorte ao seu lado."],
  humano: ["", "Versátil, ambicioso e inspirado."],
  orc: ["", "Vigor que se recusa a cair."],
  tiefling: ["", "A marca de um legado infernal."],
  acolito: ["M12 2c4 4 3 7 0 8-3-1-4-4 0-8zM9 10h6v10H9zM6 22h12", "Uma vida de serviço em um templo."],
  criminoso: ["M8 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 12l9 9M16 17l3-3M19 20l2-2", "Sombras, dívidas e fechaduras."],
  sabio: ["M6 3h14c-3 1-3 3-3 5v13H5c3-1 2-4 2-6V6C7 4 6 3 4 4m6 5h4m-4 4h4", "Anos entre pergaminhos e saberes."],
  soldado: ["M5 21V3M5 4h14l-4 5 4 5H5M2 21h6", "Forjado em campanhas e batalhas."]
};
// Espécies com retrato em imagens/especies/ (as demais cartas usam desenho em traço).
const RETRATOS = new Set("draconato anao elfo gnomo golias halfling humano orc tiefling".split(" "));
const PADRAO = ["M12 3l3 9-3 9-3-9zM3 12h18", ""];

const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function executar_introducao({ especies, classes, antecedentes }) {
  // Carrega os retratos antes, para as cartas não aparecerem vazias.
  especies.forEach(({ id }) => { if (RETRATOS.has(id)) new Image().src = `imagens/especies/${id}.webp`; });
  const tela = document.createElement("div");
  tela.className = "intro";
  tela.setAttribute("role", "dialog");
  tela.setAttribute("aria-label", "Introdução");
  tela.innerHTML = `<div class="intro_palco"><div class="intro_falas" aria-live="polite"></div><div class="intro_resposta"></div></div>`;
  const fundo = [...document.body.children];
  fundo.forEach((el) => (el.inert = true));
  document.body.append(tela);
  document.documentElement.classList.remove("intro_pendente");
  const falas = tela.querySelector(".intro_falas");
  const resposta = tela.querySelector(".intro_resposta");

  let adiantar = null;
  tela.addEventListener("click", () => adiantar?.());
  const teclas = (e) => {
    if ((e.key === "Enter" || e.key === " ") && adiantar) { e.preventDefault(); adiantar(); }
  };
  addEventListener("keydown", teclas);
  const esperar = (ms) => new Promise((ok) => {
    const fim = () => { clearTimeout(t); adiantar = null; ok(); };
    const t = setTimeout(fim, ms);
    adiantar = fim;
  });

  // Letras surgem uma a uma; clique ou Enter revela a frase inteira.
  async function dizer(texto, classe = "") {
    const p = document.createElement("p");
    p.className = `intro_frase ${classe}`;
    p.setAttribute("aria-label", texto);
    let i = 0;
    texto.split(" ").forEach((palavra) => {
      const grupo = document.createElement("span");
      grupo.className = "intro_palavra";
      grupo.setAttribute("aria-hidden", "true");
      for (const letra of palavra) {
        const s = document.createElement("span");
        s.textContent = letra;
        s.style.animationDelay = `${calmo ? 0 : i++ * 45}ms`;
        grupo.append(s);
      }
      p.append(grupo, " ");
    });
    falas.append(p);
    await esperar(i * 45 + 1100);
    p.classList.add("revelada");
  }

  async function sumir() {
    tela.classList.add("sumindo");
    await new Promise((ok) => setTimeout(ok, 800));
    falas.replaceChildren();
    resposta.replaceChildren();
    tela.classList.remove("sumindo");
    tela.scrollTop = 0;
  }

  async function escolher(opcoes) {
    const mesa = document.createElement("div");
    mesa.className = "intro_cartas";
    const escolha = new Promise((ok) => {
      opcoes.forEach((opcao, i) => {
        const [desenho, descricao] = CARTAS[opcao.id] || PADRAO;
        const carta = document.createElement("button");
        carta.type = "button";
        carta.className = "intro_carta";
        carta.style.animationDelay = `${i * 90}ms`;
        const figura = RETRATOS.has(opcao.id)
          ? `<img src="imagens/especies/${opcao.id}.webp" alt="">`
          : `<svg viewBox="-4 -4 32 32" aria-hidden="true"><path d="${desenho}"/></svg>`;
        carta.innerHTML = `${figura}<strong></strong><small></small>`;
        carta.querySelector("strong").textContent = opcao.nome;
        carta.querySelector("small").textContent = descricao;
        carta.addEventListener("click", (e) => {
          e.stopPropagation();
          mesa.style.pointerEvents = "none";
          carta.classList.add("escolhida");
          setTimeout(() => ok(opcao), 500);
        });
        mesa.append(carta);
      });
    });
    resposta.append(mesa);
    const valor = await escolha;
    await sumir();
    return valor;
  }

  async function pedir_nome() {
    const form = document.createElement("form");
    form.className = "intro_nome";
    form.innerHTML = `<input maxlength="40" autocomplete="off" aria-label="Nome do personagem" placeholder="Escreva o nome..." required><button>Este é o nome</button>`;
    resposta.append(form);
    const campo = form.querySelector("input");
    campo.focus();
    const nome = await new Promise((ok) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (campo.value.trim()) ok(campo.value.trim());
        else campo.value = "";
      });
    });
    await sumir();
    return nome;
  }

await dizer("Ah... Finalmente chegou...");
await dizer("Não se preocupe, aqui não há nada a temer...");
await dizer("Está escuro, eu sei. Mas seus olhos logo irão se acostumar...");
await dizer("Veja... Há um espelho diante de você. Olhe bem para ele...");
await dizer("Quem é que você vê do outro lado?");
const genero = await escolher([
  { id: "mulher", nome: "Uma mulher" },
  { id: "homem", nome: "Um homem" }
]);

await dizer("Sabe, já vi muitos rostos por aqui. Cada um com uma história diferente...");
await dizer("Mas ainda não conheço a sua...");
await dizer("Toda boa história precisa de um nome. Qual seria o seu?");
const nome = await pedir_nome();

await dizer(nome, "destaque");
await dizer("Hm... Um nome que ainda não carrega grandes histórias...");
await dizer("Mas quem sabe? Talvez um dia seja lembrado por todo o reino...");
await dizer("Talvez seja cantado em tavernas, contado aos mais jovens...");
await dizer("Ou talvez seja melhor que ninguém se lembre dele...");
await dizer("Heh... Não se preocupe com isso agora. O tempo costuma cuidar dessas coisas...");
await esperar(900);
await sumir();

await dizer("Mas não é apenas o rosto que conta uma história...");
await dizer("Olhe mais uma vez para o espelho...");
await dizer("Por trás de cada olhar existe uma origem. Uma família, um povo, uma herança...");
await dizer("Algumas histórias são antigas, tão antigas que seus próprios descendentes já as esqueceram...");
await dizer("Conte-me... De qual povo você veio?");
const especie = await escolher(especies);

await dizer("Muito bem...");
await dizer("Mas nascer em determinado lugar não define quem alguém será...");
await dizer("Já conheci nobres que se tornaram ladrões, guerreiros que abandonaram suas espadas e estudiosos que encontraram a coragem onde menos esperavam...");
await dizer("A vida sempre encontra um jeito de nos surpreender...");
await dizer("E você? Que caminho escolheu seguir?");
const classe = await escolher(classes);

await dizer("Ah, mas ainda falta uma coisa...");
await dizer("Ninguém chega até aqui sem carregar alguma lembrança...");
await dizer("Talvez tenha sido uma infância tranquila, uma vida difícil ou algo que preferisse esquecer...");
await dizer("Seja como for, tudo isso ajudou a construir quem você é hoje...");
await dizer("Então me conte... De onde vem sua história?");
const antecedente = await escolher(antecedentes);

await dizer("Ora, ora... Agora começamos a chegar a algum lugar...");
await dizer("Um rosto, um nome, uma origem e um caminho...");
await dizer("Todas as peças estão no lugar...");
await dizer("Mas não se engane. Isso ainda não é uma história...");
await dizer("É apenas o começo dela...");
await dizer("Vá, " + nome + ". Há um mundo inteiro esperando por você...");
await esperar(900);

  return {
    respostas: { nome, genero: genero.id, especie, classe, antecedente },
    // Chame depois de preencher a ficha: a tela clareia e revela o site.
    async revelar() {
      removeEventListener("keydown", teclas);
      tela.classList.add("clareando");
      await new Promise((ok) => setTimeout(ok, 1600));
      tela.classList.add("saindo");
      await new Promise((ok) => setTimeout(ok, 1200));
      tela.remove();
      fundo.forEach((el) => (el.inert = false));
    }
  };
}
