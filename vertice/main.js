const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

function prepareReveals() {
  if (motion.matches || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("pending");
      observer.unobserve(target);
    }
  }, { threshold: 0.1 });

  for (const section of document.querySelectorAll(".reveal")) {
    if (section.getBoundingClientRect().top < window.innerHeight) continue;
    section.classList.add("pending");
    observer.observe(section);
    section.addEventListener("focusin", () => {
      section.classList.remove("pending");
      observer.unobserve(section);
    }, { once: true });
  }

  motion.addEventListener("change", ({ matches }) => {
    if (!matches) return;
    observer.disconnect();
    for (const section of document.querySelectorAll(".pending")) {
      section.classList.remove("pending");
    }
  });
}

function prepareSnow() {
  const snow = document.querySelector(".snow");
  const context = snow.getContext("2d");
  if (!context) return;

  let flakes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime = null;

  function resize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    snow.width = Math.round(width * density);
    snow.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    const count = Math.min(260, Math.max(100, Math.round(width * height / 5600)));
    flakes = Array.from({ length: count }, () => {
      const depth = Math.random() ** 2;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.8 + depth * 2.45,
        speed: 19 + depth * 34 + Math.random() * 13,
        alpha: 0.47 + depth * 0.42,
        phase: Math.random() * Math.PI * 2,
      };
    });
  }

  function draw(time) {
    const elapsed = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#f4f9ff";
    context.strokeStyle = "#465c72";
    context.lineWidth = 0.85;

    for (const flake of flakes) {
      flake.y += flake.speed * elapsed;
      flake.x += (18 + Math.sin(time / 1600 + flake.phase) * 12) * elapsed;
      if (flake.y > height + 4) flake.y = -4;
      if (flake.x > width + 4) flake.x = -4;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.globalAlpha = flake.alpha * 0.63;
      context.stroke();
      context.globalAlpha = flake.alpha;
      context.fill();
    }

    frame = window.requestAnimationFrame(draw);
  }

  function sync() {
    snow.hidden = motion.matches;

    if (!snow.hidden && !document.hidden) {
      if (!frame) frame = window.requestAnimationFrame(draw);
      return;
    }

    window.cancelAnimationFrame(frame);
    frame = 0;
    lastTime = null;
  }

  resize();
  motion.addEventListener("change", sync);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", sync);
  sync();
}

function preparePlan() {
  const dialog = document.querySelector("#trip-plan");
  const form = document.querySelector("#plan-form");
  const result = document.querySelector(".plan-result");

  for (const link of document.querySelectorAll("[data-open-plan]")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      dialog.showModal();
    });
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener("change", () => {
    result.hidden = true;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const group = form.elements.group.selectedOptions[0].textContent;
    result.textContent = `${values.get("month")} · ${group} · 7 дней. Рельеф — ${values.get("terrain").toLowerCase()}.`;
    result.hidden = false;
  });
}

preparePlan();
prepareReveals();
prepareSnow();
