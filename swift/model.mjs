
export const people = [{ id: 'lia', name: 'Lia Santos', initials: 'LS' }, { id: 'iara', name: 'Iara Lima', initials: 'IL' }, { id: 'nara', name: 'Nara Costa', initials: 'NC' }];
export const roster = [
  { id: 'pilates', name: 'Pilates', day: 0, time: '07:00', minutes: 50, teacher: 'Caio Martins', room: 'Estúdio 01', capacity: 2, category: 'Mobilidade' },
  { id: 'funcional', name: 'Funcional', day: 0, time: '12:30', minutes: 45, teacher: 'Rafa Nunes', room: 'Box 02', capacity: 8, category: 'Força' },
  { id: 'yoga', name: 'Yoga', day: 0, time: '18:00', minutes: 55, teacher: 'Bia Castro', room: 'Estúdio 01', capacity: 10, category: 'Mobilidade' },
  { id: 'mobil-cedo', name: 'Mobilidade ativa', day: 0, time: '09:00', minutes: 35, teacher: 'Caio Martins', room: 'Estúdio 01', capacity: 5, category: 'Mobilidade' },
  { id: 'cardio-base', name: 'Cardio em circuito', day: 0, time: '16:00', minutes: 40, teacher: 'Rafa Nunes', room: 'Box 02', capacity: 7, category: 'Cardio' },
  { id: 'bike', name: 'Bike indoor', day: 1, time: '08:00', minutes: 45, teacher: 'Rafa Nunes', room: 'Sala Bike', capacity: 7, category: 'Cardio' },
  { id: 'mobilidade', name: 'Mobilidade guiada', day: 1, time: '18:30', minutes: 40, teacher: 'Bia Castro', room: 'Estúdio 01', capacity: 6, category: 'Mobilidade' },
  { id: 'core', name: 'Core e estabilidade', day: 2, time: '07:30', minutes: 45, teacher: 'Caio Martins', room: 'Box 02', capacity: 9, category: 'Força' },
  { id: 'ritmo', name: 'Treino intervalado', day: 3, time: '17:00', minutes: 45, teacher: 'Rafa Nunes', room: 'Box 02', capacity: 8, category: 'Cardio' },
  { id: 'alongamento', name: 'Alongamento', day: 4, time: '07:00', minutes: 40, teacher: 'Bia Castro', room: 'Estúdio 01', capacity: 5, category: 'Mobilidade' },
  { id: 'forca', name: 'Força em grupo', day: 5, time: '10:00', minutes: 55, teacher: 'Caio Martins', room: 'Box 02', capacity: 6, category: 'Força' }
];
export function startOfWeek(date = new Date()) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  day.setDate(day.getDate() - (day.getDay() + 6) % 7);
  return day;
}
export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
export const dayKey = (date) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')
].join('-');
export const sessionKey = (date, classId) => dayKey(date) + '|' + classId;
export function session(state, key) {
  const saved = state[key];
  if (saved) return { bookings: [...saved.bookings], waitlist: [...saved.waitlist] };
  return { bookings: key.endsWith('|pilates') ? ['iara', 'nara'] : [], waitlist: [] };
}
export function place(state, key, person, capacity) {
  const current = session(state, key);
  if (current.bookings.includes(person) || current.waitlist.includes(person)) {
    return { state, status: 'duplicate' };
  }
  const status = current.bookings.length < capacity ? 'confirmed' : 'waiting';
  current[status === 'confirmed' ? 'bookings' : 'waitlist'].push(person);
  return { state: { ...state, [key]: current }, status };
}
export function cancel(state, key, person) {
  const current = session(state, key);
  const index = current.bookings.indexOf(person);
  const waitingIndex = current.waitlist.indexOf(person);
  if (index < 0 && waitingIndex < 0) return { state, status: 'missing' };
  let promoted = null;
  if (index >= 0) {
    current.bookings.splice(index, 1);
    promoted = current.waitlist.shift() ?? null;
    if (promoted) current.bookings.push(promoted);
  } else {
    current.waitlist.splice(waitingIndex, 1);
  }
  return { state: { ...state, [key]: current }, status: 'cancelled', promoted };
}
