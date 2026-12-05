/**
 * 3D ASCII Amber Sunset Bouquet Engine in JavaScript
 * Grounded & Stabilized 3D Pivot (gentle breeze sway + spring-damped touch tilt)
 * Includes Golden Sunflowers, Autumn Dahlias, Twilight Lilies, Amber Tulips, and Sunset Mix
 */

export class BouquetEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    // Motion & Camera Configuration (Grounded, non-drifting 3D anchor)
    this.motionMode = 'sway'; // 'sway' (grounded gentle breeze) or 'spin' (optional 360 turntable)
    this.breezeSpeed = options.breezeSpeed !== undefined ? options.breezeSpeed : 0.45;
    this.baseTilt = 0.24;
    this.camDist = 4.15;
    this.pivotY = 0.16;
    this.message = options.message || "for you, Nadine ✦";
    
    // Bloom animation state
    this.bloomProgress = options.initialBloom !== undefined ? options.initialBloom : 1.0;
    this.targetBloom = 1.0;
    this.isBlooming = false;
    this.bloomSpeed = 0.34;

    // Customization state
    this.state = {
      flowerType: 'sunset_mix', // 'sunset_mix', 'sunflower', 'dahlia', 'lily', 'tulip'
      flowerCount: 11,          // 6 - 14
      hasBabyBreath: true,
      hasSparkles: true,
      hasPetals: true,
      wrapColor: 'kraft',       // 'kraft', 'espresso', 'cream', 'terracotta'
      ribbonColor: 'amber',     // 'amber', 'gold', 'crimson', 'cream'
      ...options.state
    };

    // Amber Sunset Palettes
    this.PALETTES = {
      SUNFLOWER_PETAL: ["#78350f", "#b45309", "#d97706", "#f59e0b", "#fbbf24", "#fde047", "#fef08a"],
      SUNFLOWER_CORE: ["#1c1917", "#292524", "#451a03", "#78350f", "#92400e"],
      DAHLIA_AMBER: ["#7c2d12", "#9a3412", "#c2410c", "#ea580c", "#f97316", "#fb923c", "#fed7aa"],
      LILY_CREAM: ["#92400e", "#b45309", "#d97706", "#f59e0b", "#fde68a", "#fef3c7", "#fffbeb"],
      TULIP_SUNSET: ["#7f1d1d", "#9a3412", "#c2410c", "#ea580c", "#f59e0b", "#fbbf24"],
      DAISY_GOLD: ["#78350f", "#b45309", "#d97706", "#fbbf24", "#fef3c7", "#ffffff"],
      GOLD_CENTER: ["#78350f", "#b45309", "#d97706", "#f59e0b", "#fde68a"],
      DARK_CENTER: ["#1c1917", "#292524", "#44403c", "#78350f", "#b45309"],
      GREENS: ["#14331d", "#1b4332", "#2d6a4f", "#40916c", "#52b788", "#74c69d"],
      PAPER_KRAFT: ["#451a03", "#78350f", "#92400e", "#b45309", "#d97706", "#fde68a"],
      PAPER_ESPRESSO: ["#120c08", "#1f140e", "#2e1f16", "#432e21", "#5c402f", "#785640"],
      PAPER_CREAM: ["#78685a", "#9c8a7a", "#bfa995", "#d6c4b0", "#ede0d4", "#faf5ef"],
      PAPER_TERRACOTTA: ["#4a170c", "#7c2d12", "#9a3412", "#c2410c", "#ea580c", "#fdba74"],
      RIBBON_AMBER: ["#7c2d12", "#9a3412", "#c2410c", "#ea580c", "#f59e0b", "#fbbf24"],
      RIBBON_GOLD: ["#713f12", "#a16207", "#ca8a04", "#eab308", "#facc15", "#fef08a"],
      RIBBON_CRIMSON: ["#450a0a", "#7f1d1d", "#991b1b", "#b91c1c", "#dc2626", "#f87171"],
      RIBBON_CREAM: ["#78716c", "#a8a29e", "#d6d3d1", "#e7e5e4", "#f5f5f4", "#ffffff"],
      PETALS_FALL: ["#ea580c", "#f97316", "#f59e0b", "#fbbf24", "#fdba74", "#fde68a"],
      MSG_COLORS: ["#f59e0b", "#fbbf24", "#fde68a", "#fef3c7", "#fb923c", "#ea580c", "#f59e0b", "#fbbf24"]
    };

    this.SHADE = ".:-=+*%@";
    this.PETAL_SHADE = "+*#%";
    
    // Warm sunset directional light
    const lx = -0.45, ly = 0.62, lz = 0.64;
    const ln = Math.sqrt(lx * lx + ly * ly + lz * lz);
    this.LX = lx / ln;
    this.LY = ly / ln;
    this.LZ = lz / ln;

    // Grounded rotation & spring-damped user tilt
    this.rotY = 0;
    this.userYaw = 0;
    this.userPitch = 0;
    this.isDragging = false;
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    
    // Drifting autumn petals
    this.fallingPetals = [];
    this.numPetals = 16;

    // Time tracking
    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.animId = null;
    this.onBloomComplete = null;

    this.rebuildScene();
    this.initInteraction();
  }

  easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  norm(v) {
    const m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1.0;
    return [v[0] / m, v[1] / m, v[2] / m];
  }

  cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  add(p, d, k) {
    return [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  }

  pseudoRnd(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  triggerBloom(onComplete) {
    this.bloomProgress = 0.0;
    this.targetBloom = 1.0;
    this.isBlooming = true;
    this.onBloomComplete = onComplete;
  }

  rebuildScene() {
    const rnd = this.pseudoRnd(612);
    const pts = [];
    const neck = [0.0, -0.14, 0.0];
    const C = [0.0, 0.10, 0.0];
    const D = 0.60;
    const N = this.state.flowerCount;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const rawHeads = [];

    for (let i = 0; i < N; i++) {
      // Slightly more forward-facing dome so flowers are clearly visible in sway mode
      const el = (84 - 54 * Math.sqrt(i / Math.max(1, N - 1))) * (Math.PI / 180);
      const az = i * golden + 0.4;
      const d = [
        Math.cos(el) * Math.cos(az),
        Math.sin(el),
        Math.cos(el) * Math.sin(az)
      ];
      const dist = D * (0.93 + rnd() * 0.10);
      const pos = this.add(C, d, dist);
      rawHeads.push({ pos, axis: this.norm(d), baseDist: dist, index: i });
    }

    const rawFlowers = [];

    rawHeads.forEach((h, idx) => {
      let kind = 'sunflower';
      let pal = this.PALETTES.SUNFLOWER_PETAL;
      let cpal = this.PALETTES.SUNFLOWER_CORE;
      let n_pet = 14;
      let baseRadius = 0.135;

      const type = this.state.flowerType;

      if (type === 'sunflower') {
        kind = 'sunflower';
        pal = this.PALETTES.SUNFLOWER_PETAL;
        cpal = this.PALETTES.SUNFLOWER_CORE;
        n_pet = 16;
        baseRadius = 0.142 + rnd() * 0.015;
      } else if (type === 'dahlia') {
        kind = 'dahlia';
        pal = this.PALETTES.DAHLIA_AMBER;
        cpal = this.PALETTES.GOLD_CENTER;
        n_pet = 12;
        baseRadius = 0.135 + rnd() * 0.015;
      } else if (type === 'lily') {
        kind = 'lily';
        pal = this.PALETTES.LILY_CREAM;
        cpal = this.PALETTES.GOLD_CENTER;
        n_pet = 6;
        baseRadius = 0.145 + rnd() * 0.015;
      } else if (type === 'tulip') {
        kind = 'tulip';
        pal = this.PALETTES.TULIP_SUNSET;
        cpal = this.PALETTES.DARK_CENTER;
        n_pet = 6;
        baseRadius = 0.118;
      } else {
        // 'sunset_mix': curated blend of Sunflowers, Autumn Dahlias, Twilight Lilies & Amber Tulips
        const pattern = idx % 4;
        if (pattern === 0) {
          kind = 'sunflower';
          pal = this.PALETTES.SUNFLOWER_PETAL;
          cpal = this.PALETTES.SUNFLOWER_CORE;
          n_pet = 16;
          baseRadius = 0.142;
        } else if (pattern === 1) {
          kind = 'dahlia';
          pal = this.PALETTES.DAHLIA_AMBER;
          cpal = this.PALETTES.GOLD_CENTER;
          n_pet = 12;
          baseRadius = 0.132;
        } else if (pattern === 2) {
          kind = 'lily';
          pal = this.PALETTES.LILY_CREAM;
          cpal = this.PALETTES.GOLD_CENTER;
          n_pet = 6;
          baseRadius = 0.140;
        } else {
          kind = 'tulip';
          pal = this.PALETTES.TULIP_SUNSET;
          cpal = this.PALETTES.DARK_CENTER;
          n_pet = 6;
          baseRadius = 0.118;
        }
      }

      rawFlowers.push({
        basePos: h.pos,
        axis: h.axis,
        kind,
        pal,
        cpal,
        n_pet,
        baseR: baseRadius,
        seed: rnd() * 6.28,
        bloomDelay: (idx / N) * 0.32
      });
    });

    // Leaves
    const rawLeaves = [];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.4) / 8 * 2 * Math.PI;
      const c = Math.cos(a), s = Math.sin(a);
      const base = [0.25 * c, 0.28, 0.25 * s];
      const d = this.norm([c, 0.14, s]);
      const side = [-s, 0.0, c];
      const normVec = this.norm(this.cross(side, d));
      const L = 0.29, W = 0.068;
      for (let ti = 0; ti < 26; ti++) {
        const t = ti / 25;
        for (let wi = -4; wi <= 4; wi++) {
          const w = wi / 4;
          const curl = 0.024 * w * w;
          const p = [
            base[0] + d[0] * L * t + side[0] * W * Math.sin(Math.PI * t) * w + normVec[0] * curl,
            base[1] + d[1] * L * t - 0.10 * t * t + normVec[1] * curl,
            base[2] + d[2] * L * t + side[2] * W * Math.sin(Math.PI * t) * w + normVec[2] * curl
          ];
          const rib = wi === 0 ? -0.22 : 0.0;
          rawLeaves.push({
            p, n: normVec, pal: this.PALETTES.GREENS, tone: rib, twoSided: true, override: null
          });
        }
      }
    }

    // Wrap paper
    let paperPalette = this.PALETTES.PAPER_KRAFT;
    if (this.state.wrapColor === 'espresso') paperPalette = this.PALETTES.PAPER_ESPRESSO;
    if (this.state.wrapColor === 'cream') paperPalette = this.PALETTES.PAPER_CREAM;
    if (this.state.wrapColor === 'terracotta') paperPalette = this.PALETTES.PAPER_TERRACOTTA;

    const y0 = -0.22, y1 = 0.28, r0 = 0.06, r1 = 0.35;
    const k = (r1 - r0) / (y1 - y0);
    const rings = 44;
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const r = r0 + (r1 - r0) * t;
      const count = Math.max(8, Math.floor(148 * r));
      for (let j = 0; j < count; j++) {
        const ph = (j + rnd()) / count * 2 * Math.PI;
        const c = Math.cos(ph), s = Math.sin(ph);
        let y = y0 + (y1 - y0) * t;
        if (t > 0.9) y += 0.028 * Math.sin(9 * ph);
        const fold = 0.28 * (Math.abs(Math.sin(5 * ph)) - 0.6);
        const nn = this.norm([c, -k, s]);
        pts.push({
          p: [r * c, y, r * s], n: nn, pal: paperPalette, tone: fold, twoSided: false, override: null
        });
      }
    }

    // Stems sticking out the bottom
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 2 * Math.PI;
      const sx = 0.024 * Math.cos(a), sz = 0.024 * Math.sin(a);
      for (let j = 0; j < 34; j++) {
        const t = j / 33;
        pts.push({
          p: [sx * (1 + 1.15 * t), -0.22 - 0.28 * t, sz * (1 + 1.15 * t)],
          n: [Math.cos(a), 0.0, Math.sin(a)],
          pal: this.PALETTES.GREENS, tone: -0.1, twoSided: true, override: null
        });
      }
    }

    // Ribbon & Knot
    let ribbonPalette = this.PALETTES.RIBBON_AMBER;
    if (this.state.ribbonColor === 'gold') ribbonPalette = this.PALETTES.RIBBON_GOLD;
    if (this.state.ribbonColor === 'crimson') ribbonPalette = this.PALETTES.RIBBON_CRIMSON;
    if (this.state.ribbonColor === 'cream') ribbonPalette = this.PALETTES.RIBBON_CREAM;

    const by = -0.13;
    const br = r0 + k * (by - y0) + 0.01;
    for (let j = 0; j < 80; j++) {
      const ph = (j / 80) * 2 * Math.PI;
      for (const dy of [-0.012, 0.0, 0.012]) {
        pts.push({
          p: [br * Math.cos(ph), by + dy, br * Math.sin(ph)],
          n: [Math.cos(ph), 0.0, Math.sin(ph)],
          pal: ribbonPalette, tone: 0.0, twoSided: false, override: null
        });
      }
    }

    const knot = [0.0, by, br + 0.01];
    for (const side of [-1, 1]) {
      for (let j = 0; j < 60; j++) {
        const a = (j / 60) * 2 * Math.PI;
        const lx = side * (0.07 + 0.07 * Math.cos(a));
        const ly = 0.04 * Math.sin(a) + 0.02 * (0.07 + 0.07 * Math.cos(a)) / 0.14;
        for (const fill of [1.0, 0.7]) {
          pts.push({
            p: [knot[0] + lx * fill, knot[1] + ly * fill, knot[2] + 0.01],
            n: [side * 0.3, 0.2, 0.93],
            pal: ribbonPalette, tone: 0.1, twoSided: true, override: null
          });
        }
      }
      for (let j = 0; j < 25; j++) {
        const t = j / 24;
        pts.push({
          p: [knot[0] + side * 0.06 * t, knot[1] - 0.15 * t, knot[2] + 0.015],
          n: [side * 0.2, 0.0, 0.98],
          pal: ribbonPalette, tone: -0.05 + 0.05 * Math.sin(t * 9), twoSided: true, override: null
        });
      }
    }
    for (const dx of [-0.01, 0.0, 0.01]) {
      pts.push({
        p: [dx, by, knot[2] + 0.02],
        n: [0, 0, 1],
        pal: ribbonPalette, tone: 0.2, twoSided: true, override: "@"
      });
    }

    // Golden Baby's Breath
    const rawBabies = [];
    if (this.state.hasBabyBreath) {
      for (let i = 0; i < 85; i++) {
        const a = rnd() * 2 * Math.PI;
        const el = 0.28 + rnd() * 1.05;
        const rr = 0.39 + rnd() * 0.17;
        rawBabies.push({
          p: [rr * Math.cos(a) * Math.cos(el), C[1] + rr * Math.sin(el), rr * Math.sin(a) * Math.cos(el)],
          phase: rnd() * 6.28
        });
      }
    }

    // Amber Fireflies & Embers
    const rawSparkles = [];
    if (this.state.hasSparkles) {
      for (let i = 0; i < 36; i++) {
        const a = rnd() * 2 * Math.PI;
        const rr = 0.68 + rnd() * 0.28;
        rawSparkles.push({
          p: [rr * Math.cos(a), -0.32 + rnd() * 1.25, rr * Math.sin(a)],
          phase: rnd() * 6.28,
          speed: 1.3 + rnd() * 2.0
        });
      }
    }

    this.scene = {
      basePts: pts,
      leaves: rawLeaves,
      flowers: rawFlowers,
      babies: rawBabies,
      sparkles: rawSparkles,
      neck,
      C
    };
  }

  initInteraction() {
    const startDrag = (x, y) => {
      this.isDragging = true;
      this.lastTouchX = x;
      this.lastTouchY = y;
    };

    const moveDrag = (x, y) => {
      if (!this.isDragging) return;
      const dx = x - this.lastTouchX;
      const dy = y - this.lastTouchY;
      this.lastTouchX = x;
      this.lastTouchY = y;

      if (this.motionMode === 'sway') {
        // Clamped grounded tilt so the bouquet never spins out of control
        this.userYaw = Math.max(-0.65, Math.min(0.65, this.userYaw + dx * 0.008));
      } else {
        this.rotY += dx * 0.012;
      }
      this.userPitch = Math.max(-0.28, Math.min(0.28, this.userPitch - dy * 0.007));
    };

    const endDrag = () => {
      this.isDragging = false;
    };

    this.canvas.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => moveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endDrag);

    this.canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        startDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (e.touches.length === 1) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    window.addEventListener('touchend', endDrag);
  }

  updatePetals(dt) {
    if (!this.state.hasPetals) return;
    while (this.fallingPetals.length < this.numPetals) {
      this.fallingPetals.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.035 + Math.random() * 0.045,
        phase: Math.random() * 6.28,
        glyph: Math.random() > 0.5 ? "~" : ")",
        color: this.PALETTES.PETALS_FALL[Math.floor(Math.random() * this.PALETTES.PETALS_FALL.length)]
      });
    }
    for (const p of this.fallingPetals) {
      p.y += p.speed * dt;
      if (p.y > 1.0) {
        p.x = Math.random();
        p.y = 0.0;
        p.color = this.PALETTES.PETALS_FALL[Math.floor(Math.random() * this.PALETTES.PETALS_FALL.length)];
      }
    }
  }

  render(timeNow) {
    const t = (timeNow - this.startTime) / 1000;
    const dt = Math.min(0.1, (timeNow - this.lastTime) / 1000);
    this.lastTime = timeNow;

    // Bloom Animation Step
    if (this.isBlooming) {
      this.bloomProgress += this.bloomSpeed * dt;
      if (this.bloomProgress >= this.targetBloom) {
        this.bloomProgress = this.targetBloom;
        this.isBlooming = false;
        if (this.onBloomComplete) {
          this.onBloomComplete();
          this.onBloomComplete = null;
        }
      }
    }

    // Grounded Motion Calculation (Anti-drift & smooth return)
    let activeYaw = 0;
    if (this.motionMode === 'sway') {
      if (!this.isDragging) {
        // Spring gently back to center when released
        this.userYaw *= Math.pow(0.08, dt);
        this.userPitch *= Math.pow(0.08, dt);
      }
      // Subtle sunset breeze sway (+/- ~8 degrees)
      const breeze = Math.sin(t * this.breezeSpeed * 1.6) * 0.14;
      activeYaw = breeze + this.userYaw;
    } else {
      if (!this.isDragging) {
        this.rotY += this.breezeSpeed * 0.8 * dt;
        this.userPitch *= Math.pow(0.1, dt);
      }
      activeYaw = this.rotY;
    }

    this.updatePetals(dt);

    const width = this.canvas.width;
    const height = this.canvas.height;
    const ctx = this.ctx;

    const charW = Math.max(7, Math.floor(width / 68));
    const charH = Math.floor(charW * 1.55);
    const cols = Math.floor(width / charW);
    const rows = Math.floor(height / charH);

    const chars = new Array(rows);
    const colors = new Array(rows);
    const zbuf = new Array(rows);

    for (let r = 0; r < rows; r++) {
      chars[r] = new Array(cols).fill(" ");
      colors[r] = new Array(cols).fill("#000000");
      zbuf[r] = new Array(cols).fill(-1e9);
    }

    const view_rows = rows - 2;
    const scale = Math.max(1.0, Math.min((view_rows - 2) / 1.45, (cols - 2) / 2.7));
    const sx_scale = scale * 2.0;
    const cx = cols / 2;
    // Center bouquet + dedication line vertically inside whatever canvas size we have
    const bouquetRows = 1.45 * scale;
    const rowOffset = Math.max(0, Math.floor((rows - (bouquetRows + 3)) / 2) - 1);
    const cy = 1 + rowOffset + 0.78 * scale;

    const ca = Math.cos(activeYaw), sa = Math.sin(activeYaw);
    const currentTilt = this.baseTilt + this.userPitch;
    const ct = Math.cos(currentTilt), st = Math.sin(currentTilt);

    const project = (x, y, z) => {
      const xr = x * ca - z * sa;
      const zr = x * sa + z * ca;
      const yp = y - this.pivotY;
      const yt = yp * ct - zr * st;
      const zt = yp * st + zr * ct;
      const f = this.camDist / (this.camDist - zt);
      return [
        Math.floor(cx + xr * f * sx_scale),
        Math.floor(cy - yt * f * scale),
        zt
      ];
    };

    const project_f = (x, y, z) => {
      const xr = x * ca - z * sa;
      const zr = x * sa + z * ca;
      const yp = y - this.pivotY;
      const yt = yp * ct - zr * st;
      const zt = yp * st + zr * ct;
      const f = this.camDist / (this.camDist - zt);
      return [
        cx + xr * f * sx_scale,
        cy - yt * f * scale,
        zt,
        f
      ];
    };

    const plot = (col, row, z, ch, color) => {
      if (row >= 0 && row < view_rows && col >= 0 && col < cols && z > zbuf[row][col]) {
        zbuf[row][col] = z;
        chars[row][col] = ch;
        colors[row][col] = color;
      }
    };

    // Background Drifting Sunset Petals
    if (this.state.hasPetals && this.bloomProgress > 0.3) {
      for (const p of this.fallingPetals) {
        const driftX = (p.x + 0.025 * Math.sin(t * 1.1 + p.phase) + 1.0) % 1.0;
        const col = Math.floor(driftX * cols);
        const row = Math.floor(p.y * view_rows);
        plot(col, row, -50, p.glyph, p.color);
      }
    }

    const { basePts, leaves, flowers, babies, sparkles, neck } = this.scene;

    // 1. Base Geometry (wrap, stems, ribbons)
    for (const item of basePts) {
      const [col, row, zt] = project(item.p[0], item.p[1], item.p[2]);
      const nxr = item.n[0] * ca - item.n[2] * sa;
      const nzr = item.n[0] * sa + item.n[2] * ca;
      const nyt = item.n[1] * ct - nzr * st;
      const nzt = item.n[1] * st + nzr * ct;
      let dot = nxr * this.LX + nyt * this.LY + nzt * this.LZ;
      if (item.twoSided && dot < 0) {
        dot = -dot * 0.55;
      }
      let b = 0.26 + 0.74 * Math.max(0.0, dot) + item.tone;
      b = Math.min(0.999, Math.max(0.0, b));
      const ch = item.override || this.SHADE[Math.floor(b * this.SHADE.length)];
      plot(col, row, zt, ch, item.pal[Math.floor(b * item.pal.length)]);
    }

    // 2. Dynamic Stems & Blooming Sunset Flower Heads
    for (const fl of flowers) {
      const localProgress = Math.max(0.0, Math.min(1.0, (this.bloomProgress - fl.bloomDelay) / (1.0 - fl.bloomDelay)));
      const easedBloom = this.easeOutBack(localProgress);

      const stemLengthFactor = 0.52 + 0.48 * Math.min(1.0, localProgress * 1.3);
      const currPos = [
        neck[0] + (fl.basePos[0] - neck[0]) * stemLengthFactor,
        neck[1] + (fl.basePos[1] - neck[1]) * stemLengthFactor,
        neck[2] + (fl.basePos[2] - neck[2]) * stemLengthFactor
      ];

      // Draw Stem lines
      const base = this.add(currPos, fl.axis, -0.03);
      for (let j = 0; j < 44; j++) {
        const stT = j / 43;
        const p = [
          base[0] + (neck[0] - base[0]) * stT,
          base[1] + (neck[1] - base[1]) * stT,
          base[2] + (neck[2] - base[2]) * stT
        ];
        const [scol, srow, szt] = project(p[0], p[1], p[2]);
        plot(scol, srow, szt, "|", this.PALETTES.GREENS[2]);
      }

      const currentRadius = fl.baseR * Math.max(0.18, easedBloom);
      const [fx, fy, zt, f] = project_f(currPos[0], currPos[1], currPos[2]);
      const rx = currentRadius * f * sx_scale;
      const ry = currentRadius * f * scale;
      const dim = -0.35 * (1 - Math.min(1.0, Math.max(0.0, (zt + 0.6) / 1.2)));
      const rot = fl.seed + activeYaw * 0.45;

      const rMin = Math.max(0, Math.floor(fy - ry) - 1);
      const rMax = Math.min(view_rows - 1, Math.floor(fy + ry) + 1);

      for (let row = rMin; row <= rMax; row++) {
        const dy = (row + 0.5 - fy) / ry;
        const cMin = Math.max(0, Math.floor(fx - rx) - 1);
        const cMax = Math.min(cols - 1, Math.floor(fx + rx) + 1);

        for (let col = cMin; col <= cMax; col++) {
          const dx = (col + 0.5 - fx) / rx;
          const s = Math.sqrt(dx * dx + dy * dy);

          if (fl.kind === 'sunflower') {
            if (s > 1.0) continue;
            // Large textured roasted seed core
            if (s < 0.42) {
              const seedPattern = ((col + row) % 2 === 0) ? "@" : "#";
              let b = 0.52 - 0.30 * dx - 0.30 * dy + dim;
              b = Math.min(0.999, Math.max(0.0, b));
              plot(col, row, zt + 0.06, s < 0.22 ? "o" : seedPattern, fl.cpal[Math.floor(b * fl.cpal.length)]);
              continue;
            }
            const ph = Math.atan2(dy, dx);
            const petalDepth = 0.44 + 0.56 * Math.pow(Math.abs(Math.cos(fl.n_pet * (ph + rot) / 2)), 0.55);
            if (s > petalDepth) continue;
            const edge = s > petalDepth - 0.12 ? -0.18 : 0.0;
            let b = 0.66 - 0.20 * dx - 0.26 * dy + 0.12 * s + edge + dim;
            b = Math.min(0.999, Math.max(0.0, b));
            plot(col, row, zt + 0.04 * (1 - s),
                 this.PETAL_SHADE[Math.floor(b * this.PETAL_SHADE.length)],
                 fl.pal[Math.floor(b * fl.pal.length)]);

          } else if (fl.kind === 'dahlia') {
            if (s > 1.0) continue;
            if (s < 0.22) {
              let b = 0.65 - 0.3 * dx - 0.3 * dy + dim;
              b = Math.min(0.999, Math.max(0.0, b));
              plot(col, row, zt + 0.06, "@", fl.cpal[Math.floor(b * fl.cpal.length)]);
              continue;
            }
            const ph = Math.atan2(dy, dx);
            // Layered double-ring geometric petals
            const outerRing = 0.35 + 0.65 * Math.pow(Math.abs(Math.cos(fl.n_pet * (ph + rot) / 2)), 0.65);
            const innerRing = 0.24 + 0.42 * Math.pow(Math.abs(Math.sin(fl.n_pet * (ph + rot + 0.25) / 2)), 0.65);
            const petalDepth = Math.max(outerRing, innerRing);
            if (s > petalDepth) continue;
            const ringShade = (s < innerRing) ? -0.14 : 0.06;
            let b = 0.60 - 0.22 * dx - 0.26 * dy + ringShade + dim;
            b = Math.min(0.999, Math.max(0.0, b));
            plot(col, row, zt + 0.045 * (1 - s),
                 this.PETAL_SHADE[Math.floor(b * this.PETAL_SHADE.length)],
                 fl.pal[Math.floor(b * fl.pal.length)]);

          } else if (fl.kind === 'lily') {
            if (s > 1.0) continue;
            const ph = Math.atan2(dy, dx);
            // 6 pointed star-shaped lily petals
            const starWave = Math.pow(Math.abs(Math.cos(3 * (ph + rot))), 1.35);
            const petalDepth = 0.20 + 0.80 * starWave;
            if (s > petalDepth) continue;
            if (s < 0.16) {
              plot(col, row, zt + 0.07, "*", "#fbbf24");
              continue;
            }
            const midRib = Math.abs(Math.sin(3 * (ph + rot))) < 0.14 ? -0.18 : 0.05;
            let b = 0.68 - 0.20 * dx - 0.24 * dy + midRib + dim;
            b = Math.min(0.999, Math.max(0.0, b));
            plot(col, row, zt + 0.04 * (1 - s),
                 this.PETAL_SHADE[Math.floor(b * this.PETAL_SHADE.length)],
                 fl.pal[Math.floor(b * fl.pal.length)]);

          } else {
            // Tulip
            const v = (1 - dy) / 2;
            if (v < 0 || v > 1) continue;
            const hw = 0.62 * Math.sin(Math.PI * 0.5 * Math.min(1.0, v * 1.5 + 0.05));
            if (hw <= 0 || Math.abs(dx) > hw) continue;
            const xn = dx / hw;
            if (v > 0.72 + 0.28 * Math.pow(Math.cos(1.5 * Math.PI * xn), 2)) continue;
            const seam = (Math.abs(Math.abs(xn) - 0.33) < 0.12 && v > 0.3) ? -0.22 : 0.0;
            let b = 0.58 - 0.28 * xn + 0.12 * v + seam + dim;
            b = Math.min(0.999, Math.max(0.0, b));
            plot(col, row, zt + 0.03,
                 this.PETAL_SHADE[Math.floor(b * this.PETAL_SHADE.length)],
                 fl.pal[Math.floor(b * fl.pal.length)]);
          }
        }
      }
    }

    // 3. Leaves
    const leafProgress = Math.min(1.0, this.bloomProgress * 1.2);
    for (const lf of leaves) {
      const [col, row, zt] = project(lf.p[0] * leafProgress, lf.p[1], lf.p[2] * leafProgress);
      const nxr = lf.n[0] * ca - lf.n[2] * sa;
      const nzr = lf.n[0] * sa + lf.n[2] * ca;
      const nyt = lf.n[1] * ct - nzr * st;
      const nzt = lf.n[1] * st + nzr * ct;
      let dot = nxr * this.LX + nyt * this.LY + nzt * this.LZ;
      if (dot < 0) dot = -dot * 0.55;
      const b = Math.min(0.999, Math.max(0.0, 0.25 + 0.75 * Math.max(0.0, dot) + lf.tone));
      plot(col, row, zt, this.SHADE[Math.floor(b * this.SHADE.length)], lf.pal[Math.floor(b * lf.pal.length)]);
    }

    // 4. Golden Baby's breath
    if (this.state.hasBabyBreath && this.bloomProgress > 0.4) {
      const bbFactor = (this.bloomProgress - 0.4) / 0.6;
      const visibleCount = Math.floor(babies.length * bbFactor);
      for (let i = 0; i < visibleCount; i++) {
        const bb = babies[i];
        const [col, row, zt] = project(bb.p[0], bb.p[1], bb.p[2]);
        const star = Math.sin(t * 2 + bb.phase) > 0.55;
        plot(col, row, zt + 0.02, star ? "✦" : "·", star ? "#fef3c7" : "#fde68a");
      }
    }

    // 5. Amber Fireflies & Embers
    if (this.state.hasSparkles && this.bloomProgress > 0.55) {
      for (const sp of sparkles) {
        const floatY = sp.p[1] + 0.04 * Math.sin(t * 1.4 + sp.phase);
        const [col, row, zt] = project(sp.p[0], floatY, sp.p[2]);
        const tw = Math.sin(t * sp.speed + sp.phase);
        if (tw > 0.82) {
          plot(col, row, zt, "✦", "#fef08a");
        } else if (tw > 0.38) {
          plot(col, row, zt, "+", "#fbbf24");
        } else if (tw > 0.0) {
          plot(col, row, zt, "·", "#ea580c");
        }
      }
    }

    // 6. Dedication Message under bouquet
    if (this.message && this.bloomProgress > 0.8) {
      const mrow = Math.min(rows - 2, 1 + rowOffset + Math.ceil(bouquetRows) + 2);
      const start = Math.max(0, Math.floor((cols - this.message.length) / 2));
      const shift = Math.floor(t * 4);
      for (let i = 0; i < this.message.length; i++) {
        if (start + i < cols) {
          chars[mrow][start + i] = this.message[i];
          colors[mrow][start + i] = this.PALETTES.MSG_COLORS[(i + shift) % this.PALETTES.MSG_COLORS.length];
        }
      }
    }

    // RENDER TO CANVAS
    ctx.clearRect(0, 0, width, height);

    ctx.font = `${charH * 0.9}px 'Courier New', Courier, monospace`;
    ctx.textBaseline = "top";

    for (let r = 0; r < rows; r++) {
      const yPos = r * charH;
      for (let c = 0; c < cols; c++) {
        const ch = chars[r][c];
        if (ch !== " ") {
          ctx.fillStyle = colors[r][c];
          ctx.fillText(ch, c * charW, yPos);
        }
      }
    }
  }

  start() {
    const loop = (now) => {
      this.render(now);
      this.animId = requestAnimationFrame(loop);
    };
    this.animId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  updateConfig(newState) {
    this.state = { ...this.state, ...newState };
    this.rebuildScene();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
  }
}
