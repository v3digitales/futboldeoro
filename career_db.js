// career_db.js — Base de datos de ligas (1ª y 2ª División), equipos y generador de plantillas
(function () {
  const FIRST_NAMES = [
    "Lamine", "Kylian", "Vinicius", "Jude", "Pedri", "Gavi", "Nico", "Rodri", "Dani", "Álvaro",
    "Iñaki", "Oihan", "Mikel", "Take", "Alex", "Pablo", "Hugo", "Marco", "Lucas", "Mateo",
    "Julián", "Antoine", "Raphinha", "Ferran", "Marc", "Unai", "David", "Carlos", "Sergio", "Raúl",
    "Adrián", "Diego", "Iván", "Óscar", "Rubén", "Borja", "Ayoze", "Bryan", "Yéremy", "Fermín"
  ];
  const LAST_NAMES = [
    "Yamal", "Mbappé", "Júnior", "Bellingham", "González", "Páez", "Williams", "Hernández", "Olmo", "Morata",
    "Sancet", "Oyarzabal", "Kubo", "Baena", "Barrios", "Duro", "Asensio", "Vázquez", "Llorente", "Griezmann",
    "Álvarez", "Torres", "Cucurella", "Simón", "Raya", "Merino", "Zubimendi", "Le Normand", "Vivian", "Mingueza",
    "Ruiz", "Navarro", "Sánchez", "Gómez", "Martín", "Pérez", "López", "García", "Fernández", "Moreno"
  ];

  const DIV1_TEAMS = [
    { id: "rma", name: "Real Madrid", short: "RMA", budget: 180, prestige: 95, color: "#f8fafc", baseOvr: 84 },
    { id: "fcb", name: "FC Barcelona", short: "FCB", budget: 140, prestige: 93, color: "#2563eb", baseOvr: 83 },
    { id: "atm", name: "Atlético Madrid", short: "ATM", budget: 110, prestige: 88, color: "#dc2626", baseOvr: 81 },
    { id: "ath", name: "Athletic Club", short: "ATH", budget: 65, prestige: 83, color: "#ef4444", baseOvr: 79 },
    { id: "rso", name: "Real Sociedad", short: "RSO", budget: 60, prestige: 81, color: "#0284c7", baseOvr: 78 },
    { id: "vil", name: "Villarreal CF", short: "VIL", budget: 55, prestige: 80, color: "#eab308", baseOvr: 78 },
    { id: "bet", name: "Real Betis", short: "BET", budget: 50, prestige: 79, color: "#16a34a", baseOvr: 77 },
    { id: "gir", name: "Girona FC", short: "GIR", budget: 48, prestige: 78, color: "#f43f5e", baseOvr: 77 },
    { id: "sev", name: "Sevilla FC", short: "SEV", budget: 45, prestige: 79, color: "#e11d48", baseOvr: 76 },
    { id: "val", name: "Valencia CF", short: "VAL", budget: 38, prestige: 77, color: "#f97316", baseOvr: 75 },
    { id: "osa", name: "CA Osasuna", short: "OSA", budget: 30, prestige: 74, color: "#b91c1c", baseOvr: 74 },
    { id: "cel", name: "RC Celta", short: "CEL", budget: 32, prestige: 74, color: "#38bdf8", baseOvr: 74 },
    { id: "ray", name: "Rayo Vallecano", short: "RAY", budget: 25, prestige: 72, color: "#f8fafc", baseOvr: 73 },
    { id: "mal", name: "RCD Mallorca", short: "MAL", budget: 28, prestige: 73, color: "#dc2626", baseOvr: 73 },
    { id: "get", name: "Getafe CF", short: "GET", budget: 26, prestige: 72, color: "#1d4ed8", baseOvr: 73 },
    { id: "las", name: "UD Las Palmas", short: "LPA", budget: 22, prestige: 71, color: "#facc15", baseOvr: 72 }
  ];

  const DIV2_TEAMS = [
    { id: "esp", name: "RCD Espanyol", short: "ESP", budget: 20, prestige: 70, color: "#2563eb", baseOvr: 71 },
    { id: "leg", name: "CD Leganés", short: "LEG", budget: 18, prestige: 68, color: "#3b82f6", baseOvr: 70 },
    { id: "ala", name: "Deportivo Alavés", short: "ALA", budget: 19, prestige: 69, color: "#1d4ed8", baseOvr: 70 },
    { id: "vll", name: "Real Valladolid", short: "VLL", budget: 17, prestige: 68, color: "#7c3aed", baseOvr: 70 },
    { id: "lev", name: "Levante UD", short: "LEV", budget: 15, prestige: 67, color: "#991b1b", baseOvr: 69 },
    { id: "ovi", name: "Real Oviedo", short: "OVI", budget: 14, prestige: 66, color: "#1e40af", baseOvr: 69 },
    { id: "rac", name: "Racing Santander", short: "RAC", budget: 13, prestige: 65, color: "#15803d", baseOvr: 68 },
    { id: "spo", name: "Sporting Gijón", short: "SPO", budget: 14, prestige: 66, color: "#dc2626", baseOvr: 68 },
    { id: "zar", name: "Real Zaragoza", short: "ZAR", budget: 15, prestige: 67, color: "#0284c7", baseOvr: 68 },
    { id: "elc", name: "Elche CF", short: "ELC", budget: 14, prestige: 66, color: "#16a34a", baseOvr: 68 },
    { id: "alm", name: "UD Almería", short: "ALM", budget: 16, prestige: 66, color: "#ef4444", baseOvr: 68 },
    { id: "cad", name: "Cádiz CF", short: "CAD", budget: 15, prestige: 66, color: "#eab308", baseOvr: 68 },
    { id: "gra", name: "Granada CF", short: "GRA", budget: 16, prestige: 67, color: "#e11d48", baseOvr: 68 },
    { id: "dep", name: "RC Deportivo", short: "DEP", budget: 14, prestige: 66, color: "#2563eb", baseOvr: 67 },
    { id: "malg", name: "Málaga CF", short: "MLG", budget: 12, prestige: 65, color: "#0ea5e9", baseOvr: 67 },
    { id: "ten", name: "CD Tenerife", short: "TEN", budget: 11, prestige: 64, color: "#1d4ed8", baseOvr: 66 }
  ];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function makePlayer(pos, baseOvr, idx, isYouth = false) {
    const fn = FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)];
    const ln = LAST_NAMES[randInt(0, LAST_NAMES.length - 1)];
    const age = isYouth ? randInt(16, 19) : randInt(19, 34);
    const ovr = Math.max(58, Math.min(92, baseOvr + randInt(-4, 4) - (isYouth ? 6 : 0)));
    const pot = Math.max(ovr, Math.min(95, ovr + (age < 22 ? randInt(5, 14) : randInt(0, 3))));
    const value = Math.max(0.5, Number((((ovr - 55) ** 1.65) * (age < 24 ? 0.16 : 0.09)).toFixed(1)));
    return {
      id: "p_" + Math.random().toString(36).slice(2, 9) + "_" + idx,
      name: `${fn} ${ln}`,
      age,
      pos,
      ovr,
      pot,
      fitness: randInt(86, 100),
      moral: randInt(72, 95),
      value,
      goals: 0,
      assists: 0
    };
  }

  function buildSquad(baseOvr) {
    const layout = [
      "POR", "POR",
      "DEF", "DEF", "DEF", "DEF", "DEF", "DEF",
      "MED", "MED", "MED", "MED", "MED", "MED",
      "DEL", "DEL", "DEL", "DEL"
    ];
    return layout.map((pos, i) => makePlayer(pos, baseOvr, i));
  }

  function buildInitialWorld() {
    const teams = [];
    DIV1_TEAMS.forEach(t => {
      teams.push({
        ...t,
        division: 1,
        stadiumLevel: t.prestige > 85 ? 3 : 2,
        trainingLevel: t.prestige > 85 ? 3 : 2,
        squad: buildSquad(t.baseOvr)
      });
    });
    DIV2_TEAMS.forEach(t => {
      teams.push({
        ...t,
        division: 2,
        stadiumLevel: 1,
        trainingLevel: 1,
        squad: buildSquad(t.baseOvr)
      });
    });

    const market = [];
    const positions = ["POR", "DEF", "MED", "DEL"];
    for (let i = 0; i < 24; i++) {
      const pos = positions[i % 4];
      const base = randInt(67, 84);
      const pl = makePlayer(pos, base, i);
      pl.freeAgent = i % 3 === 0;
      pl.askingPrice = pl.freeAgent ? 0 : Number((pl.value * 1.15).toFixed(1));
      market.push(pl);
    }

    return { teams, market };
  }

  window.CareerDB = {
    DIV1_TEAMS,
    DIV2_TEAMS,
    buildInitialWorld,
    makePlayer
  };
})();
