import { $, $$, brl, button, csvCell, download, element, read, store, text } from '../project-kit.mjs';
import { byCategory, difference, filterOrders, itemTotal, monthOf, percentChange, previousMonth, summarize } from './model.mjs';

const orders = await fetch('./pedidos.json').then(response => {
  if (!response.ok) throw Error('Dados indisponíveis');
  return response.json();
}).catch(() => null);

if (!orders) {
  $('#error').hidden = false;
  $('#export').disabled = true;
} else {
  init(orders);
}

function init(orders) {
  const months = [...new Set(orders.map(monthOf))].sort();
  const money = value => value === null ? '—' : brl(value);
  const paymentLabels = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro' };
  const monthName = (month, width = 'long') => new Intl.DateTimeFormat('pt-BR', { month: width, timeZone: 'UTC' })
    .format(new Date(month + '-01T00:00:00Z')).replace(/\.$/, '');
  const dateName = date => date.split('-').reverse().join('/');
  const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  const share = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
  const recorded = read('queizy.reviewed.v1', []);
  const reviewed = new Set(Array.isArray(recorded) ? recorded : []);
  let view = 'overview';
  let category = '';
  let activeOrder;
  let visible = [];
  const views = {
    overview: ['Visão de vendas', 'Receita, pedidos e conciliação de uma loja fictícia para demonstração.', 'Pedidos do período'],
    orders: ['Histórico de pedidos', 'Consulte compras finalizadas e em aberto.', 'Pedidos do período'],
    audit: ['Conciliação de pedidos', 'Compare o total registrado com a soma dos itens de cada compra.', 'Pedidos com diferença']
  };

  for (const month of months) $('#period').append(new Option(monthName(month) + ' de ' + month.slice(0, 4), month));
  for (const payment of [...new Set(orders.map(order => order.payment))].sort()) {
    $('#payment').append(new Option(paymentLabels[payment] ?? payment, payment));
  }

  function summarizePeriod(period) {
    const subset = filterOrders(orders, { period });
    return summarize(subset);
  }

  function showMetrics(current, previous) {
    const metrics = [
      ['Receita registrada', money(current.revenue), current.revenue, previous?.revenue],
      ['Compras finalizadas', current.count, current.count, previous?.count],
      ['Tíquete médio', money(current.average), current.average, previous?.average],
      ['Pedidos com diferença', current.differing, null, null]
    ];
    const nodes = metrics.map(([label, value, now, before], index) => {
      const metric = element('div', '', 'metric');
      const delta = percentChange(now, before);
      const detail = index === 3
        ? money(current.absoluteDifference) + ' em diferenças absolutas'
        : delta === null ? (previous ? 'Sem base de comparação' : 'Compras finalizadas')
          : percentage.format(delta) + ' vs. mês anterior';
      metric.append(element('dt', label), element('dd', value), element('small', detail, delta !== null ? 'delta' : ''));
      if (index === 3 && current.differing) metric.classList.add('needs-review');
      return metric;
    });
    $('#metrics').replaceChildren(...nodes);
  }

  function showChart(period) {
    const series = months.map(month => ({ month, value: summarizePeriod(month).revenue }));
    const step = Math.max(1000, Math.ceil(Math.max(...series.map(point => point.value)) / 4000) * 1000);
    const max = step * 4;
    const axis = element('div', '', 'axis');
    axis.setAttribute('aria-hidden', 'true');
    for (let i = 4; i >= 0; i--) axis.append(element('span', String(step * i / 100)));
    const grid = element('div', '', 'bars');
    for (const { month, value } of series) {
      const bar = button('', () => {
        $('#period').value = period === month ? '' : month;
        render(true);
      }, 'bar');
      bar.setAttribute('aria-label', monthName(month) + ', ' + money(value));
      bar.setAttribute('aria-pressed', String(month === period));
      bar.style.setProperty('--height', String(100 * value / max) + '%');
      bar.dataset.month = month;
      bar.append(element('span', money(value), 'bar-value'), element('span', '', 'bar-fill'),
        element('span', monthName(month, 'short'), 'bar-label'));
      grid.append(bar);
    }
    $('#chart').replaceChildren(axis, grid);
  }

  function showCategories(subset) {
    const ranking = byCategory(subset);
    const total = ranking.reduce((sum, item) => sum + item.total, 0);
    const nodes = ranking.map(({ name, units, total: amount }) => {
      const row = element('li');
      const control = button(name, () => {
        category = category === name ? '' : name;
        render();
        $('#ledger-title').scrollIntoView({ block: 'nearest' });
      }, 'category-button');
      control.setAttribute('aria-pressed', String(category === name));
      const line = element('span', '', 'category-line');
      line.append(control, element('strong', money(amount)));
      const detail = element('span', '', 'category-detail');
      detail.append(element('span', units + (units === 1 ? ' unidade' : ' unidades')),
        element('span', total ? share.format(amount / total) : '—'));
      const track = element('span', '', 'track');
      const fill = element('span');
      fill.style.width = total ? String(100 * amount / total) + '%' : '0';
      track.append(fill);
      row.append(line, detail, track);
      return row;
    });
    $('#category-list').replaceChildren(...nodes);
  }

  function statusOf(order) {
    if (!order.closed) return 'Em aberto';
    if (!difference(order)) return 'Conciliado';
    return reviewed.has(order.id) ? 'Revisado' : 'Revisar';
  }

  function showTable(period) {
    visible = filterOrders(orders, {
      period, category, search: $('#search').value, payment: $('#payment').value,
      status: view === 'audit' ? 'different' : $('#status').value
    }).toReversed();
    const rows = visible.map(order => {
      const row = element('tr');
      const first = element('th');
      first.scope = 'row';
      first.append(button('#' + order.id, () => openOrder(order), 'order-link'));
      const gap = difference(order);
      if (order.closed && gap) row.classList.add('mismatch');
      const state = element('td');
      state.append(element('span', statusOf(order), order.closed && gap ? 'flag attention' : 'flag'));
      row.append(first, element('td', dateName(order.date)), element('td', paymentLabels[order.payment] ?? order.payment),
        element('td', money(order.total), 'number'), element('td', money(itemTotal(order)), 'number'),
        element('td', order.closed ? money(gap) : '—', 'number'), state);
      return row;
    });
    if (!rows.length) {
      const row = element('tr');
      const message = element('td', 'Nenhum pedido neste recorte.', 'empty');
      message.colSpan = 7;
      row.append(message);
      rows.push(row);
    }
    $('#rows').replaceChildren(...rows);
    text('#row-count', visible.length + (visible.length === 1 ? ' pedido' : ' pedidos'));
    $('#export').disabled = !visible.length;
  }

  function render(retainBar = false) {
    const period = $('#period').value;
    const focusMonth = retainBar && document.activeElement?.dataset.month;
    const [title, subtitle, ledger] = views[view];
    text('#title', title);
    text('#subtitle', subtitle);
    text('#ledger-title', ledger);
    text('#ledger-help', view === 'audit' ? 'Revise os itens de cada pedido. O marcador fica neste navegador.' : 'Abra um pedido para conferir os itens.');
    $('#overview').hidden = view !== 'overview';
    $('#status').parentElement.hidden = view === 'audit';
    for (const control of $$('[data-view]')) {
      if (control.dataset.view === view) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
    }
    const subset = filterOrders(orders, { period });
    if (!byCategory(subset).some(item => item.name === category)) category = '';
    const active = $('#active-category');
    active.hidden = !category;
    active.replaceChildren();
    if (category) active.append(element('span', 'Categoria: ' + category), button('Limpar', () => { category = ''; render(); }));
    if (view === 'overview') {
      const last = period && previousMonth(period);
      showMetrics(summarize(subset), months.includes(last) ? summarizePeriod(last) : null);
      showChart(period);
      showCategories(subset);
    }
    showTable(period);
    if (focusMonth) document.querySelector('[data-month="' + focusMonth + '"]')?.focus();
  }

  function openOrder(order) {
    activeOrder = order;
    text('#order-title', 'Pedido #' + order.id);
    text('#order-meta', dateName(order.date) + ' · ' + (paymentLabels[order.payment] ?? order.payment)
      + ' · ' + (order.closed ? 'Finalizado' : 'Em aberto'));
    $('#items').replaceChildren(...order.items.map(item => {
      const row = element('tr');
      row.append(element('td', item.product), element('td', item.units, 'number'), element('td', money(item.total), 'number'));
      return row;
    }));
    $('#totals').replaceChildren(...[
      ['Valor registrado', money(order.total)], ['Soma dos itens', money(itemTotal(order))],
      ['Diferença', order.closed ? money(difference(order)) : '—']
    ].map(([label, value]) => {
      const row = element('div');
      row.append(element('dt', label), element('dd', value));
      return row;
    }));
    $('#review-area').hidden = !order.closed || !difference(order);
    $('#reviewed').checked = reviewed.has(order.id);
    $('#order').showModal();
  }

  $('#reviewed').addEventListener('change', event => {
    if (event.target.checked) reviewed.add(activeOrder.id);
    else reviewed.delete(activeOrder.id);
    store('queizy.reviewed.v1', [...reviewed]);
    showTable($('#period').value);
  });
  $('#close-order').addEventListener('click', () => $('#order').close());
  $('#order').addEventListener('close', () => {
    const controls = $$('.order-link');
    (controls.find(control => control.textContent === '#' + activeOrder.id) ?? $('#search')).focus();
  });
  for (const field of ['period', 'payment', 'status']) $('#' + field).addEventListener('change', () => render());
  $('#search').addEventListener('input', () => render());
  for (const control of $$('[data-view]')) control.addEventListener('click', () => {
    view = control.dataset.view;
    category = '';
    $('#status').value = '';
    render();
  });
  $('#export').addEventListener('click', () => {
    const cents = value => (value / 100).toFixed(2).replace('.', ',');
    const rows = [['Pedido', 'Data', 'Pagamento', 'Registrado (BRL)', 'Total dos itens (BRL)', 'Diferença (BRL)', 'Situação']];
    for (const order of visible) {
      rows.push([order.id, order.date, paymentLabels[order.payment] ?? order.payment, cents(order.total),
        cents(itemTotal(order)), order.closed ? cents(difference(order)) : '', statusOf(order)]);
    }
    const fields = (row, index) => row.map((value, position) =>
      index > 0 && [3, 4, 5].includes(position) ? '"' + value + '"' : csvCell(value)).join(';');
    download('queizy-pedidos.csv', 'text/csv;charset=utf-8', '\ufeff' + rows.map(fields).join('\r\n'));
  });
  render();
}
