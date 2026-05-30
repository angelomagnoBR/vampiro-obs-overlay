/*
  Vampiro OBS Overlay - Foundry VTT v13
  ------------------------------------
  Este módulo cria uma janela dentro do Foundry para você capturar no OBS.

  O overlay lê automaticamente:
  - Fome:       actor.system.hunger.value / actor.system.hunger.max
  - Vitalidade: actor.system.health.max / superficial / aggravated
  - Vontade:   actor.system.willpower.max / superficial / aggravated

  Como abrir:
  - Depois de ativar o módulo, atualize o Foundry com F5.
  - No console do navegador, você pode usar:
      game.vampiroOBS.open()
  - Também aparece um botão "OBS" nos controles da cena.

  Para ligar cada quadro a uma ficha:
  - Edite PLAYER_CONFIG abaixo.
  - actorName precisa ser igual ou parecido com o nome da ficha no Foundry.
  - aliases são os nomes que ficam alternando no quadro.
*/

const MODULE_ID = "vampiro-obs-overlay";

const PLAYER_CONFIG = [
  {
    etiqueta: "Jogador 01",
    actorName: "Velvet",
    aliases: ["DrunkDog", "Velvet"],
    fallback: {
      personagem: "Velvet",
      cla: "Caitiff",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 6,
      fomeTotal: 5,
      fomeAtual: 2
    }
  },
  {
    etiqueta: "Jogador 02",
    actorName: "Smith",
    aliases: ["Xaleh", "Smith"],
    fallback: {
      personagem: "Smith",
      cla: "Caitiff",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 4,
      fomeTotal: 5,
      fomeAtual: 1
    }
  },
  {
    etiqueta: "Jogador 03",
    actorName: "Alaster",
    aliases: ["Vinicius", "Alaster"],
    fallback: {
      personagem: "Alaster",
      cla: "Caitiff",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 5,
      fomeTotal: 5,
      fomeAtual: 1
    }
  },
  {
    etiqueta: "Jogador 04",
    actorName: "Valentine",
    aliases: ["Alisson", "Valentine"],
    fallback: {
      personagem: "Valentine",
      cla: "Caitiff",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 6,
      fomeTotal: 5,
      fomeAtual: 1
    }
  },
  {
    etiqueta: "Jogador 05",
    actorName: "Lennox",
    aliases: ["Victor", "Lennox"],
    fallback: {
      personagem: "Lennox",
      cla: "Caitiff",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 5,
      fomeTotal: 5,
      fomeAtual: 1
    }
  },
  {
    etiqueta: "Narrador",
    actorName: "",
    aliases: ["Angelo", "Narrador"],
    fallback: {
      personagem: "Narrador",
      cla: "ST",
      status: "Conduzindo",
      vitalidadeTotal: 0,
      vontadeTotal: 0,
      fomeTotal: 0,
      fomeAtual: 0
    }
  },

  /*
    EXTRAS PARA FUTURO
    Para ativar, copie um bloco abaixo e cole antes do fechamento final do array.
    Depois remova o comentário e edite actorName / aliases.

  {
    etiqueta: "Extra 01",
    actorName: "Nome da Ficha no Foundry",
    aliases: ["Nome Jogador", "Nome Personagem"],
    fallback: {
      personagem: "Personagem",
      cla: "Clã",
      status: "Normal",
      vitalidadeTotal: 5,
      vontadeTotal: 5,
      fomeTotal: 5,
      fomeAtual: 1
    }
  },
  */
];

const OVERLAY_SETTINGS = {
  tempoTrocaNomes: 9000,
  tempoFade: 900,
  colunas: 4
};

