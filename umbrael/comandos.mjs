const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6 });
const normalized = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const examples = [
  { label: 'Nível de bateria', command: 'bateria', group: 'No dispositivo' },
  { label: 'Armazenamento livre', command: 'armazenamento livre', group: 'No dispositivo' },
  { label: 'Hora atual', command: 'que horas são?', group: 'No dispositivo' },
  { label: 'Cálculo simples', command: 'calcule 12 + 8', group: 'Ferramentas' },
  { label: 'Conversão de medidas', command: 'converta 1,5 km para m', group: 'Ferramentas' },
  { label: 'Pesquisa no Google', command: 'pesquise no Google por café', group: 'Encaminhamentos' },
  { label: 'Abrir ChatGPT', command: 'abra o ChatGPT', group: 'Encaminhamentos' }
];

const reply = (action, value, note = '') => ({ kind: 'local', action, value, note });
const unavailable = value => ({ kind: 'unavailable', action: 'Comando indisponível', value });
const number = value => Number(value.replace(',', '.'));

const units = {
  km: ['length', 1000], m: ['length', 1], cm: ['length', .01], mm: ['length', .001],
  kg: ['mass', 1000], g: ['mass', 1], l: ['volume', 1000], ml: ['volume', 1]
};

export function classify(input, now = new Date()) {
  const raw = input.trim().replace(/\s+/g, ' ');
  const command = normalized(raw).replace(/[?.!]$/, '');
  if (!command) return unavailable('Digite um comando ou escolha um exemplo da biblioteca.');
  if (raw.length > 240) return unavailable('Use até 240 caracteres.');
  const search = raw.match(/^(?:pesquise|pesquisar|pesquisa|procure|procurar|buscar|busque)(?:\s+(.*))?$/i);
  if (search) {
    const query = (search[1] ?? '').replace(/^(?:no|na)\s+google(?=\s|$)\s*/i, '').replace(/^por(?=\s|$)\s*/i, '').trim();
    if (!query) return unavailable('Informe o que deseja pesquisar, por exemplo “pesquise no Google por café”.');
    return { kind: 'confirm', action: 'Pesquisa no Google', target: 'Google no navegador', query };
  }
  if (/^(?:abra|abrir|abre) (?:o )?chatgpt$/.test(command)) {
    return { kind: 'confirm', action: 'Abrir aplicativo', target: 'Aplicativo oficial do ChatGPT' };
  }
  if (/^(?:bateria|nivel da bateria|quanto de bateria|qual o nivel (?:de|da) bateria)$/.test(command)) {
    return reply('Bateria', '68%', 'Nível fictício do aparelho de exemplo.');
  }
  if (/^(?:armazenamento livre|armazenamento do celular|espaco livre|memoria interna)$/.test(command)) {
    return reply('Armazenamento', '43,2 GB livres', 'Exemplo em um aparelho de 128 GB.');
  }
  if (/^(?:que horas sao|hora agora|horas|qual o horario|me diz a hora)$/.test(command)) {
    return reply('Hora', new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' }).format(now), 'Horário deste navegador.');
  }
  if (/^(?:data|qual a data|que dia e hoje|data de hoje)$/.test(command)) {
    return reply('Data', new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(now), 'Data deste navegador.');
  }
  const calculation = command.match(/^(?:calcule|quanto e) (-?\d+(?:[.,]\d+)?)\s*([+\-*/×÷])\s*(-?\d+(?:[.,]\d+)?)$/);
  if (calculation) {
    const [, left, operator, right] = calculation;
    const a = number(left), b = number(right);
    if (['/', '÷'].includes(operator) && b === 0) return unavailable('Não é possível dividir por zero.');
    const operations = { '+': () => a + b, '-': () => a - b, '*': () => a * b, '×': () => a * b,
      '/': () => a / b, '÷': () => a / b };
    const result = operations[operator]();
    return Number.isFinite(result) ? reply('Cálculo', decimal.format(result)) : unavailable('O resultado excede o limite do cálculo.');
  }
  const conversion = command.match(/^(?:converta|converter) (-?\d+(?:[.,]\d+)?) (km|m|cm|mm|kg|g|l|ml) (?:para|em) (km|m|cm|mm|kg|g|l|ml)$/);
  if (conversion) {
    const [, amount, source, destination] = conversion;
    if (units[source][0] !== units[destination][0]) return unavailable('Use unidades da mesma grandeza.');
    const result = number(amount) * units[source][1] / units[destination][1];
    return Number.isFinite(result) ? reply('Conversão', decimal.format(result) + ' ' + destination)
      : unavailable('O resultado excede o limite da conversão.');
  }
  return unavailable('Use a biblioteca como referência. Exemplo: “calcule 12 + 8”.');
}
