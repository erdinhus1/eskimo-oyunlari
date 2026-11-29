// Katman yöneticisi: Android geri tuşu en üstteki katmanı (oyun, müze, kitap…) kapatır.
const stack = [];
export function pushLayer(close) { stack.push(close); history.pushState({ layer: stack.length }, ''); }
export function closeTop() { if (stack.length) history.back(); }
export function layerCount() { return stack.length; }
window.addEventListener('popstate', () => { const c = stack.pop(); if (c) c(); });
