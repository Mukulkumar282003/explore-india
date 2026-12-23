/* Booking form: dependent selects, live server price estimate, submit and confirmation. */
(function () {
  'use strict';
  const { request, session, escapeHtml: e, money } = window.EI;
  const { toast, handleForm, setError } = window.EI.ui;
  const form = document.getElementById('booking-form');
  const summary = document.getElementById('price-summary');
  const field = (name) => form.elements[name];
  const params = new URLSearchParams(location.search);
  const DRAFT = 'ei_booking_draft';
  let packages = [];
  let latest = 0;

  const toISO = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const addDays = (iso, days) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + days); return toISO(d); };
  const selected = () => packages.find((p) => p.id === Number(field('package_id').value));
  const draft = {
    save() { try { sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* blocked */ } },
    load() { try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch { return {}; } },
    clear() { try { sessionStorage.removeItem(DRAFT); } catch { /* blocked */ } },
  };

  function fillPackages(keep) {
    const id = Number(field('destination_id').value);
    const options = packages.filter((p) => p.destination_id === id);
    field('package_id').innerHTML = `<option value="">${id ? 'Choose a package' : 'Choose a destination first'}</option>` +
      options.map((p) => `<option value="${p.id}">${e(p.category)}, ${p.days} days, ${money(p.price)} per person</option>`).join('');
    if (options.some((p) => p.id === Number(keep))) field('package_id').value = keep;
  }

  function syncDates() {
    const travel = field('travel_date').value;
    const nights = selected()?.nights || 1;
    if (!travel) return;
    const earliest = addDays(travel, nights);
    field('return_date').min = earliest;
    if (!field('return_date').value || field('return_date').value < earliest) field('return_date').value = earliest;
  }

  async function estimate() {
    const ticket = ++latest;
    const trip = {
      destination_id: Number(field('destination_id').value),
      package_id: Number(field('package_id').value),
      travel_date: field('travel_date').value,
      return_date: field('return_date').value,
      travelers: Number(field('travelers').value),
    };
    if (!trip.package_id || !trip.travel_date || !trip.return_date || trip.travelers < 1 || trip.travelers > 20) {
      summary.innerHTML = '<p class="muted">Choose a package and dates to see your estimate.</p>';
      return;
    }
    try {
      const p = await request('/api/bookings/estimate', { method: 'POST', body: trip });
      if (ticket !== latest) return;
      const row = (label, value) => `<div class="row"><span>${label}</span><span>${money(value)}</span></div>`;
      summary.innerHTML = `<p><strong>${e(selected().title)}</strong></p>
        ${row(`${money(p.price_per_person)} × ${p.travelers}`, p.base_amount)}
        ${p.extra_nights ? row(`${p.extra_nights} extra night(s)`, p.extra_nights_amount) : ''}
        ${row('GST (5%)', p.gst)}
        <div class="row total"><span>Total</span><span>${money(p.total)}</span></div>`;
    } catch (error) {
      if (ticket === latest) summary.innerHTML = `<p class="form-error">${e(error.message)}</p>`;
    }
  }

  function confirmation(b) {
    const box = document.getElementById('confirmation');
    box.innerHTML = `<p class="confirm-icon" aria-hidden="true">✓</p><h2>Booking received</h2>
      <p>Your booking ID is <strong class="ref">${e(b.booking_ref)}</strong></p>
      <p>${e(b.package_title)}<br>${e(b.travel_date)} to ${e(b.return_date)} · ${b.travelers} traveller(s)</p>
      <p>Total ${money(b.total_price)}. Status: ${e(b.status)}. Payment: ${e(b.payment_status)}.</p>
      <p><a class="btn btn-primary" href="profile.html">View my bookings</a> <a class="btn btn-outline" href="booking.html">Book another trip</a></p>`;
    box.hidden = false;
    document.getElementById('booking-layout').hidden = true;
    box.focus();
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function init() {
    const tomorrow = addDays(toISO(new Date()), 1);
    field('travel_date').min = tomorrow;
    field('return_date').min = addDays(tomorrow, 1);
    document.getElementById('login-note').hidden = Boolean(session.token);

    let destinations;
    try {
      [destinations, packages] = await Promise.all([request('/api/destinations'), request('/api/packages')]);
    } catch (error) {
      form.querySelector('.form-error').textContent = error.message;
      return;
    }
    field('destination_id').innerHTML = '<option value="">Choose a destination</option>' +
      [...destinations].sort((a, b) => a.name.localeCompare(b.name))
        .map((d) => `<option value="${d.id}">${e(d.name)}, ${e(d.state)}</option>`).join('');

    const saved = draft.load();
    const user = session.user || {};
    ['full_name', 'email', 'phone'].forEach((n) => { field(n).value = saved[n] || user[n] || ''; });
    ['travelers', 'travel_date', 'return_date', 'special_requests'].forEach((n) => { if (saved[n]) field(n).value = saved[n]; });
    // A link from a card wins over an older draft.
    field('destination_id').value = params.get('destination') || saved.destination_id || '';
    fillPackages(params.get('package') || saved.package_id);
    syncDates();
    estimate();
  }

  form.addEventListener('change', (event) => {
    const { name } = event.target;
    if (name === 'destination_id') fillPackages();
    if (['destination_id', 'package_id', 'travel_date'].includes(name)) syncDates();
    draft.save();
    estimate();
  });
  form.addEventListener('input', draft.save);

  handleForm(form, async (data) => {
    if (data.return_date <= data.travel_date) {
      setError(field('return_date'), 'Return date must be after the travel date.');
      return;
    }
    if (!session.token) {
      draft.save();
      location.href = 'login.html?next=booking.html';
      return;
    }
    const body = { ...data, destination_id: Number(data.destination_id), package_id: Number(data.package_id), travelers: Number(data.travelers) };
    try {
      const booking = await request('/api/bookings', { method: 'POST', body, auth: true });
      draft.clear();
      toast('Booking saved.', 'success');
      confirmation(booking);
    } catch (error) {
      if (error.status === 401) { draft.save(); location.href = 'login.html?next=booking.html'; return; }
      throw error;
    }
  });

  init();
})();
