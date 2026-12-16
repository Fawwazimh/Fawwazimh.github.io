// Auto-update footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Bola "?" yang menggelinding ke kiri dan membuka menu
const menu = document.querySelector(".nav-menu");
const ball = document.querySelector(".nav-ball");
const links = document.querySelector(".nav-links");
const mobileQuery = window.matchMedia("(max-width: 820px)");

function measureRoll() {
  // Jarak gelinding = lebar daftar menu + celah; putaran sesuai keliling bola
  const gap = parseFloat(getComputedStyle(menu).paddingLeft) - ball.offsetWidth;
  const distance = links.scrollWidth + gap;
  // dibulatkan ke putaran penuh supaya tanda "?" berdiri tegak lagi di akhir
  const spin = Math.max(1, Math.round(distance / (Math.PI * ball.offsetWidth))) * 360;
  menu.style.setProperty("--roll", distance + "px");
  menu.style.setProperty("--spin", spin + "deg");
}

function setMenu(open) {
  // Pin bowling cuma muncul sekali: setelah dijatuhkan bola, tidak berdiri lagi saat menu ditutup
  if (!open && menu.classList.contains("open")) menu.classList.add("pins-gone");
  menu.classList.toggle("open", open);
  ball.setAttribute("aria-expanded", open);
  ball.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

measureRoll();
window.addEventListener("resize", measureRoll);
document.fonts && document.fonts.ready.then(measureRoll);
ball.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => { if (mobileQuery.matches) setMenu(false); })
);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// Reveal-on-scroll animation
const revealTargets = document.querySelectorAll(
  ".section-title, .about-grid, .skill-card, .course, .project-card, .contact-item"
);
revealTargets.forEach((el) => el.classList.add("reveal"));
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
revealTargets.forEach((el) => revealObserver.observe(el));

// Highlight the nav link of the visible section
const navAnchors = document.querySelectorAll(".nav-links a");
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navAnchors.forEach((a) =>
          a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id)
        );
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

// ===== Galeri foto latar dengan efek kaca pembesar =====
// Isi daftar ini dengan nama file foto di folder assets/gallery/ (mis. "assets/gallery/survei-sungai.jpg").
// Selama masih kosong, kotak berwarna dipakai sebagai placeholder.
const heroPhotos = Array.from({ length: 49 }, (_, i) =>
  `assets/gallery/foto-${String(i + 1).padStart(2, "0")}.jpg`
);

const TILE = 20, GAP = 1;   // ukuran kotak foto latar (px); samakan dengan style.css
const RADIUS = 60;        // jangkauan efek (px): lingkaran sorot di sekitar kursor
const MAX_SCALE = 1.2;    // ukuran foto tepat di bawah kursor
const BG_OPACITY = .15;   // opacity semua foto latar (sama rata di seluruh halaman)
const HOVER_OPACITY = .35; // opacity foto saat disorot kursor
const canHover = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

// Urutan foto per kotak (baris r, kolom c): berulang tiap 49 kotak, tetangga selalu beda foto
const PHOTO_STEP = 17;
const tilePhoto = (r, c) => (r * PHOTO_STEP + c) % heroPhotos.length;

// Satu galeri untuk seluruh halaman. Supaya ringan, ribuan kotak TIDAK dibuat sebagai elemen HTML:
// satu blok 49x49 kotak digambar sekali ke kanvas, lalu dipakai sebagai background yang diulang.
const pageGallery = document.querySelector(".page-gallery");
const photoImgs = heroPhotos.map((src) => { const im = new Image(); im.src = src + "?g=1"; return im; });
const photosReady = Promise.all(photoImgs.map((im) => im.decode().catch(() => {})));
let cols = 1, rows = 1, colW = TILE, patternUrl = "", patternKey = "";
let pointer = null, frame = 0;

function buildGallery() {
  pageGallery.style.height = "0px";
  const H = document.documentElement.scrollHeight;
  const W = pageGallery.clientWidth;
  pageGallery.style.height = H + "px";
  cols = Math.max(1, Math.floor((W - GAP) / (TILE + GAP)));
  colW = (W - 2 * GAP - (cols - 1) * GAP) / cols;
  rows = Math.ceil(H / (TILE + GAP));
  paintPattern();
  paintTileArrow();
}

