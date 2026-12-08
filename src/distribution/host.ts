export function setHostActive(isActive: boolean): void {
  window.dispatchEvent(new CustomEvent('neon:app-state', { detail: { isActive } }));
}

export async function loadScript(src: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => finish(new Error('Platform SDK timed out')), 8000);
    const finish = (error?: Error) => {
      clearTimeout(timer); script.onload = script.onerror = null;
      if (error) { script.remove(); reject(error); } else resolve();
    };
    script.src = src; script.async = true;
    script.onload = () => finish(); script.onerror = () => finish(new Error('Platform SDK unavailable'));
    document.head.append(script);
  });
}

export function startupFailure(message: string): void {
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  Object.assign(box.style, { position: 'fixed', inset: '0', background: '#0b0e2e', color: 'white', padding: '32px', zIndex: '100' });
  box.textContent = message;
  const retry = document.createElement('button'); retry.textContent = '↻'; retry.ariaLabel = 'Retry';
  retry.onclick = () => location.reload(); box.append(document.createElement('br'), retry); document.body.append(box);
}
