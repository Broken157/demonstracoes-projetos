const sum = (rows, get) => rows.reduce((total, row) => total + get(row), 0);

export const monthOf = order => order.date.slice(0, 7);
export const itemTotal = order => sum(order.items, item => item.total);
export const difference = order => order.total - itemTotal(order);

export function summarize(orders) {
  const closed = orders.filter(order => order.closed);
  const revenue = sum(closed, order => order.total);
  const differing = closed.filter(order => difference(order) !== 0);
  return {
    revenue,
    count: closed.length,
    average: closed.length ? Math.round(revenue / closed.length) : null,
    differing: differing.length,
    absoluteDifference: sum(differing, order => Math.abs(difference(order)))
  };
}

export function byCategory(orders) {
  const categories = new Map();
  for (const order of orders.filter(order => order.closed)) {
    for (const item of order.items) {
      const current = categories.get(item.category) ?? { name: item.category, units: 0, total: 0 };
      current.units += item.units;
      current.total += item.total;
      categories.set(item.category, current);
    }
  }
  return [...categories.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'));
}

export function filterOrders(orders, { period = '', payment = '', status = '', category = '', search = '' } = {}) {
  const normalize = value => String(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const term = normalize(search).trim();
  return orders.filter(order => {
    const matchesPeriod = !period || monthOf(order) === period;
    const matchesPayment = !payment || order.payment === payment;
    const matchesStatus = !status || (status === 'open' && !order.closed)
      || (status === 'closed' && order.closed)
      || (status === 'different' && order.closed && difference(order) !== 0);
    const matchesCategory = !category || order.items.some(item => item.category === category);
    const matchesSearch = !term || ('#' + order.id).includes(term)
      || order.items.some(item => normalize(item.product).includes(term));
    return matchesPeriod && matchesPayment && matchesStatus && matchesCategory && matchesSearch;
  });
}

export function previousMonth(month) {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 2, 1)).toISOString().slice(0, 7);
}

export function percentChange(current, previous) {
  return current === null || !previous ? null : (current - previous) / previous;
}
