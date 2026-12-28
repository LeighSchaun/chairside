// All data access lives here. This demo version saves to the browser (localStorage).
// To go live, replace these functions with calls to a shared online database.
const Store = (() => {
  const KEY = 'chairside-v1';
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const seed = () => {
    const providers = [
      { id:'p1', name:'Thandi', area:'Observatory', pin:'1111' },
      { id:'p2', name:'Aisha', area:'Sea Point', pin:'2222' },
      { id:'p3', name:'Megan', area:'Claremont', pin:'3333' }];
    const s = (providerId, service, n, time, price) => ({ id:id(), providerId, service, date:day(n), time, mins:60, price });
    return { providers, bookings:[], slots:[
      s('p1','Massage',1,'09:00',450), s('p1','Massage',2,'14:00',450),
      s('p2','Nails',1,'10:30',280), s('p2','Nails',2,'11:00',280),
      s('p3','Hair',1,'13:00',350), s('p3','Hair',3,'09:30',350)] };
  };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const read = () => { let d = JSON.parse(localStorage.getItem(KEY)); if (!d) save(d = seed()); return d; };
  const taken = (d, slotId) => d.bookings.some(b => b.slotId === slotId && ['pending','confirmed'].includes(b.status));
  const future = s => new Date(`${s.date}T${s.time}`) > new Date();
  const mins = t => +t.slice(0,2) * 60 + +t.slice(3);
  return {
    read, taken, future, day,
    addProvider(p) { const d = read(); const np = { ...p, id:id() }; d.providers.push(np); save(d); return np; },
    addSlot(slot) {
      const d = read();
      if (!future(slot)) throw Error('Choose a time in the future.');
      const a = mins(slot.time);
      if (d.slots.some(s => s.providerId === slot.providerId && s.date === slot.date &&
          a < mins(s.time) + s.mins && mins(s.time) < a + slot.mins)) throw Error('That overlaps a slot you already posted.');
      d.slots.push({ ...slot, id:id() }); save(d);
    },
    removeSlot(slotId) {
      const d = read();
      if (taken(d, slotId)) throw Error('Decline or cancel the booking first.');
      d.slots = d.slots.filter(s => s.id !== slotId || d.bookings.some(b => b.slotId === slotId));
      d.slots.forEach(s => { if (s.id === slotId) s.removed = true; });
      save(d);
    },
    book(slotId, who) {
      const d = read(); const s = d.slots.find(x => x.id === slotId);
      if (!s || s.removed || taken(d, slotId) || !future(s)) throw Error('That time is no longer open. Pick another.');
      d.bookings.push({ ...who, id:id(), slotId, status:'pending' }); save(d);
    },
    setStatus(bookingId, status) {
      const d = read(); d.bookings.find(b => b.id === bookingId).status = status; save(d);
    }
  };
})();
