/* Interactive neon club-floor cubes. Canvas is pointer-events:none;
   mouse/touch are read from window so links stay clickable. */
(() => {
  const canvas = document.getElementById("clubfloor");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FADE_MS = 1000;
  const PALETTE = [
    [176, 92, 255],
    [138, 72, 255],
    [64, 132, 255],
    [46, 214, 206],
  ];

  let w = 0, h = 0, dpr = 1, size = 56, cols = 0, rows = 0;
  let glow = new Float32Array(0);
  let raf = 0, lastT = 0, idleDrawn = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = w < 720 ? 44 : 58;
    cols = Math.ceil(w / size) + 1;
    rows = Math.ceil(h / size) + 1;
    glow = new Float32Array(cols * rows);
    idleDrawn = false;
  }

  function cubeColor(c, r) {
    return PALETTE[(c * 3 + r * 5) & 3];
  }

  function drawCube(c, r, g) {
    const x = c * size;
    const y = r * size;
    const lip = Math.max(4, Math.round(size * 0.12));
    const topH = size - lip - 1;
    const inset = 1;

    ctx.fillStyle = "#07090f";
    ctx.fillRect(x, y, size, size);

    const shade = 16 + g * 18;
    ctx.fillStyle = "rgb(" + shade + "," + (shade + 2) + "," + (shade + 8) + ")";
    ctx.fillRect(x + inset, y + inset, size - inset * 2, topH);

    ctx.fillStyle = "rgb(" + (10 + g * 10) + "," + (12 + g * 8) + "," + (18 + g * 16) + ")";
    ctx.fillRect(x + inset, y + topH, size - inset * 2, lip);

    ctx.fillStyle = "rgba(255,255,255," + (0.035 + g * 0.08) + ")";
    ctx.fillRect(x + inset, y + inset, size - inset * 2, 1.5);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(x + inset, y + topH - 1, size - inset * 2, 1);

    ctx.strokeStyle = "rgba(92,108,138," + (0.22 + g * 0.18) + ")";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

    if (g <= 0.02) return;

    const col = cubeColor(c, r);
    const a = 0.18 + g * 0.62;
    ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + a + ")";
    ctx.fillRect(x + inset, y + inset, size - inset * 2, topH);
    ctx.fillStyle = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (a * 0.55) + ")";
    ctx.fillRect(x + inset, y + topH, size - inset * 2, lip);

    ctx.save();
    ctx.shadowColor = "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + Math.min(1, g * 0.95) + ")";
    ctx.shadowBlur = 16 * g;
    ctx.strokeStyle = "rgba(" + Math.min(255, col[0] + 50) + "," + Math.min(255, col[1] + 50) + "," + Math.min(255, col[2] + 40) + "," + (0.35 + g * 0.6) + ")";
    ctx.strokeRect(x + 1.5, y + 1.5, size - 3, topH - 1);
    ctx.restore();

    const bloom = ctx.createRadialGradient(
      x + size * 0.5, y + topH * 0.45, 2,
      x + size * 0.5, y + topH * 0.45, size * 0.72
    );
    bloom.addColorStop(0, "rgba(255,255,255," + (0.18 * g) + ")");
    bloom.addColorStop(0.35, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (0.22 * g) + ")");
    bloom.addColorStop(1, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(x - 4, y - 4, size + 8, size + 8);
  }

  function draw() {
    ctx.fillStyle = "#05060b";
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        drawCube(c, r, glow[r * cols + c]);
      }
    }
  }

  function lightAt(px, py) {
    const cc = px / size;
    const rr = py / size;
    const radius = 2.55;
    const r0 = Math.max(0, Math.floor(rr - radius));
    const r1 = Math.min(rows - 1, Math.ceil(rr + radius));
    const c0 = Math.max(0, Math.floor(cc - radius));
    const c1 = Math.min(cols - 1, Math.ceil(cc + radius));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const dx = c + 0.5 - cc;
        const dy = r + 0.5 - rr;
        const dist = Math.hypot(dx, dy);
        if (dist > radius) continue;
        const add = Math.pow(1 - dist / radius, 1.35);
        const i = r * cols + c;
        glow[i] = Math.min(1, glow[i] + add * 0.92);
      }
    }
  }

  function loop(t) {
    const dt = lastT ? Math.min(48, t - lastT) : 16;
    lastT = t;
    const decay = Math.exp(-dt / (FADE_MS / 2.35));
    let any = false;
    for (let i = 0; i < glow.length; i++) {
      if (glow[i] > 0.012) {
        glow[i] *= decay;
        any = true;
      } else {
        glow[i] = 0;
      }
    }
    draw();
    if (any) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
      idleDrawn = true;
    }
  }

  function kick() {
    if (!raf) {
      lastT = 0;
      raf = requestAnimationFrame(loop);
    }
  }

  function onPoint(x, y) {
    if (reduce) return;
    lightAt(x, y);
    kick();
  }

  window.addEventListener("mousemove", (e) => onPoint(e.clientX, e.clientY), { passive: true });
  window.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (t) onPoint(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    const t = e.touches[0];
    if (t) onPoint(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener("resize", () => {
    resize();
    draw();
  });

  resize();
  draw();
  idleDrawn = true;
})();
