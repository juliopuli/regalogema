(() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");

  const confettiCanvas = document.getElementById("confetti-canvas");
  const cctx = confettiCanvas.getContext("2d");

  const introEl = document.getElementById("intro");
  const hintEl = document.getElementById("hint");
  const greetingEl = document.getElementById("greeting");
  const drawerEl = document.getElementById("gift-drawer");
  const reopenBtn = document.getElementById("reopen-drawer");

  const giftForm = document.getElementById("gift-form");
  const nameInput = document.getElementById("user-name");

  const modalEl = document.getElementById("gift-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalPunchline = document.getElementById("modal-punchline");
  const capInitial = document.getElementById("cap-initial");
  const capInitialOutline = document.getElementById("cap-initial-outline");
  const tryAnotherBtn = document.getElementById("try-another");
  const closeModalBtn = document.getElementById("close-modal");
  const swatches = document.querySelectorAll(".swatch");

  let W = 0;
  let H = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Estado de la escena: 'idle' | 'spiraling' | 'lit'
  let state = "idle";
  let spiralStart = 0;
  const SPIRAL_DURATION = 2200; // ms
  let litStart = 0;
  let litProgress = 0;
  let drawerShown = false;

  // Geometría del árbol (calculada al redimensionar)
  let tree = {
    cx: 0,
    topY: 0,
    bottomY: 0,
    height: 0,
    baseWidth: 0,
    trunkW: 0,
    trunkH: 0,
    snowY: 0,
    starRestY: 0,
  };

  // Partículas
  const snowflakes = [];
  const bgStars = [];
  const garlandLights = [];
  const sparkles = [];
  const confetti = [];

  const LIGHT_COLORS = [
    "#ffe066",
    "#ff6b6b",
    "#4dd0e1",
    "#69f0ae",
    "#f48fb1",
    "#fff4cc",
    "#ffb74d",
  ];

  // Paletas de color para la gorra
  const CAP_THEMES = {
    navy: {
      crown: ["#2b4570", "#1b2d4f", "#101c33"],
      front: ["#35558a", "#223861", "#162645"],
      brim: ["#243b66", "#162542", "#0c1529"],
      letterFill: "#fff6dc",
      letterStroke: "#c9932c",
    },
    red: {
      crown: ["#b82835", "#8c1823", "#570d14"],
      front: ["#cf3442", "#9e1d29", "#691018"],
      brim: ["#9c1d28", "#6e111a", "#45080e"],
      letterFill: "#fff6dc",
      letterStroke: "#d49b2a",
    },
    green: {
      crown: ["#227a4b", "#155734", "#0b331d"],
      front: ["#2a8f59", "#1a663e", "#0f4227"],
      brim: ["#1c663f", "#11452a", "#082918"],
      letterFill: "#fff6dc",
      letterStroke: "#d49b2a",
    },
    black: {
      crown: ["#3b404c", "#242830", "#13161c"],
      front: ["#484e5c", "#2c313b", "#191c24"],
      brim: ["#323742", "#1e2129", "#0f1117"],
      letterFill: "#ffe699",
      letterStroke: "#b8821d",
    },
  };

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    confettiCanvas.width = Math.floor(W * dpr);
    confettiCanvas.height = Math.floor(H * dpr);
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Proporciones del árbol para que encaje perfecto con el título arriba y el cajón abajo
    tree.cx = W / 2;
    tree.snowY = H * 0.77;
    tree.topY = Math.max(H * 0.30, 185);
    const maxTreeH = Math.min(H * 0.43, 380);
    tree.bottomY = Math.min(tree.snowY - 14, tree.topY + maxTreeH);
    tree.height = tree.bottomY - tree.topY;
    tree.baseWidth = Math.min(W * 0.66, tree.height * 0.86, 300);
    tree.trunkW = Math.max(18, tree.baseWidth * 0.11);
    tree.trunkH = Math.max(24, tree.height * 0.12);
    tree.starRestY = tree.bottomY + tree.trunkH * 0.55;

    if (snowflakes.length === 0) initParticles();
    if (garlandLights.length > 0) rebuildGarlandPositions();
  }

  function initParticles() {
    snowflakes.length = 0;
    const count = Math.min(120, Math.max(70, Math.floor((W * H) / 7500)));
    for (let i = 0; i < count; i++) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.1 + Math.random() * 2.8,
        vy: 0.35 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.6,
        tint: Math.random() > 0.7 ? "#cde3ff" : "#ffffff",
      });
    }

    bgStars.length = 0;
    for (let i = 0; i < 42; i++) {
      bgStars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.62,
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.0015 + Math.random() * 0.003,
      });
    }
  }

  // Coordenada en espiral alrededor del cono del árbol para t en [0, 1]
  function spiralPoint(t) {
    const turns = 3.6;
    const angle = t * turns * Math.PI * 2 - Math.PI * 0.5;
    const y = tree.bottomY - t * tree.height;
    // Radio sigue la forma cónica del árbol, estrechándose hacia la punta
    const coneRadius = (tree.baseWidth * 0.45) * (1 - t * 0.92);
    const x = tree.cx + Math.cos(angle) * coneRadius;
    const depth = Math.sin(angle); // > 0 frente del árbol
    return { x, y, depth, t };
  }

  function rebuildGarlandPositions() {
    for (const light of garlandLights) {
      const p = spiralPoint(light.t);
      light.x = p.x;
      light.y = p.y;
      light.depth = p.depth;
    }
  }

  // Sonido navideño suave con Web Audio API (sin archivos externos)
  function playChime(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ac = new AudioCtx();
      const now = ac.currentTime;

      const notes =
        type === "star"
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5] // C5 E5 G5 C6 E6
          : [523.25, 659.25, 783.99, 1046.5]; // Ta-da!

      notes.forEach((freq, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type === "star" ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now + i * (type === "star" ? 0.18 : 0.09));

        const startT = now + i * (type === "star" ? 0.18 : 0.09);
        gain.gain.setValueAtTime(0.0001, startT);
        gain.gain.exponentialRampToValueAtTime(0.08, startT + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startT + (type === "star" ? 0.7 : 0.45));

        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(startT);
        osc.stop(startT + 0.75);
      });
    } catch {
      // Silencioso si el navegador bloquea audio
    }
  }

  function startTreeAnimation() {
    if (state !== "idle") return;
    state = "spiraling";
    spiralStart = performance.now();
    garlandLights.length = 0;

    introEl.classList.add("hidden");
    hintEl.classList.add("hidden");
    playChime("star");
  }

  // Dibujar cielo nocturno
  function drawSky(now) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#030816");
    grad.addColorStop(0.55, "#071330");
    grad.addColorStop(1, "#122854");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Resplandor suave detrás del árbol
    const aura = ctx.createRadialGradient(
      tree.cx,
      tree.topY + tree.height * 0.45,
      10,
      tree.cx,
      tree.topY + tree.height * 0.45,
      Math.max(W, H) * 0.5
    );
    aura.addColorStop(0, `rgba(38, 78, 150, ${0.26 + litProgress * 0.18})`);
    aura.addColorStop(1, "rgba(5, 11, 28, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // Estrellas de fondo
    for (const s of bgStars) {
      const a = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
      ctx.fillStyle = `rgba(225, 238, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dibujar colina de nieve inferior
  function drawSnowbank() {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, tree.snowY + 18);
    ctx.quadraticCurveTo(W * 0.5, tree.snowY - 26, W, tree.snowY + 18);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();

    const snowGrad = ctx.createLinearGradient(0, tree.snowY - 22, 0, H);
    snowGrad.addColorStop(0, "#dbe5f2");
    snowGrad.addColorStop(0.35, "#b3c3d9");
    snowGrad.addColorStop(1, "#7c91b0");
    ctx.fillStyle = snowGrad;
    ctx.fill();

    // Reflejo cálido de la luz del árbol sobre la nieve
    if (litProgress > 0.01) {
      const warm = ctx.createRadialGradient(
        tree.cx,
        tree.bottomY + 18,
        8,
        tree.cx,
        tree.bottomY + 24,
        tree.baseWidth * 0.85
      );
      warm.addColorStop(0, `rgba(255, 222, 128, ${0.42 * litProgress})`);
      warm.addColorStop(0.55, `rgba(255, 200, 95, ${0.14 * litProgress})`);
      warm.addColorStop(1, "rgba(255, 200, 95, 0)");
      ctx.fillStyle = warm;
      ctx.fill();
    }
    ctx.restore();
  }

  // Dibujar árbol de 4 niveles festoneados
  function drawTree() {
    const { cx, topY, bottomY, height, baseWidth, trunkW, trunkH } = tree;

    // Tronco
    ctx.fillStyle = litProgress > 0.5 ? "#5a3216" : "#3a200e";
    ctx.fillRect(cx - trunkW / 2, bottomY - 4, trunkW, trunkH + 4);

    // 4 niveles de ramas (de abajo hacia arriba)
    const tiers = [
      { yTop: topY + height * 0.56, yBot: bottomY, w: baseWidth * 0.52, scallops: 5 },
      { yTop: topY + height * 0.36, yBot: topY + height * 0.72, w: baseWidth * 0.41, scallops: 4 },
      { yTop: topY + height * 0.17, yBot: topY + height * 0.5, w: baseWidth * 0.3, scallops: 4 },
      { yTop: topY, yBot: topY + height * 0.3, w: baseWidth * 0.2, scallops: 3 },
    ];

    // Interpolación de color entre apagado y encendido
    const mix = (a, b, p) => Math.round(a + (b - a) * p);
    const topR = mix(14, 34, litProgress);
    const topG = mix(54, 128, litProgress);
    const topB = mix(30, 68, litProgress);

    const botR = mix(7, 15, litProgress);
    const botG = mix(30, 72, litProgress);
    const botB = mix(17, 38, litProgress);

    tiers.forEach((tier, idx) => {
      const grad = ctx.createLinearGradient(cx, tier.yTop, cx, tier.yBot);
      grad.addColorStop(0, `rgb(${topR + idx * 4}, ${topG + idx * 8}, ${topB + idx * 4})`);
      grad.addColorStop(1, `rgb(${botR}, ${botG}, ${botB})`);

      ctx.beginPath();
      ctx.moveTo(cx, tier.yTop);
      ctx.lineTo(cx + tier.w, tier.yBot);

      // Borde inferior festoneado
      const step = (tier.w * 2) / tier.scallops;
      for (let i = 0; i < tier.scallops; i++) {
        const xRight = cx + tier.w - i * step;
        const xLeft = xRight - step;
        const xMid = (xRight + xLeft) / 2;
        ctx.quadraticCurveTo(xMid, tier.yBot + 10, xLeft, tier.yBot);
      }

      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Sombra sutil bajo cada nivel
      ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Iluminación dorada desde la estrella en la copa
    if (litProgress > 0.05) {
      const topGlow = ctx.createRadialGradient(
        cx,
        topY + 10,
        4,
        cx,
        topY + height * 0.3,
        baseWidth * 0.42
      );
      topGlow.addColorStop(0, `rgba(255, 240, 160, ${0.42 * litProgress})`);
      topGlow.addColorStop(0.5, `rgba(140, 235, 145, ${0.14 * litProgress})`);
      topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = topGlow;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx + baseWidth * 0.5, bottomY);
      ctx.lineTo(cx - baseWidth * 0.5, bottomY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Dibujar estrella de 5 puntas
  function drawFivePointStar(x, y, outerR, innerR, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  // Dibujar guirnalda de luces
  function drawGarlandLights(now) {
    for (const light of garlandLights) {
      const twinkle = 0.65 + 0.35 * Math.sin(now * 0.005 + light.phase);
      const r = light.size * (light.depth > -0.15 ? 1 : 0.72);
      const alpha = (light.depth > -0.15 ? 0.95 : 0.45) * twinkle;

      // Halo de color
      const halo = ctx.createRadialGradient(light.x, light.y, 0.5, light.x, light.y, r * 3.4);
      halo.addColorStop(0, light.color);
      halo.addColorStop(0.4, light.color + "88");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(light.x, light.y, r * 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Núcleo brillante
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(light.x, light.y, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Destellos dorados que suelta la estrella al subir
  function spawnSparkle(x, y) {
    sparkles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0.3 + Math.random() * 1.1,
      r: 1.2 + Math.random() * 2.2,
      life: 1,
      decay: 0.018 + Math.random() * 0.02,
      color: Math.random() > 0.35 ? "#ffe58f" : "#ffffff",
    });
  }

  function updateAndDrawSparkles() {
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Dibujar estrella según el estado
  function drawStar(now) {
    if (state === "idle") {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
      const sx = tree.cx;
      const sy = tree.starRestY;

      // Aura exterior
      const aura = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44 + pulse * 10);
      aura.addColorStop(0, "rgba(255, 232, 140, 0.72)");
      aura.addColorStop(0.5, "rgba(255, 210, 90, 0.22)");
      aura.addColorStop(1, "rgba(255, 210, 90, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(sx, sy, 54, 0, Math.PI * 2);
      ctx.fill();

      // Anillo circular fino
      ctx.strokeStyle = `rgba(255, 232, 150, ${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, 26 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      drawFivePointStar(sx, sy, 16, 7.5, "#ffe47a");
      drawFivePointStar(sx, sy, 9, 4, "#fffbe0");
      return;
    }

    if (state === "spiraling") {
      const elapsed = now - spiralStart;
      const rawT = Math.min(1, elapsed / SPIRAL_DURATION);
      // Ease in-out suave
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      litProgress = t * 0.7;

      const pos = spiralPoint(t);

      // Añadir luces a lo largo del recorrido
      const targetLights = Math.floor(t * 54);
      while (garlandLights.length < targetLights) {
        const lt = garlandLights.length / 54;
        const lp = spiralPoint(lt);
        garlandLights.push({
          t: lt,
          x: lp.x,
          y: lp.y,
          depth: lp.depth,
          color: LIGHT_COLORS[garlandLights.length % LIGHT_COLORS.length],
          size: 3.6 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2,
        });
      }

      spawnSparkle(pos.x, pos.y);
      spawnSparkle(pos.x, pos.y);

      // Halo de la estrella en movimiento
      const glow = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 38);
      glow.addColorStop(0, "rgba(255, 248, 200, 0.95)");
      glow.addColorStop(0.45, "rgba(255, 214, 102, 0.45)");
      glow.addColorStop(1, "rgba(255, 214, 102, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 38, 0, Math.PI * 2);
      ctx.fill();

      drawFivePointStar(pos.x, pos.y, 15, 7, "#ffe885");
      drawFivePointStar(pos.x, pos.y, 8, 3.8, "#ffffff");

      if (rawT >= 1) {
        state = "lit";
        litStart = now;
        greetingEl.classList.remove("hidden");
      }
      return;
    }

    // Estado encendido: estrella coronando el árbol con destello en cruz
    const sinceLit = (now - litStart) / 1000;
    litProgress = Math.min(1, 0.7 + sinceLit * 0.7);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0035);
    const sx = tree.cx;
    const sy = tree.topY - 4;

    // Resplandor radial grande
    const bigGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 85 + pulse * 14);
    bigGlow.addColorStop(0, "rgba(255, 248, 205, 0.92)");
    bigGlow.addColorStop(0.28, "rgba(255, 222, 118, 0.45)");
    bigGlow.addColorStop(1, "rgba(255, 200, 80, 0)");
    ctx.fillStyle = bigGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, 99, 0, Math.PI * 2);
    ctx.fill();

    // Destello en cruz (4 puntas largas estilo tarjeta)
    const flareW = Math.min(W * 0.36, 155) + pulse * 14;
    const flareH = 95 + pulse * 12;

    ctx.save();
    // Haz horizontal
    const hGrad = ctx.createLinearGradient(sx - flareW, sy, sx + flareW, sy);
    hGrad.addColorStop(0, "rgba(255, 232, 150, 0)");
    hGrad.addColorStop(0.5, "rgba(255, 246, 200, 0.78)");
    hGrad.addColorStop(1, "rgba(255, 232, 150, 0)");
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.ellipse(sx, sy, flareW, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Haz vertical
    const vGrad = ctx.createLinearGradient(sx, sy - flareH, sx, sy + flareH);
    vGrad.addColorStop(0, "rgba(255, 232, 150, 0)");
    vGrad.addColorStop(0.5, "rgba(255, 246, 200, 0.78)");
    vGrad.addColorStop(1, "rgba(255, 232, 150, 0)");
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3.8, flareH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawFivePointStar(sx, sy, 19 + pulse * 1.5, 8.8, "#ffe47a");
    drawFivePointStar(sx, sy, 11, 5, "#ffffff");

    // Mostrar cajón del regalo un instante después
    if (!drawerShown && sinceLit > 1.15) {
      drawerShown = true;
      drawerEl.classList.add("open");
    }
  }

  // Nieve cayendo
  function updateAndDrawSnow(now) {
    for (const f of snowflakes) {
      f.y += f.vy;
      f.x += f.vx + Math.sin(now * 0.001 + f.phase) * 0.3;

      if (f.y > H + 8) {
        f.y = -8;
        f.x = Math.random() * W;
      }
      if (f.x < -8) f.x = W + 8;
      if (f.x > W + 8) f.x = -8;

      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.tint;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Confeti al revelar la gorra
  function launchConfetti() {
    const colors = ["#ffd66b", "#ff6b6b", "#4dd0e1", "#69f0ae", "#ffffff", "#f48fb1"];
    for (let i = 0; i < 95; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const speed = 5 + Math.random() * 9;
      confetti.push({
        x: W / 2 + (Math.random() - 0.5) * 80,
        y: H * 0.55,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        life: 1,
      });
    }
  }

  function updateAndDrawConfetti() {
    if (confetti.length === 0) {
      cctx.clearRect(0, 0, W, H);
      return;
    }
    cctx.clearRect(0, 0, W, H);
    for (let i = confetti.length - 1; i >= 0; i--) {
      const p = confetti[i];
      p.vy += 0.22;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= 0.008;

      if (p.life <= 0 || p.y > H + 30) {
        confetti.splice(i, 1);
        continue;
      }

      cctx.save();
      cctx.globalAlpha = Math.min(1, p.life * 1.4);
      cctx.translate(p.x, p.y);
      cctx.rotate(p.rot);
      cctx.fillStyle = p.color;
      cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cctx.restore();
    }
  }

  function animate(now) {
    drawSky(now);
    drawSnowbank();
    drawTree();
    drawGarlandLights(now);
    updateAndDrawSparkles();
    drawStar(now);
    updateAndDrawSnow(now);
    updateAndDrawConfetti();
    requestAnimationFrame(animate);
  }

  // Cambiar color de la gorra
  function applyCapColor(themeKey) {
    const t = CAP_THEMES[themeKey] || CAP_THEMES.navy;
    document.getElementById("crown-stop-1").setAttribute("stop-color", t.crown[0]);
    document.getElementById("crown-stop-2").setAttribute("stop-color", t.crown[1]);
    document.getElementById("crown-stop-3").setAttribute("stop-color", t.crown[2]);

    document.getElementById("front-stop-1").setAttribute("stop-color", t.front[0]);
    document.getElementById("front-stop-2").setAttribute("stop-color", t.front[1]);
    document.getElementById("front-stop-3").setAttribute("stop-color", t.front[2]);

    document.getElementById("brim-stop-1").setAttribute("stop-color", t.brim[0]);
    document.getElementById("brim-stop-2").setAttribute("stop-color", t.brim[1]);
    document.getElementById("brim-stop-3").setAttribute("stop-color", t.brim[2]);

    capInitial.setAttribute("fill", t.letterFill);
    capInitialOutline.setAttribute("stroke", t.letterStroke);

    swatches.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.color === themeKey);
    });
  }

  // Extraer primera letra real del nombre en mayúscula (limpiando espacios y tildes para bordado limpio si aplica)
  function extractInitial(rawName) {
    const cleaned = rawName.trim();
    const match = cleaned.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/);
    const ch = match ? match[0] : cleaned.charAt(0) || "G";
    return ch.toLocaleUpperCase("es-ES");
  }

  function formatDisplayName(rawName) {
    const cleaned = rawName.trim().replace(/\s+/g, " ");
    return cleaned.charAt(0).toLocaleUpperCase("es-ES") + cleaned.slice(1);
  }

  function showGiftModal(rawName) {
    const displayName = formatDisplayName(rawName);
    const initial = extractInitial(rawName);

    modalTitle.textContent = `¡Tachán, ${displayName}!`;
    capInitial.textContent = initial;
    capInitialOutline.textContent = initial;
    modalPunchline.innerHTML = `¡Una gorra con tu inicial <strong>«${initial}»</strong>!<br>Porque nunca se tienen suficientes gorras.`;

    drawerEl.classList.remove("open");
    reopenBtn.classList.add("hidden");
    modalEl.classList.remove("hidden");
    playChime("reveal");
    launchConfetti();
  }

  // Eventos de interacción para encender el árbol
  function handleSceneTap(ev) {
    if (state !== "idle") return;
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX ?? rect.width / 2) - rect.left;
    const y = (ev.clientY ?? rect.height / 2) - rect.top;

    // Zona generosa alrededor de la estrella y el árbol para que sea facilísimo tocar en móvil
    const dx = x - tree.cx;
    const dy = y - tree.starRestY;
    const nearStar = Math.hypot(dx, dy) < 95;
    const onTree =
      x > tree.cx - tree.baseWidth * 0.6 &&
      x < tree.cx + tree.baseWidth * 0.6 &&
      y > tree.topY - 20 &&
      y < tree.starRestY + 60;

    if (nearStar || onTree) {
      startTreeAnimation();
    }
  }

  canvas.addEventListener("click", handleSceneTap);
  hintEl.addEventListener("click", startTreeAnimation);
  hintEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      startTreeAnimation();
    }
  });

  // Formulario del regalo
  giftForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = nameInput.value.trim();
    if (!val) {
      nameInput.classList.remove("shake");
      void nameInput.offsetWidth; // Reiniciar animación
      nameInput.classList.add("shake");
      nameInput.focus();
      return;
    }
    nameInput.blur();
    showGiftModal(val);
  });

  // Selector de color de gorra
  swatches.forEach((btn) => {
    btn.addEventListener("click", () => applyCapColor(btn.dataset.color));
  });

  // Botones del modal
  tryAnotherBtn.addEventListener("click", () => {
    modalEl.classList.add("hidden");
    drawerEl.classList.add("open");
    nameInput.value = "";
    setTimeout(() => nameInput.focus(), 250);
  });

  closeModalBtn.addEventListener("click", () => {
    modalEl.classList.add("hidden");
    reopenBtn.classList.remove("hidden");
  });

  modalEl.querySelector(".modal-backdrop").addEventListener("click", () => {
    modalEl.classList.add("hidden");
    reopenBtn.classList.remove("hidden");
  });

  reopenBtn.addEventListener("click", () => {
    reopenBtn.classList.add("hidden");
    drawerEl.classList.add("open");
    setTimeout(() => nameInput.focus(), 250);
  });

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(animate);
})();
