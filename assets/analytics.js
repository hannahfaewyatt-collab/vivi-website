/* Outbound taps for GA4 + Meta Pixel. Does not change links, forms, or layout. */
(() => {
  const trackGa = (name, params) => {
    if (typeof gtag === "function") gtag("event", name, params);
  };
  const labelFor = (a) => {
    const aria = (a.getAttribute("aria-label") || "").trim();
    if (aria) return aria;
    const title = (a.getAttribute("title") || "").trim();
    if (title) return title;
    const text = (a.innerText || a.textContent || "").replace(/\s+/g, " ").trim();
    if (text) return text.slice(0, 120);
    try { return new URL(a.href, location.href).hostname; } catch { return a.getAttribute("href") || ""; }
  };
  const outboundUrl = (a) => {
    const raw = a.getAttribute("href") || "";
    if (!raw || raw.charAt(0) === "#" || raw.indexOf("javascript:") === 0) return "";
    if (raw.indexOf("mailto:") === 0 || raw.indexOf("tel:") === 0) return a.href || raw;
    try {
      const u = new URL(a.href, location.href);
      return u.origin === location.origin ? "" : u.href;
    } catch { return ""; }
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const url = outboundUrl(a);
    if (!url) return;
    const label = labelFor(a);
    trackGa("outbound_click", { link_label: label, link_url: url, transport_type: "beacon" });
    if (typeof fbq === "function") fbq("trackCustom", "OutboundClick", { label, url });
  }, true);
  const gb = document.getElementById("gbform");
  if (gb) gb.addEventListener("submit", () => trackGa("guestbook_submit", { form_name: "guestbook" }));
})();
