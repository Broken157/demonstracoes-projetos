
import { $, element, text, read, store, csvCell, download } from '../project-kit.mjs';
import { createMatch, match, showPoints } from './model.mjs';

const key = 'placar.tenis.v1';
const saved = read(key, {});
let config;
let events;
try {
  config = createMatch(saved?.config);
  events = Array.isArray(saved?.events) ? saved.events.slice(0, 10000) : [];
  match(config, events);
} catch {
  config = createMatch();
  events = [];
}
let startedAt = events.length && Number.isFinite(saved?.startedAt) ? saved.startedAt : null;
let state;
const settings = $('#settings');
const messages = { rally: 'Ponto', ace: 'Ace', fault: 'Dupla falta', game: 'Game', 'tie-break': 'Início do tie-break',
  set: 'Set', partida: 'Partida' };

function syncForm() {
  settings.elements.first.value = config.names[0];
  settings.elements.second.value = config.names[1];
  settings.elements.best.value = config.bestOf;
  settings.elements.serve.value = config.starter;
  settings.elements.finalTie.value = config.finalTiebreak;
}
function persist() {
  if (!store(key, { config, events, startedAt })) text('#match-message', 'O navegador não conseguiu salvar a partida.');
}
const pair = (values) => values.join(' – ');
function clock() {
  let elapsed = 0;
  if (startedAt !== null) {
    const end = state?.winner === null ? Date.now() : events.at(-1)?.at;
    if (Number.isFinite(end)) elapsed = Math.floor(Math.max(0, end - startedAt) / 1000);
  }
  return [Math.floor(elapsed / 60), elapsed % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function formatStats(item) {
  return item.served ? Math.round(item.wonServing / item.served * 100) + '%' : '—';
}
function row(tag, label, a, b) {
  const tr = element('tr');
  const first = element(tag, label);
  if (tag === 'th') first.scope = 'row';
  tr.append(first, element('td', a), element('td', b));
  return tr;
}
function render() {
  state = match(config, events);
  const points = showPoints(state);
  const finished = state.winner !== null;
  const nextServer = config.names[state.server];
  const status = finished ? config.names[state.winner] + ' venceu a partida'
    : state.tiebreak ? 'Tie-break · até ' + state.tiebreak.goal + ' pontos' : events.length ? 'Partida em andamento' : 'Pronta para começar';
  text('#match-message', status);
  text('#timer', clock());
  $('#score').replaceChildren(...config.names.map((name, side) => {
    const tr = element('tr', '', !finished && side === state.server ? 'serving' : '');
    const player = element('th', name);
    player.scope = 'row';
    if (!finished && side === state.server) {
      player.append(element('span', ' · saque', 'server'));
    }
    const point = element('td');
    point.append(element('span', finished ? '—' : points[side], 'point-value'));
    tr.append(player, element('td', state.sets[side]), element('td', finished ? '—' : state.games[side]), point);
    return tr;
  }));
  const setHistory = $('#set-history');
  setHistory.replaceChildren(...state.completed.map((set, index) =>
    element('span', 'Set ' + (index + 1) + ' · ' + pair(set.games) +
      (set.tie ? ' (' + pair(set.tie) + ')' : ''), 'set-chip')));
  if (state.completed.length) setHistory.prepend(element('strong', 'Sets concluídos'));
  const summary = [
    ['Formato', 'Melhor de ' + config.bestOf], ['Sets', pair(state.sets)],
    ['Game atual', finished ? '—' : pair(state.games)],
    ['Saque', finished ? '—' : nextServer]
  ];
  $('#summary').replaceChildren(...summary.map(([label, value]) => {
    const node = element('div');
    node.append(element('dt', label), element('dd', value));
    return node;
  }));
  $('#stats').replaceChildren(
    row('th', 'Pontos ganhos', ...state.stats.map(item => item.points)),
    row('th', 'Pontos ganhos no saque', ...state.stats.map(formatStats)),
    row('th', 'Aces', ...state.stats.map(item => item.aces)),
    row('th', 'Duplas faltas', ...state.stats.map(item => item.doubleFaults))
  );
  const feed = $('#points');
  feed.replaceChildren(...state.trail.slice(-18).reverse().map((point, index) => {
    const number = state.trail.length - index;
    const entry = element('li');
    const label = point.transition === 'ponto' ? messages[point.kind] : messages[point.transition];
    entry.append(element('time', '#' + number), element('span', label + ' · ' + config.names[point.side]));
    return entry;
  }));
  if (!events.length) feed.append(element('li', 'O histórico aparece após o primeiro ponto.', 'empty'));
  for (const [tag, side] of [['#point-a', 0], ['#point-b', 1]]) {
    text(tag, 'Ponto de ' + config.names[side]);
    $(tag).disabled = finished || events.length >= 10000;
  }
  for (const id of ['#ace', '#fault']) $(id).disabled = finished || events.length >= 10000;
  $('#undo').disabled = !events.length;
  $('#export').disabled = !events.length;
}
function record(side, kind = 'rally') {
  if (state.winner !== null || events.length >= 10000) return;
  const now = Date.now();
  startedAt ??= now;
  events.push({ side, kind, at: now });
  render();
  persist();
}
$('#point-a').addEventListener('click', () => record(0));
$('#point-b').addEventListener('click', () => record(1));
$('#ace').addEventListener('click', () => record(state.server, 'ace'));
$('#fault').addEventListener('click', () => record(1 - state.server, 'fault'));
$('#undo').addEventListener('click', () => {
  events.pop();
  if (!events.length) startedAt = null;
  render();
  persist();
});
settings.addEventListener('submit', event => {
  event.preventDefault();
  if (events.length && !window.confirm('Iniciar outra partida? Exporte a súmula primeiro se quiser guardar a atual.')) return;
  const f = new FormData(settings);
  config = createMatch({ names: [f.get('first'), f.get('second')], bestOf: Number(f.get('best')),
    starter: Number(f.get('serve')), finalTiebreak: Number(f.get('finalTie')) });
  startedAt = null;
  events = [];
  syncForm();
  render();
  persist();
  $('#setup').open = false;
  $('#point-a').focus();
});
$('#export').addEventListener('click', () => {
  const output = [
    ['Jogador A', config.names[0]], ['Jogador B', config.names[1]], ['Formato', config.bestOf],
    ['Sets', pair(state.sets)], ['Duração', clock()],
    [], ['Nº', 'Jogador que ganhou o ponto', 'Tipo', 'Consequência'],
    ...state.trail.map((point, index) => [index + 1, config.names[point.side], messages[point.kind], messages[point.transition]])
  ];
  download('sumula-de-tenis.csv', 'text/csv;charset=utf-8', '\ufeff' + output.map(fields => fields.map(csvCell).join(';')).join('\r\n'));
});
syncForm();
render();
setInterval(() => text('#timer', clock()), 1000);
