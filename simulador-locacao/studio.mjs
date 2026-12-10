
import { $, $$, brl, element, text, read, store, button, csvCell, download, uid } from '../project-kit.mjs';
import { initial, quote, spaces, services } from './model.mjs';

const key = 'eventos.estudio.v1';
const stored = read(key, {});
let draft = { ...initial, ...stored?.draft };
let scenarios = Array.isArray(stored?.scenarios) ? stored.scenarios.filter(item => {
  try { return typeof item.id === 'string' && Boolean(quote(item.draft)); } catch { return false; }
}) : [];
let latest;
const comparing = new Set();
const form = $('#event-form');
const units = { evento: 'por evento', hora: 'por hora', pessoa: 'por pessoa' };
const message = (value) => text('#feedback', value);

function persist() {
  if (!store(key, { draft, scenarios })) message('O navegador não conseguiu gravar neste dispositivo.');
}
function infoRow(label, value) {
  const row = element('div');
  row.append(element('dt', label), element('dd', value));
  return row;
}
function buildOptions() {
  for (const space of spaces) {
    const label = element('label', '', 'venue');
    const input = element('input');
    Object.assign(input, { type: 'radio', name: 'space', value: space.id });
    const heading = element('strong', space.name);
    label.append(input, element('span', '', 'scene ' + space.theme), heading,
      element('small', space.detail + ' · até ' + space.capacity + ' pessoas'),
      element('b', brl(space.rate) + ' / h'));
    $('#venues').append(label);
  }
  for (const service of services) {
    const label = element('label', '', 'service');
    const copy = element('span');
    copy.append(element('strong', service.name), element('small', units[service.basis]));
    const toggle = element('span', '', 'switch');
    const input = element('input');
    Object.assign(input, { type: 'checkbox', name: 'extras', value: service.id });
    toggle.append(element('b', brl(service.rate)), input);
    label.append(copy, toggle);
    $('#extras').append(label);
  }
}
function writeForm() {
  for (const field of ['name', 'guests', 'hours']) form.elements[field].value = draft[field];
  for (const field of $$('[name="space"]')) field.checked = field.value === draft.space;
  for (const field of $$('[name="extras"]')) field.checked = draft.extras.includes(field.value);
}
function updateTotals() {
  try {
    latest = quote(draft);
    const cost = latest;
    text('#quote-total', brl(cost.total));
    text('#event-size', 'Evento ' + cost.category.toLowerCase() + ' · ' + cost.guests + ' convidados');
    $('#detail').replaceChildren(
      infoRow(cost.space.name + ' · ' + cost.hours + ' h', brl(cost.base)),
      infoRow('Desconto · ' + cost.rate + '%', '−' + brl(cost.discount)),
      ...cost.items.map(item => infoRow(item.name + ' × ' + item.quantity, brl(item.total))),
      infoRow('Total estimado', brl(cost.total))
    );
    $('#capacity').hidden = !cost.overflow;
    text('#capacity', cost.overflow ? 'Este espaço comporta ' + cost.space.capacity + ' pessoas. Considere uma opção maior.' : '');
  } catch (error) {
    latest = null;
    text('#quote-total', '—');
    text('#event-size', error.message);
    $('#detail').replaceChildren();
    $('#capacity').hidden = true;
  }
  for (const id of ['#save', '#export', '#print']) $(id).disabled = !latest;
}
function title(saved) {
  return String(saved.draft.name ?? '').trim() || 'Evento sem nome';
}
function renderScenarios() {
  const node = $('#saved');
  text('#scenario-count', scenarios.length);
  node.replaceChildren();
  if (!scenarios.length) node.append(element('p', 'Os cenários salvos aparecem aqui.'));
  else {
    const list = element('div', '', 'saved-list');
    for (const saved of scenarios) {
      const card = element('article', '', 'saved-card');
      const result = quote(saved.draft);
      const compareLabel = element('label', '', 'compare');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = comparing.has(saved.id);
      checkbox.setAttribute('aria-label', 'Comparar ' + title(saved));
      checkbox.addEventListener('change', () => {
        if (checkbox.checked && comparing.size >= 2) {
          checkbox.checked = false;
          message('Selecione apenas dois cenários para comparar.');
          return;
        }
        if (checkbox.checked) comparing.add(saved.id);
        else comparing.delete(saved.id);
        renderComparison();
      });
      compareLabel.append(checkbox, element('span', 'Comparar'));
      const actions = element('div', '', 'saved-actions');
      actions.append(button('Abrir', () => {
        draft = { ...saved.draft };
        writeForm();
        updateTotals();
        persist();
        $('#orcamento').scrollIntoView();
        form.elements.name.focus({ preventScroll: true });
      }), button('Excluir', () => {
        scenarios = scenarios.filter(item => item.id !== saved.id);
        comparing.delete(saved.id);
        renderScenarios();
        persist();
        message('Cenário removido.');
      }));
      card.append(element('strong', title(saved)),
        element('p', result.space.name + ' · ' + brl(result.total)), compareLabel, actions);
      list.append(card);
    }
    node.append(list);
  }
  renderComparison();
}
function renderComparison() {
  const box = $('#comparison');
  const selected = scenarios.filter(item => comparing.has(item.id));
  box.hidden = selected.length !== 2;
  if (box.hidden) return;
  const first = quote(selected[0].draft);
  const second = quote(selected[1].draft);
  const table = element('table');
  const header = element('thead');
  const columns = element('tr');
  for (const value of ['Item', ...selected.map(title)]) {
    const column = element('th', value);
    column.scope = 'col';
    columns.append(column);
  }
  header.append(columns);
  const body = element('tbody');
  for (const [name, ...values] of [
    ['Espaço', first.space.name, second.space.name], ['Convidados', first.guests, second.guests],
    ['Serviços', brl(first.extras), brl(second.extras)], ['Total estimado', brl(first.total), brl(second.total)]
  ]) {
    const row = element('tr');
    const label = element('th', name);
    label.scope = 'row';
    row.append(label, ...values.map(value => element('td', value)));
    body.append(row);
  }
  table.append(header, body);
  box.replaceChildren(element('p', 'Diferença entre os totais: ' + brl(Math.abs(first.total - second.total))), table);
}

