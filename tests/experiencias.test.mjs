
import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, quote } from '../simulador-locacao/model.mjs';
import { session, place, cancel } from '../swift/model.mjs';
import { visible, backup, migrate } from '../post-it/model.mjs';
import { Chess } from '../xadrez/vendor/chess.mjs';
import { puzzles, result, claimable } from '../xadrez/rules.mjs';
import { createMatch, match, showPoints } from '../tenis/model.mjs';

test('a cotação coincide com a API e discrimina o custo por evento, pessoa e hora', () => {
  assert.equal(quote(initial).total, 203000);
  const itemized = quote({ ...initial, guests: 70, space: 'jardim', extras: ['cafe','luz','cafe'] });
  assert.equal(itemized.total, 356800);
  assert.equal(itemized.overflow, 5);
  assert.equal(itemized.items.length, 2);
  assert.throws(() => quote({ ...initial, guests: 2.5 }), RangeError);
});
test('fila da academia respeita a ordem de entrada e cancela membros em espera', () => {
  const key = '2026-12-14|pilates';
  const first = place({}, key, 'lia', 2);
  assert.equal(first.status, 'waiting');
  assert.equal(place(first.state, key, 'lia', 2).status, 'duplicate');
  const second = place(first.state, key, 'jo', 2);
  const next = cancel(second.state, key, 'iara');
  assert.equal(next.promoted, 'lia');
  assert.deepEqual(session(next.state, key), { bookings: ['nara','lia'], waitlist: ['jo'] });
  assert.deepEqual(session(cancel(next.state, key, 'jo').state, key).waitlist, []);
});
test('notas antigas são preservadas e a busca ignora acentos', () => {
  const notes = migrate([{ number: 3, text: 'Orçamento\nManter em arquivo', minimized: false }]);
  assert.equal(notes[0].title, 'Orçamento');
  assert.equal(visible(notes, 'orcamento').length, 1);
  assert.equal(backup({version:2,notes}).length, 1);
  assert.throws(() => backup({version:2,notes:[...notes,...notes]}), /duplicados/);
  assert.throws(() => backup({version:1,notes}), /Mural/);
});
test('xadrez oferece en passant, roque, promoção e mate válidos', () => {
  const game = new Chess();
  for (const san of ['e4','a6','e5','d5']) game.move(san);
  assert.ok(game.moves({ square:'e5' }).includes('exd6'));
  game.move('exd6');
  assert.equal(game.get('d5'), undefined);
  const targets = ['Qg7#','O-O','a8=N'];
  for (const [index,puzzle] of puzzles.entries()) {
    const board = new Chess(puzzle.fen);
    assert.ok(puzzle.solved(board, board.move(targets[index])));
  }
});
test('mesa reconhece reivindicação por 3 repetições e empate automático por 5', () => {
  const board = new Chess();
  for (let i=0;i<2;i++) for (const san of ['Nf3','Nf6','Ng1','Ng8']) board.move(san);
  assert.ok(claimable(board));
  assert.equal(result(board, board.history({verbose:true})), null);
  assert.equal(result(board, board.history({verbose:true}), true).token, '1/2-1/2');
  for (let i=0;i<2;i++) for (const san of ['Nf3','Nf6','Ng1','Ng8']) board.move(san);
  assert.match(result(board, board.history({verbose:true})).label, /quíntupla/);
});
const points = (...list) => list.map(side => ({side}));
const game = side => points(side,side,side,side);
const tie = Array.from({length:12},(_,index) => game(index%2)).flat();
test('tênis fecha game após iguais e vantagem e troca o saque', () => {
  const config = createMatch();
  const deuce = points(0,1,0,1,0,1);
  assert.deepEqual(showPoints(match(config,deuce)), ['40','40']);
  assert.deepEqual(showPoints(match(config,[...deuce,{side:0}])), ['AD','40']);
  const closed = match(config,[...deuce,...points(0,0)]);
  assert.deepEqual(closed.games,[1,0]);
  assert.equal(closed.server,1);
  assert.throws(() => match(config,[{side:1,kind:'ace'}]), /saque/);
});
test('tênis alterna saque no tie-break, fecha set e respeita o tie-break de 10 no set final', () => {
  const config = createMatch({finalTiebreak:10});
  assert.deepEqual(match(config,tie).games, [6,6]);
  assert.equal(match(config,[...tie,...points(0)]).server,1);
  assert.equal(match(config,[...tie,...points(0,0)]).server,1);
  assert.equal(match(config,[...tie,...points(0,0,0)]).server,0);
  const winTie = match(config,[...tie,...points(0,0,0,0,0,0,0)]);
  assert.deepEqual(winTie.completed, [{games:[7,6],tie:[7,0]}]);
  assert.equal(winTie.server,1);
  const startFinal = [...Array.from({length:6},()=>game(0)).flat(),...Array.from({length:6},()=>game(1)).flat(),...tie];
  assert.equal(match(config,startFinal).tiebreak.goal,10);
  assert.equal(match(config,[...startFinal,...Array.from({length:9},()=>({side:1}))]).winner,null);
  assert.equal(match(config,[...startFinal,...Array.from({length:10},()=>({side:1}))]).winner,1);
});
