// 5.º Minijuego: Lanzamiento de Penaltis (Flick Penalty) en HTML5 Canvas

window.PenaltisGame = {
  canvas: null,
  ctx: null,
  mode: "sudden", // "sudden" | "cup"
  gkLevel: 0,
  gks: [
    { name: "Portero Base", speed: 0.055, reach: 34, color: "#94A3B8" },
    { name: "Jan Oblak", speed: 0.072, reach: 42, color: "#F59E0B" },
    { name: "Thibaut Courtois", speed: 0.085, reach: 48, color: "#38BDF8" },
    { name: "Dibu Martínez", speed: 0.098, reach: 52, color: "#10B981" },
    { name: "Casillas / Yashin", speed: 0.115, reach: 56, color: "#FCD34D" }
  ],
  streak: 0,
  best: 0,
  cupUser: [],
  cupAi: [],
  dragging: false,
  points: [],
  animating: false,
  ball: { x: 240, y: 310, r: 13, vx: 0, vy: 0, curve: 0, scale: 1 },
  gk: { x: 240, y: 118, targetX: 240, diveDir: 0 },
  netShake: 0,
  sparks: [],
  msg: "Desliza desde el balón hacia la portería",

  init() {
    this.canvas = document.getElementById("penaltyCanvas");
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext("2d");
    this.best = parseInt(localStorage.getItem("futboldeoro_pen_best") || "0", 10);
    this.bindEvents();
    this.resetRound();
    this.loop();
  },

  setMode(m) {
    this.mode = m;
    this.streak = 0;
    this.cupUser = [];
    this.cupAi = [];
    this.gkLevel = 0;
    this.msg = m === "sudden" ? "Muerte Súbita: ¡No falles!" : "Tanda de 5 Penaltis vs IA";
    this.resetRound();
    this.updateHUD();
  },

  resetRound() {
    this.animating = false;
    this.ball = { x: 240, y: 310, r: 13, vx: 0, vy: 0, curve: 0, scale: 1 };
    this.gk = { x: 240, y: 118, targetX: 240, diveDir: 0 };
    this.points = [];
    this.updateHUD();
  },

  bindEvents() {
    const getPos = e => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    };

    this.canvas.addEventListener("pointerdown", e => {
      if (this.animating) return;
      const p = getPos(e);
      if (Math.hypot(p.x - this.ball.x, p.y - this.ball.y) < 55) {
        this.dragging = true;
        this.points = [p];
        this.canvas.setPointerCapture(e.pointerId);
      }
    });

    this.canvas.addEventListener("pointermove", e => {
      if (!this.dragging) return;
      this.points.push(getPos(e));
      if (this.points.length > 24) this.points.shift();
    });

    this.canvas.addEventListener("pointerup", () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.shoot();
    });
  },

  shoot() {
    if (this.points.length < 2) return;
    const p0 = this.points[0];
    const p1 = this.points[this.points.length - 1];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    if (dy > -25) {
      this.msg = "Desliza hacia ARRIBA (portería)";
      this.points = [];
      return;
    }

    const dist = Math.hypot(dx, dy);
    const power = Math.min(1.45, Math.max(0.55, dist / 165));
    const mid = this.points[Math.floor(this.points.length / 2)];
    const straightX = (p0.x + p1.x) / 2;
    const curve = (mid.x - straightX) * 0.022;

    this.ball.vx = (dx / 15) * power;
    this.ball.vy = (dy / 15) * power;
    this.ball.curve = curve;
    this.animating = true;
    window.App.playSound("whistle");

    const gkObj = this.gks[Math.min(this.gkLevel, this.gks.length - 1)];
    const guess = (Math.random() - 0.5) * 210;
    this.gk.targetX = Math.max(125, Math.min(355, 240 + guess));
    this.gk.diveDir = this.gk.targetX > 240 ? 1 : -1;
    this.gk.speed = gkObj.speed;
  },

  finishShot(isGoal, reason) {
    this.animating = false;
    this.msg = reason;
    if (isGoal) {
      this.netShake = 12;
      for (let i = 0; i < 16; i++) {
        this.sparks.push({ x: this.ball.x, y: this.ball.y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 22 });
      }
      window.App.playSound("chime");
    } else {
      window.App.playSound("error");
    }

    if (this.mode === "sudden") {
      if (isGoal) {
        this.streak++;
        this.gkLevel = Math.min(4, Math.floor(this.streak / 2));
        if (this.streak > this.best) {
          this.best = this.streak;
          localStorage.setItem("futboldeoro_pen_best", String(this.best));
        }
      } else {
        this.streak = 0;
        this.gkLevel = 0;
      }
    } else {
      this.cupUser.push(isGoal ? "⚽" : "❌");
      const aiGoal = Math.random() < 0.72;
      this.cupAi.push(aiGoal ? "⚽" : "❌");
      if (this.cupUser.length >= 5) {
        const uG = this.cupUser.filter(x => x === "⚽").length;
        const aG = this.cupAi.filter(x => x === "⚽").length;
        this.msg = uG > aG ? `🏆 ¡GANASTE LA TANDA ${uG}-${aG}!` : (uG < aG ? `💔 Perdiste la tanda ${uG}-${aG}` : `🤝 Empate ${uG}-${aG}`);
        if (uG > aG) window.App.playSound("fanfare");
      }
    }

    this.updateHUD();
    setTimeout(() => this.resetRound(), 1100);
  },

  updateHUD() {
    const gkObj = this.gks[Math.min(this.gkLevel, this.gks.length - 1)];
    const el = document.getElementById("penHud");
    if (!el) return;
    if (this.mode === "sudden") {
      el.innerHTML = `Portero: <b style="color:var(--gold);">${gkObj.name}</b> · Racha: <b style="color:var(--green);">${this.streak}</b> · Récord: <b>${this.best}</b>`;
    } else {
      el.innerHTML = `Tú: <b>${this.cupUser.join("") || "—"}</b> | IA: <b>${this.cupAi.join("") || "—"}</b>`;
    }
    const msgEl = document.getElementById("penMsg");
    if (msgEl) msgEl.textContent = this.msg;
  },

  loop() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Pitch & penalty box
    ctx.fillStyle = "#064E3B";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(70, 50, 340, 140);

    // Goalposts
    const shake = this.netShake > 0 ? Math.sin(this.netShake * 1.5) * 3 : 0;
    if (this.netShake > 0) this.netShake--;
    ctx.strokeStyle = "#F8FAFC";
    ctx.lineWidth = 5;
    ctx.strokeRect(105 + shake, 48, 270, 82);

    // Goalkeeper
    if (this.animating) {
      this.gk.x += (this.gk.targetX - this.gk.x) * (this.gk.speed || 0.08);
    }
    const gkObj = this.gks[Math.min(this.gkLevel, this.gks.length - 1)];
    ctx.fillStyle = gkObj.color;
    ctx.beginPath();
    ctx.arc(this.gk.x, this.gk.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(this.gk.x - 16, this.gk.y + 12, 32, 22);

    // Trajectory guide dots while dragging
    if (this.dragging && this.points.length > 1) {
      const p0 = this.points[0], p1 = this.points[this.points.length - 1];
      for (let i = 1; i <= 6; i++) {
        const t = i / 6;
        ctx.fillStyle = `rgba(245, 158, 11, ${1 - t * 0.6})`;
        ctx.beginPath();
        ctx.arc(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ball physics
    if (this.animating) {
      this.ball.vx += this.ball.curve;
      this.ball.x += this.ball.vx;
      this.ball.y += this.ball.vy;
      this.ball.scale = Math.max(0.55, 0.55 + (this.ball.y / 310) * 0.45);

      if (this.ball.y <= 125) {
        if (this.ball.y < 42) {
          this.finishShot(false, "❌ ¡FUERA! Por encima del larguero");
        } else if (this.ball.x < 108 || this.ball.x > 372) {
          this.finishShot(false, "❌ ¡POSTE / FUERA!");
        } else if (Math.abs(this.ball.x - this.gk.x) < gkObj.reach * 0.68) {
          this.finishShot(false, `🧤 ¡PARADÓN de ${gkObj.name}!`);
        } else {
          this.finishShot(true, "⚽ ¡GOOOLAZO POR LA ESCUADRA!");
        }
      }
    }

    // Draw ball
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r * this.ball.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sparks
    this.sparks = this.sparks.filter(s => s.life > 0);
    this.sparks.forEach(s => {
      s.x += s.vx; s.y += s.vy; s.life--;
      ctx.fillStyle = "#FCD34D";
      ctx.fillRect(s.x, s.y, 4, 4);
    });

    requestAnimationFrame(() => this.loop());
  }
};
