/* Mini renderizador de Markdown para los artículos del blog.
 * Soporta: # títulos, párrafos, **negrita**, *cursiva*, `código`, bloques ```,
 * [enlaces](url), ![imágenes](url), listas (- / 1.), > citas y ---.
 * Todo el texto se escapa antes de generar HTML. */
(function () {
  'use strict';

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function safeUrl(url) {
    url = url.trim();
    return /^(javascript|data|vbscript):/i.test(url) ? '#' : url;
  }

  function inline(text) {
    var stash = [];
    function keep(html) {
      stash.push(html);
      return '\u0000' + (stash.length - 1) + '\u0000';
    }

    text = esc(text);
    text = text.replace(/`([^`]+)`/g, function (_, code) { return keep('<code>' + code + '</code>'); });
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, url) {
      return keep('<img src="' + safeUrl(url) + '" alt="' + alt + '" loading="lazy">');
    });
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      var external = /^https?:\/\//i.test(url) ? ' target="_blank" rel="noreferrer"' : '';
      return keep('<a href="' + safeUrl(url) + '"' + external + '>' + inline(label) + '</a>');
    });
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(^|[^\w])__(.+?)__(?=[^\w]|$)/g, '$1<strong>$2</strong>');
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    text = text.replace(/(^|[^\w])_(.+?)_(?=[^\w]|$)/g, '$1<em>$2</em>');

    return text.replace(/\u0000(\d+)\u0000/g, function (_, i) { return stash[Number(i)]; });
  }

  var RE_FENCE = /^```/;
  var RE_HEADING = /^(#{1,6})\s+(.*)$/;
  var RE_HR = /^(-{3,}|\*{3,}|_{3,})\s*$/;
  var RE_QUOTE = /^>\s?(.*)$/;
  var RE_ITEM = /^\s*([-*+]|\d+\.)\s+(.*)$/;

  function isBlockStart(line) {
    return RE_FENCE.test(line) || RE_HEADING.test(line) || RE_HR.test(line) ||
      RE_QUOTE.test(line) || RE_ITEM.test(line);
  }

  function render(source) {
    var lines = String(source).replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var m;

      if (!line.trim()) { i++; continue; }

      if (RE_FENCE.test(line)) {
        var code = [];
        i++;
        while (i < lines.length && !RE_FENCE.test(lines[i])) code.push(lines[i++]);
        i++;
        out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>');
        continue;
      }

      if ((m = RE_HEADING.exec(line))) {
        out.push('<h' + m[1].length + '>' + inline(m[2]) + '</h' + m[1].length + '>');
        i++;
        continue;
      }

      if (RE_HR.test(line)) { out.push('<hr>'); i++; continue; }

      if (RE_QUOTE.test(line)) {
        var quote = [];
        while (i < lines.length && (m = RE_QUOTE.exec(lines[i]))) { quote.push(m[1]); i++; }
        out.push('<blockquote>' + render(quote.join('\n')) + '</blockquote>');
        continue;
      }

      if ((m = RE_ITEM.exec(line))) {
        var ordered = /\d/.test(m[1]);
        var items = [];
        while (i < lines.length && (m = RE_ITEM.exec(lines[i]))) {
          var text = m[2];
          i++;
          while (i < lines.length && /^\s+\S/.test(lines[i]) && !RE_ITEM.test(lines[i])) {
            text += ' ' + lines[i++].trim();
          }
          items.push('<li>' + inline(text) + '</li>');
        }
        var tag = ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
        continue;
      }

      var para = [];
      while (i < lines.length && lines[i].trim() && !(para.length && isBlockStart(lines[i]))) {
        para.push(lines[i++].trim());
      }
      out.push('<p>' + inline(para.join(' ')) + '</p>');
    }

    return out.join('\n');
  }

  window.markdown = { render: render };
})();
