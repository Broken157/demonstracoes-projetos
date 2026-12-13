(() => {
  const group = document.querySelector(".thread-controls");
  const detail = document.querySelector("#fio-detalhe");
  const link = document.querySelector("#fio-destino");
  const field = document.querySelector("#campo-da-trama");
  const toggle = document.querySelector("#pausar-campo");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ctx = field.getContext("2d");
  const threads = {
    construir: ["Do requisito ao código: veja como o Palco conecta interface, backend e banco.", "Seguir para o Palco", "#palco", 0],
    automatizar: ["Explore a rede de agentes do PAI e veja onde uma tarefa passa por ferramentas ou aprovação.", "Seguir para o PAI", "#pai", 1],
    criar: ["A LightNovel está em preparação. A experiência pública chega quando houver capítulos suficientes para compartilhar.", "Ver o status da LightNovel", "#lightnovel", 2]
  };
  let mode = 0, paused = motion.matches, width = 0, height = 0, frame = 0, last = 0, time = 0, scene = 0;
  let wave = null, destination = null;
  const marks = Array.from({ length: 31 }, (_, i) => ({
    x: (i * 19 % 71) / 71, y: (i * 31 % 89) / 89, phase: i * .63, speed: .7 + (i % 5) * .21
  }));
  const colors = [[255, 159, 101], [255, 174, 114], [253, 194, 148]];

  function updateThread(button, point) {
    const [copy, label, href, index] = threads[button.dataset.thread];
    mode = index;
    group.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    detail.textContent = copy;
    link.textContent = label;
    link.href = href;
    document.querySelector("#trama-3d").dispatchEvent(new CustomEvent("trama:selecionar", { detail: { index, point } }));
    if (ctx) draw(time);
  }
  group.addEventListener("click", event => {
    const button = event.target.closest("[data-thread]");
    if (button) updateThread(button);
  });
  group.addEventListener("trama:puxado", event => updateThread(event.target, event.detail.point));
  group.hidden = false;
  if (!ctx) return;

  function arrive() {
    if (destination?.isConnected && !destination.hidden) {
      destination.dataset.threadArrival = paused || motion.matches ? "estatico" : "aceso";
    }
    wave = null;
  }

  function drawPulse(t, color) {
    if (!wave) return;
    if (destination.hidden) { wave = null; return; }
    const anchor = destination.querySelector(".project-heading").getBoundingClientRect();
    if (anchor.bottom < 0 || anchor.top > height) {
      if (t - wave.queuedAt > 1.6) arrive();
      return;
    }
    wave.startTime ??= t;
    const elapsed = Math.min(1, (t - wave.startTime) / .8);
    const pageX = anchor.left - 9;
    const pageY = Math.max(28, Math.min(height - 28, anchor.top + anchor.height * .56));
    const source = wave.source?.getBoundingClientRect();
    const startX = source ? Math.min(source.left + source.width * .46, pageX - 28) : pageX - Math.min(width * .25, 235);
    const startY = source ? Math.max(20, Math.min(height - 20, source.top + source.height * .5)) : Math.min(height - 20, pageY + 88);
    const span = pageX - startX;
    const bend = Math.min(86, Math.max(35, Math.abs(span) * .33));
    const point = u => {
      const v = 1 - u;
      return [
        v ** 3 * startX + 3 * v * v * u * (startX + span * .64) + 3 * v * u * u * (pageX - span * .24) + u ** 3 * pageX,
        v ** 3 * startY + 3 * v * v * u * (startY - bend) + 3 * v * u * u * (pageY + bend) + u ** 3 * pageY
      ];
    };
    const progress = 1 - (1 - elapsed) ** 1.55;
    const tail = Math.max(0, progress - .32);
    const [headX, headY] = point(progress);
    const [tailX, tailY] = point(tail);
    const glow = ctx.createLinearGradient(tailX, tailY, headX, headY);
    glow.addColorStop(0, "transparent");
    glow.addColorStop(.6, color + ".44)");
    glow.addColorStop(1, color + ".97)");
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    for (let segment = 1; segment <= 16; segment++) {
      ctx.lineTo(...point(tail + (progress - tail) * segment / 16));
    }
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.strokeStyle = glow;
    ctx.shadowColor = color + ".88)";
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(headX, headY, 2.65, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe1c8";
    ctx.fill();
    ctx.shadowBlur = 0;
    if (elapsed === 1) arrive();
  }

  function draw(t) {
    ctx.clearRect(0, 0, width, height);
    const [r, g, b] = colors[mode];
    const color = "rgba(" + r + "," + g + "," + b + ",";
    const t1 = paused ? 0 : t;
    const rise = (scene % 3) * .05;
    for (let band = 0; band < 5; band++) {
      const baseline = height * (.16 + band * .18 + rise);
      const depth = band > 2 ? 1.15 : .68;
      ctx.beginPath();
      for (let x = 0; x <= width + 16; x += 16) {
        const y = baseline + Math.sin(x * .0065 + band * .85 + t1 * .22 * depth) * height * .045
          + Math.cos(x * .010 + band * .9 - t1 * .15) * height * .023;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const fade = ctx.createLinearGradient(0, 0, width, 0);
      fade.addColorStop(0, "transparent");
      fade.addColorStop(.42, color + ".065)");
      fade.addColorStop(.76, color + (.15 * depth) + ")");
      ctx.strokeStyle = fade;
      ctx.lineWidth = depth;
      ctx.stroke();
    }
    for (const mark of marks) {
      const x = ((mark.x + t1 * mark.speed * .011) % 1) * width;
      const y = (mark.y + Math.sin(t1 * .25 + mark.phase) * .037) * height;
      ctx.fillStyle = color + (.13 + ((Math.sin(t1 * .25 + mark.phase) + 1) * .1)) + ")";
      ctx.beginPath();
      ctx.arc(x, y, mark.speed, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!paused && !motion.matches) drawPulse(t, color);
  }

  document.addEventListener("portfolio:projeto", event => {
    const { project, source } = event.detail;
    if (destination) delete destination.dataset.threadArrival;
    destination = project;
    if (paused || motion.matches) {
      arrive();
    } else {
      wave = { source, queuedAt: time };
    }
  });
  function step(now) {
    frame = 0;
    if (paused || document.hidden) return;
    if (!last || now - last >= 30) {
      time += last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      draw(time);
    }
    frame = requestAnimationFrame(step);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.textContent = paused ? "Ativar movimento de fundo" : "Pausar movimento de fundo";
    if (paused && wave) arrive();
    draw(time);
    if (!paused && !document.hidden) frame = requestAnimationFrame(step);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = field.clientWidth;
    height = field.clientHeight;
    field.width = Math.round(width * ratio);
    field.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(time);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) { scene = Number(entry.target.dataset.scene); draw(time); }
    }
  }, { rootMargin: "-28% 0px -34% 0px" });
  document.querySelectorAll("[data-scene]").forEach(el => observer.observe(el));
  toggle.addEventListener("click", () => { paused = !paused; sync(); });
  motion.addEventListener("change", () => { paused = motion.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  new ResizeObserver(resize).observe(field);
  toggle.hidden = false;
  resize();
  sync();
})();
