/* Homepage-only: ZOMBIE player, guestbook, comments, deferred YouTube. */
(() => {
  const login = document.getElementById("login");
  if (login) login.textContent = new Date().toLocaleDateString("en-US");

  const songPlayer = ({ wave: waveId, box, play, audio, cur, dur, seconds, start, name, peaks }) => {
    const wave = document.getElementById(waveId);
    if (!wave) return;
    const wctx = wave.getContext("2d");
    let DURATION = seconds;
    const BARS = peaks.length;
    let progress = 0, playing = false, lastT = 0;
    const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    function drawWave(now = 0) {
      const dpr = window.devicePixelRatio || 1;
      const w = wave.clientWidth, h = wave.clientHeight;
      if (wave.width !== Math.round(w * dpr)) { wave.width = Math.round(w * dpr); wave.height = Math.round(h * dpr); }
      wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wctx.clearRect(0, 0, w, h);
      const n = Math.min(BARS, Math.floor(w / 3));
      const bw = w / n, mid = h * .62;
      for (let k = 0; k < n; k++) {
        const pk = peaks[Math.floor(k * BARS / n)];
        const played = k / n < progress;
        wctx.fillStyle = played ? "#7fe0d6" : "#3a5580";
        const up = pk * (mid - 2), down = pk * (h - mid - 1) * .8;
        wctx.fillRect(k * bw, mid - up, Math.max(1, bw - 1), up);
        wctx.fillStyle = played ? "rgba(127,224,214,.45)" : "rgba(58,85,128,.6)";
        wctx.fillRect(k * bw, mid + 1, Math.max(1, bw - 1), down);
      }
      if (progress > 0) { wctx.fillStyle = "#e8f3f9"; wctx.fillRect(progress * w - 1, 0, 2, h); }
      document.getElementById(cur).textContent = fmt(progress * DURATION);
    }
    let tick = (now) => {
      if (!playing) return;
      if (lastT) progress += (now - lastT) / 1000 / DURATION;
      lastT = now;
      if (progress >= 1) progress = 0;
      drawWave(now);
      requestAnimationFrame(tick);
    };
    const player = document.getElementById(box);
    const btn = document.getElementById(play);
    const zau = document.getElementById(audio);
    const setPlaying = (on) => {
      if (on === playing) return;
      playing = on;
      player.classList.toggle("playing", on);
      btn.textContent = on ? "❚❚" : "▶";
      btn.setAttribute("aria-label", (on ? "Pause " : "Play ") + name);
      if (on) requestAnimationFrame(tick); else drawWave();
    };
    let started = false;
    const playSong = (at) => {
      if (at != null) zau.currentTime = at;
      const pr = zau.play(); if (pr && pr.catch) pr.catch(() => {});
    };
    wave.addEventListener("click", (e) => {
      const r = wave.getBoundingClientRect();
      const at = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (!started) { started = true; playSong(start); return; }
      playSong(at * DURATION);
    });
    btn.addEventListener("click", () => {
      if (!started) { started = true; playSong(start); return; }
      if (zau.paused) playSong(); else zau.pause();
    });
    zau.addEventListener("loadedmetadata", () => { DURATION = zau.duration; document.getElementById(dur).textContent = fmt(DURATION); });
    zau.addEventListener("play", () => setPlaying(true));
    zau.addEventListener("pause", () => setPlaying(false));
    const follow = () => { if (!started) return; progress = zau.currentTime / (zau.duration || DURATION); drawWave(performance.now()); };
    zau.addEventListener("timeupdate", follow); zau.addEventListener("seeked", follow);
    zau.addEventListener("ended", () => { progress = 0; setPlaying(false); });
    tick = (now) => {
      if (!playing) return;
      progress = (zau.currentTime || 0) / (zau.duration || DURATION);
      drawWave(now);
      requestAnimationFrame(tick);
    };
    addEventListener("resize", () => drawWave());
    drawWave();
  };

  document.addEventListener("play", (e) => document.querySelectorAll("audio").forEach((a) => { if (a !== e.target) a.pause(); }), true);
  songPlayer({
    name: "ZOMBIE", wave: "wave", box: "player", play: "play", audio: "zombieaudio", cur: "tcur", dur: "tdur", seconds: 178, start: 104,
    peaks: [0.13,0.13,0.14,0.16,0.16,0.12,0.17,0.45,0.45,0.46,0.46,0.43,0.45,0.69,0.85,0.89,0.82,0.89,0.94,0.82,1.0,0.9,0.97,0.91,0.88,0.99,0.86,0.98,0.9,0.97,0.97,0.79,0.99,0.85,0.65,0.45,0.54,0.48,0.48,0.53,0.51,0.51,0.58,0.61,0.58,0.53,0.61,0.54,0.85,0.96,0.83,0.92,0.81,0.94,0.93,0.79,0.97,0.87,0.94,0.89,0.86,0.95,0.9,1.0,0.88,0.98,0.92,0.84,0.99,0.93,0.99,0.92,0.91,0.96,0.79,0.59,0.46,0.29,0.18,0.37,0.31,0.31,0.83,0.87,0.56,0.63,0.82,0.96,0.84,0.93,0.86,0.82,0.95,0.85,0.95,0.83,0.93,0.94,0.82,0.97,0.81,0.93,0.87,0.86,0.95,0.82,0.92,0.78,0.91,0.84,0.41,0.42,0.38,0.37,0.51,0.48,0.75,0.84,0.91,0.81,0.91,0.91,0.78,0.98,0.85,0.93,0.87,0.85,0.95,0.86,0.91,0.82,0.88,0.73,0.26,0.37,0.32,0.05,0.05,0.05]
  });

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  const GUESTBOOK_ENDPOINT = "https://app.kit.com/forms/10392173/subscriptions";
  const gb = document.getElementById("gbform");
  const gbmsg = document.getElementById("gbmsg");
  if (gb) {
    const sbtn = gb.querySelector("button");
    const honey = gb.querySelector("[name=_honey]");
    const guard = document.getElementById("gbguard");
    const guardFrame = document.getElementById("gbguardframe");
    const guardLink = document.getElementById("gbguardlink");
    const signed = () => {
      if (guard) guard.hidden = true;
      gb.reset(); store.set("vivi-gb-signed", "1");
      gbmsg.textContent = "thx 4 signing!! ♡ check ur inbox to confirm. byte byte kiss kiss XD";
    };
    addEventListener("message", (ev) => {
      if (!guard || guard.hidden) return;
      if (ev.origin !== "https://app.kit.com" && ev.origin !== "https://app.convertkit.com") return;
      if (ev.data && ev.data.name === "ckjs:guard:confirmed") signed();
    });
    gb.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (honey && honey.value) { signed(); return; }
      sbtn.disabled = true; gbmsg.textContent = "sending… ♡";
      if (guard) guard.hidden = true;
      try {
        const payload = new FormData();
        payload.set("email_address", (gb.email_address.value || "").trim());
        const r = await fetch(GUESTBOOK_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body: payload });
        const data = await r.json().catch(() => ({}));
        if (data.status === "success") { signed(); return; }
        if (data.status === "quarantined" && data.url && guard && guardFrame) {
          guardFrame.src = data.url;
          if (guardLink) guardLink.href = data.url;
          guard.hidden = false;
          gbmsg.textContent = "one more step!! complete the security check to join ♡";
          return;
        }
        throw new Error(data.status || r.status);
      } catch {
        gbmsg.textContent = "oh noes it didn't send :( try again?";
      } finally { sbtn.disabled = false; }
    });
  }

  const COMMENTS = { projectId: "vivis-space", apiKey: "AIzaSyDPrNxsCVHeEbnEr1UYAAVuW6w4hpHbd_c" };
  const startComments = () => {
    const $ = (id) => document.getElementById(id);
    if (!$("cmform")) return;
    const PICS = { eos: "pfp-eos.jpg", dog: "pfp-dog.jpg", tiger: "pfp-tiger.jpg", pool: "pfp-pool.jpg", anime: "pfp-anime.jpg", kitten: "pfp-kitten.jpg", chief: "pfp-chief.jpg", ponies: "pfp-ponies.jpg", angelkitty: "pfp-angelkitty.jpg", cube: "pfp-cube.jpg", galaxy: "pfp-galaxy.jpg", lips: "pfp-lips.jpg" };
    const PIC_ALT = { eos: "Open turquoise EOS lip balm", dog: "White dog wearing a black baseball cap", tiger: "Teal-tinted roaring tiger", pool: "Cartoon characters in a swimming pool", anime: "Pink-haired anime character with bunny ears", kitten: "Kitten with wide cartoon eyes", chief: "Green armored Spartan from Halo", ponies: "Cartoon pony with glasses and a party hat", angelkitty: "Kitten with angel wings and a halo", cube: "Glowing cube with pink hearts", galaxy: "Cartoon panda against a galaxy background", lips: "Close-up of glossy pink lips" };
    const WAIT_MS = 30000;
    const docs = `projects/${COMMENTS.projectId}/databases/(default)/documents`;
    const call = async (what, body) => {
      const res = await fetch(`https://firestore.googleapis.com/v1/${docs}:${what}?key=${encodeURIComponent(COMMENTS.apiKey)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error("comments " + res.status);
      return res.json();
    };
    const form = $("cmform"), msg = $("cmmsg"), list = $("cmnew");
    const OLD = Number($("cmtotal").textContent);
    const count = () => { $("cmshown").textContent = $("cmtotal").textContent = OLD + list.rows.length; };
    const when = (d) => `${d.toLocaleString("en-US", { month: "short" })} ${d.getDate()} ${d.getFullYear()} ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const row = ({ name, text, pic, at }) => {
      const tr = el("tr"), who = el("td", "who"), img = el("img", "sqpfp"), said = el("td");
      img.src = "/assets/media/" + (Object.hasOwn(PICS, pic) ? PICS[pic] : PICS.eos); img.alt = "";
      who.append(el("span", "", name), img);
      said.append(el("div", "date", when(at)), el("div", "txt", text));
      tr.append(who, said);
      return tr;
    };
    Object.entries(PICS).forEach(([key, file], i) => {
      const label = el("label"), radio = el("input"), img = el("img");
      radio.type = "radio"; radio.name = "cmpic"; radio.value = key; radio.checked = i === 0;
      img.src = "/assets/media/" + file; img.alt = PIC_ALT[key] || key; img.loading = "lazy";
      label.append(radio, img); $("cmpics").append(label);
    });
    $("cmadd").addEventListener("click", (e) => { e.preventDefault(); form.hidden = !form.hidden; if (!form.hidden) $("cmname").focus(); });
    const ready = COMMENTS.projectId && COMMENTS.apiKey;
    if (!ready) { form.querySelector("button").disabled = true; msg.textContent = "comments open soon!! check back ♡"; }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!ready) return;
      const name = $("cmname").value.trim(), text = $("cmtext").value.trim(), pic = form.querySelector("[name=cmpic]:checked").value;
      if ($("cmsite").value) return;
      if (!name || !text) { msg.textContent = "u forgot to write something"; return; }
      if (/https?:|www\./i.test(name + " " + text)) { msg.textContent = "no links pls!!"; return; }
      if (Date.now() - Number(store.get("vivi-cm-last") || 0) < WAIT_MS) { msg.textContent = "slow down lol, try again in a sec"; return; }
      const send = form.querySelector("button");
      send.disabled = true; msg.textContent = "posting...";
      try {
        const id = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => b.toString(16).padStart(2, "0")).join("");
        await call("commit", { writes: [{
          update: { name: `${docs}/comments/${id}`, fields: { name: { stringValue: name }, text: { stringValue: text }, pic: { stringValue: pic } } },
          updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }],
          currentDocument: { exists: false },
        }] });
        store.set("vivi-cm-last", String(Date.now()));
        list.prepend(row({ name, text, pic, at: new Date() })); count();
        $("cmtext").value = ""; msg.textContent = "posted!! thx ♡";
      } catch {
        msg.textContent = "oh noes it didn't post :( try again?";
      } finally { send.disabled = false; }
    });
    if (!ready) return;
    call("runQuery", { structuredQuery: { from: [{ collectionId: "comments" }], orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit: 50 } })
      .then((rows) => {
        rows.filter((x) => x.document).forEach(({ document: { fields: f } }) =>
          list.append(row({ name: f.name.stringValue, text: f.text.stringValue, pic: f.pic.stringValue, at: new Date(f.at.timestampValue) })));
        count();
      }).catch(() => {});
  };
  startComments();

  const show = document.getElementById("show");
  if (show && Date.now() > Date.parse(show.dataset.until)) show.hidden = true;

  const desk = document.getElementById("desktop");
  if (desk) {
    desk.querySelector("[data-close-wmp]").addEventListener("click", () => { desk.querySelector(".wmp").hidden = true; });
    desk.querySelector("[data-close-desk]").addEventListener("click", () => { desk.hidden = true; });
  }

  /* YouTube loads only after an explicit Play click. */
  const loadYT = () => new Promise((resolve) => {
    if (window.YT && YT.Player) return resolve();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(); };
    if (![...document.scripts].some((s) => s.src.includes("youtube.com/iframe_api"))) {
      const api = document.createElement("script");
      api.src = "https://www.youtube.com/iframe_api"; api.async = true; document.head.append(api);
    }
  });

  const tunes = document.getElementById("tunes");
  if (tunes) {
    const SONGS = [
      { id: "zRwLf5d7dYs", name: "PureSnow - Rock Bottom", cropTopic: true },
      { id: "m_ZeOmmE_ec", name: "Crystal Castles - Vanished", cropTopic: true },
    ];
    const play = document.getElementById("tuneplay");
    const mute = document.getElementById("tunemute");
    const vol = document.getElementById("tunevol");
    const cover = document.getElementById("ytcover");
    let yt, ready = false, at = 0, playing = false;
    const boot = async () => {
      if (ready) return;
      cover.innerHTML = "";
      tunes.classList.toggle("crop-topic", !!SONGS[at].cropTopic);
      await loadYT();
      yt = new YT.Player("ytcover", {
        host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: SONGS[0].id,
        playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3 },
        events: {
          onReady: () => { ready = true; yt.getIframe().title = "ViVi Online music player"; yt.mute(); yt.setVolume(+vol.value); yt.playVideo(); },
          onStateChange: ({ data }) => {
            playing = data === 1;
            play.textContent = playing ? "❚❚" : "▶";
            play.setAttribute("aria-label", playing ? "Pause music" : "Play music");
            if (data === 0) {
              at = (at + 1) % SONGS.length;
              tunes.classList.toggle("crop-topic", !!SONGS[at].cropTopic);
              yt.loadVideoById(SONGS[at].id);
            }
          },
        },
      });
    };
    play.addEventListener("click", () => { if (!ready) boot(); else if (playing) yt.pauseVideo(); else yt.playVideo(); });
    cover.addEventListener("click", (e) => { if (e.target.closest(".yt-poster")) boot(); });
    mute.addEventListener("click", () => {
      if (!ready) return;
      const on = !mute.classList.contains("muted"); mute.classList.toggle("muted", on);
      mute.setAttribute("aria-label", on ? "Unmute" : "Mute"); if (on) yt.mute(); else yt.unMute();
    });
    vol.addEventListener("input", () => { if (ready) yt.setVolume(+vol.value); });
    boot();
  }

  const mv = document.getElementById("mv");
  if (mv) {
    const screen = document.getElementById("mvscreen");
    let film, filmReady = false;
    const startFilm = async () => {
      if (film) { if (filmReady) film.playVideo(); return; }
      screen.innerHTML = "";
      await loadYT();
      film = new YT.Player("mvscreen", {
        host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: mv.dataset.video,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, iv_load_policy: 3 },
        events: { onReady: () => { filmReady = true; film.getIframe().title = "ViVi Online - ZOMBIE music video"; film.playVideo(); } },
      });
    };
    document.getElementById("mvplay").addEventListener("click", startFilm);
    screen.addEventListener("click", (e) => { if (e.target.closest(".yt-poster")) startFilm(); });
    document.getElementById("mvpause").addEventListener("click", () => { if (filmReady) film.pauseVideo(); });
    document.getElementById("mvstop").addEventListener("click", () => { if (filmReady) { film.pauseVideo(); film.seekTo(0, true); } });
    document.getElementById("mvclose").addEventListener("click", () => { if (filmReady) film.pauseVideo(); mv.hidden = true; });
  }
})();
