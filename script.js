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

// ===== Galeri foto latar dengan efek dock Mac =====
// Isi daftar ini dengan nama file foto di folder assets/gallery/ (mis. "assets/gallery/survei-sungai.jpg").
// Selama masih kosong, kotak berwarna dipakai sebagai placeholder.
const heroPhotos = Array.from({ length: 49 }, (_, i) =>
  `assets/gallery/foto-${String(i + 1).padStart(2, "0")}.jpg`
);

const TILE = 20, GAP = 1;   // ukuran kotak foto latar (px); samakan dengan style.css
const RADIUS = 60;        // jangkauan efek (px): lingkaran sorot di sekitar kursor
const MAX_SCALE = 1.2;    // ukuran foto tepat di bawah kursor
const TOP_OPACITY = .30;  // opacity foto paling atas halaman
const TOP_HOVER = .55;    // opacity maksimum saat disorot (paling atas)
const canHover = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

// Urutan foto: semua foto dipakai merata, dan foto yang sama tidak bersebelahan
function photoIndex(i, cols) {
  const n = heroPhotos.length;
  const shift = cols % n === 0 ? Math.floor(i / cols) : 0; // cegah satu kolom berisi foto yang sama
  return (i + shift) % n;
}

// Satu galeri untuk seluruh halaman: makin ke bawah makin pudar
const pageGallery = document.querySelector(".page-gallery");
let tiles = [], base = [], peak = [], tileUrl = [], cols = 1, colW = TILE;
let pointer = null, frame = 0;

function buildGallery() {
  pageGallery.style.height = "0px";
  const H = document.documentElement.scrollHeight;
  const W = pageGallery.clientWidth;
  pageGallery.style.height = H + "px";
  cols = Math.max(1, Math.floor((W - GAP) / (TILE + GAP)));
  colW = (W - 2 * GAP - (cols - 1) * GAP) / cols;
  const rows = Math.ceil(H / (TILE + GAP));
  const frag = document.createDocumentFragment();
  tiles = []; base = []; peak = []; tileUrl = [];
  for (let i = 0; i < cols * rows; i++) {
    const y = Math.floor(i / cols) * (TILE + GAP);
    const fade = Math.max(0, 1 - y / H); // turun merata: 1 di atas -> 0 di bawah
    const tile = document.createElement("div");
    tile.className = "hero-tile";
    tileUrl[i] = `url("${heroPhotos[photoIndex(i, cols)]}?g=1")`;
    tile.style.setProperty("--tile-bg", tileUrl[i]);
    base[i] = TOP_OPACITY * fade;
    peak[i] = base[i] + (TOP_HOVER - TOP_OPACITY) * fade + .04;
    tile.style.setProperty("--o", base[i].toFixed(3));
    tiles.push(tile);
    frag.appendChild(tile);
  }
  pageGallery.replaceChildren(frag);
  dimBehindName();
}

// Foto latar di belakang nama (h1 hero) dibuat lebih redup supaya nama mudah dibaca
const NAME_OPACITY = .18;
const heroName = document.querySelector(".hero h1");
function dimBehindName() {
  if (!heroName || !tiles.length) return;
  const g = pageGallery.getBoundingClientRect();
  const h = heroName.getBoundingClientRect();
  const pr = heroName.parentElement.getBoundingClientRect();
  const top = h.top - g.top, bottom = h.bottom - g.top;
  const left = h.left - g.left, right = Math.max(h.right, pr.right) - g.left;
  for (let i = 0; i < tiles.length; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const x = GAP + c * (colW + GAP), y = GAP + r * (TILE + GAP);
    const inside = x + colW > left && x < right && y + TILE > top && y < bottom;
    const o = inside ? Math.min(nameBase(i), NAME_OPACITY) : nameBase(i);
    if (o !== base[i]) { base[i] = o; tiles[i].style.setProperty("--o", o.toFixed(3)); }
  }
}
function nameBase(i) {
  const y = Math.floor(i / cols) * (TILE + GAP);
  return TOP_OPACITY * Math.max(0, 1 - y / parseFloat(pageGallery.style.height));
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
// Foto dimuat sekali (URL sama dengan latar, jadi diambil dari cache)
const photoImgs = heroPhotos.map((src) => { const im = new Image(); im.decoding = "async"; im.src = src + "?g=1"; return im; });

// Efek "jejak": tile yang ditinggal kursor tidak langsung kecil, tapi mengecil pelan (SHRINK_MS).
const SHRINK_MS = 450;
const live = new Map(); // indeks tile -> k yang sedang tampil (0..1)
let lastT = 0;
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
        if (i >= tiles.length) continue;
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
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);
  const sx = scrollX, sy = scrollY; // posisi halaman -> posisi di layar
  for (const h of hits) {
    const im = photoImgs[photoIndex(h.i, cols)];
    if (!im.complete || !im.naturalWidth) continue;
    const s = 1 + (MAX_SCALE - 1) * h.k;
    const w = colW * s, hh = TILE * s;
    const x = h.x + (colW - w) / 2 - sx, y = h.y + (TILE - hh) / 2 - sy;
    if (x > viewW || y > viewH || x + w < 0 || y + hh < 0) continue;
    // potong foto seperti background-size: cover
    const iw = im.naturalWidth, ih = im.naturalHeight, ar = w / hh;
    let cw = iw, ch = iw / ar;
    if (ch > ih) { ch = ih; cw = ih * ar; }
    ctx.globalAlpha = base[h.i] + (peak[h.i] - base[h.i]) * h.k;
    ctx.drawImage(im, (iw - cw) / 2, (ih - ch) / 2, cw, ch, x, y, w, hh);
  }
  ctx.globalAlpha = 1;
  // terus animasi selama masih ada tile yang sedang mengecil
  if (live.size > target.size) requestMagnify(); else lastT = 0;
}
const requestMagnify = () => { if (!frame) frame = requestAnimationFrame(magnify); };

buildGallery();
if (document.fonts) document.fonts.ready.then(dimBehindName);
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
["mousemove", "scroll", "touchstart", "keydown"].forEach((ev) => window.addEventListener(ev, showNav, { passive: true }));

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
