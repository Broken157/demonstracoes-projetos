
export const spaces = [
  { id: 'terraco', name: 'Terraço', detail: 'Ao ar livre', rate: 45000, capacity: 100, theme: 'terrace' },
  { id: 'salao', name: 'Salão', detail: 'Interno e climatizado', rate: 58000, capacity: 220, theme: 'hall' },
  { id: 'jardim', name: 'Jardim', detail: 'Área verde privativa', rate: 36000, capacity: 65, theme: 'garden' }
];
export const services = [
  { id: 'som', name: 'Som e microfones', basis: 'evento', rate: 32000 },
  { id: 'luz', name: 'Iluminação de ambiente', basis: 'hora', rate: 9500 },
  { id: 'cafe', name: 'Coffee break', basis: 'pessoa', rate: 2600 },
  { id: 'limpeza', name: 'Limpeza pós-evento', basis: 'evento', rate: 18000 }
];
export const initial = { name: 'Encontro criativo', guests: 80, hours: 4, space: 'terraco', extras: ['som'] };

export function quote(draft) {
  const space = spaces.find(item => item.id === draft.space);
  const guests = Number(draft.guests);
  const hours = Number(draft.hours);
  if (!space) throw new RangeError('Escolha um espaço.');
  if (!Number.isInteger(guests) || guests < 1 || guests > 10000) {
    throw new RangeError('Informe de 1 a 10.000 convidados.');
  }
  if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
    throw new RangeError('Informe de 1 a 168 horas.');
  }
  const base = space.rate * hours;
  const rate = base <= 100000 ? 0 : base <= 300000 ? 5 : 12;
  const discount = Math.floor((base * rate + 50) / 100);
  const selected = new Set(Array.isArray(draft.extras) ? draft.extras : []);
  const items = services.filter(service => selected.has(service.id)).map(service => {
    const quantity = { evento: 1, hora: hours, pessoa: guests }[service.basis];
    return { ...service, quantity, total: quantity * service.rate };
  });
  const extras = items.reduce((total, item) => total + item.total, 0);
  const category = guests <= 50 ? 'Pequeno' : guests <= 150 ? 'Médio' : 'Grande';
  return { space, guests, hours, base, rate, discount, items, extras, category,
    total: base - discount + extras, overflow: Math.max(0, guests - space.capacity) };
}
