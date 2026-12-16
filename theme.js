/* Tombol ganti tema di samping "Azi.": Warna 3 (utama) <-> Koran, pilihan diingat di browser */
(function () {
  const THEMES = [
    { m: 4, name: "Maroon", color: "#F8F5F0" },
    { m: 5, name: "Newspaper", color: "#E3D5BA" }
  ];
  const $ = (s) => document.querySelector(s);
  const g = $("#glass-css"), p = $("#palette-css"), p2 = $("#palette2-css"), p3 = $("#palette3-css"), np = $("#np-css");
  const im = $(".np-frame img"), tc = $('meta[name="theme-color"]'), ct = $(".cv-thumb img"), cpg = $(".cv-modal img"), cf = $(".cv-pdf");
  const logos = [...document.querySelectorAll("img[data-logo]")];
  const btn = $(".theme-btn");
  let current = 4;

  function apply(m, save) {
    current = m;
    if (g) g.media = m < 1 || m === 5 ? "not all" : "all";
    if (p) p.media = m === 2 ? "all" : "not all";
    if (p2) p2.media = m === 3 ? "all" : "not all";
    if (p3) p3.media = m >= 4 ? "all" : "not all";
    if (np) np.media = m === 5 ? "all" : "not all";
    document.documentElement.classList.toggle("np", m === 5);
    if (im) {
      if (m < 1) { im.classList.remove("cutout"); im.src = "assets/foto.jpg"; }
      else { im.classList.add("cutout"); im.src = "assets/foto-cutout.webp"; }
    }
    const w = m >= 4 ? "-w3" : "";
    if (ct) ct.src = "assets/cv/cv-thumb" + w + ".jpg";
    if (cpg) cpg.src = "assets/cv/cv-page" + w + ".jpg";
    if (cf) cf.href = "assets/cv/CV_Fawwazi_Maseeha_Hakim" + (w ? "_w3" : "") + ".pdf";
    logos.forEach((i) => { i.src = "assets/logos/" + i.dataset.logo + w + ".png"; });
    const t = THEMES.find((x) => x.m === m);
    if (tc) tc.content = t ? t.color : "#F6F5F5";
    if (btn) {
      const label = "Change theme (now: " + (t ? t.name : "Preview") + ")";
      btn.setAttribute("aria-label", label); btn.title = label;
    }
    const pv = document.getElementById("pv");
    if (pv) pv.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.m === m)));
    if (save) { try { localStorage.setItem("azi-theme", String(m)); } catch (e) {} }
    requestAnimationFrame(() => { try { patternKey = ""; paintPattern(); } catch (e) {} });
  }

  if (btn) btn.addEventListener("click", () => {
    const i = THEMES.findIndex((x) => x.m === current);
    apply(THEMES[(i + 1) % THEMES.length].m, true);
  });

  let saved = 4;
  try { const s = localStorage.getItem("azi-theme"); if (s !== null && THEMES.some((x) => String(x.m) === s)) saved = +s; } catch (e) {}
  window.aziTheme = { apply, saved };
  if (!document.getElementById("pv")) apply(saved, false);
})();
/* panah petunjuk di bawah tombol tema hilang setelah halaman digulir */
(function () {
  const f = () => document.documentElement.classList.toggle("scrolled", window.scrollY > 80);
  window.addEventListener("scroll", f, { passive: true }); f();
})();
