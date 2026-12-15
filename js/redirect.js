/* Redirige la raíz al idioma preferido (localStorage.lang, luego navigator.language). */
(function () {
  'use strict';
  var lang = localStorage.getItem('lang');
  if (lang !== 'es' && lang !== 'en') {
    lang = (navigator.language || '').slice(0, 2) === 'en' ? 'en' : 'es';
  }
  window.location.replace('/' + lang + '/');
})();
