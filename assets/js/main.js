// Page motion. Native scrolling; reveals use CSS transitions,
// GSAP is only used for a few scroll-linked transforms.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  // ---------- split headings into masked words ----------
  $$(".split").forEach(el => {
    let k = 0;
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "wd";
            const i = document.createElement("span"); i.style.setProperty("--k", k++); i.textContent = part;
            w.append(i); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") wrap(n);
      });
    };
    wrap(el);
  });

  // ---------- hero intro ----------
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.documentElement.classList.add("loaded");
  }));

  // ---------- nav: solid after the hero, hides while scrolling down ----------
  const nav = $("#nav");
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle("solid", y > 40);
    nav.classList.toggle("hide", y > 400 && y > lastY + 4);
    if (y < lastY - 4 || y < 400) nav.classList.remove("hide");
    lastY = y;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- reveals ----------
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".rv, .card, .split").forEach(el => io.observe(el));

  // ---------- hero name: letters drift in one by one ----------
  $$("[data-letters]").forEach(el => {
    let n = 0;
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        [...c.textContent].forEach(ch => {
          if (ch === " ") { frag.append(" "); return; }
          const s = document.createElement("span"); s.className = "lt"; s.style.setProperty("--n", n++); s.textContent = ch; frag.append(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    el.setAttribute("aria-label", el.textContent); walk(el);
  });

  // ---------- hero ring: certificates and projects orbiting, tilts with the mouse ----------
  const ring = $("#ring");
  if (ring) {
    const items = $$("figure", ring), step = 360 / items.length;
    let radius = 0;
    const place = () => {
      const w = ring.offsetWidth;
      radius = Math.round(w / 2 / Math.tan(Math.PI / items.length) + 34);
      items.forEach((f, i) => { f.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`; });
    };
    place(); addEventListener("resize", place);
    let rot = 0, tx = 0, ty = 0, mx = 0, my = 0, visible = true, last = performance.now(), boost = 0;
    addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    addEventListener("scroll", () => { boost = Math.min(boost + 1.2, 14); }, { passive: true });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(ring.parentElement);
    const spin = now => {
      requestAnimationFrame(spin);
      const dt = Math.min((now - last) / 1000, .05); last = now;
      if (!visible) return;
      mx += (tx - mx) * .05; my += (ty - my) * .05;
      boost *= .94;
      if (!reduced) rot -= (9 + boost * 3) * dt;
      ring.style.transform = `rotateX(${-8 + my * -14}deg) rotateY(${rot + mx * 30}deg)`;
    };
    requestAnimationFrame(spin);
  }

  // ---------- count-up numbers ----------
  const countIO = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    if (reduced) return;
    const el = e.target, end = +el.dataset.count, t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / 1100);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = "0"; requestAnimationFrame(step);
  }), { threshold: .6 });
  $$("[data-count]").forEach(el => countIO.observe(el));

  // ---------- project images: manual slides ----------
  $$(".stage").forEach(media => {
    const frame = $(".frame", media), imgs = $$("img", frame), pager = $(".pager", media);
    if (imgs.length) imgs[0].classList.add("on");
    if (imgs.length > 1 && pager) {
      pager.innerHTML = imgs.map((_, k) => `<button aria-label="Show image ${k + 1}"><i></i></button>`).join("");
      frame.insertAdjacentHTML("beforeend",
        '<button class="nav-arrow prev" aria-label="Previous image">←</button><button class="nav-arrow next" aria-label="Next image">→</button>');
      frame.tabIndex = 0;
      const dots = $$("i", pager);
      let i = 0;
      const show = n => {
        imgs[i].classList.remove("on"); dots[i].classList.remove("on");
        i = (n + imgs.length) % imgs.length;
        imgs[i].classList.add("on"); dots[i].classList.add("on");
      };
      show(0);
      $$("button", pager).forEach((b, k) => b.addEventListener("click", () => show(k)));
      $(".prev", frame).addEventListener("click", () => show(i - 1));
      $(".next", frame).addEventListener("click", () => show(i + 1));
      frame.addEventListener("keydown", e => {
        if (e.key === "ArrowRight") { e.preventDefault(); show(i + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); show(i - 1); }
      });
      let x0 = null;
      frame.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
      frame.addEventListener("touchend", e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
      });
    }
    if (hasGsap && !reduced) {
      gsap.fromTo(frame, { scale: .86, rotateX: 10, transformPerspective: 1600, opacity: .35 },
        { scale: 1, rotateX: 0, opacity: 1, ease: "none",
          scrollTrigger: { trigger: media, start: "top 95%", end: "top 35%", scrub: .4 } });
    }
  });

  // ---------- Sprout: the compiler's real output, typed out ----------
  const term = $("#term");
  if (term) {
    const script = [
      ["p", "$ "], ["", "cat factorial.spr\n"],
      ["k", "plant"], ["", " n: int = 5;\n"], ["k", "plant"], ["", " f: int = 1;\n"],
      ["k", "grow"], ["", " n > 1 {\n    f = f * n;\n    n = n - 1;\n}\n"], ["k", "say"], ["", " f;\n\n"],
      ["p", "$ "], ["", "python sprout.py factorial.spr\n"],
      ["c", "--- three-address code ---\n"],
      ["", "    n = 5\n    f = 1\nL1:\n    $t1 = n > 1\n    IFFALSE $t1 L2\n    $t2 = f * n\n    f = $t2\n    $t3 = n - 1\n    n = $t3\n    GOTO L1\nL2:\n    PRINT f\n"],
      ["c", "--- output ---\n"], ["o", "120\n"],
    ];
    const esc = x => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    if (reduced) term.innerHTML = script.map(([c, t]) => c ? `<span class="${c}">${esc(t)}</span>` : esc(t)).join("");
    else {
      let running = false, visible = false;
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const type = async () => {
        if (running) return; running = true;
        while (visible) {
          term.innerHTML = "";
          for (const [cls, text] of script) {
            const span = document.createElement("span");
            if (cls) span.className = cls;
            term.appendChild(span);
            const n = text.length > 60 ? 5 : 1;
            for (let k = 0; k < text.length; k += n) { span.textContent = text.slice(0, k + n); term.scrollTop = term.scrollHeight; await wait(n > 1 ? 18 : 30); }
            if (cls === "p" || text.endsWith("\n\n")) await wait(250);
          }
          term.insertAdjacentHTML("beforeend", '<span class="caret"></span>');
          term.scrollTop = term.scrollHeight;
          await wait(4500);
        }
        running = false;
      };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) type(); }, { threshold: .4 }).observe(term);
    }
  }

  // ---------- TaskFlow: a change travels through the pipeline ----------
  const pipe = $(".pipe svg");
  if (pipe) {
    const nodes = $$(".node", pipe), flows = $$(".flow", pipe), dot = $(".packet", pipe), msg = $("#pipe-msg");
    const steps = ["Running the tests…", "Building the database…", "Saving tasks…", "Packaging the app…", "Starting 2 copies…", "Serving requests…"];
    const centre = n => { const m = n.transform.baseVal[0].matrix; return { x: m.e + 70, y: m.f + 30 }; };
    let visible = false, running = false;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const move = (path, ms) => new Promise(res => {
      const len = path.getTotalLength(), t0 = performance.now();
      const f = now => {
        const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const pt = path.getPointAtLength(e * len); dot.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
        p < 1 ? requestAnimationFrame(f) : res();
      };
      requestAnimationFrame(f);
    });
    const run = async () => {
      if (running) return; running = true;
      while (visible) {
        nodes.forEach(n => n.classList.remove("on", "done"));
        msg.textContent = "Pushing a change…";
        const c0 = centre(nodes[0]); dot.setAttribute("transform", `translate(${c0.x - 70} ${c0.y})`); dot.style.opacity = 1;
        await wait(700);
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].classList.add("on"); msg.textContent = steps[i];
          await wait(900);
          nodes[i].classList.replace("on", "done");
          if (flows[i]) await move(flows[i], flows[i].getTotalLength() * 3.2);
        }
        dot.style.opacity = 0;
        msg.textContent = "Live ✓  Tested, packaged and running";
        await wait(3200);
      }
      running = false;
    };
    if (reduced) { nodes.forEach(n => n.classList.add("done")); msg.textContent = "Tested, packaged and running"; dot.style.opacity = 0; }
    else new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }, { threshold: .4 }).observe(pipe);
  }

  // ---------- recognition: stacking cards ----------
  const cards = $$(".card");
  cards.forEach(c => c.insertAdjacentHTML("beforeend", '<i class="shade" aria-hidden="true"></i>'));
  if (hasGsap && !reduced) {
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.timeline({ scrollTrigger: { trigger: next, start: "top bottom", end: () => `top ${parseFloat(getComputedStyle(next).top) || 96}px`, scrub: true, invalidateOnRefresh: true } })
        .to(card, { scale: .9 + i * .015, ease: "none" }, 0)
        .to($(".shade", card), { opacity: .6, ease: "none" }, 0);
    });
  }

  // ---------- lightbox ----------
  const lb = $("#lb"), lbImg = $("img", lb);
  const close = () => lb.classList.remove("on");
  $$("[data-full]").forEach(b => b.addEventListener("click", () => {
    lbImg.src = b.dataset.full;
    lbImg.alt = (b.closest(".card") ? $("h3", b.closest(".card")) : $("b", b))?.textContent || "Certificate";
    lb.classList.add("on");
  }));
  lb.addEventListener("click", close);
  addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  if (hasGsap) addEventListener("load", () => ScrollTrigger.refresh());
})();
