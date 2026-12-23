/* Header, footer, toasts, form validation, animations, newsletter and contact. */
(function () {
  'use strict';
  const { request, session, escapeHtml } = window.EI;
  const page = document.body.dataset.page;

  /* ---------- Layout ---------- */
  const NAV = [['home', 'index.html', 'Home'], ['destinations', 'destinations.html', 'Destinations'],
    ['packages', 'packages.html', 'Packages'], ['about', 'about.html', 'About'], ['contact', 'contact.html', 'Contact']];

  function renderHeader() {
    const user = session.user;
    const links = NAV.map(([id, href, label]) =>
      `<li><a href="${href}"${id === page ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
    const account = user
      ? `<li><a href="profile.html">Hi, ${escapeHtml(user.full_name.split(' ')[0])}</a></li>
         <li><button type="button" class="link-btn" id="logout">Log out</button></li>`
      : '<li><a href="login.html">Log in</a></li><li><a href="register.html">Register</a></li>';
    document.getElementById('site-header').innerHTML = `
      <nav class="navbar" aria-label="Main">
        <div class="container nav-inner">
          <a class="brand" href="index.html"><img src="assets/icons/logo.svg" alt="" width="36" height="36"><b>Explore <span>India</span></b></a>
          <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="nav-menu" aria-label="Open menu"><span></span><span></span><span></span></button>
          <ul id="nav-menu" class="nav-menu">${links}${account}<li><a class="btn btn-accent" href="booking.html">Book Now</a></li></ul>
        </div>
      </nav>`;
    const toggle = document.querySelector('.nav-toggle');
    const menu = document.getElementById('nav-menu');
    const setOpen = (open) => {
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    document.getElementById('logout')?.addEventListener('click', () => {
      session.clear();
      location.href = 'index.html';
    });
    const bar = document.querySelector('.navbar');
    const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 30);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function renderFooter() {
    const social = [['Facebook', 'https://www.facebook.com/', 'f'], ['Instagram', 'https://www.instagram.com/', 'ig'],
      ['X', 'https://x.com/', 'x'], ['YouTube', 'https://www.youtube.com/', 'yt']]
      .map(([n, u, s]) => `<a href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${n}">${s}</a>`).join('');
    document.getElementById('site-footer').innerHTML = `
      <div class="container footer-grid">
        <div><p class="brand">Explore <span>India</span></p><p>Holidays across India, from the Himalaya to the backwaters.</p><div class="social">${social}</div></div>
        <div><h2>Explore</h2><a href="destinations.html">Destinations</a><a href="packages.html">Packages</a><a href="booking.html">Book a trip</a></div>
        <div><h2>Company</h2><a href="about.html">About</a><a href="contact.html">Contact</a><a href="profile.html">My bookings</a></div>
        <div><h2>Good to know</h2><p>Prices and ratings shown are sample data.</p><p>Photos from Unsplash.</p></div>
      </div>
      <p class="copyright">© ${new Date().getFullYear()} Explore India</p>`;
  }

  /* ---------- Toasts and loading ---------- */
  function toast(message, type = 'info') {
    let area = document.querySelector('.toast-area');
    if (!area) {
      area = document.createElement('div');
      area.className = 'toast-area';
      area.setAttribute('role', 'status');
      document.body.append(area);
    }
    const node = document.createElement('div');
    node.className = `toast toast-${type}`;
    node.textContent = message;
    area.append(node);
    setTimeout(() => node.remove(), 4500);
  }

  const loader = (label = 'Loading') => `<div class="loader"><span class="spinner"></span><span>${label}…</span></div>`;
  const errorBox = (message) => `<div class="empty"><p>${escapeHtml(message)}</p>
    <button type="button" class="btn btn-primary" onclick="location.reload()">Try again</button></div>`;

  /* ---------- Forms ---------- */
  function setError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    field.classList.toggle('invalid', Boolean(message));
    input.setAttribute('aria-invalid', String(Boolean(message)));
    const error = field.querySelector('.error');
    if (error) error.textContent = message || '';
  }

  function messageFor(input) {
    const value = input.value.trim();
    if (input.required && !value) return 'This field is required.';
    if (!value) return '';
    if (input.type === 'email' && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(value)) return 'Enter a valid email address.';
    if (input.type === 'tel' && !/^\+?\d{10,14}$/.test(value.replace(/[\s\-()]/g, ''))) return 'Enter a phone number with 10 to 14 digits.';
    if (input.minLength > 0 && value.length < input.minLength) return `Use at least ${input.minLength} characters.`;
    if (input.type === 'number' && (!Number.isInteger(Number(value)) || Number(value) < Number(input.min) || Number(value) > Number(input.max))) {
      return `Enter a whole number from ${input.min} to ${input.max}.`;
    }
    if (input.type === 'date' && input.min && value < input.min) return 'Choose a later date.';
    return '';
  }

  function validate(form) {
    let first = null;
    form.querySelectorAll('input, select, textarea').forEach((input) => {
      const message = messageFor(input);
      setError(input, message);
      if (message && !first) first = input;
    });
    first?.focus();
    return !first;
  }

  // Validates, disables the button while sending, and shows server errors beside fields.
  function handleForm(form, submit) {
    form.addEventListener('input', (e) => setError(e.target, ''));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const summary = form.querySelector('.form-error');
      if (summary) summary.textContent = '';
      if (!validate(form)) return;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.classList.add('busy');
      try {
        await submit(Object.fromEntries(new FormData(form)));
      } catch (error) {
        Object.entries(error.fields || {}).forEach(([name, text]) => {
          const input = form.elements[name];
          if (input) setError(input, text);
        });
        if (summary) summary.textContent = error.message;
        toast(error.message, 'error');
      } finally {
        button.disabled = false;
        button.classList.remove('busy');
      }
    });
  }

  /* ---------- Scroll animation and image fallback ---------- */
  const observer = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    });
  }, { threshold: 0.08 });

  function reveal(root = document) {
    root.querySelectorAll('.reveal:not(.visible)').forEach((el) => (observer ? observer.observe(el) : el.classList.add('visible')));
  }

  function useFallback(image) {
    if (image.dataset.fallback) return;
    image.dataset.fallback = '1';
    image.src = 'assets/images/fallback.svg';
  }
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') useFallback(e.target); }, true);

  window.EI.ui = { toast, loader, errorBox, validate, handleForm, setError, reveal };

  renderHeader();
  renderFooter();
  // Catch images that failed before this deferred script ran.
  document.querySelectorAll('img[src^="http"]').forEach((i) => { if (i.complete && !i.naturalWidth) useFallback(i); });
  reveal();

  const newsletter = document.getElementById('newsletter-form');
  if (newsletter) {
    handleForm(newsletter, async (data) => {
      const result = await request('/api/newsletter', { method: 'POST', body: data });
      toast(result.message, 'success');
      newsletter.reset();
    });
  }

  const contact = document.getElementById('contact-form');
  if (contact) {
    handleForm(contact, async (data) => {
      const result = await request('/api/contact', { method: 'POST', body: data });
      toast(result.message, 'success');
      contact.reset();
    });
  }
})();
