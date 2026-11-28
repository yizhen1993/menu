import { createAppContext } from './lib/uiHelpers.js';
import { renderStorefrontView } from './views/storefrontView.js';

const root = document.getElementById('app-root');
const ctx = createAppContext({
  root,
  backdrop: document.getElementById('modal-backdrop'),
  dialog: document.getElementById('modal-dialog'),
  toastStack: document.getElementById('toast-stack'),
  liveDot: document.getElementById('live-dot'),
  liveLabel: document.getElementById('live-label'),
  onNavigate(path) {
    // Navigating to /master or /merchant leaves standalone customer shell cleanly
    window.location.href = path;
  }
});

async function boot() {
  const url = new URL(window.location.href);
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  const slug = parts[1] || 'kopipeng-kopitiam';
  try {
    await renderStorefrontView(root, ctx, slug, url.searchParams, { standalone: true });
  } catch (err) {
    root.innerHTML = `
      <div class="card" style="padding:28px;text-align:center;margin-top:20px">
        <h2>Menu Not Found</h2>
        <p style="margin:8px 0 16px;color:var(--muted)">${ctx.esc(err.message)}</p>
        <a href="/" class="btn btn-primary">Browse Merchant Directory</a>
      </div>
    `;
  }
}

boot();
