// career_pro.js — Football Manager Ágil (3 Slots, 2 Divisiones, 4 Pestañas, Simulador 2D + Web Audio)
(function () {
  const SAVE_KEY = "futboldeoro_manager_save_v1";
  const FORMATIONS = {
    "4-3-3": { POR: 1, DEF: 4, MED: 3, DEL: 3 },
    "4-4-2": { POR: 1, DEF: 4, MED: 4, DEL: 2 },
    "3-5-2": { POR: 1, DEF: 3, MED: 5, DEL: 2 },
    "4-2-3-1": { POR: 1, DEF: 4, MED: 5, DEL: 1 }
  };

  let state = {
    activeSlot: "slot1",
    slots: { slot1: null, slot2: null, slot3: null }
  };

  let activeTab = "tactica";
  let selectedPlayerId = null;
  let marketFilterPos = "ALL";
  let sim = null; // Live match state

  // --- Web Audio API SFX (respetando #muteBtn) ---
  let audioCtx = null;
  function isMuted() {
    const btn = document.getElementById("muteBtn");
    return btn && btn.textContent.includes("🔇");
  }
  function playTone(freq, dur, type = "sine", vol = 0.12) {
    if (isMuted()) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }
  function sfxWhistle() { playTone(2600, 0.18, "triangle", 0.1); setTimeout(() => playTone(2800, 0.22, "triangle", 0.1), 190); }
  function sfxGoal() { playTone(440, 0.12, "square", 0.12); setTimeout(() => playTone(554, 0.12, "square", 0.12), 120); setTimeout(() => playTone(659, 0.35, "square", 0.14), 240); }
  function sfxPost() { playTone(180, 0.25, "sawtooth", 0.14); }

  // --- Storage ---
  function loadStorage() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.slots) state = parsed;
      }
    } catch {}
  }
  function saveStorage() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {}
  }

  function currentSave() {
    return state.slots[state.activeSlot];
  }

  // --- Schedule & Table ---
  function buildSchedule(teamIds) {
    const n = teamIds.length;
    const arr = [...teamIds];
    const rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const matches = [];
      for (let i = 0; i < n / 2; i++) {
        const h = arr[i];
        const a = arr[n - 1 - i];
        matches.push(r % 2 === 0 ? { h, a } : { h: a, a: h });
      }
      rounds.push(matches);
      arr.splice(1, 0, arr.pop());
    }
    // Second leg
    const secondLeg = rounds.map(ms => ms.map(m => ({ h: m.a, a: m.h })));
    return rounds.concat(secondLeg);
  }

  function initStandings(teams) {
    const map = {};
    teams.forEach(t => {
      map[t.id] = { id: t.id, name: t.name, short: t.short, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 };
    });
    return map;
  }

  function autoLineup(team, formation) {
    const req = FORMATIONS[formation] || FORMATIONS["4-3-3"];
    const sorted = [...team.squad].sort((a, b) => b.ovr - a.ovr);
    const xi = [];
    const used = new Set();
    ["POR", "DEF", "MED", "DEL"].forEach(pos => {
      const need = req[pos];
      const candidates = sorted.filter(p => p.pos === pos && !used.has(p.id)).slice(0, need);
      candidates.forEach(p => { xi.push(p.id); used.add(p.id); });
    });
    while (xi.length < 11 && sorted.length > xi.length) {
      const next = sorted.find(p => !used.has(p.id));
      if (!next) break;
      xi.push(next.id);
      used.add(next.id);
    }
    return xi;
  }

  function createNewCareer() {
    const mgrName = (document.getElementById("mgrUser")?.value || "").trim() || "Míster";
    const clubId = document.getElementById("mgrClubSelect")?.value || "rma";
    const world = window.CareerDB.buildInitialWorld();
    const div1 = world.teams.filter(t => t.division === 1);
    const div2 = world.teams.filter(t => t.division === 2);
    const myTeam = world.teams.find(t => t.id === clubId) || div1[0];

    const save = {
      manager: mgrName,
      season: 1,
      matchday: 0,
      teamId: myTeam.id,
      formation: "4-3-3",
      mentality: "Equilibrada",
      pressing: "Media",
      style: "Posesión",
      lineup: autoLineup(myTeam, "4-3-3"),
      youthGeneratedSeason: 0,
      finances: { lastIncome: 0, totalTickets: 0, totalSponsors: 0 },
      teams: world.teams,
      market: world.market,
      schedules: {
        1: buildSchedule(div1.map(t => t.id)),
        2: buildSchedule(div2.map(t => t.id))
      },
      standings: {
        1: initStandings(div1),
        2: initStandings(div2)
      }
    };
    state.slots[state.activeSlot] = save;
    saveStorage();
    render();
  }

  function getTeam(save, id) {
    return save.teams.find(t => t.id === id);
  }

  function calcTeamRating(save, team) {
    if (team.id === save.teamId) {
      const req = FORMATIONS[save.formation];
      const xi = save.lineup.map(id => team.squad.find(p => p.id === id)).filter(Boolean);
      if (!xi.length) return 65;
      let total = 0;
      const counts = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
      xi.forEach(p => {
        let eff = p.ovr * (0.7 + 0.3 * (p.fitness / 100));
        if (counts[p.pos] < req[p.pos]) {
          counts[p.pos]++;
        } else {
          eff *= 0.85; // Penalización fuera de posición
        }
        total += eff;
      });
      return Math.round(total / xi.length);
    }
    const top11 = [...team.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
  }

  // --- Export / Import ---
  function exportSave() {
    const save = currentSave();
    if (!save) return alert("No hay partida activa en este slot.");
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `futboldeoro_${state.activeSlot}_T${save.season}_J${save.matchday}.json`;
    a.click();
  }

  function importSave(input) {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed.teams || !parsed.teamId) throw new Error("Formato inválido");
        state.slots[state.activeSlot] = parsed;
        saveStorage();
        render();
        alert("Partida importada correctamente en " + state.activeSlot.toUpperCase());
      } catch {
        alert("El archivo JSON no es una partida válida de FutbolDeOro.");
      }
    };
    reader.readAsText(file);
  }

  // --- Live 2D Match Simulator ---
  function startNextMatchday() {
    const save = currentSave();
    if (!save) return;
    const myTeam = getTeam(save, save.teamId);
    const sched = save.schedules[myTeam.division];
    if (save.matchday >= sched.length) {
      endSeason(save);
      return;
    }

    const round = sched[save.matchday];
    const myMatch = round.find(m => m.h === myTeam.id || m.a === myTeam.id);
    const homeTeam = getTeam(save, myMatch.h);
    const awayTeam = getTeam(save, myMatch.a);

    sim = {
      minute: 0,
      paused: false,
      speed: 1,
      subsUsed: 0,
      home: homeTeam,
      away: awayTeam,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeXG: 0,
      awayXG: 0,
      homePoss: 50,
      ballX: 0.5,
      ballY: 0.5,
      events: [`⏱️ 0' ¡Comienza el partido entre ${homeTeam.name} y ${awayTeam.name}!`],
      timer: null,
      round
    };

    sfxWhistle();
    renderSimModal();
    runSimLoop();
  }

  function runSimLoop() {
    if (!sim) return;
    clearInterval(sim.timer);
    const intervalMs = sim.speed === 4 ? 75 : sim.speed === 2 ? 150 : 300;
    sim.timer = setInterval(() => {
      if (sim.paused) return;
      sim.minute += 1;

      const save = currentSave();
      let hPow = calcTeamRating(save, sim.home) + 2; // factor campo
      let aPow = calcTeamRating(save, sim.away);

      if (sim.home.id === save.teamId) {
        if (save.mentality === "Ofensiva") hPow += 3;
        if (save.mentality === "Defensiva") hPow -= 2;
      } else if (sim.away.id === save.teamId) {
        if (save.mentality === "Ofensiva") aPow += 3;
        if (save.mentality === "Defensiva") aPow -= 2;
      }

      const hShare = hPow / (hPow + aPow);
      sim.homePoss = Math.round(hShare * 100);

      // Ball movement
      sim.ballX = Math.max(0.08, Math.min(0.92, sim.ballX + (Math.random() - (1 - hShare)) * 0.25));
      sim.ballY = Math.max(0.12, Math.min(0.88, 0.5 + (Math.random() - 0.5) * 0.65));

      // Chance generation
      const chanceRoll = Math.random();
      if (chanceRoll < 0.16) {
        const isHome = Math.random() < hShare;
        const att = isHome ? sim.home : sim.away;
        const xg = Number((0.08 + Math.random() * 0.35).toFixed(2));
        if (isHome) { sim.homeShots++; sim.homeXG = Number((sim.homeXG + xg).toFixed(2)); sim.ballX = 0.9; }
        else { sim.awayShots++; sim.awayXG = Number((sim.awayXG + xg).toFixed(2)); sim.ballX = 0.1; }

        const goalRoll = Math.random();
        if (goalRoll < xg * 0.85) {
          if (isHome) sim.homeGoals++; else sim.awayGoals++;
          const scorers = att.squad.filter(p => p.pos === "DEL" || p.pos === "MED");
          const scorer = scorers[Math.floor(Math.random() * scorers.length)] || att.squad[0];
          scorer.goals = (scorer.goals || 0) + 1;
          sim.events.unshift(`⚽ ${sim.minute}' ¡GOOOL de ${att.short}! Marca ${scorer.name}`);
          sfxGoal();
        } else if (goalRoll < xg * 1.15) {
          sim.events.unshift(`🪵 ${sim.minute}' ¡Al palo ${att.short}! Se salva el rival.`);
          sfxPost();
        }
      }

      drawSimCanvas();
      updateSimUI();

      if (sim.minute >= 90) {
        clearInterval(sim.timer);
        sfxWhistle();
        sim.events.unshift(`🏁 90' Final del partido: ${sim.home.short} ${sim.homeGoals} - ${sim.awayGoals} ${sim.away.short}`);
        finishMatchday();
      }
    }, intervalMs);
  }

  function finishMatchday() {
    const save = currentSave();
    const myTeam = getTeam(save, save.teamId);

    // Record my match & simulate other matches in both divisions
    [1, 2].forEach(div => {
      const round = save.schedules[div][save.matchday];
      if (!round) return;
      round.forEach(m => {
        let hg, ag;
        if (m.h === sim.home.id && m.a === sim.away.id) {
          hg = sim.homeGoals; ag = sim.awayGoals;
        } else {
          const ht = getTeam(save, m.h);
          const at = getTeam(save, m.a);
          const diff = (calcTeamRating(save, ht) + 2 - calcTeamRating(save, at)) / 10;
          hg = Math.max(0, Math.round(Math.random() * 2.3 + diff * 0.4));
          ag = Math.max(0, Math.round(Math.random() * 2.0 - diff * 0.3));
        }
        const stH = save.standings[div][m.h];
        const stA = save.standings[div][m.a];
        stH.pj++; stA.pj++;
        stH.gf += hg; stH.gc += ag;
        stA.gf += ag; stA.gc += hg;
        if (hg > ag) { stH.pg++; stH.pts += 3; stA.pp++; }
        else if (hg < ag) { stA.pg++; stA.pts += 3; stH.pp++; }
        else { stH.pe++; stA.pe++; stH.pts++; stA.pts++; }
      });
    });

    // Fitness & ticket income
    myTeam.squad.forEach(p => {
      if (save.lineup.includes(p.id)) p.fitness = Math.max(55, p.fitness - 7);
      else p.fitness = Math.min(100, p.fitness + 10);
    });

    if (sim.home.id === myTeam.id) {
      const income = Number((0.4 + myTeam.stadiumLevel * 0.35).toFixed(2));
      myTeam.budget = Number((myTeam.budget + income).toFixed(2));
      save.finances.lastIncome = income;
      save.finances.totalTickets = Number((save.finances.totalTickets + income).toFixed(2));
    }

    save.matchday += 1;
    saveStorage();
    updateSimUI(true);
  }

  function closeSimModal() {
    if (sim && sim.timer) clearInterval(sim.timer);
    sim = null;
    const modal = document.getElementById("careerSimModal");
    if (modal) modal.remove();
    render();
  }

  function endSeason(save) {
    // Ascensos y descensos (3 últimos de 1ª bajan, 3 primeros de 2ª suben)
    const sortTable = div => Object.values(save.standings[div]).sort((a, b) => (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)));
    const t1 = sortTable(1);
    const t2 = sortTable(2);
    const relegated = t1.slice(-3).map(x => x.id);
    const promoted = t2.slice(0, 3).map(x => x.id);

    save.teams.forEach(t => {
      if (relegated.includes(t.id)) t.division = 2;
      else if (promoted.includes(t.id)) t.division = 1;
      // Youth development
      t.squad.forEach(p => {
        p.age += 1;
        p.goals = 0; p.assists = 0; p.fitness = 100;
        if (p.age <= 23 && p.ovr < p.pot) {
          const boost = t.id === save.teamId ? Math.min(3, t.trainingLevel) : 1;
          p.ovr = Math.min(p.pot, p.ovr + boost);
        }
      });
    });

    const div1 = save.teams.filter(t => t.division === 1);
    const div2 = save.teams.filter(t => t.division === 2);
    save.season += 1;
    save.matchday = 0;
    save.schedules = { 1: buildSchedule(div1.map(t => t.id)), 2: buildSchedule(div2.map(t => t.id)) };
    save.standings = { 1: initStandings(div1), 2: initStandings(div2) };
    saveStorage();
    alert(`¡Fin de temporada! Campeón 1ª: ${t1[0].name}. Ascendieron: ${t2.slice(0, 3).map(x => x.name).join(", ")}.`);
    render();
  }

  // --- Sim Canvas & UI ---
  function drawSimCanvas() {
    const c = document.getElementById("simCanvas");
    if (!c || !sim) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    ctx.fillStyle = "#0b5d2a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.beginPath(); ctx.moveTo(w / 2, 10); ctx.lineTo(w / 2, h - 10); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(10, h / 2 - 40, 36, 80);
    ctx.strokeRect(w - 46, h / 2 - 40, 36, 80);

    // Ball
    const bx = 10 + sim.ballX * (w - 20);
    const by = 10 + sim.ballY * (h - 20);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#000"; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function updateSimUI(finished = false) {
    const scoreEl = document.getElementById("simScore");
    const statsEl = document.getElementById("simStats");
    const logEl = document.getElementById("simLog");
    const doneBtn = document.getElementById("simDoneBtn");
    if (scoreEl) scoreEl.textContent = `${sim.home.short} ${sim.homeGoals} - ${sim.awayGoals} ${sim.away.short} (${sim.minute}')`;
    if (statsEl) statsEl.textContent = `Posesión: ${sim.homePoss}% - ${100 - sim.homePoss}% | Tiros: ${sim.homeShots} - ${sim.awayShots} | xG: ${sim.homeXG} - ${sim.awayXG}`;
    if (logEl) logEl.innerHTML = sim.events.slice(0, 7).map(e => `<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.06);">${e}</div>`).join("");
    if (doneBtn && finished) doneBtn.style.display = "inline-block";
  }

  function renderSimModal() {
    const old = document.getElementById("careerSimModal");
    if (old) old.remove();
    const div = document.createElement("div");
    div.id = "careerSimModal";
    div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    div.innerHTML = `
      <div style="background:#111827;border:1px solid #374151;border-radius:14px;max-width:640px;width:100%;padding:16px;color:#f3f4f6;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong id="simScore" style="font-size:1.2rem;">${sim.home.short} 0 - 0 ${sim.away.short} (0')</strong>
          <div style="display:flex;gap:6px;">
            <button class="btn" onclick="CareerPro.setSpeed(1)">1x</button>
            <button class="btn" onclick="CareerPro.setSpeed(2)">2x</button>
            <button class="btn" onclick="CareerPro.setSpeed(4)">4x</button>
            <button class="btn btn-gold" id="simPauseBtn" onclick="CareerPro.togglePause()">⏸ Pausa / Táctica</button>
          </div>
        </div>
        <canvas id="simCanvas" width="600" height="220" style="width:100%;border-radius:8px;display:block;margin-bottom:8px;"></canvas>
        <div id="simStats" style="font-size:0.85rem;color:#9ca3af;margin-bottom:8px;">Posesión: 50% - 50% | Tiros: 0 - 0 | xG: 0 - 0</div>
        <div id="simTacticsBox" style="display:none;background:#1f2937;padding:10px;border-radius:8px;margin-bottom:8px;">
          <div style="font-size:0.85rem;margin-bottom:6px;">Cambios rápidos en vivo:</div>
          <select id="simMentality" onchange="CareerPro.changeLiveMentality(this.value)" style="width:auto;">
            <option value="Defensiva">Defensiva</option>
            <option value="Equilibrada" selected>Equilibrada</option>
            <option value="Ofensiva">Ofensiva</option>
          </select>
        </div>
        <div id="simLog" style="max-height:130px;overflow-y:auto;font-size:0.85rem;background:rgba(0,0,0,0.3);padding:8px;border-radius:8px;"></div>
        <div style="text-align:right;margin-top:10px;">
          <button id="simDoneBtn" class="btn btn-green" style="display:none;" onclick="CareerPro.closeSim()">✅ Continuar</button>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    drawSimCanvas();
  }

  // --- Main Render ---
  function render() {
    const container = document.getElementById("managerActive");
    if (!container) return;

    const save = currentSave();
    const slotSelect = document.getElementById("mgrSaveSelect");
    if (slotSelect) {
      slotSelect.innerHTML = ["slot1", "slot2", "slot3"].map(s => {
        const sv = state.slots[s];
        const label = sv ? `${s.toUpperCase()}: ${getTeam(sv, sv.teamId)?.short || "?"} (T${sv.season} J${sv.matchday})` : `${s.toUpperCase()}: Vacío`;
        return `<option value="${s}" ${state.activeSlot === s ? "selected" : ""}>${label}</option>`;
      }).join("");
    }

    if (!save) {
      container.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);background:rgba(0,0,0,0.2);border-radius:10px;">Selecciona un club arriba y pulsa <strong>+ Nueva Partida Mánager</strong> para empezar en ${state.activeSlot.toUpperCase()}.</div>`;
      return;
    }

    const myTeam = getTeam(save, save.teamId);
    const totalRounds = save.schedules[myTeam.division].length;

    let html = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding:10px;background:rgba(0,0,0,0.3);border-radius:10px;">
        <div>
          <strong>${myTeam.name}</strong> (${myTeam.division}ª Div) · Temporada ${save.season} · Jornada ${save.matchday}/${totalRounds} · Presupuesto: <strong>${myTeam.budget} M€</strong>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-green" onclick="CareerPro.playNext()">▶ Jugar Jornada ${save.matchday + 1}</button>
          <button class="btn" onclick="CareerPro.exportSave()">⬇ Exportar .json</button>
          <label class="btn" style="cursor:pointer;">⬆ Importar <input type="file" accept=".json" style="display:none;" onchange="CareerPro.importSave(this)" /></label>
        </div>
      </div>
      <div class="nav-tabs" style="margin-bottom:12px;">
        <button class="tab-btn ${activeTab === "tactica" ? "active" : ""}" onclick="CareerPro.setTab('tactica')">⚽ Plantilla y Táctica</button>
        <button class="tab-btn ${activeTab === "mercado" ? "active" : ""}" onclick="CareerPro.setTab('mercado')">💼 Mercado y Cantera</button>
        <button class="tab-btn ${activeTab === "liga" ? "active" : ""}" onclick="CareerPro.setTab('liga')">🏆 Competición</button>
        <button class="tab-btn ${activeTab === "club" ? "active" : ""}" onclick="CareerPro.setTab('club')">🏟️ Club y Finanzas</button>
      </div>
    `;

    if (activeTab === "tactica") {
      html += renderTacticaTab(save, myTeam);
    } else if (activeTab === "mercado") {
      html += renderMercadoTab(save, myTeam);
    } else if (activeTab === "liga") {
      html += renderLigaTab(save, myTeam);
    } else {
      html += renderClubTab(save, myTeam);
    }

    container.innerHTML = html;
  }

  function renderTacticaTab(save, myTeam) {
    const xiSet = new Set(save.lineup);
    return `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;background:rgba(0,0,0,0.2);padding:10px;border-radius:8px;">
        <label>Formación:
          <select onchange="CareerPro.setFormation(this.value)" style="width:auto;">
            ${Object.keys(FORMATIONS).map(f => `<option value="${f}" ${save.formation === f ? "selected" : ""}>${f}</option>`).join("")}
          </select>
        </label>
        <label>Mentalidad:
          <select onchange="CareerPro.setTactic('mentality', this.value)" style="width:auto;">
            ${["Defensiva", "Equilibrada", "Ofensiva"].map(m => `<option value="${m}" ${save.mentality === m ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </label>
        <label>Presión:
          <select onchange="CareerPro.setTactic('pressing', this.value)" style="width:auto;">
            ${["Baja", "Media", "Alta"].map(m => `<option value="${m}" ${save.pressing === m ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </label>
        <label>Estilo:
          <select onchange="CareerPro.setTactic('style', this.value)" style="width:auto;">
            ${["Posesión", "Contraataque"].map(m => `<option value="${m}" ${save.style === m ? "selected" : ""}>${m}</option>`).join("")}
          </select>
        </label>
        <span style="margin-left:auto;color:var(--gold);">Media XI: <strong>${calcTeamRating(save, myTeam)}</strong></span>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Rol</th><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th><th>POT</th><th>Forma</th><th>Valor</th><th>Acción</th></tr></thead>
          <tbody>
            ${myTeam.squad.map(p => {
              const isXI = xiSet.has(p.id);
              const sel = selectedPlayerId === p.id;
              return `<tr style="${sel ? "background:rgba(250,204,21,0.15);" : ""}">
                <td>${isXI ? "🟢 Titular" : "⚪ Suplente"}</td>
                <td><strong>${p.name}</strong></td>
                <td>${p.pos}</td>
                <td>${p.age}</td>
                <td><strong>${p.ovr}</strong></td>
                <td>${p.pot}</td>
                <td>${p.fitness}%</td>
                <td>${p.value} M€</td>
                <td>
                  <button class="btn" onclick="CareerPro.swapSelect('${p.id}')">${sel ? "Cancelar" : "Cambiar"}</button>
                  <button class="btn" onclick="CareerPro.sellPlayer('${p.id}')">Vender</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMercadoTab(save, myTeam) {
    const filtered = save.market.filter(p => marketFilterPos === "ALL" || p.pos === marketFilterPos);
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          Filtro:
          ${["ALL", "POR", "DEF", "MED", "DEL"].map(pos => `<button class="btn ${marketFilterPos === pos ? "btn-gold" : ""}" onclick="CareerPro.setMarketFilter('${pos}')">${pos}</button>`).join(" ")}
        </div>
        <button class="btn btn-gold" onclick="CareerPro.generateYouth()">🌱 Promocionar Cantera (2 promesas/temp)</button>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th><th>POT</th><th>Precio</th><th>Acción</th></tr></thead>
          <tbody>
            ${filtered.map(p => `<tr>
              <td><strong>${p.name}</strong> ${p.freeAgent ? "<small>(Libre)</small>" : ""}</td>
              <td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td><td>${p.pot}</td>
              <td>${p.askingPrice === 0 ? "Gratis" : p.askingPrice + " M€"}</td>
              <td><button class="btn btn-green" onclick="CareerPro.buyPlayer('${p.id}')">Fichar</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderLigaTab(save, myTeam) {
    const rows = Object.values(save.standings[myTeam.division]).sort((a, b) => (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)));
    const scorers = save.teams.filter(t => t.division === myTeam.division).flatMap(t => t.squad.map(p => ({ ...p, team: t.short }))).sort((a, b) => b.goals - a.goals).slice(0, 5);
    return `
      <div style="overflow-x:auto;margin-bottom:14px;">
        <table>
          <thead><tr><th>#</th><th>Club</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>GF</th><th>GC</th><th>DG</th><th>PTS</th></tr></thead>
          <tbody>
            ${rows.map((r, i) => `<tr style="${r.id === myTeam.id ? "background:rgba(56,189,248,0.15);font-weight:bold;" : ""}">
              <td>${i + 1}</td><td>${r.name}</td><td>${r.pj}</td><td>${r.pg}</td><td>${r.pe}</td><td>${r.pp}</td><td>${r.gf}</td><td>${r.gc}</td><td>${r.gf - r.gc}</td><td><strong>${r.pts}</strong></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
      <h4>⚽ Pichichis (${myTeam.division}ª División)</h4>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
        ${scorers.map(s => `<span style="background:rgba(0,0,0,0.3);padding:6px 10px;border-radius:8px;font-size:0.85rem;">${s.name} (${s.team}): <strong>${s.goals}</strong></span>`).join("")}
      </div>
    `;
  }

  function renderClubTab(save, myTeam) {
    const stadCost = myTeam.stadiumLevel * 15;
    const trainCost = myTeam.trainingLevel * 12;
    return `
      <div class="grid-3">
        <div style="background:rgba(0,0,0,0.25);padding:12px;border-radius:10px;">
          <h4>💰 Finanzas</h4>
          <p>Presupuesto actual: <strong>${myTeam.budget} M€</strong></p>
          <p>Última taquilla: <strong>${save.finances.lastIncome} M€</strong></p>
          <p>Total taquillas: <strong>${save.finances.totalTickets} M€</strong></p>
        </div>
        <div style="background:rgba(0,0,0,0.25);padding:12px;border-radius:10px;">
          <h4>🏟️ Estadio (Nivel ${myTeam.stadiumLevel})</h4>
          <p>Aumenta los ingresos por partido en casa.</p>
          <button class="btn btn-gold" onclick="CareerPro.upgradeFacility('stadium')">Mejorar (${stadCost} M€)</button>
        </div>
        <div style="background:rgba(0,0,0,0.25);padding:12px;border-radius:10px;">
          <h4>🏋️ Centro Entrenamiento (Nivel ${myTeam.trainingLevel})</h4>
          <p>Los jóvenes suben media más rápido cada temporada.</p>
          <button class="btn btn-gold" onclick="CareerPro.upgradeFacility('training')">Mejorar (${trainCost} M€)</button>
        </div>
      </div>
    `;
  }

  // --- Public API ---
  window.CareerPro = {
    init() {
      loadStorage();
      const sel = document.getElementById("mgrClubSelect");
      if (sel && window.CareerDB) {
        const all = [...window.CareerDB.DIV1_TEAMS, ...window.CareerDB.DIV2_TEAMS];
        sel.innerHTML = all.map(t => `<option value="${t.id}">${t.name} (${t.budget} M€)</option>`).join("");
      }
      render();
    },
    switchSlot(slot) { state.activeSlot = slot; saveStorage(); render(); },
    createNewCareer,
    exportSave,
    importSave,
    setTab(t) { activeTab = t; render(); },
    setFormation(f) {
      const save = currentSave(); if (!save) return;
      save.formation = f;
      save.lineup = autoLineup(getTeam(save, save.teamId), f);
      saveStorage(); render();
    },
    setTactic(k, v) { const save = currentSave(); if (!save) return; save[k] = v; saveStorage(); render(); },
    swapSelect(id) {
      const save = currentSave(); if (!save) return;
      if (!selectedPlayerId) { selectedPlayerId = id; render(); return; }
      if (selectedPlayerId === id) { selectedPlayerId = null; render(); return; }
      const i1 = save.lineup.indexOf(selectedPlayerId);
      const i2 = save.lineup.indexOf(id);
      if (i1 !== -1 && i2 === -1) save.lineup[i1] = id;
      else if (i2 !== -1 && i1 === -1) save.lineup[i2] = selectedPlayerId;
      selectedPlayerId = null;
      saveStorage(); render();
    },
    sellPlayer(id) {
      const save = currentSave(); if (!save) return;
      const team = getTeam(save, save.teamId);
      if (team.squad.length <= 14) return alert("Necesitas al menos 14 jugadores en plantilla.");
      const idx = team.squad.findIndex(p => p.id === id);
      if (idx === -1) return;
      const [pl] = team.squad.splice(idx, 1);
      team.budget = Number((team.budget + pl.value).toFixed(2));
      save.lineup = save.lineup.filter(x => x !== id);
      if (save.lineup.length < 11) save.lineup = autoLineup(team, save.formation);
      saveStorage(); render();
    },
    setMarketFilter(pos) { marketFilterPos = pos; render(); },
    buyPlayer(id) {
      const save = currentSave(); if (!save) return;
      const team = getTeam(save, save.teamId);
      const idx = save.market.findIndex(p => p.id === id);
      if (idx === -1) return;
      const pl = save.market[idx];
      if (team.budget < pl.askingPrice) return alert("Presupuesto insuficiente.");
      team.budget = Number((team.budget - pl.askingPrice).toFixed(2));
      save.market.splice(idx, 1);
      team.squad.push(pl);
      saveStorage(); render();
    },
    generateYouth() {
      const save = currentSave(); if (!save) return;
      if (save.youthGeneratedSeason === save.season) return alert("Ya promocionaste 2 promesas esta temporada.");
      const team = getTeam(save, save.teamId);
      const positions = ["DEF", "MED", "DEL"];
      for (let i = 0; i < 2; i++) {
        team.squad.push(window.CareerDB.makePlayer(positions[Math.floor(Math.random() * 3)], 74, i, true));
      }
      save.youthGeneratedSeason = save.season;
      saveStorage(); render();
    },
    upgradeFacility(type) {
      const save = currentSave(); if (!save) return;
      const team = getTeam(save, save.teamId);
      const cost = type === "stadium" ? team.stadiumLevel * 15 : team.trainingLevel * 12;
      if (team.budget < cost) return alert("Presupuesto insuficiente.");
      team.budget = Number((team.budget - cost).toFixed(2));
      if (type === "stadium") team.stadiumLevel += 1;
      else team.trainingLevel += 1;
      saveStorage(); render();
    },
    playNext: startNextMatchday,
    setSpeed(s) { if (sim) { sim.speed = s; runSimLoop(); } },
    togglePause() {
      if (!sim) return;
      sim.paused = !sim.paused;
      const btn = document.getElementById("simPauseBtn");
      const box = document.getElementById("simTacticsBox");
      if (btn) btn.textContent = sim.paused ? "▶ Reanudar" : "⏸ Pausa / Táctica";
      if (box) box.style.display = sim.paused ? "block" : "none";
    },
    changeLiveMentality(val) { const save = currentSave(); if (save) save.mentality = val; },
    closeSim: closeSimModal
  };

  document.addEventListener("DOMContentLoaded", () => window.CareerPro.init());
})();
