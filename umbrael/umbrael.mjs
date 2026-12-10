import { $, $$, button, element, text } from '../project-kit.mjs';
import { classify, examples } from './comandos.mjs';

const input = $('#command');
const history = [];
let pending;
let selected = '';

const labels = {
  local: 'Executado localmente',
  confirm: 'Aguardando confirmação',
  confirmed: 'Abertura simulada',
  cancelled: 'Encaminhamento cancelado',
  unavailable: 'Sem ação',
  idle: 'À espera de um comando'
};

function paint(state) {
  const decision = state?.decision;
  const kind = state?.state ?? 'idle';
  $('#result').dataset.state = kind;
  text('#sent', state?.command ?? '—');
  text('#action', decision?.action ?? '—');
  text('#state', labels[kind]);
  $('#confirm-actions').hidden = kind !== 'confirm';
  if (kind === 'confirm') {
    text('#result-label', 'Confirmar encaminhamento');
    text('#value', decision.target);
    text('#note', decision.query
      ? 'Consulta: “' + decision.query + '”. A simulação não envia o texto.'
      : 'No Android, o app oficial precisa estar instalado.');
    return;
  }
  text('#result-label', kind === 'local' ? 'Resposta local' : 'Resultado');
  text('#value', decision?.value ?? (kind === 'idle' ? 'Escolha um comando.' : labels[kind]));
  if (kind === 'confirmed') text('#note', 'Destino: ' + decision.target + '. A página não abriu outro aplicativo.');
  else if (kind === 'cancelled') text('#note', 'O comando foi encerrado sem encaminhamento.');
  else text('#note', decision?.note ?? '');
}

function renderHistory() {
  const nodes = history.map(entry => {
    const row = element('li');
    row.append(element('span', entry.command), element('small', labels[entry.state]));
    return row;
  });
  if (!nodes.length) nodes.push(element('li', 'Nenhum comando nesta sessão.'));
  $('#history').replaceChildren(...nodes);
  text('#history-count', String(history.length));
}

function execute(command) {
  if (pending) pending.state = 'cancelled';
  const decision = classify(command);
  const entry = { command: command.trim(), decision, state: decision.kind };
  pending = decision.kind === 'confirm' ? entry : undefined;
  history.unshift(entry);
  if (history.length > 12) history.pop();
  selected = command;
  paint(entry);
  renderHistory();
  for (const control of $$('[data-command]')) {
    control.setAttribute('aria-pressed', String(control.dataset.command === selected));
  }
}

function settle(state) {
  if (!pending) return;
  pending.state = state;
  paint(pending);
  pending = undefined;
  renderHistory();
  input.focus();
}

for (const group of new Set(examples.map(example => example.group))) {
  const section = element('div', '', 'example-group');
  section.append(element('h3', group));
  const rows = element('div');
  for (const example of examples.filter(item => item.group === group)) {
    const control = button(example.label, () => {
      input.value = example.command;
      execute(input.value);
      if (matchMedia('(max-width: 800px)').matches) $('#result').scrollIntoView({ block: 'nearest' });
    });
    control.dataset.command = example.command;
    control.setAttribute('aria-pressed', 'false');
    const arrow = element('span', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    control.append(arrow);
    rows.append(control);
  }
  section.append(rows);
  $('#examples').append(section);
}
$('#command-form').addEventListener('submit', event => {
  event.preventDefault();
  execute(input.value);
});
$('#confirm').addEventListener('click', () => settle('confirmed'));
$('#cancel').addEventListener('click', () => settle('cancelled'));
$('#clear').addEventListener('click', () => {
  pending = undefined;
  history.length = 0;
  selected = '';
  input.value = '';
  paint();
  renderHistory();
  for (const control of $$('[data-command]')) control.setAttribute('aria-pressed', 'false');
  input.focus();
});
execute(input.value);
