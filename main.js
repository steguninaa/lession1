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
  window.addEventListener("resize", resize, { passive: true });
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
}

function prepareFilm() {
  if (!("IntersectionObserver" in window)) return;

  const video = document.querySelector(".travel-film video");
  let visible = false;

  function sync() {
    if (!visible || motion.matches || document.hidden) {
      video.pause();
      return;
    }

    video.play().catch(() => {
      // The poster stays visible when autoplay is unavailable.
    });
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.1;
    sync();
  }, { threshold: 0.1 }).observe(video);

  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
}

function preparePlan() {
  const form = document.querySelector("#plan-form");
  const example = document.querySelector("#plan-result");
  const title = document.querySelector("#example-title");
  const personPrice = example.querySelector("[data-person-price]");
  const weatherRefund = example.querySelector("[data-weather-refund]");
  const weatherTotal = example.querySelector("[data-weather-total]");
  const weatherPerson = example.querySelector("[data-weather-person]");
  const estimate = document.querySelector("#price");
  const total = Number(estimate.dataset.tripCost);
  const hourlyRate = Number(estimate.dataset.hourCost);
  const flightHours = Number(estimate.dataset.flightHours);
  const refundedHours = flightHours - Number(example.dataset.weatherHours);
  const refund = refundedHours * hourlyRate;
  const afterRefund = total - refund;
  const numberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  const usd = (amount) => `$${numberFormat.format(amount)}`;

  const prices = { total, double: total / 2, quad: total / 4, hour: hourlyRate, flight: flightHours * hourlyRate };
  for (const label of document.querySelectorAll("[data-trip-value]")) {
    label.textContent = usd(prices[label.dataset.tripValue]);
  }

  function renderPlan() {
    const { week, group } = form.elements;
    const guests = Number(group.value);
    const selection = `${week.selectedOptions[0].textContent} · ${group.selectedOptions[0].textContent}`;
    title.textContent = selection;
    personPrice.textContent = usd(total / guests);
    weatherRefund.textContent = usd(refund);
    weatherTotal.textContent = usd(afterRefund);
    weatherPerson.textContent = usd(afterRefund / guests);
    return selection;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    renderPlan();
    title.focus({ preventScroll: true });
  });

  form.hidden = false;
  prepareInquiry(renderPlan);
}

function prepareInquiry(renderPlan) {
  const dialog = document.querySelector("#trip-inquiry");
  if (typeof dialog.showModal !== "function") return;

  const opener = document.querySelector("#contact-manager");
  const request = document.querySelector("#inquiry-form");
  const confirmation = dialog.querySelector(".inquiry-confirmation");
  const status = document.querySelector("#inquiry-status");
  const trip = document.querySelector("#inquiry-trip");

  opener.addEventListener("click", () => {
    trip.textContent = renderPlan();
    dialog.showModal();
  });

  request.addEventListener("submit", (event) => {
    event.preventDefault();
    request.reset();
    request.hidden = true;
    confirmation.hidden = false;
    status.focus();
  });

  dialog.addEventListener("close", () => {
    request.reset();
    request.hidden = false;
    confirmation.hidden = true;
  });

  opener.parentElement.hidden = false;
}

preparePlan();
prepareReveals();
prepareSnow();
prepareFilm();
