import { button, element } from '../project-kit.mjs';

const destinations = [
  {
    id: 'palco', name: 'Portal de Pedra', project: 'Palco', x: -2.7, z: 1.18, yaw: -.26,
    intro: 'Um arco marca o ponto de partida. O caminho passa entre os pilares e segue para o centro do Vale.',
    spots: [
      { name: 'Filamento do portal', x: -.62, y: 1.46, z: .3, detail: 'Um fio luminoso sobe pelo batente e atravessa o arco. É o primeiro trecho do caminho que liga os três pontos.' },
      { name: 'Degraus de pedra', x: .75, y: .16, z: 1.02, detail: 'As pedras se abrem em degraus do lado do caminho. Vistos de perto, eles levam da trilha ao interior do portal.' }
    ]
  },
  {
    id: 'pai', name: 'Torre de Sinais', project: 'PAI', x: -.03, z: -1.12, yaw: .64,
    intro: 'A torre ocupa um platô acima da trilha. Três anéis de cobre marcam alturas diferentes.',
    spots: [
      { name: 'Anéis de cobre', x: .34, y: 1.63, z: .17, detail: 'Os anéis captam luz em ângulos diferentes. Ao girar a vista, dá para ver a divisão entre os níveis da torre.' },
      { name: 'Base da torre', x: -.77, y: .26, z: .61, detail: 'O fio chega ao degrau inferior e sobe pela lateral da torre. É onde o caminho do portal encontra a descida para o mirante.' }
    ]
  },
  {
    id: 'lightnovel', name: 'Mirante dos Fios', project: 'LightNovel', x: 2.68, z: .95, yaw: .18,
    intro: 'No fim da trilha, uma lanterna ilumina a borda do mirante. Dali, ainda se vê a torre do outro lado.',
    spots: [
      { name: 'Lanterna do mirante', x: .57, y: 1.45, z: .23, detail: 'A luz é pequena e quente. Ela marca a saída da trilha e aponta para a lanterna interativa da LightNovel.' },
      { name: 'Fio no parapeito', x: -.91, y: .73, z: -.3, detail: 'Um filamento acompanha a pedra até o limite do mirante. Na vista geral, ele se junta ao traçado de cobre do Vale.' }
    ]
  }
];

const home = { x: 0, z: 0, y: .25, yaw: -.28, pitch: .58, zoom: 1 };
const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function heightAt(x, z) {
  const ridge = Math.max(0, Math.abs(x) - 2);
  return .22 * Math.sin(x * 1.5 + z * 1.3) + .13 * Math.cos(z * 2.2 - x)
    + ridge * (.2 + .12 * Math.sin(z + .3));
}

