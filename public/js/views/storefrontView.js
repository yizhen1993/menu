export async function renderStorefrontView(root, ctx, slugParam, query, viewOpts = {}) {
  const { merchant: initialMerchant } = await ctx.api(`/api/merchants/${slugParam}`);
  let merchant = initialMerchant;
  ctx.subscribeMerchant(merchant.slug);

  const memberStorageKey = `kopitiam_member_${merchant.slug}`;
  const ordersStorageKey = `kopitiam_orders_${merchant.slug}`;

  const loadJson = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch (_) { return fallback; }
  };
  const saveJson = (k, val) => {
    try { localStorage.setItem(k, JSON.stringify(val)); } catch (_) {}
  };

  const savedMember = loadJson(memberStorageKey, null);
  const savedOrderIds = loadJson(ordersStorageKey, []);
  const latestSavedOrder = (merchant.orders || []).find((o) => savedOrderIds.includes(o.id)) || null;

  const tableFromUrl = query.get('table') || 'T01';
  const state = {
    channel: merchant.channels?.dineIn !== false ? 'dine-in' : 'pickup',
    tableNo: tableFromUrl,
    search: '',
    tagFilter: 'all',
    activeCatId: 'all',
    voucherCode: '',
    cart: [],
    member: savedMember,
    orderIds: Array.isArray(savedOrderIds) ? savedOrderIds : [],
    activeOrder: latestSavedOrder
  };

  const applyTheme = () => {
    document.documentElement.style.setProperty('--brand', merchant.accentColor || '#FF5A1F');
    document.title = `${merchant.name} — Order Online`;
    const logoEl = document.getElementById('order-brand-mark');
    const nameEl = document.getElementById('order-store-name');
    const subEl = document.getElementById('order-store-sub');
    const histBtn = document.getElementById('btn-order-history');
    if (logoEl) logoEl.textContent = merchant.logoEmoji || '🍽️';
    if (nameEl) nameEl.textContent = merchant.name;
    if (subEl) {
      subEl.textContent = state.channel === 'dine-in'
        ? `Dine-In · Table ${state.tableNo}`
        : `${state.channel === 'pickup' ? 'Self Pickup' : 'Delivery'} · ${merchant.prepTimeMin}m prep`;
    }
    if (histBtn) {
      const myOrdersCount = (merchant.orders || []).filter((o) => state.orderIds.includes(o.id)).length;
      histBtn.style.display = myOrdersCount > 0 ? 'inline-flex' : 'none';
      histBtn.textContent = `🧾 Orders (${myOrdersCount})`;
    }
  };

  const calcCartTotals = () => {
    const subtotal = state.cart.reduce((s, c) => s + c.unitTotal * c.qty, 0);
    let discount = 0;
    const v = (merchant.vouchers || []).find((x) => x.active && x.code === state.voucherCode);
    if (v && subtotal >= (v.minSpend || 0)) {
      discount = v.discountType === 'percent' ? (subtotal * v.value) / 100 : Math.min(subtotal, v.value);
    }
    const net = Math.max(0, subtotal - discount);
    const serviceCharge = state.channel === 'dine-in' ? (net * (merchant.serviceChargePct || 0)) / 100 : 0;
    const tax = ((net + serviceCharge) * (merchant.taxPct || 0)) / 100;
    const deliveryFee = state.channel === 'delivery' && state.cart.length ? (merchant.deliveryFee || 0) : 0;
    const total = net + serviceCharge + tax + deliveryFee;
    return { subtotal, discount, serviceCharge, tax, deliveryFee, total };
  };

  const render = () => {
    applyTheme();
    const activeCats = (merchant.categories || []).filter((c) => c.active !== false);
    const visibleItems = (merchant.items || []).filter((it) => {
      const okCat = state.activeCatId === 'all' || it.categoryId === state.activeCatId;
      const okTag = state.tagFilter === 'all' || (it.tags || []).includes(state.tagFilter);
      const okSearch = !state.search || it.name.toLowerCase().includes(state.search) || it.description.toLowerCase().includes(state.search);
      return okCat && okTag && okSearch;
    });

    const totals = calcCartTotals();
    const totalQty = state.cart.reduce((s, c) => s + c.qty, 0);

    root.innerHTML = `
      <div class="storefront-wrap">
        <section class="sf-hero">
          <div class="sf-hero-top">
            <div class="sf-store-title">
              <div class="sf-logo">${ctx.esc(merchant.logoEmoji || '🍽️')}</div>
              <div>
                <h1 class="sf-title-h1">${ctx.esc(merchant.name)}</h1>
                <p style="font-size:13px;opacity:0.92;margin-top:3px">${ctx.esc(merchant.tagline)}</p>
              </div>
            </div>
            ${!viewOpts.standalone ? `<a href="/merchant/${merchant.slug}" class="sf-glass-pill" data-nav="/merchant/${merchant.slug}">⚙️ Merchant Settings</a>` : ''}
          </div>
          <div class="sf-meta-pills">
            <span class="sf-glass-pill">★ ${merchant.rating}</span>
            <span class="sf-glass-pill">⏱️ ~${merchant.prepTimeMin}m</span>
            <span class="sf-glass-pill">🕒 ${ctx.esc(merchant.openHours)}</span>
            <span class="sf-glass-pill">📍 ${ctx.esc(merchant.city)}</span>
          </div>
        </section>

        ${state.activeOrder ? renderOrderTrackerHtml(state.activeOrder) : ''}

        <div class="card sf-control-bar">
          <div class="sf-channel-group">
            <div class="channel-tabs">
              ${merchant.channels?.dineIn !== false ? `<button class="channel-btn ${state.channel === 'dine-in' ? 'active' : ''}" data-chan="dine-in">🍽️ Dine-In</button>` : ''}
              ${merchant.channels?.pickup !== false ? `<button class="channel-btn ${state.channel === 'pickup' ? 'active' : ''}" data-chan="pickup">🛍️ Pickup</button>` : ''}
              ${merchant.channels?.delivery !== false ? `<button class="channel-btn ${state.channel === 'delivery' ? 'active' : ''}" data-chan="delivery">🛵 Delivery</button>` : ''}
            </div>
            ${state.channel === 'dine-in' ? `
              <select id="sf-table-sel" class="select sf-table-select" aria-label="Select table number">
                ${Array.from({ length: merchant.tableCount || 12 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`).map((t) => `<option value="${t}" ${t === state.tableNo ? 'selected' : ''}>Table ${t}</option>`).join('')}
              </select>
            ` : ''}
          </div>
          <button id="btn-member-signin" class="btn btn-sm sf-member-btn">
            ${state.member ? `🏅 ${ctx.esc(state.member.name)} · ${state.member.points} pts` : '🏅 Member Login / Rewards'}
          </button>
        </div>

        ${(merchant.vouchers || []).filter((v) => v.active).length ? `
          <div class="voucher-strip">
            ${merchant.vouchers.filter((v) => v.active).map((v) => `
              <button class="voucher-chip ${state.voucherCode === v.code ? 'applied' : ''}" data-apply-vch="${v.code}">
                🎟️ ${ctx.esc(v.code)} · ${v.discountType === 'percent' ? `${v.value}% OFF` : `${merchant.currency}${v.value} OFF`} ${state.voucherCode === v.code ? '✓' : ''}
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div class="sf-sticky-nav ${viewOpts.standalone ? 'standalone' : ''}">
          <div class="cat-pills">
            <button class="cat-pill ${state.activeCatId === 'all' ? 'active' : ''}" data-sf-cat="all">All Menu</button>
            ${activeCats.map((c) => `
              <button class="cat-pill ${state.activeCatId === c.id ? 'active' : ''}" data-sf-cat="${c.id}">${ctx.esc(c.icon)} ${ctx.esc(c.name)}</button>
            `).join('')}
          </div>
          <div class="sf-filter-controls">
            <select id="sf-tag-filter" class="select sf-tag-select" aria-label="Filter by dietary preference">
              <option value="all" ${state.tagFilter === 'all' ? 'selected' : ''}>All Dietary</option>
              <option value="Popular" ${state.tagFilter === 'Popular' ? 'selected' : ''}>🔥 Popular</option>
              <option value="Halal" ${state.tagFilter === 'Halal' ? 'selected' : ''}>🌙 Halal</option>
              <option value="Spicy" ${state.tagFilter === 'Spicy' ? 'selected' : ''}>🌶️ Spicy</option>
              <option value="Veg" ${state.tagFilter === 'Veg' ? 'selected' : ''}>🥗 Veg</option>
            </select>
            <input id="sf-search" class="input sf-search-input" type="search" value="${ctx.esc(state.search)}" placeholder="Search dishes..." />
          </div>
        </div>

        ${activeCats.map((c) => {
          const catItems = visibleItems.filter((it) => it.categoryId === c.id);
          if (catItems.length === 0) return '';
          return `
            <section class="sf-cat-section">
              <h2 class="sf-cat-title">${ctx.esc(c.icon)} ${ctx.esc(c.name)} <small style="font-size:12.5px;color:var(--muted);font-weight:500">${ctx.esc(c.description || '')}</small></h2>
              <div class="dish-grid">
                ${catItems.map((it) => `
                  <article class="card dish-card ${!it.available ? 'sold-out' : ''}" data-dish-id="${it.id}">
                    <div class="dish-card-info">
                      <div>
                        <h4>${ctx.esc(it.name)}</h4>
                        <div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0">
                          ${(it.tags || []).map((t) => `<span class="badge">${ctx.esc(t)}</span>`).join('')}
                          ${!it.available ? `<span class="badge badge-red">Sold Out</span>` : ''}
                        </div>
                        <p class="dish-card-desc">${ctx.esc(it.description)}</p>
                      </div>
                      <div class="dish-price-row">
                        <span class="dish-price">${merchant.currency} ${Number(it.price).toFixed(2)}</span>
                        ${it.compareAtPrice ? `<span class="dish-compare">${merchant.currency} ${Number(it.compareAtPrice).toFixed(2)}</span>` : ''}
                      </div>
                    </div>
                    <div class="dish-visual">
                      ${it.imageUrl ? `<img src="${ctx.esc(it.imageUrl)}" alt="${ctx.esc(it.name)}" />` : ctx.esc(it.emoji || '🍽️')}
                      ${it.available ? `<button type="button" class="dish-add-btn" aria-label="Add ${ctx.esc(it.name)}">+</button>` : ''}
                    </div>
                  </article>
                `).join('')}
              </div>
            </section>
          `;
        }).join('') || `<div class="card" style="padding:36px;text-align:center;color:var(--muted)">No matching dishes found. Try clearing your filter.</div>`}

        <footer class="sf-footer">
          <span>Powered by <strong>Kopitiam Menu Hub</strong></span>
          <a href="/merchant/${merchant.slug}" class="sf-footer-link">Store Owner Portal ↗</a>
        </footer>
      </div>

      ${totalQty > 0 ? `
        <div class="floating-cart-bar" id="floating-cart-bar" role="button" tabindex="0">
          <div>
            <strong>🛒 ${totalQty} item${totalQty > 1 ? 's' : ''}</strong>
            <div style="font-size:12px;opacity:0.85">${state.channel === 'dine-in' ? `Table ${state.tableNo}` : state.channel.toUpperCase()} · Tap to checkout</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <strong>${merchant.currency} ${totals.total.toFixed(2)}</strong>
            <span class="btn btn-primary btn-sm">Checkout →</span>
          </div>
        </div>
      ` : ''}
    `;

    bindEvents();
  };

  function renderOrderTrackerHtml(ord) {
    const steps = [
      { k: 'pending', label: '1. Sent' },
      { k: 'preparing', label: '2. Cooking' },
      { k: 'ready', label: '3. Ready!' },
      { k: 'completed', label: '4. Served' }
    ];
    const idx = steps.findIndex((s) => s.k === ord.status);
    return `
      <div class="card order-tracker-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong style="font-size:15.5px">🧾 Live Order ${ctx.esc(ord.orderNo)} · ${ctx.esc(ord.tableNo)}</strong>
            <div style="font-size:12.5px;color:var(--muted)">${merchant.currency} ${Number(ord.total).toFixed(2)} · +${ord.earnedPoints} Loyalty Pts</div>
          </div>
          <div style="display:flex;gap:6px">
            <button id="btn-receipt-view" class="btn btn-sm">Receipt</button>
            <button id="btn-rate-order" class="btn btn-sm">${ord.rating ? `${ord.rating}★ Rated` : '⭐ Rate'}</button>
          </div>
        </div>
        <div class="stepper">
          ${steps.map((s, si) => `<div class="step-node ${si <= idx ? 'done' : ''}">${s.label}</div>`).join('')}
        </div>
      </div>
    `;
  }

  function bindEvents() {
    root.querySelectorAll('[data-chan]').forEach((b) => {
      b.addEventListener('click', () => { state.channel = b.dataset.chan; render(); });
    });
    root.querySelector('#sf-table-sel')?.addEventListener('change', (e) => { state.tableNo = e.target.value; render(); });
    root.querySelectorAll('[data-sf-cat]').forEach((b) => {
      b.addEventListener('click', () => { state.activeCatId = b.dataset.sfCat; render(); });
    });
    root.querySelector('#sf-tag-filter')?.addEventListener('change', (e) => { state.tagFilter = e.target.value; render(); });
    root.querySelector('#sf-search')?.addEventListener('input', (e) => { state.search = e.target.value.trim().toLowerCase(); render(); });

    root.querySelectorAll('[data-apply-vch]').forEach((b) => {
      b.addEventListener('click', () => {
        state.voucherCode = state.voucherCode === b.dataset.applyVch ? '' : b.dataset.applyVch;
        render();
      });
    });

    root.querySelectorAll('[data-dish-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const item = merchant.items.find((x) => x.id === card.dataset.dishId);
        if (!item || !item.available) return;
        openItemCustomizer(item);
      });
    });

    root.querySelector('#floating-cart-bar')?.addEventListener('click', openCheckoutModal);
    document.getElementById('btn-order-history')?.addEventListener('click', openOrderHistoryModal);
    root.querySelector('#btn-receipt-view')?.addEventListener('click', openOrderHistoryModal);

    root.querySelector('#btn-member-signin')?.addEventListener('click', () => {
      ctx.openModal(`
        <div class="modal-head"><h2>🏅 Member Rewards</h2><button class="close-btn" data-close-modal>✕</button></div>
        <form id="member-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="field"><label>Mobile Phone Number</label><input name="phone" class="input" type="tel" placeholder="e.g. 0123456789" value="${ctx.esc(state.member?.phone || '')}" required /></div>
          <p style="font-size:12.5px;color:var(--muted)">Try <strong>0123456789</strong> (demo Gold member) or enter your phone to earn 1 pt per ${merchant.currency}1 spent.</p>
          <div style="display:flex;gap:8px">
            ${state.member ? `<button type="button" id="btn-member-logout" class="btn">Sign Out</button>` : ''}
            <button type="submit" class="btn btn-primary" style="flex:1">Check Points &amp; Sign In ✓</button>
          </div>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#btn-member-logout')?.addEventListener('click', () => {
          state.member = null;
          saveJson(memberStorageKey, null);
          ctx.closeModal();
          ctx.toast('Signed out of Member Rewards');
          render();
        });
        modalEl.querySelector('#member-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const phone = ev.target.phone.value.trim();
          const out = await ctx.api(`/api/merchants/${merchant.slug}/member?phone=${encodeURIComponent(phone)}`);
          state.member = out.member || { phone, name: 'Member Guest', points: 0, tier: 'Bronze' };
          saveJson(memberStorageKey, state.member);
          ctx.closeModal();
          ctx.toast(`Welcome ${state.member.name} (${state.member.points} pts)`);
          render();
        });
      });
    });

    root.querySelector('#btn-rate-order')?.addEventListener('click', () => {
      if (!state.activeOrder) return;
      ctx.openModal(`
        <div class="modal-head"><h2>⭐ Rate Your Meal</h2><button class="close-btn" data-close-modal>✕</button></div>
        <form id="review-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="field"><label>Star Rating</label>
            <select name="rating" class="select">
              <option value="5">★★★★★ (5/5 Amazing!)</option>
              <option value="4">★★★★☆ (4/5 Great)</option>
              <option value="3">★★★☆☆ (3/5 Good)</option>
            </select>
          </div>
          <div class="field"><label>Quick Comment</label><textarea name="reviewText" class="textarea" placeholder="Loved the food & fast QR service!"></textarea></div>
          <button type="submit" class="btn btn-primary">Submit Review ✓</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#review-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const form = ev.target;
          const out = await ctx.api(`/api/merchants/${merchant.slug}/orders/${state.activeOrder.id}/review`, {
            method: 'POST',
            body: { rating: Number(form.rating.value), reviewText: form.reviewText.value }
          });
          state.activeOrder = out.order;
          ctx.closeModal();
          ctx.toast('Thank you for your review!');
          render();
        });
      });
    });
  }

  function openOrderHistoryModal() {
    const myOrders = (merchant.orders || []).filter((o) => state.orderIds.includes(o.id));
    ctx.openModal(`
      <div class="modal-head"><h2>🧾 My Orders &amp; Receipts</h2><button class="close-btn" data-close-modal>✕</button></div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${myOrders.length === 0 ? `<p style="color:var(--muted);font-size:13.5px">No recent orders placed from this device yet.</p>` : myOrders.map((o) => `
          <div class="card" style="padding:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong>${ctx.esc(o.orderNo)} · ${ctx.esc(o.tableNo)}</strong>
              <span class="badge ${o.status === 'ready' || o.status === 'completed' ? 'badge-green' : 'badge-orange'}">${o.status.toUpperCase()}</span>
            </div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:8px">
              ${o.items.map((it) => `${it.qty}× ${ctx.esc(it.name)}`).join(', ')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong>${merchant.currency} ${Number(o.total).toFixed(2)}</strong>
              <button class="btn btn-sm btn-primary" data-reorder-id="${o.id}">🔁 Order Again</button>
            </div>
          </div>
        `).join('')}
      </div>
    `, (modalEl) => {
      modalEl.querySelectorAll('[data-reorder-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const ord = myOrders.find((x) => x.id === b.dataset.reorderId);
          if (!ord) return;
          ord.items.forEach((line) => {
            const dbItem = merchant.items.find((i) => i.id === line.itemId);
            if (!dbItem || !dbItem.available) return;
            state.cart.push({
              itemId: dbItem.id,
              name: dbItem.name,
              emoji: dbItem.emoji,
              qty: line.qty,
              unitTotal: dbItem.price,
              modifierOptionIds: [],
              modLabels: [],
              note: line.note || ''
            });
          });
          ctx.closeModal();
          ctx.toast('Previous items added back to tray!');
          render();
        });
      });
    });
  }

  function openItemCustomizer(item) {
    const groups = (item.modifierGroupIds || []).map((id) => merchant.modifierGroups.find((g) => g.id === id)).filter(Boolean);
    let qty = 1;

    ctx.openModal(`
      <div class="modal-head">
        <h2>${ctx.esc(item.emoji || '🍽️')} ${ctx.esc(item.name)}</h2>
        <button class="close-btn" data-close-modal>✕</button>
      </div>
      <p style="font-size:13.5px;color:var(--muted);margin-bottom:14px">${ctx.esc(item.description)}</p>
      <form id="cust-form">
        ${groups.map((g) => `
          <div class="mod-group">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13.5px">${ctx.esc(g.name)}</strong>
              <span class="badge ${g.required ? 'badge-orange' : ''}">${g.required ? 'Required' : 'Optional'}</span>
            </div>
            ${g.options.map((opt, idx) => `
              <label class="mod-opt-row">
                <span style="display:flex;align-items:center;gap:8px">
                  <input type="${g.multiSelect ? 'checkbox' : 'radio'}" name="grp-${g.id}" value="${opt.id}" data-delta="${opt.priceDelta}" data-label="${ctx.esc(opt.label)}" ${!g.multiSelect && g.required && idx === 0 ? 'checked' : ''} />
                  ${ctx.esc(opt.label)}
                </span>
                <span style="font-weight:700">${opt.priceDelta > 0 ? `+${merchant.currency} ${Number(opt.priceDelta).toFixed(2)}` : 'Included'}</span>
              </label>
            `).join('')}
          </div>
        `).join('')}
        <div class="field" style="margin-bottom:14px"><label>Special Kitchen Note</label><input name="note" class="input" placeholder="e.g. No peanuts, extra hot..." /></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div style="display:flex;align-items:center;gap:10px">
            <button type="button" class="btn btn-sm" id="cust-minus" style="min-width:40px;min-height:40px">−</button>
            <strong id="cust-qty" style="min-width:20px;text-align:center">1</strong>
            <button type="button" class="btn btn-sm" id="cust-plus" style="min-width:40px;min-height:40px">+</button>
          </div>
          <button type="submit" class="btn btn-primary" style="flex:1;min-height:44px" id="cust-add-btn">Add · ${merchant.currency} ${Number(item.price).toFixed(2)}</button>
        </div>
      </form>
    `, (modalEl) => {
      const form = modalEl.querySelector('#cust-form');
      const refreshBtn = () => {
        const checked = Array.from(form.querySelectorAll('input:checked'));
        const delta = checked.reduce((s, el) => s + (Number(el.dataset.delta) || 0), 0);
        modalEl.querySelector('#cust-qty').textContent = String(qty);
        modalEl.querySelector('#cust-add-btn').textContent = `Add · ${merchant.currency} ${((item.price + delta) * qty).toFixed(2)}`;
      };
      form.addEventListener('change', refreshBtn);
      modalEl.querySelector('#cust-minus').addEventListener('click', () => { if (qty > 1) { qty--; refreshBtn(); } });
      modalEl.querySelector('#cust-plus').addEventListener('click', () => { qty++; refreshBtn(); });
      refreshBtn();

      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const chosen = Array.from(form.querySelectorAll('input:checked'));
        const modifierOptionIds = chosen.map((x) => x.value);
        const modLabels = chosen.map((x) => x.dataset.label);
        const modSum = chosen.reduce((s, x) => s + (Number(x.dataset.delta) || 0), 0);
        state.cart.push({
          itemId: item.id,
          name: item.name,
          emoji: item.emoji,
          qty,
          unitTotal: item.price + modSum,
          modifierOptionIds,
          modLabels,
          note: form.note.value.trim()
        });
        ctx.closeModal();
        ctx.toast(`Added ${qty}× ${item.name}`);
        render();
      });
    });
  }

  function openCheckoutModal() {
    const totals = calcCartTotals();
    ctx.openModal(`
      <div class="modal-head"><h2>🛒 Checkout (${state.channel === 'dine-in' ? `Table ${state.tableNo}` : state.channel.toUpperCase()})</h2><button class="close-btn" data-close-modal>✕</button></div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
        ${state.cart.map((c, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:10px;background:var(--surface-soft)">
            <div>
              <strong>${c.qty}× ${ctx.esc(c.name)}</strong>
              ${c.modLabels.length ? `<div style="font-size:12px;color:var(--muted)">+ ${ctx.esc(c.modLabels.join(', '))}</div>` : ''}
              ${c.note ? `<div style="font-size:12px;color:var(--warning)">Note: ${ctx.esc(c.note)}</div>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <strong>${merchant.currency} ${(c.unitTotal * c.qty).toFixed(2)}</strong>
              <button class="btn btn-sm btn-danger" data-rm-cart="${idx}">✕</button>
            </div>
          </div>
        `).join('')}
      </div>

      <form id="checkout-form" style="display:flex;flex-direction:column;gap:12px">
        <div class="form-grid-2">
          <div class="field"><label>Your Name</label><input name="customerName" class="input" value="${ctx.esc(state.member?.name || 'Guest')}" required /></div>
          <div class="field"><label>Phone (Earn Points)</label><input name="customerPhone" class="input" type="tel" value="${ctx.esc(state.member?.phone || '')}" placeholder="0123456789" /></div>
        </div>
        ${state.channel === 'delivery' ? `<div class="field"><label>Delivery Address *</label><input name="deliveryAddress" class="input" required placeholder="Unit, Street, Building..." /></div>` : ''}
        <div class="field"><label>Payment Method</label>
          <select name="paymentMethod" class="select">
            ${(merchant.payments || ['DuitNow QR', 'Card', 'Pay at Counter']).map((p) => `<option value="${ctx.esc(p)}">${ctx.esc(p)}</option>`).join('')}
          </select>
        </div>
        <div style="padding:12px;border-radius:12px;background:var(--surface-soft);font-size:13.5px;display:flex;flex-direction:column;gap:4px">
          <div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>${merchant.currency} ${totals.subtotal.toFixed(2)}</span></div>
          ${totals.discount > 0 ? `<div style="display:flex;justify-content:space-between;color:var(--success)"><span>Voucher (${state.voucherCode})</span><span>-${merchant.currency} ${totals.discount.toFixed(2)}</span></div>` : ''}
          ${totals.serviceCharge > 0 ? `<div style="display:flex;justify-content:space-between"><span>Service (${merchant.serviceChargePct}%)</span><span>${merchant.currency} ${totals.serviceCharge.toFixed(2)}</span></div>` : ''}
          ${totals.tax > 0 ? `<div style="display:flex;justify-content:space-between"><span>SST (${merchant.taxPct}%)</span><span>${merchant.currency} ${totals.tax.toFixed(2)}</span></div>` : ''}
          ${totals.deliveryFee > 0 ? `<div style="display:flex;justify-content:space-between"><span>Delivery Fee</span><span>${merchant.currency} ${totals.deliveryFee.toFixed(2)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:800;margin-top:6px;padding-top:6px;border-top:1px solid var(--border)"><span>Grand Total</span><span>${merchant.currency} ${totals.total.toFixed(2)}</span></div>
        </div>
        <button type="submit" class="btn btn-primary" style="min-height:46px">Place Order Now ✓</button>
      </form>
    `, (modalEl) => {
      modalEl.querySelectorAll('[data-rm-cart]').forEach((b) => {
        b.addEventListener('click', () => {
          state.cart.splice(Number(b.dataset.rmCart), 1);
          if (state.cart.length === 0) { ctx.closeModal(); render(); }
          else openCheckoutModal();
        });
      });

      modalEl.querySelector('#checkout-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const form = ev.target;
        const phoneVal = form.customerPhone.value.trim();
        const payload = {
          channel: state.channel,
          tableNo: state.tableNo,
          customerName: form.customerName.value,
          customerPhone: phoneVal,
          deliveryAddress: form.deliveryAddress?.value || '',
          paymentMethod: form.paymentMethod.value,
          voucherCode: state.voucherCode,
          items: state.cart.map((c) => ({ itemId: c.itemId, qty: c.qty, modifierOptionIds: c.modifierOptionIds, note: c.note }))
        };
        const out = await ctx.api(`/api/merchants/${merchant.slug}/orders`, { method: 'POST', body: payload });
        state.activeOrder = out.order;
        state.orderIds = [out.order.id, ...state.orderIds.filter((id) => id !== out.order.id)].slice(0, 20);
        saveJson(ordersStorageKey, state.orderIds);
        if (phoneVal) {
          const memOut = await ctx.api(`/api/merchants/${merchant.slug}/member?phone=${encodeURIComponent(phoneVal)}`).catch(() => null);
          if (memOut?.member) {
            state.member = memOut.member;
            saveJson(memberStorageKey, state.member);
          }
        }
        merchant.orders = [out.order, ...(merchant.orders || [])];
        state.cart = [];
        ctx.closeModal();
        ctx.toast(`🎉 Order ${out.order.orderNo} sent to kitchen!`);
        render();
      });
    });
  }

  ctx.onSocketEvent = (evName, payload) => {
    if (evName === 'merchant:updated' && payload?.slug === merchant.slug) {
      merchant = payload;
      render();
    } else if (evName === 'order:updated' && payload?.slug === merchant.slug) {
      const idx = (merchant.orders || []).findIndex((o) => o.id === payload.order.id);
      if (idx >= 0) merchant.orders[idx] = payload.order;
      if (state.activeOrder?.id === payload.order.id) {
        state.activeOrder = payload.order;
        ctx.toast(`Order ${payload.order.orderNo} status: ${payload.order.status.toUpperCase()}`);
      }
      render();
    }
  };

  render();
}
