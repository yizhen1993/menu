export async function renderMerchantView(root, ctx, slugParam) {
  const { merchants = [] } = await ctx.api('/api/master/merchants');
  const activeSlug = slugParam || merchants[0]?.slug;
  if (!activeSlug) {
    root.innerHTML = `<div class="card" style="padding:28px;text-align:center"><h2>No merchants yet</h2><p style="margin:8px 0 16px;color:var(--muted)">Create your first merchant in the Master Panel.</p><a href="/master" class="btn btn-primary" data-nav="/master">Open Master Panel</a></div>`;
    return;
  }

  let { merchant } = await ctx.api(`/api/merchants/${activeSlug}`);
  ctx.subscribeMerchant(merchant.slug);

  let currentTab = ctx.state.merchantTab || 'kds';

  const draw = () => {
    const activeOrders = (merchant.orders || []).filter((o) => ['pending', 'preparing', 'ready'].includes(o.status));
    const totalSales = (merchant.orders || []).filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (Number(o.total) || 0), 0);

    root.innerHTML = `
      <div class="card portal-header">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <div class="mc-logo" style="background:${merchant.accentColor}">${merchant.logoEmoji || '🍽️'}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <select id="merchant-switcher" class="select" style="width:auto;font-weight:800;font-size:15px;padding:6px 12px">
                ${merchants.map((m) => `<option value="${m.slug}" ${m.slug === merchant.slug ? 'selected' : ''}>${ctx.esc(m.name)}</option>`).join('')}
              </select>
              <span class="badge ${merchant.status === 'active' ? 'badge-green' : 'badge-amber'}">${merchant.status}</span>
              <span class="badge badge-orange">${merchant.plan}</span>
            </div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:4px">${ctx.esc(merchant.cuisine)} · ${merchant.items.length} items · ${merchant.tableCount} tables · Sales ${merchant.currency} ${totalSales.toFixed(2)}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a href="/m/${merchant.slug}?table=T01" class="btn btn-primary" data-nav="/m/${merchant.slug}?table=T01">📱 Open Display Menu ↗</a>
          <a href="/master" class="btn" data-nav="/master">👑 Master Panel</a>
        </div>
      </div>

      <div class="portal-tabs">
        <button class="tab-btn ${currentTab === 'kds' ? 'active' : ''}" data-tab="kds">🔥 Live KDS (${activeOrders.length})</button>
        <button class="tab-btn ${currentTab === 'menu' ? 'active' : ''}" data-tab="menu">🍽️ Menu Items (${merchant.items.length})</button>
        <button class="tab-btn ${currentTab === 'categories' ? 'active' : ''}" data-tab="categories">📂 Categories &amp; Schedule</button>
        <button class="tab-btn ${currentTab === 'modifiers' ? 'active' : ''}" data-tab="modifiers">🎛️ Modifiers &amp; Add-Ons</button>
        <button class="tab-btn ${currentTab === 'qr' ? 'active' : ''}" data-tab="qr">📱 Table QR Codes</button>
        <button class="tab-btn ${currentTab === 'settings' ? 'active' : ''}" data-tab="settings">⚙️ Settings &amp; Vouchers</button>
      </div>

      <div id="merchant-tab-body"></div>
    `;

    root.querySelector('#merchant-switcher')?.addEventListener('change', (e) => {
      ctx.navigate(`/merchant/${e.target.value}`);
    });

    root.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.tab;
        ctx.state.merchantTab = currentTab;
        draw();
      });
    });

    const body = root.querySelector('#merchant-tab-body');
    if (currentTab === 'kds') renderKdsTab(body);
    else if (currentTab === 'menu') renderMenuTab(body);
    else if (currentTab === 'categories') renderCategoriesTab(body);
    else if (currentTab === 'modifiers') renderModifiersTab(body);
    else if (currentTab === 'qr') renderQrTab(body);
    else renderSettingsTab(body);
  };

  function renderKdsTab(el) {
    const orders = merchant.orders || [];
    const cols = [
      { key: 'pending', title: '🟡 Incoming Orders', next: 'preparing', nextLabel: 'Accept & Cook →' },
      { key: 'preparing', title: '🔥 Kitchen Preparing', next: 'ready', nextLabel: 'Mark Ready ✓' },
      { key: 'ready', title: '🟢 Ready for Pickup / Table', next: 'completed', nextLabel: 'Complete Order ✓' }
    ];

    el.innerHTML = `
      <div class="kds-board">
        ${cols.map((c) => {
          const list = orders.filter((o) => o.status === c.key);
          return `
            <div class="kds-col">
              <div class="kds-col-head"><span>${c.title}</span><span class="badge">${list.length}</span></div>
              ${list.length === 0 ? `<div style="color:var(--muted);font-size:13px;padding:16px 6px">No tickets in this stage.</div>` : list.map((o) => `
                <div class="card kds-ticket">
                  <div class="kds-ticket-head">
                    <span>${ctx.esc(o.orderNo)} · ${ctx.esc(o.tableNo)}</span>
                    <span class="badge badge-orange">${o.channel}</span>
                  </div>
                  <div style="font-size:12px;color:var(--muted)">${ctx.esc(o.customerName)} · ${o.paymentMethod}</div>
                  <div class="kds-items">
                    ${o.items.map((it) => `
                      <div>
                        <strong>${it.qty}× ${ctx.esc(it.name)}</strong>
                        ${(it.modifiers || []).map((m) => `<div class="kds-mod">+ ${ctx.esc(m.label)}</div>`).join('')}
                        ${it.note ? `<div class="kds-mod" style="color:var(--warning)">Note: ${ctx.esc(it.note)}</div>` : ''}
                      </div>
                    `).join('')}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <strong>${merchant.currency} ${Number(o.total).toFixed(2)}</strong>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-sm btn-danger" data-kds-id="${o.id}" data-kds-next="cancelled">Cancel</button>
                      <button class="btn btn-sm btn-primary" data-kds-id="${o.id}" data-kds-next="${c.next}">${c.nextLabel}</button>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;

    el.querySelectorAll('[data-kds-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const out = await ctx.api(`/api/merchants/${merchant.slug}/orders/${btn.dataset.kdsId}/status`, {
          method: 'PATCH',
          body: { status: btn.dataset.kdsNext }
        });
        const idx = merchant.orders.findIndex((o) => o.id === out.order.id);
        if (idx >= 0) merchant.orders[idx] = out.order;
        ctx.toast(`Order ${out.order.orderNo} moved to ${out.order.status}`);
        draw();
      });
    });
  }

  function renderMenuTab(el) {
    el.innerHTML = `
      <div class="builder-toolbar">
        <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1">
          <input id="admin-item-search" class="input" style="max-width:260px" type="search" placeholder="Filter dishes..." />
          <select id="admin-cat-filter" class="select" style="max-width:210px">
            <option value="">All Categories</option>
            ${merchant.categories.map((c) => `<option value="${c.id}">${ctx.esc(c.icon)} ${ctx.esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <button id="btn-add-item" class="btn btn-primary">+ Add Dish / Drink</button>
      </div>

      <div class="menu-admin-list" id="admin-items-grid">
        ${merchant.items.map((it) => {
          const cat = merchant.categories.find((c) => c.id === it.categoryId);
          return `
            <div class="card admin-dish-card" data-cat="${it.categoryId}" data-name="${ctx.esc(it.name).toLowerCase()}">
              <div class="admin-dish-top">
                <div class="dish-thumb">${it.imageUrl ? `<img src="${ctx.esc(it.imageUrl)}" alt="${ctx.esc(it.name)}" />` : ctx.esc(it.emoji || '🍽️')}</div>
                <div style="flex:1;min-width:0">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
                    <strong style="font-size:15px">${ctx.esc(it.name)}</strong>
                    <label class="switch" title="Available / 86 Sold-out">
                      <input type="checkbox" data-avail-item="${it.id}" ${it.available ? 'checked' : ''} />
                      <span class="slider"></span>
                    </label>
                  </div>
                  <div style="font-size:12px;color:var(--muted)">${cat ? `${cat.icon} ${ctx.esc(cat.name)}` : 'Uncategorized'} · Stock: ${it.stockCount ?? 50}</div>
                  <div style="margin-top:4px;font-weight:800">${merchant.currency} ${Number(it.price).toFixed(2)} ${it.compareAtPrice ? `<span class="dish-compare">${merchant.currency} ${Number(it.compareAtPrice).toFixed(2)}</span>` : ''}</div>
                </div>
              </div>
              <p style="font-size:12.5px;color:var(--muted)">${ctx.esc(it.description)}</p>
              <div style="display:flex;gap:4px;flex-wrap:wrap">
                ${(it.tags || []).map((t) => `<span class="badge">${ctx.esc(t)}</span>`).join('')}
                ${(it.modifierGroupIds || []).length ? `<span class="badge badge-orange">${it.modifierGroupIds.length} modifiers</span>` : ''}
              </div>
              <div style="display:flex;gap:8px;margin-top:auto">
                <button class="btn btn-sm" style="flex:1" data-edit-item="${it.id}">✏️ Edit Dish</button>
                <button class="btn btn-sm btn-danger" data-del-item="${it.id}">✕</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const filterRows = () => {
      const q = el.querySelector('#admin-item-search').value.trim().toLowerCase();
      const c = el.querySelector('#admin-cat-filter').value;
      el.querySelectorAll('.admin-dish-card').forEach((card) => {
        const okName = !q || card.dataset.name.includes(q);
        const okCat = !c || card.dataset.cat === c;
        card.style.display = okName && okCat ? '' : 'none';
      });
    };
    el.querySelector('#admin-item-search')?.addEventListener('input', filterRows);
    el.querySelector('#admin-cat-filter')?.addEventListener('change', filterRows);

    el.querySelectorAll('[data-avail-item]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const res = await ctx.api(`/api/merchants/${merchant.slug}/items`, {
          method: 'POST',
          body: { id: cb.dataset.availItem, available: cb.checked }
        });
        const idx = merchant.items.findIndex((x) => x.id === res.item.id);
        if (idx >= 0) merchant.items[idx] = res.item;
        ctx.toast(`${res.item.name} is now ${res.item.available ? 'In Stock' : 'Sold Out (86)'}`);
      });
    });

    el.querySelectorAll('[data-del-item]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await ctx.api(`/api/merchants/${merchant.slug}/items/${btn.dataset.delItem}`, { method: 'DELETE' });
        merchant.items = merchant.items.filter((i) => i.id !== btn.dataset.delItem);
        ctx.toast('Item removed from menu');
        draw();
      });
    });

    const openItemEditor = (existing = null) => {
      const it = existing || {
        name: '', categoryId: merchant.categories[0]?.id || '', price: 14.9, compareAtPrice: '',
        description: '', emoji: '🍽️', imageUrl: '', tags: ['Popular'], modifierGroupIds: [], stockCount: 50
      };
      ctx.openModal(`
        <div class="modal-head">
          <h2>${existing ? '✏️ Edit Dish' : '+ Add Menu Item'}</h2>
          <button class="close-btn" data-close-modal>✕</button>
        </div>
        <form id="item-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="form-grid-2">
            <div class="field"><label>Item Name *</label><input name="name" class="input" value="${ctx.esc(it.name)}" required /></div>
            <div class="field"><label>Category</label>
              <select name="categoryId" class="select">
                ${merchant.categories.map((c) => `<option value="${c.id}" ${c.id === it.categoryId ? 'selected' : ''}>${c.icon} ${ctx.esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Price (${merchant.currency}) *</label><input name="price" class="input" type="number" step="0.1" min="0" value="${it.price}" required /></div>
            <div class="field"><label>Promo Strike Price (optional)</label><input name="compareAtPrice" class="input" type="number" step="0.1" min="0" value="${it.compareAtPrice || ''}" /></div>
            <div class="field"><label>Emoji Icon</label><input name="emoji" class="input" value="${ctx.esc(it.emoji || '🍽️')}" maxlength="4" /></div>
            <div class="field"><label>Daily Stock Count</label><input name="stockCount" class="input" type="number" min="0" value="${it.stockCount ?? 50}" /></div>
          </div>
          <div class="field"><label>Photo URL (optional)</label><input name="imageUrl" class="input" value="${ctx.esc(it.imageUrl || '')}" placeholder="https://..." /></div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <label>Description</label>
              <button type="button" id="btn-ai-copy" class="btn btn-sm" style="padding:3px 9px;font-size:11.5px">✨ AI Write Copy</button>
            </div>
            <textarea name="description" id="item-desc-input" class="textarea">${ctx.esc(it.description)}</textarea>
          </div>
          <div class="field">
            <label>Dietary &amp; Highlight Tags</label>
            <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px">
              ${['Popular', 'Halal', 'Spicy', 'Veg'].map((tag) => `
                <label style="display:inline-flex;align-items:center;gap:5px;text-transform:none;font-weight:600;color:var(--ink)">
                  <input type="checkbox" name="tags" value="${tag}" ${(it.tags || []).includes(tag) ? 'checked' : ''} /> ${tag}
                </label>
              `).join('')}
            </div>
          </div>
          <div class="field">
            <label>Attach Modifier / Variant Groups</label>
            <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px">
              ${merchant.modifierGroups.map((mg) => `
                <label style="display:inline-flex;align-items:center;gap:5px;text-transform:none;font-weight:600;color:var(--ink)">
                  <input type="checkbox" name="mods" value="${mg.id}" ${(it.modifierGroupIds || []).includes(mg.id) ? 'checked' : ''} /> ${ctx.esc(mg.name)}
                </label>
              `).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Save Menu Item ✓</button>
          </div>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#btn-ai-copy').addEventListener('click', async () => {
          const name = modalEl.querySelector('[name="name"]').value.trim() || 'Signature Dish';
          const tags = Array.from(modalEl.querySelectorAll('[name="tags"]:checked')).map((c) => c.value);
          const ai = await ctx.api(`/api/merchants/${merchant.slug}/ai-copy`, { method: 'POST', body: { name, tags } });
          modalEl.querySelector('#item-desc-input').value = ai.description;
          ctx.toast('✨ AI dish description generated!');
        });

        modalEl.querySelector('#item-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const form = ev.target;
          const payload = {
            id: existing?.id,
            name: form.name.value,
            categoryId: form.categoryId.value,
            price: Number(form.price.value),
            compareAtPrice: form.compareAtPrice.value ? Number(form.compareAtPrice.value) : null,
            emoji: form.emoji.value,
            stockCount: Number(form.stockCount.value),
            imageUrl: form.imageUrl.value,
            description: form.description.value,
            tags: Array.from(form.querySelectorAll('[name="tags"]:checked')).map((x) => x.value),
            modifierGroupIds: Array.from(form.querySelectorAll('[name="mods"]:checked')).map((x) => x.value),
            available: existing ? existing.available : true
          };
          const out = await ctx.api(`/api/merchants/${merchant.slug}/items`, { method: 'POST', body: payload });
          if (existing) {
            const idx = merchant.items.findIndex((x) => x.id === out.item.id);
            if (idx >= 0) merchant.items[idx] = out.item;
          } else {
            merchant.items.push(out.item);
          }
          ctx.closeModal();
          ctx.toast(`Saved "${out.item.name}"`);
          draw();
        });
      });
    };

    el.querySelector('#btn-add-item')?.addEventListener('click', () => openItemEditor(null));
    el.querySelectorAll('[data-edit-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = merchant.items.find((x) => x.id === btn.dataset.editItem);
        if (target) openItemEditor(target);
      });
    });
  }

  function renderCategoriesTab(el) {
    el.innerHTML = `
      <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:16px">
        <div class="card" style="padding:18px">
          <div class="builder-toolbar">
            <h3>Menu Categories</h3>
            <button id="btn-add-cat" class="btn btn-primary btn-sm">+ Add Category</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${merchant.categories.map((c) => {
              const sch = merchant.schedules.find((s) => s.id === c.scheduleId);
              return `
                <div class="card" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:10px">
                  <div>
                    <strong>${ctx.esc(c.icon)} ${ctx.esc(c.name)}</strong>
                    <div style="font-size:12px;color:var(--muted)">${ctx.esc(c.description || 'No subtitle')} · Schedule: ${sch ? ctx.esc(sch.name) : 'All Day'}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <label class="switch">
                      <input type="checkbox" data-cat-toggle="${c.id}" ${c.active !== false ? 'checked' : ''} />
                      <span class="slider"></span>
                    </label>
                    <button class="btn btn-sm btn-danger" data-cat-del="${c.id}">✕</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="card" style="padding:18px">
          <h3 style="margin-bottom:8px">⏰ Menu Time Scheduler</h3>
          <p style="font-size:13px;color:var(--muted);margin-bottom:14px">Auto-highlight Breakfast, Lunch, or All-Day categories during scheduled service windows.</p>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${(merchant.schedules || []).map((s) => `
              <div style="padding:12px;border-radius:10px;background:var(--surface-soft);display:flex;justify-content:space-between;align-items:center">
                <div>
                  <strong>${ctx.esc(s.name)}</strong>
                  <div style="font-size:12px;color:var(--muted)">${ctx.esc(s.start)} – ${ctx.esc(s.end)}</div>
                </div>
                <span class="badge badge-green">Active Window</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-cat-toggle]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const res = await ctx.api(`/api/merchants/${merchant.slug}/categories`, {
          method: 'POST',
          body: { id: cb.dataset.catToggle, active: cb.checked }
        });
        const idx = merchant.categories.findIndex((x) => x.id === res.category.id);
        if (idx >= 0) merchant.categories[idx] = res.category;
        ctx.toast('Category visibility updated');
      });
    });

    el.querySelectorAll('[data-cat-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await ctx.api(`/api/merchants/${merchant.slug}/categories/${btn.dataset.catDel}`, { method: 'DELETE' });
        merchant.categories = merchant.categories.filter((c) => c.id !== btn.dataset.catDel);
        draw();
      });
    });

    el.querySelector('#btn-add-cat')?.addEventListener('click', () => {
      ctx.openModal(`
        <div class="modal-head"><h2>+ Add Category</h2><button class="close-btn" data-close-modal>✕</button></div>
        <form id="cat-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="form-grid-2">
            <div class="field"><label>Category Name *</label><input name="name" class="input" required placeholder="e.g. Grilled Skewers" /></div>
            <div class="field"><label>Icon Emoji</label><input name="icon" class="input" value="🍢" maxlength="4" /></div>
          </div>
          <div class="field"><label>Subtitle</label><input name="description" class="input" placeholder="Served hot from charcoal grill" /></div>
          <div class="field"><label>Meal Schedule Slot</label>
            <select name="scheduleId" class="select">
              ${merchant.schedules.map((s) => `<option value="${s.id}">${ctx.esc(s.name)} (${s.start}-${s.end})</option>`).join('')}
            </select>
          </div>
          <button type="submit" class="btn btn-primary">Save Category ✓</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#cat-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const out = await ctx.api(`/api/merchants/${merchant.slug}/categories`, {
            method: 'POST',
            body: Object.fromEntries(new FormData(ev.target).entries())
          });
          merchant.categories.push(out.category);
          ctx.closeModal();
          ctx.toast(`Category "${out.category.name}" added`);
          draw();
        });
      });
    });
  }

  function renderModifiersTab(el) {
    el.innerHTML = `
      <div class="builder-toolbar">
        <div><h3>Modifier &amp; Add-On Groups</h3><p style="font-size:13px;color:var(--muted)">Reusable variants for portion size, ice/sugar level, and extra toppings.</p></div>
        <button id="btn-add-mod" class="btn btn-primary">+ New Modifier Group</button>
      </div>
      <div class="merchant-grid">
        ${merchant.modifierGroups.map((g) => `
          <div class="card" style="padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <strong>${ctx.esc(g.name)}</strong>
              <div style="display:flex;gap:6px;align-items:center">
                <span class="badge ${g.required ? 'badge-orange' : ''}">${g.required ? 'Required' : 'Optional'}</span>
                <span class="badge">${g.multiSelect ? 'Multi' : 'Single'}</span>
                <button class="btn btn-sm btn-danger" data-del-mod="${g.id}">✕</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${g.options.map((o) => `
                <div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 10px;background:var(--surface-soft);border-radius:8px">
                  <span>${ctx.esc(o.label)}</span>
                  <strong>${o.priceDelta > 0 ? `+${merchant.currency} ${Number(o.priceDelta).toFixed(2)}` : 'Free'}</strong>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    el.querySelectorAll('[data-del-mod]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await ctx.api(`/api/merchants/${merchant.slug}/modifiers/${btn.dataset.delMod}`, { method: 'DELETE' });
        merchant.modifierGroups = merchant.modifierGroups.filter((g) => g.id !== btn.dataset.delMod);
        draw();
      });
    });

    el.querySelector('#btn-add-mod')?.addEventListener('click', () => {
      ctx.openModal(`
        <div class="modal-head"><h2>+ New Modifier Group</h2><button class="close-btn" data-close-modal>✕</button></div>
        <form id="mod-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="field"><label>Group Name *</label><input name="name" class="input" placeholder="e.g. Spice Level" required /></div>
          <div style="display:flex;gap:16px;font-size:13px">
            <label><input type="checkbox" name="required" /> Required choice</label>
            <label><input type="checkbox" name="multiSelect" /> Allow multiple</label>
          </div>
          <div class="field">
            <label>Options (one per line: Label | PriceDelta)</label>
            <textarea name="optionsText" class="textarea" placeholder="Mild | 0&#10;Medium Spicy | 0&#10;Extra Fiery Sambal | 1.50"></textarea>
          </div>
          <button type="submit" class="btn btn-primary">Create Modifier Group ✓</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#mod-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const form = ev.target;
          const options = form.optionsText.value.split('\n').map((line) => {
            const [label, delta] = line.split('|');
            return { label: (label || '').trim(), priceDelta: Number(delta) || 0 };
          }).filter((o) => o.label);
          const out = await ctx.api(`/api/merchants/${merchant.slug}/modifiers`, {
            method: 'POST',
            body: { name: form.name.value, required: form.required.checked, multiSelect: form.multiSelect.checked, options }
          });
          merchant.modifierGroups.push(out.modifierGroup);
          ctx.closeModal();
          ctx.toast('Modifier group created');
          draw();
        });
      });
    });
  }

  async function renderQrTab(el) {
    const tables = Array.from({ length: merchant.tableCount || 10 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`);
    el.innerHTML = `
      <div class="qr-grid">
        <div class="qr-tent">
          <div class="badge badge-orange" style="margin-bottom:8px">Kopitiam Table QR Ordering</div>
          <h3>${ctx.esc(merchant.logoEmoji)} ${ctx.esc(merchant.name)}</h3>
          <p style="font-size:13px;color:var(--muted)">Scan with camera to browse menu &amp; order</p>
          <div class="qr-svg-wrap" id="qr-svg-box">Loading QR...</div>
          <div style="font-size:20px;font-weight:800;margin-bottom:6px" id="qr-table-label">TABLE T01</div>
          <div style="font-size:11.5px;color:var(--muted);word-break:break-all;margin-bottom:14px" id="qr-url-label"></div>
          <div class="no-print" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button id="btn-copy-qr" class="btn btn-sm">📋 Copy Link</button>
            <button id="btn-print-qr" class="btn btn-dark btn-sm">🖨️ Print Tent</button>
          </div>
        </div>
        <div class="card no-print" style="padding:18px">
          <h3 style="margin-bottom:6px">Select Physical Table (${tables.length} Tables)</h3>
          <p style="font-size:13px;color:var(--muted);margin-bottom:14px">Click any table below to preview its unique scannable QR table code.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap" id="qr-table-chips">
            ${tables.map((t, i) => `<button class="btn btn-sm ${i === 0 ? 'btn-primary' : ''}" data-qr-table="${t}">${t}</button>`).join('')}
          </div>
        </div>
      </div>
    `;

    let activeUrl = '';
    const loadTableQr = async (tbl) => {
      const qr = await ctx.api(`/api/merchants/${merchant.slug}/qr?table=${encodeURIComponent(tbl)}`);
      activeUrl = qr.targetUrl;
      el.querySelector('#qr-svg-box').innerHTML = qr.svg;
      el.querySelector('#qr-table-label').textContent = `TABLE ${tbl}`;
      el.querySelector('#qr-url-label').textContent = qr.targetUrl;
      el.querySelectorAll('[data-qr-table]').forEach((b) => b.classList.toggle('btn-primary', b.dataset.qrTable === tbl));
    };

    el.querySelectorAll('[data-qr-table]').forEach((b) => {
      b.addEventListener('click', () => loadTableQr(b.dataset.qrTable));
    });
    el.querySelector('#btn-copy-qr')?.addEventListener('click', async () => {
      await navigator.clipboard?.writeText(activeUrl).catch(() => {});
      ctx.toast('Table QR URL copied!');
    });
    el.querySelector('#btn-print-qr')?.addEventListener('click', () => window.print());
    await loadTableQr(tables[0] || 'T01');
  }

  function renderSettingsTab(el) {
    el.innerHTML = `
      <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:16px;align-items:start">
        <form id="store-settings-form" class="card" style="padding:18px;display:flex;flex-direction:column;gap:12px">
          <h3>⚙️ Storefront &amp; Ordering Settings</h3>
          <div class="form-grid-2">
            <div class="field"><label>Store Name</label><input name="name" class="input" value="${ctx.esc(merchant.name)}" required /></div>
            <div class="field"><label>Cuisine</label><input name="cuisine" class="input" value="${ctx.esc(merchant.cuisine)}" /></div>
            <div class="field"><label>Logo Emoji</label><input name="logoEmoji" class="input" value="${ctx.esc(merchant.logoEmoji)}" maxlength="4" /></div>
            <div class="field"><label>Brand Accent Color</label><input name="accentColor" class="input" type="color" value="${merchant.accentColor}" style="height:40px;padding:4px" /></div>
            <div class="field"><label>Currency</label><input name="currency" class="input" value="${ctx.esc(merchant.currency)}" /></div>
            <div class="field"><label>Open Hours</label><input name="openHours" class="input" value="${ctx.esc(merchant.openHours)}" /></div>
            <div class="field"><label>Service Charge (%)</label><input name="serviceChargePct" class="input" type="number" min="0" max="20" value="${merchant.serviceChargePct}" /></div>
            <div class="field"><label>SST / Tax (%)</label><input name="taxPct" class="input" type="number" min="0" max="20" value="${merchant.taxPct}" /></div>
            <div class="field"><label>Delivery Fee</label><input name="deliveryFee" class="input" type="number" step="0.5" min="0" value="${merchant.deliveryFee}" /></div>
            <div class="field"><label>Table Count</label><input name="tableCount" class="input" type="number" min="1" max="80" value="${merchant.tableCount}" /></div>
          </div>
          <div class="field"><label>Tagline</label><input name="tagline" class="input" value="${ctx.esc(merchant.tagline)}" /></div>
          <div style="display:flex;gap:16px;font-size:13px;flex-wrap:wrap">
            <label><input type="checkbox" name="dineIn" ${merchant.channels?.dineIn !== false ? 'checked' : ''} /> Dine-In QR</label>
            <label><input type="checkbox" name="pickup" ${merchant.channels?.pickup !== false ? 'checked' : ''} /> Self Pickup</label>
            <label><input type="checkbox" name="delivery" ${merchant.channels?.delivery !== false ? 'checked' : ''} /> Online Delivery</label>
          </div>
          <button type="submit" class="btn btn-primary">Save Settings &amp; Update Live Menu ✓</button>
        </form>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="card" style="padding:18px">
            <div class="builder-toolbar" style="margin-bottom:10px">
              <h3>🎟️ Promo Vouchers</h3>
              <button id="btn-add-voucher" class="btn btn-sm btn-primary">+ New Voucher</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${(merchant.vouchers || []).map((v) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:10px;background:var(--brand-soft)">
                  <div>
                    <strong style="color:var(--brand)">${ctx.esc(v.code)}</strong> — ${v.discountType === 'percent' ? `${v.value}% OFF` : `${merchant.currency}${v.value} OFF`}
                    <div style="font-size:12px;color:var(--muted)">${ctx.esc(v.title)} (Min ${merchant.currency}${v.minSpend})</div>
                  </div>
                  <button class="btn btn-sm btn-danger" data-del-vch="${v.id}">✕</button>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card" style="padding:18px">
            <h3 style="margin-bottom:10px">🏅 Loyalty Members (${(merchant.members || []).length})</h3>
            ${(merchant.members || []).length === 0 ? `<p style="font-size:13px;color:var(--muted)">Customers who enter a phone number at checkout earn points automatically.</p>` : `
              <div style="display:flex;flex-direction:column;gap:8px">
                ${merchant.members.map((m) => `
                  <div style="display:flex;justify-content:space-between;font-size:13px;padding:8px 10px;background:var(--surface-soft);border-radius:8px">
                    <span><strong>${ctx.esc(m.name)}</strong> (${ctx.esc(m.phone)})</span>
                    <span><span class="badge badge-amber">${m.tier}</span> <strong>${m.points} pts</strong></span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    el.querySelector('#store-settings-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const form = ev.target;
      const body = {
        name: form.name.value,
        cuisine: form.cuisine.value,
        logoEmoji: form.logoEmoji.value,
        accentColor: form.accentColor.value,
        currency: form.currency.value,
        openHours: form.openHours.value,
        serviceChargePct: Number(form.serviceChargePct.value),
        taxPct: Number(form.taxPct.value),
        deliveryFee: Number(form.deliveryFee.value),
        tableCount: Number(form.tableCount.value),
        tagline: form.tagline.value,
        channels: { dineIn: form.dineIn.checked, pickup: form.pickup.checked, delivery: form.delivery.checked }
      };
      const out = await ctx.api(`/api/merchants/${merchant.slug}/settings`, { method: 'PATCH', body });
      merchant = out.merchant;
      ctx.toast('Storefront settings saved live!');
      draw();
    });

    el.querySelectorAll('[data-del-vch]').forEach((b) => {
      b.addEventListener('click', async () => {
        await ctx.api(`/api/merchants/${merchant.slug}/vouchers/${b.dataset.delVch}`, { method: 'DELETE' });
        merchant.vouchers = merchant.vouchers.filter((v) => v.id !== b.dataset.delVch);
        draw();
      });
    });

    el.querySelector('#btn-add-voucher')?.addEventListener('click', () => {
      ctx.openModal(`
        <div class="modal-head"><h2>🎟️ Create Voucher</h2><button class="close-btn" data-close-modal>✕</button></div>
        <form id="vch-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="form-grid-2">
            <div class="field"><label>Code *</label><input name="code" class="input" placeholder="LUNCH15" required /></div>
            <div class="field"><label>Type</label><select name="discountType" class="select"><option value="percent">% Percent Off</option><option value="fixed">Fixed Amount Off</option></select></div>
            <div class="field"><label>Discount Value *</label><input name="value" class="input" type="number" min="1" value="15" required /></div>
            <div class="field"><label>Min Spend</label><input name="minSpend" class="input" type="number" min="0" value="20" /></div>
          </div>
          <div class="field"><label>Promo Label</label><input name="title" class="input" placeholder="Weekday Lunch Special" /></div>
          <button type="submit" class="btn btn-primary">Activate Voucher ✓</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#vch-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const out = await ctx.api(`/api/merchants/${merchant.slug}/vouchers`, {
            method: 'POST',
            body: Object.fromEntries(new FormData(ev.target).entries())
          });
          merchant.vouchers.push(out.voucher);
          ctx.closeModal();
          ctx.toast(`Voucher ${out.voucher.code} live!`);
          draw();
        });
      });
    });
  }

  ctx.onSocketEvent = (evName, payload) => {
    if (evName === 'order:created' && payload?.slug === merchant.slug) {
      merchant = payload.merchant;
      ctx.toast(`🔔 New order ${payload.order.orderNo} (${payload.order.tableNo})!`);
      draw();
    } else if (evName === 'order:updated' && payload?.slug === merchant.slug) {
      const idx = merchant.orders.findIndex((o) => o.id === payload.order.id);
      if (idx >= 0) merchant.orders[idx] = payload.order;
      draw();
    }
  };

  draw();
}
