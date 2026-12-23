/* Login, registration and the profile page. */
(function () {
  'use strict';
  const { request, session, escapeHtml: e, money } = window.EI;
  const { handleForm, loader, errorBox, setError } = window.EI.ui;
  const page = document.body.dataset.page;

  // Only known local pages are allowed after login, which prevents open redirects.
  const requested = new URLSearchParams(location.search).get('next');
  const next = ['booking.html', 'profile.html'].includes(requested) ? requested : 'profile.html';

  if (page === 'login' || page === 'register') {
    const other = document.getElementById('switch-link');
    if (requested) other.href += `?next=${next}`;
    const form = document.getElementById(`${page}-form`);
    handleForm(form, async (data) => {
      if (page === 'register') {
        if (data.password !== data.confirm) {
          setError(form.elements.confirm, 'Passwords do not match.');
          return;
        }
        delete data.confirm;
      }
      session.save(await request(`/api/auth/${page}`, { method: 'POST', body: data }));
      location.href = next;
    });
  }

  if (page === 'profile') {
    if (!session.token) { location.replace('login.html?next=profile.html'); return; }
    const card = document.getElementById('profile-card');
    const list = document.getElementById('bookings-list');
    card.innerHTML = loader();
    list.innerHTML = loader();

    Promise.all([
      request('/api/auth/profile', { auth: true }),
      request('/api/bookings/my-bookings', { auth: true }),
    ]).then(([user, bookings]) => {
      card.innerHTML = `<h1>${e(user.full_name)}</h1><p>${e(user.email)} · ${e(user.phone)}</p>
        <p class="muted">Member since ${new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>`;
      list.innerHTML = bookings.length ? bookings.map((b) => `
        <article class="panel booking-item">
          <div><span class="tag">${e(b.booking_ref)}</span><h3>${e(b.package_title)}</h3>
            <p>${e(b.travel_date)} to ${e(b.return_date)} · ${b.travelers} traveller(s)</p>
            ${b.special_requests ? `<p class="muted">Requests: ${e(b.special_requests)}</p>` : ''}</div>
          <div class="booking-side"><strong>${money(b.total_price)}</strong><span class="status">${e(b.status)} · ${e(b.payment_status)}</span></div>
        </article>`).join('')
        : '<div class="empty"><p>No bookings yet.</p><a class="btn btn-accent" href="booking.html">Book your first trip</a></div>';
    }).catch((error) => {
      if (error.status === 401) { location.replace('login.html?next=profile.html'); return; }
      card.innerHTML = errorBox(error.message);
      list.innerHTML = '';
    });
  }
})();