// Panah dari kotak mosaik (foto 75%) yang menunjuk tombol ganti tema; disembunyikan di tema Koran lewat CSS
const ARROW_OPACITY = .75;
const ARROW_SHAPE = [[0, 0], [1, -1], [1, 0], [1, 1], [2, -2], [2, 0], [2, 2], [3, 0], [4, 0], [5, 0]]; // [baris, kolom] dari ujung panah
let tileArrow = null;
function paintTileArrow() {
  const btn = document.querySelector(".theme-btn"), bar = document.querySelector(".nav");
  if (!btn || !bar) return;
  const b = btn.getBoundingClientRect(), gr = pageGallery.getBoundingClientRect();
  const cw = colW + GAP, ch = TILE + GAP;
  const c0 = Math.round((b.left + b.width / 2 - gr.left - GAP - colW / 2) / cw);
  const r0 = Math.ceil((bar.getBoundingClientRect().bottom - (gr.top + scrollY) - GAP) / ch);
  const cells = ARROW_SHAPE.map(([dr, dc]) => [r0 + dr, c0 + dc]).filter(([r, c]) => c >= 0 && c < cols && r >= 0);
  if (!cells.length) return;
  const cMin = Math.min(...cells.map((x) => x[1])), cMax = Math.max(...cells.map((x) => x[1]));
  const rMin = Math.min(...cells.map((x) => x[0])), rMax = Math.max(...cells.map((x) => x[0]));
  if (!tileArrow) { tileArrow = document.createElement("canvas"); tileArrow.className = "tile-arrow"; tileArrow.setAttribute("aria-hidden", "true"); pageGallery.appendChild(tileArrow); }
  const x0 = GAP + cMin * cw, y0 = GAP + rMin * ch;
  const w = (cMax - cMin) * cw + colW, h = (rMax - rMin) * ch + TILE;
  const d = Math.min(2, window.devicePixelRatio || 1);
  tileArrow.width = Math.round(w * d); tileArrow.height = Math.round(h * d);
  Object.assign(tileArrow.style, { left: x0 + "px", top: y0 + "px", width: w + "px", height: h + "px" });
  photosReady.then(() => {
    const g = tileArrow.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const bg = getComputedStyle(document.body).backgroundColor;
    cells.forEach(([r, c]) => {
      const x = GAP + c * cw - x0, y = GAP + r * ch - y0;
      g.globalAlpha = 1; g.fillStyle = bg; g.fillRect(x, y, colW, TILE);
      g.globalAlpha = ARROW_OPACITY; drawCover(g, photoImgs[tilePhoto(r, c)], x, y, colW, TILE);
    });
  });
}
if (document.fonts) document.fonts.ready.then(() => paintTileArrow());

function paintPattern() {
  const n = heroPhotos.length, cw = colW + GAP, ch = TILE + GAP;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const key = cw.toFixed(3) + "/" + dpr;
  if (key === patternKey) return;
  patternKey = key;
  photosReady.then(() => new Promise((ok) => (window.requestIdleCallback || setTimeout)(ok))).then(() => {
    if (key !== patternKey) return; // ukuran layar sudah berubah lagi
    // tiap foto diperkecil SEKALI ke ukuran kotak (49 kali, bukan 2.401 kali dari foto 300px)
    const tw = Math.max(1, Math.round(colW * dpr)), th = Math.round(TILE * dpr);
    const small = photoImgs.map((im) => {
      const s = document.createElement("canvas");
      s.width = tw; s.height = th;
      const sg = s.getContext("2d");
      sg.imageSmoothingQuality = "high";
      drawCover(sg, im, 0, 0, tw, th);
      return s;
    });
    const cv = document.createElement("canvas");
    cv.width = Math.round(n * cw * dpr); cv.height = Math.round(n * ch * dpr);
    const g = cv.getContext("2d");
    g.scale(cv.width / (n * cw), cv.height / (n * ch));
    g.fillStyle = getComputedStyle(document.body).backgroundColor;
    g.fillRect(0, 0, n * cw, n * ch);
    g.globalAlpha = BG_OPACITY;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) g.drawImage(small[tilePhoto(r, c)], GAP + c * cw, GAP + r * ch, colW, TILE);
    }
    cv.toBlob((blob) => {
      if (!blob || key !== patternKey) return;
      if (patternUrl) URL.revokeObjectURL(patternUrl);
      patternUrl = URL.createObjectURL(blob);
      pageGallery.style.backgroundImage = `url("${patternUrl}")`;
      pageGallery.style.backgroundSize = `${n * cw}px ${n * ch}px`;
    }, "image/jpeg", .9);
  });
}

