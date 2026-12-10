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
const heroPhotos = Array.from({ length: 43 }, (_, i) =>
  `assets/gallery/foto-${String(i + 1).padStart(2, "0")}.jpg`
);

const TILE = 48, GAP = 1;
const RADIUS = 140;       // jangkauan efek (px)
const MAX_SCALE = 2.1;    // ukuran foto tepat di bawah kursor
const TOP_OPACITY = .14;  // opacity foto paling atas halaman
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
let tiles = [], base = [], peak = [], cols = 1, colW = TILE;
let pointer = null, frame = 0, active = new Set();

function buildGallery() {
  pageGallery.style.height = "0px";
  const H = document.documentElement.scrollHeight;
  const W = pageGallery.clientWidth;
  pageGallery.style.height = H + "px";
  cols = Math.max(1, Math.floor((W - GAP) / (TILE + GAP)));
  colW = (W - 2 * GAP - (cols - 1) * GAP) / cols;
  const rows = Math.ceil(H / (TILE + GAP));
  const frag = document.createDocumentFragment();
  tiles = []; base = []; peak = []; active = new Set();
  for (let i = 0; i < cols * rows; i++) {
    const y = Math.floor(i / cols) * (TILE + GAP);
    const fade = Math.pow(Math.max(0, 1 - y / H), 1.6); // 1 di atas -> 0 di bawah
    const tile = document.createElement("div");
    tile.className = "hero-tile";
    tile.style.setProperty("--tile-bg", `url("${heroPhotos[photoIndex(i, cols)]}?g=1")`);
    base[i] = TOP_OPACITY * fade;
    peak[i] = base[i] + (TOP_HOVER - TOP_OPACITY) * fade + .04;
    tile.style.setProperty("--o", base[i].toFixed(3));
    tiles.push(tile);
    frag.appendChild(tile);
  }
  pageGallery.replaceChildren(frag);
}

function setTile(i, k) {
  const t = tiles[i];
  t.style.setProperty("--s", (1 + (MAX_SCALE - 1) * k).toFixed(3));
  t.style.setProperty("--o", (base[i] + (peak[i] - base[i]) * k).toFixed(3));
  t.style.zIndex = k > 0 ? Math.round(k * 10) : "";
}

function magnify() {
  frame = 0;
  const next = new Set();
  if (pointer) {
    // posisi tile dihitung dari baris/kolom (tanpa getBoundingClientRect, jadi ringan)
    const reach = RADIUS * 1.5;
    const c0 = Math.max(0, Math.floor((pointer.x - reach) / (colW + GAP)));
    const c1 = Math.min(cols - 1, Math.floor((pointer.x + reach) / (colW + GAP)));
    const r0 = Math.max(0, Math.floor((pointer.y - reach) / (TILE + GAP)));
    const r1 = Math.floor((pointer.y + reach) / (TILE + GAP));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * cols + c;
        if (i >= tiles.length) continue;
        const cx = GAP + c * (colW + GAP) + colW / 2;
        const cy = GAP + r * (TILE + GAP) + TILE / 2;
        let k = Math.max(0, 1 - Math.hypot(pointer.x - cx, pointer.y - cy) / RADIUS);
        if (k <= 0) continue;
        k = k * k * (3 - 2 * k); // smoothstep, transisi lebih halus
        setTile(i, k);
        next.add(i);
      }
    }
  }
  active.forEach((i) => { if (!next.has(i) && tiles[i]) setTile(i, 0); });
  active = next;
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
    if (Math.abs(H - lastH) > TILE || innerWidth !== lastW) { lastH = H; lastW = innerWidth; buildGallery(); }
  }, 200);
}
window.addEventListener("resize", maybeRebuild);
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
