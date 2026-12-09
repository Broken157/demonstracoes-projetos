'use strict';

const get = (id) => document.getElementById(id);
const panel = document.querySelector('[data-demo]');
const money = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const integer = new Intl.NumberFormat('pt-BR');
const make = (tag, content = '') => {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
};
function renderDetails(container, items) {
  container.replaceChildren(...items.map(([label, value, emphasis]) => {
    const row = make('div');
    if (emphasis) row.className = 'total';
    row.append(make('dt', label), make('dd', value));
    return row;
  }));
}
function onSubmit(id, run) {
  get(id).addEventListener('submit', (event) => {
    event.preventDefault();
    run(new FormData(event.currentTarget));
  });
}
function list(container, values) {
  container.replaceChildren(...values.map(value => make('li', value)));
}
function projectQuote() {
  const update = (fields) => {
    const guests = Number(fields.get('convidados'));
    const hours = Number(fields.get('horas'));
    const raw = String(fields.get('valor')).trim();
    const valid = /^[0-9]{1,6}(?:[.,][0-9]{1,2})?$/.test(raw);
    const [reais, decimals = ''] = raw.split(/[.,]/);
    const cents = valid ? Number(reais) * 100 + Number(decimals.padEnd(2, '0')) : 0;
    if (!Number.isInteger(guests) || guests < 1 || guests > 10000 ||
        !Number.isInteger(hours) || hours < 1 || hours > 168 || cents < 1 || cents > 10000000) {
      get('quote-total').textContent = 'Revise os dados';
      renderDetails(get('quote-details'), [['Valor por hora', 'Informe de R$ 0,01 a R$ 100.000,00.']]);
      return;
    }
    const base = cents * hours;
    const rate = base <= 100000 ? 0 : base <= 300000 ? 5 : 12;
    const discount = Math.floor((base * rate + 50) / 100);
    const total = base - discount;
    const size = guests <= 50 ? 'Pequeno' : guests <= 150 ? 'Médio' : 'Grande';
    get('quote-total').textContent = money.format(total / 100);
    get('quote-total').dataset.cents = String(total);
    renderDetails(get('quote-details'), [
      ['Categoria', 'Evento ' + size], ['Valor base', money.format(base / 100)],
      ['Desconto (' + rate + '%)', money.format(discount / 100)], ['Total', money.format(total / 100), true]
    ]);
  };
  get('quote-total').setAttribute('aria-live', 'polite');
  onSubmit('quote', update);
  update(new FormData(get('quote')));
}
function queizy() {
  const data = window.demoData.queizy;
  if (!data.meses.length) {
    get('sales').replaceWith(make('p', 'A exportação SQL ainda está indisponível.'));
    get('month').disabled = true;
    return;
  }
  const select = get('month');
  for (const entry of data.meses) {
    const [year, month] = entry.mes.split('-');
    const option = make('option', month + '/' + year);
    option.value = entry.mes;
    select.append(option);
  }
  const update = () => {
    const entry = data.meses.find(item => item.mes === select.value);
    const rows = data.categorias.filter(item => item.mes === entry.mes);
    renderDetails(get('sales'), [
      ['Compras finalizadas', integer.format(entry.compras)],
      ['Faturamento registrado', money.format(entry.faturamento)],
      ['Tíquete médio', money.format(entry.ticket)],
      ['Compras com divergência', integer.format(entry.divergencias), true]
    ]);
    const max = Math.max(1, ...rows.map(item => Number(item.total)));
    get('sales-chart').replaceChildren(...rows.map(item => {
      const row = make('div');
      const bar = make('div');
      const barFill = make('span');
      bar.setAttribute('aria-hidden', 'true');
      bar.className = 'bar';
      barFill.style.width = (Number(item.total) / max) * 100 + '%';
      bar.append(barFill);
      row.append(make('span', item.categoria), bar);
      return row;
    }));
    get('sales-rows').replaceChildren(...rows.map(item => {
      const tr = make('tr');
      tr.append(make('th', item.categoria), make('td', integer.format(item.unidades)), make('td', money.format(item.total)));
      tr.firstChild.scope = 'row';
      return tr;
    }));
  };
  select.addEventListener('change', update);
  update();
}
function umbrael() {
  const output = get('assistant-result');
  output.setAttribute('role', 'status');
  const controls = get('assistant-confirm');
  let destination = '';
  const show = (message) => { output.textContent = message; };
  const handle = (input) => {
    const text = String(input).trim();
    const search = text.match(/^(?:pesquise|pesquisar|pesquisa|procure|procurar|buscar|busque)(?:\s+(?:no|na)\s+google)?\s+(?:por\s+)?(.+)$/i);
    controls.hidden = true;
    destination = '';
    if (search) {
      destination = 'Google';
      show('Abrir esta consulta no Google? ' + search[1]);
      controls.hidden = false;
    } else if (/\bbateria\b/i.test(text)) {
      show('A bateria está em 76%. Ação local simulada.');
    } else if (/^(?:abra|abrir)\s+(?:o\s+)?chatgpt$/i.test(text)) {
      destination = 'ChatGPT';
      show('Abrir o aplicativo ChatGPT?');
      controls.hidden = false;
    } else {
      show('Experimente “bateria”, “pesquise no Google por cache” ou “abra o ChatGPT”.');
    }
  };
  onSubmit('commands', (fields) => handle(fields.get('command')));
  for (const button of document.querySelectorAll('[data-command]')) {
    button.addEventListener('click', () => {
      get('commands').elements.command.value = button.dataset.command;
      handle(button.dataset.command);
    });
  }
  get('allow-action').addEventListener('click', () => {
    show('Encaminhamento confirmado. Destino simulado: ' + destination + '.');
    controls.hidden = true;
    get('commands').elements.command.focus();
  });
  get('cancel-action').addEventListener('click', () => {
    show('Abertura cancelada.');
    controls.hidden = true;
    get('commands').elements.command.focus();
  });
}
function palco() {
  const attempts = [];
  const render = (status) => {
    list(get('attempts'), attempts.length ? attempts.map((active, i) =>
      'Tentativa ' + (i + 1) + ' · ' + (active ? 'Ativa' : 'Retirada')) : ['Nenhuma candidatura registrada.']);
    get('withdraw').disabled = !attempts.at(-1);
    get('apply').disabled = Boolean(attempts.at(-1));
    get('palco-status').textContent = status;
  };
  get('apply').addEventListener('click', () => {
    if (attempts.length === 2) render('HTTP 409 · Limite de recandidatura atingido.');
    else { attempts.push(true); render('HTTP 201 · Candidatura confirmada.'); }
  });
  get('withdraw').addEventListener('click', () => {
    attempts[attempts.length - 1] = false;
    render('HTTP 204 · Tentativa retirada e mantida no histórico.');
  });
  get('restart').addEventListener('click', () => { attempts.length = 0; render(''); });
  render('');
}
function pipeline() {
  const output = window.demoData.pai;
  const names = {diagnostico: 'Diagnóstico', git: 'Mudanças no Git', entrega: 'Entrega final'};
  const buttons = get('pipeline').querySelectorAll('button');
  const show = (key) => {
    get('pipeline-title').textContent = names[key];
    get('pipeline-output').textContent = JSON.stringify(output[key], null, 2);
    for (const button of buttons) {
      const active = key === button.dataset.step;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('secondary', !active);
    }
  };
  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.step));
  show('diagnostico');
}
function cars() {
  const records = [];
  const names = {compacto: 'Compacto A', sedan: 'Sedã B'};
  const date = raw => raw.split('-').reverse().join('/');
  onSubmit('booking', (fields) => {
    const veiculo = fields.get('veiculo');
    const inicio = fields.get('inicio');
    const fim = fields.get('fim');
    let status;
    if (!inicio || !fim || inicio >= fim) status = 'A devolução deve ser posterior à retirada.';
    else if (records.some(record => record.veiculo === veiculo && inicio < record.fim && fim > record.inicio)) {
      status = 'HTTP 409 · Este veículo já está reservado em parte do período.';
    } else {
      records.push({veiculo, inicio, fim});
      status = 'Reserva ' + records.length + ' confirmada.';
    }
    get('booking-status').textContent = status;
    list(get('bookings'), records.map(record => names[record.veiculo] + ' · ' + date(record.inicio) + ' a ' + date(record.fim)));
  });
}
function calculator() {
  const min = -2147483648n;
  const max = 2147483647n;
  let previous;
  const history = [];
  const operand = (raw) => {
    const text = String(raw).trim().toLowerCase();
    if (text === 'ultimo' && previous !== undefined && previous >= min && previous <= max) return previous;
    if (!/^[+-]?\d{1,10}$/.test(text)) throw Error('Informe um inteiro ou um último resultado inteiro válido.');
    const number = BigInt(text);
    if (number < min || number > max) throw Error('Operando fora do limite de int.');
    return number;
  };
  const operator = get('calculator').elements.op;
  operator.addEventListener('change', () => { get('second-value').hidden = operator.value === '!'; });
  onSubmit('calculator', (fields) => {
    try {
      const a = operand(fields.get('a'));
      const op = fields.get('op');
      let result = 1n;
      let label = a + '!';
      if (op === '!') {
        if (a < 0n || a > 20n) throw Error('Informe um inteiro de 0 a 20 para o fatorial.');
        for (let factor = 2n; factor <= a; factor++) result *= factor;
      } else {
        const b = operand(fields.get('b'));
        label = a + ' ' + op + ' ' + b;
        switch (op) {
          case '+': result = a + b; break;
          case '-': result = a - b; break;
          case '*': result = a * b; break;
          case '/':
            if (b === 0n) throw Error('Divisão por zero.');
            result = a / b;
            break;
          case 'soma': result = ((a > b ? a - b : b - a) + 1n) * (a + b) / 2n; break;
        }
        if (result < min || result > max) throw Error('Resultado fora do limite de int.');
      }
      previous = result;
      get('calc-result').textContent = String(result);
      get('calc-status').textContent = 'Resultado disponível para usar com “ultimo”.';
      history.unshift(label + ' = ' + result);
      list(get('calc-history'), history.slice(0, 5));
    } catch (error) {
      get('calc-status').textContent = error.message;
    }
  });
}
function chess() {
  get('chess').addEventListener('click', (event) => {
    const piece = event.target.dataset.piece;
    if (piece) get('chess-answer').textContent = piece === 'Cavalo'
      ? 'Correto. O cavalo salta sobre peças durante seu movimento em L.'
      : 'Tente outra peça. ' + piece + ' precisa de um caminho livre.';
  });
}
function tennis() {
  const points = [0, 0];
  const actions = get('tennis-actions').querySelectorAll('[data-player]');
  const render = () => {
    const high = Math.max(...points);
    const zone = Math.min(...points) >= 3;
    const winner = high >= 4 && Math.abs(points[0] - points[1]) >= 2 ? points.indexOf(high) : -1;
    const labels = ['0', '15', '30', '40'];
    const scores = winner >= 0 ? [0, 1].map(i => i === winner ? 'Game' : '—') : zone
      ? points.map(point => points[0] !== points[1] && point === high ? 'Vantagem' : '40')
      : points.map(point => labels[point]);
    renderDetails(get('score'), [['Jogador A', scores[0]], ['Jogador B', scores[1]]]);
    const who = ['A', 'B'][points.indexOf(high)];
    get('tennis-status').textContent = winner >= 0 ? 'Game do jogador ' + who + '.'
      : zone ? points[0] === points[1] ? '40 iguais.' : 'Vantagem do jogador ' + who + '.' : 'Game em andamento.';
    for (const button of actions) button.disabled = winner >= 0;
  };
  for (const button of actions) button.addEventListener('click', () => { points[Number(button.dataset.player)]++; render(); });
  get('tennis-reset').addEventListener('click', () => { points.fill(0); render(); });
  render();
}
function swift() {
  const students = new Set();
  const limit = 2;
  const output = get('swift-status');
  const refresh = () => {
    get('spots').textContent = students.size + ' / ' + limit;
    list(get('class-list'), Array.from(students));
  };
  get('enroll').addEventListener('click', () => {
    const student = get('student').value;
    if (students.has(student)) output.textContent = student + ' já está inscrita.';
    else if (students.size === limit) output.textContent = 'Turma lotada.';
    else { students.add(student); output.textContent = 'Inscrição de ' + student + ' confirmada.'; }
    refresh();
  });
  get('unenroll').addEventListener('click', () => {
    const student = get('student').value;
    output.textContent = students.delete(student) ? 'Uma vaga foi liberada.' : student + ' ainda não está inscrita.';
    refresh();
  });
  refresh();
}
function lightnovel() {
  const show = (version) => {
    const {canon, draft, revised} = window.demoData.lightnovel;
    const facts = new Map(canon.fatos.map(item => [item.id, item]));
    const scenes = version === 'draft' ? draft : revised;
    const errors = scenes.cenas.flatMap(scene => {
      const fact = facts.get(scene.fato);
      return ['momento', 'acontecimento'].flatMap(field => scene[field] === fact[field] ? []
        : [scene.id + ' → ' + fact.id + ': “' + scene[field] + '” diverge de “' + fact[field] + '”.']);
    });
    const out = get('continuity');
    const errorList = make('ul');
    list(errorList, errors.length ? errors : ['Cenas consistentes com os fatos referenciados.']);
    out.replaceChildren(make('p', errors.length + (errors.length === 1 ? ' divergência' : ' divergências')), errorList);
  };
  get('draft').addEventListener('click', () => show('draft'));
  get('revised').addEventListener('click', () => show('revised'));
  show('draft');
}
function artify() {
  const content = {
    equipa: ['Artify', 'Apresenta o contexto do trabalho coletivo e o problema que o Palco procura resolver.'],
    areas: ['Áreas artísticas', 'Organiza a apresentação por segmentos para ajudar artistas e contratantes a reconhecer casos de uso.'],
    palco: ['Demonstração do Palco', 'Encerra o percurso com uma aplicação navegável. O caso de candidaturas mostra uma regra de produto do formulário ao banco.']
  };
  const buttons = get('artify-steps').querySelectorAll('button');
  const show = key => {
    const [title, description] = content[key];
    get('artify-title').textContent = title;
    get('artify-copy').textContent = description;
    for (const b of buttons) {
      const active = b.dataset.artify === key;
      b.classList.toggle('secondary', !active);
      b.setAttribute('aria-pressed', String(active));
    }
  };
  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.artify));
  show('equipa');
}
const pages = {'simulador-locacao': projectQuote, queizy, umbrael, palco, pai: pipeline,
  'aluguel-carros': cars, 'calculadora-java': calculator, xadrez: chess, tenis: tennis, swift, lightnovel, artify};
if (panel) pages[panel.dataset.demo]?.();
