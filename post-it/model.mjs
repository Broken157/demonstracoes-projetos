
export const lanes = [
  { id: 'todo', title: 'A fazer' }, { id: 'doing', title: 'Em andamento' }, { id: 'done', title: 'Concluídas' }
];
export const colors = ['lilac', 'yellow', 'mint', 'peach'];
export function normalize(note) {
  const title = typeof note?.title === 'string' ? note.title.trim() : '';
  const body = typeof note?.body === 'string' ? note.body.trim() : '';
  if (typeof note?.id !== 'string' || !note.id || !title || title.length > 80 || body.length > 2000
      || !lanes.some(lane => lane.id === note.lane)) throw new TypeError('O arquivo contém uma nota inválida.');
  const due = typeof note.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(note.due) ? note.due : '';
  return {
    id: note.id, title, body, lane: note.lane, color: colors.includes(note.color) ? note.color : colors[0],
    tag: typeof note.tag === 'string' ? note.tag.trim().slice(0, 30) : '',
    due, pinned: note.pinned === true
  };
}
export function backup(raw) {
  if (raw?.version !== 2 || !Array.isArray(raw.notes) || raw.notes.length > 500) {
    throw new TypeError('Escolha um arquivo de backup do Mural de Notas com até 500 notas.');
  }
  const notes = raw.notes.map(normalize);
  if (new Set(notes.map(note => note.id)).size !== notes.length) {
    throw new TypeError('O backup contém identificadores duplicados.');
  }
  return notes;
}
export function migrate(old) {
  if (!Array.isArray(old)) return [];
  const ids = new Set();
  return old.flatMap(entry => {
    if (!entry || !Number.isSafeInteger(entry.number) || typeof entry.text !== 'string' || !entry.text.trim()
        || ids.has(entry.number)) return [];
    ids.add(entry.number);
    const text = entry.text.trim();
    return [normalize({
      id: 'post-it-' + entry.number, title: text.split('\n')[0].trim().slice(0, 80), body: text.slice(0, 2000),
      lane: entry.minimized ? 'done' : 'todo', color: 'yellow', tag: 'Importada'
    })];
  }).slice(0, 500);
}
export function visible(notes, query) {
  const clean = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const term = clean(query.trim());
  return notes.filter(note => !term || clean([note.title, note.body, note.tag].join(' ')).includes(term))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
}
