(function () {
  var stage = document.getElementById("stage");
  var rig = document.getElementById("rig");
  var device = document.getElementById("device");
  var lid = document.getElementById("lid");
  var topLcd = document.getElementById("top-lcd");
  var party = document.getElementById("party");
  var club = document.getElementById("club");
  var gif = document.getElementById("explore-gif");
  var partyVv = document.getElementById("party-vv");
  var pad = document.getElementById("circle-pad");
  var knob = document.getElementById("knob");
  var resetBtn = document.getElementById("reset-view");
  var clock = document.getElementById("ds-clock");
  var exploreOpen = document.getElementById("explore-open");
  var exploreHome = document.getElementById("explore-home");
  var home = document.getElementById("ds-home");
  var explore = document.getElementById("ds-explore");
  var bot = document.getElementById("ds-menu");
  var zoom = document.getElementById("ds-zoom");
  var grain = document.getElementById("grain");
  var audio = document.getElementById("fangs-audio");
  var toggle = document.getElementById("fangs-toggle");
  var seek = document.getElementById("fangs-seek");
  var timeEl = document.getElementById("fangs-time");
  var eq = document.getElementById("fangs-eq");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = true;

  var rotX = 0;
  var rotY = 0;
  var targetX = 0;
  var targetY = 0;
  var introDone = false;
  var exploring = false;
  var homeTimers = [];
  var glitchTimer = null;

  var panX = 0;
  var panY = 0;
  var panTX = 0;
  var panTY = 0;
  var padActive = false;
  var keys = { x: 0, y: 0 };

  var audioCtx = null;
  var analyser = null;
  var freq = null;
  var seeking = false;

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function activeVideo() {
    return exploring && club ? club : party;
  }

  function applyRig() {
    if (!rig) return;
    rig.style.transform = "rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg)";
  }

  function applyVideo() {
    var video = activeVideo();
    if (!video) return;
    var tiltX = panY * -0.7;
    var tiltY = panX * 0.85;
    var transform =
      "translate(-50%, -50%) translate(" + panX.toFixed(2) + "%, " + panY.toFixed(2) + "%) scale(1.18) rotateX(" +
      tiltX.toFixed(2) + "deg) rotateY(" + tiltY.toFixed(2) + "deg)";
    if (party) party.style.transform = transform;
    if (club) club.style.transform = transform;
  }

  function setKnob(nx, ny) {
    if (!knob || !pad) return;
    var max = pad.clientWidth * 0.22;
    knob.style.setProperty("--kx", (nx * max).toFixed(1) + "px");
    knob.style.setProperty("--ky", (ny * max).toFixed(1) + "px");
  }

  function tickClock() {
    if (!clock) return;
    var d = new Date();
    var h = d.getHours();
    var m = d.getMinutes();
    clock.textContent = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function syncPlayer() {
    if (!audio) return;
    var dur = audio.duration;
    var cur = audio.currentTime || 0;
    if (timeEl) timeEl.textContent = fmt(cur) + " / " + fmt(dur);
    if (seek && !seeking && isFinite(dur) && dur > 0) {
      seek.value = String(Math.round((cur / dur) * 1000));
    }
    if (toggle) {
      var paused = audio.paused;
      toggle.textContent = paused ? "▶" : "❚❚";
      toggle.setAttribute("aria-label", paused ? "Play fangs" : "Pause fangs");
    }
    if (explore) explore.classList.toggle("is-playing", !audio.paused);
  }

  function ensureGraph() {
    if (!audio || audioCtx) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      audioCtx = new Ctx();
      var src = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
    } catch (err) {
      audioCtx = null;
      analyser = null;
    }
  }

  function drawEq() {
    if (!eq || !analyser || !freq || !audio || audio.paused) return;
    analyser.getByteFrequencyData(freq);
    var bars = eq.children;
    for (var i = 0; i < bars.length; i++) {
      var v = freq[i + 1] || 0;
      bars[i].style.height = Math.max(16, Math.round((v / 255) * 100)) + "%";
    }
  }

  var fangsBlob = null;
  var fangsFetch = null;
  function loadFangsBlob() {
    if (fangsBlob || fangsFetch || !window.fetch) return fangsFetch;
    fangsFetch = fetch("assets/fangs.mp3").then(function (res) { return res.blob(); }).then(function (blob) {
      fangsBlob = URL.createObjectURL(blob);
      return fangsBlob;
    }).catch(function () { fangsFetch = null; });
    return fangsFetch;
  }

  function playFangs() {
    if (!audio) return;
    ensureGraph();
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    function start() {
      var play = audio.play();
      if (play && play.catch) play.catch(function () {});
      syncPlayer();
    }
    if (fangsBlob) {
      if (audio.src !== fangsBlob) audio.src = fangsBlob;
      start();
      return;
    }
    start();
    var pending = loadFangsBlob();
    if (pending) {
      pending.then(function () {
        if (!exploring || !fangsBlob) return;
        var at = audio.currentTime || 0;
        var wasPaused = audio.paused;
        audio.src = fangsBlob;
        audio.currentTime = at;
        if (!wasPaused) start();
      });
    }
  }

  function stopFangs() {
    if (!audio) return;
    audio.pause();
    try { audio.currentTime = 0; } catch (err) {}
    syncPlayer();
  }

  function playVideo(video) {
    if (!video) return;
    var play = video.play();
    if (play && play.catch) play.catch(function () {});
  }

  function playBoth() {
    playVideo(party);
    playVideo(club);
  }

  function clearHomeLoop() {
    for (var i = 0; i < homeTimers.length; i++) window.clearTimeout(homeTimers[i]);
    homeTimers = [];
    if (glitchTimer) {
      window.clearTimeout(glitchTimer);
      glitchTimer = null;
    }
    if (topLcd) topLcd.classList.remove("is-glitching");
  }

  function later(ms, fn) {
    homeTimers.push(window.setTimeout(fn, ms));
  }

  function pulseGlitch() {
    if (!topLcd || reduce || exploring) return;
    topLcd.classList.remove("is-glitching");
    void topLcd.offsetWidth;
    topLcd.classList.add("is-glitching");
    if (glitchTimer) window.clearTimeout(glitchTimer);
    glitchTimer = window.setTimeout(function () {
      if (topLcd) topLcd.classList.remove("is-glitching");
      glitchTimer = null;
    }, 740);
  }

  function runHomeLoop() {
    clearHomeLoop();
    if (exploring || !topLcd) return;
    topLcd.classList.remove("is-explore");
    topLcd.classList.remove("is-gaming");
    playBoth();
    later(1900, pulseGlitch);
    later(3600, function () {
      if (exploring || !topLcd) return;
      pulseGlitch();
      topLcd.classList.add("is-gaming");
      later(1500, function () {
        if (exploring || !topLcd) return;
        pulseGlitch();
        topLcd.classList.remove("is-gaming");
        later(900, runHomeLoop);
      });
    });
  }

  function fillDevice() {
    if (!device) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var width = Math.min((vw * 0.97) / 0.4497, (vh * 0.96) / 0.4731);
    device.style.setProperty("--device-fill", width.toFixed(1) + "px");
    document.documentElement.classList.add("is-filled");
  }

  function showParty() {
    exploring = false;
    if (topLcd) {
      topLcd.classList.remove("is-explore");
      topLcd.classList.remove("is-gaming");
    }
    if (gif) gif.hidden = true;
    if (partyVv) partyVv.hidden = false;
    playBoth();
    runHomeLoop();
  }

  function showClub() {
    exploring = true;
    clearHomeLoop();
    if (topLcd) {
      topLcd.classList.remove("is-gaming");
      topLcd.classList.add("is-explore");
    }
    playBoth();
    if (gif) gif.hidden = false;
    if (partyVv) partyVv.hidden = true;
  }

  function clearZoom() {
    if (!bot || !zoom) return;
    bot.classList.remove("is-zoomed");
    zoom.style.transformOrigin = "50% 50%";
  }

  function enterExplore() {
    if (!home || !explore) return;
    clearZoom();
    home.hidden = true;
    explore.hidden = false;
    showClub();
    playFangs();
  }

  function leaveExplore() {
    stopFangs();
    clearZoom();
    if (explore) explore.hidden = true;
    if (home) home.hidden = false;
    showParty();
  }

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    if (lid) lid.classList.add("is-open");
    targetX = 0;
    targetY = 0;
    rotX = 0;
    rotY = 0;
    applyRig();
    document.documentElement.classList.add("is-open");
    fillDevice();
  }

  function controlAt(x, y, slop) {
    var nodes = document.querySelectorAll("a, button, input");
    var best = null;
    var bestArea = Infinity;
    var padSlop = slop || 0;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("[hidden]")) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (x >= r.left - padSlop && x <= r.right + padSlop && y >= r.top - padSlop && y <= r.bottom + padSlop) {
        var area = r.width * r.height;
        if (area < bestArea) {
          best = el;
          bestArea = area;
        }
      }
    }
    return best;
  }

  function activate(el) {
    if (!el) return;
    if (el.tagName === "A") {
      if (el.target === "_blank") window.open(el.href, "_blank", "noopener,noreferrer");
      else window.location.href = el.href;
      return;
    }
    el.click();
  }

  function startIntro() {
    if (!lid) return;
    if (reduce) {
      lid.classList.add("is-open");
      finishIntro();
      return;
    }
    rotY = -12;
    rotX = 8;
    targetY = 18;
    targetX = -6;
    applyRig();
    window.setTimeout(function () {
      targetY = 0;
      targetX = 0;
    }, 180);
    window.setTimeout(finishIntro, 960);
  }

  function loop() {
    if (!introDone) {
      rotX += (targetX - rotX) * 0.18;
      rotY += (targetY - rotY) * 0.18;
      applyRig();
    } else if (rotX !== 0 || rotY !== 0) {
      rotX = 0;
      rotY = 0;
      applyRig();
    }

    var wantX = padActive ? panTX : keys.x;
    var wantY = padActive ? panTY : keys.y;
    if (!padActive && !keys.x && !keys.y) {
      panTX = 0;
      panTY = 0;
      wantX = 0;
      wantY = 0;
    }
    panX += (wantX - panX) * 0.18;
    panY += (wantY - panY) * 0.18;
    applyVideo();
    if (!padActive) setKnob(panX / 7.2, panY / 7.2);
    drawEq();

    requestAnimationFrame(loop);
  }

  function startGrain() {
    if (!grain) return;
    var ctx = grain.getContext("2d", { alpha: true });
    var w = 0;
    var h = 0;
    function resize() {
      w = grain.width = Math.max(1, Math.floor(window.innerWidth / 2));
      h = grain.height = Math.max(1, Math.floor(window.innerHeight / 2));
    }
    resize();
    window.addEventListener("resize", resize);
    function draw() {
      var img = ctx.createImageData(w, h);
      var data = img.data;
      for (var i = 0; i < data.length; i += 4) {
        var v = (Math.random() * 255) | 0;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 24;
      }
      ctx.putImageData(img, 0, 0);
      if (!reduce) window.setTimeout(draw, 90);
    }
    draw();
  }

  function trackZoom(e) {
    if (!bot || !zoom) return;
    var r = bot.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    var x = clamp((e.clientX - r.left) / r.width, 0, 1) * 100;
    var y = clamp((e.clientY - r.top) / r.height, 0, 1) * 100;
    zoom.style.transformOrigin = x.toFixed(2) + "% " + y.toFixed(2) + "%";
  }

  playBoth();
  runHomeLoop();
  window.addEventListener("resize", function () {
    if (introDone) fillDevice();
  });

  loadFangsBlob();
  tickClock();
  window.setInterval(tickClock, 15000);
  startIntro();
  startGrain();
  requestAnimationFrame(loop);
  syncPlayer();

  if (stage) {
    stage.addEventListener("click", function () {
      if (!introDone) finishIntro();
    });
  }

  var routed = null;
  function interactiveTarget(el) {
    return el && el.closest && el.closest("a, button, input, .circle-pad, .tile, .ds-back, .blog-bar, .archive-bar");
  }
  function overPad(x, y) {
    if (!pad) return false;
    var r = pad.getBoundingClientRect();
    var slop = Math.max(12, r.width * 0.28);
    return x >= r.left - slop && x <= r.right + slop && y >= r.top - slop && y <= r.bottom + slop;
  }

  if (stage) {
    stage.addEventListener("pointerdown", function (e) {
      if (!introDone) {
        finishIntro();
        return;
      }
      if (overPad(e.clientX, e.clientY)) {
        padActive = true;
        routed = { id: e.pointerId, kind: "pad" };
        padFromEvent(e);
        stage.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
      var control = controlAt(e.clientX, e.clientY, 8);
      if (control) {
        routed = { id: e.pointerId, kind: "control", el: control, native: interactiveTarget(e.target) };
        return;
      }
    });
    stage.addEventListener("pointermove", function (e) {
      if (padActive && routed && routed.kind === "pad" && e.pointerId === routed.id) {
        padFromEvent(e);
      }
    });
    function endPointer(e) {
      if (routed && (!e || e.pointerId === routed.id)) {
        if (routed.kind === "pad") {
          padActive = false;
          panTX = 0;
          panTY = 0;
        } else if (routed.kind === "control" && e && e.type === "pointerup") {
          var still = controlAt(e.clientX, e.clientY, 10);
          if (still === routed.el && !routed.native) activate(routed.el);
        }
        routed = null;
      }
    }
    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      finishIntro();
      panTX = 0;
      panTY = 0;
      keys.x = 0;
      keys.y = 0;
    });
  }

  function padFromEvent(e) {
    var rect = pad.getBoundingClientRect();
    var nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    var ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    nx = clamp(nx, -1, 1);
    ny = clamp(ny, -1, 1);
    panTX = nx * 7.2;
    panTY = ny * 7.2;
    setKnob(nx, ny);
  }

  if (pad) {
    pad.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!introDone) finishIntro();
      padActive = true;
      routed = { id: e.pointerId, kind: "pad" };
      pad.setPointerCapture(e.pointerId);
      padFromEvent(e);
    });
    pad.addEventListener("pointermove", function (e) {
      if (!padActive) return;
      padFromEvent(e);
    });
    function endPad() {
      padActive = false;
      panTX = 0;
      panTY = 0;
      if (routed && routed.kind === "pad") routed = null;
    }
    pad.addEventListener("pointerup", endPad);
    pad.addEventListener("pointercancel", endPad);
  }

  window.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.x = -7.2;
    else if (k === "arrowright" || k === "d") keys.x = 7.2;
    else if (k === "arrowup" || k === "w") keys.y = -7.2;
    else if (k === "arrowdown" || k === "s") keys.y = 7.2;
    else return;
    e.preventDefault();
    if (!introDone) finishIntro();
  });
  window.addEventListener("keyup", function (e) {
    var k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a" || k === "arrowright" || k === "d") keys.x = 0;
    if (k === "arrowup" || k === "w" || k === "arrowdown" || k === "s") keys.y = 0;
  });

  if (exploreOpen) {
    exploreOpen.addEventListener("click", function (e) {
      e.stopPropagation();
      enterExplore();
    });
  }
  if (exploreHome) {
    exploreHome.addEventListener("click", function (e) {
      e.stopPropagation();
      leaveExplore();
    });
  }
  if (toggle && audio) {
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      if (audio.paused) playFangs();
      else {
        audio.pause();
        syncPlayer();
      }
    });
  }
  if (seek && audio) {
    seek.addEventListener("pointerdown", function () { seeking = true; });
    seek.addEventListener("input", function () {
      var dur = audio.duration;
      if (!isFinite(dur) || dur <= 0) return;
      audio.currentTime = (Number(seek.value) / 1000) * dur;
      syncPlayer();
    });
    seek.addEventListener("change", function () { seeking = false; });
    seek.addEventListener("pointerup", function () { seeking = false; });
  }
  if (audio) {
    audio.addEventListener("timeupdate", syncPlayer);
    audio.addEventListener("loadedmetadata", syncPlayer);
    audio.addEventListener("play", syncPlayer);
    audio.addEventListener("pause", syncPlayer);
    audio.addEventListener("ended", function () {
      audio.currentTime = 0;
      syncPlayer();
    });
  }

  if (fineHover && bot && zoom) {
    bot.addEventListener("pointerenter", function (e) {
      if (exploring) return;
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      bot.classList.add("is-zoomed");
      trackZoom(e);
    });
    bot.addEventListener("pointermove", function (e) {
      if (exploring) return;
      if ((e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") || !bot.classList.contains("is-zoomed")) return;
      trackZoom(e);
    });
    bot.addEventListener("pointerleave", function () {
      bot.classList.remove("is-zoomed");
      zoom.style.transformOrigin = "50% 50%";
    });
  }
})();