function getPropertySafe(object, path, fallback = undefined) {
  try {
    return foundry.utils.getProperty(object, path) ?? fallback;
  } catch (err) {
    return fallback;
  }
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function findActorByName(name) {
  if (!name) return null;

  const target = normalizeText(name);
  let actor = game.actors.find(a => normalizeText(a.name) === target);
  if (actor) return actor;

  actor = game.actors.find(a => normalizeText(a.name).includes(target) || target.includes(normalizeText(a.name)));
  return actor ?? null;
}

function getClanName(actor, fallback = "Caitiff") {
  if (!actor) return fallback;

  const clanItem = actor.items?.find(i => i.type === "clan");
  if (clanItem?.name) return clanItem.name;

  return fallback;
}

function getTrack(actor, basePath, fallbackTotal = 0) {
  if (!actor) {
    return {
      total: fallbackTotal,
      superficial: 0,
      aggravated: 0
    };
  }

  const total = Number(getPropertySafe(actor, `${basePath}.max`, fallbackTotal)) || 0;
  const superficial = Number(getPropertySafe(actor, `${basePath}.superficial`, 0)) || 0;
  const aggravated = Number(getPropertySafe(actor, `${basePath}.aggravated`, 0)) || 0;

  return { total, superficial, aggravated };
}

function getHunger(actor, fallbackAtual = 0, fallbackTotal = 5) {
  if (!actor) {
    return {
      atual: fallbackAtual,
      total: fallbackTotal
    };
  }

  return {
    atual: Number(getPropertySafe(actor, "system.hunger.value", fallbackAtual)) || 0,
    total: Number(getPropertySafe(actor, "system.hunger.max", fallbackTotal)) || 5
  };
}

function getPlayerData(config) {
  const actor = findActorByName(config.actorName);
  const fallback = config.fallback ?? {};

  const health = getTrack(actor, "system.health", fallback.vitalidadeTotal ?? 0);
  const willpower = getTrack(actor, "system.willpower", fallback.vontadeTotal ?? 0);
  const hunger = getHunger(actor, fallback.fomeAtual ?? 0, fallback.fomeTotal ?? 5);

  return {
    etiqueta: config.etiqueta,
    aliases: config.aliases?.length ? config.aliases : [actor?.name ?? fallback.personagem ?? "Sem Nome"],
    actorId: actor?.id ?? "",
    personagem: actor?.name ?? fallback.personagem ?? "Sem ficha",
    cla: getClanName(actor, fallback.cla ?? "Caitiff"),
    status: actor ? (fallback.status ?? "Normal") : "Sem ficha",
    vitalidadeTotal: health.total,
    vitalidadeSuperficial: health.superficial,
    vitalidadeAgravado: health.aggravated,
    vontadeTotal: willpower.total,
    vontadeSuperficial: willpower.superficial,
    vontadeAgravado: willpower.aggravated,
    fomeTotal: hunger.total,
    fomeAtual: hunger.atual
  };
}

function squareHTML(total, superficial, aggravated) {
  let html = "";
  const sup = Number(superficial) || 0;
  const agg = Number(aggravated) || 0;

  for (let i = 0; i < total; i++) {
    let cls = "square";
    if (i < agg) cls += " aggravated";
    else if (i < agg + sup) cls += " slash";
    html += `<span class="${cls}"></span>`;
  }

  return html;
}

function circlesHTML(total, atual) {
  let html = "";
  for (let i = 0; i < total; i++) {
    html += `<span class="circle ${i < atual ? "red" : ""}"></span>`;
  }
  return html;
}

class VampiroOBSOverlay extends Application {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "vampiro-obs-overlay-window",
      title: "Vampiro OBS Overlay",
      template: null,
      popOut: true,
      width: 1540,
      height: 660,
      resizable: true,
      classes: ["vampiro-obs-overlay-app"]
    });
  }

  getData() {
    return {
      players: PLAYER_CONFIG.map(getPlayerData)
    };
  }

  async _renderInner(data) {
    const players = data.players ?? [];
    const html = `
      <section class="vampiro-obs-root" style="--obs-cols: ${OVERLAY_SETTINGS.colunas};">
        <div class="players" id="vampiro-obs-players">
          ${players.map((p, index) => this._playerCard(p, index)).join("")}
        </div>
      </section>
    `;

    return $(html);
  }

  _playerCard(player, index) {
    const aliases = foundry.utils.escapeHTML(JSON.stringify(player.aliases));
    const noTracks =
      player.vitalidadeTotal <= 0 &&
      player.vontadeTotal <= 0 &&
      player.fomeTotal <= 0;

    return `
      <article class="player-card" data-actor-id="${player.actorId}" data-aliases='${aliases}'>
        <div class="player-inner">
          <div class="player-main">
            <div class="player-label">${foundry.utils.escapeHTML(player.etiqueta)}</div>
            <div class="player-name" id="player-name-${index}">${foundry.utils.escapeHTML(player.aliases[0])}</div>
          </div>

          ${noTracks ? "" : `
            <div class="v5-track">
              <div class="track-block">
                <div class="track-title">Vitalidade</div>
                <div class="squares">${squareHTML(player.vitalidadeTotal, player.vitalidadeSuperficial, player.vitalidadeAgravado)}</div>
              </div>

              <div class="track-block">
                <div class="track-title">Vontade</div>
                <div class="squares">${squareHTML(player.vontadeTotal, player.vontadeSuperficial, player.vontadeAgravado)}</div>
              </div>

              <div class="track-block">
                <div class="track-title">Fome</div>
                <div class="circles">${circlesHTML(player.fomeTotal, player.fomeAtual)}</div>
              </div>
            </div>
          `}

          <div class="player-extra">
            <div class="info-line">Pers.: <span class="info-value">${foundry.utils.escapeHTML(player.personagem)}</span></div>
            <div class="info-line">Clã: <span class="info-value">${foundry.utils.escapeHTML(player.cla)}</span></div>
            <div class="info-line">Status: <span class="info-value">${foundry.utils.escapeHTML(player.status)}</span></div>
          </div>
        </div>
      </article>
    `;
  }

  activateListeners(html) {
    super.activateListeners(html);
    this._startNameLoop(html);
  }

  _startNameLoop(html) {
    html.find(".player-card").each((index, el) => {
      const card = $(el);
      const nameEl = card.find(".player-name");
      let aliases = [];

      try {
        aliases = JSON.parse(card.attr("data-aliases") || "[]");
      } catch (err) {
        aliases = [];
      }

      if (!aliases || aliases.length <= 1) return;

      let current = 0;
      const intervalId = setInterval(() => {
        if (!document.body.contains(nameEl[0])) {
          clearInterval(intervalId);
          return;
        }

        nameEl.addClass("fade-out");

        setTimeout(() => {
          current = (current + 1) % aliases.length;
          nameEl.text(aliases[current]);
          nameEl.removeClass("fade-out");
        }, OVERLAY_SETTINGS.tempoFade);

      }, OVERLAY_SETTINGS.tempoTrocaNomes);
    });
  }
}

