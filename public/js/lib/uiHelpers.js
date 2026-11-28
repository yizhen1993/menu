export function createAppContext({
  root,
  backdrop,
  dialog,
  toastStack,
  liveDot,
  liveLabel,
  onNavigate
}) {
  const socket = typeof window.io === 'function' ? window.io() : null;

  const ctx = {
    state: { merchantTab: 'kds' },
    onSocketEvent: null,
    esc(v) {
      return String(v ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));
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
    navigate(targetPath) {
      if (onNavigate) onNavigate(targetPath);
      else window.location.href = targetPath;
    }
  };

  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) ctx.closeModal();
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

  return ctx;
}
