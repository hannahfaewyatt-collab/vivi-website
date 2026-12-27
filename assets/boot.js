(function () {
  var boot = document.getElementById("boot");
  var video = document.getElementById("boot-video");
  var replay = document.getElementById("replay");
  var clock = document.getElementById("clock");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = 0;
  var zoomTimer = 0;
  var done = false;

  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function tickClock() {
    if (!clock) return;
    var d = new Date();
    clock.textContent = pad(d.getHours()) + ":" + pad(d.getMinutes());
    clock.setAttribute("datetime", d.toISOString());
  }
  tickClock();
  setInterval(tickClock, 15000);

  function hideBoot() {
    if (!boot) return;
    boot.hidden = true;
    boot.classList.remove("is-zooming");
    document.documentElement.classList.remove("is-booting");
    if (video) {
      try { video.pause(); } catch (e) {}
    }
  }

  function finish(instant) {
    if (done) return;
    done = true;
    clearTimeout(timer);
    clearTimeout(zoomTimer);
    if (!boot) return;
    if (instant || reduce) {
      hideBoot();
      return;
    }
    boot.classList.add("is-zooming");
    zoomTimer = setTimeout(hideBoot, 680);
  }

  function startBoot() {
    if (!boot) return;
    done = false;
    boot.hidden = false;
    boot.classList.remove("is-zooming");
    document.documentElement.classList.add("is-booting");
    if (video) {
      try {
        video.currentTime = 0;
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
      } catch (e) {}
    }
    clearTimeout(timer);
    timer = setTimeout(function () { finish(false); }, 2350);
  }

  if (!boot) return;

  if (reduce) {
    hideBoot();
  } else {
    startBoot();
  }

  boot.addEventListener("click", function () { finish(true); });
  boot.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
      e.preventDefault();
      finish(true);
    }
  });

  if (replay) {
    replay.addEventListener("click", function (e) {
      e.preventDefault();
      if (reduce) return;
      startBoot();
    });
  }
})();