function makeScene() {
  const terrain = [];
  const objects = [];
  const columns = 23;
  const rows = 18;
  const grid = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns / (columns - 1) - .5) * 9.5;
    const z = (Math.floor(index / columns) / (rows - 1) - .5) * 6.8;
    return [x, heightAt(x, z), z];
  });
  function patch(target, points, color, edge = '#945e5248', light = false) {
    target.push({ points, color, edge, light });
  }
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < columns; col++) {
      const i = row * columns + col;
      for (const indices of [[i, i - 1, i - columns], [i - 1, i - columns - 1, i - columns]]) {
        const points = indices.map(index => grid[index]);
        const rise = points[0][1] - points[1][1];
        patch(terrain, points, rise > .06 ? '#3a2832' : rise < -.06 ? '#211e2a' : '#2d2530');
      }
    }
  }

  const stone = ['#45333e', '#352a37', '#302632', '#503844', '#765044'];
  const bronze = ['#a15b44', '#774739', '#623933', '#b87852', '#df9b65'];
  const ember = ['#eea362', '#ca774d', '#be6648', '#ffd18d', '#ffe1a9'];

  function block(x, z, y, width, depth, height, material = stone, taper = 1, light = false) {
    const loop = (elevation, scale) => [
      [x - width * scale / 2, elevation, z - depth * scale / 2],
      [x + width * scale / 2, elevation, z - depth * scale / 2],
      [x + width * scale / 2, elevation, z + depth * scale / 2],
      [x - width * scale / 2, elevation, z + depth * scale / 2]
    ];
    const base = loop(y, 1);
    const top = loop(y + height, taper);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      patch(objects, [base[i], base[j], top[j], top[i]], material[i], '#eab08a4b', light);
    }
    patch(objects, top, material[4], '#eab08a4b', light);
  }

  const portal = destinations[0], tower = destinations[1], lookout = destinations[2];
  const baseOf = spot => heightAt(spot.x, spot.z) + .035;
  let { x, z } = portal;
  let y = baseOf(portal);
  block(x, z + .17, y - .14, 1.82, 1.48, .22);
  block(x, z + .83, y - .16, 1.43, .42, .14);
  block(x, z + 1.1, y - .19, 1.66, .25, .1);
  for (const dx of [-.57, .57]) {
    block(x + dx, z, y, .36, .59, 1.7, stone, .89);
    block(x + dx, z + .292, y + .07, .055, .04, 1.52, ember, 1, true);
  }
  block(x, z, y + 1.58, 1.66, .58, .27, stone, .91);
  block(x, z, y + 1.85, 1.47, .46, .16, bronze, .91);
  block(x, z + .294, y + 1.54, 1.23, .031, .055, ember, 1, true);

  ({ x, z } = tower);
  y = baseOf(tower);
  block(x, z, y - .11, 1.63, 1.55, .27);
  block(x, z, y + .09, 1.16, 1.06, .26, stone, .89);
  block(x, z, y + .32, .72, .72, 1.52, stone, .71);
  for (const [i, level] of [.58, 1.05, 1.52].entries()) {
    block(x, z, y + level, .85 - i * .09, .85 - i * .09, .075, bronze, .98);
  }
  block(x, z, y + 1.8, .53, .53, .15, bronze, .94);
  block(x, z, y + 1.95, .23, .23, .38, ember, .28, true);

  ({ x, z } = lookout);
  y = baseOf(lookout);
  block(x, z, y - .14, 1.85, 1.52, .29);
  block(x, z - .62, y + .13, 1.72, .25, .57, stone, .95);
  block(x - .8, z + .05, y + .13, .24, 1.18, .52, stone, .94);
  block(x, z - .59, y + .69, 1.61, .07, .042, ember, 1, true);
  block(x + .56, z + .27, y + .13, .13, .13, 1.07, bronze, .84);
  block(x + .56, z + .27, y + 1.19, .27, .27, .29, ember, .92, true);
  block(x + .56, z + .27, y + 1.48, .34, .34, .18, bronze, .25);

  for (const [index, [rx, rz]] of [[-4, -.75], [-3.2, -1.41], [-2.2, -.63], [-1.45, 2.5], [1.48, -2.24], [3.8, -.95], [3.66, 2.6], [.77, 2.28], [-4, 1.86], [3.55, -.22]].entries()) {
    const size = .2 + index % 4 * .08;
    block(rx, rz, heightAt(rx, rz) - .07, size, size * .84, size * .95, stone, .47);
  }

  const trail = [
    [-3.35, 2.33], [-2.73, 2.03], [-2.55, 1.62], [-2.18, 1.25], [-1.71, .71], [-1.33, .24],
    [-.79, -.13], [-.43, -.63], [-.11, -.69], [.42, -.47], [1.11, -.27], [1.64, .25], [2.18, .57], [2.55, .98]
  ];
  return { terrain, objects, trail: trail.map(([x, z]) => [x, heightAt(x, z) + .055, z]) };
}

