import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { byCategory, difference, filterOrders, percentChange, previousMonth, summarize } from '../queizy/model.mjs';
import { classify } from '../umbrael/comandos.mjs';

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const orders = load('../queizy/pedidos.json');
const original = JSON.parse(readFileSync(new URL('../dados.js', import.meta.url), 'utf8')
  .trim().replace(/^window\.demoData\s*=\s*/, '').replace(/;$/, '')).queizy;

test('visões mensais e de categorias batem com os agregados da demonstração fictícia', () => {
  for (const period of original.meses) {
    const summary = summarize(filterOrders(orders, { period: period.mes }));
    assert.equal(summary.revenue, Math.round(Number(period.faturamento) * 100));
    assert.equal(summary.count, Number(period.compras));
    assert.equal(summary.average, Math.round(Number(period.ticket) * 100));
    assert.equal(summary.differing, Number(period.divergencias));
  }
  for (const row of original.categorias) {
    const category = byCategory(filterOrders(orders, { period: row.mes })).find(item => item.name === row.categoria);
    assert.equal(category.total, Math.round(Number(row.total) * 100));
    assert.equal(category.units, Number(row.unidades));
  }
});

test('diferenças abertas ficam fora da conciliação e não contam na receita', () => {
  assert.deepEqual(filterOrders(orders, { status: 'different' }).map(order => order.id), ['DEMO-APR-02']);
  assert.equal(difference(orders.find(order => order.id === 'DEMO-APR-02')), -50);
  assert.deepEqual(filterOrders(orders, { status: 'open' }).map(order => order.id), ['DEMO-APR-03', 'DEMO-MAY-03', 'DEMO-JUN-03']);
  assert.deepEqual(summarize(orders), { revenue: 21350, count: 6, average: 3558, differing: 1, absoluteDifference: 50 });
});

test('filtros se combinam e bases ausentes não geram variações artificiais', () => {
  assert.deepEqual(filterOrders(orders, { period: '2026-05', payment: 'pix', search: 'sabão' }).map(order => order.id), ['DEMO-MAY-01']);
  assert.equal(previousMonth('2026-01'), '2025-12');
  assert.equal(percentChange(100, 0), null);
  assert.equal(summarize([]).average, null);
});

test('a demonstração usa IDs sintéticos e não contém dados pessoais de clientes', () => {
  assert.ok(orders.every(order => String(order.id).startsWith('DEMO-')));
  assert.ok(orders.every(order => !('name' in order) && !('email' in order) && !('phone' in order)));
});

test('pesquisa explícita vem antes dos comandos locais e preserva a consulta', () => {
  assert.deepEqual(classify('  Pesquise no Google por Bateria e café  '), {
    kind: 'confirm', action: 'Pesquisa no Google', target: 'Google no navegador', query: 'Bateria e café'
  });
  assert.equal(classify('pesquise no Google').kind, 'unavailable');
  assert.equal(classify('abra o ChatGPT').kind, 'confirm');
  assert.equal(classify('ligue para alguém').kind, 'unavailable');
});

test('operações e unidades permitidas são calculadas sem executar entrada livre', () => {
  assert.equal(classify('calcule 12 + 8').value, '20');
  assert.equal(classify('calcule 4 / 0').kind, 'unavailable');
  assert.equal(classify('converta 1,5 km para m').value, new Intl.NumberFormat('pt-BR').format(1500) + ' m');
  assert.equal(classify('converta 1 l para cm').kind, 'unavailable');
  assert.equal(classify('  nível da bateria  ').value, '68%');
  assert.equal(classify('x'.repeat(241)).kind, 'unavailable');
});
