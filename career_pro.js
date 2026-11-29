// career_pro.js — FM26/27 Carrera Mánager DT + Mercado Pro (12 mecánicas) + Charlas al Descanso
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
  let mktQuery = "", mktPos = "ALL", mktLeague = "ALL", mktRealistic = true, mktMode = "fichajes", mktPage = 0;
  let sim = null;

  // --- Web Audio API ---
  let audioCtx = null;
  const isMuted = () => document.getElementById("muteBtn")?.textContent.includes("🔇");
  function tone(freq, dur, type = "sine", vol = 0.12) {
    if (isMuted()) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch {}
  }
  const sfxWhistle = () => { tone(2600, 0.16, "triangle", 0.1); setTimeout(() => tone(2800, 0.22, "triangle", 0.1), 180); };
  const sfxGoal = () => { tone(440, 0.12, "square", 0.12); setTimeout(() => tone(554, 0.12, "square", 0.12), 120); setTimeout(() => tone(659, 0.35, "square", 0.14), 240); };
  const sfxPost = () => tone(180, 0.25, "sawtooth", 0.14);

  function loadStorage() {
    try { const r = localStorage.getItem(SAVE_KEY); if (r) { const p = JSON.parse(r); if (p && p.slots) state = p; } } catch {}
  }
  function saveStorage() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }
  const currentSave = () => state.slots[state.activeSlot];
  const getClub = (save, id) => save.clubs.find(c => c.id === id);

  function clubBadgeSVG(club) {
    const c1 = club?.color || "#7c3aed", c2 = club?.color2 || "#06b6d4";
    return `<svg width="42" height="42" viewBox="0 0 42 42" style="flex-shrink:0;">
      <path d="M21 3 L37 9 V22 C37 31 29 37 21 40 C13 37 5 31 5 22 V9 Z" fill="${c1}" stroke="${c2}" stroke-width="2.5"/>
      <text x="21" y="25" text-anchor="middle" font-size="11" font-weight="bold" fill="#090d16" stroke="#fff" stroke-width="0.4">${club?.short || "FC"}</text>
    </svg>`;
  }

  function buildSchedule(teamIds) {
    if (teamIds.length < 2) return [];
    const arr = [...teamIds];
    if (arr.length % 2 === 1) arr.push("BYE");
    const n = arr.length, rounds = [];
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
    const xi = [], used = new Set();
    ["POR", "DEF", "MED", "DEL"].forEach(pos => {
      avail.filter(p => p.pos === pos && !used.has(p.id)).slice(0, req[pos]).forEach(p => { xi.push(p.id); used.add(p.id); });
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
    const clubId = document.getElementById("mgrClubSelect")?.value || "sba";
    const clubs = JSON.parse(JSON.stringify(window.CareerDB.CLUBS)).map(c => ({
      ...c, stadiumLevel: c.prestige > 85 ? 3 : 1, trainingLevel: c.prestige > 85 ? 3 : 1,
      squad: c.squad.map((pl, idx) => ({ ...pl, id: `${c.id}_${idx}_${Math.random().toString(36).slice(2, 6)}` }))
    }));

    const myClub = clubs.find(c => c.id === clubId) || clubs[0];
    const schedules = {}, standings = {};
    window.CareerDB.LEAGUES.forEach(lg => {
      const lClubs = clubs.filter(c => c.league === lg.id);
      schedules[lg.id] = buildSchedule(lClubs.map(c => c.id));
      standings[lg.id] = {};
      lClubs.forEach(c => { standings[lg.id][c.id] = { id: c.id, name: c.name, short: c.short, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 }; });
    });

    const freeAgents = [
      { id: "fa_1", name: "Sergio Reguilón", pos: "DEF", age: 29, ovr: 74, pot: 74, nat: "ES", value: 0, clause: 0, fitness: 92, moral: 80, contract: 2027 },
      { id: "fa_2", name: "Dele Alli", pos: "MED", age: 30, ovr: 72, pot: 72, nat: "GB", value: 0, clause: 0, fitness: 88, moral: 78, contract: 2027 },
      { id: "fa_3", name: "André Carrillo", pos: "DEL", age: 35, ovr: 71, pot: 71, nat: "PE", value: 0, clause: 0, fitness: 90, moral: 82, contract: 2027 },
      { id: "fa_4", name: "Cristian Benavente", pos: "MED", age: 32, ovr: 68, pot: 68, nat: "PE", value: 0, clause: 0, fitness: 91, moral: 80, contract: 2027 }
    ];

    const save = {
      manager: mgrName, nat: mgrNat, season: "2026/2027", week: 1, matchday: 0,
      teamId: myClub.id, confidence: 78,
      objective: myClub.prestige >= 85 ? "Ganar Liga y competir en Copa Continental" : myClub.prestige >= 74 ? "Clasificar a Copa Continental" : "Mantener la categoría / Mitad de tabla",
      formation: "4-3-3", mentality: "Equilibrada", pressing: "Media", style: "Posesión",
      lineup: autoLineup(myClub, "4-3-3"), youthSeason: 0,
      clubs, schedules, standings, freeAgents,
      scouted: [], scoutWeeksLeft: 0, deadlineHours: 12, pressPending: false
    };
    state.slots[state.activeSlot] = save;
    saveStorage();
    render();
  }

  function calcClubOvr(save, club) {
    if (club.id === save.teamId) {
      const req = FORMATIONS[save.formation];
      const xi = save.lineup.map(id => club.squad.find(p => p.id === id)).filter(Boolean);
      if (!xi.length) return 63;
      const cnt = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
      let sum = 0;
      xi.forEach(p => {
        let eff = p.ovr * (0.72 + 0.28 * (p.fitness / 100));
        if (cnt[p.pos] < req[p.pos]) cnt[p.pos]++; else eff *= 0.84;
        sum += eff;
      });
      return Math.round(sum / xi.length);
    }
    const top11 = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top11.reduce((s, p) => s + p.ovr, 0) / top11.length);
  }

  // --- Simulador TV Broadcast + Charla al Descanso ---
  function startNextMatch() {
    const save = currentSave(); if (!save) return;
    const myClub = getClub(save, save.teamId);
    const sched = save.schedules[myClub.league];
    if (!sched || save.matchday >= sched.length) return alert("¡Temporada completada!");
    const round = sched[save.matchday];
    const myMatch = round.find(m => m.h === myClub.id || m.a === myClub.id);
    if (!myMatch) { save.matchday++; saveStorage(); render(); return; }
    const home = getClub(save, myMatch.h), away = getClub(save, myMatch.a);

    sim = {
      minute: 0, paused: false, halftimeDone: false, speed: 1,
      home, away, hg: 0, ag: 0, hs: 0, as: 0, hxg: 0, axg: 0, poss: 50,
      ballX: 0.5, ballY: 0.5, shout: "", talkBoost: 0,
      events: [`📺 0' ¡Arranca el partido! ${home.name} vs ${away.name}`],
      timer: null
    };
    sfxWhistle();
    renderSimModal();
    runSimLoop();
  }

  function runSimLoop() {
    if (!sim) return;
    clearInterval(sim.timer);
    const ms = sim.speed === 4 ? 70 : sim.speed === 2 ? 140 : 260;
    sim.timer = setInterval(() => {
      if (sim.paused) return;
      sim.minute += 1;

      if (sim.minute === 45 && !sim.halftimeDone) {
        sim.paused = true;
        sim.halftimeDone = true;
        document.getElementById("simHalftimeBox").style.display = "block";
        sim.events.unshift("⏸️ 45' Descanso. Da tu charla en el vestuario para la 2ª parte.");
        updateSimUI();
        return;
      }

      const save = currentSave();
      let hp = calcClubOvr(save, sim.home) + 2; // factor local realista
      let ap = calcClubOvr(save, sim.away);
      if (sim.home.id === save.teamId) {
        hp += sim.talkBoost;
        if (save.mentality === "Ofensiva") hp += 2;
        if (save.mentality === "Defensiva") hp -= 1;
      } else if (sim.away.id === save.teamId) {
        ap += sim.talkBoost;
        if (save.mentality === "Ofensiva") ap += 2;
        if (save.mentality === "Defensiva") ap -= 1;
      }

      const hShare = Math.max(0.22, Math.min(0.78, hp / (hp + ap) + (hp - ap) * 0.015));
      sim.poss = Math.round(hShare * 100);
      sim.ballX = Math.max(0.07, Math.min(0.93, sim.ballX + (Math.random() - (1 - hShare)) * 0.25));
      sim.ballY = Math.max(0.12, Math.min(0.88, 0.5 + (Math.random() - 0.5) * 0.65));

      if (Math.random() < 0.16) {
        const isH = Math.random() < hShare;
        const att = isH ? sim.home : sim.away;
        const xg = Number((0.08 + Math.random() * 0.34).toFixed(2));
        if (isH) { sim.hs++; sim.hxg = Number((sim.hxg + xg).toFixed(2)); sim.ballX = 0.9; }
        else { sim.as++; sim.axg = Number((sim.axg + xg).toFixed(2)); sim.ballX = 0.1; }

        const roll = Math.random();
        if (roll < xg * 0.82) {
          if (isH) sim.hg++; else sim.ag++;
          const scs = att.squad.filter(p => p.pos === "DEL" || p.pos === "MED");
          const sc = scs[Math.floor(Math.random() * scs.length)] || att.squad[0];
          sc.goals = (sc.goals || 0) + 1;
          sim.events.unshift(`⚽ ${sim.minute}' ¡GOOOOL de ${att.name}! Marca ${sc.name}.`);
          sfxGoal();
        } else if (roll < xg * 1.12) {
          sim.events.unshift(`🪵 ${sim.minute}' ¡Al palo ${att.short}!`);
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
        if (m.h === sim.home.id && m.a === sim.away.id) { hg = sim.hg; ag = sim.ag; }
        else {
          const ht = getClub(save, m.h), at = getClub(save, m.a);
          const diff = (calcClubOvr(save, ht) + 2 - calcClubOvr(save, at)) / 10;
          hg = Math.max(0, Math.round(Math.random() * 2.2 + diff * 0.4));
          ag = Math.max(0, Math.round(Math.random() * 1.9 - diff * 0.3));
        }
        const stH = save.standings[lg.id][m.h], stA = save.standings[lg.id][m.a];
        if (!stH || !stA) return;
        stH.pj++; stA.pj++; stH.gf += hg; stH.gc += ag; stA.gf += ag; stA.gc += hg;
        if (hg > ag) { stH.pg++; stH.pts += 3; stA.pp++; }
        else if (hg < ag) { stA.pg++; stA.pts += 3; stH.pp++; }
        else { stH.pe++; stA.pe++; stH.pts++; stA.pts++; }
      });
    });

    if (save.scoutWeeksLeft > 0) {
      save.scoutWeeksLeft--;
      if (save.scoutWeeksLeft === 0) {
        save.scouted.push({
          id: `sc_${Date.now()}`, name: "Promesa Ojeada", pos: "MED", age: 17, ovr: 65, pot: 86,
          nat: save.nat, value: 0.4, clause: 0.9, fitness: 100, moral: 90, contract: 2029
        });
      }
    }

    save.matchday += 1;
    save.week += 1;
    save.pressPending = true;
    saveStorage();
    updateSimUI(true);
  }

  function drawSimCanvas() {
    const c = document.getElementById("simCanvas"); if (!c || !sim) return;
    const ctx = c.getContext("2d"), w = c.width, h = c.height;
    ctx.fillStyle = "#064e3b"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 12); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 30, 0, Math.PI * 2); ctx.stroke();
    const bx = 12 + sim.ballX * (w - 24), by = 12 + sim.ballY * (h - 24);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
  }

  function updateSimUI(finished = false) {
    const sc = document.getElementById("simScore"), st = document.getElementById("simStats"), lg = document.getElementById("simLog"), btn = document.getElementById("simDoneBtn");
    if (sc) sc.textContent = `${sim.home.short} ${sim.hg} - ${sim.ag} ${sim.away.short}  •  ${sim.minute}'`;
    if (st) st.textContent = `Posesión: ${sim.poss}%-${100 - sim.poss}% | Tiros: ${sim.hs}-${sim.as} | xG: ${sim.hxg}-${sim.axg}`;
    if (lg) lg.innerHTML = sim.events.slice(0, 7).map(e => `<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);">${e}</div>`).join("");
    if (btn && finished) btn.style.display = "inline-block";
  }

  function renderSimModal() {
    document.getElementById("careerSimModal")?.remove();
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
            <button class="btn btn-gold" id="simPauseBtn" onclick="CareerPro.togglePause()">⏸ Pausa</button>
          </div>
        </div>
        <canvas id="simCanvas" width="640" height="210" style="width:100%;border-radius:10px;display:block;margin-bottom:8px;"></canvas>
        <div id="simStats" style="font-size:0.85rem;color:#94a3b8;margin-bottom:8px;">Posesión: 50%-50% | Tiros: 0-0 | xG: 0-0</div>
        <div id="simHalftimeBox" style="display:none;background:#0b0f19;border:1px solid #06b6d4;padding:10px;border-radius:10px;margin-bottom:8px;">
          <strong>🗣️ Charla en el Vestuario (Descanso 45'):</strong>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            <button class="btn btn-green" onclick="CareerPro.halftimeTalk(2, 'Elogiar el juego')">"Elogiar el juego"</button>
            <button class="btn btn-gold" onclick="CareerPro.halftimeTalk(3, 'Exigir más intensidad')">"Exigir más intensidad"</button>
            <button class="btn" onclick="CareerPro.halftimeTalk(1, 'Calmar los nervios')">"Calmar los nervios"</button>
          </div>
        </div>
        <div id="simLog" style="max-height:130px;overflow-y:auto;font-size:0.85rem;background:#0b0f19;padding:8px;border-radius:8px;"></div>
        <div style="text-align:right;margin-top:10px;">
          <button id="simDoneBtn" class="btn btn-green" style="display:none;" onclick="CareerPro.closeSim()">✅ Continuar</button>
        </div>
      </div>`;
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
    else mainHtml = renderClub(save, myClub);

    container.innerHTML = `
      <div class="fm-shell">
        <aside class="fm-sidebar">
          <div class="fm-club-card">
            ${window.AvatarCreator ? window.AvatarCreator.renderSVG(save.avatar, [myClub.color, myClub.color2], "manager", 46) : clubBadgeSVG(myClub)}
            <div>
              <div style="font-weight:700;font-size:1rem;">${save.manager}</div>
              <div style="font-size:0.78rem;color:#94a3b8;">${myClub.name} · ${leagueObj?.flag || ""}</div>
              <button class="btn" style="padding:2px 6px;font-size:0.72rem;margin-top:3px;" onclick="CareerPro.editAvatar()">🎨 Avatar</button>
            </div>
          </div>
          <div class="fm-kpi-row" style="grid-template-columns:1fr 1fr;gap:6px;margin-bottom:4px;">
            <div class="fm-kpi"><small>Presupuesto</small><strong>${myClub.budget} M€</strong></div>
            <div class="fm-kpi"><small>Directiva</small><strong style="color:${save.confidence < 30 ? "#ef4444" : "#10b981"};">${save.confidence}%</strong></div>
          </div>
          <button class="fm-nav-btn ${activeTab === "tactica" ? "active" : ""}" onclick="CareerPro.setTab('tactica')">⚽ Plantilla y Táctica</button>
          <button class="fm-nav-btn ${activeTab === "mercado" ? "active" : ""}" onclick="CareerPro.setTab('mercado')">💼 Mercado Pro (12)</button>
          <button class="fm-nav-btn ${activeTab === "competicion" ? "active" : ""}" onclick="CareerPro.setTab('competicion')">🏆 Ligas y Copas</button>
          <button class="fm-nav-btn ${activeTab === "club" ? "active" : ""}" onclick="CareerPro.setTab('club')">🏟️ Club y Directiva</button>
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
        <span class="fm-badge fm-badge-purple" style="margin-left:auto;">Media XI: ${calcClubOvr(save, myClub)}</span>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Rol</th><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th><th>Moral</th><th>Acción</th></tr></thead>
          <tbody>
            ${myClub.squad.map(p => {
              const isXI = xi.has(p.id), sel = selectedPlayerId === p.id;
              const mIcon = p.moral >= 88 ? "😄" : p.moral >= 70 ? "🙂" : p.moral >= 50 ? "😐" : p.moral >= 35 ? "😟" : "😠";
              const capBadge = save.captainId === p.id ? " ©️" : save.viceCaptainId === p.id ? " 🎖️" : "";
              return `<tr style="${sel ? "background:rgba(124,58,237,0.2);" : ""}">
                <td>${isXI ? "🟢 XI" : "⚪ Sup"}</td><td><strong>${p.name}${capBadge}</strong></td><td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td>
                <td title="${p.moralReason || "Normal"}">${mIcon} ${p.moral}%</td>
                <td>
                  <button class="btn" onclick="CareerPro.swapSelect('${p.id}')">${sel ? "Cancelar" : "Cambiar"}</button>
                  <button class="btn btn-gold" onclick="CareerPro.openPlayerTalk('${p.id}')">💬 Hablar</button>
                  <button class="btn" onclick="CareerPro.toggleTransferList('${p.id}')">${p.transferListed ? "En Venta" : "Vender"}</button>
                </td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMercado(save, myClub) {
    const subTabs = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button class="btn ${mktMode === "fichajes" ? "btn-gold" : ""}" onclick="CareerPro.setMktMode('fichajes')">🔍 Fichajes y Cesiones</button>
        <button class="btn ${mktMode === "libres" ? "btn-gold" : ""}" onclick="CareerPro.setMktMode('libres')">🆓 Agentes Libres</button>
        <button class="btn ${mktMode === "scouting" ? "btn-gold" : ""}" onclick="CareerPro.setMktMode('scouting')">🔭 Ojeadores (${save.scouted.length})</button>
        <button class="btn ${mktMode === "deadline" ? "btn-gold" : ""}" onclick="CareerPro.setMktMode('deadline')">⏱️ Deadline Day (${save.deadlineHours}h)</button>
      </div>
    `;

    if (mktMode === "libres") {
      return subTabs + `<table><thead><tr><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th><th>Acción</th></tr></thead><tbody>
        ${save.freeAgents.map(p => `<tr><td><strong>${p.name}</strong></td><td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td>
          <td><button class="btn btn-green" onclick="CareerPro.signFree('${p.id}')">Fichar Gratis (0 €)</button></td></tr>`).join("")}
      </tbody></table>`;
    }

    if (mktMode === "scouting") {
      return subTabs + `
        <div style="margin-bottom:10px;">
          <button class="btn btn-gold" onclick="CareerPro.sendScout()">🔭 Enviar Ojeador (2 semanas)</button>
          <span style="margin-left:10px;color:#94a3b8;">${save.scoutWeeksLeft > 0 ? `Ojeando... (${save.scoutWeeksLeft} sem)` : "Ojeador disponible"}</span>
        </div>
        <table><thead><tr><th>Promesa</th><th>Pos</th><th>Edad</th><th>OVR</th><th>POT</th><th>Acción</th></tr></thead><tbody>
          ${save.scouted.map(p => `<tr><td><strong>${p.name}</strong></td><td>${p.pos}</td><td>${p.age}</td><td>${p.ovr}</td><td>${p.pot}</td>
            <td><button class="btn btn-green" onclick="CareerPro.signScouted('${p.id}')">Fichar (${p.value} M€)</button></td></tr>`).join("")}
        </tbody></table>`;
    }

    if (mktMode === "deadline") {
      return subTabs + `<p style="color:#06b6d4;margin-bottom:10px;">⏱️ Último día de mercado: quedan <strong>${save.deadlineHours} horas</strong>. Ofertas relámpago disponibles con 20% de descuento.</p>
        <button class="btn btn-gold" onclick="CareerPro.generateYouth()">🌱 Subir 2 Canteranos de Última Hora</button>`;
    }

    const all = save.clubs.filter(c => c.id !== myClub.id).flatMap(c => c.squad.map(p => ({ ...p, clubName: c.name, clubId: c.id, league: c.league })));
    const allFiltered = all.filter(p =>
      (!mktRealistic || p.value <= Math.max(0.8, myClub.budget * 1.15)) &&
      (mktPos === "ALL" || p.pos === mktPos) &&
      (mktLeague === "ALL" || p.league === mktLeague) &&
      (!mktQuery || p.name.toLowerCase().includes(mktQuery.toLowerCase()))
    );
    const totalPages = Math.max(1, Math.ceil(allFiltered.length / 30));
    if (mktPage >= totalPages) mktPage = 0;
    const filtered = allFiltered.slice(mktPage * 30, (mktPage + 1) * 30);

    return subTabs + `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
        <input type="text" placeholder="Buscar..." value="${mktQuery}" oninput="CareerPro.setMktQuery(this.value)" style="width:150px;" />
        <select onchange="CareerPro.setMktPos(this.value)" style="width:auto;">
          ${["ALL", "POR", "DEF", "MED", "DEL"].map(x => `<option value="${x}" ${mktPos === x ? "selected" : ""}>${x}</option>`).join("")}
        </select>
        <label style="font-size:0.82rem;cursor:pointer;">
          <input type="checkbox" ${mktRealistic ? "checked" : ""} onchange="CareerPro.toggleRealistic(this.checked)"/> Realistas (${myClub.budget} M€)
        </label>
        <div style="margin-left:auto;display:flex;gap:6px;align-items:center;font-size:0.82rem;">
          <button class="btn" ${mktPage === 0 ? "disabled" : ""} onclick="CareerPro.setMktPage(${mktPage - 1})">◀ Anterior</button>
          <span>Pág ${mktPage + 1}/${totalPages} (${allFiltered.length})</span>
          <button class="btn" ${mktPage + 1 >= totalPages ? "disabled" : ""} onclick="CareerPro.setMktPage(${mktPage + 1})">Siguiente ▶</button>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>Jugador</th><th>Club</th><th>Pos</th><th>OVR</th><th>Valor</th><th>Contrato</th><th>Acciones</th></tr></thead>
          <tbody>
            ${filtered.map(p => `<tr>
              <td><strong>${p.name}</strong></td><td>${p.clubName}</td><td>${p.pos}</td><td><strong>${p.ovr}</strong></td>
              <td>${p.value} M€</td><td>${p.contract}</td>
              <td style="display:flex;gap:4px;flex-wrap:wrap;">
                <button class="btn btn-green" onclick="CareerPro.negotiateTransfer('${p.clubId}','${p.id}')">Oferta</button>
                <button class="btn" onclick="CareerPro.requestLoan('${p.clubId}','${p.id}')">Cesión</button>
                ${p.contract <= 2027 ? `<button class="btn btn-gold" onclick="CareerPro.preContract('${p.clubId}','${p.id}')">Bosman</button>` : ""}
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCompeticion(save, myClub) {
    const rows = Object.values(save.standings[myClub.league] || {}).sort((a, b) => (b.pts - a.pts) || ((b.gf - b.gc) - (a.gf - a.gc)));
    return `
      <h4 style="margin-bottom:8px;">Clasificación (${rows.length} equipos)</h4>
      <div style="overflow-x:auto;">
        <table>
          <thead><tr><th>#</th><th>Club</th><th>PJ</th><th>PG</th><th>PE</th><th>PP</th><th>DG</th><th>PTS</th></tr></thead>
          <tbody>
            ${rows.map((r, i) => `<tr style="${r.id === myClub.id ? "background:rgba(6,182,212,0.18);font-weight:bold;" : ""}">
              <td>${i + 1}</td><td>${r.name}</td><td>${r.pj}</td><td>${r.pg}</td><td>${r.pe}</td><td>${r.pp}</td><td>${r.gf - r.gc}</td><td><strong>${r.pts}</strong></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderClub(save, myClub) {
    return `
      <div class="fm-kpi-row">
        <div class="fm-kpi"><small>Objetivo</small><strong style="font-size:0.9rem;">${save.objective}</strong></div>
        <div class="fm-kpi"><small>Estadio</small><strong>Nivel ${myClub.stadiumLevel}</strong></div>
        <div class="fm-kpi"><small>Entrenamiento</small><strong>Nivel ${myClub.trainingLevel}</strong></div>
      </div>`;
  }

  window.CareerPro = {
    init() {
      loadStorage();
      const natSel = document.getElementById("mgrNatSelect");
      if (natSel && window.CareerDB) natSel.innerHTML = window.CareerDB.COUNTRIES.map(c => `<option value="${c.code}">${c.flag} ${c.name}</option>`).join("");
      const clubSel = document.getElementById("mgrClubSelect");
      if (clubSel && window.CareerDB) clubSel.innerHTML = window.CareerDB.CLUBS.map(c => {
        const lg = window.CareerDB.LEAGUES.find(l => l.id === c.league);
        return `<option value="${c.id}">${lg?.flag || ""} ${c.name} (${c.budget} M€)</option>`;
      }).join("");
      render();
    },
    switchSlot(s) { state.activeSlot = s; saveStorage(); render(); },
    createNewCareer,
    setTab(t) { activeTab = t; render(); },
    setFormation(f) { const s = currentSave(); if (!s) return; s.formation = f; s.lineup = autoLineup(getClub(s, s.teamId), f); saveStorage(); render(); },
    setTactic(k, v) { const s = currentSave(); if (!s) return; s[k] = v; saveStorage(); render(); },
    swapSelect(id) {
      const s = currentSave(); if (!s) return;
      if (!selectedPlayerId) { selectedPlayerId = id; render(); return; }
      if (selectedPlayerId === id) { selectedPlayerId = null; render(); return; }
      const i1 = s.lineup.indexOf(selectedPlayerId), i2 = s.lineup.indexOf(id);
      if (i1 !== -1 && i2 === -1) s.lineup[i1] = id; else if (i2 !== -1 && i1 === -1) s.lineup[i2] = selectedPlayerId;
      selectedPlayerId = null; saveStorage(); render();
    },
    toggleTransferList(id) {
      const s = currentSave(); if (!s) return;
      const pl = getClub(s, s.teamId).squad.find(p => p.id === id);
      if (pl) { pl.transferListed = !pl.transferListed; saveStorage(); render(); }
    },
    setMktMode(m) { mktMode = m; mktPage = 0; render(); },
    setMktPage(p) { mktPage = Math.max(0, p); render(); },
    editAvatar() {
      const s = currentSave(); if (!s || !window.AvatarCreator) return;
      const c = getClub(s, s.teamId);
      window.AvatarCreator.openModal(s.avatar, "manager", [c.color, c.color2], cfg => { s.avatar = cfg; saveStorage(); render(); });
    },
    setMktQuery(v) { mktQuery = v; render(); },
    setMktPos(v) { mktPos = v; render(); },
    toggleRealistic(v) { mktRealistic = v; render(); },
    negotiateTransfer(clubId, playerId) {
      const s = currentSave(); if (!s) return;
      const my = getClub(s, s.teamId), seller = getClub(s, clubId);
      const idx = seller.squad.findIndex(p => p.id === playerId); if (idx === -1) return;
      const pl = seller.squad[idx];
      if (my.budget < pl.value) return alert(`Necesitas ${pl.value} M€ (tienes ${my.budget} M€).`);
      my.budget = Number((my.budget - pl.value).toFixed(2));
      seller.squad.splice(idx, 1);
      my.squad.push(pl);
      saveStorage(); alert(`¡Fichado ${pl.name} por ${pl.value} M€!`); render();
    },
    requestLoan(clubId, playerId) {
      const s = currentSave(); if (!s) return;
      const my = getClub(s, s.teamId), seller = getClub(s, clubId);
      const idx = seller.squad.findIndex(p => p.id === playerId); if (idx === -1) return;
      const pl = seller.squad[idx];
      const fee = Number((pl.value * 0.15).toFixed(2));
      if (my.budget < fee) return alert(`Necesitas ${fee} M€ para la cesión.`);
      my.budget = Number((my.budget - fee).toFixed(2));
      seller.squad.splice(idx, 1);
      my.squad.push({ ...pl, onLoan: true });
      saveStorage(); alert(`¡Cesión cerrada! ${pl.name} llega 1 temporada por ${fee} M€.`); render();
    },
    preContract(clubId, playerId) {
      const s = currentSave(); if (!s) return;
      const my = getClub(s, s.teamId), seller = getClub(s, clubId);
      const pl = seller.squad.find(p => p.id === playerId); if (!pl) return;
      alert(`Pre-contrato Bosman firmado con ${pl.name}. Se unirá gratis la próxima temporada.`);
    },
    signFree(id) {
      const s = currentSave(); if (!s) return;
      const idx = s.freeAgents.findIndex(p => p.id === id); if (idx === -1) return;
      const [pl] = s.freeAgents.splice(idx, 1);
      getClub(s, s.teamId).squad.push(pl);
      saveStorage(); render();
    },
    sendScout() {
      const s = currentSave(); if (!s) return;
      s.scoutWeeksLeft = 2; saveStorage(); render();
    },
    signScouted(id) {
      const s = currentSave(); if (!s) return;
      const my = getClub(s, s.teamId);
      const idx = s.scouted.findIndex(p => p.id === id); if (idx === -1) return;
      const pl = s.scouted[idx];
      if (my.budget < pl.value) return alert("Presupuesto insuficiente.");
      my.budget = Number((my.budget - pl.value).toFixed(2));
      s.scouted.splice(idx, 1);
      my.squad.push(pl);
      saveStorage(); render();
    },
    generateYouth() {
      const s = currentSave(); if (!s) return;
      if (s.youthSeason === s.season) return alert("Ya subiste 2 canteranos esta temporada.");
      const my = getClub(s, s.teamId);
      ["DEF", "DEL"].forEach((pos, i) => my.squad.push({ id: `y_${Date.now()}_${i}`, name: `Canterano ${my.short} #${i + 1}`, pos, age: 17, ovr: 61, pot: 80, nat: s.nat, value: 0.3, clause: 1.5, fitness: 100, moral: 90, contract: 2030 }));
      s.youthSeason = s.season; saveStorage(); render();
    },
    playNext: startNextMatch,
    setSpeed(sp) { if (sim) { sim.speed = sp; runSimLoop(); } },
    togglePause() { if (!sim) return; sim.paused = !sim.paused; document.getElementById("simPauseBtn").textContent = sim.paused ? "▶ Reanudar" : "⏸ Pausa"; },
    halftimeTalk(boost, label) {
      if (!sim) return;
      sim.talkBoost = boost;
      sim.paused = false;
      document.getElementById("simHalftimeBox").style.display = "none";
      sim.events.unshift(`🗣️ Charla al descanso: "${label}" (+${boost} moral).`);
      updateSimUI();
    },
    openPlayerTalk(id) {
      const s = currentSave(); if (!s) return;
      const pl = getClub(s, s.teamId).squad.find(p => p.id === id); if (!pl) return;
      document.getElementById("plrTalkModal")?.remove();
      const d = document.createElement("div");
      d.id = "plrTalkModal";
      d.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
      d.innerHTML = `<div style="background:#121829;border:1px solid #7c3aed;border-radius:14px;max-width:460px;width:100%;padding:16px;color:#f3f4f6;">
        <h3>💬 Despacho: ${pl.name} (${pl.moral}%)</h3>
        <p style="font-size:0.85rem;color:#94a3b8;margin:6px 0 12px;">Motivo: ${pl.moralReason || "Estado normal en el vestuario"}</p>
        <div style="display:grid;gap:8px;">
          <button class="btn btn-green" onclick="CareerPro.applyTalk('${id}',8,'Motivado tras charla en el despacho')">Motivar y respaldar (+8% moral)</button>
          <button class="btn btn-gold" onclick="CareerPro.applyTalk('${id}',10,'Promesa de minutos en próximos 3 partidos')">Prometer minutos (+10% moral)</button>
          <button class="btn" onclick="CareerPro.applyTalk('${id}',-4,'Exigencia de profesionalidad')">Exigir profesionalidad</button>
          <button class="btn" onclick="CareerPro.applyTalk('${id}',6,'Elogiado públicamente en prensa')">Elogiar en prensa (+6% moral)</button>
          <button class="btn" onclick="CareerPro.setCaptain('${id}')">©️ Nombrar Capitán del Equipo</button>
          <button class="btn" onclick="document.getElementById('plrTalkModal').remove()">Cerrar</button>
        </div>
      </div>`;
      document.body.appendChild(d);
    },
    applyTalk(id, delta, reason) {
      const s = currentSave(); if (!s) return;
      const pl = getClub(s, s.teamId).squad.find(p => p.id === id); if (!pl) return;
      pl.moral = Math.max(10, Math.min(100, pl.moral + delta));
      pl.moralReason = reason;
      saveStorage();
      document.getElementById("plrTalkModal")?.remove();
      render();
    },
    setCaptain(id) {
      const s = currentSave(); if (!s) return;
      s.captainId = id;
      saveStorage();
      document.getElementById("plrTalkModal")?.remove();
      render();
    },
    closeSim() { if (sim && sim.timer) clearInterval(sim.timer); sim = null; document.getElementById("careerSimModal")?.remove(); render(); }
  };

  document.addEventListener("DOMContentLoaded", () => window.CareerPro.init());
})();
