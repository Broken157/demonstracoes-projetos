(() => {
  const canvas = document.querySelector("#trama-3d");
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  const controls = document.querySelector(".scene-controls");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const neutral = { pitch: -.31, yaw: .16 };
  const view = { ...neutral };
  const target = { ...neutral };
  const strands = 48;
  const steps = 168;
  const levels = 12;
  const tau = 2 * Math.PI;
  const coordinates = new Float32Array(strands * steps * 3);
  const projected = new Float32Array(coordinates.length);
  const buckets = Array.from({ length: levels }, () => []);
  let spectrum = 0;
  const tones = [[78,33],[94,53],[115,66]];
  const colors = tones.map(([green,blue]) => Array.from({ length: levels }, (_, index) => {
    const light = index / (levels - 1);
    return `rgba(255, ${Math.round(green + light * 106)}, ${Math.round(blue + light * 104)}, ${.18 + light * .72})`;
  }));
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animation = 0;
  let drag = null;

  for (let column = 0; column < steps; column += 1) {
    const t = column * tau / steps;
    const c2 = Math.cos(2 * t);
    const s2 = Math.sin(2 * t);
    const c3 = Math.cos(3 * t);
    const s3 = Math.sin(3 * t);
    const ring = 1.68 + .71 * c3;
    const dx = -2.13 * s3 * c2 - 2 * ring * s2;
    const dy = -2.13 * s3 * s2 + 2 * ring * c2;
    const dz = 2.85 * c3;
    const tangentLength = Math.hypot(dx, dy, dz);
    const sideLength = Math.hypot(dx, dy);
    const nx = dy / sideLength;
    const ny = -dx / sideLength;
    const bx = -dz * ny / tangentLength;
    const by = dz * nx / tangentLength;
    const bz = (dx * ny - dy * nx) / tangentLength;

    for (let row = 0; row < strands; row += 1) {
      const angle = row * tau / strands + t * 2;
      const wide = .52 * Math.cos(angle);
      const thin = .30 * Math.sin(angle);
      const i = (row * steps + column) * 3;
      coordinates[i] = ring * c2 + wide * nx + thin * bx;
      coordinates[i + 1] = ring * s2 + wide * ny + thin * by;
      coordinates[i + 2] = .95 * s3 + thin * bz;
    }
  }

  function segment(bucket, a, b) {
    bucket.push(projected[a], projected[a + 1], projected[b], projected[b + 1]);
  }

  function draw() {
    if (!width || !height) return;
    const cx = Math.cos(view.pitch);
    const sx = Math.sin(view.pitch);
    const cy = Math.cos(view.yaw);
    const sy = Math.sin(view.yaw);
    const zoom = Math.min(width, height) * .152;
    const camera = 8.4;
    for (let i = 0; i < coordinates.length; i += 3) {
      const x = coordinates[i];
      const y = coordinates[i + 1];
      const z = coordinates[i + 2];
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y1 = y * cx - z1 * sx;
      const depth = y * sx + z1 * cx;
      const scale = zoom * camera / (camera - depth);
      projected[i] = width / 2 + x1 * scale;
      projected[i + 1] = height / 2 + y1 * scale;
      projected[i + 2] = depth;
    }

    for (const bucket of buckets) bucket.length = 0;
    for (let row = 0; row < strands; row += 1) {
      const rowStart = row * steps;
      const nextRow = (row + 1) % strands * steps;
      const edgeLight = .23 * Math.pow(Math.cos(row * tau / strands), 8);
      for (let column = 0; column < steps; column += 1) {
        const a = (rowStart + column) * 3;
        const b = (rowStart + (column + 1) % steps) * 3;
        const luminance = .54 + .24 * projected[a + 2] + edgeLight;
        const index = Math.min(levels - 1, Math.max(0, Math.round(luminance * (levels - 1))));
        segment(buckets[index], a, b);
        if (column % 6 === 0) segment(buckets[Math.max(0, index - 3)], a, (nextRow + column) * 3);
      }
    }

    context.clearRect(0, 0, width, height);
    context.lineCap = "round";
    context.lineWidth = .76;
    buckets.forEach((bucket, index) => {
      context.beginPath();
      for (let i = 0; i < bucket.length; i += 4) {
        context.moveTo(bucket[i], bucket[i + 1]);
        context.lineTo(bucket[i + 2], bucket[i + 3]);
      }
      context.strokeStyle = colors[spectrum][index];
      context.shadowColor = 'rgba(248, 122, 51, .44)';
      context.shadowBlur = index >= levels - 2 ? 7 : 0;
      context.stroke();
    });
  }

  function tick() {
    animation = 0;
    const pitch = target.pitch - view.pitch;
    const yaw = target.yaw - view.yaw;
    if (Math.abs(pitch) + Math.abs(yaw) < .004 || reducedMotion.matches) {
      Object.assign(view, target);
      draw();
      return;
    }
    view.pitch += pitch * .29;
    view.yaw += yaw * .29;
    draw();
    animation = requestAnimationFrame(tick);
  }

  function renderSoon() {
    if (!animation) animation = requestAnimationFrame(tick);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    renderSoon();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.classList.add("is-dragging");
  });

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    target.yaw += (event.clientX - drag.x) * .012;
    target.pitch += (event.clientY - drag.y) * .012;
    drag.x = event.clientX;
    drag.y = event.clientY;
    renderSoon();
  });

  canvas.addEventListener("lostpointercapture", (event) => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    canvas.classList.remove("is-dragging");
  });

  controls.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-turn]");
    if (!button) return;
    if (button.dataset.turn === "reset") {
      view.yaw = neutral.yaw + (view.yaw - neutral.yaw) % tau;
      view.pitch = neutral.pitch + (view.pitch - neutral.pitch) % tau;
      Object.assign(target, neutral);
    } else {
      target.yaw += Number(button.dataset.turn) * .55;
    }
    renderSoon();
  });

  canvas.addEventListener("trama:selecionar", (event) => {
    spectrum = event.detail;
    target.yaw = neutral.yaw + spectrum * .74;
    target.pitch = neutral.pitch + spectrum * .21;
    renderSoon();
  });
  new ResizeObserver(resize).observe(canvas);
  canvas.classList.add("is-rendering");
  controls.hidden = false;
  resize();
})();
