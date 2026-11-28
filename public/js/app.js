import { createAppContext } from './lib/uiHelpers.js';
import { renderHomeView } from './views/homeView.js';
import { renderMasterView } from './views/masterView.js';
import { renderMerchantView } from './views/merchantView.js';

const root = document.getElementById('app-root');

const ctx = createAppContext({
  root,
  backdrop: document.getElementById('modal-backdrop'),
  dialog: document.getElementById('modal-dialog'),
  toastStack: document.getElementById('toast-stack'),
  liveDot: document.getElementById('live-dot'),
  liveLabel: document.getElementById('live-label'),
  onNavigate(targetPath) {
    const clean = targetPath.split('?')[0];
    // Standalone customer menu pages (/m/:slug) use full standalone ordering shell (order.html)
    if (clean.startsWith('/m/') || clean.startsWith('/order/')) {
      window.location.href = targetPath;
      return;
    }
    window.history.pushState({}, '', targetPath);
    route();
  }
});

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-nav]');
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  ctx.navigate(link.getAttribute('data-nav'));
});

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
    } else {
      await renderHomeView(root, ctx);
    }
  } catch (err) {
    root.innerHTML = `<div class="card" style="padding:28px;text-align:center"><h2>Storefront Not Found</h2><p style="margin:8px 0 16px;color:var(--muted)">${ctx.esc(err.message)}</p><a href="/" class="btn btn-primary" data-nav="/">Back to Directory</a></div>`;
  }
}

window.addEventListener('popstate', route);
route();
