export async function renderHomeView(root, ctx) {
  const res = await ctx.api('/api/master/merchants');
  const { merchants = [], stats = {} } = res;

  root.innerHTML = `
    <section class="hero-banner">
      <div>
        <span class="hero-chip">✨ FeedMe-Grade Smart F&amp;B Ecosystem</span>
        <h1>All-in-One QR Menu, Merchant Studio &amp; Master Platform</h1>
        <p>Launch multi-branch restaurants in seconds from the Master Panel, configure menus, modifiers, schedules &amp; Table QRs inside the Merchant Portal, and serve sleek self-ordering menus to guests.</p>
        <div class="hero-actions">
          <a href="/master" class="btn btn-primary" data-nav="/master">👑 Open Master Panel</a>
          <a href="/merchant" class="btn" data-nav="/merchant">🧑‍🍳 Merchant Studio</a>
          ${merchants[0] ? `<a href="/m/${merchants[0].slug}?table=T03" class="btn" data-nav="/m/${merchants[0].slug}?table=T03">📱 Try Live QR Menu</a>` : ''}
        </div>
      </div>
      <div class="hero-features">
        <div class="hero-feat-box"><strong>📱 Table QR &amp; Multi-Channel</strong><span>Dine-in table tents, pickup &amp; delivery</span></div>
        <div class="hero-feat-box"><strong>🔥 Live Kitchen Display</strong><span>Real-time KDS sync &amp; status tracker</span></div>
        <div class="hero-feat-box"><strong>🎛️ Modifiers &amp; Scheduler</strong><span>Sizes, ice/sugar &amp; meal windows</span></div>
        <div class="hero-feat-box"><strong>🎟️ Vouchers &amp; Member CRM</strong><span>Promo codes, points &amp; AI dish copy</span></div>
      </div>
    </section>

    <div class="kpi-grid">
      <div class="card kpi-card"><div class="kpi-label">Platform Merchants</div><div class="kpi-val">${stats.merchantCount || 0}</div><div class="kpi-sub">${stats.activeCount || 0} live storefronts</div></div>
      <div class="card kpi-card"><div class="kpi-label">Orders Processed</div><div class="kpi-val">${stats.totalOrders || 0}</div><div class="kpi-sub">Synced live via KDS</div></div>
      <div class="card kpi-card"><div class="kpi-label">Platform GMV</div><div class="kpi-val">RM ${(stats.totalRevenue || 0).toFixed(2)}</div><div class="kpi-sub">Across all active stores</div></div>
      <div class="card kpi-card"><div class="kpi-label">Avg Prep Speed</div><div class="kpi-val">11 min</div><div class="kpi-sub">QR Table-to-Kitchen</div></div>
    </div>

    <div class="section-head">
      <div>
        <h2>Live Merchant Storefronts</h2>
        <p>Jump straight into any restaurant's customer menu or merchant menu builder.</p>
      </div>
      <a href="/master" class="btn btn-primary" data-nav="/master">+ Add Merchant in Master Panel</a>
    </div>

    <div class="merchant-grid">
      ${merchants.map((m) => `
        <article class="card merchant-card">
          <div class="mc-top">
            <div class="mc-logo" style="background:${m.accentColor}">${m.logoEmoji || '🍽️'}</div>
            <div class="mc-meta">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <h3>${ctx.esc(m.name)}</h3>
                <span class="badge ${m.status === 'active' ? 'badge-green' : 'badge-amber'}">${m.status === 'active' ? 'Live' : 'Paused'}</span>
              </div>
              <p>${ctx.esc(m.cuisine)} · ${ctx.esc(m.city)}</p>
            </div>
          </div>
          <div class="mc-stats">
            <div><strong>${m.itemCount}</strong> Dishes</div>
            <div><strong>${m.tableCount}</strong> Tables</div>
            <div><strong>${m.orderCount}</strong> Orders</div>
            <div><strong>★ ${m.rating}</strong></div>
          </div>
          <div class="mc-actions">
            <a href="/m/${m.slug}?table=T01" class="btn btn-primary btn-sm" data-nav="/m/${m.slug}?table=T01">📱 Customer Menu</a>
            <a href="/merchant/${m.slug}" class="btn btn-sm" data-nav="/merchant/${m.slug}">🧑‍🍳 Menu Portal</a>
          </div>
        </article>
      `).join('')}
    </div>
  `;
}
