// /links/ uses <base href="../">, so relative asset paths stay root-relative.
const BASE = "";

export const LINKS = [
  { label: "SPOTIFY", sub: "artist page", url: "https://open.spotify.com/artist/5wxNlRPBX9SxWxK39dIuNM" },
  { label: "FANGS PRE-SAVE", sub: "hyperfollow", url: "https://distrokid.com/hyperfollow/vivi35/fangs" },
  { label: "INSTAGRAM", sub: "@vivi___online", url: "https://www.instagram.com/vivi___online/" },
  { label: "TIKTOK", sub: "@vivi___online1", url: "https://www.tiktok.com/@vivi___online1" },
  { label: "YOUTUBE", sub: "ViVi Online", url: "https://www.youtube.com/channel/UCQceMAzH7E44PkgUksLIlAg" },
  { label: "EMAIL / BOOKING", sub: "vivi.online.music@gmail.com", url: "mailto:vivi.online.music@gmail.com" },
];

const SEED = [
  { who: "XxFangsxX", when: "Nov 8 2026 11:58 PM", text: "ts fire", img: "assets/media/pfp-beanie.jpg" },
  { who: "HD", when: "Nov 7 2026 3:03 AM", text: "What ab that next drop tho 👀", img: "assets/media/pfp-panda.jpg" },
  { who: "BubbleGum", when: "Nov 6 2026 3:00 AM", text: "aestheticccc", img: "assets/media/angel-cat.jpg" },
];

const TRACKS = [
  { id: "zombie", title: "ZOMBIE", sub: "new single", m4a: "assets/audio/zombie.m4a", mp3: "assets/audio/zombie.mp3" },
  { id: "hd", title: "HD", sub: "unreleased demo", m4a: "assets/audio/hd-demo.m4a", mp3: "assets/audio/hd-demo.mp3" },
];

const $ = (id) => document.getElementById(id);

