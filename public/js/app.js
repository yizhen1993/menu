import { renderHomeView } from './views/homeView.js';
import { renderMasterView } from './views/masterView.js';
import { renderMerchantView } from './views/merchantView.js';
import { renderStorefrontView } from './views/storefrontView.js';

const root = document.getElementById('app-root');
const backdrop = document.getElementById('modal-backdrop');
const dialog = document.getElementById('modal-dialog');
const toastStack = document.getElementById('toast-stack');
const liveDot = document.getElementById('live-dot');
const liveLabel = document.getElementById('live-label');

const socket = typeof window.io === 'function' ? window.io() : null;

const ctx = {
  state: { merchantTab: 'kds' },
  onSocketEvent: null,
  esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    toastStack.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  },
  async api(url, opts = {}) {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    const data = await res.json();
    if (!res.ok || data.ok === false) {
      const err = data.error || `Request failed (${res.status})`;
      ctx.toast(`⚠️ ${err}`);
      throw new Error(err);
    }
    return data;
  },
  openModal(html, onReady) {
    dialog.innerHTML = html;
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    dialog.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', ctx.closeModal));
    if (onReady) onReady(dialog);
  },
  closeModal() {
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    dialog.innerHTML = '';
  },
  subscribeMerchant(slug) {
    if (socket && slug) socket.emit('merchant:subscribe', { slug });
  },
  navigate(path) {
    window.history.pushState({}, '', path);
    route();
  }
};

backdrop.addEventListener('click', (e) => {
  if (e.target === backdrop) ctx.closeModal();
});

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-nav]');
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  ctx.navigate(link.getAttribute('data-nav'));
});

if (socket) {
  socket.on('connect', () => {
    liveDot?.classList.remove('offline');
    if (liveLabel) liveLabel.textContent = 'Live Sync';
  });
  socket.on('disconnect', () => {
    liveDot?.classList.add('offline');
    if (liveLabel) liveLabel.textContent = 'Reconnecting';
  });
  ['merchant:updated', 'order:created', 'order:updated', 'master:updated'].forEach((evName) => {
    socket.on(evName, (payload) => {
      if (ctx.onSocketEvent) ctx.onSocketEvent(evName, payload);
    });
  });
}

async function route() {
  ctx.onSocketEvent = null;
  document.documentElement.style.removeProperty('--brand');
  const url = new URL(window.location.href);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  document.querySelectorAll('.nav-pill').forEach((el) => {
    const target = (el.getAttribute('data-nav') || '/').split('?')[0];
    const active = target === '/' ? path === '/' : path.startsWith(target.split('/').slice(0, 2).join('/'));
    el.classList.toggle('active', active);
  });

  try {
    if (path === '/') {
      await renderHomeView(root, ctx);
    } else if (path === '/master') {
      await renderMasterView(root, ctx);
    } else if (path === '/merchant' || path.startsWith('/merchant/')) {
      const slug = path.split('/')[2] || null;
      await renderMerchantView(root, ctx, slug);
    } else if (path.startsWith('/m/')) {
      const slug = path.split('/')[2];
      await renderStorefrontView(root, ctx, slug, url.searchParams);
    } else {
      await renderHomeView(root, ctx);
    }
  } catch (err) {
    root.innerHTML = `<div class="card" style="padding:28px;text-align:center"><h2>Storefront Not Found</h2><p style="margin:8px 0 16px;color:var(--muted)">${ctx.esc(err.message)}</p><a href="/" class="btn btn-primary" data-nav="/">Back to Directory</a></div>`;
  }
}

window.addEventListener('popstate', route);
route();
