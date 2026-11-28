const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const WebSocket = require('ws');

const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'menu-test-'));
process.env.DATA_DIR = testDataDir;

const { server, io, menuStore } = require('../server');

async function connectSocket(port) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/socket.io/?EIO=4&transport=websocket`);
    const listeners = new Map();
    const queue = [];

    ws.on('message', (raw) => {
      const s = raw.toString();
      if (s === '2') { ws.send('3'); return; }
      if (s.startsWith('0')) { ws.send('40'); return; }
      if (s.startsWith('40')) {
        resolve({
          emit(ev, payload) { ws.send(`42${JSON.stringify([ev, payload])}`); },
          once(ev, timeoutMs = 4000) {
            for (let i = 0; i < queue.length; i++) {
              if (queue[i][0] === ev) {
                const [, data] = queue.splice(i, 1)[0];
                return Promise.resolve(data);
              }
            }
            return new Promise((res, rej) => {
              const t = setTimeout(() => rej(new Error(`Timeout waiting for ${ev}`)), timeoutMs);
              const arr = listeners.get(ev) || [];
              arr.push((data) => { clearTimeout(t); res(data); });
              listeners.set(ev, arr);
            });
          },
          close() { ws.close(); }
        });
        return;
      }
      if (s.startsWith('42')) {
        const [ev, data] = JSON.parse(s.slice(2));
        const cbs = listeners.get(ev);
        if (cbs && cbs.length > 0) cbs.shift()(data);
        else queue.push([ev, data]);
      }
    });
    ws.on('error', reject);
  });
}

test('Kopitiam Menu Hub Master -> Merchant Menu Builder -> Customer Display Storefront & KDS E2E', async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Verify Health & Seeded Merchants
    const health = await (await fetch(`${baseUrl}/health`)).json();
    assert.equal(health.status, 'ok');
    assert.ok(health.merchantsCount >= 3);

    // 2. Verify Admin Hub routes & Standalone Member Ordering page serve cleanly
    for (const route of ['/', '/master', '/merchant/kopipeng-kopitiam']) {
      const htmlRes = await fetch(`${baseUrl}${route}`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.ok(html.includes('id="app-root"'));
      assert.ok(html.includes('/js/app.js'));
    }
    const orderResPage = await fetch(`${baseUrl}/m/kopipeng-kopitiam?table=T03`);
    assert.equal(orderResPage.status, 200);
    const orderHtml = await orderResPage.text();
    assert.ok(orderHtml.includes('id="order-topbar"'));
    assert.ok(orderHtml.includes('/js/order.js'));
    assert.equal(orderHtml.includes('/master'), false, 'Standalone menu page omits Master Admin nav');

    // 3. Master Panel creates a brand new merchant
    const createRes = await fetch(`${baseUrl}/api/master/merchants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Matcha Craft Studio',
        cuisine: 'Japanese Cafe',
        city: 'Kuala Lumpur',
        logoEmoji: '🍵',
        accentColor: '#10B981',
        plan: 'Pro',
        tableCount: 15,
        serviceChargePct: 10,
        taxPct: 6
      })
    });
    assert.equal(createRes.status, 201);
    const { merchant } = await createRes.json();
    assert.equal(merchant.slug, 'matcha-craft-studio');

    // 4. Merchant Portal updates store settings, adds category, modifier group, menu item & voucher
    const catRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ceremonial Matcha', icon: '🍵', scheduleId: 'all-day' })
    })).json();
    assert.equal(catRes.ok, true);

    const modRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/modifiers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Milk Base',
        required: true,
        multiSelect: false,
        options: [
          { label: 'Fresh Dairy', priceDelta: 0 },
          { label: 'Oatside Oat Milk', priceDelta: 2.5 }
        ]
      })
    })).json();
    assert.equal(modRes.ok, true);

    const itemRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Uji Matcha Latte',
        categoryId: catRes.category.id,
        price: 14.0,
        emoji: '🍵',
        tags: ['Popular', 'Veg'],
        modifierGroupIds: [modRes.modifierGroup.id],
        stockCount: 20
      })
    })).json();
    assert.equal(itemRes.ok, true);

    const vchRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/vouchers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'MATCHA20', title: '20% Launch Promo', discountType: 'percent', value: 20, minSpend: 10 })
    })).json();
    assert.equal(vchRes.ok, true);

    // 5. Real Scannable SVG Table QR Endpoint
    const qrRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/qr?table=T05`)).json();
    assert.equal(qrRes.ok, true);
    assert.ok(qrRes.svg.includes('<svg'));
    assert.ok(qrRes.targetUrl.includes('/m/matcha-craft-studio?table=T05'));

    // 6. Real-Time Socket.IO Customer Order -> Merchant KDS Sync + Loyalty Points
    const kdsSocket = await connectSocket(port);
    kdsSocket.emit('merchant:subscribe', { slug: merchant.slug });
    await new Promise((r) => setTimeout(r, 80));

    const oatOptId = modRes.modifierGroup.options[1].id;
    const orderPromise = kdsSocket.once('order:created');
    const orderRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'dine-in',
        tableNo: 'T05',
        customerName: 'Alice',
        customerPhone: '0129998888',
        voucherCode: 'MATCHA20',
        items: [{ itemId: itemRes.item.id, qty: 2, modifierOptionIds: [oatOptId], note: 'Less ice' }]
      })
    })).json();
    assert.equal(orderRes.ok, true);
    // 2 * (14.0 + 2.5) = 33.0 subtotal; 20% off = 6.60 -> 26.40 net -> +10% svc (2.64) + 6% tax on 29.04 (1.74) = 30.78
    assert.equal(orderRes.order.subtotal, 33);
    assert.equal(orderRes.order.discount, 6.6);
    assert.equal(orderRes.order.total, 30.78);

    const socketCreated = await orderPromise;
    assert.equal(socketCreated.order.id, orderRes.order.id);

    // KDS updates order status -> preparing
    const statusPromise = kdsSocket.once('order:updated');
    const updRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/orders/${orderRes.order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'preparing' })
    })).json();
    assert.equal(updRes.order.status, 'preparing');
    const socketUpdated = await statusPromise;
    assert.equal(socketUpdated.order.status, 'preparing');

    // Verify member loyalty lookup & inventory deduction (20 - 2 = 18)
    const memRes = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}/member?phone=0129998888`)).json();
    assert.equal(memRes.member.points, 30);

    const storeCheck = await (await fetch(`${baseUrl}/api/merchants/${merchant.slug}`)).json();
    const updatedItem = storeCheck.merchant.items.find((i) => i.id === itemRes.item.id);
    assert.equal(updatedItem.stockCount, 18);

    kdsSocket.close();
  } finally {
    io.close();
    server.close();
    menuStore.merchants = [];
    fs.rmSync(testDataDir, { recursive: true, force: true });
  }
});
