// player_pro.js — Carrera Jugador "Road to Glory" (FM26/27)
(function () {
  const SAVE_KEY = "futboldeoro_player_save_v1";
  let state = { activeSlot: "slot1", slots: { slot1: null, slot2: null, slot3: null } };
  let activeTab = "perfil";

  function loadStorage() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.slots) state = p;
      }
    } catch {}
  }
  function saveStorage() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
  }
  const currentSave = () => state.slots[state.activeSlot];

  function clubAvgOvr(club) {
    const top = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 11);
    return Math.round(top.reduce((s, p) => s + p.ovr, 0) / top.length);
  }

  function createPlayer() {
    const name = (document.getElementById("plrName")?.value || "").trim() || "Joven Promesa";
    const nat = document.getElementById("plrNatSelect")?.value || "PE";
    const pos = document.getElementById("plrPosSelect")?.value || "DEL";
    const clubId = document.getElementById("plrClubSelect")?.value || "sba";
    const club = window.CareerDB.CLUBS.find(c => c.id === clubId) || window.CareerDB.CLUBS.find(c => clubAvgOvr(c) <= 71);

    const save = {
      name, nat, pos, age: 17, ovr: 63, pot: 90,
      clubId: club.id,
      week: 1, matches: 0, goals: 0, assists: 0,
      avgRating: 6.5, status: "Reserva",
      skillPoints: 2,
      attrs: { Ritmo: 66, Tiro: 62, Pase: 61, Regate: 64, Defensa: 52, Físico: 60 },
      caps: 0,
      offers: []
    };
    state.slots[state.activeSlot] = save;
    saveStorage();
    render();
  }

  function advanceWeek() {
    const s = currentSave();
    if (!s) return;
    s.week += 1;
    s.matches += 1;

    const rating = Number((6.1 + Math.random() * 2.4 + (s.ovr - 62) * 0.03).toFixed(1));
    s.avgRating = Number(((s.avgRating * (s.matches - 1) + rating) / s.matches).toFixed(2));
    if (s.pos === "DEL" || s.pos === "MED") {
      if (Math.random() < (s.pos === "DEL" ? 0.42 : 0.22)) s.goals += 1;
      if (Math.random() < 0.25) s.assists += 1;
    }
    s.skillPoints += rating >= 7.5 ? 2 : 1;
    if (s.ovr >= 74) s.status = "Titular Indiscutible";
    else if (s.ovr >= 67) s.status = "Rotación";

    // Selección nacional
    if (s.ovr >= 75 && Math.random() < 0.25) s.caps += 1;

    // Ofertas de traspaso según OVR
    if (s.week % 5 === 0) {
      const candidates = window.CareerDB.CLUBS.filter(c => c.id !== s.clubId && clubAvgOvr(c) <= s.ovr + 6 && clubAvgOvr(c) >= s.ovr - 4);
      s.offers = candidates.slice(0, 2).map(c => ({ clubId: c.id, clubName: c.name, role: "Rotación / Titular" }));
    }

    saveStorage();
    render();
  }

  function upgradeAttr(key) {
    const s = currentSave();
    if (!s || s.skillPoints <= 0) return;
    s.attrs[key] = Math.min(99, s.attrs[key] + 1);
    s.skillPoints -= 1;
    const vals = Object.values(s.attrs);
    s.ovr = Math.min(s.pot, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) + 2);
    saveStorage();
    render();
  }

  function acceptOffer(clubId) {
    const s = currentSave();
    if (!s) return;
    s.clubId = clubId;
    s.offers = [];
    s.status = "Rotación";
    saveStorage();
    render();
  }

  function exportSave() {
    const s = currentSave();
    if (!s) return alert("No hay partida de jugador activa.");
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `futboldeoro_jugador_${state.activeSlot}.json`;
    a.click();
  }

  function importSave(input) {
    const f = input.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = e => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed.attrs || !parsed.clubId) throw new Error("Invalid");
        state.slots[state.activeSlot] = parsed;
        saveStorage();
        render();
      } catch { alert("Archivo JSON inválido."); }
    };
    r.readAsText(f);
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
          <div class="fm-kpi"><small>Valoración Media</small><strong>${s.avgRating}</strong></div>
          <div class="fm-kpi"><small>Goles / Asist.</small><strong>${s.goals} / ${s.assists}</strong></div>
          <div class="fm-kpi"><small>Estatus</small><strong style="font-size:0.9rem;color:#10b981;">${s.status}</strong></div>
        </div>
        <h4 style="margin-bottom:8px;">Árbol de Atributos (Puntos disponibles: <span style="color:#eab308;">${s.skillPoints}</span>)</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
          ${Object.entries(s.attrs).map(([k, v]) => `
            <div class="fm-kpi" style="display:flex;justify-content:space-between;align-items:center;">
              <div><small>${k}</small><strong>${v}</strong></div>
              <button class="btn btn-gold" ${s.skillPoints <= 0 ? "disabled" : ""} onclick="PlayerPro.upgradeAttr('${k}')">+1</button>
            </div>
          `).join("")}
        </div>
      `;
    } else if (activeTab === "vestuario") {
      mainHtml = `
        <h4 style="margin-bottom:8px;">Vestuario Real — ${club.name}</h4>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>Jugador</th><th>Pos</th><th>Edad</th><th>OVR</th></tr></thead>
            <tbody>
              ${club.squad.map(p => `<tr><td>${p.name}</td><td>${p.pos}</td><td>${p.age}</td><td><strong>${p.ovr}</strong></td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      mainHtml = `
        <h4 style="margin-bottom:8px;">Agente, Ofertas y Selección (${natObj?.flag || ""} ${s.caps} internacionalidades)</h4>
        ${s.offers.length ? s.offers.map(o => `
          <div style="display:flex;justify-content:space-between;align-items:center;background:#0b0f19;padding:10px;border-radius:8px;margin-bottom:8px;">
            <div><strong>${o.clubName}</strong> · Rol: ${o.role}</div>
            <button class="btn btn-green" onclick="PlayerPro.acceptOffer('${o.clubId}')">Aceptar Fichaje</button>
          </div>
        `).join("") : `<p style="color:#94a3b8;">Aún no hay ofertas nuevas. Sigue sumando buenas valoraciones.</p>`}
      `;
    }

    container.innerHTML = `
      <div class="fm-shell">
        <aside class="fm-sidebar">
          <div class="fm-club-card">
            <div>
              <div style="font-weight:700;font-size:1rem;">${natObj?.flag || ""} ${s.name}</div>
              <div style="font-size:0.78rem;color:#94a3b8;">${s.pos} · ${s.age} años · ${club.name}</div>
            </div>
          </div>
          <button class="fm-nav-btn ${activeTab === "perfil" ? "active" : ""}" onclick="PlayerPro.setTab('perfil')">⚡ Perfil y Atributos</button>
          <button class="fm-nav-btn ${activeTab === "vestuario" ? "active" : ""}" onclick="PlayerPro.setTab('vestuario')">👕 Vestuario del Club</button>
          <button class="fm-nav-btn ${activeTab === "ofertas" ? "active" : ""}" onclick="PlayerPro.setTab('ofertas')">📩 Ofertas y Selección</button>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <button class="btn" style="flex:1;font-size:0.78rem;" onclick="PlayerPro.exportSave()">⬇ Exportar</button>
            <label class="btn" style="flex:1;font-size:0.78rem;text-align:center;cursor:pointer;">⬆ Importar<input type="file" accept=".json" style="display:none;" onchange="PlayerPro.importSave(this)"/></label>
          </div>
          <button class="fm-continue-btn" onclick="PlayerPro.advanceWeek()">▶ Jugar Partido (Sem ${s.week})</button>
        </aside>
        <main class="fm-main">${mainHtml}</main>
      </div>
    `;
  }

  window.PlayerPro = {
    init() {
      loadStorage();
      const natSel = document.getElementById("plrNatSelect");
      if (natSel && window.CareerDB) {
        natSel.innerHTML = window.CareerDB.COUNTRIES.map(c => `<option value="${c.code}">${c.flag} ${c.name}</option>`).join("");
      }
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
    advanceWeek,
    upgradeAttr,
    acceptOffer,
    exportSave,
    importSave,
    setTab(t) { activeTab = t; render(); }
  };

  document.addEventListener("DOMContentLoaded", () => window.PlayerPro.init());
})();
