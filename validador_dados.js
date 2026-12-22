// Validador do catálogo de dados (classes, perícias, espécies, antecedentes, progressão, subclasses).
// Sem dependências e sem DOM: roda no navegador (ao carregar o app) e no Node (scripts/).
//
// Formato de cada arquivo em data/:
//   { "_meta": { schema_versao, fonte, licenca, atribuicao, revisado, descricao },
//     "dados": { "<id>": { ... } } }

export const SCHEMA_VERSAO = 1;
export const ATRIBUTOS_VALIDOS = [
  "forca",
  "destreza",
  "constituicao",
  "inteligencia",
  "sabedoria",
  "carisma"
];
export const DADOS_VIDA_VALIDOS = [6, 8, 10, 12];
export const TIPOS_HABILIDADE = ["habilidade", "escolha"];
export const NIVEL_MAXIMO = 20;

const PADRAO_ID = /^[a-z][a-z0-9_]*$/;
const CAMPOS_COMUNS_OPCIONAIS = ["nome_en", "id_externo"];

function criar_relatorio() {
  const erros = [];
  const avisos = [];
  return {
    erros,
    avisos,
    erro: (caminho, mensagem) => erros.push(`${caminho}: ${mensagem}`),
    aviso: (caminho, mensagem) => avisos.push(`${caminho}: ${mensagem}`)
  };
}

const eh_objeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const eh_texto = (v) => typeof v === "string" && v.trim().length > 0;

function checar_campos(caminho, objeto, obrigatorios, opcionais, r) {
  for (const campo of obrigatorios) {
    if (!(campo in objeto)) r.erro(caminho, `campo obrigatório ausente: "${campo}"`);
  }
  const permitidos = new Set([...obrigatorios, ...opcionais, ...CAMPOS_COMUNS_OPCIONAIS]);
  for (const campo of Object.keys(objeto)) {
    if (!permitidos.has(campo)) {
      r.aviso(caminho, `campo desconhecido "${campo}" (erro de digitação ou campo novo?)`);
    }
  }
  for (const campo of CAMPOS_COMUNS_OPCIONAIS) {
    if (campo in objeto && !eh_texto(objeto[campo])) {
      r.erro(caminho, `"${campo}" deve ser um texto não vazio`);
    }
  }
}

function validar_meta(arquivo, meta, r) {
  if (!eh_objeto(meta)) {
    r.erro(arquivo, '"_meta" ausente ou inválido');
    return;
  }
  if (meta.schema_versao !== SCHEMA_VERSAO) {
    r.erro(
      `${arquivo}._meta.schema_versao`,
      `esperado ${SCHEMA_VERSAO}, recebido ${JSON.stringify(meta.schema_versao)}`
    );
  }
  if (!eh_texto(meta.fonte)) r.erro(`${arquivo}._meta.fonte`, "informe a origem dos dados");
  if (typeof meta.revisado !== "boolean") {
    r.erro(`${arquivo}._meta.revisado`, "deve ser true ou false");
  }
  if (meta.licenca && !eh_texto(meta.atribuicao)) {
    r.aviso(
      `${arquivo}._meta`,
      "há licença informada, mas falta o texto de atribuição (licenças como CC-BY exigem)"
    );
  }
}

// Itera sobre { id: item } conferindo que a chave bate com item.id.
function percorrer_itens(arquivo, dados, r, callback) {
  if (!eh_objeto(dados)) {
    r.erro(arquivo, '"dados" deve ser um objeto { id: item }');
    return;
  }
  if (Object.keys(dados).length === 0) r.erro(arquivo, '"dados" está vazio');
  for (const [chave, item] of Object.entries(dados)) {
    const caminho = `${arquivo}.${chave}`;
    if (!PADRAO_ID.test(chave)) {
      r.erro(caminho, "id inválido: use minúsculas, números e _, começando por letra");
    }
    if (!eh_objeto(item)) {
      r.erro(caminho, "o item deve ser um objeto");
      continue;
    }
    if (item.id !== chave) {
      r.erro(caminho, `"id" (${JSON.stringify(item.id)}) difere da chave "${chave}"`);
    }
    callback(caminho, item);
  }
}

const CAMPOS_TEXTO_CLASSE = [
  "atributo_primario",
  "armas",
  "armaduras",
  "ferramentas",
  "equipamento_inicial"
];

function validar_lista_atributos(caminho, campo, valor, quantidade, r) {
  if (!Array.isArray(valor) || valor.length !== quantidade) {
    r.erro(caminho, `"${campo}" deve ser uma lista com exatamente ${quantidade} atributos`);
    return;
  }
  valor.forEach((id) => {
    if (!ATRIBUTOS_VALIDOS.includes(id)) {
      r.erro(caminho, `"${campo}" contém atributo inválido: ${JSON.stringify(id)}`);
    }
  });
  if (new Set(valor).size !== valor.length) r.erro(caminho, `"${campo}" tem atributos repetidos`);
}

