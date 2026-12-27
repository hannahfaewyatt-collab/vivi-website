(function () {
  var stage = document.getElementById("stage");
  var rig = document.getElementById("rig");
  var lid = document.getElementById("lid");
  var video = document.getElementById("party");
  var pad = document.getElementById("circle-pad");
  var knob = document.getElementById("knob");
  var resetBtn = document.getElementById("reset-view");
  var clock = document.getElementById("ds-clock");
  var exploreOpen = document.getElementById("explore-open");
  var exploreHome = document.getElementById("explore-home");
  var home = document.getElementById("ds-home");
  var explore = document.getElementById("ds-explore");
  var grain = document.getElementById("grain");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var rotX = 0;
  var rotY = 0;
  var targetX = 0;
  var targetY = 0;
  var ambient = true;
  var open = false;
  var introDone = false;

  var panX = 0;
  var panY = 0;
  var panTX = 0;
  var panTY = 0;
  var padActive = false;
  var keys = { x: 0, y: 0 };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function applyRig() {
    if (!rig) return;
    rig.style.transform = "rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg)";
  }

  function applyVideo() {
    if (!video) return;
    var tiltX = panY * -0.7;
    var tiltY = panX * 0.85;
    video.style.transform =
      "translate(-50%, -50%) translate(" + panX.toFixed(2) + "%, " + panY.toFixed(2) + "%) scale(1.18) rotateX(" +
      tiltX.toFixed(2) + "deg) rotateY(" + tiltY.toFixed(2) + "deg)";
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

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    open = true;
    if (lid) lid.classList.add("is-open");
    targetX = 0;
    targetY = 0;
    document.documentElement.classList.add("is-open");
  }

  function controlAt(x, y, slop) {
    var nodes = document.querySelectorAll("a, button");
    var best = null;
    var bestArea = Infinity;
    var pad = slop || 0;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest("[hidden]")) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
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
    rotY = -8;
    rotX = 6;
    targetY = -8;
    targetX = 6;
    applyRig();
    window.setTimeout(function () {
      targetY = 22;
      targetX = -8;
    }, 700);
    window.setTimeout(function () {
      if (lid) lid.classList.add("is-open");
      document.documentElement.classList.add("is-open");
      targetY = 0;
      targetX = 0;
    }, 2100);
    window.setTimeout(finishIntro, 3700);
  }

  function loop(t) {
    if (!reduce && ambient && introDone && !stage.classList.contains("is-dragging")) {
      var ax = Math.sin(t / 1400) * 2.2;
      var ay = Math.cos(t / 1800) * 3.2;
      rotX += ((targetX + ax) - rotX) * 0.06;
      rotY += ((targetY + ay) - rotY) * 0.06;
    } else {
      rotX += (targetX - rotX) * 0.12;
      rotY += (targetY - rotY) * 0.12;
    }
    applyRig();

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
        data[i + 3] = 118;
      }
      ctx.putImageData(img, 0, 0);
      if (!reduce) window.setTimeout(draw, 70);
    }
    draw();
  }

  if (video) {
    var play = video.play();
    if (play && play.catch) play.catch(function () {});
  }

  tickClock();
  window.setInterval(tickClock, 15000);
  startIntro();
  startGrain();
  requestAnimationFrame(loop);

  if (stage) {
    stage.addEventListener("click", function () {
      if (!introDone) finishIntro();
    });
  }

  var drag = null;
  var routed = null;
  function interactiveTarget(el) {
    return el && el.closest && el.closest("a, button, .circle-pad, .tile, .ds-back, .blog-bar");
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
      if (interactiveTarget(e.target)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rx: targetX, ry: targetY };
      ambient = false;
      stage.classList.add("is-dragging");
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", function (e) {
      if (padActive && routed && routed.kind === "pad" && e.pointerId === routed.id) {
        padFromEvent(e);
        return;
      }
      if (drag && e.pointerId === drag.id) {
        targetY = clamp(drag.ry + (e.clientX - drag.x) * 0.18, -28, 28);
        targetX = clamp(drag.rx - (e.clientY - drag.y) * 0.14, -18, 18);
        return;
      }
      if (!introDone || drag || padActive || reduce) return;
      if (controlAt(e.clientX, e.clientY, 8) || overPad(e.clientX, e.clientY)) return;
      var nx = (e.clientX / window.innerWidth - 0.5) * 2;
      var ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetY = nx * 7;
      targetX = ny * -5;
      ambient = false;
    });
    function endDrag(e) {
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
      if (!drag || (e && e.pointerId !== drag.id)) return;
      drag = null;
      stage.classList.remove("is-dragging");
      ambient = true;
    }
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("pointerleave", function () {
      if (!drag && !padActive) {
        targetX = 0;
        targetY = 0;
        ambient = true;
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      targetX = 0;
      targetY = 0;
      ambient = true;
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

  if (exploreOpen && explore && home) {
    exploreOpen.addEventListener("click", function (e) {
      e.stopPropagation();
      home.hidden = true;
      explore.hidden = false;
    });
  }
  if (exploreHome && explore && home) {
    exploreHome.addEventListener("click", function (e) {
      e.stopPropagation();
      explore.hidden = true;
      home.hidden = false;
    });
  }
})();
