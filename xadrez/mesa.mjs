
import { Chess } from './vendor/chess.mjs';
import { puzzles, result, claimable } from './rules.mjs';
import { $, element, button, text, read, store, download } from '../project-kit.mjs';

const key = 'mesa.xadrez.partida.v1';
const saved = read(key, {});
let game = new Chess();
try { if (typeof saved?.pgn === 'string') game.loadPgn(saved.pgn); }
catch { game = new Chess(); }
let practice = null;
let puzzle = puzzles[0];
let completed = false;
let claimed = saved?.claimed === true && claimable(game);
let flip = saved?.flip === true;
let selected = null;
let cursor = 'e2';
let review = null;
let notice = '';
let played = [];
let promotion = null;
const names = { r:'torre', n:'cavalo', b:'bispo', q:'dama', k:'rei', p:'peão' };
const symbols = { r:'♜', n:'♞', b:'♝', q:'♛', k:'♚', p:'♟' };
const fileLabels = () => (flip ? 'hgfedcba' : 'abcdefgh').split('');
const rankLabels = () => (flip ? '12345678' : '87654321').split('');
const active = () => practice ?? game;

function persist() {
  const access = store(key, { pgn: game.pgn(), flip, claimed });
  if (!access) notice = 'Não foi possível salvar a partida neste navegador.';
}
function focusSquare(square) {
  $('#board').querySelector('[data-square="' + square + '"]')?.focus({ preventScroll: true });
}
function showBoard(focus) {
  const current = active();
  let position = current;
  if (review !== null) {
    const fen = review === 0 ? played[0]?.before : played[review - 1]?.after;
    if (fen) position = new Chess(fen);
  }
  const board = $('#board');
  const last = review === null ? played.at(-1) : played[review - 1];
  const targets = review === null && selected ? current.moves({ square: selected, verbose: true }).map(move => move.to) : [];
  const squares = [];
  for (const rank of rankLabels()) {
    for (const file of fileLabels()) {
      const cell = file + rank;
      const piece = position.get(cell);
      const control = button('', () => choose(cell), 'square');
      control.dataset.square = cell;
      control.tabIndex = cursor === cell ? 0 : -1;
      control.setAttribute('aria-label', cell + (piece ? ', ' + names[piece.type] + (piece.color === 'w' ? ', brancas' : ', pretas') : ', vazia'));
      const color = (file.charCodeAt(0) - 97 + Number(rank)) % 2 ? 'dark' : 'light';
      control.classList.add(color);
      if (cell === selected && review === null) control.classList.add('selected');
      if (last?.from === cell || last?.to === cell) control.classList.add('last');
      if (piece && piece.color === position.turn() && piece.type === 'k' && position.isCheck()) control.classList.add('check');
      if (targets.includes(cell)) {
        control.classList.add('legal');
        if (piece) control.classList.add('occupied');
        control.setAttribute('aria-label', control.getAttribute('aria-label') + ', destino legal');
      }
      if (piece) {
        const graphic = element('span', symbols[piece.type], 'piece ' + piece.color);
        graphic.setAttribute('aria-hidden', 'true');
        control.append(graphic);
      }
      squares.push(control);
    }
  }
  board.replaceChildren(...squares);
  $('#files').replaceChildren(...fileLabels().map(value => element('span', value)));
  $('#ranks').replaceChildren(...rankLabels().map(value => element('span', value)));
  if (focus) focusSquare(cursor);
}
function showHistory() {
  const rows = [];
  const turns = new Map();
  played.forEach((move, index) => {
    const number = move.before.split(' ').at(-1);
    if (!turns.has(number)) turns.set(number, {});
    turns.get(number)[move.color] = index;
  });
  for (const [number, { w, b }] of turns) {
    const row = element('tr');
    row.append(element('td', number));
    for (const index of [w, b]) {
      const td = element('td');
      if (played[index]) {
        const count = index + 1;
        const step = button(played[index].san, () => moveReview(count));
        step.setAttribute('aria-label', 'Rever ' + played[index].san + ', lance ' + count);
        step.setAttribute('aria-current', String(count === (review ?? played.length)));
        td.append(step);
      } else td.textContent = '—';
      row.append(td);
    }
    rows.push(row);
  }
  if (!rows.length) {
    const row = element('tr');
    const empty = element('td', 'Os lances aparecem aqui.', 'empty');
    empty.colSpan = 3;
    row.append(empty);
    rows.push(row);
  }
  $('#history').replaceChildren(...rows);
  text('#move-count', played.length + (played.length === 1 ? ' lance' : ' lances'));
}
function render(focus = false) {
  const current = active();
  played = current.history({ verbose: true });
  showBoard(focus);
  showHistory();
  const end = practice ? null : result(current, played, claimed);
  const turn = current.turn() === 'w' ? 'Brancas jogam' : 'Pretas jogam';
  const status = review !== null ? 'Revisando lance ' + review + ' de ' + played.length
    : notice || end?.label || (current.isCheck() ? turn + ' · Xeque' : turn);
  text('#status', status);
  $('#undo').disabled = !played.length || review !== null;
  $('#back').disabled = (review ?? played.length) <= 0;
  $('#forward').disabled = review === null;
  $('#replay-end').disabled = review === null;
  $('#draw').hidden = Boolean(practice || end || review !== null || !claimable(current));
  $('#import').hidden = Boolean(practice);
  $('#export').hidden = Boolean(practice);
}
function moveReview(next) {
  review = next >= played.length ? null : Math.max(0, next);
  selected = null;
  notice = '';
  render();
}
function commit(move) {
  const current = active();
  const actual = current.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
  selected = null;
  if (practice) {
    completed = puzzle.solved(current, actual);
    if (!completed) {
      current.undo();
      notice = 'Esse lance não resolve o desafio. Tente outro.';
    } else notice = 'Desafio resolvido!';
  } else {
    claimed = false;
    notice = '';
    persist();
  }
  render(true);
}
function choose(square) {
  cursor = square;
  const current = active();
  if (review !== null || completed || !practice && result(current, played, claimed)) return;
  const choices = selected ? current.moves({ square: selected, verbose: true }).filter(move => move.to === square) : [];
  if (choices.length > 1) {
    promotion = choices;
    $('#pieces').replaceChildren(...choices.map(move => button(names[move.promotion], () => {
      promotion = null;
      $('#promotion').close();
      commit(move);
    })));
    $('#promotion').showModal();
    return;
  }
  if (choices.length === 1) { commit(choices[0]); return; }
  selected = current.get(square)?.color === current.turn() && selected !== square ? square : null;
  notice = '';
  render(true);
}
$('#board').addEventListener('keydown', event => {
  const directions = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
  if (!(event.key in directions) || !event.target.dataset.square) return;
  event.preventDefault();
  const [dx, dy] = directions[event.key];
  const [file, rank] = event.target.dataset.square;
  const files = fileLabels(), ranks = rankLabels();
  const x = Math.min(7, Math.max(0, files.indexOf(file) + dx));
  const y = Math.min(7, Math.max(0, ranks.indexOf(rank) + dy));
  event.target.tabIndex = -1;
  cursor = files[x] + ranks[y];
  const node = $('#board').querySelector('[data-square="' + cursor + '"]');
  node.tabIndex = 0;
  focusSquare(cursor);
});
for (const item of puzzles) {
  const option = element('option', item.name);
  option.value = item.id;
  $('#puzzles').append(option);
}
function setPractice(item) {
  puzzle = item;
  practice = new Chess(item.fen);
  completed = false;
  review = null;
  selected = null;
  notice = '';
  text('#puzzlePrompt', item.prompt);
  render();
}
$('#puzzles').addEventListener('change', event => setPractice(puzzles.find(item => item.id === event.target.value)));
$('#puzzleMode').addEventListener('click', () => {
  $('#puzzleControls').hidden = false;
  $('#puzzleMode').setAttribute('aria-pressed', 'true');
  $('#gameMode').setAttribute('aria-pressed', 'false');
  text('#reset', '↻ Reiniciar desafio');
  setPractice(puzzle);
});
$('#gameMode').addEventListener('click', () => {
  $('#puzzleControls').hidden = true;
  $('#puzzleMode').setAttribute('aria-pressed', 'false');
  $('#gameMode').setAttribute('aria-pressed', 'true');
  text('#reset', '＋ Nova partida');
  practice = null;
  completed = false;
  selected = null;
  review = null;
  notice = '';
  render();
});
$('#flip').addEventListener('click', () => { flip = !flip; persist(); render(); });
$('#undo').addEventListener('click', () => {
  active().undo();
  completed = false;
  claimed = false;
  notice = '';
  selected = null;
  if (!practice) persist();
  render();
});
$('#draw').addEventListener('click', () => { claimed = true; persist(); render(); });
$('#reset').addEventListener('click', () => {
  if (practice) { setPractice(puzzle); return; }
  if (played.length && !window.confirm('Começar uma nova partida? Exporte o PGN se quiser manter a atual.')) return;
  game = new Chess();
  claimed = false;
  selected = null;
  review = null;
  notice = '';
  persist();
  render();
});
$('#back').addEventListener('click', () => moveReview((review ?? played.length) - 1));
$('#forward').addEventListener('click', () => moveReview((review ?? played.length) + 1));
$('#replay-end').addEventListener('click', () => moveReview(played.length));
$('#cancel-promotion').addEventListener('click', () => $('#promotion').close());
$('#promotion').addEventListener('close', () => {
  if (promotion) {
    promotion = null;
    focusSquare(cursor);
  }
});
$('#import').addEventListener('click', () => {
  $('#pgn').value = '';
  text('#pgnError', '');
  $('#pgnDialog').showModal();
});
$('#close-pgn').addEventListener('click', () => $('#pgnDialog').close());
$('#pgnForm').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const input = $('#pgn').value.trim();
    if (!input) throw new Error();
    const imported = new Chess();
    imported.loadPgn(input);
    game = imported;
    selected = null;
    claimed = false;
    review = null;
    notice = 'Partida importada.';
    $('#pgnDialog').close();
    persist();
    render();
  } catch {
    text('#pgnError', 'O conteúdo não é um PGN válido.');
  }
});
$('#export').addEventListener('click', () => {
  game.setHeader('Result', result(game, played, claimed)?.token ?? '*');
  download('partida-de-xadrez.pgn', 'application/x-chess-pgn', game.pgn());
});
render();
