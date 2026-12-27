(function () {
  var boot = document.getElementById("boot");
  var video = document.getElementById("boot-video");
  var replay = document.getElementById("replay");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = 0;
  var zoomTimer = 0;
  var done = false;

  var topLcd = boot ? boot.querySelector(".top-lcd") : null;

  function resetLcd() {
    if (!topLcd) return;
    topLcd.style.position = "";
    topLcd.style.left = "";
    topLcd.style.top = "";
    topLcd.style.width = "";
    topLcd.style.height = "";
    topLcd.style.transition = "";
    topLcd.style.zIndex = "";
  }

  function hideBoot() {
    if (!boot) return;
    boot.hidden = true;
    boot.classList.remove("is-zooming");
    resetLcd();
    document.documentElement.classList.remove("is-booting");
    if (video) {
      try { video.pause(); } catch (e) {}
    }
  }

  function zoomIntoTop() {
    if (!topLcd) {
      boot.classList.add("is-zooming");
      return;
    }
    var rect = topLcd.getBoundingClientRect();
    topLcd.style.position = "fixed";
    topLcd.style.left = rect.left + "px";
    topLcd.style.top = rect.top + "px";
    topLcd.style.width = rect.width + "px";
    topLcd.style.height = rect.height + "px";
    topLcd.style.zIndex = "4";
    topLcd.style.transition = "left .7s ease, top .7s ease, width .7s ease, height .7s ease";
    boot.classList.add("is-zooming");
    requestAnimationFrame(function () {
      topLcd.style.left = "0px";
      topLcd.style.top = "0px";
      topLcd.style.width = "100vw";
      topLcd.style.height = "100vh";
    });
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
    zoomIntoTop();
    zoomTimer = setTimeout(hideBoot, 760);
  }

  function startBoot() {
    if (!boot) return;
    done = false;
    boot.hidden = false;
    boot.classList.remove("is-zooming");
    resetLcd();
    document.documentElement.classList.add("is-booting");
    try { boot.focus(); } catch (e) {}
    if (video) {
      try {
        video.currentTime = 0;
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
      } catch (e) {}
    }
    clearTimeout(timer);
    timer = setTimeout(function () { finish(false); }, 4000);
  }

  if (!boot) return;
  topLcd = boot.querySelector(".top-lcd");

  if (reduce) hideBoot();
  else startBoot();

  boot.addEventListener("click", function () { finish(false); });
  boot.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
      e.preventDefault();
      finish(false);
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
