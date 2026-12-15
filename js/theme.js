(function() {
  'use strict';

  var STORAGE_KEY = 'theme';
  var root = document.documentElement;

  function getPreferred() {
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }

  apply(getPreferred());

  window.toggleTheme = function() {
    var current = root.getAttribute('data-theme');
    apply(current === 'dark' ? 'light' : 'dark');
  };
})();
