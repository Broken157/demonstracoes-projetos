
import { $, element, text, button, read, store, download, uid } from '../project-kit.mjs';
import { lanes, normalize, backup, migrate, visible } from './model.mjs';

const key = 'mural.postit.v2';
const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const seed = [
  ['Planejar a semana', 'Definir as três prioridades e organizar os compromissos.', 'todo', 'yellow', 'Planejamento', true],
  ['Estudar para a prova', 'Revisar os exercícios e anotar as dúvidas.', 'todo', 'mint', 'Estudos', false],
  ['Organizar arquivos', 'Separar referências, notas e versões finais.', 'todo', 'peach', 'Organização', false],
  ['Escrever relatório', 'Concluir a primeira versão e revisar os dados.', 'doing', 'lilac', 'Trabalho', true],
  ['Montar apresentação', 'Estruturar a abertura e escolher os exemplos.', 'doing', 'yellow', 'Projeto', false],
  ['Ler o livro do clube', 'Avançar até o próximo capítulo.', 'doing', 'mint', 'Leitura', false],
  ['Responder mensagens', 'Dar retorno às pessoas que aguardavam revisão.', 'done', 'mint', 'Comunicação', false],
  ['Revisar o orçamento', 'Conferir os valores e atualizar o controle.', 'done', 'peach', 'Finanças', false],
  ['Preparar materiais', 'Separar referências para o próximo encontro.', 'done', 'lilac', 'Projeto', false]
].map(([title, body, lane, color, tag, pinned], i) => normalize({ id: 'sample-' + i, title, body, lane, color, tag, pinned }));

const migrated = migrate(read('postit.notes.v1', []));
let notes;
try { notes = backup(read(key, undefined)); }
catch { notes = migrated.length ? migrated : seed; }

const editor = $('#editor');
const form = $('#editor-form');
let editing = null;
let priorFocus;
let moved = null;
let removed = null;

