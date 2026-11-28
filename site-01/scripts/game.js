(() => {
  const WAVES = [
    { name: "Разминка", spawnInterval: 0.7, speedMin: 145, speedMax: 195, hazardChance: 0.12, goldChance: 0.14 },
    { name: "Пошёл движ", spawnInterval: 0.54, speedMin: 185, speedMax: 245, hazardChance: 0.22, goldChance: 0.17 },
    { name: "Турбо-режим", spawnInterval: 0.43, speedMin: 220, speedMax: 295, hazardChance: 0.28, goldChance: 0.2 },
    { name: "Неоновый разнос", spawnInterval: 0.35, speedMin: 255, speedMax: 345, hazardChance: 0.32, goldChance: 0.24 },
  ];

  const COLORS = {
    bg: "#06070c",
    grid: "rgba(0, 229, 255, 0.07)",
    ink: "#f2f5fc",
    surface: "#0d1018",
    cyan: "#00e5ff",
    amber: "#ffc43d",
    lime: "#22ff88",
    magenta: "#ff2e93",
  };

  function formatClock(totalSeconds) {
    const clamped = Math.max(0, Math.ceil(totalSeconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  class LootCatcherGame {
    constructor({ canvas, durationSeconds, onHudUpdate, onComplete, sound }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.duration = durationSeconds;
      this.onHudUpdate = onHudUpdate;
      this.onComplete = onComplete;
      this.sound = sound;

      this.width = 360;
      this.height = 400;
      this.dpr = 1;

      this.running = false;
      this.rafId = 0;
      this.startTime = 0;
      this.lastFrame = 0;
      this.spawnTimer = 0;
      this.gridOffset = 0;

      this.score = 0;
      this.combo = 1;
      this.streak = 0;
      this.maxCombo = 1;
      this.waveIndex = 0;
      this.magnetLeft = 0;
      this.shakeTime = 0;

      this.paddle = {
        x: 180,
        y: 356,
        w: 78,
        h: 18,
        targetX: 180,
        trail: [],
      };

      this.keys = { left: false, right: false };
      this.isDragging = false;
      this.items = [];
      this.particles = [];
      this.popups = [];

      this.handlePointerDown = this.handlePointerDown.bind(this);
      this.handlePointerMove = this.handlePointerMove.bind(this);
      this.handlePointerUp = this.handlePointerUp.bind(this);
      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handleKeyUp = this.handleKeyUp.bind(this);
      this.handleResize = this.handleResize.bind(this);
      this.loop = this.loop.bind(this);
    }

    start() {
      this.stop();
      this.handleResize();

      this.score = 0;
      this.combo = 1;
      this.streak = 0;
      this.maxCombo = 1;
      this.waveIndex = 0;
      this.magnetLeft = 0;
      this.shakeTime = 0;
      this.items = [];
      this.particles = [];
      this.popups = [];
      this.paddle.trail = [];
      this.spawnTimer = 0.2;

      this.paddle.x = this.width / 2;
      this.paddle.targetX = this.width / 2;
      this.paddle.y = this.height - 38;

      this.attachEvents();

      this.running = true;
      this.startTime = performance.now();
      this.lastFrame = this.startTime;

      this.emitHud(this.duration);
      this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.detachEvents();
    }

    attachEvents() {
      this.canvas.addEventListener("pointerdown", this.handlePointerDown);
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      window.addEventListener("pointercancel", this.handlePointerUp);
      window.addEventListener("keydown", this.handleKeyDown);
      window.addEventListener("keyup", this.handleKeyUp);
      window.addEventListener("resize", this.handleResize);
    }

    detachEvents() {
      this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
      window.removeEventListener("pointermove", this.handlePointerMove);
      window.removeEventListener("pointerup", this.handlePointerUp);
      window.removeEventListener("pointercancel", this.handlePointerUp);
      window.removeEventListener("keydown", this.handleKeyDown);
      window.removeEventListener("keyup", this.handleKeyUp);
      window.removeEventListener("resize", this.handleResize);
    }

    handleResize() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.paddle.y = this.height - 38;
      this.paddle.x = this.clampPaddle(this.paddle.x);
      this.paddle.targetX = this.clampPaddle(this.paddle.targetX);
    }

    clampPaddle(x) {
      const half = this.paddle.w / 2 + 8;
      return Math.max(half, Math.min(this.width - half, x));
    }

    pointerToX(e) {
      const rect = this.canvas.getBoundingClientRect();
      return e.clientX - rect.left;
    }

    handlePointerDown(e) {
      this.isDragging = true;
      this.paddle.targetX = this.clampPaddle(this.pointerToX(e));
      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures
        }
      }
    }

    handlePointerMove(e) {
      if (!this.isDragging) return;
      this.paddle.targetX = this.clampPaddle(this.pointerToX(e));
    }

    handlePointerUp() {
      this.isDragging = false;
    }

    handleKeyDown(e) {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "ф" || e.key === "Ф") {
        this.keys.left = true;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "в" || e.key === "В") {
        this.keys.right = true;
      }
    }

    handleKeyUp(e) {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A" || e.key === "ф" || e.key === "Ф") {
        this.keys.left = false;
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D" || e.key === "в" || e.key === "В") {
        this.keys.right = false;
      }
    }

    spawnItem() {
      const wave = WAVES[this.waveIndex];
      const roll = Math.random();
      let kind = "gift";

      if (roll < wave.hazardChance) {
        kind = "hazard";
      } else if (roll < wave.hazardChance + 0.08) {
        kind = "boost";
      } else if (roll < wave.hazardChance + 0.08 + wave.goldChance) {
        kind = "gold";
      }

      const margin = 24;
      const x = margin + Math.random() * Math.max(40, this.width - margin * 2);
      const speed = wave.speedMin + Math.random() * (wave.speedMax - wave.speedMin);

      this.items.push({
        kind,
        x,
        y: -22,
        r: kind === "gold" ? 15 : 14,
        speed,
        vx: (Math.random() - 0.5) * 32,
        rot: (Math.random() - 0.5) * 0.4,
        spin: (Math.random() - 0.5) * 1.4,
      });
    }

    spawnBurst(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.35;
        const speed = 60 + Math.random() * 95;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 3 + Math.random() * 3,
          life: 0.46,
          maxLife: 0.46,
          color,
        });
      }
    }

    addPopup(x, y, text, color) {
      this.popups.push({
        x: Math.max(44, Math.min(this.width - 44, x)),
        y,
        text,
        color,
        life: 0.78,
        maxLife: 0.78,
      });
    }

    emitHud(timeLeft) {
      const wave = WAVES[this.waveIndex];
      this.onHudUpdate({
        timeLeft,
        timeFormatted: formatClock(timeLeft),
        score: this.score,
        combo: this.combo,
        waveNumber: this.waveIndex + 1,
        totalWaves: WAVES.length,
        waveName: wave.name,
        magnetActive: this.magnetLeft > 0,
      });
    }

    update(dt, elapsed) {
      const progress = Math.max(0, Math.min(1, elapsed / this.duration));
      const nextWave = Math.max(0, Math.min(WAVES.length - 1, Math.floor(progress * WAVES.length)));
      if (nextWave !== this.waveIndex) {
        this.waveIndex = nextWave;
        this.addPopup(this.width / 2, 76, `Волна ${this.waveIndex + 1}: ${WAVES[this.waveIndex].name}`, COLORS.cyan);
      }

      this.gridOffset = (this.gridOffset + dt * (28 + this.waveIndex * 14)) % 32;

      if (this.magnetLeft > 0) {
        this.magnetLeft = Math.max(0, this.magnetLeft - dt);
      }
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }

      const keySpeed = 440;
      if (this.keys.left) {
        this.paddle.targetX = this.clampPaddle(this.paddle.targetX - keySpeed * dt);
      }
      if (this.keys.right) {
        this.paddle.targetX = this.clampPaddle(this.paddle.targetX + keySpeed * dt);
      }
      this.paddle.x += (this.paddle.targetX - this.paddle.x) * Math.min(1, dt * 19);

      this.paddle.trail.unshift(this.paddle.x);
      if (this.paddle.trail.length > 5) {
        this.paddle.trail.pop();
      }

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnItem();
        this.spawnTimer = WAVES[this.waveIndex].spawnInterval * (0.82 + Math.random() * 0.36);
      }

      const px = this.paddle.x;
      const py = this.paddle.y;
      const halfW = this.paddle.w / 2;
      const halfH = this.paddle.h / 2;

      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];

        if (this.magnetLeft > 0 && item.kind !== "hazard") {
          const dx = px - item.x;
          const dy = py - item.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 185 && dist > 1) {
            item.x += (dx / dist) * 210 * dt;
          }
        }

        item.x += item.vx * dt;
        item.rot += item.spin * dt;
        if (item.x < 18 || item.x > this.width - 18) {
          item.vx *= -1;
          item.x = Math.max(18, Math.min(this.width - 18, item.x));
        }
        item.y += item.speed * dt;

        const hitX = Math.abs(item.x - px) <= halfW + item.r * 0.65;
        const hitY = item.y + item.r >= py - halfH && item.y - item.r <= py + halfH;

        if (hitX && hitY) {
          this.items.splice(i, 1);

          if (item.kind === "hazard") {
            this.streak = 0;
            this.combo = 1;
            this.score = Math.max(0, this.score - 30);
            this.shakeTime = 0.2;
            this.spawnBurst(item.x, py - 8, COLORS.magenta);
            this.addPopup(item.x, py - 24, "-30", COLORS.magenta);
            this.sound.hitHazard();
          } else {
            this.streak += 1;
            this.combo = Math.min(4, 1 + Math.floor(this.streak / 5));
            this.maxCombo = Math.max(this.maxCombo, this.combo);

            if (item.kind === "gold") {
              const pts = 50 * this.combo;
              this.score += pts;
              this.spawnBurst(item.x, py - 8, COLORS.amber);
              this.addPopup(item.x, py - 24, `+${pts}`, COLORS.amber);
              this.sound.catchGold();
            } else if (item.kind === "boost") {
              const pts = 30 * this.combo;
              this.score += pts;
              this.magnetLeft = 5;
              this.spawnBurst(item.x, py - 8, COLORS.lime);
              this.addPopup(item.x, py - 24, `Магнит +${pts}`, COLORS.lime);
              this.sound.catchBoost();
            } else {
              const pts = 20 * this.combo;
              this.score += pts;
              this.spawnBurst(item.x, py - 8, COLORS.cyan);
              this.addPopup(item.x, py - 24, `+${pts}`, COLORS.cyan);
              this.sound.catchGift();
            }
          }
          continue;
        }

        if (item.y - item.r > this.height + 16) {
          if (item.kind === "gift" || item.kind === "gold") {
            this.streak = 0;
            this.combo = 1;
          }
          this.items.splice(i, 1);
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= 38 * dt;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
    }

    drawGrid(ctx) {
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      const step = 32;
      ctx.beginPath();
      for (let x = step; x < this.width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
      }
      for (let y = this.gridOffset; y < this.height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
      }
      ctx.stroke();
    }

    drawItem(ctx, item) {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rot);

      if (item.kind === "gift") {
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 12;
        ctx.fillStyle = "rgba(0, 229, 255, 0.18)";
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 1.75;
        this.roundRect(ctx, -12, -12, 24, 24, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.cyan;
        ctx.fillRect(-1.5, -11, 3, 22);
        ctx.fillRect(-11, -1.5, 22, 3);
      } else if (item.kind === "gold") {
        ctx.shadowColor = COLORS.amber;
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(255, 196, 61, 0.2)";
        ctx.strokeStyle = COLORS.amber;
        ctx.lineWidth = 1.75;
        this.roundRect(ctx, -14, -10, 28, 20, 4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeRect(-8, -4, 16, 8);
      } else if (item.kind === "boost") {
        ctx.shadowColor = COLORS.lime;
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(34, 255, 136, 0.22)";
        ctx.strokeStyle = COLORS.lime;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.lime;
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.shadowColor = COLORS.magenta;
        ctx.shadowBlur = 14;
        ctx.fillStyle = "rgba(255, 46, 147, 0.18)";
        ctx.strokeStyle = COLORS.magenta;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.lineTo(5, 5);
        ctx.moveTo(5, -5);
        ctx.lineTo(-5, 5);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawPaddle(ctx) {
      const { x, y, w, h, trail } = this.paddle;
      const accent = this.magnetLeft > 0 ? COLORS.lime : COLORS.cyan;

      // Motion trail
      for (let i = trail.length - 1; i >= 1; i--) {
        const tx = trail[i];
        const alpha = (1 - i / trail.length) * 0.18;
        ctx.fillStyle = this.magnetLeft > 0 ? `rgba(34, 255, 136, ${alpha})` : `rgba(0, 229, 255, ${alpha})`;
        this.roundRect(ctx, tx - w / 2, y - h / 2, w, h, 8);
        ctx.fill();
      }

      const left = x - w / 2;
      const top = y - h / 2;

      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 16;
      ctx.fillStyle = COLORS.surface;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      this.roundRect(ctx, left, top, w, h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      this.roundRect(ctx, left + 14, top + 6, w - 28, 4, 2);
      ctx.fill();
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, this.width, this.height);

      if (this.shakeTime > 0) {
        const mag = (this.shakeTime / 0.2) * 4.5;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag);
      }

      this.drawGrid(ctx);

      for (const item of this.items) {
        this.drawItem(ctx, item);
      }

      this.drawPaddle(ctx);

      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      for (const pop of this.popups) {
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    }

    loop(now) {
      if (!this.running) return;
      const dt = Math.max(0, Math.min(0.05, (now - this.lastFrame) / 1000));
      this.lastFrame = now;

      const elapsed = Math.max(0, (now - this.startTime) / 1000);
      const timeLeft = Math.max(0, this.duration - elapsed);

      this.update(dt, elapsed);
      this.render();
      this.emitHud(timeLeft);

      if (timeLeft <= 0) {
        this.stop();
        this.sound.finish();
        this.onComplete({
          score: this.score,
          maxCombo: this.maxCombo,
        });
        return;
      }

      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  window.IvanQuestGame = { LootCatcherGame, formatClock };
})();