try { quote(draft); } catch { draft = { ...initial }; }
if (!Array.isArray(draft.extras)) draft.extras = [...initial.extras];
buildOptions();
writeForm();
updateTotals();
renderScenarios();
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', () => {
  const inputs = new FormData(form);
  draft = { name: String(inputs.get('name')).trim().slice(0, 80), guests: inputs.get('guests'), hours: inputs.get('hours'),
    space: inputs.get('space'), extras: inputs.getAll('extras') };
  updateTotals();
  if (latest) persist();
});
$('#save').addEventListener('click', () => {
  if (!latest) return;
  if (scenarios.length >= 20) { message('Exclua um cenário antes de salvar outro.'); return; }
  scenarios.unshift({ id: uid(), draft: { ...draft } });
  message('Cenário salvo. Abra a seção Cenários para comparar.');
  persist();
  renderScenarios();
});
$('#print').addEventListener('click', () => window.print());
$('#export').addEventListener('click', () => {
  if (!latest) return;
  const rows = [['Evento', title({ draft })], ['Espaço', latest.space.name], ['Convidados', latest.guests],
    ['Item', 'Valor'], ['Aluguel', brl(latest.base)], ['Desconto', brl(-latest.discount)],
    ...latest.items.map(item => [item.name + ' × ' + item.quantity, brl(item.total)]), ['Total registrado', brl(latest.total)]];
  download('orcamento-de-evento.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.map(row => row.map(csvCell).join(';')).join('\r\n'));
});
