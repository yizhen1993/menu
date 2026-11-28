export async function renderMasterView(root, ctx) {
  const { merchants = [], stats = {} } = await ctx.api('/api/master/merchants');

  const renderBody = (list, summary) => {
    root.innerHTML = `
      <div class="section-head">
        <div>
          <h1>👑 Master Merchant Control Panel</h1>
          <p>Onboard new F&amp;B merchants, control SaaS plans &amp; active storefronts, and monitor cross-branch revenue.</p>
        </div>
        <button id="btn-new-merchant" class="btn btn-primary">+ Add New Merchant</button>
      </div>

      <div class="kpi-grid">
        <div class="card kpi-card"><div class="kpi-label">Total Merchants</div><div class="kpi-val">${summary.merchantCount || list.length}</div><div class="kpi-sub">${summary.activeCount || 0} active stores</div></div>
        <div class="card kpi-card"><div class="kpi-label">Active Orders</div><div class="kpi-val">${list.reduce((s, m) => s + (m.activeOrderCount || 0), 0)}</div><div class="kpi-sub">In kitchen queues now</div></div>
        <div class="card kpi-card"><div class="kpi-label">Cumulative Orders</div><div class="kpi-val">${summary.totalOrders || 0}</div><div class="kpi-sub">Dine-in · Pickup · Delivery</div></div>
        <div class="card kpi-card"><div class="kpi-label">Total GMV</div><div class="kpi-val">RM ${(summary.totalRevenue || 0).toFixed(2)}</div><div class="kpi-sub">All storefronts combined</div></div>
      </div>

      <div class="card" style="padding:16px">
        <div class="builder-toolbar">
          <input id="master-search" class="input" style="max-width:320px" type="search" placeholder="Search merchant name, cuisine or city..." />
          <span class="badge badge-orange">${list.length} Registered Merchants</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>Plan &amp; Tables</th>
                <th>Menu Stats</th>
                <th>Orders &amp; Revenue</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="master-tbody">
              ${list.map((m) => `
                <tr data-search="${ctx.esc(`${m.name} ${m.cuisine} ${m.city} ${m.slug}`).toLowerCase()}">
                  <td data-label="Merchant">
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="mc-logo" style="width:40px;height:40px;font-size:20px;background:${m.accentColor}">${m.logoEmoji || '🍽️'}</span>
                      <div>
                        <strong>${ctx.esc(m.name)}</strong>
                        <div style="font-size:12px;color:var(--muted)">/m/${ctx.esc(m.slug)} · ${ctx.esc(m.city)}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Plan">
                    <select class="select" style="width:auto;padding:4px 8px;font-size:12.5px" data-plan-slug="${m.slug}">
                      ${['Starter', 'Pro', 'Enterprise'].map((p) => `<option value="${p}" ${m.plan === p ? 'selected' : ''}>${p}</option>`).join('')}
                    </select>
                    <div style="font-size:12px;color:var(--muted);margin-top:4px">${m.tableCount} QR tables</div>
                  </td>
                  <td data-label="Menu">
                    <strong>${m.itemCount}</strong> items
                    <div style="font-size:12px;color:var(--muted)">${m.categoryCount} categories</div>
                  </td>
                  <td data-label="Sales">
                    <strong>${m.currency} ${Number(m.totalRevenue || 0).toFixed(2)}</strong>
                    <div style="font-size:12px;color:var(--muted)">${m.orderCount} orders (${m.activeOrderCount} active)</div>
                  </td>
                  <td data-label="Status">
                    <label class="switch" title="Toggle storefront active/paused">
                      <input type="checkbox" data-toggle-slug="${m.slug}" ${m.status === 'active' ? 'checked' : ''} />
                      <span class="slider"></span>
                    </label>
                  </td>
                  <td data-label="Actions">
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <a href="/merchant/${m.slug}" class="btn btn-sm" data-nav="/merchant/${m.slug}">🧑‍🍳 Menu Portal</a>
                      <a href="/m/${m.slug}?table=T01" class="btn btn-primary btn-sm" data-nav="/m/${m.slug}?table=T01">📱 Display Menu</a>
                      <button class="btn btn-sm btn-danger" data-del-slug="${m.slug}" data-del-name="${ctx.esc(m.name)}">✕</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelector('#master-search')?.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      root.querySelectorAll('#master-tbody tr').forEach((tr) => {
        tr.style.display = !q || tr.dataset.search.includes(q) ? '' : 'none';
      });
    });

    root.querySelectorAll('[data-toggle-slug]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const status = cb.checked ? 'active' : 'suspended';
        await ctx.api(`/api/master/merchants/${cb.dataset.toggleSlug}`, {
          method: 'PATCH',
          body: { status }
        });
        ctx.toast(`Merchant status updated to ${status}`);
      });
    });

    root.querySelectorAll('[data-plan-slug]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await ctx.api(`/api/master/merchants/${sel.dataset.planSlug}`, {
          method: 'PATCH',
          body: { plan: sel.value }
        });
        ctx.toast(`Plan upgraded to ${sel.value}`);
      });
    });

    root.querySelectorAll('[data-del-slug]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm(`Delete merchant "${btn.dataset.delName}"? This removes its menu and orders.`)) return;
        await ctx.api(`/api/master/merchants/${btn.dataset.delSlug}`, { method: 'DELETE' });
        ctx.toast('Merchant removed');
        renderMasterView(root, ctx);
      });
    });

    root.querySelector('#btn-new-merchant')?.addEventListener('click', () => {
      ctx.openModal(`
        <div class="modal-head">
          <h2>👑 Add New Merchant</h2>
          <button class="close-btn" data-close-modal>✕</button>
        </div>
        <form id="new-merchant-form" style="display:flex;flex-direction:column;gap:12px">
          <div class="form-grid-2">
            <div class="field"><label>Business Name *</label><input name="name" class="input" placeholder="e.g. Matcha Craft Studio" required /></div>
            <div class="field"><label>URL Slug (auto if blank)</label><input name="slug" class="input" placeholder="matcha-craft" /></div>
            <div class="field"><label>Cuisine / Category</label><input name="cuisine" class="input" value="Modern Asian Bistro" /></div>
            <div class="field"><label>City / Branch</label><input name="city" class="input" value="Kuala Lumpur" /></div>
            <div class="field"><label>Logo Emoji</label><input name="logoEmoji" class="input" value="🍵" maxlength="4" /></div>
            <div class="field"><label>Brand Color</label><input name="accentColor" class="input" type="color" value="#FF5A1F" style="height:40px;padding:4px" /></div>
            <div class="field"><label>SaaS Plan</label>
              <select name="plan" class="select">
                <option value="Pro" selected>Pro (QR + KDS + CRM)</option>
                <option value="Enterprise">Enterprise (Multi-Outlet)</option>
                <option value="Starter">Starter (Digital Menu)</option>
              </select>
            </div>
            <div class="field"><label>QR Table Count</label><input name="tableCount" class="input" type="number" min="1" max="80" value="12" /></div>
            <div class="field"><label>Currency</label><input name="currency" class="input" value="RM" maxlength="5" /></div>
            <div class="field"><label>Service / SST (%)</label><input name="taxPct" class="input" type="number" min="0" max="20" value="6" /></div>
          </div>
          <div class="field"><label>Storefront Tagline</label><input name="tagline" class="input" placeholder="Signature dishes & instant QR table ordering" /></div>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
            <button type="button" class="btn" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary">Create Merchant &amp; Menu ✓</button>
          </div>
        </form>
      `, (modalEl) => {
        modalEl.querySelector('#new-merchant-form').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.target);
          const payload = Object.fromEntries(fd.entries());
          const out = await ctx.api('/api/master/merchants', { method: 'POST', body: payload });
          ctx.closeModal();
          ctx.toast(`Created "${out.merchant.name}" with starter menu!`);
          renderMasterView(root, ctx);
        });
      });
    });
  };

  renderBody(merchants, stats);
}
