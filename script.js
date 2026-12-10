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
