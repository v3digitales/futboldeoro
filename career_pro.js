// career_pro.js — FM26/27 Carrera Mánager DT + Simulador TV Broadcast 2D
(function () {
  const SAVE_KEY = "futboldeoro_manager_save_v1";
  const FORMATIONS = {
    "4-3-3": { POR: 1, DEF: 4, MED: 3, DEL: 3 },
    "4-2-3-1": { POR: 1, DEF: 4, MED: 5, DEL: 1 },
    "4-4-2": { POR: 1, DEF: 4, MED: 4, DEL: 2 },
    "3-5-2": { POR: 1, DEF: 3, MED: 5, DEL: 2 },
    "5-3-2": { POR: 1, DEF: 5, MED: 3, DEL: 2 }
  };

  let state = { activeSlot: "slot1", slots: { slot1: null, slot2: null, slot3: null } };
  let activeTab = "tactica";
  let selectedPlayerId = null;
  let mktQuery = "";
  let mktPos = "ALL";
  let mktLeague = "ALL";
  let sim = null;

  // --- Web Audio API ---
  let audioCtx = null;
  function isMuted() {
    const btn = document.getElementById("muteBtn");
    return btn && btn.textContent.includes("🔇");
  }
  function tone(freq, dur, type = "sine", vol = 0.12) {
    if (isMuted()) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch {}
  }
  const sfxWhistle = () => { tone(2600, 0.16, "triangle", 0.1); setTimeout(() => tone(2800, 0.22, "triangle", 0.1), 180); };
  const sfxGoal = () => { tone(440, 0.12, "square", 0.12); setTimeout(() => tone(554, 0.12, "square", 0.12), 120); setTimeout(() => tone(659, 0.35, "square", 0.14), 240); };
  const sfxPost = () => tone(180, 0.25, "sawtooth", 0.14);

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
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }
  const currentSave = () => state.slots[state.activeSlot];

  function clubBadgeSVG(club) {
    const c1 = club?.color || "#7c3aed";
    const c2 = club?.color2 || "#06b6d4";
    return `<svg width="42" height="42" viewBox="0 0 42 42" style="flex-shrink:0;">
      <path d="M21 3 L37 9 V22 C37 31 29 37 21 40 C13 37 5 31 5 22 V9 Z" fill="${c1}" stroke="${c2}" stroke-width="2.5"/>
      <text x="21" y="25" text-anchor="middle" font-size="11" font-weight="bold" fill="#090d16" stroke="#fff" stroke-width="0.4">${club?.short || "FC"}</text>
    </svg>`;
  }

  function buildSchedule(teamIds) {
    if (teamIds.length < 2) return [];
    const arr = [...teamIds];
    if (arr.length % 2 === 1) arr.push("BYE");
    const n = arr.length;
    const rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const ms = [];
      for (let i = 0; i < n / 2; i++) {
        const h = arr[i], a = arr[n - 1 - i];
        if (h !== "BYE" && a !== "BYE") ms.push(r % 2 === 0 ? { h, a } : { h: a, a: h });
      }
      rounds.push(ms);
      arr.splice(1, 0, arr.pop());
    }
    return rounds.concat(rounds.map(ms => ms.map(m => ({ h: m.a, a: m.h }))));
  }

  function autoLineup(team, formation) {
    const req = FORMATIONS[formation] || FORMATIONS["4-3-3"];
    const avail = team.squad.filter(p => !p.injured && !p.suspended).sort((a, b) => b.ovr - a.ovr);
    const xi = [];
    const used = new Set();
    ["POR", "DEF", "MED", "DEL"].forEach(pos => {
      avail.filter(p => p.pos === pos && !used.has(p.id)).slice(0, req[pos]).forEach(p => {
        xi.push(p.id); used.add(p.id);
      });
    });
    while (xi.length < 11 && avail.length > xi.length) {
      const nxt = avail.find(p => !used.has(p.id));
      if (!nxt) break;
      xi.push(nxt.id); used.add(nxt.id);
    }
    return xi;
  }

  function createNewCareer() {
    const mgrName = (document.getElementById("mgrUser")?.value || "").trim() || "Míster";
    const mgrNat = document.getElementById("mgrNatSelect")?.value || "ES";
    const clubId = document.getElementById("mgrClubSelect")?.value || "rma";
    const clubs = JSON.parse(JSON.stringify(window.CareerDB.CLUBS)).map(c => ({
      ...c,
      stadiumLevel: c.prestige > 85 ? 3 : 1,
      trainingLevel: c.prestige > 85 ? 3 : 1,
      squad: c.squad.map((pl, idx) => ({ ...pl, id: `${c.id}_${idx}_${Math.random().toString(36).slice(2, 6)}` }))
    }));

    const myClub = clubs.find(c => c.id === clubId) || clubs[0];
    const schedules = {};
    const standings = {};
    window.CareerDB.LEAGUES.forEach(lg => {
      const lClubs = clubs.filter(c => c.league === lg.id);
      schedules[lg.id] = buildSchedule(lClubs.map(c => c.id));
      standings[lg.id] = {};
      lClubs.forEach(c => {
        standings[lg.id][c.id] = { id: c.id, name: c.name, short: c.short, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 };
      });
    });

    // Continental Cup (Champions / Libertadores)
    const uefaTop = clubs.filter(c => ["es1", "en1", "it1", "de1", "fr1"].includes(c.league)).sort((a, b) => b.prestige - a.prestige).slice(0, 8);
    const conmebolTop = clubs.filter(c => ["pe1", "ar1", "br1"].includes(c.league)).sort((a, b) => b.prestige - a.prestige).slice(0, 6);

    const save = {
      manager: mgrName,
      nat: mgrNat,
      season: "2026/2027",
      week: 1,
      matchday: 0,
      teamId: myClub.id,
      confidence: 78,
      objective: myClub.prestige >= 85 ? "Ganar Liga y competir en Copa Continental" : myClub.prestige >= 74 ? "Clasificar a Copa Continental" : "Mantener la categoría / Mitad de tabla",
      formation: "4-3-3",
      mentality: "Equilibrada",
      pressing: "Media",
      style: "Posesión",
      trainingFocus: "Equilibrado",
      lineup: autoLineup(myClub, "4-3-3"),
      youthSeason: 0,
      clubs,
      schedules,
      standings,
      continental: {
        uefa: uefaTop.map(c => c.id),
        conmebol: conmebolTop.map(c => c.id),
        round: 0
      },
      pressPending: false
    };

    state.slots[state.activeSlot] = save;
    saveStorage();
    render();
  }

  const getClub = (save, id) => save.clubs.find(c => c.id === id);

  function calcClubOvr(save, club) {
    if (club.id === save.teamId) {
      const req = FORMATIONS[save.formation];
      const xi = save.lineup.map(id => club.squad.find(p => p.id === id)).filter(Boolean);
      if (!xi.length) return 65;
      const cnt = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
      let sum = 0;
      xi.forEach(p => {
        let eff = p.ovr * (0.72 + 0.28 * (p.fitness / 100));
        if (cnt[p.pos] < req[p.pos]) cnt[p.pos]++;
        else eff *= 0.84;
        sum += eff;
      });
      return Math.round(sum / xi.length);
    }
    const top11 = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
  }

  function exportSave() {
    const save = currentSave();
    if (!save) return alert("No hay partida activa.");
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `futboldeoro_dt_${state.activeSlot}_J${save.matchday}.json`;
    a.click();
  }

  function importSave(input) {
    const f = input.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed.clubs || !parsed.teamId) throw new Error("Invalid");
        state.slots[state.activeSlot] = parsed;
        saveStorage();
        render();
      } catch { alert("Archivo JSON inválido."); }
    };
    r.readAsText(f);
  }

  // --- Simulador TV Broadcast 2D ---
  function startNextMatch() {
    const save = currentSave();
    if (!save) return;
    const myClub = getClub(save, save.teamId);
    const sched = save.schedules[myClub.league];
    if (!sched || save.matchday >= sched.length) {
      alert("¡Temporada completada! Inicia una nueva temporada o revisa la clasificación final.");
      return;
    }

    const round = sched[save.matchday];
    const myMatch = round.find(m => m.h === myClub.id || m.a === myClub.id);
    if (!myMatch) {
      save.matchday++;
      saveStorage();
      render();
      return;
    }

    const home = getClub(save, myMatch.h);
    const away = getClub(save, myMatch.a);

    sim = {
      minute: 0, paused: false, speed: 1, subsUsed: 0,
      home, away,
      hg: 0, ag: 0, hs: 0, as: 0, hst: 0, ast: 0, hxg: 0, axg: 0, hc: 0, ac: 0, poss: 50,
      ballX: 0.5, ballY: 0.5,
      shout: "",
      events: [`📺 0' ¡Arranca el partido! ${home.name} vs ${away.name}`],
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
    const ms = sim.speed === 4 ? 70 : sim.speed === 2 ? 140 : 280;
    sim.timer = setInterval(() => {
      if (sim.paused) return;
      sim.minute += 1;

      const save = currentSave();
      let hp = calcClubOvr(save, sim.home) + 2;
      let ap = calcClubOvr(save, sim.away);
      if (sim.home.id === save.teamId) {
        if (save.mentality === "Ofensiva") hp += 3;
        if (save.mentality === "Defensiva") hp -= 2;
        if (sim.shout === "intensidad") hp += 2;
      } else if (sim.away.id === save.teamId) {
        if (save.mentality === "Ofensiva") ap += 3;
        if (save.mentality === "Defensiva") ap -= 2;
        if (sim.shout === "intensidad") ap += 2;
      }

      const hShare = hp / (hp + ap);
      sim.poss = Math.round(hShare * 100);
      sim.ballX = Math.max(0.07, Math.min(0.93, sim.ballX + (Math.random() - (1 - hShare)) * 0.26));
      sim.ballY = Math.max(0.12, Math.min(0.88, 0.5 + (Math.random() - 0.5) * 0.65));

      if (Math.random() < 0.17) {
        const isH = Math.random() < hShare;
        const att = isH ? sim.home : sim.away;
        const xg = Number((0.08 + Math.random() * 0.36).toFixed(2));
        if (isH) { sim.hs++; sim.hxg = Number((sim.hxg + xg).toFixed(2)); sim.ballX = 0.91; }
        else { sim.as++; sim.axg = Number((sim.axg + xg).toFixed(2)); sim.ballX = 0.09; }

        const roll = Math.random();
        if (roll < xg * 0.85) {
          if (isH) { sim.hg++; sim.hst++; } else { sim.ag++; sim.ast++; }
          const attackers = att.squad.filter(p => p.pos === "DEL" || p.pos === "MED");
          const scorer = attackers[Math.floor(Math.random() * attackers.length)] || att.squad[0];
          scorer.goals = (scorer.goals || 0) + 1;
          sim.events.unshift(`⚽ ${sim.minute}' ¡GOOOOL de ${att.name}! Remate letal de ${scorer.name}.`);
          sfxGoal();
        } else if (roll < xg * 1.15) {
          if (isH) sim.hc++; else sim.ac++;
          sim.events.unshift(`🪵 ${sim.minute}' ¡Al larguero ${att.short}! Córner.`);
          sfxPost();
        }
      }

      drawSimCanvas();
      updateSimUI();

      if (sim.minute >= 90) {
        clearInterval(sim.timer);
        sfxWhistle();
        sim.events.unshift(`🏁 90' Final: ${sim.home.short} ${sim.hg} - ${sim.ag} ${sim.away.short}`);
        finishMatchday();
      }
    }, ms);
  }

  function finishMatchday() {
    const save = currentSave();
    const myClub = getClub(save, save.teamId);

    window.CareerDB.LEAGUES.forEach(lg => {
      const round = save.schedules[lg.id][save.matchday];
      if (!round) return;
      round.forEach(m => {
        let hg, ag;
        if (m.h === sim.home.id && m.a === sim.away.id) {
          hg = sim.hg; ag = sim.ag;
        } else {
          const ht = getClub(save, m.h), at = getClub(save, m.a);
          const diff = (calcClubOvr(save, ht) + 2 - calcClubOvr(save, at)) / 10;
          hg = Math.max(0, Math.round(Math.random() * 2.2 + diff * 0.4));
          ag = Math.max(0, Math.round(Math.random() * 1.9 - diff * 0.3));
        }
        const stH = save.standings[lg.id][m.h];
        const stA = save.standings[lg.id][m.a];
        if (!stH || !stA) return;
        stH.pj++; stA.pj++;
        stH.gf += hg; stH.gc += ag;
        stA.gf += ag; stA.gc += hg;
        if (hg > ag) { stH.pg++; stH.pts += 3; stA.pp++; }
        else if (hg < ag) { stA.pg++; stA.pts += 3; stH.pp++; }
        else { stH.pe++; stA.pe++; stH.pts++; stA.pts++; }
      });
    });

    // Confidence & injuries
    const won = (sim.home.id === myClub.id && sim.hg > sim.ag) || (sim.away.id === myClub.id && sim.ag > sim.hg);
    const lost = (sim.home.id === myClub.id && sim.hg < sim.ag) || (sim.away.id === myClub.id && sim.ag < sim.hg);
    if (won) save.confidence = Math.min(100, save.confidence + 4);
    else if (lost) save.confidence = Math.max(10, save.confidence - 5);

    myClub.squad.forEach(p => {
      if (p.injured > 0) p.injured--;
      if (p.suspended > 0) p.suspended--;
      if (save.lineup.includes(p.id)) {
        p.fitness = Math.max(55, p.fitness - 6);
        if (Math.random() < 0.025) p.injured = 2;
      } else {
        p.fitness = Math.min(100, p.fitness + 10);
      }
    });

    save.matchday += 1;
    save.week += 1;
    save.pressPending = true;
    saveStorage();
    updateSimUI(true);
  }

  function drawSimCanvas() {
    const c = document.getElementById("simCanvas");
    if (!c || !sim) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 12); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(12, h / 2 - 42, 38, 84);
    ctx.strokeRect(w - 50, h / 2 - 42, 38, 84);

    const bx = 12 + sim.ballX * (w - 24);
    const by = 12 + sim.ballY * (h - 24);
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#000"; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function updateSimUI(finished = false) {
    const sc = document.getElementById("simScore");
    const st = document.getElementById("simStats");
    const lg = document.getElementById("simLog");
    const btn = document.getElementById("simDoneBtn");
    if (sc) sc.textContent = `${sim.home.short} ${sim.hg} - ${sim.ag} ${sim.away.short}  •  ${sim.minute}'`;
    if (st) st.textContent = `Posesión: ${sim.poss}%-${100 - sim.poss}% | Tiros: ${sim.hs}-${sim.as} | xG: ${sim.hxg}-${sim.axg} | Córners: ${sim.hc}-${sim.ac}`;
    if (lg) lg.innerHTML = sim.events.slice(0, 7).map(e => `<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);">${e}</div>`).join("");
    if (btn && finished) btn.style.display = "inline-block";
  }

  function renderSimModal() {
    const old = document.getElementById("careerSimModal");
    if (old) old.remove();
    const div = document.createElement("div");
    div.id = "careerSimModal";
    div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    div.innerHTML = `
      <div style="background:#121829;border:1px solid #7c3aed;border-radius:16px;max-width:680px;width:100%;padding:16px;color:#f3f4f6;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;background:#0b0f19;padding:10px 14px;border-radius:10px;">
          <strong id="simScore" style="font-size:1.15rem;color:#06b6d4;">${sim.home.short} 0 - 0 ${sim.away.short} • 0'</strong>
          <div style="display:flex;gap:6px;">
            <button class="btn" onclick="CareerPro.setSpeed(1)">1x</button>
            <button class="btn" onclick="CareerPro.setSpeed(2)">2x</button>
            <button class="btn" onclick="CareerPro.setSpeed(4)">4x</button>
            <button class="btn btn-gold" id="simPauseBtn" onclick="CareerPro.togglePause()">⏸ Pausa / Táctica</button>
          </div>
        </div>
        <canvas id="simCanvas" width="640" height="220" style="width:100%;border-radius:10px;display:block;margin-bottom:8px;"></canvas>
        <div id="simStats" style="font-size:0.85rem;color:#94a3b8;margin-bottom:8px;">Posesión: 50%-50% | Tiros: 0-0 | xG: 0-0</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
          <button class="btn" onclick="CareerPro.shout('intensidad')">📢 ¡Más intensidad!</button>
          <button class="btn" onclick="CareerPro.shout('calma')">📢 ¡Calma y posesión!</button>
          <button class="btn" onclick="CareerPro.shout('arriba')">📢 ¡Todos arriba!</button>
        </div>
        <div id="simTacticsBox" style="display:none;background:#0b0f19;padding:10px;border-radius:8px;margin-bottom:8px;">
          <label>Mentalidad en vivo:
            <select onchange="CareerPro.changeLiveMentality(this.value)" style="width:auto;">
              <option value="Defensiva">Defensiva</option>
              <option value="Equilibrada" selected>Equilibrada</option>
              <option value="Ofensiva">Ofensiva</option>
            </select>
          </label>
        </div>
        <div id="simLog" style="max-height:130px;overflow-y:auto;font-size:0.85rem;background:#0b0f19;padding:8px;border-radius:8px;"></div>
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

    const slotSel = document.getElementById("mgrSaveSelect");
    if (slotSel) {
      slotSel.innerHTML = ["slot1", "slot2", "slot3"].map(s => {
        const sv = state.slots[s];
        const lbl = sv ? `${s.toUpperCase()}: ${getClub(sv, sv.teamId)?.short || "?"} (J${sv.matchday})` : `${s.toUpperCase()}: Vacío`;
        return `<option value="${s}" ${state.activeSlot === s ? "selected" : ""}>${lbl}</option>`;
      }).join("");
    }

    const save = currentSave();
    if (!save) {
      container.innerHTML = `<div style="padding:20px;text-align:center;color:#94a3b8;background:#0b0f19;border-radius:12px;">Elige tu nombre, nacionalidad y club arriba y pulsa <strong>+ Nueva Partida Mánager</strong>.</div>`;
      return;
    }

    const myClub = getClub(save, save.teamId);
    const leagueObj = window.CareerDB.LEAGUES.find(l => l.id === myClub.league);

    let mainHtml = "";
    if (activeTab === "tactica") mainHtml = renderTactica(save, myClub);
    else if (activeTab === "mercado") mainHtml = renderMercado(save, myClub);
    else if (activeTab === "competicion") mainHtml = renderCompeticion(save, myClub);
    else if (activeTab === "club") mainHtml = renderClub(save, myClub);

    container.innerHTML = `
      <div class="fm-shell">
        <aside class="fm-sidebar">
          <div class="fm-club-card">
            ${clubBadgeSVG(myClub)}
            <div>
              <div style="font-weight:700;font-size:1rem;">${myClub.name}</div>
              <div style="font-size:0.78rem;color:#94a3b8;">${leagueObj?.flag || ""} ${leagueObj?.name || ""}</div>
            </div>
          </div>
          <div class="fm-kpi-row" style="grid-template-columns:1fr 1fr;gap:6px;margin-bottom:4px;">
            <div class="fm-kpi"><small>Presupuesto</small><strong>${myClub.budget} M€</strong></div>
            <div class="fm-kpi"><small>Directiva</small><strong style="color:${save.confidence < 30 ? "#ef4444" : "#10b981"};">${save.confidence}%</strong></div>
          </div>
          <button class="fm-nav-btn ${activeTab === "tactica" ? "active" : ""}" onclick="CareerPro.setTab('tactica')">⚽ Plantilla y Táctica</button>
          <button class="fm-nav-btn ${activeTab === "mercado" ? "active" : ""}" onclick="CareerPro.setTab('mercado')">💼 Mercado y Cantera</button>
          <button class="fm-nav-btn ${activeTab === "competicion" ? "active" : ""}" onclick="CareerPro.setTab('competicion')">🏆 Ligas y Copas</button>
          <button class="fm-nav-btn ${activeTab === "club" ? "active" : ""}" onclick="CareerPro.setTab('club')">🏟️ Club y Directiva</button>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <button class="btn" style="flex:1;font-size:0.78rem;" onclick="CareerPro.exportSave()">⬇ Exportar</button>
            <label class="btn" style="flex:1;font-size:0.78rem;text-align:center;cursor:pointer;">⬆ Importar<input type="file" accept=".json" style="display:none;" onchange="CareerPro.importSave(this)"/></label>
          </div>
          <button class="fm-continue-btn" onclick="CareerPro.playNext()">▶ Jugar Jornada ${save.matchday + 1}</button>
        </aside>
        <main class="fm-main">${mainHtml}</main>
      </div>
    `;
  }

  function renderTactica(save, myClub) {
    const xi = new Set(save.lineup);
    return `
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;background:#0b0f19;padding:10px;border-radius:10px;">
        <label>Esquema: <select onchange="CareerPro.setFormation(this.value)" style="width:auto;">
          ${Object.keys(FORMATIONS).map(f => `<option value="${f}" ${save.formation === f ? "selected" : ""}>${f}</option>`).join("")}
        </select></label>
        <label>Mentalidad: <select onchange="CareerPro.setTactic('mentality', this.value)" style="width:auto;">
          ${["Defensiva", "Equilibrada", "Ofensiva"].map(m => `<option value="${m}" ${save.mentality === m ? "selected" : ""}>${m}</option>`).join("")}
        </select></label>
        <label>Presión: <select onchange="CareerPro.setTactic('pressing', this.value)" style="width:auto;">
          ${["Baja", "Media", "Alta"].map(m => `<option value="${m}" ${save.pressing === m ? "selected" : ""}>${m}</option>`).join("")}
        </select></label>
        <span class="fm-badge fm-badge-purple" style="margin-left:auto;">Media XI: ${calcClubOvr(save, myClub)}</span>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Rol</th><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th><th>POT</th><th>Forma</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            ${myClub.squad.map(p => {
              const isXI = xi.has(p.id);
              const sel = selectedPlayerId === p.id;
              const st = p.injured ? `🏥 Baja (${p.injured}j)` : p.suspended ? "🟥 Sanción" : "✅ OK";
              return `<tr style="${sel ? "background:rgba(124,58,237,0.2);" : ""}">
                <td>${isXI ? "🟢 XI" : "⚪ Sup"}</td>
                <td><strong>${p.name}</strong></td>
                <td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td><td>${p.pot}</td><td>${p.fitness}%</td><td>${st}</td>
                <td><button class="btn" onclick="CareerPro.swapSelect('${p.id}')">${sel ? "Cancelar" : "Cambiar"}</button></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMercado(save, myClub) {
    const allPlayers = save.clubs.filter(c => c.id !== myClub.id).flatMap(c => c.squad.map(p => ({ ...p, clubName: c.name, clubId: c.id, league: c.league })));
    const filtered = allPlayers.filter(p =>
      (mktPos === "ALL" || p.pos === mktPos) &&
      (mktLeague === "ALL" || p.league === mktLeague) &&
      (!mktQuery || p.name.toLowerCase().includes(mktQuery.toLowerCase()))
    ).slice(0, 25);

    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <input type="text" placeholder="Buscar futbolista..." value="${mktQuery}" oninput="CareerPro.setMktQuery(this.value)" style="width:180px;" />
        <select onchange="CareerPro.setMktPos(this.value)" style="width:auto;">
          ${["ALL", "POR", "DEF", "MED", "DEL"].map(x => `<option value="${x}" ${mktPos === x ? "selected" : ""}>${x}</option>`).join("")}
        </select>
        <select onchange="CareerPro.setMktLeague(this.value)" style="width:auto;">
          <option value="ALL">Todas las ligas</option>
          ${window.CareerDB.LEAGUES.map(l => `<option value="${l.id}" ${mktLeague === l.id ? "selected" : ""}>${l.flag} ${l.name}</option>`).join("")}
        </select>
        <button class="btn btn-gold" onclick="CareerPro.generateYouth()">🌱 Subir 2 Canteranos</button>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Jugador</th><th>Club</th><th>Pos</th><th>Edad</th><th>OVR</th><th>Cláusula</th><th>Acción</th></tr></thead>
          <tbody>
            ${filtered.map(p => `<tr>
              <td><strong>${p.name}</strong></td><td>${p.clubName}</td><td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td>
              <td>${p.clause} M€</td>
              <td><button class="btn btn-green" onclick="CareerPro.buyClause('${p.clubId}','${p.id}')">Pagar Cláusula</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCompeticion(save, myClub) {
    const rows = Object.values(save.standings[myClub.league] || {}).sort((a, b) => (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)));
    return `
      <h4 style="margin-bottom:8px;">Clasificación Doméstica (${save.season})</h4>
      <div style="overflow-x:auto;margin-bottom:14px;">
        <table>
          <thead><tr><th>#</th><th>Club</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>DG</th><th>PTS</th></tr></thead>
          <tbody>
            ${rows.map((r, i) => `<tr style="${r.id === myClub.id ? "background:rgba(6,182,212,0.18);font-weight:bold;" : ""}">
              <td>${i + 1}</td><td>${r.name}</td><td>${r.pj}</td><td>${r.pg}</td><td>${r.pe}</td><td>${r.pp}</td><td>${r.gf - r.gc}</td><td><strong>${r.pts}</strong></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
      <div class="fm-kpi">
        <small>Copa Continental Activa</small>
        <strong>${window.CareerDB.LEAGUES.find(l => l.id === myClub.league)?.conf === "UEFA" ? "🏆 UEFA Champions League (8 clubes élite)" : "🏆 CONMEBOL Libertadores (6 clubes top)"}</strong>
      </div>
    `;
  }

  function renderClub(save, myClub) {
    return `
      <div class="fm-kpi-row">
        <div class="fm-kpi"><small>Objetivo Directiva</small><strong style="font-size:0.9rem;">${save.objective}</strong></div>
        <div class="fm-kpi"><small>Estadio Nivel</small><strong>${myClub.stadiumLevel}</strong></div>
        <div class="fm-kpi"><small>Entrenamiento Nivel</small><strong>${myClub.trainingLevel}</strong></div>
      </div>
      ${save.pressPending ? `
        <div style="background:#0b0f19;border:1px solid #7c3aed;padding:12px;border-radius:10px;margin-bottom:12px;">
          <strong>🎙️ Rueda de Prensa Post-Partido:</strong>
          <p style="font-size:0.85rem;color:#94a3b8;margin:6px 0;">¿Qué mensaje envías al vestuario y a la afición?</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-green" onclick="CareerPro.answerPress(4)">"Orgulloso del equipo"</button>
            <button class="btn" onclick="CareerPro.answerPress(2)">"Debemos seguir mejorando"</button>
            <button class="btn btn-gold" onclick="CareerPro.answerPress(-2)">"Exijo mucha más intensidad"</button>
          </div>
        </div>` : ""}
    `;
  }

  window.CareerPro = {
    init() {
      loadStorage();
      const natSel = document.getElementById("mgrNatSelect");
      if (natSel && window.CareerDB) {
        natSel.innerHTML = window.CareerDB.COUNTRIES.map(c => `<option value="${c.code}">${c.flag} ${c.name}</option>`).join("");
      }
      const clubSel = document.getElementById("mgrClubSelect");
      if (clubSel && window.CareerDB) {
        clubSel.innerHTML = window.CareerDB.CLUBS.map(c => {
          const lg = window.CareerDB.LEAGUES.find(l => l.id === c.league);
          return `<option value="${c.id}">${lg?.flag || ""} ${c.name} (${c.budget} M€)</option>`;
        }).join("");
      }
      render();
    },
    switchSlot(s) { state.activeSlot = s; saveStorage(); render(); },
    createNewCareer,
    exportSave,
    importSave,
    setTab(t) { activeTab = t; render(); },
    setFormation(f) { const s = currentSave(); if (!s) return; s.formation = f; s.lineup = autoLineup(getClub(s, s.teamId), f); saveStorage(); render(); },
    setTactic(k, v) { const s = currentSave(); if (!s) return; s[k] = v; saveStorage(); render(); },
    swapSelect(id) {
      const s = currentSave(); if (!s) return;
      if (!selectedPlayerId) { selectedPlayerId = id; render(); return; }
      if (selectedPlayerId === id) { selectedPlayerId = null; render(); return; }
      const i1 = s.lineup.indexOf(selectedPlayerId), i2 = s.lineup.indexOf(id);
      if (i1 !== -1 && i2 === -1) s.lineup[i1] = id;
      else if (i2 !== -1 && i1 === -1) s.lineup[i2] = selectedPlayerId;
      selectedPlayerId = null; saveStorage(); render();
    },
    setMktQuery(v) { mktQuery = v; render(); },
    setMktPos(v) { mktPos = v; render(); },
    setMktLeague(v) { mktLeague = v; render(); },
    buyClause(clubId, playerId) {
      const s = currentSave(); if (!s) return;
      const my = getClub(s, s.teamId);
      const seller = getClub(s, clubId);
      const idx = seller.squad.findIndex(p => p.id === playerId);
      if (idx === -1) return;
      const pl = seller.squad[idx];
      if (my.budget < pl.clause) return alert("Presupuesto insuficiente para pagar la cláusula.");
      my.budget = Number((my.budget - pl.clause).toFixed(2));
      seller.budget = Number((seller.budget + pl.clause).toFixed(2));
      seller.squad.splice(idx, 1);
      my.squad.push(pl);
      saveStorage(); render();
    },
    generateYouth() {
      const s = currentSave(); if (!s) return;
      if (s.youthSeason === s.season) return alert("Ya subiste 2 canteranos esta temporada.");
      const my = getClub(s, s.teamId);
      ["DEF", "DEL"].forEach((pos, i) => {
        my.squad.push({
          id: `y_${Date.now()}_${i}`, name: `Canterano ${my.short} #${i + 1}`, pos, age: 17,
          ovr: 61, pot: 80, nat: s.nat, value: 0.3, clause: 1.5, fitness: 100, moral: 90,
          goals: 0, assists: 0, yellows: 0, suspended: 0, injured: 0, contract: 2030
        });
      });
      s.youthSeason = s.season; saveStorage(); render();
    },
    answerPress(delta) {
      const s = currentSave(); if (!s) return;
      s.confidence = Math.max(10, Math.min(100, s.confidence + delta));
      s.pressPending = false; saveStorage(); render();
    },
    playNext: startNextMatch,
    setSpeed(sp) { if (sim) { sim.speed = sp; runSimLoop(); } },
    togglePause() {
      if (!sim) return;
      sim.paused = !sim.paused;
      const btn = document.getElementById("simPauseBtn");
      const box = document.getElementById("simTacticsBox");
      if (btn) btn.textContent = sim.paused ? "▶ Reanudar" : "⏸ Pausa / Táctica";
      if (box) box.style.display = sim.paused ? "block" : "none";
    },
    shout(type) { if (sim) { sim.shout = type; sim.events.unshift(`📢 Grito desde la banda: ¡${type.toUpperCase()}!`); updateSimUI(); } },
    changeLiveMentality(v) { const s = currentSave(); if (s) s.mentality = v; },
    closeSim() {
      if (sim && sim.timer) clearInterval(sim.timer);
      sim = null;
      document.getElementById("careerSimModal")?.remove();
      render();
    }
  };

  document.addEventListener("DOMContentLoaded", () => window.CareerPro.init());
})();
