/* Home cards, destination list and filters, details page and packages. */
(function () {
  'use strict';
  const { request, escapeHtml: e, money, img } = window.EI;
  const { loader, errorBox, reveal } = window.EI.ui;
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);

  const destinationCard = (d) => `
    <article class="card reveal">
      <a class="card-media" href="destination-details.html?id=${d.id}" tabindex="-1" aria-hidden="true">
        <img src="${e(img(d.image, 700))}" alt="${e(d.name)}, ${e(d.state)}" loading="lazy"></a>
      <div class="card-body">
        <div class="card-top"><span class="tag">${e(d.state)}</span><span class="rating" aria-label="Rated ${d.rating} out of 5">★ ${d.rating.toFixed(1)}</span></div>
        <h3>${e(d.name)}</h3>
        <p>${e(d.short_description)}</p>
        <div class="card-foot"><span class="price"><small>From</small> ${money(d.starting_price)}</span>
          <a class="btn btn-primary" href="destination-details.html?id=${d.id}">Explore Details<span class="sr-only"> of ${e(d.name)}</span></a></div>
      </div>
    </article>`;

  const packageCard = (p) => `
    <article class="card reveal">
      <div class="card-media"><img src="${e(img(p.image, 700))}" alt="${e(p.destination_name)}" loading="lazy"><span class="badge">${e(p.category)}</span></div>
      <div class="card-body">
        <div class="card-top"><span class="tag">${e(p.destination_name)}</span><span>${p.days} days / ${p.nights} nights</span></div>
        <h3>${e(p.title)}</h3>
        <ul class="ticks">${p.inclusions.map((i) => `<li>${e(i)}</li>`).join('')}</ul>
        <details><summary>View itinerary</summary><ol>${p.itinerary.map((i) => `<li>${e(i)}</li>`).join('')}</ol></details>
        <div class="card-foot"><span class="price">${money(p.price)} <small>per person</small></span>
          <a class="btn btn-accent" href="booking.html?destination=${p.destination_id}&package=${p.id}">Book Now</a></div>
      </div>
    </article>`;

  function fill(container, items, card, emptyText) {
    container.innerHTML = items.length ? items.map(card).join('') : `<div class="empty"><p>${emptyText}</p></div>`;
    reveal(container);
  }

  async function load(container, task) {
    container.innerHTML = loader();
    try { await task(); } catch (error) { container.innerHTML = errorBox(error.message); }
  }

  function chipGroup(id, initial, onChange) {
    const group = $(id);
    const select = (value) => group.querySelectorAll('.chip').forEach((chip) =>
      chip.setAttribute('aria-pressed', String(chip.dataset.value === value)));
    select(initial);
    group.addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      select(chip.dataset.value);
      onChange(chip.dataset.value);
    });
  }

  /* ---------- Home ---------- */
  function home() {
    load($('popular-grid'), async () => {
      const all = await request('/api/destinations');
      const popular = [...all].sort((a, b) => b.rating - a.rating).slice(0, 6);
      fill($('popular-grid'), popular, destinationCard, 'No destinations yet.');
      $('destination-names').innerHTML = all.map((d) => `<option value="${e(d.name)}">`).join('');
    });
    load($('trending-grid'), async () => {
      const all = await request('/api/packages');
      // One package from each of three popular styles.
      const picks = ['Honeymoon Package', 'Adventure Trip', 'Family Tour']
        .map((c) => all.find((p) => p.category === c)).filter(Boolean);
      fill($('trending-grid'), picks, packageCard, 'No packages yet.');
    });
  }

  /* ---------- Destination list ---------- */
  function list() {
    const grid = $('destination-grid');
    const state = { q: (params.get('q') || '').slice(0, 60), region: '', experience: params.get('experience') || '' };
    let all = [];
    let matches = null; // ids returned by the search endpoint
    let latest = 0;

    function render() {
      const max = Number($('max-price').value) || Infinity;
      const sort = $('sort').value;
      const items = all.filter((d) =>
        (!matches || matches.has(d.id)) &&
        (!state.region || d.region === state.region) &&
        (!state.experience || d.experiences.includes(state.experience)) &&
        d.starting_price <= max);
      if (sort === 'price-asc') items.sort((a, b) => a.starting_price - b.starting_price);
      if (sort === 'price-desc') items.sort((a, b) => b.starting_price - a.starting_price);
      if (sort === 'rating') items.sort((a, b) => b.rating - a.rating);
      fill(grid, items, destinationCard, 'No destinations match. Try clearing a filter.');
      $('result-count').textContent = `${items.length} destination${items.length === 1 ? '' : 's'}`;
    }

    async function search() {
      const ticket = ++latest;
      const q = state.q.trim();
      const found = q ? await request(`/api/destinations/search?q=${encodeURIComponent(q)}`) : null;
      if (ticket !== latest) return; // a newer keystroke has taken over
      matches = found && new Set(found.map((d) => d.id));
      render();
    }

    $('q').value = state.q;
    let timer;
    $('q').addEventListener('input', (event) => {
      state.q = event.target.value;
      clearTimeout(timer);
      timer = setTimeout(() => search().catch((error) => { grid.innerHTML = errorBox(error.message); }), 250);
    });
    $('filter-form').addEventListener('submit', (event) => event.preventDefault());
    $('max-price').addEventListener('change', render);
    $('sort').addEventListener('change', render);
    chipGroup('region-chips', state.region, (v) => { state.region = v; render(); });
    chipGroup('experience-chips', state.experience, (v) => { state.experience = v; render(); });
    load(grid, async () => { all = await request('/api/destinations'); await search(); });
  }

  /* ---------- Details ---------- */
  function lightbox(images, name) {
    const dialog = $('lightbox');
    const picture = dialog.querySelector('img');
    let index = 0;
    const show = (i) => {
      index = (i + images.length) % images.length;
      delete picture.dataset.fallback;
      picture.src = img(images[index], 1600);
      picture.alt = `${name}, photo ${index + 1} of ${images.length}`;
    };
    document.querySelectorAll('.gallery button').forEach((button) =>
      button.addEventListener('click', () => { show(Number(button.dataset.index)); dialog.showModal(); }));
    dialog.querySelector('.lightbox-close').onclick = () => dialog.close();
    dialog.querySelector('.lightbox-prev').onclick = () => show(index - 1);
    dialog.querySelector('.lightbox-next').onclick = () => show(index + 1);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
    });
  }

  function details() {
    const root = $('details');
    const id = Number(params.get('id'));
    const bulletList = (items) => `<ul class="ticks">${items.map((i) => `<li>${e(i)}</li>`).join('')}</ul>`;
    const missing = () => {
      root.innerHTML = `<section class="not-found"><div class="container center"><h1>Destination not found</h1>
        <a class="btn btn-accent" href="destinations.html">Browse destinations</a></div></section>`;
    };
    if (!Number.isInteger(id) || id < 1) return missing();
    root.innerHTML = `<div class="page-top">${loader()}</div>`;
    request(`/api/destinations/${id}`).then((d) => {
      document.title = `${d.name}, ${d.state} | Explore India`;
      document.querySelector('meta[name="description"]').content = d.short_description;
      root.innerHTML = `
        <section class="page-banner page-banner-tall">
          <img class="page-banner-img" src="${e(img(d.image, 2000))}" alt="${e(d.name)}">
          <div class="container"><h1>${e(d.name)}</h1><p>${e(d.state)} · ★ ${d.rating.toFixed(1)} · From ${money(d.starting_price)}</p>
            <a class="btn btn-accent" href="booking.html?destination=${d.id}">Book Now</a></div>
        </section>
        <section class="section"><div class="container">
          <div class="gallery">${d.gallery.map((url, i) => `<button type="button" data-index="${i}" aria-label="Open photo ${i + 1}">
            <img src="${e(img(url, 600))}" alt="${e(d.name)} photo ${i + 1}" loading="lazy"></button>`).join('')}</div>
          <div class="detail-grid">
            <div>
              <h2>Overview</h2><p>${e(d.overview)}</p>
              <h2>Best time to visit</h2><p>${e(d.best_time)}</p>
              <h2>Famous attractions</h2>${bulletList(d.attractions)}
              <h2>Things to do</h2>${bulletList(d.activities)}
              <h2>Travel tips</h2>${bulletList(d.tips)}
            </div>
            <aside>
              <div class="panel"><h2>Where to stay</h2>${d.stays.map((s) => `<p><strong>${e(s.type)}</strong><br>${e(s.detail)}<br><span class="muted">${e(s.price)}</span></p>`).join('')}</div>
              <div class="panel"><h2>Estimated daily budget</h2><table>${d.budget.map((b) => `<tr><th scope="row">${e(b.style)}</th><td>${e(b.per_day)}</td></tr>`).join('')}</table>
                <p class="muted small">Per person, approximate.</p></div>
            </aside>
          </div>
        </div></section>
        <section class="section section-alt"><div class="container">
          <div class="section-head"><h2>Packages for ${e(d.name)}</h2></div>
          <div class="card-grid" id="detail-packages"></div>
        </div></section>`;
      fill($('detail-packages'), d.packages, packageCard, 'Packages are coming soon.');
      lightbox(d.gallery, d.name);
    }).catch((error) => {
      if (error.status === 404) return missing();
      root.innerHTML = `<div class="page-top">${errorBox(error.message)}</div>`;
    });
  }

  /* ---------- Packages ---------- */
  function packages() {
    const grid = $('package-grid');
    let all = [];
    let category = params.get('category') || '';
    const render = () => {
      const items = all.filter((p) => !category || p.category === category);
      fill(grid, items, packageCard, 'No packages in this category yet.');
      $('result-count').textContent = `${items.length} package${items.length === 1 ? '' : 's'}`;
    };
    chipGroup('category-chips', category, (v) => { category = v; render(); });
    load(grid, async () => { all = await request('/api/packages'); render(); });
  }

  ({ home, destinations: list, details, packages })[page]?.();
})();