// Gambar foto ke kanvas seperti background-size: cover
function drawCover(g, im, x, y, w, h) {
  const iw = im.naturalWidth, ih = im.naturalHeight;
  if (!iw) return;
  const ar = w / h;
  let sw = iw, sh = iw / ar;
  if (sh > ih) { sh = ih; sw = ih * ar; }
  g.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

// Efek kaca pembesar: foto latar TIDAK diubah (cukup digambar sekali).
// Sorotan digambar di SATU <canvas> seukuran layar, bukan ratusan elemen HTML,
// jadi browser tidak perlu menghitung ulang tata letak setiap kursor bergerak.
const lensCanvas = document.createElement("canvas");
lensCanvas.className = "gallery-lens";
lensCanvas.setAttribute("aria-hidden", "true");
pageGallery.after(lensCanvas);
const lensCtx = lensCanvas.getContext("2d");
let dpr = 1, viewW = 0, viewH = 0;
function sizeCanvas() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = document.documentElement.clientWidth; viewH = innerHeight;
  lensCanvas.width = Math.round(viewW * dpr); lensCanvas.height = Math.round(viewH * dpr);
  lensCanvas.style.width = viewW + "px"; lensCanvas.style.height = viewH + "px";
}
sizeCanvas();

// Efek "jejak": tile yang ditinggal kursor tidak langsung kecil, tapi mengecil pelan (SHRINK_MS).
const SHRINK_MS = 450;
const live = new Map(); // indeks tile -> k yang sedang tampil (0..1)
let lastT = 0, lensDirty = false;
function magnify(t) {
  frame = 0;
  const dt = lastT ? Math.min(100, t - lastT) : 16;
  lastT = t;
  const target = new Map();
  if (pointer) {
    // posisi tile dihitung dari baris/kolom (tanpa membaca layout, jadi cepat)
    const c0 = Math.max(0, Math.floor((pointer.x - RADIUS) / (colW + GAP)));
    const c1 = Math.min(cols - 1, Math.floor((pointer.x + RADIUS) / (colW + GAP)));
    const r0 = Math.max(0, Math.floor((pointer.y - RADIUS) / (TILE + GAP)));
    const r1 = Math.floor((pointer.y + RADIUS) / (TILE + GAP));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * cols + c;
        if (r >= rows) continue;
        const x = GAP + c * (colW + GAP), y = GAP + r * (TILE + GAP);
        let k = 1 - Math.hypot(pointer.x - x - colW / 2, pointer.y - y - TILE / 2) / RADIUS;
        if (k <= 0) continue;
        target.set(i, k * k * (3 - 2 * k)); // smoothstep
      }
    }
  }
  const step = dt / SHRINK_MS;
  target.forEach((k, i) => { if (k > (live.get(i) || 0)) live.set(i, k); });
  live.forEach((k, i) => {
    const tk = target.get(i) || 0;
    if (tk >= k) return;
    const nk = Math.max(tk, k - step);
    if (nk <= 0.001) live.delete(i); else live.set(i, nk);
  });
  const hits = [];
  live.forEach((k, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    hits.push({ i, k, x: GAP + c * (colW + GAP), y: GAP + r * (TILE + GAP) });
  });
  hits.sort((p, q) => p.k - q.k); // yang paling dekat kursor digambar terakhir (paling atas)
  const ctx = lensCtx;
  if (!hits.length && !lensDirty) { lastT = 0; return; }
  lensDirty = hits.length > 0;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);
  const sx = scrollX, sy = scrollY; // posisi halaman -> posisi di layar
  for (const h of hits) {
    const im = photoImgs[tilePhoto(Math.floor(h.i / cols), h.i % cols)];
    if (!im.naturalWidth) continue;
    const s = 1 + (MAX_SCALE - 1) * h.k;
    const w = colW * s, hh = TILE * s;
    const x = h.x + (colW - w) / 2 - sx, y = h.y + (TILE - hh) / 2 - sy;
    if (x > viewW || y > viewH || x + w < 0 || y + hh < 0) continue;
    ctx.globalAlpha = BG_OPACITY + (HOVER_OPACITY - BG_OPACITY) * h.k;
    drawCover(ctx, im, x, y, w, hh);
  }
  ctx.globalAlpha = 1;
  // terus animasi selama masih ada tile yang sedang mengecil
  if (live.size > target.size) requestMagnify(); else lastT = 0;
}
const requestMagnify = () => { if (!frame) frame = requestAnimationFrame(magnify); };