function validar_classes(dados, ids_pericias, r) {
  const arquivo = "classes";
  percorrer_itens(arquivo, dados, r, (caminho, c) => {
    checar_campos(
      caminho,
      c,
      ["id", "nome", "dado_vida", "media_fixa"],
      ["salvaguardas", "pericias_escolha", ...CAMPOS_TEXTO_CLASSE],
      r
    );
    if ("nome" in c && !eh_texto(c.nome)) r.erro(caminho, '"nome" deve ser um texto não vazio');
    if ("dado_vida" in c && !DADOS_VIDA_VALIDOS.includes(c.dado_vida)) {
      r.erro(caminho, `"dado_vida" deve ser um de ${DADOS_VIDA_VALIDOS.join(", ")}`);
    }
    if ("media_fixa" in c && !Number.isInteger(c.media_fixa)) {
      r.erro(caminho, '"media_fixa" deve ser um número inteiro');
    } else if (DADOS_VIDA_VALIDOS.includes(c.dado_vida) && c.media_fixa !== c.dado_vida / 2 + 1) {
      r.erro(
        caminho,
        `"media_fixa" (${c.media_fixa}) deveria ser ${c.dado_vida / 2 + 1} para d${c.dado_vida}`
      );
    }

    for (const campo of CAMPOS_TEXTO_CLASSE) {
      if (campo in c && !eh_texto(c[campo])) r.erro(caminho, `"${campo}" deve ser um texto não vazio`);
    }
    if ("salvaguardas" in c) validar_lista_atributos(caminho, "salvaguardas", c.salvaguardas, 2, r);

    if ("pericias_escolha" in c) {
      const pe = c.pericias_escolha;
      const caminho_pe = `${caminho}.pericias_escolha`;
      if (!eh_objeto(pe)) {
        r.erro(caminho_pe, 'deve ser um objeto { quantidade, opcoes }');
      } else {
        checar_campos(caminho_pe, pe, ["quantidade", "opcoes"], [], r);
        if ("quantidade" in pe && !(Number.isInteger(pe.quantidade) && pe.quantidade >= 1)) {
          r.erro(caminho_pe, '"quantidade" deve ser um inteiro maior ou igual a 1');
        }
        if ("opcoes" in pe) {
          if (!Array.isArray(pe.opcoes) || pe.opcoes.length === 0) {
            r.erro(caminho_pe, '"opcoes" deve ser uma lista de ids de perícias');
          } else {
            pe.opcoes.forEach((id) => {
              if (ids_pericias && !ids_pericias.has(id)) {
                r.erro(caminho_pe, `perícia inexistente em pericias.json: ${JSON.stringify(id)}`);
              }
            });
            if (Number.isInteger(pe.quantidade) && pe.quantidade > pe.opcoes.length) {
              r.erro(caminho_pe, `"quantidade" (${pe.quantidade}) maior que o número de opções (${pe.opcoes.length})`);
            }
          }
        }
      }
    }
  });
}

function validar_pericias(dados, r) {
  const arquivo = "pericias";
  percorrer_itens(arquivo, dados, r, (caminho, p) => {
    checar_campos(caminho, p, ["id", "nome", "atributo_chave"], ["treinado_padrao"], r);
    if ("nome" in p && !eh_texto(p.nome)) r.erro(caminho, '"nome" deve ser um texto não vazio');
    if ("atributo_chave" in p && !ATRIBUTOS_VALIDOS.includes(p.atributo_chave)) {
      r.erro(
        caminho,
        `"atributo_chave" inválido: ${JSON.stringify(p.atributo_chave)} (válidos: ${ATRIBUTOS_VALIDOS.join(", ")})`
      );
    }
    if ("treinado_padrao" in p && typeof p.treinado_padrao !== "boolean") {
      r.erro(caminho, '"treinado_padrao" deve ser true ou false');
    }
  });
}

function validar_especies(dados, r) {
  const arquivo = "especies";
  percorrer_itens(arquivo, dados, r, (caminho, e) => {
    checar_campos(caminho, e, ["id", "nome", "deslocamento_metros", "tracos"], ["tamanho"], r);
    if ("tamanho" in e && !eh_texto(e.tamanho)) r.erro(caminho, '"tamanho" deve ser um texto não vazio');
    if ("nome" in e && !eh_texto(e.nome)) r.erro(caminho, '"nome" deve ser um texto não vazio');
    if (
      "deslocamento_metros" in e &&
      !(typeof e.deslocamento_metros === "number" && e.deslocamento_metros > 0 && e.deslocamento_metros <= 60)
    ) {
      r.erro(caminho, '"deslocamento_metros" deve ser um número entre 0 e 60 (em metros)');
    }
    if ("tracos" in e) {
      if (!Array.isArray(e.tracos)) {
        r.erro(caminho, '"tracos" deve ser uma lista');
      } else {
        if (e.tracos.length === 0) r.aviso(caminho, "espécie sem traços cadastrados");
        e.tracos.forEach((t, i) => {
          const caminho_traco = `${caminho}.tracos[${i}]`;
          if (!eh_objeto(t) || !eh_texto(t.nome) || !eh_texto(t.descricao)) {
            r.erro(caminho_traco, 'cada traço precisa de "nome" e "descricao" (textos não vazios)');
          } else {
            checar_campos(caminho_traco, t, ["nome", "descricao"], [], r);
          }
        });
      }
    }
  });
}

