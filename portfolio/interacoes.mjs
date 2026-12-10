import { $, $$, brl, button, element } from '../project-kit.mjs';
import { initial, quote, spaces } from '../simulador-locacao/model.mjs';
import { place, cancel, session, people, roster } from '../swift/model.mjs';
import { classify } from '../umbrael/comandos.mjs';
import { lanes, normalize } from '../post-it/model.mjs';
import { difference, filterOrders, itemTotal } from '../queizy/model.mjs';

const controls = () => element('div', '', 'mini-controls');
const heading = (text) => element('strong', text, 'mini-display');
const statusLine = () => {
  const node = element('p', '', 'mini-status');
  node.setAttribute('role', 'status');
  return node;
};
function choices(items, select, initial = 0, className = '') {
  const group = element('div', '', 'mini-controls ' + className);
  const buttons = items.map((item, index) => {
    const control = button(item, () => {
      buttons.forEach((candidate, i) => candidate.setAttribute('aria-pressed', String(i === index)));
      select(index);
    });
    control.setAttribute('aria-pressed', String(initial === index));
    return control;
  });
  group.append(...buttons);
  return group;
}
async function loadJSON(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error('O recorte de dados está indisponível.');
  return response.json();
}

function palco(root, status) {
  const layers = [
    { name: 'Interface', tech: 'React · ficha da vaga',
      detail: 'A artista consulta a vaga e envia sua candidatura. Participei do design no Figma e da definição desse fluxo nos requisitos funcionais.',
      signal: 'A interface prepara a candidatura de exemplo.' },
    { name: 'API', tech: 'Spring Boot · validação',
      detail: 'O backend recebe a solicitação e aplica as regras da vaga. Desenvolvi o backend, a integração com a interface e os requisitos que orientaram essa validação.',
      signal: 'A API recebe a solicitação e valida a candidatura.' },
    { name: 'Banco', tech: 'PostgreSQL · persistência',
      detail: 'O backend registra o vínculo entre a artista e a vaga. Documentei o fluxo com a equipe, da interface à persistência.',
      signal: 'Candidatura de exemplo registrada. O vínculo entre artista e vaga ficou visível nesta simulação.' }
  ];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stack = element('div', '', 'palco-stack');
  stack.setAttribute('role', 'group');
  stack.setAttribute('aria-label', 'Camadas da candidatura');
  const range = element('input');
  range.type = 'range';
  range.min = 0;
  range.max = 100;
  range.value = 53;
  const label = element('label', '', 'palco-spread');
  label.append(element('span', 'Separar camadas'), range);

  const headingDetail = heading('');
  const panel = element('div', '', 'palco-inspect');
  panel.append(headingDetail, status);
  const signal = statusLine();
  signal.textContent = 'Simule uma candidatura para acompanhar o percurso.';
  const layerButtons = layers.map((layer, index) => {
    const control = button('', () => inspect(index), 'palco-layer');
    control.append(element('strong', layer.name), element('span', layer.tech));
    control.style.setProperty('--layer', index);
    return control;
  });
  const marker = element('span', '', 'palco-signal-dot');
  marker.setAttribute('aria-hidden', 'true');
  marker.hidden = true;
  stack.append(...layerButtons, marker);
  let currentLayer;
  function positionSignal() {
    if (!currentLayer) return;
    marker.style.setProperty('--signal-y', (currentLayer.offsetTop + currentLayer.offsetHeight / 2) + 'px');
  }
  new ResizeObserver(positionSignal).observe(stack);
  function inspect(index) {
    headingDetail.textContent = layers[index].name;
    status.textContent = layers[index].detail;
    layerButtons.forEach((control, i) => control.setAttribute('aria-pressed', String(i === index)));
  }
  function setSpread() {
    stack.style.setProperty('--spread', Number(range.value) / 100);
  }
  range.addEventListener('input', setSpread);

  function runStage(index) {
    layerButtons.forEach((control, i) => {
      control.dataset.signal = i === index ? 'agora' : i < index ? 'passou' : 'pendente';
    });
    currentLayer = layerButtons[index];
    positionSignal();
    marker.hidden = false;
    inspect(index);
    signal.textContent = layers[index].signal;
    if (index + 1 < layers.length) {
      setTimeout(() => runStage(index + 1), 460);
    } else {
      send.removeAttribute('aria-disabled');
      send.textContent = 'Repetir simulação';
    }
  }
  const send = button('Simular candidatura', () => {
    if (send.getAttribute('aria-disabled') === 'true') return;
    send.setAttribute('aria-disabled', 'true');
    runStage(reducedMotion.matches ? layers.length - 1 : 0);
  }, 'palco-simulate');
  const design = element('details', '', 'palco-figma');
  design.append(element('summary', 'Comparar Figma e interface implementada'));
  design.addEventListener('toggle', async () => {
    if (!design.open || design.hasAttribute('data-mounted')) return;
    design.setAttribute('data-mounted', '');
    try {
      const { compareDesign } = await import('./explorar.mjs?v=experiencias');
      compareDesign(design);
    } catch {
      design.append(element('p', 'A comparação está indisponível nesta visita.'));
    }
  });
  root.append(label, stack, send, signal, panel, design);
  setSpread();
  inspect(0);
}