function persist() {
  if (!store(key, { version: 2, notes })) text('#status', 'O navegador não conseguiu gravar as notas. Faça um backup.');
}
function changeLane(id, lane) {
  const entry = notes.find(note => note.id === id);
  if (!entry || entry.lane === lane || !lanes.some(item => item.id === lane)) return;
  notes = notes.map(note => note.id === id ? { ...note, lane } : note);
  render();
  persist();
  text('#status', 'Nota movida para ' + lanes.find(item => item.id === lane).title + '.');
  return true;
}
function openNote(note, suggested = 'todo') {
  editing = note?.id ?? null;
  priorFocus = document.activeElement;
  text('#editor-title', note ? 'Editar nota' : 'Nova nota');
  form.reset();
  for (const field of ['title', 'body', 'tag', 'due']) form.elements[field].value = note?.[field] ?? '';
  form.elements.lane.value = note?.lane ?? suggested;
  form.elements.color.value = note?.color ?? 'lilac';
  $('#delete').hidden = !editing;
  editor.showModal();
  form.elements.title.focus();
}
function card(note) {
  const article = element('article', '', 'note ' + note.color);
  article.dataset.note = note.id;
  article.draggable = true;
  article.addEventListener('dragstart', event => {
    if (!event.dataTransfer) return;
    moved = note.id;
    event.dataTransfer.setData('text/plain', note.id);
    event.dataTransfer.effectAllowed = 'move';
  });
  article.addEventListener('dragend', () => { moved = null; });
  const header = element('div', '', 'note-head');
  const title = button(note.title, () => openNote(note), 'note-title');
  const pin = button(note.pinned ? 'Fixada' : 'Fixar', () => {
    notes = notes.map(current => current.id === note.id ? { ...current, pinned: !current.pinned } : current);
    render();
    persist();
    findNote(note.id)?.querySelector('.pin')?.focus();
  }, 'pin');
  pin.setAttribute('aria-pressed', String(note.pinned));
  pin.setAttribute('aria-label', (note.pinned ? 'Desafixar ' : 'Fixar ') + note.title);
  header.append(title, pin);
  article.append(header);
  if (note.body) article.append(element('p', note.body.length > 155 ? note.body.slice(0, 152) + '…' : note.body));
  const foot = element('div', '', 'note-bottom');
  if (note.tag) foot.append(element('span', note.tag, 'tag'));
  if (note.due) {
    const parsed = new Date(note.due + 'T12:00:00');
    if (!Number.isNaN(parsed.valueOf())) {
      const due = element('time', date.format(parsed));
      due.dateTime = note.due;
      foot.append(due);
    }
  }
  if (foot.childElementCount) article.append(foot);
  const move = element('select', '', 'move');
  move.setAttribute('aria-label', 'Mover ' + note.title);
  for (const lane of lanes) {
    const option = element('option', lane.title);
    option.value = lane.id;
    move.append(option);
  }
  move.value = note.lane;
  move.addEventListener('change', () => {
    changeLane(note.id, move.value);
    findNote(note.id)?.querySelector('.move')?.focus();
  });
  article.append(move);
  return article;
}
function findNote(id) {
  return [...$('#board').querySelectorAll('[data-note]')].find(node => node.dataset.note === id);
}
function render() {
  const query = $('#search').value;
  const matching = visible(notes, query);
  text('#count', matching.length + (matching.length === 1 ? ' nota' : ' notas') +
    (query.trim() ? ' encontrada' + (matching.length === 1 ? '' : 's') : ' no mural'));
  $('#board').replaceChildren(...lanes.map(lane => {
    const list = matching.filter(note => note.lane === lane.id);
    const column = element('section', '', 'lane');
    const title = element('h2', lane.title);
    title.id = 'lane-' + lane.id;
    title.append(element('span', String(list.length)));
    column.setAttribute('aria-labelledby', title.id);
    column.addEventListener('dragover', event => {
      if (!moved) return;
      event.preventDefault();
      column.classList.add('hover');
    });
    column.addEventListener('dragleave', event => {
      if (!column.contains(event.relatedTarget)) column.classList.remove('hover');
    });
    column.addEventListener('drop', event => {
      if (!moved) return;
      event.preventDefault();
      column.classList.remove('hover');
      changeLane(moved, lane.id);
      moved = null;
    });
    const cards = element('div', '', 'cards');
    cards.append(...list.map(card));
    if (!list.length) cards.append(element('p', 'Nenhuma nota nesta coluna.', 'empty'));
    const add = button('＋ Adicionar nota', () => openNote(null, lane.id), 'adder');
    add.setAttribute('aria-label', 'Adicionar nota em ' + lane.title);
    column.append(title, cards, add);
    return column;
  }));
}
$('#new').addEventListener('click', () => openNote(null));
$('#close').addEventListener('click', () => editor.close());
editor.addEventListener('close', () => {
  if (priorFocus?.isConnected) priorFocus.focus();
  else $('#new').focus();
});
$('#search').addEventListener('input', render);
form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  if (!fields.title.trim()) {
    form.elements.title.setCustomValidity('Informe um título.');
    form.reportValidity();
    form.elements.title.setCustomValidity('');
    return;
  }
  if (!editing && notes.length >= 500) {
    text('#status', 'Remova uma nota antes de adicionar outra.');
    editor.close();
    return;
  }
  const note = normalize({ ...fields, id: editing ?? uid(), pinned: notes.find(item => item.id === editing)?.pinned });
  notes = editing ? notes.map(item => item.id === editing ? note : item) : [note, ...notes];
  text('#status', 'Nota salva.');
  editor.close();
  render();
  persist();
});
$('#delete').addEventListener('click', () => {
  const index = notes.findIndex(item => item.id === editing);
  if (index < 0) return;
  removed = { note: notes[index], index };
  notes = notes.filter(item => item.id !== editing);
  $('#undo').hidden = false;
  text('#status', 'Nota excluída.');
  editor.close();
  render();
  persist();
});
$('#undo').addEventListener('click', () => {
  if (!removed) return;
  notes.splice(removed.index, 0, removed.note);
  removed = null;
  $('#undo').hidden = true;
  text('#status', 'Nota restaurada.');
  render();
  persist();
});
$('#export').addEventListener('click', () => {
  download('mural-de-notas.json', 'application/json', JSON.stringify({ version: 2, notes }, null, 2));
  text('#status', 'Backup do mural preparado.');
});
$('#import').addEventListener('change', async event => {
  try {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 2_000_000) throw new TypeError('O arquivo deve ter até 2 MB.');
    const parsed = JSON.parse(await file.text());
    const restored = Array.isArray(parsed) ? migrate(parsed) : backup(parsed);
    if (Array.isArray(parsed) && restored.length !== parsed.length) throw new TypeError('Backup antigo inválido.');
    if (notes.length && !window.confirm('Substituir as notas deste mural pelo backup?')) return;
    notes = restored;
    removed = null;
    $('#undo').hidden = true;
    text('#status', 'Backup restaurado.');
    render();
    persist();
  } catch (error) {
    text('#status', error instanceof SyntaxError ? 'O arquivo não contém um backup JSON válido.' : error.message);
  } finally {
    event.target.value = '';
  }
});
render();
