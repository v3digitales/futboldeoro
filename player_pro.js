// player_pro.js — Carrera Jugador "Road to Glory" (Doble XP: XP-PRO + XP-LIFE + PlayStyles)
(function () {
  const SAVE_KEY = "futboldeoro_player_save_v1";
  const ARCHETYPES = {
    "Cazagoles": { Ritmo: 64, Tiro: 66, Pase: 58, Regate: 62, Defensa: 42, Físico: 62 },
    "Regateador": { Ritmo: 68, Tiro: 60, Pase: 61, Regate: 67, Defensa: 44, Físico: 56 },
    "Organizador": { Ritmo: 60, Tiro: 58, Pase: 67, Regate: 64, Defensa: 55, Físico: 58 },
    "Muro": { Ritmo: 58, Tiro: 48, Pase: 58, Regate: 52, Defensa: 67, Físico: 66 }
  };
  const PLAYSTYLES = [
    { id: "finesse", name: "Tiro Colocado", cost: 300 },
    { id: "rapid", name: "Regate Veloz", cost: 300 },
    { id: "incisive", name: "Pase Incisivo", cost: 300 },
    { id: "relentless", name: "Motor Incansable", cost: 350 },
    { id: "aerial", name: "Juego Aéreo", cost: 280 },
    { id: "leader", name: "Líder Nato", cost: 400 }
  ];

  let state = { activeSlot: "slot1", slots: { slot1: null, slot2: null, slot3: null } };
  let activeTab = "perfil";
  let matchModal = null;

  function loadStorage() { try { const r = localStorage.getItem(SAVE_KEY); if (r) { const p = JSON.parse(r); if (p && p.slots) state = p; } } catch {} }
  function saveStorage() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} }
  const currentSave = () => state.slots[state.activeSlot];

  function clubAvgOvr(club) {
    const top = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top.reduce((s, p) => s + p.ovr, 0) / top.length);
  }
  const xpCost = v => (v < 70 ? 100 : v < 78 ? 220 : v < 85 ? 450 : 900);

  function createPlayer() {
    const name = (document.getElementById("plrName")?.value || "").trim() || "Joven Promesa";
    const nat = document.getElementById("plrNatSelect")?.value || "PE";
    const pos = document.getElementById("plrPosSelect")?.value || "DEL";
    const arch = document.getElementById("plrArchSelect")?.value || "Cazagoles";
    const clubId = document.getElementById("plrClubSelect")?.value || "sba";
    const club = window.CareerDB.CLUBS.find(c => c.id === clubId) || window.CareerDB.CLUBS.find(c => clubAvgOvr(c) <= 71);

    state.slots[state.activeSlot] = {
      name, nat, pos, arch, age: 17, ovr: 63, pot: 90,
      clubId: club.id, week: 1, matches: 0, goals: 0, assists: 0,
      avgRating: 6.4, status: "Reserva", energy: 95,
      xpPro: 150, xpLife: 120, money: 15000, passiveIncome: 0, fans: 1200,
      languages: [nat], playstyles: [], staff: { physio: false, nutrition: false, trainer: false, agent: false },
      dtTrust: 65, sponsor: "Sin patrocinador",
      attrs: { ...ARCHETYPES[arch] },
      objectives: [{ text: "Nota >= 7.2" }, { text: "1 gol o asistencia" }, { text: "Energía > 65%" }],
      offers: []
    };
    saveStorage(); render();
  }

  function startInteractiveMatch() {
    const s = currentSave(); if (!s) return;
    matchModal = { minute: 0, goals: 0, assists: 0, rating: 6.4, log: ["⏱️ 0' Comienza el partido."], choicePending: false };
    renderMatchModal();
    advanceMatchStep();
  }

  function advanceMatchStep() {
    if (!matchModal || matchModal.choicePending) return;
    matchModal.minute += 30;
    if (matchModal.minute === 30 || matchModal.minute === 60) { matchModal.choicePending = true; renderMatchModal(); return; }
    finishInteractiveMatch();
  }

  function playMoment(choice) {
    const s = currentSave(); if (!s || !matchModal) return;
    matchModal.choicePending = false;
    let prob = 0.35 + (choice === 3 ? (s.attrs.Pase - 60) * 0.015 : (s.attrs.Tiro - 60) * 0.012);
    if (Math.random() < prob) {
      if (choice === 3) { matchModal.assists++; s.assists++; matchModal.rating += 0.7; matchModal.log.unshift(`🎯 ${matchModal.minute}' ¡Asistencia de ${s.name}!`); }
      else { matchModal.goals++; s.goals++; matchModal.rating += 1.0; matchModal.log.unshift(`⚽ ${matchModal.minute}' ¡GOOOL de ${s.name}!`); }
    } else {
      matchModal.rating = Math.max(5.5, matchModal.rating - 0.2);
      matchModal.log.unshift(`🧤 ${matchModal.minute}' Ocasión detenida por el portero.`);
    }
    renderMatchModal();
    setTimeout(advanceMatchStep, 450);
  }

  function finishInteractiveMatch() {
    const s = currentSave(); if (!s || !matchModal) return;
    const r = Number(Math.min(10, matchModal.rating).toFixed(1));
    s.matches++; s.week++;
    s.energy = Math.max(40, s.energy - (s.staff.nutrition ? 9 : 14));
    s.avgRating = Number(((s.avgRating * (s.matches - 1) + r) / s.matches).toFixed(2));

    let proGain = Math.round(r * 14) + matchModal.goals * 40 + matchModal.assists * 25;
    if (s.staff.trainer) proGain = Math.round(proGain * 1.2);
    const lifeGain = 35 + matchModal.goals * 20;
    s.xpPro += proGain;
    s.xpLife += lifeGain;
    s.money += 2500 + s.passiveIncome;
    s.fans += 150 + matchModal.goals * 400;
    if (s.ovr >= 74) s.status = "Titular Indiscutible"; else if (s.ovr >= 67) s.status = "Rotación";

    if (s.week % 6 === 0) {
      const cands = window.CareerDB.CLUBS.filter(c => c.id !== s.clubId && clubAvgOvr(c) <= s.ovr + 5 && clubAvgOvr(c) >= s.ovr - 4);
      s.offers = cands.slice(0, 2).map(c => ({ clubId: c.id, clubName: c.name }));
    }
    matchModal.log.unshift(`🏁 90' Nota: ${r} | +${proGain} XP-PRO | +${lifeGain} XP-LIFE`);
    saveStorage();
    renderMatchModal(true);
  }

  function renderMatchModal(done = false) {
    document.getElementById("plrMatchModal")?.remove();
    const div = document.createElement("div");
    div.id = "plrMatchModal";
    div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";
    div.innerHTML = `<div style="background:#121829;border:1px solid #06b6d4;border-radius:16px;max-width:560px;width:100%;padding:16px;color:#f3f4f6;">
      <h3 style="color:#06b6d4;margin-bottom:8px;">⚡ Momento Clave — ${matchModal.minute}' (Nota ${matchModal.rating.toFixed(1)})</h3>
      ${matchModal.choicePending ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
        <button class="btn btn-green" onclick="PlayerPro.playMoment(1)">1. Disparo colocado</button>
        <button class="btn btn-gold" onclick="PlayerPro.playMoment(2)">2. Cañonazo raso</button>
        <button class="btn" onclick="PlayerPro.playMoment(3)">3. Pase de la muerte</button>
        <button class="btn" onclick="PlayerPro.playMoment(4)">4. Regate al portero</button>
      </div>` : ""}
      <div style="background:#0b0f19;padding:10px;border-radius:8px;max-height:140px;overflow-y:auto;font-size:0.85rem;">
        ${matchModal.log.map(l => `<div style="padding:3px 0;">${l}</div>`).join("")}
      </div>
      ${done ? `<div style="text-align:right;margin-top:10px;"><button class="btn btn-green" onclick="PlayerPro.closeMatch()">✅ Continuar</button></div>` : ""}
    </div>`;
    document.body.appendChild(div);
  }

  function render() {
    const container = document.getElementById("playerActive"); if (!container) return;
    const slotSel = document.getElementById("plrSaveSelect");
    if (slotSel) slotSel.innerHTML = ["slot1", "slot2", "slot3"].map(sl => {
      const sv = state.slots[sl];
      return `<option value="${sl}" ${state.activeSlot === sl ? "selected" : ""}>${sv ? `${sl.toUpperCase()}: ${sv.name} (${sv.ovr})` : `${sl.toUpperCase()}: Vacío`}</option>`;
    }).join("");

    const s = currentSave();
    if (!s) { container.innerHTML = `<div style="padding:20px;text-align:center;color:#94a3b8;background:#0b0f19;border-radius:12px;">Crea tu futbolista para empezar tu <strong>Road to Glory</strong>.</div>`; return; }

    const club = window.CareerDB.CLUBS.find(c => c.id === s.clubId) || window.CareerDB.CLUBS[0];
    let mainHtml = "";

    if (activeTab === "perfil") {
      mainHtml = `
        <div class="fm-kpi-row">
          <div class="fm-kpi"><small>Media (OVR)</small><strong style="color:#06b6d4;">${s.ovr}</strong></div>
          <div class="fm-kpi"><small>XP-PRO (Césped)</small><strong style="color:#10b981;">${s.xpPro}</strong></div>
          <div class="fm-kpi"><small>XP-LIFE (Marca)</small><strong style="color:#c4b5fd;">${s.xpLife}</strong></div>
          <div class="fm-kpi"><small>Dinero / Fans</small><strong>${(s.money/1000).toFixed(1)}k€ / ${s.fans}</strong></div>
        </div>
        <h4 style="margin-bottom:6px;">Atributos (Gasta XP-PRO)</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:12px;">
          ${Object.entries(s.attrs).map(([k, v]) => {
            const c = xpCost(v);
            return `<div class="fm-kpi" style="display:flex;justify-content:space-between;align-items:center;">
              <div><small>${k}</small><strong>${v}</strong></div>
              <button class="btn btn-gold" ${s.xpPro < c ? "disabled" : ""} onclick="PlayerPro.upgradeAttr('${k}')">+1 (${c})</button>
            </div>`;
          }).join("")}
        </div>
        <h4 style="margin-bottom:6px;">PlayStyles EA FC 27 (Gasta XP-PRO)</h4>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${PLAYSTYLES.map(ps => {
            const owned = s.playstyles.includes(ps.id);
            return `<button class="btn ${owned ? "btn-green" : ""}" ${owned || s.xpPro < ps.cost ? "disabled" : ""} onclick="PlayerPro.buyPlaystyle('${ps.id}',${ps.cost})">${owned ? "✅ " : ""}${ps.name} (${ps.cost} XP)</button>`;
          }).join("")}
        </div>`;
    } else if (activeTab === "vida") {
      mainHtml = `
        <h4 style="margin-bottom:8px;">Vida y Entorno (Gasta XP-LIFE: ${s.xpLife} | Dinero: ${s.money} €)</h4>
        <div style="display:grid;gap:8px;">
          <button class="btn" onclick="PlayerPro.lifeAction('lang')">🗣️ Aprender Idioma Extranjero (-80 XP-LIFE)</button>
          <button class="btn" onclick="PlayerPro.lifeAction('marketing')">📱 Campaña Marketing y Redes (-60 XP-LIFE -> +800 Fans)</button>
          <button class="btn btn-gold" onclick="PlayerPro.lifeAction('invest')">🏢 Invertir en Negocio (-100 XP-LIFE, -5.000 € -> +1.500 €/sem)</button>
          <button class="btn btn-green" onclick="PlayerPro.lifeAction('trainer')">🏋️ Contratar Entrenador Personal (-120 XP-LIFE -> +20% XP-PRO)</button>
          <button class="btn" onclick="PlayerPro.lifeAction('rest')">💆 Fisioterapia Privada (+25% Energía)</button>
        </div>`;
    } else {
      mainHtml = `<h4 style="margin-bottom:8px;">Ofertas de Traspaso</h4>
        ${s.offers.length ? s.offers.map(o => `<div style="display:flex;justify-content:space-between;background:#0b0f19;padding:10px;border-radius:8px;margin-bottom:6px;">
          <strong>${o.clubName}</strong><button class="btn btn-green" onclick="PlayerPro.acceptOffer('${o.clubId}')">Fichar</button>
        </div>`).join("") : `<p style="color:#94a3b8;">Sin ofertas nuevas todavía.</p>`}`;
    }

    container.innerHTML = `
      <div class="fm-shell">
        <aside class="fm-sidebar">
          <div class="fm-club-card">
            ${window.AvatarCreator ? window.AvatarCreator.renderSVG(s.avatar, [club.color, club.color2], "player", 46) : ""}
            <div>
              <div style="font-weight:700;">${s.name}</div>
              <div style="font-size:0.78rem;color:#94a3b8;">${s.arch} · ${s.pos} · ${club.name}</div>
              <button class="btn" style="padding:2px 6px;font-size:0.72rem;margin-top:3px;" onclick="PlayerPro.editAvatar()">🎨 Avatar</button>
            </div>
          </div>
          <button class="fm-nav-btn ${activeTab === "perfil" ? "active" : ""}" onclick="PlayerPro.setTab('perfil')">⚡ XP-PRO & PlayStyles</button>
          <button class="fm-nav-btn ${activeTab === "vida" ? "active" : ""}" onclick="PlayerPro.setTab('vida')">🌍 Vida y Entorno (XP-LIFE)</button>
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
        clubSel.innerHTML = eligible.map(c => `<option value="${c.id}">${c.name} (OVR ${clubAvgOvr(c)})</option>`).join("");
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
      const c = xpCost(s.attrs[k]); if (s.xpPro < c) return;
      s.xpPro -= c; s.attrs[k] = Math.min(99, s.attrs[k] + 1);
      const vals = Object.values(s.attrs);
      s.ovr = Math.min(s.pot, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) + 2);
      saveStorage(); render();
    },
    buyPlaystyle(id, cost) {
      const s = currentSave(); if (!s || s.xpPro < cost || s.playstyles.includes(id)) return;
      s.xpPro -= cost; s.playstyles.push(id); saveStorage(); render();
    },
    lifeAction(type) {
      const s = currentSave(); if (!s) return;
      if (type === "lang" && s.xpLife >= 80) { s.xpLife -= 80; s.languages.push("EN"); }
      if (type === "marketing" && s.xpLife >= 60) { s.xpLife -= 60; s.fans += 800; }
      if (type === "invest" && s.xpLife >= 100 && s.money >= 5000) { s.xpLife -= 100; s.money -= 5000; s.passiveIncome += 1500; }
      if (type === "trainer" && s.xpLife >= 120) { s.xpLife -= 120; s.staff.trainer = true; }
      if (type === "rest") { s.energy = Math.min(100, s.energy + 25); }
      saveStorage(); render();
    },
    acceptOffer(id) { const s = currentSave(); if (!s) return; s.clubId = id; s.offers = []; saveStorage(); render(); },
    editAvatar() {
      const s = currentSave(); if (!s || !window.AvatarCreator) return;
      const club = window.CareerDB.CLUBS.find(c => c.id === s.clubId) || window.CareerDB.CLUBS[0];
      window.AvatarCreator.openModal(s.avatar, "player", [club.color, club.color2], cfg => { s.avatar = cfg; saveStorage(); render(); });
    },
    setTab(t) { activeTab = t; render(); }
  };

  document.addEventListener("DOMContentLoaded", () => window.PlayerPro.init());
})();