function validar_antecedentes(dados, ids_pericias, r) {
  const arquivo = "antecedentes";
  percorrer_itens(arquivo, dados, r, (caminho, a) => {
    checar_campos(
      caminho,
      a,
      ["id", "nome", "talento_origem", "descricao_talento", "pericias_sugeridas"],
      ["atributos", "ferramenta", "equipamento"],
      r
    );
    if ("atributos" in a) validar_lista_atributos(caminho, "atributos", a.atributos, 3, r);
    for (const campo of ["ferramenta", "equipamento"]) {
      if (campo in a && !eh_texto(a[campo])) r.erro(caminho, `"${campo}" deve ser um texto não vazio`);
    }
    for (const campo of ["nome", "talento_origem", "descricao_talento"]) {
      if (campo in a && !eh_texto(a[campo])) r.erro(caminho, `"${campo}" deve ser um texto não vazio`);
    }
    if ("pericias_sugeridas" in a) {
      if (!Array.isArray(a.pericias_sugeridas)) {
        r.erro(caminho, '"pericias_sugeridas" deve ser uma lista de ids de perícias');
      } else {
        if (a.pericias_sugeridas.length !== 2) {
          r.aviso(caminho, `esperadas 2 perícias sugeridas, há ${a.pericias_sugeridas.length}`);
        }
        a.pericias_sugeridas.forEach((id) => {
          if (ids_pericias && !ids_pericias.has(id)) {
            r.erro(caminho, `perícia sugerida inexistente em pericias.json: ${JSON.stringify(id)}`);
          }
        });
      }
    }
  });
}

// Valida { "<nivel>": [ { nome, tipo, descricao } ] }. Retorna os níveis válidos encontrados.
// Usada pela progressão das classes e pelas características das subclasses.
function validar_niveis_de_habilidades(caminho_base, niveis, r) {
  const niveis_validos = [];
  for (const [chave_nivel, habilidades] of Object.entries(niveis)) {
    const caminho = `${caminho_base}.${chave_nivel}`;
    const nivel = Number(chave_nivel);
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > NIVEL_MAXIMO) {
      r.erro(caminho, `nível inválido (use inteiros de 1 a ${NIVEL_MAXIMO})`);
      continue;
    }
    niveis_validos.push(nivel);
    if (!Array.isArray(habilidades) || habilidades.length === 0) {
      r.erro(caminho, "deve ser uma lista com ao menos uma habilidade");
      continue;
    }
    const nomes_vistos = new Set();
    habilidades.forEach((h, i) => {
      const caminho_h = `${caminho}[${i}]`;
      if (!eh_objeto(h)) {
        r.erro(caminho_h, "a habilidade deve ser um objeto");
        return;
      }
      checar_campos(caminho_h, h, ["nome", "tipo", "descricao"], [], r);
      if ("nome" in h && !eh_texto(h.nome)) r.erro(caminho_h, '"nome" deve ser um texto não vazio');
      if ("descricao" in h && !eh_texto(h.descricao)) {
        r.erro(caminho_h, '"descricao" deve ser um texto não vazio');
      }
      if ("tipo" in h && !TIPOS_HABILIDADE.includes(h.tipo)) {
        r.erro(caminho_h, `"tipo" inválido: ${JSON.stringify(h.tipo)} (válidos: ${TIPOS_HABILIDADE.join(", ")})`);
      }
      if (eh_texto(h.nome)) {
        if (nomes_vistos.has(h.nome)) r.aviso(caminho_h, `habilidade repetida no mesmo nível: "${h.nome}"`);
        nomes_vistos.add(h.nome);
      }
    });
  }
  return niveis_validos;
}

