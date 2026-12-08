(() => {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const preferenceKey = 'moe.dev.tools.theme';
  let preference;

  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The system theme still works with browser storage disabled.
  }

  function applyTheme() {
    const dark = preference === 'dark' || (preference !== 'light' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#060b0d' : '#f4f7f8';
    const button = document.getElementById('theme-toggle');
    if (button) {
      const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-label', label);
      button.title = label;
      document.getElementById('theme-symbol').textContent = dark ? '☾' : '☼';
    }
  }

  function drawTexture() {
    const canvas = document.getElementById('brand-texture');
    const context = canvas?.getContext('2d');
    if (!context) return;
    const { width, height } = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.scale(density, density);

    const color = getComputedStyle(root).getPropertyValue('--accent-rgb').trim();
    const reach = Math.min(width * .36, 265);
    let seed = 711;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const points = Array.from({ length: Math.max(18, Math.round(width / 31)) }, () => [
      random() * width,
      random() * height
    ]);
    context.lineWidth = .8;
    for (let index = 0; index < points.length; index++) {
      const [x, y] = points[index];
      for (let neighbor = index + 1; neighbor < points.length; neighbor++) {
        const [otherX, otherY] = points[neighbor];
        const distance = Math.hypot(x - otherX, y - otherY);
        if (distance >= reach) continue;
        context.strokeStyle = 'rgb(' + color + ' / ' + (1 - distance / reach) * .19 + ')';
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(otherX, otherY);
        context.stroke();
      }
      context.fillStyle = 'rgb(' + color + ' / .34)';
      context.beginPath();
      context.arc(x, y, 1.4, 0, Math.PI * 2);
      context.fill();
    }
  }

  applyTheme();
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    applyTheme();
    button.hidden = false;
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(preferenceKey, preference);
      } catch {
        // Keep the choice for this page when storage is unavailable.
      }
      applyTheme();
      drawTexture();
    });
    system.addEventListener('change', () => {
      applyTheme();
      drawTexture();
    });
    new ResizeObserver(drawTexture).observe(document.querySelector('.intro'));
  });
})();
