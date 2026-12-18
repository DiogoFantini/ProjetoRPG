# ProjetoRPG — Mestre de RPG com IA

Ficha de D&D 2024 + chat com um Mestre narrado por IA. Projeto particular, sem fins lucrativos.

## Como rodar

O app usa módulos ES e carrega os dados de `data/` com `fetch`, então precisa de um servidor
(abrir o `index.html` direto no arquivo não funciona). Exemplos:

```
python -m http.server 8000      # depois abra http://localhost:8000
```

Em produção (Vercel) a pasta já é servida normalmente; `api/mestre.js` é a função do Mestre.

## Dados do jogo (pasta `data/`)

Todas as regras usadas pela ficha ficam em JSON, em português, **sem nada digitado no código**:

| Arquivo                   | Conteúdo                                         |
| ------------------------- | ------------------------------------------------ |
| `classes.json`            | classes: dado de vida, salvaguardas, perícias, proficiências e equipamento inicial |
| `pericias.json`           | perícias e atributo-chave                        |
| `especies.json`           | espécies, tamanho, deslocamento (m) e traços     |
| `antecedentes.json`       | antecedentes, atributos, talento, perícias, equipamento |
| `progressao_classes.json` | habilidades por classe e nível                   |

Cada arquivo tem a forma `{ "_meta": {...}, "dados": { "<id>": {...} } }`.
O `_meta` registra a `fonte`, a `licenca`, o texto de `atribuicao` e se o conteúdo já foi `revisado`.
O formato exato de cada item está documentado em `scripts/adaptadores/_modelo.js` e é
verificado por `validador_dados.js`.

Ao abrir o app, o catálogo é carregado e validado. Se algum JSON estiver errado, aparece um aviso
com os erros em vez de a ficha rodar com dado quebrado.

## Validar

```
npm run validar
```

Confere tipos, ids, campos desconhecidos (typos), valores permitidos e referências cruzadas
(ex.: toda perícia sugerida por um antecedente precisa existir em `pericias.json`).
Termina com código 1 se houver erro.

## Importar dados de uma API (ou de outro arquivo)

A API é usada **só no momento de importar**, nunca enquanto o app roda.

1. Baixe a resposta da API e salve como arquivo `.json`.
2. Copie `scripts/adaptadores/_modelo.js` para um adaptador seu (ex.: `open5e_especies.js`) e preencha
   `adaptar()`, convertendo para o formato interno. Use `glossario.js` para atributos, perícias e
   classes, e traduza os textos para português.
3. Simule (não grava nada):

   ```
   npm run importar -- especies resposta.json --adaptador open5e_especies --fonte "Open5e" --licenca "CC-BY-4.0" --atribuicao "texto exigido pela licença"
   ```

4. Se o resultado estiver válido, repita o comando com `--aplicar`. Um backup do arquivo anterior vai
   para `data/_backup/`. Itens que já existem são ignorados, a menos que use `--substituir`.
5. Itens importados ficam com `"revisado": false` até você conferir as traduções e as regras.

Antes de importar de qualquer fonte, confira a licença. Atribuição é obrigatória em licenças como CC-BY.
Evite copiar texto de livros oficiais traduzidos: esse conteúdo é protegido por direitos autorais.

## Conteúdo atual (somente o que a SRD 5.2.1 permite usar)

Todo o conteúdo de regras do projeto vem da SRD 5.2.1 (CC-BY-4.0) e foi traduzido para o português:

- 9 espécies: Draconato, Anão, Elfo, Gnomo, Golias, Halfling, Humano, Orc e Tiefling.
- 4 antecedentes: Acólito, Criminoso, Sábio e Soldado (com seus talentos de origem).
- 12 classes, cada uma com sua subclasse da SRD citada, e as características de classe dos níveis 1 a 5.
- 18 perícias.

Guia e Escriba foram removidos: não fazem parte da SRD (são do Livro do Jogador, protegido por direitos autorais).
Distâncias foram convertidas para metros (5 pés = 1,5 m). Nomes originais ficam em `nome_en`.

Ainda não incluído: níveis 6 a 20, características de subclasse, tabelas numéricas por nível (espaços de magia,
usos por nível), magias, equipamentos e talentos além dos de origem.

Todo o conteúdo está marcado com `"revisado": false`: a tradução foi feita por IA e deve ser revisada.
Termos como "Pau para Toda Obra" ou "Atacante Selvagem" podem diferir da tradução oficial publicada no Brasil.

## Atribuição (obrigatória)

A licença CC-BY-4.0 exige que o texto de atribuição acompanhe qualquer trabalho que use a SRD. Ele aparece no
painel "Créditos e licença" do app e em `_meta.atribuicao` de cada arquivo de `data/`. Mantenha-o ao publicar.