export function mountVale(root) {
  const stage = element('div', '', 'vale-cena');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Vale da Trama em três dimensões');
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const viewLabel = element('span', 'Vista geral', 'vale-vista');
  viewLabel.setAttribute('aria-hidden', 'true');
  const sceneNote = element('p', '', 'vale-cena-nota');
  sceneNote.setAttribute('aria-hidden', 'true');
  sceneNote.hidden = true;
  stage.append(canvas, viewLabel, sceneNote);
  const context = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const instruction = element('p', 'Toque em um destino para se aproximar. Arraste a paisagem para girar a câmera.', 'vale-instrucao');
  const controls = element('div', '', 'vale-controles');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Controles da câmera');
  const map = element('div', '', 'vale-destinos');
  map.setAttribute('role', 'group');
  map.setAttribute('aria-label', 'Destinos no Vale');
  const reader = element('div', '', 'vale-detalhe');
  const name = element('strong', 'Visite um ponto do Vale');
  const description = element('p', 'O fio de cobre liga o portal, a torre e o mirante.');
  description.setAttribute('role', 'status');
  const link = element('a', '', 'vale-link');
  link.dataset.irFicha = '';
  link.hidden = true;
  reader.append(name, description, link);
  root.append(instruction, stage, map, controls, reader);

  let camera = { ...home };
  let flight;
  let frame = 0;
  let width = 0, height = 0;
  let selection = -1;
  let activeDetail = -1;
  let drag;
  const world = context ? makeScene() : null;
  const pins = destinations.map((dest, i) => button(dest.name, () => visit(i, true), 'vale-ponto'));
  const tabs = destinations.map((dest, i) => button(dest.name, () => visit(i), 'vale-destino'));
  const notes = Array.from({ length: 2 }, (_, i) => button('', () => reveal(i), 'vale-ponto vale-ponto-detalhe'));
  const back = button('Voltar à vista geral', () => overview(true), 'vale-voltar');
  back.hidden = true;
  notes.forEach(note => { note.hidden = true; });
  stage.append(...pins, ...notes);
  map.append(...tabs);
  controls.append(button('Girar à esquerda', () => rotate(-.36)), button('Girar à direita', () => rotate(.36)), back);

  function routeButtons(index) {
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    pins.forEach(pin => { pin.hidden = Boolean(context) || index >= 0; });
  }

  function settleCamera() {
    const visible = selection >= 0 ? notes : pins;
    visible.forEach(control => { control.hidden = false; });
  }

  function reveal(index) {
    const dest = destinations[selection];
    if (!dest) return;
    activeDetail = index;
    notes.forEach((note, i) => note.setAttribute('aria-pressed', String(i === index)));
    const { name: title, detail } = dest.spots[index];
    name.textContent = title;
    description.textContent = detail;
    sceneNote.textContent = detail.split('. ')[0].replace(/\.$/, '') + '.';
    sceneNote.hidden = false;
    schedule();
  }

  function visit(index, fromPin = false) {
    const dest = destinations[index];
    selection = index;
    activeDetail = -1;
    sceneNote.hidden = true;
    stage.dataset.view = 'detalhe';
    viewLabel.textContent = dest.name;
    if (fromPin) tabs[index].focus({ preventScroll: true });
    routeButtons(index);
    back.hidden = false;
    name.textContent = dest.name;
    description.textContent = dest.intro;
    link.hidden = false;
    link.href = '#' + dest.id;
    link.textContent = 'Ir para ' + dest.project;
    notes.forEach((note, i) => {
      note.textContent = dest.spots[i].name;
      note.setAttribute('aria-pressed', 'false');
      note.hidden = Boolean(context) && !reduced.matches;
    });
    moveCamera({
      x: dest.x, z: dest.z, y: heightAt(dest.x, dest.z) + .78,
      yaw: dest.yaw, pitch: .30, zoom: 2.2
    });
  }

  function overview(focus = false) {
    const previous = selection;
    if (focus && previous >= 0) tabs[previous].focus({ preventScroll: true });
    selection = -1;
    activeDetail = -1;
    sceneNote.hidden = true;
    stage.dataset.view = 'geral';
    viewLabel.textContent = 'Vista geral';
    routeButtons(-1);
    notes.forEach(note => { note.hidden = true; });
    back.hidden = true;
    name.textContent = 'Visite um ponto do Vale';
    description.textContent = 'O fio de cobre liga o portal, a torre e o mirante.';
    link.hidden = true;
    moveCamera(home, previous >= 0);
  }

  function schedule() {
    if (context && !frame) frame = requestAnimationFrame(render);
  }

  function moveCamera(next, animate = true) {
    if (!context || !animate || reduced.matches) {
      camera = { ...next };
      flight = null;
      settleCamera();
      schedule();
      return;
    }
    const angle = Math.atan2(Math.sin(next.yaw - camera.yaw), Math.cos(next.yaw - camera.yaw));
    flight = { from: { ...camera }, to: { ...next, yaw: camera.yaw + angle }, start: performance.now() };
    schedule();
  }

  function rotate(delta) {
    camera.yaw += delta;
    if (flight) {
      flight.from.yaw += delta;
      flight.to.yaw += delta;
    }
    schedule();
  }

  function render(now) {
    frame = 0;
    if (flight) {
      const progress = clamp((now - flight.start) / 760, 0, 1);
      const amount = 1 - (1 - progress) ** 3;
      for (const key of Object.keys(camera)) {
        camera[key] = flight.from[key] + (flight.to[key] - flight.from[key]) * amount;
      }
      if (progress === 1) {
        flight = null;
        settleCamera();
      }
    }
    draw();
    if (flight) schedule();
  }

  function draw() {
    if (!width || !height) return;
    const cos = Math.cos(camera.yaw), sin = Math.sin(camera.yaw);
    const pitchCos = Math.cos(camera.pitch), pitchSin = Math.sin(camera.pitch);
    const scale = Math.min(width / 10.9, height / 6.8) * camera.zoom;
    function project([x, y, z]) {
      const dx = x - camera.x;
      const dz = z - camera.z;
      const rx = dx * cos - dz * sin;
      const depth = dx * sin + dz * cos;
      const dy = y - camera.y;
      const factor = 13 / (13 - depth * .62);
      return { x: width * .5 + rx * scale * factor, y: height * .54 + (depth * pitchSin - dy * pitchCos) * scale * factor, depth };
    }

    function drawFaces(faces) {
      const projected = faces.map(face => {
        const path = face.points.map(project);
        return { ...face, path, depth: path.reduce((sum, point) => sum + point.depth, 0) / path.length };
      }).sort((a, b) => a.depth - b.depth);

      for (const face of projected) {
        context.beginPath();
        face.path.forEach((vertex, i) => i ? context.lineTo(vertex.x, vertex.y) : context.moveTo(vertex.x, vertex.y));
        context.closePath();
        context.fillStyle = face.color;
        context.strokeStyle = face.edge;
        context.lineWidth = .6;
        if (face.light && camera.zoom > 1.35) {
          context.shadowColor = '#ff9a58';
          context.shadowBlur = 12;
        }
        context.fill();
        context.shadowBlur = 0;
        context.stroke();
      }
    }
    context.clearRect(0, 0, width, height);
    drawFaces(world.terrain);
    context.beginPath();
    world.trail.map(project).forEach((vertex, i) => i ? context.lineTo(vertex.x, vertex.y) : context.moveTo(vertex.x, vertex.y));
    context.strokeStyle = '#ffbb83';
    context.shadowColor = '#fa7b44';
    context.shadowBlur = 11;
    context.lineWidth = 1.55;
    context.stroke();
    context.shadowBlur = 0;
    drawFaces(world.objects);

    const dest = destinations[selection];
    const anchors = dest ? dest.spots.map(spot => ({
      ground: project([dest.x + spot.x, heightAt(dest.x, dest.z) + spot.y, dest.z + spot.z]),
      top: project([dest.x + spot.x, heightAt(dest.x, dest.z) + spot.y + .52, dest.z + spot.z])
    })) : destinations.map(item => ({
      ground: project([item.x, heightAt(item.x, item.z) + .4, item.z]),
      top: project([item.x, heightAt(item.x, item.z) + 2.6, item.z])
    }));
    const buttons = dest ? notes : pins;
    const labels = [];
    const noteSpace = sceneNote.hidden ? 0 : sceneNote.offsetHeight + 16;
    for (const [i, { ground, top }] of anchors.entries()) {
      const control = buttons[i];
      if (control.hidden) continue;
      const halfWidth = control.offsetWidth / 2 + 7;
      const halfHeight = control.offsetHeight / 2 + 7;
      const x = clamp(top.x, halfWidth, width - halfWidth);
      const verticalLimit = height - halfHeight - noteSpace;
      const nearY = clamp(top.y, halfHeight, verticalLimit);
      const options = [nearY, halfHeight, verticalLimit,
        ...labels.flatMap(label => [
          label.y - label.halfHeight - halfHeight - 1,
          label.y + label.halfHeight + halfHeight + 1
        ])
      ].sort((a, b) => Math.abs(a - nearY) - Math.abs(b - nearY));
      const y = options.find(value => value >= halfHeight && value <= verticalLimit &&
        labels.every(label => Math.abs(label.x - x) >= label.halfWidth + halfWidth ||
          Math.abs(label.y - value) >= label.halfHeight + halfHeight)) ?? nearY;
      labels.push({ x, y, halfWidth, halfHeight });
      context.beginPath();
      context.moveTo(ground.x, ground.y);
      context.lineTo(x, y);
      context.strokeStyle = activeDetail === i ? '#ffe1be' : '#dc9979';
      context.lineWidth = 1.15;
      context.stroke();
      context.beginPath();
      context.arc(ground.x, ground.y, 2.35, 0, TAU);
      context.fillStyle = '#ffd8a8';
      context.fill();
      if (activeDetail === i) {
        context.beginPath();
        context.arc(ground.x, ground.y, 8, 0, TAU);
        context.lineWidth = 1.3;
        context.shadowColor = '#ffab74';
        context.shadowBlur = 9;
        context.stroke();
        context.shadowBlur = 0;
      }
      control.style.setProperty('--map-x', x + 'px');
      control.style.setProperty('--map-y', y + 'px');
    }
  }

  if (context) {
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.id) return;
      rotate((event.clientX - drag.x) * .012);
      drag.x = event.clientX;
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      schedule();
    }).observe(canvas);
    reduced.addEventListener('change', () => {
      if (reduced.matches && flight) moveCamera(flight.to);
    });
  } else {
    stage.classList.add('vale-lista');
    controls.querySelectorAll('button:not(.vale-voltar)').forEach(control => { control.hidden = true; });
    instruction.textContent = 'Selecione um destino e explore os detalhes do cenário.';
  }
  overview();
}