function pai(root, status) {
  const nodes = {
    pedido: ['Pedido', [13, 51], [50, 9], 'A solicitação define o objetivo e o escopo da tarefa.'],
    contexto: ['Contexto', [31, 23], [50, 26], 'Recupera as fontes autorizadas e identifica o que já se sabe sobre a tarefa.'],
    agente: ['Agente', [48, 51], [50, 43], 'Interpreta a tarefa e escolhe a ação dentro das permissões disponíveis.'],
    ferramentas: ['Ferramentas', [67, 22], [24, 64], 'Na consulta, lê as fontes disponíveis e reúne evidências sobre o estado do projeto.'],
    aprovacao: ['Aprovação', [67, 80], [76, 64], 'A preparação pode avançar. Qualquer publicação externa depende da autorização adequada.'],
    verificacao: ['Verificação', [87, 51], [50, 88], 'Confere a resposta à consulta ou revisa a proposta antes de qualquer publicação.']
  };
  const scenarios = [
    { name: 'Consultar estado', branch: 'ferramentas', condition: 'Fonte disponível', stop: 'contexto',
      message: 'A fonte está indisponível. A consulta para em Contexto até haver evidência.' },
    { name: 'Preparar publicação', branch: 'aprovacao', condition: 'Aprovação concedida', stop: 'aprovacao',
      message: 'A proposta pode ser preparada. A publicação aguarda autorização.' }
  ];
  const connections = [
    ['pedido', 'contexto'], ['contexto', 'agente'],
    ['agente', 'ferramentas'], ['ferramentas', 'verificacao'],
    ['agente', 'aprovacao'], ['aprovacao', 'verificacao']
  ];

  const graph = element('div', '', 'pai-network');
  const board = element('div', '', 'pai-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Nós da rede do PAI');
  const trace = element('p', '', 'pai-trace');
  trace.setAttribute('role', 'status');
  const detail = element('div', '', 'pai-detail');
  const detailTitle = heading('');
  detail.append(detailTitle, status);
  const controlsByNode = new Map();
  const pathsByEdge = new Map();

  function describe(id) {
    detailTitle.textContent = nodes[id][0];
    status.textContent = nodes[id][3];
    for (const [key, control] of controlsByNode) {
      control.setAttribute('aria-pressed', String(key === id));
    }
  }

  function svgElement(tag, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function connectors(layout, compact = false) {
    const svg = svgElement('svg', {
      class: 'pai-links ' + layout, viewBox: '0 0 100 100',
      preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false'
    });
    for (const [from, to] of connections) {
      const [x1, y1] = nodes[from][compact ? 2 : 1];
      const [x2, y2] = nodes[to][compact ? 2 : 1];
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const bend = compact ? [x1, my, x2, my] : [mx, y1, mx, y2];
      const route = 'M ' + x1 + ' ' + y1 + ' C ' + bend.join(' ') + ' ' + x2 + ' ' + y2;
      const group = svgElement('g', { class: 'pai-edge' });
      group.append(
        svgElement('path', { d: route, class: 'pai-link-base', 'vector-effect': 'non-scaling-stroke' }),
        svgElement('path', { d: route, class: 'pai-link-glow', pathLength: '1', 'vector-effect': 'non-scaling-stroke' })
      );
      const key = from + '/' + to;
      if (!pathsByEdge.has(key)) pathsByEdge.set(key, []);
      pathsByEdge.get(key).push(group);
      svg.append(group);
    }
    return svg;
  }

  board.append(connectors('wide'), connectors('compact', true));
  for (const [id, [name, wide, compact]] of Object.entries(nodes)) {
    const control = button(name, () => describe(id), 'pai-node');
    control.style.setProperty('--wide-x', wide[0] + '%');
    control.style.setProperty('--wide-y', wide[1] + '%');
    control.style.setProperty('--compact-x', compact[0] + '%');
    control.style.setProperty('--compact-y', compact[1] + '%');
    controlsByNode.set(id, control);
    board.append(control);
  }

  const condition = element('input');
  condition.type = 'checkbox';
  const conditionName = element('span');
  const conditionControl = element('label', '', 'pai-condition');
  conditionControl.append(condition, conditionName);
  const allowed = scenarios.map(() => true);
  let selectedScenario = 0;
  condition.addEventListener('change', () => {
    allowed[selectedScenario] = condition.checked;
    show(selectedScenario);
  });

  function show(index) {
    selectedScenario = index;
    const { branch, stop, message } = scenarios[index];
    const blocked = !allowed[index];
    const route = ['pedido', 'contexto', 'agente', branch, 'verificacao'];
    if (blocked) route.splice(route.indexOf(stop) + 1);
    condition.checked = !blocked;
    conditionName.textContent = scenarios[index].condition;
    graph.dataset.scenario = branch;
    graph.toggleAttribute('data-bloqueado', blocked);
    for (const [id, control] of controlsByNode) {
      const step = route.indexOf(id);
      control.classList.toggle('on-route', step !== -1);
      control.toggleAttribute('data-parada', blocked && id === stop);
      control.style.setProperty('--step-delay', Math.max(0, step * 115 - 40) + 'ms');
      control.setAttribute('aria-label', nodes[id][0] + (step !== -1 ? ' · etapa ' + (step + 1) + ' do trajeto' : ' · fora deste trajeto'));
    }
    for (const [edge, groups] of pathsByEdge) {
      const [from, to] = edge.split('/');
      const step = route.indexOf(from);
      const active = step !== -1 && route[step + 1] === to;
      for (const group of groups) {
        group.classList.toggle('on-route', active);
        group.style.setProperty('--step-delay', Math.max(0, step * 115) + 'ms');
      }
    }
    trace.textContent = route.map(id => nodes[id][0]).join(' → ') + (blocked ? ' · ' + message : '');
    describe(blocked ? stop : branch);
  }

  graph.append(board);
  root.append(choices(scenarios.map(scenario => scenario.name), show), conditionControl, graph, trace, detail);
  show(0);
}

function umbrael(root, status) {
  const terminal = element('div', '', 'mini-terminal');
  const line = element('code', '> bateria');
  const commands = ['bateria', 'converta 1,5 km para m', 'pesquise no Google por café'];
  function send(index) {
    const command = commands[index];
    const result = classify(command);
    line.textContent = '> ' + command;
    status.textContent = result.kind === 'confirm'
      ? 'Aguardando confirmação no Android · ' + result.target + ' · “' + result.query + '”.'
      : result.action + ' · ' + result.value + (result.note ? ' · ' + result.note : '');
  }
  terminal.append(line, status);
  root.append(terminal, choices(['Bateria', 'Converter distância', 'Pesquisar'], send));
  send(0);
}

function artify(root, status) {
  const boards = [
    ['Música', 'Laranja', 'Ritmo e contraste', '#f59361', 'music'],
    ['Dança', 'Lilás', 'Movimento e ritmo visual', '#bd9de7', 'dance'],
    ['Arte e Tecnologia', 'Verde', 'Estrutura e experimentação', '#9dd5bf', 'tech']
  ];
  const poster = element('div', '', 'mini-poster');
  const word = element('strong');
  poster.append(word);
  function show(index) {
    const [name, palette, idea, color, shape] = boards[index];
    poster.style.setProperty('--poster-ink', color);
    poster.dataset.shape = shape;
    word.textContent = name;
    status.textContent = 'Estudo visual · ' + palette + ' · ' + idea + '.';
  }
  root.append(poster, choices(boards.map(board => board[0]), show), status);
  show(0);
}

function events(root, status) {
  const label = element('label', '', 'mini-field');
  const count = element('strong');
  const guests = element('input');
  guests.type = 'range';
  guests.min = 20;
  guests.max = 240;
  guests.step = 5;
  guests.value = initial.guests;
  label.append(count, guests);
  const price = heading('');
  const capacity = element('meter');
  capacity.min = 0;
  capacity.max = Number(guests.max);
  capacity.setAttribute('aria-label', 'Ocupação do espaço');
  let space = initial.space;
  function paint() {
    const result = quote({ ...initial, space, guests: guests.value });
    count.textContent = result.guests + ' convidados';
    capacity.max = result.space.capacity;
    capacity.value = Math.min(result.guests, result.space.capacity);
    price.textContent = brl(result.total);
    status.textContent = result.space.name + ' · 4 horas e som · ' + (result.overflow
      ? result.overflow + ' pessoas acima da capacidade.' : result.space.capacity + ' lugares disponíveis no espaço.');
  }
  guests.addEventListener('input', paint);
  root.append(label, choices(spaces.map(item => item.name), i => { space = spaces[i].id; paint(); }),
    capacity, price, status);
  paint();
}

async function queizy(root, status) {
  status.textContent = 'Carregando pedidos de exemplo…';
  root.append(status);
  const orders = await loadJSON('../queizy/pedidos.json');
  const divergent = filterOrders(orders, { status: 'different' })[0];
  const reconciled = orders.find(order => order.closed && !difference(order));
  const samples = [divergent, reconciled];
  const chart = element('div', '', 'mini-audit');
  const metrics = [heading(''), heading('')];
  for (const [index, label] of ['Registrado', 'Soma dos itens'].entries()) {
    const column = element('div');
    const bar = element('span', '', 'mini-audit-bar');
    bar.setAttribute('aria-hidden', 'true');
    column.append(element('span', label), metrics[index], bar);
    chart.append(column);
  }
  function audit(index) {
    const order = samples[index];
    const sums = [order.total, itemTotal(order)];
    const max = Math.max(...sums, 1);
    metrics.forEach((metric, i) => {
      metric.textContent = brl(sums[i]);
      metric.nextElementSibling.style.width = (sums[i] / max * 100) + '%';
    });
    const delta = difference(order);
    status.textContent = delta ? 'Diferença de ' + brl(Math.abs(delta)) + ' no pedido #' + order.id + '.' : 'Pedido #' + order.id + ' conciliado.';
  }
  root.prepend(choices(samples.map(order => 'Pedido #' + order.id), audit), chart);
  audit(0);
}

function swift(root, status) {
  const { capacity, name, time } = roster.find(item => item.id === 'pilates');
  const date = 'exemplo|pilates';
  let state = {};
  const seats = element('div', '', 'mini-seats');
  const line = heading(name + ' · ' + time);
  const actions = controls();
  const register = button('Colocar Lia na fila', () => {
    const result = place(state, date, 'lia', capacity);
    state = result.state;
    paint('Lia entrou na fila.');
  });
  const release = button('Liberar a vaga de Iara', () => {
    const result = cancel(state, date, 'iara');
    state = result.state;
    paint(result.promoted ? 'Lia foi promovida da fila para a vaga.' : 'Vaga liberada.');
  });
  const reset = button('Reiniciar turma', () => { state = {}; paint(); });
  function paint(message = 'A aula começou lotada. Entre na fila e libere uma vaga.') {
    const booked = session(state, date);
    seats.replaceChildren(...Array.from({ length: capacity }, (_, index) => {
      const person = people.find(item => item.id === booked.bookings[index]);
      return element('span', person?.name ?? 'Vaga livre');
    }));
    register.disabled = booked.waitlist.includes('lia') || booked.bookings.includes('lia') || !booked.bookings.includes('iara');
    release.disabled = !booked.waitlist.includes('lia') || !booked.bookings.includes('iara');
    status.textContent = message + ' · ' + booked.waitlist.length + ' na fila.';
  }
  actions.append(register, release, reset);
  root.append(line, seats, actions, status);
  paint();
}

function rental(root, status) {
  const schedule = [
    ['12–14 dez.', 2, false], ['14–17 dez.', 3, true], ['17–19 dez.', 2, false]
  ];
  const rates = [11500, 15900, 21900, 26500];
  let category = 0;
  let periodIndex = 0;
  const price = heading('');
  function paint() {
    const [period, days, booked] = schedule[periodIndex];
    const hasConflict = booked && category === 0;
    price.textContent = brl(days * rates[category]);
    status.textContent = period + ' · ' + days + ' diárias · ' +
      (hasConflict ? 'Compacto já reservado. Troque a categoria ou o período.' : 'Disponível no calendário de exemplo.');
  }
  root.append(choices(['Compacto', 'Sedã', 'SUV', 'Familiar'], i => { category = i; paint(); }),
    choices(schedule.map(([period]) => period), i => { periodIndex = i; paint(); }, 0, 'mini-calendar'), price, status);
  paint();
}

function mural(root, status) {
  let note = normalize({ id: 'portfolio', title: 'Revisar o portfólio', lane: 'todo', color: 'peach' });
  const columns = element('div', '', 'mini-kanban');
  const card = element('div', note.title, 'mini-note');
  const panels = lanes.map(lane => {
    const col = element('div');
    col.append(element('span', lane.title));
    columns.append(col);
    return col;
  });
  function move(index) {
    note = normalize({ ...note, lane: lanes[index].id });
    panels[index].append(card);
    status.textContent = 'Nota em ' + lanes[index].title + '.';
  }
  root.append(columns, choices(lanes.map(lane => 'Mover para ' + lane.title.toLocaleLowerCase('pt-BR')), move), status);
  move(0);
}

async function continuity(root, status) {
  status.textContent = 'Carregando a cena fictícia…';
  root.append(status);
  const [{ fatos }, { cenas }] = await Promise.all([
    loadJSON('../lightnovel/canon.json'), loadJSON('../lightnovel/cenas-rascunho.json')
  ]);
  const scene = cenas.find(candidate => candidate.id === 'C02');
  const fact = fatos.find(candidate => candidate.id === scene.fato);
  const fragments = [...new Set([scene.momento, fact.momento])];
  const excerpt = element('blockquote', scene.trecho, 'mini-excerpt');
  const clue = element('p', '');
  clue.append(element('span', 'Registro de continuidade · ' + fact.acontecimento + ' · '),
    element('strong', fact.momento));
  root.prepend(excerpt, clue, choices(fragments, index => {
    const chosen = fragments[index];
    status.textContent = chosen === fact.momento
      ? 'Continuidade conferida. O horário coincide com o registro.'
      : 'Divergência. A cena ficou uma hora adiantada em relação ao registro.';
  }, -1));
  status.textContent = 'Qual horário deve entrar na revisão?';
}

async function novel(root, status) {
  const { lantern } = await import('./lanterna.mjs');
  lantern(root, status);
  const workshop = element('details', '', 'lanterna-oficina');
  const excerpt = element('div', '', 'lanterna-oficina-conteudo');
  workshop.append(element('summary', 'Experimentar a oficina de continuidade'), excerpt);
  root.append(workshop);
  workshop.addEventListener('toggle', async () => {
    if (!workshop.open || excerpt.firstChild) return;
    const message = statusLine();
    try {
      await continuity(excerpt, message);
    } catch {
      message.textContent = 'A amostra está indisponível. Use o link da demonstração na ficha.';
    }
  });
}

const game = name => async (root, status) => {
  const module = await import('./jogos-na-ficha.mjs');
  module[name](root, status);
};
const interactions = {
  palco: ['Arquitetura da candidatura', palco],
  pai: ['Rede de agentes · simulação', pai],
  umbrael: ['Bancada de comandos · Android', umbrael],
  artify: ['Estudo de direção visual', artify],
  'simulador-locacao': ['Orçamento em tempo real', events],
  queizy: ['Conciliação de pedidos', queizy],
  swift: ['Fila de espera ao vivo', swift],
  'aluguel-carros': ['Disponibilidade da frota', rental],
  'calculadora-java': ['Calculadora de inteiros', game('calculator')],
  'post-it': ['Mova a nota pelo mural', mural],
  xadrez: ['Desafio · mate em um', game('chess')],
  tenis: ['Ponto decisivo · 40–40', game('tennis')],
  lightnovel: ['Lanterna da LightNovel', novel]
};

async function mount(project) {
  const [name, render] = interactions[project.id];
  const sample = element('section', '', 'project-mini');
  const title = element('h4', name);
  title.id = project.id + '-interaction';
  sample.setAttribute('aria-labelledby', title.id);
  sample.append(title);
  $('.project-heading', project).after(sample);
  const status = statusLine();
  try {
    await render(sample, status);
  } catch (error) {
    status.textContent = 'A interação está indisponível. Abra a demonstração completa pelo link da ficha.';
    if (!status.isConnected) sample.append(status);
    console.error(error);
  }
  const preview = $('.project-preview', project);
  const details = element('details', '', 'project-capture');
  details.append(element('summary', 'Ver captura da demonstração'));
  preview.before(details);
  details.append(preview);
  sample.dataset.ready = '';
  project.dispatchEvent(new Event('portfolio:interacao-pronta'));
}

const projects = $$('.project').filter(project => Object.hasOwn(interactions, project.id));
const observer = new MutationObserver(records => {
  for (const { target } of records) {
    if (!target.hidden && !$('.project-mini', target)) mount(target);
  }
});
for (const project of projects) {
  observer.observe(project, { attributes: true, attributeFilter: ['hidden'] });
  if (!project.hidden) mount(project);
}
