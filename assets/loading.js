'use strict';
(() => {
  const loader = document.getElementById('page-loader');
  if (!loader) return;
  const pending = new Set();
  let reveal;
  let intro = true;
  let introTimer;
  const introStarted = performance.now();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const locked = new Map();
  loader.classList.add('loader-screen');
  loader.hidden = false;
  document.documentElement.classList.add('loading-screen-active');
  function lockContent() {
    if (!intro) return;
    document.querySelectorAll('.skip,header,main,footer').forEach(element => {
      locked.set(element, element.inert);
      element.inert = true;
    });
  }
  function finishIntro() {
    intro = false;
    clearTimeout(introTimer);
    loader.classList.remove('loader-screen');
    document.documentElement.classList.remove('loading-screen-active');
    locked.forEach((wasInert, element) => { element.inert = wasInert; });
    locked.clear();
    loader.hidden = pending.size === 0;
  }
  document.addEventListener('DOMContentLoaded', lockContent, {once:true});
  window.addEventListener('load', () => {
    if (!intro) return;
    clearTimeout(introTimer);
    const duration = reducedMotion.matches ? 0 : 1100;
    introTimer = setTimeout(finishIntro, Math.max(0, duration - (performance.now() - introStarted)));
  }, {once:true});
  introTimer = setTimeout(finishIntro, 8000);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && intro) finishIntro();
  });
  function reset() {
    finishIntro();
    pending.clear();
    clearTimeout(reveal);
    loader.hidden = true;
  }
  function begin() {
    const token = {};
    pending.add(token);
    if (pending.size === 1) reveal = setTimeout(() => { loader.hidden = false; }, 180);
    return () => {
      pending.delete(token);
      if (!pending.size) { clearTimeout(reveal); if (!intro) loader.hidden = true; }
    };
  }
  window.demavioLoading = {begin};
  function navigating() {
    const finish = begin();
    // A cancelled navigation must never leave a persistent indicator.
    setTimeout(finish, 12000);
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !['http:', 'https:'].includes(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    navigating();
  });
  document.addEventListener('submit', event => {
    if (!event.defaultPrevented && event.target.method.toLowerCase() === 'get' && !event.target.target) navigating();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) reset(); });
  window.addEventListener('pagehide', reset);
})();
