import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { byCategory, difference, filterOrders, percentChange, previousMonth, summarize } from '../queizy/model.mjs';
import { classify } from '../umbrael/comandos.mjs';

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const orders = load('../queizy/pedidos.json');
const original = JSON.parse(readFileSync(new URL('../dados.js', import.meta.url), 'utf8')
  .trim().replace(/^window\.demoData\s*=\s*/, '').replace(/;$/, '')).queizy;

test('visões mensais e de categorias batem com os agregados SQL publicados', () => {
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
  assert.deepEqual(filterOrders(orders, { status: 'different' }).map(order => order.id), [1]);
  assert.equal(difference(orders.find(order => order.id === 1)), -20);
  assert.deepEqual(filterOrders(orders, { status: 'open' }).map(order => order.id), [105]);
  assert.deepEqual(summarize(orders), { revenue: 27780, count: 7, average: 3969, differing: 1, absoluteDifference: 20 });
});

test('filtros se combinam e bases ausentes não geram variações artificiais', () => {
  assert.deepEqual(filterOrders(orders, { period: '2026-05', payment: 'pix', search: 'arroz' }).map(order => order.id), [101]);
  assert.equal(previousMonth('2026-01'), '2025-12');
  assert.equal(percentChange(100, 0), null);
  assert.equal(summarize([]).average, null);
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
