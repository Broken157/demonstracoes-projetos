import { button, element } from '../project-kit.mjs';

const fragments = [
  {
    title: 'A peça', x: 29, y: 69, line: 'A madeira raspou na pedra.',
    text: 'Uma pequena figura de madeira descansava entre as pedras. Quando ele estendeu a mão, um dedo se moveu. A madeira raspou na pedra.'
  },
  {
    title: 'O fio', x: 52, y: 47, line: 'A madeira repetiu o gesto.',
    text: 'A luz alcançou o fio que unia a mão à articulação. Ele dobrou o indicador. A madeira repetiu o gesto.'
  },
  {
    title: 'O primeiro passo', x: 79, y: 29, line: 'E deu o primeiro passo sem tombar.',
    text: 'Ele sustentou os fios por mais um instante. A figura firmou um pé, depois o outro. E deu o primeiro passo sem tombar.'
  }
];

export function lantern(root, status) {
  const scene = element('div', '', 'lanterna-cena');
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', 'Cena da Trama com três fragmentos para revelar');
  const hint = element('p', 'Mova a luz pela cena ou toque nos pontos brilhantes.', 'lanterna-ajuda');
  const sceneArt = element('div', '', 'lanterna-luz');
  sceneArt.setAttribute('aria-hidden', 'true');
  const sceneCaption = element('span', 'Vinheta da Trama', 'lanterna-cena-legenda');
  sceneCaption.setAttribute('aria-hidden', 'true');

  const reader = element('div', '', 'lanterna-leitura');
  const readerTitle = element('strong', 'Uma história em três fragmentos', 'lanterna-titulo');
  const count = element('span', '', 'lanterna-contagem');
  const footnote = element('p', 'Vinheta escrita para o portfólio a partir da Trama, conceito da LightNovel.', 'lanterna-nota');
  status.classList.add('lanterna-fragmento');
  status.textContent = 'Ilumine um ponto para revelar o trecho.';
  reader.append(readerTitle, count, status, footnote);

  const found = new Set();
  const restingPoint = { x: 47, y: 66 };
  let active = null;
  let frame = 0;
  let pending;
  const points = fragments.map((fragment, index) => {
    const control = button('', () => focusFragment(index), 'lanterna-ponto');
    control.setAttribute('aria-label', 'Revelar ' + fragment.title);
    control.setAttribute('aria-pressed', 'false');
    control.style.setProperty('--spot-x', fragment.x + '%');
    control.style.setProperty('--spot-y', fragment.y + '%');
    control.append(element('span', fragment.title, 'lanterna-ponto-titulo'));
    return control;
  });
  scene.append(sceneArt, sceneCaption, ...points);
  root.append(hint, scene, reader);

  function paintCount() {
    count.textContent = found.size + ' de ' + fragments.length + ' revelados';
  }

  function light(x, y) {
    scene.style.setProperty('--light-x', x + '%');
    scene.style.setProperty('--light-y', y + '%');
  }

  function reveal(index) {
    if (index === active) return;
    const fragment = fragments[index];
    active = index;
    found.add(index);
    points.forEach((control, i) => {
      control.toggleAttribute('data-revelado', found.has(i));
      control.setAttribute('aria-pressed', String(i === active));
    });
    sceneCaption.textContent = fragment.line;
    sceneCaption.dataset.revelado = "";
    readerTitle.textContent = fragment.title;
    status.textContent = fragment.text;
    paintCount();
  }

  function focusFragment(index) {
    cancelAnimationFrame(frame);
    frame = 0;
    const { x, y } = fragments[index];
    light(x, y);
    reveal(index);
  }

  function aim(clientX, clientY) {
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(100, (clientX - bounds.left) * 100 / bounds.width));
    const y = Math.max(0, Math.min(100, (clientY - bounds.top) * 100 / bounds.height));
    light(x, y);
    const core = Math.min(bounds.height * .23, bounds.width * .13);
    const index = fragments.findIndex(fragment =>
      Math.hypot((x - fragment.x) * bounds.width / 100, (y - fragment.y) * bounds.height / 100) <= core
    );
    if (index >= 0) reveal(index);
  }

  scene.addEventListener('pointermove', event => {
    pending = [event.clientX, event.clientY];
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      aim(...pending);
    });
  });
  scene.addEventListener('click', event => {
    if (!event.target.closest('.lanterna-ponto')) aim(event.clientX, event.clientY);
  });
  scene.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') {
      cancelAnimationFrame(frame);
      frame = 0;
      const { x, y } = active === null ? restingPoint : fragments[active];
      light(x, y);
    }
  });
  scene.addEventListener('pointercancel', () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  paintCount();
  light(restingPoint.x, restingPoint.y);
}
