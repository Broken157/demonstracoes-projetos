import { button, element } from '../project-kit.mjs';

export function compareDesign(root) {
  const header = element('p', 'Página não encontrada · Figma e captura da revisão F4');
  const label = element('label', '', 'palco-comparar-controle');
  const range = element('input');
  range.type = 'range';
  range.min = 0;
  range.max = 100;
  range.value = 50;
  label.append(element('span', 'Comparar as duas versões'), range);
  const compare = element('div', '', 'palco-comparacao');
  compare.setAttribute('role', 'img');
  compare.setAttribute('aria-label', 'Tela de página não encontrada nas versões Figma e F4');
  for (const [className, title] of [['f4', 'Implementação F4'], ['figma', 'Figma']]) {
    const image = element('div', '', 'palco-quadro ' + className);
    image.append(element('span', title));
    compare.append(image);
  }
  const cursor = element('i', '', 'palco-divisoria');
  cursor.setAttribute('aria-hidden', 'true');
  compare.append(cursor);
  const note = element('p', '', 'palco-comparar-nota');
  note.setAttribute('role', 'status');
  const decisions = [
    ['Mensagem', 'O protótipo sugere atualizar ou conferir o endereço. A F4 resume a orientação em duas linhas.'],
    ['Recuperação', 'As duas versões oferecem voltar ou ir ao início. Na F4, o rótulo da ação secundária ficou mais curto.']
  ];
  const controls = element('div', '', 'mini-controls');
  const choices = decisions.map(([name], index) => button(name, () => explain(index)));
  controls.append(...choices);
  function explain(index) {
    choices.forEach((control, position) => control.setAttribute('aria-pressed', String(position === index)));
    compare.dataset.focus = index ? 'acoes' : 'mensagem';
    note.textContent = decisions[index][1];
  }
  function split() {
    compare.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + '% do protótipo Figma');
  }
  range.addEventListener('input', split);
  root.append(header, label, compare, controls, note);
  split();
  explain(0);
}

const vale = document.querySelector('#vale-da-trama');
vale?.addEventListener('toggle', async () => {
  const root = vale.querySelector('.vale-revela');
  if (!vale.open || root.hasAttribute('data-carregado')) return;
  root.setAttribute('data-carregado', '');
  try {
    const { mountVale } = await import('./vale.mjs?v=vale-camera');
    mountVale(root);
  } catch {
    root.append(element('p', 'A maquete está indisponível nesta visita.'));
  }
});
if (vale && location.hash === '#vale-da-trama') vale.open = true;