let overlayApp = null;
let refreshTimeout = null;

function openOverlay() {
  if (!overlayApp) overlayApp = new VampiroOBSOverlay();
  overlayApp.render(true);
  return overlayApp;
}

function refreshOverlay() {
  if (!overlayApp?.rendered) return;

  clearTimeout(refreshTimeout);
  refreshTimeout = setTimeout(() => {
    overlayApp.render(false);
  }, 150);
}

Hooks.once("ready", () => {
  game.vampiroOBS = {
    open: openOverlay,
    refresh: refreshOverlay,
    config: PLAYER_CONFIG
  };

  console.log("Vampiro OBS Overlay pronto. Use game.vampiroOBS.open() para abrir.");
});

Hooks.on("updateActor", (actor, changed) => {
  const watched = PLAYER_CONFIG.some(p => {
    const found = findActorByName(p.actorName);
    return found?.id === actor.id;
  });

  if (!watched) return;

  const relevant =
    foundry.utils.hasProperty(changed, "system.hunger") ||
    foundry.utils.hasProperty(changed, "system.health") ||
    foundry.utils.hasProperty(changed, "system.willpower") ||
    foundry.utils.hasProperty(changed, "items") ||
    foundry.utils.hasProperty(changed, "name");

  if (relevant) refreshOverlay();
});

Hooks.on("createItem", (item) => {
  if (item.parent?.documentName === "Actor") refreshOverlay();
});

Hooks.on("deleteItem", (item) => {
  if (item.parent?.documentName === "Actor") refreshOverlay();
});

Hooks.on("getSceneControlButtons", (controls) => {
  const tokenControls = controls.tokens ?? controls.find?.(c => c.name === "token" || c.name === "tokens");
  const tools = tokenControls?.tools;

  const button = {
    name: "vampiro-obs-overlay",
    title: "Abrir Overlay OBS",
    icon: "fas fa-tv",
    button: true,
    onClick: () => openOverlay()
  };

  if (Array.isArray(tools)) {
    tools.push(button);
  } else if (tools && typeof tools === "object") {
    tools["vampiro-obs-overlay"] = button;
  }
});