function validar_progressao(dados, ids_classes, r) {
  const arquivo = "progressao_classes";
  if (!eh_objeto(dados)) {
    r.erro(arquivo, '"dados" deve ser um objeto { id_classe: { nivel: [habilidades] } }');
    return;
  }
  for (const [id_classe, niveis] of Object.entries(dados)) {
    const caminho_classe = `${arquivo}.${id_classe}`;
    if (ids_classes && !ids_classes.has(id_classe)) {
      r.erro(caminho_classe, "classe inexistente em classes.json");
    }
    if (!eh_objeto(niveis)) {
      r.erro(caminho_classe, "deve ser um objeto { nivel: [habilidades] }");
      continue;
    }
    const niveis_validos = validar_niveis_de_habilidades(caminho_classe, niveis, r);
    if (niveis_validos.length > 0) {
      const maior = Math.max(...niveis_validos);
      const faltando = [];
      for (let n = 1; n <= maior; n++) if (!niveis_validos.includes(n)) faltando.push(n);
      if (faltando.length > 0) {
        r.aviso(caminho_classe, `níveis sem nenhuma habilidade cadastrada: ${faltando.join(", ")}`);
      }
    }
  }
}

// Subclasses: { id: { id, nome, classe_id, resumo?, caracteristicas: { nivel: [habilidades] } } }.
// Não avisa sobre "níveis faltando": subclasses têm características só em alguns níveis.
function validar_subclasses(dados, ids_classes, r) {
  const arquivo = "subclasses";
  percorrer_itens(arquivo, dados, r, (caminho, s) => {
    checar_campos(caminho, s, ["id", "nome", "classe_id", "caracteristicas"], ["resumo"], r);
    if ("nome" in s && !eh_texto(s.nome)) r.erro(caminho, '"nome" deve ser um texto não vazio');
    if ("resumo" in s && !eh_texto(s.resumo)) r.erro(caminho, '"resumo" deve ser um texto não vazio');
    if ("classe_id" in s) {
      if (!eh_texto(s.classe_id)) {
        r.erro(caminho, '"classe_id" deve ser o id de uma classe');
      } else if (ids_classes && !ids_classes.has(s.classe_id)) {
        r.erro(caminho, `classe inexistente em classes.json: ${JSON.stringify(s.classe_id)}`);
      }
    }
    if ("caracteristicas" in s) {
      if (!eh_objeto(s.caracteristicas) || Object.keys(s.caracteristicas).length === 0) {
        r.erro(caminho, '"caracteristicas" deve ser um objeto { nivel: [habilidades] } com ao menos um nível');
      } else {
        validar_niveis_de_habilidades(`${caminho}.caracteristicas`, s.caracteristicas, r);
      }
    }
  });
}

// catalogo = { classes, pericias, especies, antecedentes, progressao, subclasses }, cada um { _meta, dados }.
// Retorna { ok, erros, avisos }.
export function validar_catalogo(catalogo) {
  const r = criar_relatorio();
  if (!eh_objeto(catalogo)) {
    r.erro("catalogo", "objeto do catálogo ausente");
    return { ok: false, erros: r.erros, avisos: r.avisos };
  }

  const partes = [
    ["classes", "classes"],
    ["pericias", "pericias"],
    ["especies", "especies"],
    ["antecedentes", "antecedentes"],
    ["progressao", "progressao_classes"],
    ["subclasses", "subclasses"]
  ];
  for (const [chave, nome_arquivo] of partes) {
    const parte = catalogo[chave];
    if (!eh_objeto(parte)) {
      r.erro(nome_arquivo, "arquivo ausente ou não é um objeto");
      continue;
    }
    validar_meta(nome_arquivo, parte._meta, r);
    if (!("dados" in parte)) r.erro(nome_arquivo, 'campo "dados" ausente');
  }

  const dados = (chave) => (eh_objeto(catalogo[chave]) ? catalogo[chave].dados : undefined);
  const ids = (chave) => (eh_objeto(dados(chave)) ? new Set(Object.keys(dados(chave))) : null);

  if ("dados" in (catalogo.classes || {})) validar_classes(dados("classes"), ids("pericias"), r);
  if ("dados" in (catalogo.pericias || {})) validar_pericias(dados("pericias"), r);
  if ("dados" in (catalogo.especies || {})) validar_especies(dados("especies"), r);
  if ("dados" in (catalogo.antecedentes || {})) {
    validar_antecedentes(dados("antecedentes"), ids("pericias"), r);
  }
  if ("dados" in (catalogo.progressao || {})) {
    validar_progressao(dados("progressao"), ids("classes"), r);
    const com_progressao = eh_objeto(dados("progressao")) ? new Set(Object.keys(dados("progressao"))) : new Set();
    for (const id_classe of ids("classes") || []) {
      if (!com_progressao.has(id_classe)) {
        r.aviso(`progressao_classes.${id_classe}`, "classe sem nenhuma progressão cadastrada");
      }
    }
  }

  if ("dados" in (catalogo.subclasses || {})) validar_subclasses(dados("subclasses"), ids("classes"), r);

  return { ok: r.erros.length === 0, erros: r.erros, avisos: r.avisos };
}
