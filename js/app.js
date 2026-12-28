const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const digits = v => v.replace(/\D/g, '');
const SERVICES = ['Massage','Nails','Hair'];
let service = 'Massage', date = '', chosen = null, draft = {};
const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-ZA', { weekday:'short', day:'numeric', month:'short' });
const byTime = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
const options = (list, sel) => list.map(x => `<option ${x == sel ? 'selected' : ''}>${x}</option>`).join('');
function toast(msg) { $('#toast').textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').textContent = '', 3500); }

const row = (s, sub, actions) => `<div class="row"><span class="time">${esc(s.time)}</span>
  <div><strong>${nice(s.date)}, ${esc(s.service)}</strong><br>${sub}<br>${s.mins} min, R${esc(s.price)}</div>${actions}</div>`;

const views = {
  book(d) {
    const open = d.slots.filter(s => s.service === service && !s.removed && (!date || s.date === date)
      && Store.future(s) && !Store.taken(d, s.id)).sort(byTime);
    return `<h1>Who’s free for you?</h1>
      <div class="chips">${SERVICES.map(x => `<button data-act="service" data-id="${x}" class="${x === service ? '' : 'quiet'}" aria-pressed="${x === service}">${x}</button>`).join('')}</div>
      <div class="days">${['', ...Array.from({length:14}, (_, i) => Store.day(i))].map(x =>
        `<button data-act="day" data-id="${x}" class="${x === date ? '' : 'quiet'}" aria-pressed="${x === date}">${x ? nice(x) : 'Any day'}</button>`).join('')}</div>
      ${open.map(s => { const p = d.providers.find(p => p.id === s.providerId);
        return row(s, `${esc(p.name)}, ${esc(p.area)}`, `<button data-act="pick" data-id="${s.id}">Book</button>`); }).join('')
        || '<p>No open times. Try another date or service.</p>'}`;
  },
  mine(d) {
    const phone = localStorage.getItem('phone') || '';
    const list = d.bookings.filter(b => b.phone === phone).map(b => ({ b, s:d.slots.find(s => s.id === b.slotId) }))
      .sort((x, y) => byTime(x.s, y.s));
    return `<h1>My bookings</h1>
      <form id="findForm"><label>Cellphone number<input name="phone" type="tel" value="${esc(phone)}" required></label><button>Show my bookings</button></form>
      ${list.map(({ b, s }) => row(s, `with ${esc(d.providers.find(p => p.id === s.providerId).name)}`,
        `<span class="status ${b.status}">${{pending:'Waiting for reply',confirmed:'Confirmed',declined:'Declined',cancelled:'Cancelled'}[b.status]}</span>
        ${['pending','confirmed'].includes(b.status) ? `<button class="quiet" data-act="cancelled" data-id="${b.id}">Cancel booking</button>` : ''}`)).join('')
        || (phone ? '<p>No bookings for this number yet.</p>' : '')}`;
  },
  pro(d) {
    const me = d.providers.find(p => p.id === localStorage.getItem('pro'));
    if (!me) return `<h1>Fill your open chair</h1>
      <h2>Log in</h2><form id="loginForm" class="grid">
      <label>Your profile<select name="id">${d.providers.map(p => `<option value="${p.id}">${esc(p.name)}, ${esc(p.area)}</option>`).join('')}</select></label>
      <label>PIN<input name="pin" type="password" required></label><label><button>Log in</button></label></form>
      <h2>New here?</h2><form id="joinForm" class="grid">
      <label>Name<input name="name" required></label><label>Area<input name="area" required></label>
      <label>Choose a PIN<input name="pin" type="password" minlength="4" required></label><label><button>Create profile</button></label></form>`;
    const mineSlots = d.slots.filter(s => s.providerId === me.id && !s.removed && Store.future(s)).sort(byTime);
    const rows = mineSlots.map(s => {
      const b = d.bookings.find(b => b.slotId === s.id && ['pending','confirmed'].includes(b.status));
      if (!b) return row(s, 'Open', `<button class="quiet" data-act="remove" data-id="${s.id}">Remove slot</button>`);
      const who = `${esc(b.name)}, ${esc(b.phone)}${b.note ? `<br>Note: ${esc(b.note)}` : ''}`;
      return row(s, who, b.status === 'pending'
        ? `<button data-act="confirmed" data-id="${b.id}">Accept</button><button class="quiet" data-act="declined" data-id="${b.id}">Decline</button>`
        : `<span class="status confirmed">Confirmed</span><button class="quiet" data-act="cancelled" data-id="${b.id}">Cancel booking</button>`);
    }).join('');
    const waiting = d.bookings.filter(b => b.status === 'pending' && mineSlots.some(s => s.id === b.slotId)).length;
    return `<h1>Hi ${esc(me.name)}</h1><button class="quiet" data-act="logout">Log out</button>
      <h2>Post a slot</h2><form id="slotForm" class="grid">
      <label>Service<select name="service">${options(SERVICES, draft.service)}</select></label>
      <label>Date<input name="date" type="date" min="${Store.day()}" value="${draft.date || Store.day(1)}" required></label>
      <label>Time<input name="time" type="time" value="${draft.time || '09:00'}" required></label>
      <label>Minutes<select name="mins">${options([30,45,60,90,120], draft.mins || 60)}</select></label>
      <label>Price (R)<input name="price" type="number" min="0" value="${esc(draft.price || 300)}" required></label>
      <label><button>Post slot</button></label></form>
      <h2>Your slots (${waiting} waiting for your reply)</h2>${rows || '<p>Post your first slot above.</p>'}`;
  }
};

function render() {
  const view = views[location.hash.slice(1)] || views.book;
  const scroll = $('.days')?.scrollLeft || 0;
  $('#app').innerHTML = view(Store.read());
  if ($('.days')) $('.days').scrollLeft = scroll;
  const tab = views[location.hash.slice(1)] ? location.hash : '#book';
  document.querySelectorAll('nav a').forEach(n => n.classList.toggle('on', n.hash === tab));
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const { act, id } = el.dataset;
  try {
    if (act === 'close') return $('#dlg').close();
    if (act === 'service') service = id;
    if (act === 'day') date = id;
    if (act === 'logout') localStorage.removeItem('pro');
    if (act === 'remove') Store.removeSlot(id);
    if (['confirmed','declined','cancelled'].includes(act)) Store.setStatus(id, act);
    if (act === 'pick') {
      const d = Store.read(), s = d.slots.find(s => s.id === id);
      chosen = id;
      $('#summary').textContent = `${s.service} on ${nice(s.date)} at ${s.time} with ${d.providers.find(p => p.id === s.providerId).name}, R${s.price}`;
      return $('#dlg').showModal();
    }
  } catch (err) { toast(err.message); }
  render();
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    switch (e.target.getAttribute('id')) {
      case 'bookForm':
        f.phone = digits(f.phone);
        localStorage.setItem('phone', f.phone);
        $('#dlg').close();
        Store.book(chosen, f);
        e.target.reset();
        location.hash = 'mine';
        toast('Request sent. Waiting for your beautician.');
        break;
      case 'findForm': localStorage.setItem('phone', digits(f.phone)); break;
      case 'loginForm':
        if (!Store.read().providers.some(p => p.id === f.id && p.pin === f.pin)) throw Error('Wrong PIN. Try again.');
        localStorage.setItem('pro', f.id); break;
      case 'joinForm': localStorage.setItem('pro', Store.addProvider(f).id); break;
      case 'slotForm':
        draft = f;
        Store.addSlot({ ...f, mins:+f.mins, price:+f.price, providerId:localStorage.getItem('pro') });
        toast('Slot posted.');
    }
  } catch (err) { toast(err.message); }
  render();
});

window.addEventListener('hashchange', render);
// Updates other open tabs when data changes, without wiping a field being typed in.
window.addEventListener('storage', () => { if (!document.activeElement.matches('input,select')) render(); });
render();
