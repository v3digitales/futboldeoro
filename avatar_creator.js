// avatar_creator.js — Creador de Avatares Faciales Vectoriales SVG (< 15 KB)
(function () {
  const SKINS = ["#fde2c8", "#f3c6a5", "#e0a980", "#c68657", "#a56942", "#844d2b", "#5c3317", "#3d200d"];
  const HAIRS = ["#111827", "#3b2314", "#6b3e26", "#b47b38", "#e6c36a", "#991b1b", "#cbd5e1", "#e2e8f0"];
  const EYES = ["#1e293b", "#451a03", "#0369a1", "#15803d", "#64748b", "#0f766e"];
  const FACES = ["M28,24 Q50,18 72,24 L74,56 Q50,82 26,56 Z", "M26,26 Q50,18 74,26 L71,58 Q50,79 29,58 Z", "M29,24 Q50,16 71,24 L72,60 Q50,84 28,60 Z", "M27,25 Q50,20 73,25 L75,54 Q50,78 25,54 Z", "M28,22 Q50,16 72,22 L70,58 Q50,80 30,58 Z"];
  const HAIR_STYLES = [
    "", // 0 rapado
    "M25,30 Q50,10 75,30 Q72,18 50,16 Q28,18 25,30 Z", // 1 corto
    "M24,32 Q38,8 62,14 Q76,20 76,32 Q60,22 24,32 Z", // 2 tupé
    "M24,34 Q50,6 76,34 Q68,18 50,20 Q32,18 24,34 Z", // 3 degradado
    "M22,36 Q30,10 50,12 Q70,10 78,36 Q65,24 35,24 Z", // 4 afro corto
    "M24,30 Q40,12 72,22 L76,36 Q55,22 24,30 Z", // 5 flequillo
    "M22,38 Q22,10 50,10 Q78,10 78,38 L74,50 Q70,24 50,24 Q30,24 26,50 Z", // 6 melena
    "M25,28 L34,12 L44,22 L54,10 L64,22 L75,28 Q50,20 25,28 Z", // 7 pinchos
    "M26,30 Q50,12 74,30 L70,22 Q50,14 30,22 Z", // 8 buzz
    "M22,34 Q50,8 78,34 Q74,14 50,12 Q26,14 22,34 Z", // 9 rizado
    "M25,30 Q50,14 75,30 L72,18 Q50,8 28,18 Z", // 10 clásico
    "M24,32 Q50,10 76,32 L78,44 Q65,20 35,20 L22,44 Z" // 11 moderno
  ];

  function defaultConfig(role = "player") {
    return {
      skin: 2, face: 0, hairStyle: 2, hairColor: 0,
      brows: 0, eyeColor: 0, nose: 0, mouth: 0, beard: 0,
      accessory: role === "manager" ? 1 : 0
    };
  }

  function randomConfig(role = "player") {
    const r = n => Math.floor(Math.random() * n);
    return {
      skin: r(SKINS.length), face: r(FACES.length), hairStyle: r(HAIR_STYLES.length),
      hairColor: r(HAIRS.length), brows: r(5), eyeColor: r(EYES.length),
      nose: r(4), mouth: r(5), beard: r(6), accessory: r(4)
    };
  }

  function renderSVG(cfg, clubColors = ["#7c3aed", "#06b6d4"], role = "player", size = 64) {
    const c = { ...defaultConfig(role), ...(cfg || {}) };
    const skin = SKINS[c.skin % SKINS.length];
    const hair = HAIRS[c.hairColor % HAIRS.length];
    const eye = EYES[c.eyeColor % EYES.length];
    const facePath = FACES[c.face % FACES.length];
    const c1 = clubColors[0] || "#7c3aed", c2 = clubColors[1] || "#06b6d4";

    // Outfit
    let outfit = `<path d="M18,98 Q24,74 50,74 Q76,74 82,98 Z" fill="${c1}" stroke="${c2}" stroke-width="2"/>`;
    if (role === "manager" && c.accessory === 1) {
      outfit = `<path d="M18,98 Q24,74 50,74 Q76,74 82,98 Z" fill="#1e293b"/><polygon points="46,74 54,74 52,94 48,94" fill="${c1}"/>`;
    }

    // Beard
    const beards = [
      "",
      `<path d="M30,58 Q50,78 70,58 Q50,72 30,58 Z" fill="${hair}" opacity="0.35"/>`,
      `<path d="M28,52 Q50,82 72,52 Q70,74 50,78 Q30,74 28,52 Z" fill="${hair}" opacity="0.85"/>`,
      `<path d="M40,62 Q50,76 60,62 Q50,70 40,62 Z" fill="${hair}" opacity="0.85"/>`,
      `<path d="M44,68 Q50,77 56,68 Z" fill="${hair}" opacity="0.85"/>`,
      `<path d="M38,59 Q50,55 62,59 Q50,62 38,59 Z" fill="${hair}" opacity="0.9"/>`
    ];

    // Mouths
    const mouths = [
      `<path d="M42,64 Q50,69 58,64" stroke="#7f1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      `<path d="M43,65 L57,65" stroke="#7f1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>`,
      `<path d="M41,63 Q50,72 59,63 Z" fill="#fff"/>`,
      `<path d="M43,66 Q50,63 57,66" stroke="#7f1d1d" stroke-width="2" fill="none"/>`,
      `<ellipse cx="50" cy="65" rx="4" ry="2.5" fill="#7f1d1d"/>`
    ];

    // Accessories
    let accSvg = "";
    if (role === "player" && c.accessory === 1) accSvg = `<rect x="26" y="25" width="48" height="5" rx="2" fill="${c2}"/>`;
    if (role === "player" && c.accessory === 2) accSvg = `<rect x="44" y="51" width="12" height="4" rx="1" fill="#f8fafc"/>`;
    if (role === "player" && c.accessory === 3) accSvg = `<circle cx="25" cy="52" r="2.2" fill="#eab308"/>`;
    if (role === "manager" && c.accessory === 2) accSvg = `<rect x="33" y="40" width="14" height="9" rx="2" fill="none" stroke="#cbd5e1" stroke-width="1.8"/><rect x="53" y="40" width="14" height="9" rx="2" fill="none" stroke="#cbd5e1" stroke-width="1.8"/><line x1="47" y1="44" x2="53" y2="44" stroke="#cbd5e1" stroke-width="1.8"/>`;

    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="border-radius:12px;background:#0b0f19;border:1px solid rgba(255,255,255,0.12);flex-shrink:0;">
      ${outfit}
      <rect x="42" y="64" width="16" height="14" rx="4" fill="${skin}"/>
      <path d="${facePath}" fill="${skin}"/>
      <circle cx="40" cy="45" r="3" fill="${eye}"/><circle cx="60" cy="45" r="3" fill="${eye}"/>
      <path d="M35,${39 - (c.brows % 2)} L45,39 M55,39 L65,${39 - (c.brows % 2)}" stroke="${hair}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M50,45 L48,54 L52,54" stroke="rgba(0,0,0,0.28)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${beards[c.beard % beards.length]}
      ${mouths[c.mouth % mouths.length]}
      <path d="${HAIR_STYLES[c.hairStyle % HAIR_STYLES.length]}" fill="${hair}"/>
      ${accSvg}
    </svg>`;
  }

  function openModal(currentCfg, role, clubColors, onSave) {
    document.getElementById("avatarModal")?.remove();
    let cfg = { ...defaultConfig(role), ...(currentCfg || {}) };

    const modal = document.createElement("div");
    modal.id = "avatarModal";
    modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.86);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;";

    const fields = [
      ["skin", "Tono de piel", SKINS.length],
      ["face", "Forma cara", FACES.length],
      ["hairStyle", "Peinado", HAIR_STYLES.length],
      ["hairColor", "Color pelo", HAIRS.length],
      ["brows", "Cejas", 5],
      ["eyeColor", "Ojos", EYES.length],
      ["mouth", "Boca", 5],
      ["beard", "Barba", 6],
      ["accessory", "Accesorio", 4]
    ];

    function redraw() {
      modal.querySelector("#avPreview").innerHTML = renderSVG(cfg, clubColors, role, 120);
      fields.forEach(([k]) => {
        const el = modal.querySelector(`#av_${k}`);
        if (el) el.textContent = cfg[k] + 1;
      });
    }

    modal.innerHTML = `<div style="background:#121829;border:1px solid #7c3aed;border-radius:16px;max-width:480px;width:100%;padding:16px;color:#f3f4f6;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3>🎨 Creador de Avatar (${role === "manager" ? "Mánager" : "Jugador"})</h3>
        <button class="btn btn-gold" id="avRand">🎲 Aleatorio</button>
      </div>
      <div style="display:flex;justify-content:center;margin-bottom:14px;" id="avPreview"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
        ${fields.map(([k, lbl, max]) => `<div style="display:flex;justify-content:space-between;align-items:center;background:#0b0f19;padding:6px 10px;border-radius:8px;font-size:0.82rem;">
          <span>${lbl}</span>
          <div>
            <button class="btn" data-k="${k}" data-d="-1" data-m="${max}">◀</button>
            <span id="av_${k}" style="margin:0 6px;">${cfg[k] + 1}</span>
            <button class="btn" data-k="${k}" data-d="1" data-m="${max}">▶</button>
          </div>
        </div>`).join("")}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn" id="avCancel">Cancelar</button>
        <button class="btn btn-green" id="avSave">✅ Guardar Avatar</button>
      </div>
    </div>`;

    modal.addEventListener("click", e => {
      const b = e.target.closest("button[data-k]");
      if (b) {
        const k = b.dataset.k, d = Number(b.dataset.d), m = Number(b.dataset.m);
        cfg[k] = (cfg[k] + d + m) % m;
        redraw();
      }
    });
    modal.querySelector("#avRand").onclick = () => { cfg = randomConfig(role); redraw(); };
    modal.querySelector("#avCancel").onclick = () => modal.remove();
    modal.querySelector("#avSave").onclick = () => { onSave(cfg); modal.remove(); };

    document.body.appendChild(modal);
    redraw();
  }

  window.AvatarCreator = { defaultConfig, randomConfig, renderSVG, openModal };
})();