function asset(path) {
  return BASE + path;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function fmt(s) {
  s = Math.max(0, s || 0);
  return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
}

function loadChat() {
  try { return JSON.parse(localStorage.getItem("vivi-lobby-chat") || "[]"); }
  catch { return []; }
}

function saveChat(rows) {
  try { localStorage.setItem("vivi-lobby-chat", JSON.stringify(rows.slice(-40))); }
  catch {}
}

export function createHub() {
  const audio = $("audio");
  const state = {
    panel: null,
    playing: false,
    track: TRACKS[0],
    ctx: null,
    analyser: null,
    freq: new Uint8Array(64),
    level: 0,
    bass: 0,
  };

  audio.innerHTML = "";
  const s1 = document.createElement("source");
  s1.src = asset(TRACKS[0].m4a); s1.type = "audio/mp4";
  const s2 = document.createElement("source");
  s2.src = asset(TRACKS[0].mp3); s2.type = "audio/mpeg";
  audio.append(s1, s2);

  function ensureGraph() {
    if (state.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    state.ctx = new Ctx();
    const src = state.ctx.createMediaElementSource(audio);
    state.analyser = state.ctx.createAnalyser();
    state.analyser.fftSize = 128;
    state.freq = new Uint8Array(state.analyser.frequencyBinCount);
    src.connect(state.analyser);
    state.analyser.connect(state.ctx.destination);
  }

  async function unlock() {
    ensureGraph();
    if (state.ctx && state.ctx.state === "suspended") {
      try { await state.ctx.resume(); } catch {}
    }
  }

  function setTrack(track, autoplay) {
    state.track = track;
    audio.pause();
    audio.querySelectorAll("source").forEach((n) => n.remove());
    const a = document.createElement("source");
    a.src = asset(track.m4a); a.type = "audio/mp4";
    const b = document.createElement("source");
    b.src = asset(track.mp3); b.type = "audio/mpeg";
    audio.append(a, b);
    audio.load();
    $("nowTitle").textContent = "ViVi — " + track.title;
    $("nowSub").textContent = track.sub;
    document.querySelectorAll("[data-track]").forEach((btn) => {
      btn.classList.toggle("on", btn.dataset.track === track.id);
    });
    if (autoplay) play();
  }

  async function play() {
    await unlock();
    try { await audio.play(); } catch {}
  }

  function toggle() {
    if (audio.paused) play();
    else audio.pause();
  }

  function sample() {
    if (!state.analyser || audio.paused) {
      state.level *= 0.9;
      state.bass *= 0.9;
      return;
    }
    state.analyser.getByteFrequencyData(state.freq);
    let sum = 0, bass = 0;
    for (let i = 0; i < state.freq.length; i++) {
      sum += state.freq[i];
      if (i < 6) bass += state.freq[i];
    }
    state.level = sum / (state.freq.length * 255);
    state.bass = bass / (6 * 255);
    drawViz();
  }

  function drawViz() {
    const c = $("viz");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width = c.clientWidth * (window.devicePixelRatio || 1);
    const h = c.height = 48 * (window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, w, h);
    const n = 32;
    const bw = w / n;
    for (let i = 0; i < n; i++) {
      const v = (state.freq[i] || 0) / 255;
      const bh = Math.max(2, v * h);
      ctx.fillStyle = i % 3 === 0 ? "#9b5cff" : i % 2 ? "#1a35c4" : "#19e3d5";
      ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh);
    }
  }

  function renderLinks() {
    $("linkList").innerHTML = LINKS.map((l) => (
      `<a class="link-btn" href="${l.url}" ${l.url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>` +
      `<span>${l.label}</span><small>${l.sub}</small></a>`
    )).join("");
  }

  function renderFeed() {
    const extra = loadChat();
    const rows = [...SEED, ...extra];
    $("feed").innerHTML = rows.map((m) => (
      `<article class="msg">` +
      `<img src="${asset(m.img || "assets/logos/vivi-online-v-badge-chrome.svg")}" alt="">` +
      `<div><div class="who">${escapeHtml(m.who)}</div>` +
      `<div class="when">${escapeHtml(m.when)}</div>` +
      `<p>${escapeHtml(m.text)}</p></div></article>`
    )).join("");
    $("feed").scrollTop = $("feed").scrollHeight;
  }

  function open(name) {
    state.panel = name;
    document.querySelectorAll(".panel").forEach((p) => {
      p.hidden = p.dataset.panel !== name;
    });
    document.querySelectorAll(".hud-btn[data-open]").forEach((b) => {
      b.classList.toggle("on", b.dataset.open === name);
    });
    if (name === "lobby") renderFeed();
  }

  function close() {
    state.panel = null;
    document.querySelectorAll(".panel").forEach((p) => { p.hidden = true; });
    document.querySelectorAll(".hud-btn[data-open]").forEach((b) => b.classList.remove("on"));
  }

  function bind() {
    document.querySelectorAll("[data-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.panel === btn.dataset.open) close();
        else open(btn.dataset.open);
      });
    });
    document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", close));
    $("playBtn").addEventListener("click", toggle);
    const wheel = $("wheelCenter");
    if (wheel) wheel.addEventListener("click", toggle);
    document.querySelectorAll("[data-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const track = TRACKS.find((t) => t.id === btn.dataset.track);
        setTrack(track, true);
      });
    });
    $("seek").addEventListener("input", () => {
      if (audio.duration) audio.currentTime = ($("seek").value / 1000) * audio.duration;
    });
    audio.addEventListener("play", () => {
      state.playing = true;
      $("playBtn").textContent = "PAUSE";
    });
    audio.addEventListener("pause", () => {
      state.playing = false;
      $("playBtn").textContent = "PLAY";
    });
    audio.addEventListener("timeupdate", () => {
      const d = audio.duration || 0;
      $("tCur").textContent = fmt(audio.currentTime);
      $("tDur").textContent = fmt(d);
      $("seek").value = d ? String(Math.round((audio.currentTime / d) * 1000)) : "0";
    });
    $("chatForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const who = $("chatName").value.trim().slice(0, 18) || "GUEST";
      const text = $("chatText").value.trim().slice(0, 180);
      if (!text) return;
      const rows = loadChat();
      rows.push({
        who,
        text,
        when: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
        img: "assets/logos/vivi-online-v-badge-chrome.svg",
      });
      saveChat(rows);
      $("chatText").value = "";
      renderFeed();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  renderLinks();
  renderFeed();
  bind();

  return {
    state,
    open,
    close,
    sample,
    unlock,
    play,
    asset,
    isOpen: () => !!state.panel,
  };
}
