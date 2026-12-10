import { button, element } from '../project-kit.mjs';
import { Chess } from '../xadrez/vendor/chess.mjs';
import { puzzles } from '../xadrez/rules.mjs';
import { createMatch, match, showPoints } from '../tenis/model.mjs';

const names = { r: 'torre', n: 'cavalo', b: 'bispo', q: 'dama', k: 'rei', p: 'peão' };
const pieces = { r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟' };

export function chess(root, status) {
  const puzzle = puzzles[0];
  const game = new Chess(puzzle.fen);
  const board = element('div', '', 'mini-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Tabuleiro de xadrez');
  const squares = [];
  let selected = null;
  let cursor = 13; // f7

  function paint() {
    const moves = selected ? game.moves({ square: selected, verbose: true }) : [];
    for (const [index, square] of squares.entries()) {
      const piece = game.get(square.dataset.square);
      square.textContent = piece ? pieces[piece.type] : '';
      square.dataset.piece = piece?.color ?? '';
      square.tabIndex = index === cursor ? 0 : -1;
      square.setAttribute('aria-label', square.dataset.square + (piece ? ', ' + names[piece.type] + (piece.color === 'w' ? ' branca' : ' preta') : ', vazia'));
      square.setAttribute('aria-pressed', String(selected === square.dataset.square));
      square.classList.toggle('target', moves.some(move => move.to === square.dataset.square));
    }
  }

  function reset() {
    game.load(puzzle.fen);
    selected = null;
    cursor = 13;
    status.textContent = 'As brancas jogam. Encontre um lance de xeque-mate.';
    paint();
  }

  function choose(index) {
    cursor = index;
    const cell = squares[index].dataset.square;
    if (game.isCheckmate()) return;
    const move = selected && game.moves({ square: selected, verbose: true }).find(candidate => candidate.to === cell);
    if (move) {
      game.move(move);
      selected = null;
      status.textContent = game.isCheckmate()
        ? move.san + ' · Xeque-mate! Desafio resolvido.'
        : move.san + ' · Lance legal, mas as pretas ainda têm resposta. Reinicie para tentar de novo.';
    } else if (game.turn() === 'w') {
      selected = selected !== cell && game.get(cell)?.color === 'w' ? cell : null;
      status.textContent = selected ? 'Peça em ' + cell + '. Escolha um dos destinos destacados.' : 'Selecione uma peça branca.';
    }
    paint();
  }

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const index = row * 8 + col;
      const square = button('', () => choose(index), (row + col) % 2 ? 'square shade' : 'square');
      square.dataset.square = 'abcdefgh'[col] + (8 - row);
      squares.push(square);
      board.append(square);
    }
  }
  board.addEventListener('keydown', event => {
    const offsets = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const index = squares.indexOf(event.target);
    const next = index + offset;
    if (next < 0 || next > 63 || (Math.abs(offset) === 1 && Math.floor(next / 8) !== Math.floor(index / 8))) return;
    cursor = next;
    paint();
    squares[next].focus();
  });
  const resetButton = button('Reiniciar posição', reset);
  root.append(board, status, resetButton);
  reset();
}

export function tennis(root, status) {
  const config = createMatch();
  const deuce = Array.from({ length: 6 }, (_, index) => ({ side: index % 2 }));
  let events = [...deuce];
  const score = element('div', '', 'mini-score');
  const display = config.names.map(name => {
    const panel = element('div');
    const points = element('strong');
    const games = element('small');
    panel.append(element('span', name), points, games);
    score.append(panel);
    return { points, games };
  });
  function paint() {
    const state = match(config, events);
    const points = showPoints(state);
    display.forEach((cell, index) => {
      cell.points.textContent = points[index];
      cell.games.textContent = state.games[index] + ' games · ' + state.sets[index] + ' sets';
    });
    const last = state.trail.at(-1);
    status.textContent = [last?.transition === 'game' ? 'Game para ' + config.names[last.side] + '. ' : '',
      'Placar ' + points.join(' a ') + '. Saque de ' + config.names[state.server] + '.'].join('');
  }
  const controls = element('div', '', 'mini-controls');
  controls.append(...config.names.map((name, side) => button('Ponto · ' + name, () => {
    if (match(config, events).winner !== null) return;
    events.push({ side });
    paint();
  })), button('Voltar a 40–40', () => { events = [...deuce]; paint(); }));
  root.append(score, controls, status);
  paint();
}

export function calculator(root, status) {
  const screen = element('div', '', 'mini-calc-screen');
  const expression = element('span', 'Divisão inteira');
  const display = element('strong', '0');
  screen.append(expression, display);
  const keypad = element('div', '', 'mini-keypad');
  const operations = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  let shown = '0', pending = null, resetInput = false, error = false;

  function checked(value) {
    if (value < -2147483648n || value > 2147483647n) throw new RangeError('Valor fora do intervalo int do Java.');
    return value.toString();
  }
  function press(key) {
    status.textContent = '';
    try {
      if (key === 'C') {
        shown = '0';
        pending = null;
        resetInput = false;
        error = false;
        expression.textContent = 'Divisão inteira';
      } else if (/^[0-9]$/.test(key)) {
        shown = checked(BigInt(resetInput || shown === '0' ? key : shown + key));
        if (error) expression.textContent = 'Divisão inteira';
        error = false;
        resetInput = false;
      } else if (Object.hasOwn(operations, key) && !error) {
        if (pending && !resetInput) press('=');
        if (error) return;
        pending = { left: BigInt(shown), key };
        resetInput = true;
        expression.textContent = shown + ' ' + key;
      } else if (key === '=' && pending && !resetInput) {
        const right = BigInt(shown);
        expression.textContent = pending.left + ' ' + pending.key + ' ' + right + ' =';
        if (pending.key === '÷' && !right) throw new RangeError('Divisão por zero.');
        shown = checked(operations[pending.key](pending.left, right));
        pending = null;
        resetInput = true;
        status.textContent = 'Resultado ' + shown + '.';
      }
    } catch (exception) {
      shown = '0';
      pending = null;
      resetInput = true;
      error = true;
      status.textContent = exception.message;
    }
    display.textContent = error ? 'Erro' : shown;
    for (const keyButton of keypad.querySelectorAll('[aria-pressed]')) {
      keyButton.setAttribute('aria-pressed', String(keyButton.textContent === pending?.key));
    }
  }
  for (const key of ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', 'C', '0', '=', '+']) {
    const control = button(key, () => press(key));
    if (Object.hasOwn(operations, key)) control.setAttribute('aria-pressed', 'false');
    if (key === 'C') control.setAttribute('aria-label', 'C, limpar');
    keypad.append(control);
  }
  keypad.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = { '/': '÷', '*': '×', '-': '−', Escape: 'C' }[event.key] ?? event.key;
    if (!/^[0-9=+−×÷C]$/.test(key)) return;
    event.preventDefault();
    press(key);
  });
  root.append(screen, keypad, status);
}