buildGallery();
let lastH = document.documentElement.scrollHeight, lastW = innerWidth, rebuildTimer;
function maybeRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    pageGallery.style.height = "0px";
    const H = document.documentElement.scrollHeight;
    pageGallery.style.height = lastH + "px";
    if (Math.abs(H - lastH) > TILE || innerWidth !== lastW) { lastH = H; lastW = innerWidth; buildGallery(); live.clear(); }
  }, 200);
}
window.addEventListener("resize", () => { sizeCanvas(); requestMagnify(); maybeRebuild(); });
window.addEventListener("load", maybeRebuild);
new ResizeObserver(maybeRebuild).observe(document.querySelector("main"));

if (canHover) {
  let client = null;
  const update = () => { if (client) { pointer = { x: client.x + scrollX, y: client.y + scrollY }; requestMagnify(); } };
  document.addEventListener("mousemove", (e) => { client = { x: e.clientX, y: e.clientY }; update(); });
  document.addEventListener("mouseleave", () => { client = null; pointer = null; requestMagnify(); });
  window.addEventListener("scroll", update, { passive: true });
}

// ===== Tab mata kuliah per semester =====
const courseTabs = [...document.querySelectorAll(".course-tab")];
function selectTab(tab) {
  courseTabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  });
}
courseTabs.forEach((tab, i) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (e) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = courseTabs[(i + step + courseTabs.length) % courseTabs.length];
    selectTab(next); next.focus();
  });
});

// ===== Bar navigasi: tersembunyi di awal, muncul saat kursor bergerak / scroll =====
const navBar = document.querySelector(".nav");
let navHideTimer;
function showNav() {
  navBar.classList.add("show");
  clearTimeout(navHideTimer);
  navHideTimer = setTimeout(() => {
    if (navBar.matches(":hover") || menu.classList.contains("open") || navBar.contains(document.activeElement)) return showNav();
    navBar.classList.remove("show");
  }, 2500);
}
// Di HP (tanpa hover) bar selalu tampil: kalau bar baru muncul saat layar disentuh,
// Safari iPhone menganggap sentuhan pertama hanya "hover" dan tombol harus ditekan dua kali.
if (window.matchMedia("(hover: hover)").matches) {
  ["mousemove", "scroll", "keydown"].forEach((ev) => window.addEventListener(ev, showNav, { passive: true }));
} else {
  navBar.classList.add("show");
}

// Dropdown fakta: hanya satu terbuka, tutup saat klik di luar
const factDDs = [...document.querySelectorAll(".fact-dd")];
factDDs.forEach((d) => d.addEventListener("toggle", () => { if (d.open) factDDs.forEach((o) => o !== d && (o.open = false)); }));
document.addEventListener("click", (e) => { if (!e.target.closest(".fact-dd")) factDDs.forEach((d) => (d.open = false)); });

// Klik "5th" di kotak fakta: buka tab Semester 5 lalu gulir ke Coursework
document.querySelectorAll("[data-tab]").forEach((a) => a.addEventListener("click", (e) => {
  const tab = document.getElementById(a.dataset.tab);
  if (!tab) return;
  e.preventDefault();
  selectTab(tab);
  (tab.closest("section") || tab).scrollIntoView({ behavior: "smooth", block: "start" });
}));

// CV: klik pratinjau -> tampil besar; tutup dengan tombol x, Esc, atau klik di luar
const cvModal = document.querySelector(".cv-modal");
const cvThumb = document.querySelector(".cv-thumb");
if (cvModal && cvThumb) {
  cvThumb.addEventListener("click", () => cvModal.showModal());
  cvModal.querySelector(".cv-close").addEventListener("click", () => cvModal.close());
  cvModal.addEventListener("click", (e) => { if (e.target === cvModal) cvModal.close(); });
}
