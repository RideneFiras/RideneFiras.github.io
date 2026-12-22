/* firasridene.tech. The content is already in the HTML (scripts/prerender.js writes it
   from data/*.json), so this file only adds behaviour. */

const $ = (sel) => document.querySelector(sel);

function initTheme() {
  const btns = [...document.querySelectorAll(".theme-btn")];
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (t) => {
    document.documentElement.dataset.theme = t;
    if (meta) meta.content = t === "dark" ? "#0f1014" : "#f5f4ef";
    btns.forEach((b) => b.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode"));
  };
  /* light by default; only an explicit choice switches to dark */
  apply(localStorage.getItem("theme") === "dark" ? "dark" : "light");
  btns.forEach((b) =>
    b.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode */ }
      apply(next);
    })
  );
}

function initCopyEmail() {
  const btn = $("#copyEmail");
  if (!btn) return;
  const original = btn.innerHTML;
  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("firas.ridene@outlook.com");
      btn.innerHTML = check;
      btn.setAttribute("aria-label", "Email address copied");
      setTimeout(() => {
        btn.innerHTML = original;
        btn.setAttribute("aria-label", "Copy email address");
      }, 1500);
    } catch (err) {
      console.error(err);
    }
  });
}

function initContactForm() {
  const form = $("#contactForm");
  if (!form) return;
  const status = $("#cfStatus");
  const btn = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (form.botcheck.checked) return; /* honeypot tripped, silently drop */

    btn.disabled = true;
    status.textContent = "Sending…";
    status.className = "contact-form-status";

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form).entries())),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Send failed");
      status.textContent = "Message sent — thanks, I'll get back to you soon.";
      status.className = "contact-form-status ok";
      form.reset();
    } catch (err) {
      console.error(err);
      status.textContent = "Couldn't send — try again or email me directly.";
      status.className = "contact-form-status err";
    } finally {
      btn.disabled = false;
    }
  });
}

function initNav() {
  const links = [...document.querySelectorAll(".bar-nav a")];
  const sections = [...new Set(links.map((a) => $(a.getAttribute("href"))).filter(Boolean))];
  const navIO = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting)
          links.forEach((a) => a.setAttribute("aria-current", a.getAttribute("href") === `#${en.target.id}`));
      }),
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((s) => navIO.observe(s));
}

/* a link to a project, like /#tt-assistant, opens its row */
function openFromHash() {
  let el = null;
  try { el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* malformed hash */ }
  if (el && el.matches("details.row")) { el.open = true; el.scrollIntoView(); }
}

initTheme();
initBooking();
initCopyEmail();
initContactForm();
initNav();
openFromHash();
window.addEventListener("hashchange", openFromHash);
$("#year").textContent = new Date().getFullYear();
