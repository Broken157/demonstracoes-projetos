
import { $, element, button, text, read, store } from '../project-kit.mjs';
import { people, roster, startOfWeek, addDays, sessionKey, session, place, cancel } from './model.mjs';
const key = 'academia.swift.reservas.v1';
const saved = read(key, {});
let state = saved?.state && typeof saved.state === 'object' ? saved.state : {};
let person = people.some(row => row.id === saved?.person) ? saved.person : people[0].id;
let offset = 0;
let chosen = 0;
const firstWeek = addDays(startOfWeek(), 7);
const dayNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
const fullDate = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' });
const icons = { 'Mobilidade': '◇', 'Força': '↗', 'Cardio': '◉' };
const dateAt = (day) => addDays(firstWeek, offset * 7 + day);
const selectedPerson = () => people.find(item => item.id === person);
let toastTimeout;

function announce(message) {
  text('#status', message);
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => text('#status', ''), 5200);
}
function persist() {
  if (!store(key, { state, person })) announce('Não foi possível salvar as reservas neste navegador.');
}
for (const profile of people) {
  const choice = element('option', profile.name);
  choice.value = profile.id;
  $('#profile').append(choice);
}
$('#profile').value = person;
$('#profile').addEventListener('change', event => {
  person = event.target.value;
  persist();
  renderClasses();
  renderBookings();
});
function renderDays() {
  text('#week-label', shortDate.format(dateAt(0)) + ' – ' + shortDate.format(dateAt(5)));
  $('#previous').disabled = offset === 0;
  $('#next').disabled = offset >= 12;
  $('#days').replaceChildren(...dayNames.map((name, index) => {
    const control = button('', () => {
      chosen = index;
      renderDays();
      renderClasses();
      $('#days').children[index].focus({ preventScroll: true });
    });
    control.append(element('span', name), element('small', dateAt(index).getDate()));
    control.setAttribute('aria-label', fullDate.format(dateAt(index)));
    control.setAttribute('aria-pressed', String(index === chosen));
    return control;
  }));
}
function renderClasses() {
  const selected = $('#category').value;
  const classes = roster.filter(item => item.day === chosen && (selected === 'all' || selected === item.category))
    .sort((a, b) => a.time.localeCompare(b.time));
  const content = $('#classes');
  content.replaceChildren(...classes.map(item => {
    const tag = sessionKey(dateAt(chosen), item.id);
    const { bookings, waitlist } = session(state, tag);
    const available = item.capacity - bookings.length;
    const status = bookings.includes(person) ? 'Confirmada'
      : waitlist.includes(person) ? 'Fila · ' + (waitlist.indexOf(person) + 1) + 'º'
        : available ? available + (available === 1 ? ' vaga' : ' vagas') : 'Turma lotada';
    const classCard = element('article', '', 'class-card');
    const icon = element('span', icons[item.category], 'icon');
    icon.setAttribute('aria-hidden', 'true');
    const title = element('div', '', 'class-title');
    title.append(element('h3', item.name), element('p', item.teacher + ' · ' + item.room + ' · ' + item.minutes + ' min'));
    const statusBadge = element('span', status, 'availability' + (available || bookings.includes(person) ? '' : ' wait'));
    const action = button(bookings.includes(person) ? 'Reservada' : waitlist.includes(person) ? 'Na fila'
      : available ? 'Reservar' : 'Entrar na fila', () => {
      const next = place(state, tag, person, item.capacity);
      state = next.state;
      announce(next.status === 'confirmed' ? 'Reserva confirmada para ' + selectedPerson().name + '.'
        : 'Você entrou na fila de espera de ' + item.name + '.');
      persist();
      renderClasses();
      renderBookings();
    }, 'reserve');
    action.setAttribute('aria-label', action.textContent + ' em ' + item.name);
    action.disabled = bookings.includes(person) || waitlist.includes(person);
    classCard.append(icon, title, element('span', item.time, 'time'), statusBadge, action);
    return classCard;
  }));
  if (!classes.length) content.append(element('p', 'Nenhuma aula desta modalidade neste dia.', 'empty'));
}
function sessionsForPerson() {
  const active = [];
  for (let week = 0; week <= 12; week++) {
    for (const item of roster) {
      const date = addDays(firstWeek, week * 7 + item.day);
      const tag = sessionKey(date, item.id);
      const enrollments = session(state, tag);
      const booked = enrollments.bookings.includes(person);
      const position = enrollments.waitlist.indexOf(person);
      if (booked || position >= 0) active.push({ date, item, tag, booked, position });
    }
  }
  return active.sort((a, b) => a.date - b.date || a.item.time.localeCompare(b.item.time));
}
function renderBookings() {
  const list = $('#my-bookings');
  const entries = sessionsForPerson();
  // The schedule has recurring pilot fixtures; display confirmed seed bookings just for the week in view.
  const visible = entries.filter(entry => entry.tag in state || entry.date >= dateAt(0) && entry.date <= dateAt(5));
  list.replaceChildren(...visible.map(({ item, date, tag, booked, position }) => {
    const card = element('article', '', 'booking-card');
    const action = button(booked ? 'Cancelar reserva' : 'Sair da fila', () => {
      const next = cancel(state, tag, person);
      if (next.status !== 'cancelled') return;
      state = next.state;
      const promoted = people.find(item => item.id === next.promoted);
      announce(promoted ? 'Reserva cancelada. A vaga foi destinada a ' + promoted.name + '.'
        : booked ? 'Reserva cancelada.' : 'Você saiu da fila.');
      persist();
      renderClasses();
      renderBookings();
    }, 'cancel');
    action.setAttribute('aria-label', action.textContent + ' de ' + item.name);
    card.append(element('h3', item.name), element('p', fullDate.format(date) + ' · ' + item.time),
      element('span', booked ? 'Confirmada' : 'Fila · ' + (position + 1) + 'º', 'availability' + (booked ? '' : ' wait')),
      element('br'), action);
    return card;
  }));
  if (!visible.length) list.append(element('p', 'Você ainda não tem reservas. Escolha uma aula na agenda.', 'empty'));
}
function moveWeek(delta) {
  offset = Math.max(0, Math.min(12, offset + delta));
  renderDays();
  renderClasses();
  renderBookings();
}
$('#previous').addEventListener('click', () => moveWeek(-1));
$('#next').addEventListener('click', () => moveWeek(1));
$('#category').addEventListener('change', renderClasses);
renderDays();
renderClasses();
renderBookings();
