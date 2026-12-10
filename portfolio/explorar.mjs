import { button, element } from '../project-kit.mjs';

export function compareDesign(root) {
  const header = element('p', 'Página não encontrada · Figma e captura da revisão F4');
  const label = element('label', '', 'palco-comparar-controle');
  const range = element('input');
  range.type = 'range';
  range.min = 0;
  range.max = 100;
  range.value = 50;
  label.append(element('span', 'Comparar as duas versões'), range);
  const compare = element('div', '', 'palco-comparacao');
  compare.setAttribute('role', 'img');
  compare.setAttribute('aria-label', 'Tela de página não encontrada nas versões Figma e F4');
  for (const [className, title] of [['f4', 'Implementação F4'], ['figma', 'Figma']]) {
    const image = element('div', '', 'palco-quadro ' + className);
    image.append(element('span', title));
    compare.append(image);
  }
  const cursor = element('i', '', 'palco-divisoria');
  cursor.setAttribute('aria-hidden', 'true');
  compare.append(cursor);
  const note = element('p', '', 'palco-comparar-nota');
  note.setAttribute('role', 'status');
  const decisions = [
    ['Mensagem', 'O protótipo sugere atualizar ou conferir o endereço. A F4 resume a orientação em duas linhas.'],
    ['Recuperação', 'As duas versões oferecem voltar ou ir ao início. Na F4, o rótulo da ação secundária ficou mais curto.']
  ];
  const controls = element('div', '', 'mini-controls');
  const choices = decisions.map(([name], index) => button(name, () => explain(index)));
  controls.append(...choices);
  function explain(index) {
    choices.forEach((control, position) => control.setAttribute('aria-pressed', String(position === index)));
    compare.dataset.focus = index ? 'acoes' : 'mensagem';
    note.textContent = decisions[index][1];
  }
  function split() {
    compare.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + '% do protótipo Figma');
  }
  range.addEventListener('input', split);
  root.append(header, label, compare, controls, note);
  split();
  explain(0);
}

