/* Pinta todo el sitio a partir de /content/*.json.
 * Cada página HTML solo declara <body data-page="home|blog|projects|post|404">. */
(function () {
  'use strict';

  var LANGS = ['es', 'en'];
  var MONTHS = {
    es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };

  var page = document.body.getAttribute('data-page') || 'home';

  /* ---------- idioma ---------- */

  function preferredLang() {
    var stored = localStorage.getItem('lang');
    if (LANGS.indexOf(stored) !== -1) return stored;
    var browser = (navigator.language || '').slice(0, 2);
    return LANGS.indexOf(browser) !== -1 ? browser : 'es';
  }

  function pathLang() {
    var m = location.pathname.match(/^\/(es|en)(\/|$)/);
    return m ? m[1] : null;
  }

  var lang = pathLang() || preferredLang();
  var otherLang = lang === 'es' ? 'en' : 'es';

  // Texto plano u objeto { es, en }.
  function tr(value, forLang) {
    var l = forLang || lang;
    if (value === null || value === undefined) return '';
    if (typeof value !== 'object' || Array.isArray(value)) return value;
    if (value[l] !== undefined) return value[l];
    return value.es !== undefined ? value.es : (value.en !== undefined ? value.en : '');
  }

  /* ---------- utilidades DOM ---------- */

  function h(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      var value = props[key];
      if (value === null || value === undefined || value === false) return;
      if (key === 'text') node.textContent = value;
      else if (key === 'html') node.innerHTML = value;
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function setIcon(node, name) {
    node.style.setProperty('--icon', 'url("/assets/icon/' + name + '.svg")');
  }

  function icon(name) {
    var node = h('span', { 'class': 'icon', 'aria-hidden': 'true' });
    setIcon(node, name);
    return node;
  }

  function isExternal(url) {
    return /^https?:\/\//i.test(url);
  }

  // <a> si hay url, <div> si no. Las URLs http(s) abren en pestaña nueva.
  function linkOrBox(className, url) {
    if (!url) return h('div', { 'class': className });
    var attrs = { 'class': className, href: url };
    if (isExternal(url)) { attrs.target = '_blank'; attrs.rel = 'noreferrer'; }
    return h('a', attrs);
  }

  function toast(message) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var node = h('div', { 'class': 'toast', role: 'status', text: message });
    document.body.appendChild(node);
    setTimeout(function () { node.remove(); }, 4000);
  }

  // Copia con la API moderna y, si el navegador la rechaza, con execCommand.
  // Si tampoco funciona, el aviso muestra el texto para copiarlo a mano.
  function copyText(text, message) {
    function fallback() {
      var area = h('textarea', { readonly: '', 'aria-hidden': 'true', 'class': 'visually-hidden' });
      area.value = text;
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      area.remove();
      toast(ok ? message : text);
    }
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(text).then(function () { toast(message); }, fallback);
  }

  function formatDate(value) {
    var parts = String(value || '').split('-');
    if (parts.length !== 3 || !MONTHS[lang][Number(parts[1]) - 1]) return value || '';
    return Number(parts[2]) + ' ' + MONTHS[lang][Number(parts[1]) - 1] + ' ' + parts[0];
  }

  function fetchJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return r.json();
    });
  }

  /* ---------- estructura común ---------- */

  function pagePath(site, key, forLang) {
    var entry = site.pages[key];
    return entry ? tr(entry.path, forLang) : '/' + (forLang || lang) + '/';
  }

  function buildNav(site) {
    var current = page === 'post' ? 'blog' : page;

    var links = h('nav', { 'class': 'nav-links', id: 'nav-links' }, site.nav.map(function (key) {
      return h('a', {
        href: pagePath(site, key),
        'class': key === current ? 'active' : null,
        text: tr(site.pages[key].label)
      });
    }));

    var langBtn = h('button', {
      type: 'button',
      'class': 'icon-btn lang-btn',
      'aria-label': tr(site.ui.switchLang),
      text: otherLang.toUpperCase()
    });
    langBtn.addEventListener('click', function () {
      localStorage.setItem('lang', otherLang);
      if (site.pages[page]) location.href = pagePath(site, page, otherLang) + location.search;
      else location.reload();
    });

    var themeIcon = icon('moon');
    var themeBtn = h('button', {
      type: 'button',
      'class': 'icon-btn',
      'aria-label': tr(site.ui.switchTheme)
    }, [themeIcon]);
    function syncTheme() {
      setIcon(themeIcon, document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon');
    }
    syncTheme();
    themeBtn.addEventListener('click', function () {
      window.toggleTheme();
      syncTheme();
    });

    var menuBtn = h('button', {
      type: 'button',
      'class': 'icon-btn nav-toggle',
      'aria-label': tr(site.ui.menu),
      'aria-controls': 'nav-links',
      'aria-expanded': 'false'
    }, [icon('menu')]);
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!menuBtn.contains(e.target) && !links.contains(e.target)) {
        links.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    return h('header', { 'class': 'nav' }, [
      h('div', { 'class': 'container' }, [
        h('a', { 'class': 'nav-brand', href: pagePath(site, 'home'), text: site.name }),
        links,
        h('div', { 'class': 'nav-actions' }, [langBtn, themeBtn, menuBtn])
      ])
    ]);
  }

  function buildFooter(site) {
    var text = tr(site.footer)
      .replace('{year}', String(new Date().getFullYear()))
      .replace('{name}', site.name);
    return h('footer', { 'class': 'footer' }, [
      h('div', { 'class': 'container' }, [h('p', { text: text })])
    ]);
  }

  function setMeta(title, description) {
    document.title = title;
    if (!description) return;
    var meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = h('meta', { name: 'description' });
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description);
  }

  function sectionTitle(title, subtitle) {
    return h('div', { 'class': 'section-title' }, [
      h('h2', { text: title }),
      subtitle ? h('p', { text: subtitle }) : null
    ]);
  }

  function emptyState(text) {
    return h('div', { 'class': 'empty-state', text: text });
  }

  /* ---------- páginas ---------- */

  function renderHome(site) {
    var home = site.pages.home;
    setMeta(site.name, tr(home.description));

    var links = h('div', { 'class': 'hero-links' }, site.links.map(function (item) {
      var attrs = { href: item.url, 'aria-label': item.label, title: item.label, 'class': 'icon-btn icon-btn-lg' };
      if (isExternal(item.url)) { attrs.target = '_blank'; attrs.rel = 'noreferrer'; }
      var anchor = h('a', attrs, [icon(item.icon)]);
      if (/^mailto:/i.test(item.url)) {
        // Sin cliente de correo, mailto: no hace nada: además copiamos la dirección.
        anchor.addEventListener('click', function () {
          copyText(item.url.replace(/^mailto:/i, '').split('?')[0], tr(site.ui.emailCopied));
        });
      }
      return anchor;
    }));

    var hero = h('section', { 'class': 'hero' }, [
      site.avatar ? h('img', { 'class': 'hero-avatar', src: site.avatar, alt: site.name }) : null,
      h('h1', { 'class': 'hero-name', text: site.name }),
      site.handle ? h('span', { 'class': 'hero-id', text: site.handle }) : null,
      h('p', { 'class': 'hero-bio', text: tr(site.tagline) }),
      links
    ]);

    var about = h('section', { 'class': 'about-section' },
      (tr(site.intro) || []).map(function (p) { return h('p', { text: p }); }));

    return [hero, about];
  }

  function renderProject(project, index) {
    var card = linkOrBox('project-card', tr(project.url));

    if (project.image) {
      card.appendChild(h('img', {
        'class': 'project-card-img',
        src: tr(project.image),
        alt: tr(project.title),
        loading: 'lazy'
      }));
    } else {
      var cover = h('div', { 'class': 'project-card-img project-card-cover' });
      if (index % 2) cover.classList.add('alt');
      card.appendChild(cover);
    }

    var body = h('div', { 'class': 'project-card-body' }, [
      h('h3', { 'class': 'project-card-title', text: tr(project.title) }),
      h('p', { 'class': 'project-card-desc', text: tr(project.desc) })
    ]);
    if (project.tags && project.tags.length) {
      body.appendChild(h('div', { 'class': 'project-card-tags' }, project.tags.map(function (tag) {
        return h('span', { 'class': 'tag', text: tr(tag) });
      })));
    }
    card.appendChild(body);
    return card;
  }

  function renderProjects(site, data) {
    var entry = site.pages.projects;
    setMeta(tr(entry.label) + ' | ' + site.name, tr(entry.subtitle));
    var nodes = [sectionTitle(tr(entry.label), tr(entry.subtitle))];
    if (!data.projects.length) nodes.push(emptyState(tr(entry.empty)));
    else nodes.push(h('div', { 'class': 'projects-grid' }, data.projects.map(renderProject)));
    return nodes;
  }

  // Un post enlaza a: su "url" si la tiene; si no, a su artículo interno (slug).
  function postHref(site, post) {
    if (post.url) return tr(post.url);
    if (post.slug) return pagePath(site, 'post') + '?p=' + encodeURIComponent(post.slug);
    return '';
  }

  function renderPost(site, post) {
    var item = linkOrBox('post-item', postHref(site, post));

    var text = h('span', { 'class': 'post-text' }, [
      h('span', { 'class': 'post-title', text: tr(post.title) }),
      tr(post.summary) ? h('span', { 'class': 'post-summary', text: tr(post.summary) }) : null
    ]);
    var main = h('span', { 'class': 'post-item-main' }, [
      post.image ? h('img', { 'class': 'post-thumb', src: tr(post.image), alt: '', loading: 'lazy' }) : null,
      text
    ]);
    item.appendChild(main);

    if (post.date) {
      item.appendChild(h('time', { 'class': 'post-date', datetime: post.date, text: formatDate(post.date) }));
    }
    return item;
  }

  function sortedPosts(posts) {
    return posts.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }

  function renderBlog(site, data) {
    var entry = site.pages.blog;
    setMeta(tr(entry.label) + ' | ' + site.name, tr(entry.subtitle));
    var nodes = [sectionTitle(tr(entry.label), tr(entry.subtitle))];
    if (!data.posts.length) nodes.push(emptyState(tr(entry.empty)));
    else nodes.push(h('div', { 'class': 'post-list' }, sortedPosts(data.posts).map(function (p) {
      return renderPost(site, p);
    })));
    return nodes;
  }

  function renderNotFound(site) {
    setMeta('404 | ' + site.name);
    return [h('div', { 'class': 'not-found' }, [
      h('h1', { text: '404' }),
      h('p', { text: tr(site.ui.notFoundText) }),
      h('a', { href: pagePath(site, 'home'), text: tr(site.ui.backHome) })
    ])];
  }

  function fetchText(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' → ' + r.status);
      return r.text();
    });
  }

  function renderArticle(site, data) {
    var slug = new URLSearchParams(location.search).get('p') || '';
    var post = /^[\w-]+$/.test(slug) && data.posts.filter(function (p) { return p.slug === slug; })[0];
    if (!post) return renderNotFound(site);

    var title = tr(post.title);
    setMeta(title + ' | ' + site.name, tr(post.summary));

    var body = h('div', { 'class': 'post-content' });
    var header = h('header', { 'class': 'post-header' }, [
      h('h1', { text: title }),
      post.date ? h('time', { datetime: post.date, text: formatDate(post.date) }) : null
    ]);
    var back = h('a', { 'class': 'back-link', href: pagePath(site, 'blog'), text: tr(site.ui.backToBlog) });

    var base = '/content/posts/' + slug + '.';
    fetchText(base + lang + '.md')
      .catch(function () {
        return fetchText(base + otherLang + '.md').then(function (md) {
          body.appendChild(h('p', { 'class': 'post-note', text: tr(site.ui.onlyOtherLang) }));
          return md;
        });
      })
      .then(function (md) {
        body.insertAdjacentHTML('beforeend', window.markdown.render(md));
      })
      .catch(function () {
        body.appendChild(emptyState(tr(site.ui.loadError)));
      });

    return [back, h('article', {}, [header, body])];
  }

  /* ---------- arranque ---------- */

  function mount() {
    document.documentElement.setAttribute('lang', lang);

    Promise.all([
      fetchJSON('/content/site.json'),
      page === 'projects' ? fetchJSON('/content/projects.json') : [],
      page === 'blog' || page === 'post' ? fetchJSON('/content/posts.json') : []
    ]).then(function (res) {
      var site = res[0];
      var data = { projects: res[1], posts: res[2] };
      var nodes;

      if (page === 'projects') nodes = renderProjects(site, data);
      else if (page === 'blog') nodes = renderBlog(site, data);
      else if (page === 'post') nodes = renderArticle(site, data);
      else if (page === '404') nodes = renderNotFound(site);
      else nodes = renderHome(site);

      var container = h('div', { 'class': 'container' }, nodes);
      var app = document.getElementById('app');
      app.textContent = '';
      app.appendChild(buildNav(site));
      app.appendChild(h('main', {}, [container]));
      app.appendChild(buildFooter(site));
    }).catch(function (error) {
      console.error('[portfolio]', error);
      var app = document.getElementById('app');
      app.textContent = '';
      app.appendChild(h('p', { 'class': 'empty-state', text: 'No se pudo cargar el contenido / Content could not be loaded.' }));
    });
  }

  mount();
})();
