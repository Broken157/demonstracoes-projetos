
export function createMatch({ names = ['Jogador A', 'Jogador B'], bestOf = 3, starter = 0, finalTiebreak = 7 } = {}) {
  if (![3, 5].includes(bestOf) || ![0, 1].includes(starter) || ![7, 10].includes(finalTiebreak)) {
    throw new RangeError('Formato de partida inválido.');
  }
  const clean = [0, 1].map(i => String(names[i] ?? '').trim().slice(0, 30) || 'Jogador ' + (i ? 'B' : 'A'));
  return { names: clean, bestOf, starter, finalTiebreak };
}
export function match(config, events = []) {
  const state = {
    config, sets: [0, 0], games: [0, 0], points: [0, 0], completed: [],
    server: config.starter, tiebreak: null, winner: null, trail: [],
    stats: [0, 1].map(() => ({ points: 0, served: 0, wonServing: 0, aces: 0, doubleFaults: 0 }))
  };
  const need = Math.floor(config.bestOf / 2) + 1;

  function finishSet(side, tie = null) {
    state.completed.push({ games: [...state.games], tie });
    state.sets[side]++;
    state.games.fill(0);
    if (state.sets[side] === need) state.winner = side;
  }
  for (const event of events) {
    if (state.winner !== null) break;
    const side = event.side;
    if (side !== 0 && side !== 1) throw new RangeError('Jogador inválido.');
    const server = state.server;
    const kind = event.kind ?? 'rally';
    if (!['rally', 'ace', 'fault'].includes(kind)
        || (kind === 'ace' && side !== server) || (kind === 'fault' && side === server)) {
      throw new RangeError('Resultado incompatível com o saque.');
    }
    state.stats[side].points++;
    state.stats[server].served++;
    if (side === server) state.stats[side].wonServing++;
    if (kind === 'ace') state.stats[side].aces++;
    if (kind === 'fault') state.stats[server].doubleFaults++;
    state.points[side]++;
    const other = 1 - side;
    let transition = 'ponto';
    if (state.tiebreak) {
      if (state.points[side] >= state.tiebreak.goal && state.points[side] - state.points[other] >= 2) {
        const tie = [...state.points];
        state.games[side]++;
        state.server = 1 - state.tiebreak.starter;
        state.points.fill(0);
        state.tiebreak = null;
        finishSet(side, tie);
        transition = state.winner === null ? 'set' : 'partida';
      } else {
        const played = state.points[0] + state.points[1];
        state.server = (state.tiebreak.starter + Math.floor((played + 1) / 2)) % 2;
      }
    } else if (state.points[side] >= 4 && state.points[side] - state.points[other] >= 2) {
      state.games[side]++;
      state.server = 1 - server;
      state.points.fill(0);
      transition = 'game';
      if (state.games[side] >= 6 && state.games[side] - state.games[other] >= 2) {
        finishSet(side);
        transition = state.winner === null ? 'set' : 'partida';
      } else if (state.games.every(games => games === 6)) {
        const decider = state.sets.every(sets => sets === need - 1);
        state.tiebreak = { starter: state.server, goal: decider ? config.finalTiebreak : 7 };
        transition = 'tie-break';
      }
    }
    state.trail.push({ side, kind, transition });
  }
  return state;
}
export function showPoints(state) {
  const [a, b] = state.points;
  if (state.tiebreak) return [String(a), String(b)];
  if (a >= 3 && b >= 3) {
    if (a === b) return ['40', '40'];
    return a > b ? ['AD', '40'] : ['40', 'AD'];
  }
  const units = ['0', '15', '30', '40'];
  return [units[a], units[b]];
}
