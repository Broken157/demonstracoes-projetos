
export const puzzles = [
  { id: 'mate', name: 'Mate em um', prompt: 'Encontre qualquer lance que dê xeque-mate.',
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1', solved: (game) => game.isCheckmate() },
  { id: 'castle', name: 'Proteja o rei', prompt: 'Faça o roque pequeno para colocar o rei em segurança.',
    fen: '4k3/8/8/8/8/8/P7/4K2R w K - 0 1', solved: (_, move) => move.san.startsWith('O-O') },
  { id: 'promotion', name: 'Promoção para cavalo', prompt: 'Promova o peão da coluna a a um cavalo.',
    fen: '7k/P7/6K1/8/8/8/8/8 w - - 0 1', solved: (_, move) => move.promotion === 'n' }
];
const position = fen => fen.split(' ').slice(0, 4).join(' ');
export function result(game, history, claimed = false) {
  if (game.isCheckmate()) return { label: 'Xeque-mate · ' + (game.turn() === 'w' ? 'Pretas vencem' : 'Brancas vencem'), token: game.turn() === 'w' ? '0-1' : '1-0' };
  if (game.isStalemate()) return { label: 'Empate por afogamento', token: '1/2-1/2' };
  if (game.isInsufficientMaterial()) return { label: 'Empate por material insuficiente', token: '1/2-1/2' };
  const current = position(game.fen());
  const states = history.length ? [history[0].before, ...history.map(move => move.after)] : [game.fen()];
  if (states.filter(fen => position(fen) === current).length >= 5) {
    return { label: 'Empate por repetição quíntupla', token: '1/2-1/2' };
  }
  if (Number(game.fen().split(' ')[4]) >= 150) return { label: 'Empate pela regra dos 75 lances', token: '1/2-1/2' };
  if (claimed && claimable(game)) return { label: 'Empate reivindicado', token: '1/2-1/2' };
  return null;
}
export const claimable = game => game.isThreefoldRepetition() || game.isDrawByFiftyMoves();
