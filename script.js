  const TIPOS_LIST = ["Fogo","Água","Planta","Elétrico","Psíquico","Gelo","Dragão","Sombrio","Aço","Lutador","Voador","Veneno","Terra","Pedra","Inseto","Fantasma","Normal","Fada"];
  const TYPE_COLORS = {"Fogo":"#f97316","Água":"#38bdf8","Planta":"#4ade80","Elétrico":"#facc15","Psíquico":"#f472b6","Gelo":"#67e8f9","Dragão":"#818cf8","Sombrio":"#6b7280","Aço":"#94a3b8","Lutador":"#ef4444","Voador":"#7dd3fc","Veneno":"#a78bfa","Terra":"#a16207","Pedra":"#78716c","Inseto":"#84cc16","Fantasma":"#7c3aed","Normal":"#d1d5db","Fada":"#fb7185","Fire":"#f97316","Water":"#38bdf8","Grass":"#4ade80","Electric":"#facc15","Psychic":"#f472b6","Ice":"#67e8f9","Dragon":"#818cf8","Dark":"#6b7280","Steel":"#94a3b8","Fighting":"#ef4444","Flying":"#7dd3fc","Poison":"#a78bfa","Ground":"#a16207","Rock":"#78716c","Bug":"#84cc16","Ghost":"#7c3aed","Normal":"#d1d5db","Fairy":"#fb7185"};
  const STAT_COLORS = {hp:"#ef4444",ataque:"#f97316",defesa:"#facc15",atkEspecial:"#a855f7",defEspecial:"#38bdf8",velocidade:"#4ade80"};
  const STAT_LABELS = {hp:"HP",ataque:"Ataque",defesa:"Defesa",atkEspecial:"Atq. Esp.",defEspecial:"Def. Esp.",velocidade:"Velocidade"};
  const MODELS = {
    gemini: [
        { id: "gemini-2.5-flash",      name: "Gemini 2.5 Flash (Recomendado)" },
        { id: "gemini-2.5-flash-lite", name: "Gemini 2.5 Flash Lite" },
        { id: "gemini-2.0-flash",      name: "Gemini 2.0 Flash" },
        { id: "gemini-exp-1206",       name: "Gemini Experimental" }
    ],
    groq: [
        { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B (Rápido!)" },
        { id: "llama3-8b-8192",          name: "Llama 3 8B" },
        { id: "mixtral-8x7b-32768",      name: "Mixtral 8x7B" }
    ],
    openai: [
        { id: "gpt-4o-mini", name: "GPT-4o Mini" },
        { id: "gpt-4o",      name: "GPT-4o" },
        { id: "o3-mini",     name: "o3 Mini" }
    ],
    xai: [
        { id: "grok-2-latest", name: "Grok 2 Latest" },
        { id: "grok-beta",     name: "Grok Beta" }
    ]
};


  let sessionFakemons = {};
  let fakemonAtual = null;
  let currentMoveData = {};
  let contador = 0;
let savedHistory = [];


  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function resolverTipo(val, excluir) {
    if (val === "aleatório") {
      const op = excluir ? TIPOS_LIST.filter(t=>t!==excluir) : TIPOS_LIST;
      return pick(op);
    }
    return val === "nenhum" ? null : val;
  }

  async function gerarFakemon() {
    const btnGerar = document.getElementById("btnGerar");
    const loading = document.getElementById("loading");
    const card = document.getElementById("card");
    const errorBox = document.getElementById("errorBox");

    const tipo1 = resolverTipo(document.getElementById("tipo1").value, null);
    let tipo2 = resolverTipo(document.getElementById("tipo2").value, tipo1);
    if (tipo2 === tipo1) tipo2 = null;

    btnGerar.disabled = true;
    card.classList.remove("visible");
    errorBox.classList.remove("visible");
    loading.classList.add("visible");

    
    // --- RANDOMIZAÇÃO DA LINHA EVOLUTIVA ANTES DO PROMPT ---
    const estEvo = [
      { id: 'unico', desc: '1 estágio único (Pokémon sem evolução, raridade estilo Lendário/Mítico)', p: 10 },
      { id: 'linear2', desc: 'Exatos 2 estágios lineares (Base -> Evolução)', p: 45 },
      { id: 'linear3', desc: 'Exatos 3 estágios lineares (Base -> Médio -> Final)', p: 35 },
      { id: 'ramificada', desc: 'Evolução Ramificada (1 base evoluindo para 2 ou mais formas diferentes, tipo Eevee)', p: 10 }
    ];

    let rdEvo = Math.random() * 100;
    let currEvo = estEvo[0];
    for (const est of estEvo) {
      if (rdEvo < est.p) { currEvo = est; break; }
      rdEvo -= est.p;
    }

    const metodosEvo = [
      { desc: 'Atingir um nível específico (ex: Nível 16, Nível 36)', p: 25 },
      { desc: 'Alta Amizade (podendo ou não exigir Dia/Noite)', p: 15 },
      { desc: 'Uso de Pedra Evolutiva (Pedra Fogo, Água, Trovão, Folha, Lua, Sol, Gelo, etc.)', p: 15 },
      { desc: 'Troca simples com outro jogador', p: 5 },
      { desc: 'Troca segurando um item específico (ex: Metal Coat, Dragon Scale)', p: 10 },
      { desc: 'Subir de nível após aprender um golpe (move) específico', p: 10 },
      { desc: 'Subir de nível segurando um item específico (ex: Razor Claw)', p: 10 },
      { desc: 'Condição bizarra ou localização (ex: Virar o console/celular de cabeça pra baixo, perder 49+ HP em batalha, evoluir numa caverna magnética, trocar por um Pokémon específico como Shelmet/Karrablast, etc.)', p: 10 }
    ];

    function pickMetodo() {
      let r = Math.random() * 100;
      for (const m of metodosEvo) {
        if (r < m.p) return m.desc;
        r -= m.p;
      }
      return metodosEvo[0].desc;
    }

    let instrucaoExtra = "\n\n--- GERADOR DE FATORES ALEATÓRIOS: SIGA ESTAS REGRAS ESTRITAMENTE ---\n";
    instrucaoExtra += "1. ESTRUTURA DE EVOLUÇÃO OBRIGATÓRIA NESTA GERAÇÃO: **" + currEvo.desc + "**\n";

    if (currEvo.id === 'linear2' || currEvo.id === 'linear3' || currEvo.id === 'ramificada') {
      instrucaoExtra += "2. MÉTODO DE EVOLUÇÃO (Forma 1 -> Forma 2): Use uma evolução baseada em -> **" + pickMetodo() + "**\n";
    }
    if (currEvo.id === 'linear3') {
      instrucaoExtra += "3. MÉTODO DE EVOLUÇÃO (Forma 2 -> Forma 3 Final): Use uma evolução baseada em -> **" + pickMetodo() + "**\n";
    }
    if (currEvo.id === 'ramificada') {
      instrucaoExtra += "3. MÉTODO DE EVOLUÇÃO PARA O RAMO ALTERNATIVO (Forma 1 -> Forma Alternativa): Use uma evolução baseada em -> **" + pickMetodo() + "** (DEVE ser diferente do Ramo principal)\n";
    }
    instrucaoExtra += "----------------------------------------------------------------------\n";

const prompt = `Você é um designer criativo de Pokémon. Crie um Fakemon completamente original.
Tipos: ${tipo1}${tipo2 ? " e " + tipo2 : " (apenas um tipo)"}.

Retorne SOMENTE um JSON válido (sem markdown, sem blocos de código, sem texto extra) com esta estrutura exata:
{
  "nome": "NomeCriativo",
  "categoria": "O Pokémon [Adjetivo]",
  "descricao": "Entrada da Pokédex em português, 2-3 frases sobre habitat, comportamento ou lenda.",
  "habilidades": [
    { "nome": "AbilityName", "efeito": "Descrição do efeito em batalha em português.", "tipo": "normal" },
    { "nome": "AbilityName2", "efeito": "Descrição do efeito em batalha em português.", "tipo": "normal" },
    { "nome": "HiddenAbilityName", "efeito": "Descrição do efeito em batalha em português.", "tipo": "hidden" }
  ],
  "statsBase": { "hp": 70, "ataque": 85, "defesa": 70, "atkEspecial": 90, "defEspecial": 75, "velocidade": 80 },
  "tipoEvolucao": "linear",
  "evolucao": [
    {
      "estagio": 1,
      "nome": "NomePrimário",
      "descricaoEstagio": "Descrição breve em português.",
      "metodoEvolucao": null,
      "tipo1": "Fogo",
      "tipo2": null,
      "categoria": "O Pokémon X",
      "descricao": "Entrada da Pokédex deste estágio em português.",
      "habilidades": [
        { "nome": "AbilityName", "efeito": "Efeito em português.", "tipo": "normal" },
        { "nome": "HiddenAbility", "efeito": "Efeito em português.", "tipo": "hidden" }
      ],
      "statsBase": { "hp": 45, "ataque": 50, "defesa": 45, "atkEspecial": 35, "defEspecial": 40, "velocidade": 45 }
    },
    {
      "estagio": 2,
      "nome": "NomeMedio",
      "descricaoEstagio": "Descrição breve em português.",
      "metodoEvolucao": "Nível 18",
      "tipo1": "Fogo",
      "tipo2": null,
      "categoria": "O Pokémon Y",
      "descricao": "Entrada da Pokédex em português.",
      "habilidades": [
        { "nome": "AbilityName", "efeito": "Efeito em português.", "tipo": "normal" },
        { "nome": "HiddenAbility", "efeito": "Efeito em português.", "tipo": "hidden" }
      ],
      "statsBase": { "hp": 60, "ataque": 65, "defesa": 60, "atkEspecial": 55, "defEspecial": 55, "velocidade": 60 }
    },
    {
      "estagio": 3,
      "nome": "NomeFinal",
      "descricaoEstagio": "Descrição breve em português.",
      "metodoEvolucao": "Nível 36",
      "tipo1": "Fogo",
      "tipo2": "Voador",
      "categoria": "O Pokémon Z",
      "descricao": "Entrada da Pokédex em português.",
      "habilidades": [
        { "nome": "AbilityName", "efeito": "Efeito em português.", "tipo": "normal" },
        { "nome": "AbilityName2", "efeito": "Efeito em português.", "tipo": "normal" },
        { "nome": "HiddenAbility", "efeito": "Efeito em português.", "tipo": "hidden" }
      ],
      "statsBase": { "hp": 78, "ataque": 84, "defesa": 78, "atkEspecial": 109, "defEspecial": 85, "velocidade": 100 }
    }
  ],
  "moves": {
    "levelUp": [
      { "nome": "Tackle", "tipo": "Normal", "categoria": "Físico", "poder": 40, "precisao": 100, "nivel": 1, "descricao": "Descrição em português." }
    ],
    "tm": [
      { "nome": "Flamethrower", "tipo": "Fogo", "categoria": "Especial", "poder": 90, "precisao": 100, "tm": "TM35", "descricao": "Descrição em português." }
    ],
    "tutor": [
      { "nome": "Heat Wave", "tipo": "Fogo", "categoria": "Especial", "poder": 95, "precisao": 90, "descricao": "Descrição em português." }
    ],
    "egg": [
      { "nome": "Dragon Dance", "tipo": "Dragão", "categoria": "Status", "poder": null, "precisao": null, "descricao": "Descrição em português." }
    ]
  },
  "locais": [
    { "nome": "Nome do Local em português", "horario": "Dia", "raridade": "Incomum", "taxa": "15%" }
  ]
}

REGRAS OBRIGATÓRIAS:

=== LINHA DE EVOLUÇÃO ===
Escolha UMA das seguintes estruturas de forma natural e temática para o Pokémon:
A) Estágio único (1 entrada em "evolucao") — para Pokémon lendários, místicos ou autossuficientes. "tipoEvolucao": "unico"
B) 2 estágios (1→2) — para Pokémon simples. "tipoEvolucao": "linear"
C) 3 estágios (1→2→3) — para linhas de starter ou Pokémon complexos. "tipoEvolucao": "linear"
D) Ramificada: 1 base com 2 possíveis evoluções (como Eevee) — use "tipoEvolucao": "ramificada" e adicione campo "ramos": [ { "nome": "RamoA", "metodoEvolucao": "Pedra Fogo", ... }, { "nome": "RamoB", "metodoEvolucao": "Pedra Água", ... } ] no lugar de "evolucao" (pode ter 2-4 ramos).

=== MÉTODOS DE EVOLUÇÃO ===
VARIE bastante. Use métodos diferentes, não repita sempre "Nível X". Opções:
Nível (ex: "Nível 16", "Nível 28"), Pedras (Pedra Fogo, Pedra Água, Pedra Trovão, Pedra Folha, Pedra Lua, Pedra Brilhante, Pedra Crepúsculo, Pedra Aurora, Pedra Gelo), Alta Amizade, Alta Amizade (Dia), Alta Amizade (Noite), Troca, Troca com Metal Coat, Troca com Dragon Scale, Aprender move específico (ex: "Ao aprender Ancient Power"), Item específico (ex: "Segurar Razor Claw + Level Up"), Localização especial (ex: "Level Up perto de uma pedra musgo"), Alta Amizade com item, etc.

=== STATS BASE ===
Os stats devem ser REALISTAS e VARIADOS conforme o papel do Pokémon:
- Estágio 1 (base): total entre 220-320. Stats assimétricos — o Pokémon deve ter um papel claro (atacante físico, especial, tanque, velocista, suporte).
- Estágio 2 (intermediário): total entre 340-430.
- Estágio 3 (final) ou Único: total entre 450-600. Jamais distribua os stats igualmente — acentue os pontos fortes e fracos.
Exemplos de distribuição assimétrica boa:
  - Atacante especial rápido: HP:65 ATK:45 DEF:55 SpATK:125 SpDEF:65 SPE:110 (total 465)
  - Tanque físico: HP:120 ATK:90 DEF:130 SpATK:45 SpDEF:80 SPE:30 (total 495)
  - Sweeper físico: HP:75 ATK:135 DEF:60 SpATK:40 SpDEF:55 SPE:120 (total 485)
  - Ramificado (cada ramo): total entre 470-525, com distribuição completamente diferente entre ramos.

=== OUTRAS REGRAS ===
- Todo texto descritivo (descricao, efeito, categoria, descricaoEstagio, locais, horario, raridade) em PORTUGUÊS.
- Nomes dos moves OFICIAIS em INGLÊS.
- "habilidades": 2 normais + 1 hidden. Pode reutilizar habilidades existentes (Blaze, Torrent, Intimidate, Levitate, Speed Boost, Adaptability, etc.).
- "moves.levelUp": 6-10 moves; "moves.tm": 4-8; "moves.tutor": 2-5; "moves.egg": 2-4.
- "locais": 2-4 locais temáticos.
- tipos nas evoluções em PORTUGUÊS.
${instrucaoExtra}`;

    
    try {
    const provider = document.getElementById("apiProvider")?.value || "gemini";
    const model = document.getElementById("apiModel")?.value || "gemini-2.5-flash";
    const apiKey = document.getElementById("apiKey")?.value?.trim();

    if (!apiKey) {
      throw new Error("Por favor, insira sua API Key nas configurações.");
    }

    console.log(`Gerando com provedor: ${provider} | Modelo: ${model}`);
    let raw = "";

    if (provider === "gemini") {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      raw = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      // API compatível com OpenAI (Groq, xAI, OpenAI)
      const endpoints = {
        "openai": "https://api.openai.com/v1/chat/completions",
        "groq": "https://api.groq.com/openai/v1/chat/completions",
        "xai": "https://api.x.ai/v1/chat/completions"
      };

      const res = await fetch(endpoints[provider], {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" }
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || err.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      raw = data.choices?.[0]?.message?.content || "";
    }

    raw = raw.replace(/```json|```/g,"").trim();
    const fakemon = JSON.parse(raw);
    fakemon._tipo1 = tipo1;
    fakemon._tipo2 = tipo2;
    fakemonAtual = fakemon;

    let geradosNestaSessao = [];

    // Agora, cada forma evolutiva é um Fakemon independente na Pokédex (recebe seu próprio número)
    if (fakemon.evolucao && fakemon.evolucao.length > 0) {
      // É uma linha evolutiva linear
      // A primeira evolução que seja o estágio 1, ou pelo menos o primeiro item
      let firstStage = fakemon.evolucao.find(s => s.estagio === 1) || fakemon.evolucao[0];

      fakemon.evolucao.forEach(stage => {
        contador++;
        const stageObj = buildStageObject(stage, fakemon);
        // O objeto pai passa a ser o estágio atual para exibição autônoma
        sessionFakemons[stageObj.nome] = { fakemon: stageObj, num: contador };

        // Guarda na lista da sessão atual para exibir no histórico
        geradosNestaSessao.push({ fakemon: stageObj, num: contador });
      });

    } else if (fakemon.ramos && fakemon.ramos.length > 0) {
      // Evolução ramificada (Base + Ramos)
      contador++;
      const baseNum = contador;
      sessionFakemons[fakemon.nome] = { fakemon: fakemon, num: baseNum };
      geradosNestaSessao.push({ fakemon: fakemon, num: baseNum });

      fakemon.ramos.forEach(ramo => {
        contador++;
        const ramoObj = buildStageObject(ramo, fakemon);
        sessionFakemons[ramoObj.nome] = { fakemon: ramoObj, num: contador };
        geradosNestaSessao.push({ fakemon: ramoObj, num: contador });
      });

    } else {
      // Estágio único ou Lendário
      contador++;
      sessionFakemons[fakemon.nome] = { fakemon: fakemon, num: contador };
      geradosNestaSessao.push({ fakemon: fakemon, num: contador });
    }

    // Salva todos no histórico
    geradosNestaSessao.forEach(item => {
        savedHistory.push({ fakemon: item.fakemon, num: item.num });
    });

    localStorage.setItem("fakemon_history", JSON.stringify(savedHistory));
    localStorage.setItem("fakemon_contador", contador.toString());

    // Adiciona os chips no histórico na ordem inversa para aparecer do menor pro maior na interface visual
    [...geradosNestaSessao].reverse().forEach(item => {
        adicionarHistorico(item.fakemon, item.num);
    });

    // Exibe o primeiro estágio da família recém gerada
    renderCard(geradosNestaSessao[0].fakemon, geradosNestaSessao[0].num);
    } catch(e) {
      document.getElementById("errorBox").textContent = "⚠️ Erro: " + e.message;
      document.getElementById("errorBox").classList.add("visible");
    } finally {
      loading.classList.remove("visible");
      btnGerar.disabled = false;
    }
  }

  function buildStageObject(stage, parent) {
    const EN_PT = {"Fire":"Fogo","Water":"Água","Grass":"Planta","Electric":"Elétrico","Psychic":"Psíquico","Ice":"Gelo","Dragon":"Dragão","Dark":"Sombrio","Steel":"Aço","Fighting":"Lutador","Flying":"Voador","Poison":"Veneno","Ground":"Terra","Rock":"Pedra","Bug":"Inseto","Ghost":"Fantasma","Normal":"Normal","Fairy":"Fada"};
    const t1 = stage.tipo1 || "";
    const t2 = stage.tipo2 || null;
    return {
      nome: stage.nome,
      categoria: stage.categoria || parent.categoria,
      descricao: stage.descricao || stage.descricaoEstagio || "",
      habilidades: stage.habilidades || parent.habilidades,
      statsBase: stage.statsBase || parent.statsBase,
      evolucao: parent.evolucao || null,
      ramos: parent.ramos || null,
      tipoEvolucao: parent.tipoEvolucao || "linear",
      moves: parent.moves,
      locais: parent.locais,
      _tipo1: EN_PT[t1] || t1,
      _tipo2: t2 ? (EN_PT[t2] || t2) : null,
      _isStage: true,
      _parentNome: parent.nome
    };
  }


  function switchMoveTab(el, tab) {
    document.querySelectorAll(".move-tab").forEach(t => t.classList.remove("active"));
    el.classList.add("active");
    renderMoves(currentMoveData, tab);
  }

  function renderMoves(moves, tab) {
    currentMoveData = moves;
    const grid = document.getElementById("movesGrid");
    grid.innerHTML = "";
    let list = [];
    if (tab === "level") list = moves.levelUp || [];
    else if (tab === "tm") list = moves.tm || [];
    else if (tab === "tutor") list = moves.tutor || [];
    else if (tab === "egg") list = moves.egg || [];

    if (list.length === 0) {
      grid.innerHTML = '<span style="color:var(--muted);font-size:0.85rem;grid-column:1/-1;">Nenhum move nesta categoria.</span>';
      return;
    }
    list.forEach(mv => {
      const tc = TYPE_COLORS[mv.tipo] || "#555";
      const isDark = ["Normal","Steel","Ice","Electric","Fairy","Psychic","Flying","Water","Grass","Dragon"].includes(mv.tipo);
      const textColor = isDark ? "#111" : "#fff";
      const extra = tab === "level" ? `Nv.${mv.nivel}` : (tab === "tm" ? (mv.tm || "TM") : (tab === "tutor" ? "Tutor" : "Egg"));
      const poderStr = mv.poder ? `${mv.poder}` : "—";
      const precStr = mv.precisao ? `${mv.precisao}%` : "—";
      grid.innerHTML += `<div class="move-card">
        <div class="move-name">${mv.nome}</div>
        <div class="move-meta">
          <span class="move-type-badge" style="background:${tc};color:${textColor};">${mv.tipo}</span>
          <span class="move-category">${mv.categoria}</span>
          <span class="move-level">${extra}</span>
        </div>
        <div class="move-desc">${mv.descricao} <span style="color:#555;">(Pow:${poderStr} Acc:${precStr})</span></div>
      </div>`;
    });
  }

function renderCard(f, num) {
    document.getElementById("cardNome").textContent = f.nome;
    document.getElementById("cardCategoria").textContent = f.categoria || "";
    document.getElementById("cardNumero").textContent = `#${String(num).padStart(3,"0")}`;

    // Tipos
    const tiposEl = document.getElementById("cardTipos");
    tiposEl.innerHTML = "";
    [f._tipo1, f._tipo2].filter(Boolean).forEach(t => {
      const b = document.createElement("span");
      b.className = "type-badge";
      b.textContent = t;
      const isDark = ["Normal","Aço","Gelo","Elétrico","Fada","Psíquico","Voador","Água","Planta","Dragão"].includes(t);
      b.style.background = TYPE_COLORS[t] || "#555";
      b.style.color = isDark ? "#111" : "#fff";
      tiposEl.appendChild(b);
    });

    document.getElementById("cardDex").textContent = f.descricao || "";
    // Prompt para geração de imagem
const promptContainer = document.getElementById('promptContainer') || document.createElement('div');
    if (!document.getElementById("promptContainer")) {
        promptContainer.id = "promptContainer";
        promptContainer.style.marginTop = "15px";
        promptContainer.style.background = "#2a2a3e";
        promptContainer.style.padding = "10px";
        promptContainer.style.borderRadius = "8px";
        promptContainer.style.border = "1px solid #3f3f5a";

        // Inserir logo após a descrição (cardDex)
        const dexElement = document.getElementById("cardDex");
        dexElement.parentNode.insertBefore(promptContainer, dexElement.nextSibling);
    }

    // Gerar prompt baseado na descrição e conceito do Pokémon
    let tipoParaImagem = f._tipo1 || f.tipo1;
    let secTipo = f._tipo2 || f.tipo2;
    if (secTipo && secTipo !== 'null' && secTipo !== 'Nenhum') tipoParaImagem += "/" + secTipo;

    // Detectar estágio pela posição na linha evolutiva
    let stageLabel = "";
    const _evo = f._isStage ? (sessionFakemons[f._parentNome]?.fakemon?.evolucao || []) : (f.evolucao || []);
    const _myIndex = _evo.findIndex(s => s.nome === f.nome);
    if (_evo.length <= 1) {
        stageLabel = "single stage";
    } else if (_myIndex === 0) {
        stageLabel = "first stage";
    } else if (_myIndex === _evo.length - 1) {
        stageLabel = "final evolution";
    } else {
        stageLabel = "middle evolution";
    }

    // Prompt baseado diretamente na descrição e conceito do Pokémon
    const _desc = (f.descricao || "").replace(/"/g, "'");
    const _cat = (f.categoria || "").replace(/"/g, "'");
    const polPrompt = `Official Pokemon sprite, 16-bit GBA style, Sugimori style, isolated on solid white background. A ${tipoParaImagem} type Pokemon named ${f.nome}. Stage: ${stageLabel}. Design based on this lore: ${_desc}. Concept: ${_cat}. High quality nintendo pixel art.`;

    promptContainer.innerHTML = `
        <div style="font-size:0.75rem; color:var(--muted); text-transform:uppercase; letter-spacing:1px; margin-bottom:5px;">Prompt para Gerar Imagem</div>
        <div style="display:flex; gap:10px; align-items:center;">
            <input type="text" readonly value="${polPrompt}" style="flex:1; background:#1a1a2e; border:1px solid #3f3f5a; color:#fff; padding:6px 10px; border-radius:4px; font-size:0.8rem;">
            <button onclick="navigator.clipboard.writeText(this.previousElementSibling.value); this.textContent='Copiado!'; setTimeout(()=>this.textContent='Copiar Prompt', 2000)" style="background:var(--primary); color:#fff; border:none; padding:6px 12px; border-radius:4px; cursor:pointer; font-size:0.8rem; white-space:nowrap;">Copiar Prompt</button>
        </div>
        <div style="margin-top: 8px; font-size: 0.7rem; color: #a0a0b0; line-height: 1.4;">
            <strong>Obs:</strong> IAs de criação de imagem como o ChatGPT podem dar problemas de copyright. Recomenda-se utilizar o <a href="https://leonardo.ai" target="_blank" style="color: #38bdf8; text-decoration: underline;">Leonardo.ai</a>.
        </div>
    `;


    // Habilidades
    const abRow = document.getElementById("abilitiesRow");
    abRow.innerHTML = "";
    const habs = f.habilidades || [];
    habs.forEach(h => {
      const isHidden = h.tipo === "hidden";
      abRow.innerHTML += `<div class="ability-box ${isHidden ? "hidden-ability" : ""}">
        <div class="ability-header">
          <span class="ability-name">${h.nome}</span>
          <span class="ability-tag ${isHidden ? "tag-hidden" : "tag-normal"}">${isHidden ? "Hidden" : "Normal"}</span>
        </div>
        <div class="ability-effect">${h.efeito}</div>
      </div>`;
    });

    // Stats com Min/Max
    const statsGrid = document.getElementById("statsGrid");
    statsGrid.innerHTML = "";

    function calcMinHP(base) { return Math.floor(2*base + 110); }
    function calcMaxHP(base) { return Math.floor(2*base + 204); }
    function calcMin(base) { return Math.floor((Math.floor((2*base)*1 + 5) * 0.9)); }
    function calcMax(base) { return Math.floor((Math.floor((2*base + 94) + 5) * 1.1)); }

    const stats = f.statsBase || {};
    const total = Object.values(stats).reduce((a,b) => a+b, 0);

    // Header da tabela
    statsGrid.innerHTML = `
      <div style="grid-column:1/-1;display:grid;grid-template-columns:80px 50px 1fr 50px 50px;gap:6px;align-items:center;margin-bottom:4px;">
        <span style="font-size:0.65rem;color:var(--muted);text-transform:uppercase;letter-spacing:1px;">Stat</span>
        <span style="font-size:0.65rem;color:var(--muted);text-transform:uppercase;letter-spacing:1px;text-align:center;">Base</span>
        <span></span>
        <span style="font-size:0.65rem;color:#38bdf8;text-transform:uppercase;letter-spacing:1px;text-align:center;">Min</span>
        <span style="font-size:0.65rem;color:#f97316;text-transform:uppercase;letter-spacing:1px;text-align:center;">Max</span>
      </div>`;

    Object.entries(stats).forEach(([key, val]) => {
      const pct = Math.min((val / 160) * 100, 100);
      const color = STAT_COLORS[key] || "#888";
      const isHP = key === "hp";
      const minVal = isHP ? calcMinHP(val) : calcMin(val);
      const maxVal = isHP ? calcMaxHP(val) : calcMax(val);
      statsGrid.innerHTML += `
        <div style="grid-column:1/-1;display:grid;grid-template-columns:80px 50px 1fr 50px 50px;gap:6px;align-items:center;margin-bottom:6px;">
          <span style="font-size:0.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:1px;">${STAT_LABELS[key]||key}</span>
          <span style="font-size:0.82rem;font-weight:bold;text-align:center;">${val}</span>
          <div style="background:#2a2a3e;border-radius:6px;height:8px;overflow:hidden;">
            <div style="width:${pct}%;height:8px;border-radius:6px;background:${color};transition:width 0.6s ease;"></div>
          </div>
          <span style="font-size:0.75rem;color:#38bdf8;text-align:center;">${minVal}</span>
          <span style="font-size:0.75rem;color:#f97316;text-align:center;">${maxVal}</span>
        </div>`;
    });

    // Total
    statsGrid.innerHTML += `
      <div style="grid-column:1/-1;display:grid;grid-template-columns:80px 50px 1fr 50px 50px;gap:6px;align-items:center;border-top:1px solid #2a2a3e;padding-top:8px;margin-top:2px;">
        <span style="font-size:0.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:1px;font-weight:bold;">Total</span>
        <span style="font-size:0.88rem;font-weight:bold;color:#a855f7;text-align:center;">${total}</span>
        <div></div>
        <span style="font-size:0.65rem;color:#555;text-align:center;">Lv.100</span>
        <span style="font-size:0.65rem;color:#555;text-align:center;">Lv.100</span>
      </div>`;
    // Evolução
    const evoLine = document.getElementById("evoLine");
    evoLine.innerHTML = "";
    const parentFakemon = f._isStage ? (sessionFakemons[f._parentNome]?.fakemon || f) : f;
    const tipoEvo = f.tipoEvolucao || "linear";

    if (tipoEvo === "ramificada" && f.ramos && f.ramos.length > 0) {
      // Estrutura: base → [ramo1, ramo2, ...]
      evoLine.style.flexDirection = "column";
      evoLine.style.alignItems = "flex-start";

      // Estágio base
      const baseStage = { nome: f._isStage ? f._parentNome : f.nome, descricaoEstagio: "" };
      const baseEl = document.createElement("div");
      baseEl.style.display = "flex";
      baseEl.style.alignItems = "center";
      baseEl.style.gap = "8px";
      baseEl.style.marginBottom = "10px";
      const baseNameDiv = document.createElement("div");
      baseNameDiv.className = "evo-name" + (f.nome === baseStage.nome ? " current" : " clickable");
      baseNameDiv.textContent = baseStage.nome;
      if (f.nome !== baseStage.nome && sessionFakemons[baseStage.nome]) {
        baseNameDiv.onclick = () => { renderCard(sessionFakemons[baseStage.nome].fakemon, num); window.scrollTo({top:0,behavior:"smooth"}); };
      }
      const baseLbl = document.createElement("div");
      baseLbl.className = "evo-label";
      baseLbl.textContent = "Forma Base";
      const baseStageEl = document.createElement("div");
      baseStageEl.className = "evo-stage";
      baseStageEl.appendChild(baseNameDiv);
      baseStageEl.appendChild(baseLbl);
      baseEl.appendChild(baseStageEl);
      evoLine.appendChild(baseEl);

      // Ramos
      const ramosRow = document.createElement("div");
      ramosRow.style.display = "flex";
      ramosRow.style.flexWrap = "wrap";
      ramosRow.style.gap = "10px";
      ramosRow.style.paddingLeft = "20px";
      ramosRow.style.borderLeft = "2px solid #2a2a3e";

      f.ramos.forEach(ramo => {
        const isCurrent = ramo.nome === f.nome;
        const ramoEl = document.createElement("div");
        ramoEl.className = "evo-stage";
        const arrowSpan = document.createElement("span");
        arrowSpan.style.fontSize = "0.65rem";
        arrowSpan.style.color = "#facc15";
        arrowSpan.style.marginBottom = "2px";
        arrowSpan.textContent = ramo.metodoEvolucao || "→";
        const nameDiv = document.createElement("div");
        nameDiv.className = "evo-name" + (isCurrent ? " current" : " clickable");
        nameDiv.textContent = ramo.nome;
        if (!isCurrent) {
          nameDiv.onclick = () => {
            renderCard(sessionFakemons[ramo.nome].fakemon, num);
            window.scrollTo({top:0,behavior:"smooth"});
          };
        }
        ramoEl.appendChild(arrowSpan);
        ramoEl.appendChild(nameDiv);
        ramosRow.appendChild(ramoEl);
      });
      evoLine.appendChild(ramosRow);

    } else {
      // Linear ou único
      evoLine.style.flexDirection = "row";
      evoLine.style.alignItems = "flex-start";
      const evo = f.evolucao || [];
      if (evo.length === 0) {
        evoLine.innerHTML = '<span style="color:var(--muted);font-size:0.85rem;">Sem linha de evolução.</span>';
      } else {
        evo.forEach((stage, idx) => {
          const isCurrent = stage.nome === f.nome;
          const stageLabel = evo.length===1 ? "Estágio Único" : idx===0 ? "Estágio 1" : idx===evo.length-1 ? `Estágio ${idx+1} (Final)` : `Estágio ${idx+1}`;
          if (idx > 0) {
            const arrBox = document.createElement("div");
            arrBox.style.cssText = "display:flex;flex-direction:column;align-items:center;padding-top:6px;gap:3px;";
            arrBox.innerHTML = `<span class="evo-arrow">→</span>${stage.metodoEvolucao ? `<span class="evo-method">${stage.metodoEvolucao}</span>` : ""}`;
            evoLine.appendChild(arrBox);
          }
          const el = document.createElement("div");
          el.className = "evo-stage";
          const nameDiv = document.createElement("div");
          nameDiv.className = "evo-name" + (isCurrent ? " current" : " clickable");
          nameDiv.textContent = stage.nome;
          nameDiv.title = stage.descricaoEstagio || "";
          if (!isCurrent) {
            nameDiv.onclick = () => {
              renderCard(sessionFakemons[stage.nome].fakemon, num);
              window.scrollTo({top:0,behavior:"smooth"});
            };
          }
          const labelDiv = document.createElement("div");
          labelDiv.className = "evo-label";
          labelDiv.textContent = stageLabel;
          el.appendChild(nameDiv);
          el.appendChild(labelDiv);
          evoLine.appendChild(el);
        });
      }
    }
    // Moves — resetar para aba Level Up
    document.querySelectorAll(".move-tab").forEach(t => t.classList.remove("active"));
    document.querySelector("[data-tab='level']").classList.add("active");
    renderMoves(f.moves || {}, "level");

    // Locais
    const locList = document.getElementById("locationList");
    locList.innerHTML = "";
    (f.locais || []).forEach(loc => {
      locList.innerHTML += `<div class="location-item">
        <div>
          <div class="location-name">📍 ${loc.nome}</div>
          <div class="location-meta">${loc.horario} · ${loc.raridade}</div>
        </div>
        <div class="location-rate">${loc.taxa}</div>
      </div>`;
    });
    if (!f.locais || f.locais.length===0) locList.innerHTML = '<span style="color:var(--muted);font-size:0.85rem;">Local desconhecido.</span>';

    document.getElementById("card").classList.add("visible");
  }

  function adicionarHistorico(f, num) {
    const chips = document.getElementById("historyChips");
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.style.cssText = "display: flex; align-items: center; gap: 6px; padding-right: 4px;";

    const textSpan = document.createElement("span");
    textSpan.textContent = `#${String(num).padStart(3,"0")} ${f.nome}`;
    textSpan.onclick = (e) => { 
      e.stopPropagation();
      renderCard(f, num); 
      window.scrollTo({top:0,behavior:"smooth"}); 
    };

    const delBtn = document.createElement("span");
    delBtn.innerHTML = "×";
    delBtn.style.cssText = "color: #ef4444; font-weight: bold; cursor: pointer; padding: 0 4px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: background 0.2s;";
    delBtn.title = "Excluir Fakemon";
    delBtn.onmouseover = () => delBtn.style.background = "rgba(239,68,68,0.2)";
    delBtn.onmouseout = () => delBtn.style.background = "transparent";

    delBtn.onclick = (e) => {
      e.stopPropagation();
      if (confirm(`Tem certeza que deseja excluir ${f.nome}?`)) {
        // Remover do localStorage
        if (typeof savedHistory !== "undefined") {
          savedHistory = savedHistory.filter(item => item.num !== num);
          localStorage.setItem("fakemon_history", JSON.stringify(savedHistory));
        }

        // Remover chip
        chip.remove();

        // Se for o Fakemon atual que está sendo mostrado, esconde o card ou mostra o último
        if (fakemonAtual && fakemonAtual.nome === f.nome) {
           if (savedHistory && savedHistory.length > 0) {
              const last = savedHistory[savedHistory.length - 1];
              let fakemonParaExibir = last.fakemon;
              // Pegar o estágio 1 do último
              if (fakemonParaExibir.evolucao && fakemonParaExibir.evolucao.length > 0) {
                  const stage1 = fakemonParaExibir.evolucao.find(s => s.estagio === 1) || fakemonParaExibir.evolucao[0];
                  if (stage1 && stage1.nome !== fakemonParaExibir.nome && sessionFakemons[stage1.nome]) {
                      fakemonParaExibir = sessionFakemons[stage1.nome].fakemon;
                  }
              }
              renderCard(fakemonParaExibir, last.num);
           } else {
              document.getElementById("card").classList.remove("visible");
              fakemonAtual = null;
           }
        }
      }
    };

    chip.appendChild(textSpan);
    chip.appendChild(delBtn);
    chips.insertBefore(chip, chips.firstChild);
  }

  function copiarFakemon() {
    if (!fakemonAtual) return;
    const f = fakemonAtual;
    const stats = Object.entries(f.statsBase||{}).map(([k,v])=>`${STAT_LABELS[k]}:${v}`).join(" | ");
    const evo = f.evolucao?.map((s,i)=>{
      const m = s.metodoEvolucao ? ` [${s.metodoEvolucao}]` : "";
      return `${s.nome}${m}`;
    }).join(" → ") || "—";
    const habs = f.habilidades?.map(h=>`${h.nome} (${h.tipo==="hidden"?"Hidden":"Normal"}): ${h.efeito}`).join("\n") || "—";
    const lvMoves = f.moves?.levelUp?.map(m=>`${m.nome} (Lv.${m.nivel})`).join(", ")||"—";
    const tmMoves = f.moves?.tm?.map(m=>`${m.nome} (${m.tm||"TM"})`).join(", ")||"—";
    const tutorMoves = f.moves?.tutor?.map(m=>m.nome).join(", ")||"—";
    const eggMoves = f.moves?.egg?.map(m=>m.nome).join(", ")||"—";
    const locais = f.locais?.map(l=>`${l.nome} [${l.taxa}]`).join(", ")||"—";
    const tipos = [f._tipo1,f._tipo2].filter(Boolean).join(" / ");
    const texto = `=== ${f.nome} ===\n${f.categoria}\nTipos: ${tipos}\n\nPokédex: ${f.descricao}\n\nHabilidades:\n${habs}\n\nStats: ${stats}\n\nEvolução: ${evo}\n\nLevel Up: ${lvMoves}\nTM/HM: ${tmMoves}\nTutor: ${tutorMoves}\nEgg: ${eggMoves}\n\nLocais: ${locais}`;
    navigator.clipboard.writeText(texto).then(()=>{
      const btn = document.querySelector(".copy-btn");
      btn.textContent="✅ Copiado!";
      setTimeout(()=>btn.textContent="📋 Copiar texto",2000);
    });
  }


function loadHistory() {
  try {
    const stored = localStorage.getItem("fakemon_history");
    if (!stored) return;
    const history = JSON.parse(stored);
    if (!Array.isArray(history)) return;
    savedHistory = history;
    history.forEach(item => {
      if (item.fakemon && item.num) {
        sessionFakemons[item.fakemon.nome] = { fakemon: item.fakemon, num: item.num };
        adicionarHistorico(item.fakemon, item.num);
        if (item.num > contador) contador = item.num;
      }
    });
  } catch(e) {
    console.warn("Erro ao carregar histórico:", e);
  }
}

function clearHistory() {
  if (!confirm("Limpar todo o histórico?")) return;
  savedHistory = [];
  sessionFakemons = {};
  localStorage.removeItem("fakemon_history");
  document.getElementById("historyChips").innerHTML = "";
  document.getElementById("card").classList.remove("visible");
  fakemonAtual = null;
}

document.addEventListener("DOMContentLoaded", () => {
    // Conectar botão limpar (já está no HTML)
    const btnClear = document.getElementById("btnClearHistory");
    if (btnClear) btnClear.onclick = clearHistory;

    // API Config: popular modelos e restaurar configurações
    const providerSelect = document.getElementById("apiProvider");
    const modelSelect = document.getElementById("apiModel");
    const apiKeyInput = document.getElementById("apiKey");

    function updateModels() {
    if (!providerSelect || !modelSelect) return;
    const provider = providerSelect.value || "gemini";
    const list = MODELS[provider] || MODELS["gemini"];
    modelSelect.innerHTML = "";
    list.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.name;
        modelSelect.appendChild(opt);
    });
    const savedModel = localStorage.getItem("fakemon_apiModel");
    if (savedModel && list.some(m => m.id === savedModel)) {
        modelSelect.value = savedModel;
    }
}

// 1. Restaura provider PRIMEIRO
if (providerSelect) {
    const savedProvider = localStorage.getItem("fakemon_apiProvider");
    if (savedProvider) providerSelect.value = savedProvider;
    providerSelect.addEventListener("change", () => {
        localStorage.setItem("fakemon_apiProvider", providerSelect.value);
        updateModels();
    });
}

// 2. SÓ AGORA popula o select com o provider correto
updateModels();

// 3. Restaura API Key
if (apiKeyInput) {
    const savedKey = localStorage.getItem("fakemon_apiKey");
    if (savedKey) apiKeyInput.value = savedKey;
    apiKeyInput.addEventListener("input", () => {
        localStorage.setItem("fakemon_apiKey", apiKeyInput.value.trim());
    });
}

// 4. Salva modelo ao mudar
if (modelSelect) {
    modelSelect.addEventListener("change", () => {
        localStorage.setItem("fakemon_apiModel", modelSelect.value);
    });
}

    if (typeof loadHistory === "function") {
        loadHistory();
    }
});
