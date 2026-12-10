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

const placeholderColors = ["#ddd", "#ccc", "#bbb", "#eee"];
const TILE = 48, GAP = 1;
const RADIUS = 140;     // jangkauan efek (px)
const MAX_SCALE = 2.1;  // ukuran foto tepat di bawah kursor
const canHover = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

// Urutan foto: semua foto dipakai merata, dan foto yang sama tidak bersebelahan
function photoIndex(i, cols, offset) {
  const n = heroPhotos.length;
  const shift = cols % n === 0 ? Math.floor(i / cols) : 0; // cegah satu kolom berisi foto yang sama
  return (i + shift + offset) % n;
}

// Pasang galeri dock di sebuah section. baseOpacity/maxOpacity mengatur seberapa samar fotonya.
function setupGallery(section, gallery, { baseOpacity, maxOpacity, offset = 0 }) {
  let pointer = null, frame = 0;

  function build() {
    const cols = Math.max(1, Math.floor((section.clientWidth - GAP) / (TILE + GAP)));
    const rows = Math.ceil((section.clientHeight - GAP) / (TILE + GAP)) + 1;
    gallery.innerHTML = "";
    for (let i = 0; i < cols * rows; i++) {
      const tile = document.createElement("div");
      tile.className = "hero-tile";
      tile.style.setProperty("--tile-bg", heroPhotos.length
        ? `url("${heroPhotos[photoIndex(i, cols, offset)]}")`
        : placeholderColors[i % placeholderColors.length]);
      tile.style.setProperty("--o", baseOpacity);
      gallery.appendChild(tile);
    }
  }

  function magnify() {
    frame = 0;
    gallery.querySelectorAll(".hero-tile").forEach((tile) => {
      let k = 0;
      if (pointer) {
        const r = tile.getBoundingClientRect();
        // pakai posisi asli (tanpa skala) supaya tidak "goyang"
        const s = parseFloat(tile.style.getPropertyValue("--s")) || 1;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const d = Math.hypot(pointer.x - cx, pointer.y - cy) / Math.sqrt(s);
        k = Math.max(0, 1 - d / RADIUS);
        k = k * k * (3 - 2 * k); // smoothstep, transisi lebih halus
      }
      tile.style.setProperty("--s", (1 + (MAX_SCALE - 1) * k).toFixed(3));
      tile.style.setProperty("--o", (baseOpacity + (maxOpacity - baseOpacity) * k).toFixed(3));
      tile.style.zIndex = k > 0 ? Math.round(k * 10) : "";
    });
  }
  const requestMagnify = () => { if (!frame) frame = requestAnimationFrame(magnify); };

  build();
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 200); });

  if (canHover) {
    section.addEventListener("mousemove", (e) => { pointer = { x: e.clientX, y: e.clientY }; requestMagnify(); });
    section.addEventListener("mouseleave", () => { pointer = null; requestMagnify(); });
    window.addEventListener("scroll", () => { if (pointer) requestMagnify(); }, { passive: true });
  }
}

setupGallery(document.querySelector(".hero"), document.querySelector(".hero-gallery"),
  { baseOpacity: .14, maxOpacity: .55 });
const skillsSection = document.querySelector("#skills");
setupGallery(skillsSection, skillsSection.querySelector(".hero-gallery"),
  { baseOpacity: .06, maxOpacity: .3, offset: 17 });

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
