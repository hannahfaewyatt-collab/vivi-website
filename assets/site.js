/* Shared ViVi Online behavior: looping media, reduced motion, footer mark. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  const hydrate = (video) => {
    if (video.dataset.ready) return;
    const pending = video.querySelectorAll("source[data-src]");
    if (pending.length) {
      pending.forEach((s) => {
        s.src = s.dataset.src;
      });
      video.load();
    }
    video.dataset.ready = "1";
  };

  const lazyBg = document.querySelector("[data-bg]");
  if (lazyBg) {
    const applyBg = () => {
      lazyBg.style.backgroundImage = `url("${lazyBg.dataset.bg}")`;
      lazyBg.removeAttribute("data-bg");
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries, io) => {
        if (entries.some((en) => en.isIntersecting)) {
          applyBg();
          io.disconnect();
        }
      }, { rootMargin: "240px 0px" }).observe(lazyBg);
    } else {
      applyBg();
    }
  }

  const playSafe = (video) => {
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  };

  document.querySelectorAll("video.loop-vid").forEach((video) => {
    const fallback = video.parentElement && video.parentElement.querySelector("img.loop-fallback");
    if (reduce) {
      video.removeAttribute("autoplay");
      video.pause();
      if (fallback) fallback.style.display = "block";
      return;
    }
    if (video.hasAttribute("data-eager")) {
      hydrate(video);
      playSafe(video);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          hydrate(video);
          playSafe(video);
        } else if (video.dataset.ready) {
          video.pause();
        }
      });
    }, { rootMargin: "180px 0px", threshold: 0.01 });
    io.observe(video);
  });

  const logo = document.getElementById("wlogo");
  if (logo) {
    const ctx = logo.getContext("2d");
    const img = new Image();
    const N = 44;
    img.onload = () => {
      ctx.drawImage(img, 0, 0, N, N);
      if (reduce) return;
      const src = ctx.getImageData(0, 0, N, N).data;
      const px = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4;
        if (src[i + 3]) px.push({ x, y, c: `rgba(${src[i]},${src[i + 1]},${src[i + 2]},`, a: src[i + 3] / 255, t: Math.random() * .5 + y / N * .2, dx: Math.random() * 14 - 7, dy: -4 - Math.random() * 12 });
      }
      const HOLD = 2200, OUT = 1300, GONE = 500, BACK = 1300, ALL = HOLD + OUT + GONE + BACK;
      let last = -1, timer = 0;
      const draw = () => {
        const t = performance.now() % ALL;
        const p = t < HOLD ? 0 : t < HOLD + OUT ? (t - HOLD) / OUT : t < HOLD + OUT + GONE ? 1 : 1 - (t - HOLD - OUT - GONE) / BACK;
        if (p === last) return;
        last = p; ctx.clearRect(0, 0, N, N);
        for (const q of px) {
          const k = Math.min(1, Math.max(0, (p - q.t) / .3));
          if (k === 1) continue;
          ctx.fillStyle = q.c + q.a * (k > .66 ? .35 : k > .33 ? .7 : 1) + ")";
          ctx.fillRect(Math.round(q.x + q.dx * k), Math.round(q.y + q.dy * k), 1, 1);
        }
      };
      new IntersectionObserver(([en]) => {
        clearInterval(timer);
        if (en.isIntersecting) timer = setInterval(draw, 70);
      }).observe(logo);
    };
    img.src = "/assets/media/w-logo-teal.png";
  }

  const wings = document.getElementById("wings");
  if (wings) {
    const cx = wings.getContext("2d");
    const ART = [
      "...........11...........................................1221...............",
      "...........13331............11.11.....11..1............23332...............",
      "..........2331232..........12233332.23333221........12321..232.............",
      "........232.....2331......23333133333333333331..113332...1...2332..........",
      ".....1232.....11..2232223323331333333333333213333321...12..1...13321.......",
      ".233331..133....121...111...3333333333333332........122.1..2331...13331....",
      "23233212333..21..11233331...233333333333332...1222221....31.133333321......",
      "....133233..32..22..3.223332.33333333333331223321.11.131..32.13321.........",
      "...121232.233..33..33.211223123333333333321331.22.13..331.1331.23321.......",
      "..1223333333..331.232.333..12.23333333333.23.1333..33.1332.13333321........",
      "........13311333.2331233.......233333333..1...1333.333.13321333............",
      "......12333332323323333.........3333332.........1333233233333332...........",
      "........1..11322333312..........233331............1231232312...11..........",
      "...............12.1.............2332...................1...................",
      "................................22.........................................",
    ];
    const LEFT = 37, TOP = 6, LINE = 11, HEART = [25, 42];
    const COLORS = ["", "#1f6564", "#3ecac8", "#a8fffc"];
    const FLAP = [0, 1, 2, 3, 4, 3, 2, 1, 0, -1, -2, -1];
    const dot = (x, y, c) => { cx.fillStyle = c; cx.fillRect(x, y, 1, 1); };
    const paint = (f) => {
      cx.clearRect(0, 0, wings.width, wings.height);
      const lift = FLAP[f % FLAP.length], beat = f % 12 < 2 || (f % 12 > 3 && f % 12 < 6);
      const spark = f * 3 % 60;
      for (let i = 0; i < 34; i++) {
        const c = Math.abs(i - spark) < 4 ? COLORS[3] : i > 28 ? COLORS[1] : COLORS[2];
        dot(35 - i, LINE, c); dot(114 + i, LINE, c);
      }
      ART.forEach((row, y) => [...row].forEach((v, x) => {
        if (v === "." || (x >= HEART[0] && x <= HEART[1])) return;
        const far = x < HEART[0] ? (HEART[0] - x) / 25 : (x - HEART[1]) / 32;
        dot(LEFT + x, TOP + y - Math.round(lift * far), COLORS[v]);
      }));
      const k = beat ? 1.18 : 1, mx = 33.5, my = 7;
      for (let y = -2; y < 18; y++) for (let x = HEART[0] - 3; x <= HEART[1] + 3; x++) {
        const sx = Math.round((x - mx) / k + mx), sy = Math.round((y - my) / k + my);
        const v = sx >= HEART[0] && sx <= HEART[1] && ART[sy] ? ART[sy][sx] : ".";
        if (v !== ".") dot(LEFT + x, TOP + y, beat && v === "3" ? "#e6ffff" : COLORS[v]);
      }
    };
    paint(0);
    if (!reduce) {
      let timer = 0, f = 0;
      new IntersectionObserver(([en]) => {
        clearInterval(timer);
        if (en.isIntersecting) timer = setInterval(() => paint(++f), 110);
      }).observe(wings);
    }
  }
})();
