import { siteConfig } from './site-config.js';
const base = siteConfig.apiBase ? new URL(siteConfig.apiBase) : new URL('./api/', import.meta.url);
let csrf = '';
export function setCsrf(value) { csrf = value; }
export async function api(route, options = {}) {
  const response = await fetch(new URL(route, base), {
    ...options, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...options.headers },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const body = await response.json().catch(() => ({ error: '服务暂时不可用，请稍后重试' }));
  if (!response.ok) { const error = new Error(body.error || '操作失败'); error.status = response.status; throw error; }
  return body;
}
export function message(element, text = '') { element.textContent = text; element.hidden = !text; }
export const date = value => value ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(value) : '—';
export function node(tag, className, text) { const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined) element.textContent = text; return element; }
