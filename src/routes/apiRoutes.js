const express = require('express');
const QRCode = require('qrcode');
const menuStore = require('../services/menuStore');

function createApiRouter(io) {
  const router = express.Router();

  const emitMerchantUpdate = (slug) => {
    const merchant = menuStore.getMerchantBySlugOrId(slug);
    if (merchant) {
      io.to(`merchant:${merchant.slug}`).emit('merchant:updated', merchant);
      io.emit('master:updated', menuStore.listMerchantsSummary());
    }
  };

  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'menu',
      appName: process.env.APP_NAME || 'Kopitiam Menu Hub',
      merchantsCount: menuStore.merchants.length,
      timestamp: Date.now()
    });
  });

  // === MASTER ADMIN ENDPOINTS ===
  router.get('/api/master/merchants', (req, res) => {
    const list = menuStore.listMerchantsSummary();
    const totalRevenue = list.reduce((s, m) => s + m.totalRevenue, 0);
    const totalOrders = list.reduce((s, m) => s + m.orderCount, 0);
    res.json({
      ok: true,
      merchants: list,
      stats: {
        merchantCount: list.length,
        activeCount: list.filter((m) => m.status === 'active').length,
        totalOrders,
        totalRevenue: Number(totalRevenue.toFixed(2))
      }
    });
  });

  router.post('/api/master/merchants', (req, res) => {
    try {
      const created = menuStore.createMerchant(req.body || {});
      io.emit('master:updated', menuStore.listMerchantsSummary());
      res.status(201).json({ ok: true, merchant: created });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.patch('/api/master/merchants/:slug', (req, res) => {
    const updated = menuStore.updateMerchantMeta(req.params.slug, req.body || {});
    if (!updated) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(updated.slug);
    res.json({ ok: true, merchant: updated });
  });

  router.delete('/api/master/merchants/:slug', (req, res) => {
    const removed = menuStore.deleteMerchant(req.params.slug);
    if (!removed) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    io.emit('master:updated', menuStore.listMerchantsSummary());
    res.json({ ok: true });
  });

  // === MERCHANT DETAIL, SETTINGS & MENU BUILDER ===
  router.get('/api/merchants/:slug', (req, res) => {
    const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
    if (!merchant) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    res.json({ ok: true, merchant });
  });

  router.patch('/api/merchants/:slug/settings', (req, res) => {
    const updated = menuStore.updateMerchantMeta(req.params.slug, req.body || {});
    if (!updated) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(updated.slug);
    res.json({ ok: true, merchant: updated });
  });

  // Categories
  router.post('/api/merchants/:slug/categories', (req, res) => {
    const cat = menuStore.upsertCategory(req.params.slug, req.body || {});
    if (!cat) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true, category: cat });
  });

  router.delete('/api/merchants/:slug/categories/:id', (req, res) => {
    const ok = menuStore.deleteCategory(req.params.slug, req.params.id);
    if (!ok) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true });
  });

  // Modifier Groups
  router.post('/api/merchants/:slug/modifiers', (req, res) => {
    const mod = menuStore.upsertModifierGroup(req.params.slug, req.body || {});
    if (!mod) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true, modifierGroup: mod });
  });

  router.delete('/api/merchants/:slug/modifiers/:id', (req, res) => {
    const ok = menuStore.deleteModifierGroup(req.params.slug, req.params.id);
    if (!ok) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true });
  });

  // Menu Items
  router.post('/api/merchants/:slug/items', (req, res) => {
    const item = menuStore.upsertItem(req.params.slug, req.body || {});
    if (!item) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true, item });
  });

  router.delete('/api/merchants/:slug/items/:id', (req, res) => {
    const ok = menuStore.deleteItem(req.params.slug, req.params.id);
    if (!ok) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true });
  });

  // Vouchers
  router.post('/api/merchants/:slug/vouchers', (req, res) => {
    const voucher = menuStore.upsertVoucher(req.params.slug, req.body || {});
    if (!voucher) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true, voucher });
  });

  router.delete('/api/merchants/:slug/vouchers/:id', (req, res) => {
    const ok = menuStore.deleteVoucher(req.params.slug, req.params.id);
    if (!ok) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true });
  });

  // Kopitiam AI Menu Copy & Upsell Generator
  router.post('/api/merchants/:slug/ai-copy', (req, res) => {
    const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
    const dishName = String(req.body?.name || 'House Special').trim();
    const tags = Array.isArray(req.body?.tags) ? req.body.tags : [];
    const spicyNote = tags.includes('Spicy') ? 'with a bold aromatic chili kick' : 'balanced with rich, comforting umami';
    const cuisine = merchant?.cuisine || 'kitchen';
    const copy = `Crafted fresh in our ${cuisine} kitchen — ${dishName} comes finished ${spicyNote} and plated piping hot for dine-in or takeaway.`;
    res.json({
      ok: true,
      description: copy,
      suggestedPairings: ['Artisan Iced Brew', 'Crispy Side Platter']
    });
  });

  // Real Scannable QR Code SVG Generator for Dine-In Table Tents
  router.get('/api/merchants/:slug/qr', async (req, res) => {
    const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
    if (!merchant) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    const table = String(req.query.table || 'T01').trim().slice(0, 12);
    const origin = `${req.protocol}://${req.get('host')}`;
    const targetUrl = `${origin}/m/${merchant.slug}?table=${encodeURIComponent(table)}`;
    try {
      const svg = await QRCode.toString(targetUrl, {
        type: 'svg',
        margin: 1,
        width: 220,
        color: { dark: '#0F172A', light: '#FFFFFF' }
      });
      res.json({ ok: true, table, targetUrl, svg });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // === CUSTOMER ORDERS, KDS & REVIEWS ===
  router.post('/api/merchants/:slug/orders', (req, res) => {
    try {
      const order = menuStore.placeOrder(req.params.slug, req.body || {});
      const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
      io.to(`merchant:${merchant.slug}`).emit('order:created', { slug: merchant.slug, order, merchant });
      io.emit('master:updated', menuStore.listMerchantsSummary());
      res.status(201).json({ ok: true, order });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.patch('/api/merchants/:slug/orders/:orderId/status', (req, res) => {
    const ord = menuStore.updateOrderStatus(req.params.slug, req.params.orderId, req.body?.status);
    if (!ord) return res.status(404).json({ ok: false, error: 'Order not found or invalid status' });
    const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
    io.to(`merchant:${merchant.slug}`).emit('order:updated', { slug: merchant.slug, order: ord });
    io.emit('master:updated', menuStore.listMerchantsSummary());
    res.json({ ok: true, order: ord });
  });

  router.post('/api/merchants/:slug/orders/:orderId/review', (req, res) => {
    const ord = menuStore.addOrderReview(req.params.slug, req.params.orderId, req.body?.rating, req.body?.reviewText);
    if (!ord) return res.status(404).json({ ok: false, error: 'Order not found' });
    emitMerchantUpdate(req.params.slug);
    res.json({ ok: true, order: ord });
  });

  // Loyalty Member Check
  router.get('/api/merchants/:slug/member', (req, res) => {
    const merchant = menuStore.getMerchantBySlugOrId(req.params.slug);
    if (!merchant) return res.status(404).json({ ok: false, error: 'Merchant not found' });
    const phone = String(req.query.phone || '').trim();
    const member = (merchant.members || []).find((m) => m.phone === phone) || null;
    res.json({ ok: true, member });
  });

  return router;
}

module.exports = createApiRouter;