function mountVale(root) {
  const destinations = [
    { id: 'palco', title: 'Palco', x: -2.6, z: 1.35, detail: 'Siga o caminho da candidatura entre interface, API e banco.' },
    { id: 'pai', title: 'PAI', x: .2, z: -.8, detail: 'Explore as rotas de agentes e descubra onde o fluxo para sem evidência.' },
    { id: 'lightnovel', title: 'LightNovel', x: 2.65, z: 1.05, detail: 'Entre na vinheta e ilumine os fragmentos da Trama.' }
  ];
  const stage = element('div', '', 'vale-cena');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Maquete explorável do Vale da Trama');
  const canvas = element('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const context = canvas.getContext('2d');
  const instruction = element('p', 'Arraste a maquete para girar o Vale. Selecione um ponto para seguir até o projeto.', 'vale-instrucao');
  const turnControls = element('div', '', 'vale-controles');
  turnControls.setAttribute('role', 'group');
  turnControls.setAttribute('aria-label', 'Girar a maquete');
  const reader = element('div', '', 'vale-detalhe');
  const name = element('strong');
  const text = element('p');
  text.setAttribute('role', 'status');
  const link = element('a', '', 'vale-link');
  link.dataset.irFicha = '';
  reader.append(name, text, link);
  root.append(instruction, stage, turnControls, reader);

  const vertices = [];
  const faces = [];
  const columns = 19;
  const rows = 14;
  const heightAt = (x, z) => {
    const edge = Math.max(0, Math.abs(x) - .65);
    return Math.sin(x * 1.9 + z * 1.2) * .24 + Math.cos(z * 2.1 - x * .9) * .19
      + Math.sin(z * .67 + .4) * edge * .2 + edge * .12;
  };
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = (column / (columns - 1) - .5) * 8.8;
      const z = (row / (rows - 1) - .5) * 6.3;
      vertices.push([x, heightAt(x, z), z]);
      if (row > 0 && column > 0) {
        const i = vertices.length - 1;
        const dx = i - 1;
        const dz = i - columns;
        faces.push([i, dx, dz], [dz, dx, dz - 1]);
      }
    }
  }

  let yaw = -.29;
  let selected = 0;
  let drag;
  let width = 0;
  let height = 0;
  const points = destinations.map((item, index) => button(item.title, () => select(index), 'vale-ponto'));
  stage.append(...points);
  function select(index) {
    selected = index;
    const { id, title, detail } = destinations[index];
    name.textContent = title;
    text.textContent = detail;
    link.textContent = 'Ir para ' + title;
    link.href = '#' + id;
    points.forEach((point, i) => point.setAttribute('aria-pressed', String(index === i)));
    draw();
  }

  function draw() {
    if (!context || !width || !height) return;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const scale = Math.min(width / 11.2, height / 6.9);
    function project([x, y, z]) {
      const rx = x * cos - z * sin;
      const rz = x * sin + z * cos;
      const factor = 13 / (13 + rz * .6);
      return { x: width * .5 + rx * factor * scale, y: height * .56 + (rz * .51 - y) * factor * scale, depth: rz };
    }
    const projected = vertices.map(project);
    const sorted = faces.map(face => ({
      path: face.map(i => projected[i]),
      light: vertices[face[0]][1] - vertices[face[1]][1]
    })).sort((a, b) => b.path[0].depth - a.path[0].depth);
    context.clearRect(0, 0, width, height);
    for (const { path, light } of sorted) {
      context.beginPath();
      path.forEach((vertex, i) => i ? context.lineTo(vertex.x, vertex.y) : context.moveTo(vertex.x, vertex.y));
      context.closePath();
      context.fillStyle = light > .12 ? '#402a31' : light < -.12 ? '#1c1c2b' : '#28212c';
      context.fill();
      context.strokeStyle = '#b4745e70';
      context.lineWidth = .62;
      context.stroke();
    }

    const markers = destinations.map(({ x, z }) => {
      const base = heightAt(x, z);
      return { ground: project([x, base + .04, z]), top: project([x, base + 1.2, z]) };
    });
    context.beginPath();
    markers.forEach(({ ground }, index) => index ? context.lineTo(ground.x, ground.y) : context.moveTo(ground.x, ground.y));
    context.strokeStyle = '#ffa97490';
    context.lineWidth = 1.25;
    context.stroke();
    const labels = [];
    markers.forEach(({ top }, index) => {
      const halfWidth = points[index].offsetWidth / 2 + 4;
      const halfHeight = points[index].offsetHeight / 2 + 4;
      const x = Math.max(halfWidth, Math.min(width - halfWidth, top.x));
      const nearY = Math.max(halfHeight, Math.min(height - halfHeight, top.y));
      const offsets = [0, -2, 2, -4, 4].map(offset => nearY + offset * halfHeight);
      const y = offsets.find(candidate => candidate >= halfHeight && candidate <= height - halfHeight &&
        labels.every(label => Math.abs(label.x - x) >= label.halfWidth + halfWidth ||
          Math.abs(label.y - candidate) >= label.halfHeight + halfHeight)) ?? nearY;
      labels.push({ x, y, halfWidth, halfHeight });
    });
    for (const [index, { ground }] of markers.entries()) {
      const top = labels[index];
      const chosen = index === selected;
      context.beginPath();
      context.moveTo(ground.x, ground.y);
      context.lineTo(top.x, top.y);
      context.strokeStyle = chosen ? '#ffce9c' : '#d68b6d';
      context.lineWidth = chosen ? 2.2 : 1.3;
      context.shadowColor = '#ff9d65';
      context.shadowBlur = chosen ? 13 : 0;
      context.stroke();
      context.shadowBlur = 0;
      points[index].style.setProperty('--map-x', top.x * 100 / width + '%');
      points[index].style.setProperty('--map-y', top.y * 100 / height + '%');
    }
  }

  function turn(delta) {
    yaw += delta;
    draw();
  }
  turnControls.append(button('Girar à esquerda', () => turn(-.43)), button('Girar à direita', () => turn(.43)));
  if (!context) {
    stage.classList.add('vale-lista');
    turnControls.hidden = true;
    instruction.textContent = 'Selecione um ponto para conhecer o projeto.';
  } else {
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { id: event.pointerId, x: event.clientX };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      turn((event.clientX - drag.x) * .012);
      drag.x = event.clientX;
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    }).observe(canvas);
  }
  select(0);
}

const vale = document.querySelector('#vale-da-trama');
vale?.addEventListener('toggle', () => {
  const root = vale.querySelector('.vale-revela');
  if (vale.open && !root.firstChild) mountVale(root);
});
if (vale && location.hash === '#vale-da-trama') vale.open = true;
