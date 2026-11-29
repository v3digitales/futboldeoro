// player_pro.js — Carrera Jugador "Road to Glory" (XP Progresiva, Arquetipos, 3 Objetivos DT y Momentos Jugables)
(function () {
  const SAVE_KEY = "futboldeoro_player_save_v1";
  const ARCHETYPES = {
    "Cazagoles": { Ritmo: 64, Tiro: 66, Pase: 58, Regate: 62, Defensa: 42, Físico: 62 },
    "Regateador": { Ritmo: 68, Tiro: 60, Pase: 61, Regate: 67, Defensa: 44, Físico: 56 },
    "Organizador": { Ritmo: 60, Tiro: 58, Pase: 67, Regate: 64, Defensa: 55, Físico: 58 },
    "Muro": { Ritmo: 58, Tiro: 48, Pase: 58, Regate: 52, Defensa: 67, Físico: 66 }
  };

  let state = { activeSlot: "slot1", slots: { slot1: null, slot2: null, slot3: null } };
  let activeTab = "perfil";
  let matchModal = null;

  function loadStorage() {
    try { const r = localStorage.getItem(SAVE_KEY); if (r) { const p = JSON.parse(r); if (p && p.slots) state = p; } } catch {}
  }
  function saveStorage() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }
  const currentSave = () => state.slots[state.activeSlot];

  function clubAvgOvr(club) {
    const top = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top.reduce((s, p) => s + p.ovr, 0) / top.length);
  }

  function xpCost(val) {
    if (val < 70) return 100;
    if (val < 78) return 220;
    if (val < 85) return 450;
    return 900;
  }

  function genObjectives() {
    return [
      { text: "Lograr valoración >= 7.2", done: false },
      { text: "Participar en al menos 1 gol/asistencia", done: false },
      { text: "Terminar con energía > 65%", done: false }
    ];
  }

  function createPlayer() {
    const name = (document.getElementById("plrName")?.value || "").trim() || "Joven Promesa";
    const nat = document.getElementById("plrNatSelect")?.value || "PE";
    const pos = document.getElementById("plrPosSelect")?.value || "DEL";
    const arch = document.getElementById("plrArchSelect")?.value || "Cazagoles";
    const clubId = document.getElementById("plrClubSelect")?.value || "sba";
    const club = window.CareerDB.CLUBS.find(c => c.id === clubId) || window.CareerDB.CLUBS.find(c => clubAvgOvr(c) <= 71);

    const save = {
      name, nat, pos, arch, age: 17, ovr: 63, pot: 90,
      clubId: club.id, week: 1, matches: 0, goals: 0, assists: 0,
      avgRating: 6.4, status: "Reserva", energy: 95, xp: 150,
      dtTrust: 65, sponsor: "Sin patrocinador",
      attrs: { ...ARCHETYPES[arch] },
      objectives: genObjectives(),
      caps: 0, offers: []
    };
    state.slots[state.activeSlot] = save;
    saveStorage();
    render();
  }

  function startInteractiveMatch() {
    const s = currentSave(); if (!s) return;
    matchModal = { minute: 0, goals: 0, assists: 0, rating: 6.4, log: ["⏱️ 0' Comienza el partido. ¡Demuestra al míster lo que vales!"], choicePending: false };
    renderMatchModal();
    advanceMatchStep();
  }

  function advanceMatchStep() {
    if (!matchModal || matchModal.choicePending) return;
    matchModal.minute += 30;
    if (matchModal.minute === 30 || matchModal.minute === 60) {
      matchModal.choicePending = true;
      renderMatchModal();
      return;
    }
    finishInteractiveMatch();
  }

  function playMoment(choice) {
    const s = currentSave(); if (!s || !matchModal) return;
    matchModal.choicePending = false;
    let successProb = 0.35;
    if (choice === 1) successProb += (s.attrs.Tiro - 60) * 0.012;
    if (choice === 2) successProb += (s.attrs.Tiro - 58) * 0.01;
    if (choice === 3) successProb += (s.attrs.Pase - 60) * 0.015;
    if (choice === 4) successProb += (s.attrs.Regate - 60) * 0.014;

    if (Math.random() < successProb) {
      if (choice === 3) {
        matchModal.assists += 1; s.assists += 1; matchModal.rating += 0.7;
        matchModal.log.unshift(`🎯 ${matchModal.minute}' ¡Asistencia milimétrica de ${s.name}!`);
      } else {
        matchModal.goals += 1; s.goals += 1; matchModal.rating += 1.0;
        matchModal.log.unshift(`⚽ ${matchModal.minute}' ¡GOOOL de ${s.name}! Definición impecable.`);
      }
    } else {
      matchModal.rating = Math.max(5.5, matchModal.rating - 0.2);
      matchModal.log.unshift(`🧤 ${matchModal.minute}' El portero rival detiene la acción de ${s.name}.`);
    }
    renderMatchModal();
    setTimeout(advanceMatchStep, 500);
  }

  function finishInteractiveMatch() {
    const s = currentSave(); if (!s || !matchModal) return;
    const finalRating = Number(Math.min(10, matchModal.rating).toFixed(1));
    s.matches += 1;
    s.week += 1;
    s.energy = Math.max(40, s.energy - 14);
    s.avgRating = Number(((s.avgRating * (s.matches - 1) + finalRating) / s.matches).toFixed(2));

    let earnedXP = Math.round(finalRating * 15) + matchModal.goals * 40 + matchModal.assists * 25;
    if (finalRating >= 7.2) { s.dtTrust = Math.min(100, s.dtTrust + 4); earnedXP += 40; }
    else { s.dtTrust = Math.max(10, s.dtTrust - 3); }

    s.xp += earnedXP;
    if (s.ovr >= 74) s.status = "Titular Indiscutible";
    else if (s.ovr >= 67) s.status = "Rotación";

    s.objectives = genObjectives();
    if (s.week % 6 === 0) {
      const cands = window.CareerDB.CLUBS.filter(c => c.id !== s.clubId && clubAvgOvr(c) <= s.ovr + 5 && clubAvgOvr(c) >= s.ovr - 4);
      s.offers = cands.slice(0, 2).map(c => ({ clubId: c.id, clubName: c.name }));
    }

    matchModal.log.unshift(`🏁 90' Fin del partido. Nota: ${finalRating} | +${earnedXP} XP`);
    saveStorage();
    renderMatchModal(true);
  }

  function renderMatchModal(done = false) {
    document.getElementById("plrMatchModal")?.remove();
    const div = document.createElement("div");
    div.id = "plrMatchModal";
    div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    div.innerHTML = `
      <div style="background:#121829;border:1px solid #06b6d4;border-radius:16px;max-width:560px;width:100%;padding:16px;color:#f3f4f6;">
        <h3 style="color:#06b6d4;margin-bottom:8px;">⚡ Momentos Clave — Minuto ${matchModal.minute}' (Nota: ${matchModal.rating.toFixed(1)})</h3>
        ${matchModal.choicePending ? `
          <div style="background:#0b0f19;padding:12px;border-radius:10px;margin-bottom:10px;border:1px solid #7c3aed;">
            <strong>¡Balón decisivo en el área! Elige tu acción:</strong>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
              <button class="btn btn-green" onclick="PlayerPro.playMoment(1)">1. Disparo colocado</button>
              <button class="btn btn-gold" onclick="PlayerPro.playMoment(2)">2. Cañonazo raso</button>
              <button class="btn" onclick="PlayerPro.playMoment(3)">3. Pase de la muerte</button>
              <button class="btn" onclick="PlayerPro.playMoment(4)">4. Regate al portero</button>
            </div>
          </div>` : ""}
        <div style="background:#0b0f19;padding:10px;border-radius:8px;max-height:150px;overflow-y:auto;font-size:0.85rem;">
          ${matchModal.log.map(l => `<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.06);">${l}</div>`).join("")}
        </div>
        ${done ? `<div style="text-align:right;margin-top:10px;"><button class="btn btn-green" onclick="PlayerPro.closeMatch()">✅ Continuar</button></div>` : ""}
      </div>`;
    document.body.appendChild(div);
  }

  function render() {
    const container = document.getElementById("playerActive");
    if (!container) return;

    const slotSel = document.getElementById("plrSaveSelect");
    if (slotSel) {
      slotSel.innerHTML = ["slot1", "slot2", "slot3"].map(sl => {
        const sv = state.slots[sl];
        const lbl = sv ? `${sl.toUpperCase()}: ${sv.name} (${sv.ovr} OVR)` : `${sl.toUpperCase()}: Vacío`;
        return `<option value="${sl}" ${state.activeSlot === sl ? "selected" : ""}>${lbl}</option>`;
      }).join("");
    }

    const s = currentSave();
    if (!s) {
      container.innerHTML = `<div style="padding:20px;text-align:center;color:#94a3b8;background:#0b0f19;border-radius:12px;">Crea tu futbolista (17 años, 63 OVR) en un club humilde (OVR &le; 71) y haz tu <strong>Road to Glory</strong>.</div>`;
      return;
    }

    const club = window.CareerDB.CLUBS.find(c => c.id === s.clubId) || window.CareerDB.CLUBS[0];
    const natObj = window.CareerDB.COUNTRIES.find(c => c.code === s.nat);

    let mainHtml = "";
    if (activeTab === "perfil") {
      mainHtml = `
        <div class="fm-kpi-row">
          <div class="fm-kpi"><small>Media (OVR)</small><strong style="color:#06b6d4;">${s.ovr}</strong></div>
          <div class="fm-kpi"><small>XP Disponible</small><strong style="color:#eab308;">${s.xp} XP</strong></div>
          <div class="fm-kpi"><small>Energía / DT</small><strong>${s.energy}% / ${s.dtTrust}%</strong></div>
          <div class="fm-kpi"><small>Estatus</small><strong style="font-size:0.88rem;color:#10b981;">${s.status}</strong></div>
        </div>
        <div style="background:#0b0f19;padding:10px;border-radius:8px;margin-bottom:10px;font-size:0.85rem;">
          <strong>📋 Objetivos del Entrenador:</strong> ${s.objectives.map(o => o.text).join(" · ")}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;">
          ${Object.entries(s.attrs).map(([k, v]) => {
            const cost = xpCost(v);
            return `<div class="fm-kpi" style="display:flex;justify-content:space-between;align-items:center;">
              <div><small>${k}</small><strong>${v}</strong></div>
              <button class="btn btn-gold" ${s.xp < cost ? "disabled" : ""} onclick="PlayerPro.upgradeAttr('${k}')">+1 (${cost} XP)</button>
            </div>`;
          }).join("")}
        </div>`;
    } else if (activeTab === "vida") {
      mainHtml = `
        <h4 style="margin-bottom:8px;">Vida Fuera del Campo y Patrocinios (${s.sponsor})</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-gold" onclick="PlayerPro.lifeAction('train')">🏋️ Entrenamiento Extra (+60 XP, -12% Energía)</button>
          <button class="btn btn-green" onclick="PlayerPro.lifeAction('rest')">💆 Fisioterapia (+25% Energía)</button>
          <button class="btn" onclick="PlayerPro.lifeAction('press')">🎙️ Rueda de Prensa (+5% Confianza DT)</button>
          <button class="btn" onclick="PlayerPro.lifeAction('boots')">👟 Firmar Patrocinio Botas</button>
        </div>`;
    } else {
      mainHtml = `
        <h4 style="margin-bottom:8px;">Ofertas de Traspaso</h4>
        ${s.offers.length ? s.offers.map(o => `<div style="display:flex;justify-content:space-between;background:#0b0f19;padding:10px;border-radius:8px;margin-bottom:6px;">
          <strong>${o.clubName}</strong><button class="btn btn-green" onclick="PlayerPro.acceptOffer('${o.clubId}')">Fichar</button>
        </div>`).join("") : `<p style="color:#94a3b8;">Sin ofertas nuevas todavía.</p>`}`;
    }

    container.innerHTML = `
      <div class="fm-shell">
        <aside class="fm-sidebar">
          <div class="fm-club-card">
            <div>
              <div style="font-weight:700;font-size:1rem;">${natObj?.flag || ""} ${s.name}</div>
              <div style="font-size:0.78rem;color:#94a3b8;">${s.arch} · ${s.pos} · ${club.name}</div>
            </div>
          </div>
          <button class="fm-nav-btn ${activeTab === "perfil" ? "active" : ""}" onclick="PlayerPro.setTab('perfil')">⚡ Atributos y XP</button>
          <button class="fm-nav-btn ${activeTab === "vida" ? "active" : ""}" onclick="PlayerPro.setTab('vida')">🏋️ Vida y Prensa</button>
          <button class="fm-nav-btn ${activeTab === "ofertas" ? "active" : ""}" onclick="PlayerPro.setTab('ofertas')">📩 Ofertas</button>
          <button class="fm-continue-btn" onclick="PlayerPro.playMatch()">▶ Jugar Partido (Sem ${s.week})</button>
        </aside>
        <main class="fm-main">${mainHtml}</main>
      </div>`;
  }

  window.PlayerPro = {
    init() {
      loadStorage();
      const natSel = document.getElementById("plrNatSelect");
      if (natSel && window.CareerDB) natSel.innerHTML = window.CareerDB.COUNTRIES.map(c => `<option value="${c.code}">${c.flag} ${c.name}</option>`).join("");
      const clubSel = document.getElementById("plrClubSelect");
      if (clubSel && window.CareerDB) {
        const eligible = window.CareerDB.CLUBS.filter(c => clubAvgOvr(c) <= 71);
        clubSel.innerHTML = eligible.map(c => {
          const lg = window.CareerDB.LEAGUES.find(l => l.id === c.league);
          return `<option value="${c.id}">${lg?.flag || ""} ${c.name} (OVR ${clubAvgOvr(c)})</option>`;
        }).join("");
      }
      render();
    },
    switchSlot(sl) { state.activeSlot = sl; saveStorage(); render(); },
    createPlayer,
    playMatch: startInteractiveMatch,
    playMoment,
    closeMatch() { matchModal = null; document.getElementById("plrMatchModal")?.remove(); render(); },
    upgradeAttr(k) {
      const s = currentSave(); if (!s) return;
      const cost = xpCost(s.attrs[k]);
      if (s.xp < cost) return;
      s.xp -= cost;
      s.attrs[k] = Math.min(99, s.attrs[k] + 1);
      const vals = Object.values(s.attrs);
      s.ovr = Math.min(s.pot, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) + 2);
      saveStorage(); render();
    },
    lifeAction(type) {
      const s = currentSave(); if (!s) return;
      if (type === "train") { s.xp += 60; s.energy = Math.max(20, s.energy - 12); }
      if (type === "rest") { s.energy = Math.min(100, s.energy + 25); }
      if (type === "press") { s.dtTrust = Math.min(100, s.dtTrust + 5); }
      if (type === "boots") { s.sponsor = "Nike Mercurial Pro"; }
      saveStorage(); render();
    },
    acceptOffer(id) { const s = currentSave(); if (!s) return; s.clubId = id; s.offers = []; saveStorage(); render(); },
    setTab(t) { activeTab = t; render(); }
  };

  document.addEventListener("DOMContentLoaded", () => window.PlayerPro.init());
})();
