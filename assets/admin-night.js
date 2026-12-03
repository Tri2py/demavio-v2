'use strict';
// Keep Django's existing user-controlled theme switch; use night as the initial default.
try {
  const selected = localStorage.getItem('theme');
  if (!selected || selected === 'auto') {
    localStorage.setItem('theme', 'dark');
    document.documentElement.dataset.theme = 'dark';
  }
} catch {
  document.documentElement.dataset.theme = 'dark';
}
