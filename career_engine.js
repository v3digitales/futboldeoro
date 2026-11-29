// Motor de Doble Modo Carrera (Mánager y Jugador), Eventos Locos y Rankings Hall of Fame

const SAVES_KEY = "futboldeoro_saves_v1";
const RANKING_KEY = "futboldeoro_custom_rankings_v1";

window.CareerEngine = {
  state: {
    saves: [],
    activeId: null,
    pendingEvent: null,
    halftimeMatch: null
  },

  init() {
    try {
      const raw = localStorage.getItem(SAVES_KEY);
      this.state.saves = raw ? JSON.parse(raw) : [];
      if (this.state.saves.length && !this.state.activeId) {
        this.state.activeId = this.state.saves[0].id;
      }
    } catch {
      this.state.saves = [];
    }
    this.renderAll();
  },

  saveAll() {
    localStorage.setItem(SAVES_KEY, JSON.stringify(this.state.saves));
  },

  getActive(mode) {
    const list = this.state.saves.filter(s => s.mode === mode);
    const found = list.find(s => s.id === this.state.activeId);
    return found || list[0] || null;
  },

  createManagerSave() {
    const user = document.getElementById("mgrUser").value.trim() || "Mánager";
    const nat = document.getElementById("mgrNat").value.trim() || "España";
    const age = parseInt(document.getElementById("mgrAge").value, 10) || 34;
    const style = document.getElementById("mgrStyle").value;
    const clubId = document.getElementById("mgrClub").value;
    const club = window.CLUBS[clubId];
    if (club.elite && !window.App.isLegend()) {
      alert("Este club élite requiere el Pase LEYENDA (código ORO2026) o puedes empezar en un club desafiante como Sport Boys, Rayo Vallecano o Borussia Dortmund.");
      return;
    }
    const squad = window.PLAYERS.filter(pl => pl.clubs.some(c => c.c === clubId)).slice(0, 11);
    while (squad.length < 11) {
      const filler = window.PLAYERS[Math.floor(Math.random() * window.PLAYERS.length)];
      if (!squad.some(x => x.id === filler.id)) squad.push(filler);
    }
    const save = {
      id: "mgr_" + Date.now(),
      mode: "manager",
      user,
      nat,
      age,
      style,
      clubId,
      season: 1,
      matchday: 1,
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      lossStreak: 0,
      budget: club.budget,
      formation: "4-3-3",
      transferBan: false,
      injuredWeeks: 0,
      trophies: { champs: 0, leagues: 0, cups: 0 },
      squad: squad.map(pl => ({ id: pl.id, name: pl.name, pos: pl.pos, ovr: pl.ovr, fit: 95, morale: 85 })),
      log: [`Inicio de etapa en ${club.name}. Objetivo: ${club.obj}.`]
    };
    this.state.saves.unshift(save);
    this.state.activeId = save.id;
    this.saveAll();
    window.App.playSound("whistle");
    this.renderAll();
  },

  createPlayerSave() {
    const user = document.getElementById("plrUser").value.trim() || "Jugador";
    const nat = document.getElementById("plrNat").value.trim() || "Perú";
    const pos = document.getElementById("plrPos").value;
    const dorsal = parseInt(document.getElementById("plrDorsal").value, 10) || 10;
    const clubId = document.getElementById("plrClub").value;
    const save = {
      id: "plr_" + Date.now(),
      mode: "player",
      user,
      nat,
      pos,
      dorsal,
      clubId,
      age: 18,
      season: 1,
      week: 1,
      ovr: 68,
      stats: { rit: 70, tir: 67, pas: 68, reg: 69, fis: 66 },
      coachRel: 62,
      salary: 120,
      goals: 0,
      seasonGoals: 0,
      games: 0,
      injuredWeeks: 0,
      trophies: { champs: 0, leagues: 0, cups: 0, bdo: 0, goldenBoots: 0 },
      offers: [],
      retired: false,
      log: [`Debut profesional en ${window.CLUBS[clubId].name} con dorsal #${dorsal} y media 68.`]
    };
    this.state.saves.unshift(save);
    this.state.activeId = save.id;
    this.saveAll();
    window.App.playSound("whistle");
    this.renderAll();
  },

  switchSave(id) {
    this.state.activeId = id;
    this.renderAll();
  },

  deleteSave(id) {
    this.state.saves = this.state.saves.filter(s => s.id !== id);
    this.state.activeId = this.state.saves[0]?.id || null;
    this.saveAll();
    this.renderAll();
  },

  triggerCrazyEvent(save) {
    const events = [
      {
        title: "🏥 PARTE MÉDICO: LESIÓN EN EL ENTRENAMIENTO",
        desc: save.mode === "manager" ? "Tu jugador estrella sufre una sobrecarga fuerte antes del partido." : "Sufres una entrada durísima en el entrenamiento semanal.",
        a: { label: "Infiltrar y forzar (riesgo de rotura de ligamento)", fn: s => {
          if (Math.random() < 0.45) { s.injuredWeeks = 24; s.log.unshift("💥 Rotura de ligamento cruzado: 6 meses de baja."); window.App.playSound("error"); }
          else { s.log.unshift("💉 Infiltración exitosa: disponible para el clásico."); }
        }},
        b: { label: "Descanso conservador (3 semanas de baja)", fn: s => { s.injuredWeeks = 3; s.log.unshift("🩹 Recuperación conservadora de 3 semanas."); }}
      },
      {
        title: "💰 OFERTA ASTRONÓMICA DE ARABIA / MLS",
        desc: "Un fondo saudí ofrece triplicar el presupuesto/salario pero aleja del foco Champions/Libertadores.",
        a: { label: "Aceptar el dinero (x3 salario / +60M€ presupuesto)", fn: s => {
          if (s.mode === "manager") { s.budget += 60; s.log.unshift("💸 Venta millonaria a Arabia: +60M€ en caja."); }
          else { s.salary *= 3; s.clubId = "AME"; s.log.unshift("✈️ Traspaso multimillonario aceptado. Salario triplicado."); }
          window.App.playSound("chime");
        }},
        b: { label: "Rechazar por gloria deportiva (Balón de Oro / Copas)", fn: s => {
          if (s.mode === "player") s.coachRel = Math.min(100, s.coachRel + 12);
          s.log.unshift("🏆 Oferta rechazada: prioridad total al prestigio deportivo.");
        }}
      },
      {
        title: "📸 ESCÁNDALO EN PRENSA: FIESTA NOCTURNA",
        desc: "Filtran fotos saliendo de fiesta a las 4:00 AM antes de un partido decisivo.",
        a: { label: "Pedir disculpas públicas y entrenar doble turno", fn: s => {
          if (s.mode === "player") { s.coachRel = Math.max(20, s.coachRel - 5); s.stats.fis += 1; }
          s.log.unshift("🎙️ Disculpas aceptadas por la afición.");
        }},
        b: { label: "Enfrentarse a la prensa y desafiar al vestuario", fn: s => {
          if (s.mode === "player") { s.coachRel = Math.max(10, s.coachRel - 20); }
          else { s.squad.forEach(p => p.morale = Math.max(30, p.morale - 10)); }
          s.log.unshift("🔥 Tensión máxima en el vestuario tras rueda de prensa.");
          window.App.playSound("error");
        }}
      },
      {
        title: "⚖️ CRISIS FINANCIERA Y SANCIÓN FIFA",
        desc: "La FIFA detecta irregularidades y amenaza con bloquear fichajes esta ventana.",
        a: { label: "Acatar sanción sin fichajes", fn: s => { if (s.mode === "manager") s.transferBan = true; s.log.unshift("🚫 Sanción FIFA: prohibido fichar este mercado."); }},
        b: { label: "Vender una pieza clave y pagar multa (-25M€)", fn: s => {
          if (s.mode === "manager") { s.budget = Math.max(5, s.budget - 25); if (s.squad.length > 11) s.squad.pop(); }
          s.log.unshift("💼 Multa pagada para evitar el bloqueo FIFA.");
        }}
      },
      {
        title: "🌟 APARICIÓN DE UN REGEN WONDERKID (17 AÑOS, POTENCIAL 92)",
        desc: "Un canterano prodigio deslumbra en los entrenamientos y pide minutos.",
        a: { label: "Subirlo al primer equipo inmediatamente", fn: s => {
          if (s.mode === "manager") { s.squad.unshift({ id: "regen_" + Date.now(), name: "Mateo 'El Rayo' (Cantera)", pos: "DEL", ovr: 78, fit: 99, morale: 95 }); }
          else { s.ovr = Math.min(99, s.ovr + 2); }
          s.log.unshift("⚡ El Wonderkid debuta y revoluciona al estadio.");
          window.App.playSound("fanfare");
        }},
        b: { label: "Cederlo para hacer caja (+12M€)", fn: s => { if (s.mode === "manager") s.budget += 12; s.log.unshift("💰 Cesión con opción de compra cerrada."); }}
      }
    ];
    this.state.pendingEvent = events[Math.floor(Math.random() * events.length)];
    this.renderEventBanner();
  },

  resolveEvent(choice) {
    const ev = this.state.pendingEvent;
    const save = this.getActive(this.currentMode || "manager");
    if (!ev || !save) return;
    ev[choice].fn(save);
    this.state.pendingEvent = null;
    this.saveAll();
    this.renderAll();
  },

  playManagerMatch() {
    const s = this.getActive("manager");
    if (!s) return;
    if (this.state.pendingEvent) { alert("Resuelve primero el titular de prensa pendiente."); return; }
    window.App.playSound("whistle");
    const avgOvr = s.squad.slice(0, 11).reduce((a, b) => a + b.ovr, 0) / 11;
    const styleBonus = s.style === "Gegenpressing" ? 2 : (s.style === "Tiki-Taka" ? 1.5 : 1);
    const myGoals = Math.max(0, Math.round((avgOvr - 72) / 10 + styleBonus * Math.random() * 2.2));
    const oppGoals = Math.max(0, Math.round(Math.random() * 2.6));

    const narration = [
      `⏱️ Min 12': Presión alta de ${window.CLUBS[s.clubId].name} con sistema ${s.formation}.`,
      myGoals > 0 ? `⚽ Min 34': ¡GOOOL de ${s.squad[0].name}! Remate imparable a la escuadra.` : `🧤 Min 38': El portero rival salva el 1-0.`,
      `⏸️ DESCANSO: Marcador parcial equilibrado. Cambio táctico automático realizado.`,
      Math.random() < 0.25 ? `🟥 Min 67': ¡Tarjeta roja directa! Partido de máxima tensión.` : `🎯 Min 74': Ocasión clarísima al larguero.`,
      `🏁 FINAL: ${window.CLUBS[s.clubId].name} ${myGoals} - ${oppGoals} Rival.`
    ];

    if (myGoals > oppGoals) { s.wins++; s.points += 3; s.lossStreak = 0; window.App.playSound("chime"); }
    else if (myGoals === oppGoals) { s.draws++; s.points += 1; s.lossStreak = 0; }
    else { s.losses++; s.lossStreak++; window.App.playSound("error"); }

    s.matchday++;
    s.log = narration.concat(s.log).slice(0, 18);

    // Ultimátum por 4 derrotas seguidas
    if (s.lossStreak >= 4) {
      const desperate = ["SBA", "RAY", "ARGJ", "PEN"].filter(c => c !== s.clubId);
      const nextClub = desperate[Math.floor(Math.random() * desperate.length)];
      s.log.unshift(`🚨 DESPIDO INMEDIATO tras 4 derrotas seguidas. Aceptas rescate en ${window.CLUBS[nextClub].name}.`);
      s.clubId = nextClub;
      s.lossStreak = 0;
      s.points = 0;
      s.matchday = 1;
      window.App.playSound("error");
    } else if (s.matchday > 12) {
      // Fin de temporada
      if (s.points >= 26) { s.trophies.leagues++; s.trophies.champs++; s.log.unshift(`🏆 ¡CAMPEÓN DE LIGA Y COPA CONTINENTAL en la Temporada ${s.season}!`); window.App.playSound("fanfare"); }
      else if (s.points >= 20) { s.trophies.cups++; s.log.unshift(`🏆 ¡Campeón de Copa Nacional en la Temporada ${s.season}!`); window.App.playSound("fanfare"); }
      s.season++;
      s.matchday = 1;
      s.points = 0;
      s.wins = 0; s.draws = 0; s.losses = 0;
      s.transferBan = false;
      s.budget += 25;
    } else if (Math.random() < 0.38) {
      this.currentMode = "manager";
      this.triggerCrazyEvent(s);
    }

    this.saveAll();
    this.syncCareerToRanking(s);
    this.renderAll();
  },

  signPlayer(pid) {
    const s = this.getActive("manager");
    if (!s) return;
    if (s.transferBan) { alert("Tienes una sanción FIFA activa esta temporada."); return; }
    const pl = window.PLAYERS.find(x => x.id === pid);
    if (!pl) return;
    const cost = Math.max(4, Math.round((pl.ovr - 65) * 2.2));
    if (s.budget < cost) { alert(`Presupuesto insuficiente (${cost}M€ necesarios).`); return; }
    s.budget -= cost;
    s.squad.unshift({ id: pl.id, name: pl.name, pos: pl.pos, ovr: pl.ovr, fit: 98, morale: 92 });
    s.log.unshift(`✍️ FICHAJE BOMBA: ${pl.name} (${pl.ovr}) llega por ${cost}M€.`);
    window.App.playSound("chime");
    this.saveAll();
    this.renderAll();
  },

  promoteYouth() {
    const s = this.getActive("manager");
    if (!s) return;
    const ovr = 70 + Math.floor(Math.random() * 9);
    const names = ["Iker", "Thiago", "Mateo", "Lucas", "Gael", "Piero", "Enzo"];
    const name = names[Math.floor(Math.random() * names.length)] + " (Cantera)";
    s.squad.push({ id: "y_" + Date.now(), name, pos: "MED", ovr, fit: 99, morale: 95 });
    s.log.unshift(`🌱 Juvenil promovido: ${name} (${ovr} OVR).`);
    this.saveAll();
    this.renderAll();
  },

  trainPlayer(statKey) {
    const s = this.getActive("player");
    if (!s || s.retired) return;
    if (this.state.pendingEvent) { alert("Resuelve primero el titular de prensa pendiente."); return; }
    if (s.injuredWeeks > 0) {
      s.injuredWeeks = Math.max(0, s.injuredWeeks - 2);
      s.week += 2;
      s.log.unshift(`🏥 Semana de recuperación física. Quedan ${s.injuredWeeks} semanas de baja.`);
      this.saveAll();
      this.renderAll();
      return;
    }

    s.stats[statKey] = Math.min(99, s.stats[statKey] + 1);
    const avg = Math.round((s.stats.rit + s.stats.tir + s.stats.pas + s.stats.reg + s.stats.fis) / 5);
    s.ovr = Math.max(s.ovr, avg);
    s.coachRel = Math.min(100, s.coachRel + 4);
    const g = s.pos === "POR" ? 0 : (Math.random() < (s.ovr / 130) ? (Math.random() < 0.25 ? 2 : 1) : 0);
    s.goals += g;
    s.seasonGoals += g;
    s.games += 3;
    s.week += 3;
    s.log.unshift(`⚽ Entrenamiento (${statKey.toUpperCase()} +1) · +3 partidos, ${g} goles marcados.`);
    window.App.playSound(g > 0 ? "chime" : "whistle");

    if (s.week > 30) {
      // Gala fin de temporada & Balón de Oro
      s.age++;
      s.week = 1;
      if (s.seasonGoals >= 25) { s.trophies.goldenBoots++; s.trophies.leagues++; }
      if (s.ovr >= 89 && s.seasonGoals >= 30) {
        s.trophies.bdo++;
        s.trophies.champs++;
        s.log.unshift(`🏆 ¡GANASTE EL BALÓN DE ORO Y LA CHAMPIONS/LIBERTADORES con ${s.age} años!`);
        window.App.playSound("fanfare");
      }
      s.seasonGoals = 0;
      s.season++;
      const topClubs = ["RMA", "FCB", "MCI", "BAY", "RIV", "FLA", "BOC"];
      s.offers = topClubs.sort(() => 0.5 - Math.random()).slice(0, 3);
      if (s.age >= 37) {
        s.retired = true;
        s.log.unshift(`👑 RETIRADA COMO LEYENDA a los ${s.age} años con ${s.goals} goles oficiales.`);
        window.App.playSound("fanfare");
      }
    } else if (Math.random() < 0.3) {
      this.currentMode = "player";
      this.triggerCrazyEvent(s);
    }

    this.saveAll();
    this.syncCareerToRanking(s);
    this.renderAll();
  },

  acceptOffer(clubId) {
    const s = this.getActive("player");
    if (!s) return;
    s.clubId = clubId;
    s.offers = [];
    s.salary += 150;
    s.log.unshift(`✍️ Nuevo fichaje: ¡Ahora juegas en ${window.CLUBS[clubId].name}!`);
    window.App.playSound("chime");
    this.saveAll();
    this.renderAll();
  },

  syncCareerToRanking(s) {
    let custom = [];
    try { custom = JSON.parse(localStorage.getItem(RANKING_KEY) || "[]"); } catch { custom = []; }
    const idx = custom.findIndex(x => x.id === s.id);
    const entry = {
      id: s.id,
      name: s.user,
      mode: s.mode === "manager" ? "Mánager" : "Jugador",
      club: window.CLUBS[s.clubId]?.name || s.clubId,
      champs: s.trophies.champs || 0,
      leagues: s.trophies.leagues || 0,
      cups: s.trophies.cups || 0,
      bdo: s.trophies.bdo || 0,
      goals: s.goals || 0,
      games: s.games || (s.matchday + s.season * 12),
      goldenBoots: s.trophies.goldenBoots || 0,
      streak: parseInt(localStorage.getItem("futboldeoro_hl_best") || "0", 10),
      isLegend: window.App.isLegend()
    };
    if (idx >= 0) custom[idx] = entry;
    else custom.unshift(entry);
    localStorage.setItem(RANKING_KEY, JSON.stringify(custom));
  },

  renderEventBanner() {
    const box = document.getElementById("crazyEventBox");
    const ev = this.state.pendingEvent;
    if (!ev) { box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="press-headline">
        <div style="font-size:0.75rem;color:#FCD34D;font-weight:700;">📰 ÚLTIMA HORA · PRENSA DEPORTIVA</div>
        <h3 style="margin:4px 0;">${ev.title}</h3>
        <p style="font-size:0.9rem;color:#E2E8F0;margin-bottom:12px;">${ev.desc}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-gold" onclick="CareerEngine.resolveEvent('a')">A) ${ev.a.label}</button>
          <button class="btn" onclick="CareerEngine.resolveEvent('b')">B) ${ev.b.label}</button>
        </div>
      </div>`;
  },

  renderAll() {
    this.renderEventBanner();
    this.renderManagerUI();
    this.renderPlayerUI();
    this.renderRankings();
  },

  mgrTab: "resumen",
  plrTab: "resumen",

  setMgrTab(tab) { this.mgrTab = tab; this.renderManagerUI(); },
  setPlrTab(tab) { this.plrTab = tab; this.renderPlayerUI(); },

  renderManagerUI() {
    const container = document.getElementById("managerActive");
    const saves = this.state.saves.filter(s => s.mode === "manager");
    const selector = document.getElementById("mgrSaveSelect");
    selector.innerHTML = saves.length
      ? saves.map(s => `<option value="${s.id}" ${s.id === this.getActive("manager")?.id ? "selected" : ""}>${s.user} — ${window.CLUBS[s.clubId].name} (T${s.season})</option>`).join("")
      : `<option value="">Sin partidas guardadas</option>`;

    const s = this.getActive("manager");
    if (!s) { container.innerHTML = `<p style="color:var(--muted);">Crea una partida nueva de Mánager para empezar.</p>`; return; }
    const club = window.CLUBS[s.clubId];
    const market = window.PLAYERS.filter(pl => !s.squad.some(x => x.id === pl.id)).slice(0, 8);
    const tabs = [
      ["resumen", "📊 Resumen"],
      ["plantilla", "👥 Plantilla"],
      ["fichajes", "💼 Fichajes"],
      ["calendario", "📅 Calendario"],
      ["prensa", "📰 Prensa"]
    ];
    let body = "";
    if (this.mgrTab === "resumen") {
      body = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <select style="width:auto;flex:1;" onchange="CareerEngine.getActive('manager').formation=this.value;CareerEngine.saveAll();">
            ${["4-3-3","4-2-3-1","3-5-2","4-4-2"].map(f => `<option ${s.formation===f?"selected":""}>Sistema ${f}</option>`).join("")}
          </select>
          <button class="btn btn-green btn-wide-mob" onclick="CareerEngine.playManagerMatch()">⚽ Jugar Partido</button>
          <button class="btn btn-wide-mob" onclick="CareerEngine.promoteYouth()">🌱 Subir Canterano</button>
          <button class="btn btn-red btn-wide-mob" onclick="CareerEngine.deleteSave('${s.id}')">🗑️ Borrar</button>
        </div>
        <p style="font-size:0.86rem;color:var(--muted);">Objetivo: <b style="color:var(--text);">${club.obj}</b> · Victorias: ${s.wins} · Empates: ${s.draws} · Derrotas: ${s.losses}</p>`;
    } else if (this.mgrTab === "plantilla") {
      body = `<div class="table-scroll"><table><tr><th>Jugador</th><th>Pos</th><th>OVR</th><th>Moral</th></tr>
        ${s.squad.slice(0, 11).map(pl => `<tr><td>${pl.name}</td><td>${pl.pos}</td><td><b>${pl.ovr}</b></td><td>${pl.morale}%</td></tr>`).join("")}
      </table></div>`;
    } else if (this.mgrTab === "fichajes") {
      body = `<div class="table-scroll"><table><tr><th>Jugador</th><th>OVR</th><th>Coste</th><th></th></tr>
        ${market.map(pl => {
          const cost = Math.max(4, Math.round((pl.ovr - 65) * 2.2));
          return `<tr><td>${pl.flag} ${pl.name}</td><td>${pl.ovr}</td><td>${cost}M€</td><td><button class="btn" style="min-height:32px;padding:4px 10px;font-size:0.78rem;" onclick="CareerEngine.signPlayer('${pl.id}')">Fichar</button></td></tr>`;
        }).join("")}
      </table></div>`;
    } else if (this.mgrTab === "calendario") {
      body = `<p style="font-size:0.9rem;">Temporada <b>${s.season}</b> · Jornada actual: <b>${s.matchday} / 12</b></p>
        <p style="font-size:0.86rem;color:var(--muted);margin-top:6px;">Supera los 26 pts para ganar Liga + Copa Continental, o 20 pts para Copa Nacional.</p>
        <button class="btn btn-green btn-wide-mob" style="margin-top:10px;" onclick="CareerEngine.playManagerMatch()">⚽ Simular Siguiente Jornada</button>`;
    } else {
      body = `<div style="max-height:220px;overflow-y:auto;font-size:0.84rem;color:#CBD5E1;background:rgba(0,0,0,0.28);padding:12px;border-radius:8px;">
        ${s.log.map(l => `<div style="margin-bottom:5px;">${l}</div>`).join("")}
      </div>`;
    }

    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        ${window.App.clubSvg(s.clubId, 46)}
        <div>
          <h3>${club.name} · T${s.season} J${s.matchday}/12</h3>
          <p style="font-size:0.82rem;color:var(--muted);"><b>${s.user}</b> (${s.style}) · Pts: <b style="color:var(--green);">${s.points}</b> · Caja: <b style="color:var(--gold);">${s.budget}M€</b></p>
        </div>
      </div>
      <div class="subtabs">
        ${tabs.map(([id, lbl]) => `<button class="tab-btn ${this.mgrTab===id?"active":""}" onclick="CareerEngine.setMgrTab('${id}')">${lbl}</button>`).join("")}
      </div>
      ${body}`;
  },

  renderPlayerUI() {
    const container = document.getElementById("playerActive");
    const saves = this.state.saves.filter(s => s.mode === "player");
    const selector = document.getElementById("plrSaveSelect");
    selector.innerHTML = saves.length
      ? saves.map(s => `<option value="${s.id}" ${s.id === this.getActive("player")?.id ? "selected" : ""}>${s.user} (${s.ovr} OVR) — ${window.CLUBS[s.clubId].name}</option>`).join("")
      : `<option value="">Sin partidas de Jugador</option>`;

    const s = this.getActive("player");
    if (!s) { container.innerHTML = `<p style="color:var(--muted);">Crea tu futbolista para comenzar tu carrera desde abajo.</p>`; return; }
    const club = window.CLUBS[s.clubId];
    const tabs = [
      ["resumen", "📊 Resumen"],
      ["entreno", "⚡ Entreno"],
      ["fichajes", "💼 Ofertas"],
      ["calendario", "📅 Temporada"],
      ["prensa", "📰 Prensa"]
    ];
    let body = "";
    if (this.plrTab === "resumen") {
      body = `<p style="font-size:0.88rem;color:var(--muted);">Edad: <b>${s.age}</b> · Goles totales: <b style="color:var(--gold);">${s.goals}</b> · Balones de Oro: <b>${s.trophies.bdo}</b> · Relación DT: <b>${s.coachRel}%</b></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <button class="btn btn-green btn-wide-mob" onclick="CareerEngine.trainPlayer('rit')">⚡ Entrenar y Jugar</button>
          <button class="btn btn-red btn-wide-mob" onclick="CareerEngine.deleteSave('${s.id}')">🗑️ Borrar</button>
        </div>`;
    } else if (this.plrTab === "entreno") {
      body = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button class="btn btn-green" onclick="CareerEngine.trainPlayer('rit')">⚡ Ritmo (${s.stats.rit})</button>
        <button class="btn btn-green" onclick="CareerEngine.trainPlayer('tir')">🎯 Tiro (${s.stats.tir})</button>
        <button class="btn btn-green" onclick="CareerEngine.trainPlayer('pas')">🧠 Pase (${s.stats.pas})</button>
        <button class="btn btn-green" onclick="CareerEngine.trainPlayer('reg')">🪄 Regate (${s.stats.reg})</button>
        <button class="btn btn-green" style="grid-column:span 2;" onclick="CareerEngine.trainPlayer('fis')">💪 Físico (${s.stats.fis})</button>
      </div>`;
    } else if (this.plrTab === "fichajes") {
      body = s.offers.length
        ? `<div class="press-headline"><strong>📲 Tu representante trae ofertas:</strong><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">${s.offers.map(cid => `<button class="btn btn-gold btn-wide-mob" onclick="CareerEngine.acceptOffer('${cid}')">Fichar por ${window.CLUBS[cid].name}</button>`).join("")}</div></div>`
        : `<p style="font-size:0.88rem;color:var(--muted);">Las ofertas de traspaso llegan al finalizar cada temporada (semana 30).</p>`;
    } else if (this.plrTab === "calendario") {
      body = `<p style="font-size:0.9rem;">Temporada <b>${s.season}</b> · Semana <b>${s.week} / 30</b> · Goles esta temporada: <b style="color:var(--gold);">${s.seasonGoals}</b></p>`;
    } else {
      body = `<div style="max-height:220px;overflow-y:auto;font-size:0.84rem;color:#CBD5E1;background:rgba(0,0,0,0.28);padding:12px;border-radius:8px;">
        ${s.log.map(l => `<div style="margin-bottom:5px;">${l}</div>`).join("")}
      </div>`;
    }

    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        ${window.App.clubSvg(s.clubId, 46)}
        <div>
          <h3>${s.user} #${s.dorsal} · ${s.ovr} OVR (${s.pos})</h3>
          <p style="font-size:0.82rem;color:var(--muted);">${club.name} · Goles: <b style="color:var(--gold);">${s.goals}</b> · Balones de Oro: <b>${s.trophies.bdo}</b></p>
        </div>
      </div>
      <div class="subtabs">
        ${tabs.map(([id, lbl]) => `<button class="tab-btn ${this.plrTab===id?"active":""}" onclick="CareerEngine.setPlrTab('${id}')">${lbl}</button>`).join("")}
      </div>
      ${body}`;
  },

  switchRankTab(tab, btn) {
    document.getElementById("rankFreeView").classList.toggle("hidden", tab !== "free");
    document.getElementById("rankLegendView").classList.toggle("hidden", tab !== "legend");
    document.querySelectorAll("#viewRank .subtabs .tab-btn").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
  },

  registerFreeScore() {
    const nick = document.getElementById("freeNickInput").value.trim() || "Crack Anónimo";
    const penBest = parseInt(localStorage.getItem("futboldeoro_pen_best") || "0", 10);
    const hlBest = parseInt(localStorage.getItem("futboldeoro_hl_best") || "0", 10);
    const activePlr = this.getActive("player");
    const activeMgr = this.getActive("manager");
    const goals = activePlr ? activePlr.goals : 0;
    const titles = (activeMgr ? activeMgr.trophies.leagues + activeMgr.trophies.cups + activeMgr.trophies.champs : 0) +
                   (activePlr ? activePlr.trophies.leagues + activePlr.trophies.bdo : 0);

    let freeList = [];
    try { freeList = JSON.parse(localStorage.getItem("futboldeoro_free_rank_v1") || "[]"); } catch { freeList = []; }
    const idx = freeList.findIndex(x => x.name.toLowerCase() === nick.toLowerCase());
    const entry = { name: nick, pen: penBest, daily: hlBest * 10 + penBest * 5, goals, titles };
    if (idx >= 0) freeList[idx] = entry;
    else freeList.unshift(entry);
    localStorage.setItem("futboldeoro_free_rank_v1", JSON.stringify(freeList));
    window.App.playSound("fanfare");
    this.renderRankings();
  },

  renderRankings() {
    const preloadedFree = [
      { name: "Benito_SBA", pen: 14, daily: 210, goals: 145, titles: 6 },
      { name: "Mateo_RMA", pen: 12, daily: 185, goals: 120, titles: 5 },
      { name: "Lucas_BOC", pen: 11, daily: 170, goals: 98, titles: 4 },
      { name: "Valentina_FCB", pen: 10, daily: 160, goals: 84, titles: 4 },
      { name: "Diego_RIV", pen: 9, daily: 145, goals: 72, titles: 3 },
      { name: "Sofía_MCI", pen: 8, daily: 130, goals: 64, titles: 3 },
      { name: "Thiago_FLA", pen: 7, daily: 115, goals: 55, titles: 2 },
      { name: "Gael_UNI", pen: 6, daily: 95, goals: 41, titles: 2 },
      { name: "Iker_ATM", pen: 5, daily: 80, goals: 29, titles: 1 },
      { name: "Piero_ALI", pen: 4, daily: 65, goals: 18, titles: 1 }
    ];
    let freeCustom = [];
    try { freeCustom = JSON.parse(localStorage.getItem("futboldeoro_free_rank_v1") || "[]"); } catch { freeCustom = []; }
    const freeAll = [...freeCustom, ...preloadedFree].sort((a, b) => (b.pen * 15 + b.daily) - (a.pen * 15 + a.daily));
    const freeBody = document.getElementById("rankFreeBody");
    if (freeBody) {
      freeBody.innerHTML = freeAll.map((x, i) =>
        `<tr><td>#${i+1}</td><td><b>${x.name}</b></td><td><b style="color:var(--green);">${x.pen}</b></td><td>${x.daily}</td><td>${x.goals}</td><td>${x.titles}</td></tr>`
      ).join("");
    }

    let custom = [];
    try { custom = JSON.parse(localStorage.getItem(RANKING_KEY) || "[]"); } catch { custom = []; }
    const all = [...custom, ...window.HALL_OF_FAME_LEGENDS].map(x => ({
      ...x,
      prestige: (x.champs || 0) * 100 + (x.leagues || 0) * 50 + (x.cups || 0) * 25 + (x.bdo || 0) * 120 + (x.goals || 0)
    }));

    const byPrestige = [...all].sort((a, b) => b.prestige - a.prestige).slice(0, 12);
    const byGoals = [...all].filter(x => x.goals > 0).sort((a, b) => b.goals - a.goals).slice(0, 10);
    const byMini = [...all].sort((a, b) => (b.streak || 0) - (a.streak || 0)).slice(0, 10);

    const badge = x => x.isLegend ? ` <span style="color:var(--gold);font-size:0.75rem;">👑 LEYENDA</span>` : "";

    document.getElementById("rankPrestigeBody").innerHTML = byPrestige.map((x, i) =>
      `<tr><td>#${i+1}</td><td><b>${x.name}</b>${badge(x)}</td><td>${x.club}</td><td>${x.champs}</td><td>${x.leagues}</td><td>${x.bdo}</td><td><b style="color:var(--gold);">${x.prestige}</b></td></tr>`
    ).join("");

    document.getElementById("rankGoalsBody").innerHTML = byGoals.map((x, i) =>
      `<tr><td>#${i+1}</td><td><b>${x.name}</b>${badge(x)}</td><td>${x.goals}</td><td>${x.games || 1}</td><td>${(x.goals / Math.max(1, x.games)).toFixed(2)}</td><td>${x.goldenBoots || 0}</td></tr>`
    ).join("");

    document.getElementById("rankMiniBody").innerHTML = byMini.map((x, i) =>
      `<tr><td>#${i+1}</td><td><b>${x.name}</b>${badge(x)}</td><td>${x.streak || 0}</td></tr>`
    ).join("");
  },

  exportRecordCode() {
    let custom = [];
    try { custom = JSON.parse(localStorage.getItem(RANKING_KEY) || "[]"); } catch { custom = []; }
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(custom.slice(0, 3)))));
    navigator.clipboard?.writeText(code);
    prompt("Copia este código corto y envíaselo por WhatsApp a tus primos/amigos:", code);
  },

  importRecordCode() {
    const code = prompt("Pega aquí el código de récord de tu amigo/primo:");
    if (!code) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      let custom = JSON.parse(localStorage.getItem(RANKING_KEY) || "[]");
      parsed.forEach(item => {
        if (!custom.some(c => c.id === item.id)) custom.push(item);
      });
      localStorage.setItem(RANKING_KEY, JSON.stringify(custom));
      this.renderRankings();
      window.App.playSound("fanfare");
      alert("¡Récords importados al Hall of Fame!");
    } catch {
      alert("Código de récord inválido.");
    }
  }
};
