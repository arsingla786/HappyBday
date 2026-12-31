(() => {
  const modal = document.getElementById("letterModal");
  const stage = document.getElementById("envelopeStage");
  const card = document.getElementById("letterCard");
  const box = document.querySelector("#mailboxBtn .mailbox-svg");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let timers = [];
  let extras = [];

  // Wrap each word so the letter can "write itself"
  let n = 0;
  card.querySelectorAll(".letter-heading, .letter-body, .letter-sign").forEach((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part.trim()) return frag.append(part);
        const s = document.createElement("span");
        s.className = "fx-w";
        s.style.setProperty("--i", n++);
        s.textContent = part;
        frag.append(s);
      });
      node.replaceWith(frag);
    });
  });

  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  function add(cls, html = "") {
    const el = document.createElement("div");
    el.className = cls;
    el.innerHTML = html;
    el.setAttribute("aria-hidden", "true");
    modal.appendChild(el);
    extras.push(el);
    return el;
  }

  function reset() {
    timers.forEach(clearTimeout);
    extras.forEach((el) => el.remove());
    timers = [];
    extras = [];
    stage.classList.remove("fx-show", "fx-all");
  }

  function fling(x, y, dx, dy, ms, char) {
    const p = add("fx-bit");
    p.textContent = char;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.animate(
      [
        { transform: "translate(-50%, -50%) scale(.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.3)`, opacity: 0 }
      ],
      { duration: ms, easing: "cubic-bezier(.15,.7,.3,1)", fill: "forwards" }
    );
    later(ms, () => p.remove());
  }

  function play() {
    reset();
    if (calm.matches) {
      stage.classList.add("fx-show", "fx-all");
      return;
    }
    const env = add("fx-env", '<i class="fx-back"></i><i class="fx-paper"></i><i class="fx-front"></i><i class="fx-flap"></i><i class="fx-seal">💖</i>');
    const r = box.getBoundingClientRect();
    const dx = r.left + r.width * 0.4 - window.innerWidth / 2;
    const dy = r.top + r.height * 0.45 - window.innerHeight / 2;

    // Fly out of the mailbox, spin, land in the middle
    env.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(.15) rotate(-30deg) rotateY(0deg)` },
        { transform: `translate(${dx * 0.35}px, -150px) scale(.75) rotate(14deg) rotateY(200deg)`, offset: 0.55 },
        { transform: "translate(0, 12px) scale(1.08) rotate(-4deg) rotateY(360deg)", offset: 0.86 },
        { transform: "translate(0, 0) scale(1) rotate(0deg) rotateY(360deg)" }
      ],
      { duration: 1000, easing: "ease-in-out" }
    );
    for (let t = 60; t < 900; t += 55) {
      later(t, () => {
        const b = env.getBoundingClientRect();
        fling(b.left + b.width / 2, b.top + b.height / 2, (Math.random() - 0.5) * 60, 20 + Math.random() * 50, 700, "✨");
      });
    }

    later(1100, () => env.classList.add("unseal"));
    later(1400, () => env.classList.add("open"));
    later(1850, () => env.classList.add("slide"));
    later(2400, () => {
      env.classList.add("drop");
      add("fx-rays");
      add("fx-flash");
      stage.classList.add("fx-show");
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const d = 150 + Math.random() * 150;
        fling(window.innerWidth / 2, window.innerHeight / 2, Math.cos(a) * d, Math.sin(a) * d, 1300, ["💗", "✨", "🌸", "💖"][i % 4]);
      }
    });
  }

  // Tap the letter to show all the text at once
  card.addEventListener("click", () => stage.classList.add("fx-all"));

  new MutationObserver(() => (modal.hidden ? reset() : play()))
    .observe(modal, { attributes: true, attributeFilter: ["hidden"] });
})();