// Controlador principal FutbolDeOro: Web Audio, SVG Escudos/Cartas, 4 Minijuegos Diarios + Infinito, Ko-fi ORO2026

window.App = {
  muted: false,
  audioCtx: null,
  infiniteMode: false,

  isLegend() {
    return localStorage.getItem("futboldeoro_leyenda") === "1";
  },

  init() {
    this.populateClubSelectors();
    this.initAudio();
    this.initTrayectoria();
    this.initOnce();
    this.initGrid();
    this.initHigherLower();
    if (window.PenaltisGame) window.PenaltisGame.init();
    window.CareerEngine.init();
    this.updateLegendUI();
  },

  initAudio() {
    const btn = document.getElementById("muteBtn");
    btn.onclick = () => {
      this.muted = !this.muted;
      btn.textContent = this.muted ? "🔇 Silenciado" : "🔊 Sonido ON";
    };
  },

  playSound(type) {
    if (this.muted) return;
    try {
      const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      this.audioCtx = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      if (type === "whistle") {
        osc.type = "sine"; osc.frequency.setValueAtTime(2450, now);
        osc.frequency.setValueAtTime(2650, now + 0.08);
        gain.gain.setValueAtTime(0.08, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.22);
      } else if (type === "chime") {
        osc.type = "triangle"; osc.frequency.setValueAtTime(523, now); osc.frequency.setValueAtTime(659, now + 0.1);
        gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now); osc.stop(now + 0.28);
      } else if (type === "error") {
        osc.type = "sawtooth"; osc.frequency.setValueAtTime(160, now);
        gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now); osc.stop(now + 0.25);
      } else if (type === "fanfare") {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const o = ctx.createOscillator(); const g = ctx.createGain();
          o.connect(g); g.connect(ctx.destination);
          o.type = "triangle"; o.frequency.setValueAtTime(freq, now + i * 0.09);
          g.gain.setValueAtTime(0.09, now + i * 0.09); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.35);
          o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.35);
        });
      }
    } catch {}
  },

  daySeed() {
    const d = new Date().toISOString().slice(0, 10);
    let h = 0;
    for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0;
    return h;
  },

  clubSvg(cid, size = 42) {
    const c = window.CLUBS[cid] || { c1: "#1E293B", c2: "#F59E0B", txt: "#FFF", pat: "solid" };
    let inner = `<rect x="4" y="4" width="56" height="64" rx="14" fill="${c.c1}" />`;
    if (c.pat === "stripes_v") inner += `<rect x="18" y="4" width="10" height="64" fill="${c.c2}"/><rect x="38" y="4" width="10" height="64" fill="${c.c2}"/>`;
    else if (c.pat === "stripes_h") inner += `<rect x="4" y="24" width="56" height="14" fill="${c.c2}"/><rect x="4" y="48" width="56" height="10" fill="${c.c2}"/>`;
    else if (c.pat === "sash") inner += `<polygon points="4,56 50,4 60,4 60,16 14,68 4,68" fill="${c.c2}"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 72" style="flex-shrink:0;">
      <defs><clipPath id="cp_${cid}_${size}"><path d="M8,6 H56 V40 C56,56 32,68 32,68 C32,68 8,56 8,40 Z"/></clipPath></defs>
      <g clip-path="url(#cp_${cid}_${size})">${inner}</g>
      <path d="M8,6 H56 V40 C56,56 32,68 32,68 C32,68 8,56 8,40 Z" fill="none" stroke="#F59E0B" stroke-width="3"/>
      <text x="32" y="42" text-anchor="middle" font-family="Oswald,sans-serif" font-size="14" font-weight="700" fill="${c.txt}" stroke="#000" stroke-width="0.6">${cid}</text>
    </svg>`;
  },

  playerCardHtml(pl) {
    const tier = pl.ovr >= 92 ? "icon" : (pl.ovr >= 82 ? "" : (pl.ovr >= 75 ? "silver" : "bronze"));
    return `
      <div class="fut-card ${tier}">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div><div class="fut-ovr">${pl.ovr}</div><div class="fut-pos">${pl.pos}</div></div>
          <div style="font-size:1.6rem;">${pl.flag}</div>
        </div>
        <div class="fut-name" title="${pl.name}">${pl.name}</div>
        <div style="font-size:0.74rem;color:var(--gold-light);">${pl.nick}</div>
        <div class="fut-stats stat-font">
          <span>⚽ ${pl.goals} G</span>
          <span>🏆 ${pl.titles} T</span>
        </div>
      </div>`;
  },

  navMobile(section, btn) {
    document.querySelectorAll(".bnav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    if (section === "retos") {
      this.switchMainTab("viewMini", document.querySelectorAll(".nav-tabs .tab-btn")[0]);
      this.switchMiniTab("miniTray", document.getElementById("subBtnTray"));
    } else if (section === "oncegrid") {
      this.switchMainTab("viewMini", document.querySelectorAll(".nav-tabs .tab-btn")[0]);
      this.switchMiniTab("miniOnce", document.getElementById("subBtnOnce"));
    } else if (section === "higher") {
      this.switchMainTab("viewMini", document.querySelectorAll(".nav-tabs .tab-btn")[0]);
      this.switchMiniTab("miniHL", document.getElementById("subBtnHL"));
    } else if (section === "penaltis") {
      this.switchMainTab("viewMini", document.querySelectorAll(".nav-tabs .tab-btn")[0]);
      this.switchMiniTab("miniPen", document.getElementById("subBtnPen"));
    } else if (section === "carrera") {
      this.switchMainTab("viewManager", document.querySelectorAll(".nav-tabs .tab-btn")[2]);
    } else if (section === "ranking") {
      this.switchMainTab("viewRank", document.querySelectorAll(".nav-tabs .tab-btn")[4]);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  switchMainTab(tabId, btn) {
    document.querySelectorAll(".main-view").forEach(el => el.classList.add("hidden"));
    document.getElementById(tabId).classList.remove("hidden");
    document.querySelectorAll(".nav-tabs .tab-btn").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
  },

  switchMiniTab(id, btn) {
    document.querySelectorAll(".mini-view").forEach(el => el.classList.add("hidden"));
    document.getElementById(id).classList.remove("hidden");
    document.querySelectorAll(".subtabs .tab-btn").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
  },

  toggleInfinite() {
    if (!this.isLegend()) {
      this.openLegendModal();
      return;
    }
    this.infiniteMode = !this.infiniteMode;
    document.getElementById("infToggleBtn").textContent = this.infiniteMode ? "♾️ Modo Infinito: ACTIVO" : "📅 Modo Diario (Activar Infinito)";
    this.initTrayectoria(true);
    this.initOnce(true);
    this.initGrid(true);
    this.initHigherLower();
  },

  // 1. TRAYECTORIA OCULTA
  initTrayectoria(random = false) {
    const idx = random ? Math.floor(Math.random() * window.PLAYERS.length) : this.daySeed() % window.PLAYERS.length;
    this.tray = { target: window.PLAYERS[idx], step: 1, hints: 0, done: false, log: [] };
    this.renderTrayectoria();
  },

  renderTrayectoria() {
    const t = this.tray;
    const clubs = t.target.clubs;
    const rows = clubs.map((c, i) => {
      if (i < t.step || t.done) {
        return `<div class="tray-chip">
          ${this.clubSvg(c.c, 28)} <div><b>${window.CLUBS[c.c]?.name || c.c}</b> <span style="color:var(--gold);">(${c.f}-${c.t})</span></div>
        </div>`;
      }
      return `<div class="tray-chip locked">🔒 Club #${i + 1}</div>`;
    }).join("");
    document.getElementById("trayClubs").innerHTML = rows;
    document.getElementById("trayHints").innerHTML =
      (t.hints >= 1 ? `<span class="tag">País: ${t.target.flag} ${t.target.nat}</span> ` : "") +
      (t.hints >= 2 ? `<span class="tag">Posición: ${t.target.pos}</span>` : "");
    document.getElementById("trayResult").innerHTML = t.done ? this.playerCardHtml(t.target) : "";
  },

  autocomplete(inputId, listId, onSelect) {
    const q = document.getElementById(inputId).value.toLowerCase().trim();
    const list = document.getElementById(listId);
    if (q.length < 2) { list.innerHTML = ""; return; }
    const matches = window.PLAYERS.filter(p => (p.name + " " + p.nick).toLowerCase().includes(q)).slice(0, 7);
    list.innerHTML = matches.map(p => `<div class="ac-item" onclick="${onSelect}('${p.id}')"><span>${p.flag} <b>${p.name}</b> <small style="color:var(--muted);">(${p.pos})</small></span><span style="color:var(--gold);">${p.ovr}</span></div>`).join("");
  },

  guessTrayectoria(pid) {
    const t = this.tray;
    if (t.done) return;
    document.getElementById("traySearch").value = "";
    document.getElementById("trayAc").innerHTML = "";
    if (pid === t.target.id) {
      t.done = true; t.log.push("🟩");
      this.playSound("fanfare");
    } else {
      t.log.push("🟥");
      if (t.step < t.target.clubs.length) t.step++;
      else t.done = true;
      this.playSound("error");
    }
    this.renderTrayectoria();
  },

  extraHintTray() {
    if (this.tray.hints < 2) { this.tray.hints++; this.tray.log.push("🟨"); this.renderTrayectoria(); }
  },

  copyShare(emojis, gameName) {
    const dayNum = Math.floor((Date.now() - new Date("2026-01-01").getTime()) / 86400000);
    const txt = `FutbolDeOro #${dayNum} (${gameName})\n${emojis.join("")}\nJuega gratis en futboldeoro.es`;
    navigator.clipboard?.writeText(txt);
    alert("Resultado copiado para WhatsApp:\n\n" + txt);
  },

  // 2. ONCE INICIAL HISTÓRICO
  initOnce(random = false) {
    const idx = random ? Math.floor(Math.random() * window.LINEUPS_20.length) : this.daySeed() % window.LINEUPS_20.length;
    this.once = { lineup: window.LINEUPS_20[idx], solved: new Set(), emojis: [] };
    this.renderOnce();
  },

  renderOnce() {
    const o = this.once;
    document.getElementById("onceTitle").textContent = `${o.lineup.title} · ${o.lineup.form} (${o.solved.size}/11)`;
    const nodes = o.lineup.players.map((pl, idx) => {
      const ok = o.solved.has(idx);
      return `<div class="pitch-node ${ok ? "solved" : ""}" style="left:${pl.x}%;top:${pl.y}%;" onclick="App.focusOnceSearch('${pl.p}', '${pl.f}')">
        <div>${pl.f} <b>${pl.p}</b></div>
        <div style="font-size:0.68rem;color:${ok ? "#6EE7B7" : "#FCD34D"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ok ? pl.n : "???"}</div>
      </div>`;
    }).join("");
    document.getElementById("onceNodes").innerHTML = nodes;
  },

  focusOnceSearch(pos, flag) {
    const lbl = document.getElementById("onceHintLabel");
    if (lbl) lbl.textContent = `Buscando titular ${flag} (${pos}):`;
    const box = document.getElementById("onceSearchBox");
    const inp = document.getElementById("onceSearch");
    if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
    if (inp) setTimeout(() => inp.focus(), 200);
  },

  guessOnce(pid) {
    const pl = window.PLAYERS.find(x => x.id === pid);
    document.getElementById("onceSearch").value = "";
    document.getElementById("onceAc").innerHTML = "";
    if (!pl) return;
    const idx = this.once.lineup.players.findIndex(x => x.n.toLowerCase() === pl.name.toLowerCase());
    if (idx >= 0 && !this.once.solved.has(idx)) {
      this.once.solved.add(idx);
      this.once.emojis.push("🟩");
      this.playSound(this.once.solved.size === 11 ? "fanfare" : "chime");
    } else {
      this.once.emojis.push("🟥");
      this.playSound("error");
    }
    this.renderOnce();
  },

  // 3. GRID 3x3
  initGrid(random = false) {
    const rowSets = [
      [{ type: "club", id: "RMA", label: "Real Madrid" }, { type: "club", id: "FCB", label: "FC Barcelona" }, { type: "club", id: "INT", label: "Inter de Milán" }],
      [{ type: "club", id: "BOC", label: "Boca Juniors" }, { type: "club", id: "RIV", label: "River Plate" }, { type: "club", id: "MIL", label: "AC Milan" }]
    ];
    const colSets = [
      [{ type: "tag", id: "campeon_mundial", label: "🏆 Campeón Mundial" }, { type: "tag", id: "campeon_champions", label: "⭐ Campeón Champions" }, { type: "nat", id: "Argentina", label: "🇦🇷 Argentina" }],
      [{ type: "tag", id: "balon_de_oro", label: "🥇 Balón de Oro" }, { type: "tag", id: "jugo_europa_y_america", label: "🌍 Europa + América" }, { type: "nat", id: "Brasil", label: "🇧🇷 Brasil" }]
    ];
    const rIdx = random ? Math.floor(Math.random() * rowSets.length) : this.daySeed() % rowSets.length;
    const cIdx = random ? Math.floor(Math.random() * colSets.length) : (this.daySeed() + 1) % colSets.length;
    this.grid = { rows: rowSets[rIdx], cols: colSets[cIdx], cells: Array(9).fill(null), activeCell: null };
    this.renderGrid();
  },

  renderGrid() {
    const g = this.grid;
    let html = `<div class="tic-header">FUTBOL<br>GRID 3x3</div>`;
    g.cols.forEach(c => { html += `<div class="tic-header">${c.label}</div>`; });
    for (let r = 0; r < 3; r++) {
      html += `<div class="tic-header">${this.clubSvg(g.rows[r].id, 34)}<span>${g.rows[r].label}</span></div>`;
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        const val = g.cells[i];
        html += val
          ? `<div class="tic-cell filled"><div>${val.flag} <b>${val.name}</b></div><small style="color:var(--gold);">Rareza ${val.rarity}%</small></div>`
          : `<div class="tic-cell" onclick="App.openGridPick(${i})"><span style="color:var(--muted);font-size:0.8rem;">+ Elegir</span></div>`;
      }
    }
    document.getElementById("ticGrid").innerHTML = html;
  },

  openGridPick(idx) {
    this.grid.activeCell = idx;
    const r = Math.floor(idx / 3), c = idx % 3;
    document.getElementById("gridPrompt").textContent = `Elige jugador para: ${this.grid.rows[r].label} + ${this.grid.cols[c].label}`;
    const picker = document.getElementById("gridPicker");
    picker.classList.remove("hidden");
    picker.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => document.getElementById("gridSearch")?.focus(), 200);
  },

  pickGridPlayer(pid) {
    const idx = this.grid.activeCell;
    const pl = window.PLAYERS.find(x => x.id === pid);
    document.getElementById("gridSearch").value = "";
    document.getElementById("gridAc").innerHTML = "";
    if (!pl || idx === null) return;
    if (this.grid.cells.some(x => x && x.id === pid)) { alert("No puedes repetir futbolista en el Grid."); return; }

    const row = this.grid.rows[Math.floor(idx / 3)];
    const col = this.grid.cols[idx % 3];
    const matchRow = pl.clubs.some(cl => cl.c === row.id);
    const matchCol = col.type === "nat" ? pl.nat === col.id : pl.tags.includes(col.id);

    if (matchRow && matchCol) {
      const rarity = Math.max(2, Math.min(45, 100 - pl.ovr));
      this.grid.cells[idx] = { id: pl.id, name: pl.name, flag: pl.flag, rarity };
      document.getElementById("gridPicker").classList.add("hidden");
      this.playSound("chime");
    } else {
      this.playSound("error");
      alert(`${pl.name} no cumple ambos criterios (${row.label} + ${col.label}).`);
    }
    this.renderGrid();
  },

  // 4. HIGHER OR LOWER
  initHigherLower() {
    this.hl = {
      mode: document.getElementById("hlMode")?.value || "goals",
      streak: 0,
      best: parseInt(localStorage.getItem("futboldeoro_hl_best") || "0", 10),
      a: window.PLAYERS[Math.floor(Math.random() * 45)],
      b: window.PLAYERS[45 + Math.floor(Math.random() * 45)]
    };
    this.renderHL(false);
  },

  renderHL(revealB) {
    const h = this.hl;
    const metric = h.mode === "goals" ? "Goles Oficiales" : "Títulos Oficiales";
    const valA = h.mode === "goals" ? h.a.goals : h.a.titles;
    const valB = h.mode === "goals" ? h.b.goals : h.b.titles;
    document.getElementById("hlStats").textContent = `Racha actual: ${h.streak} · Récord histórico: ${h.best}`;
    document.getElementById("hlArena").innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
        ${this.playerCardHtml(h.a)}
        <div class="oswald" style="font-size:1.45rem;color:var(--gold);">${valA} ${metric}</div>
      </div>
      <div class="vs-circle">VS</div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
        ${this.playerCardHtml(h.b)}
        <div id="hlBVal" class="oswald" style="font-size:1.45rem;color:var(--green);">${revealB ? valB + " " + metric : "??? " + metric}</div>
      </div>`;
  },

  guessHL(choice) {
    const h = this.hl;
    const valA = h.mode === "goals" ? h.a.goals : h.a.titles;
    const valB = h.mode === "goals" ? h.b.goals : h.b.titles;
    const ok = (choice === "more" && valB >= valA) || (choice === "less" && valB <= valA);
    this.renderHL(true);
    setTimeout(() => {
      if (ok) {
        h.streak++;
        if (h.streak > h.best) {
          h.best = h.streak;
          localStorage.setItem("futboldeoro_hl_best", String(h.best));
        }
        this.playSound("chime");
        h.a = h.b;
        h.b = window.PLAYERS[Math.floor(Math.random() * window.PLAYERS.length)];
        this.renderHL(false);
      } else {
        this.playSound("error");
        alert(`Fallaste (${h.b.name} tiene ${valB}). Racha final: ${h.streak}`);
        this.initHigherLower();
      }
    }, 850);
  },

  populateClubSelectors() {
    const mgrSel = document.getElementById("mgrClub");
    const plrSel = document.getElementById("plrClub");
    mgrSel.innerHTML = Object.entries(window.CLUBS).map(([id, c]) =>
      `<option value="${id}">${c.name} (${c.league}) ${c.elite ? "👑" : ""}</option>`
    ).join("");
    const starterClubs = ["SBA", "RAY", "ARGJ", "SAN", "BVB", "UNI", "ALI", "SCR"];
    plrSel.innerHTML = starterClubs.map(id => `<option value="${id}">${window.CLUBS[id].name} (${window.CLUBS[id].league})</option>`).join("");
  },

  openLegendModal() { document.getElementById("legendModal").style.display = "flex"; },
  closeLegendModal() { document.getElementById("legendModal").style.display = "none"; },

  verifyLegendCode() {
    const code = document.getElementById("legendCodeIn").value.trim().toUpperCase();
    if (code !== "ORO2026") {
      document.getElementById("legendErr").style.display = "block";
      this.playSound("error");
      return;
    }
    localStorage.setItem("futboldeoro_leyenda", "1");
    document.getElementById("legendErr").style.display = "none";
    this.playSound("fanfare");
    this.closeLegendModal();
    this.updateLegendUI();
    window.CareerEngine.renderRankings();
    alert("👑 ¡Pase Vitalicio LEYENDA activado! Modo Infinito, Clubes Élite y Escudo Dorado desbloqueados.");
  },

  updateLegendUI() {
    const btn = document.getElementById("legendTopBtn");
    if (this.isLegend()) {
      btn.textContent = "👑 LEYENDA ACTIVA";
      btn.classList.add("btn-gold");
    }
  }
};

window.addEventListener("DOMContentLoaded", () => window.App.init());
