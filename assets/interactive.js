/* Learning Hub interactive layer (Docsify plugin, no backend).
 * Features: quiz blocks, mermaid diagrams, per-topic "done" tracking, home progress bar.
 *
 * Quiz syntax inside a fenced block labelled "quiz":
 *   Q: Question text
 *   > optional code line (repeat for more lines)
 *   - wrong option
 *   + correct option
 *   ? explanation shown after answering
 * Separate several questions with a blank line before the next "Q:".
 */
(function () {
  var STORE = 'learning-hub-done-v1';

  function loadDone() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; }
  }
  function saveDone(d) {
    try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function inline(s) {
    return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  /* ---------- quiz ---------- */
  function parseQuiz(text) {
    var qs = [], cur = null;
    text.split(/\r?\n/).forEach(function (line) {
      if (/^Q:\s*/.test(line)) {
        cur = { q: line.replace(/^Q:\s*/, ''), code: [], opts: [], why: '' };
        qs.push(cur);
      } else if (!cur) {
        return;
      } else if (/^>\s?/.test(line)) {
        cur.code.push(line.replace(/^>\s?/, ''));
      } else if (/^[-+]\s+/.test(line)) {
        cur.opts.push({ t: line.replace(/^[-+]\s+/, ''), ok: line.charAt(0) === '+' });
      } else if (/^\?\s*/.test(line)) {
        cur.why = line.replace(/^\?\s*/, '');
      } else if (line.trim() && cur.why) {
        cur.why += ' ' + line.trim();
      }
    });
    return qs;
  }

  function buildQuiz(pre) {
    var qs = parseQuiz(pre.textContent);
    if (!qs.length) return;
    var wrap = document.createElement('div');
    wrap.className = 'lh-quiz';
    qs.forEach(function (q, qi) {
      var card = document.createElement('div');
      card.className = 'lh-q';
      var html = '<div class="lh-q-title"><span class="lh-q-num">Q' + (qi + 1) + '</span> ' + inline(q.q) + '</div>';
      if (q.code.length) html += '<pre class="lh-q-code"><code>' + esc(q.code.join('\n')) + '</code></pre>';
      card.innerHTML = html;
      var list = document.createElement('div');
      list.className = 'lh-opts';
      var fb = document.createElement('div');
      fb.className = 'lh-fb';
      var answered = false;
      q.opts.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lh-opt';
        b.innerHTML = inline(o.t);
        b.onclick = function () {
          if (answered) return;
          answered = true;
          Array.prototype.forEach.call(list.children, function (c, i) {
            c.disabled = true;
            if (q.opts[i].ok) c.classList.add('lh-right');
          });
          if (!o.ok) b.classList.add('lh-wrong');
          fb.className = 'lh-fb show ' + (o.ok ? 'ok' : 'bad');
          fb.innerHTML = '<strong>' + (o.ok ? 'Correct.' : 'Not quite.') + '</strong> ' + inline(q.why || '');
        };
        list.appendChild(b);
      });
      card.appendChild(list);
      card.appendChild(fb);
      wrap.appendChild(card);
    });
    pre.parentNode.replaceChild(wrap, pre);
  }

  /* ---------- mermaid ---------- */
  var mermaidPromise = null;
  function loadMermaid() {
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (mermaidPromise) return mermaidPromise;
    mermaidPromise = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
      s.onload = function () {
        window.mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' });
        res(window.mermaid);
      };
      s.onerror = rej;
      document.body.appendChild(s);
    });
    return mermaidPromise;
  }
  function buildMermaid(pres) {
    if (!pres.length) return;
    var nodes = [];
    pres.forEach(function (pre) {
      var d = document.createElement('div');
      d.className = 'mermaid lh-diagram';
      d.textContent = pre.textContent;
      pre.parentNode.replaceChild(d, pre);
      nodes.push(d);
    });
    loadMermaid().then(function (m) { m.run({ nodes: nodes }); }).catch(function () {});
  }

  /* ---------- progress ---------- */
  function sidebarLinks() {
    return Array.prototype.slice.call(document.querySelectorAll('.sidebar-nav a[href^="#/"]'));
  }
  function pathOfHref(h) {
    return h.replace(/^#/, '').split('?')[0].replace(/\.md$/, '');
  }
  function markSidebar(done) {
    sidebarLinks().forEach(function (a) {
      var p = pathOfHref(a.getAttribute('href'));
      a.classList.toggle('lh-done', !!done[p] || !!done[p + '/']);
    });
  }
  function currentPath(vm) {
    return (vm.route.path || '/').replace(/\.md$/, '');
  }
  function addDoneButton(vm) {
    var section = document.querySelector('.markdown-section');
    var path = currentPath(vm);
    if (!section || path === '/') return;
    var done = loadDone();
    var bar = document.createElement('div');
    bar.className = 'lh-donebar';
    var btn = document.createElement('button');
    btn.type = 'button';
    function paint() {
      var on = !!done[path];
      btn.className = 'lh-donebtn' + (on ? ' on' : '');
      btn.textContent = on ? 'Done. Click to undo' : 'Mark this topic as done';
    }
    btn.onclick = function () {
      if (done[path]) delete done[path]; else done[path] = Date.now();
      saveDone(done);
      paint();
      markSidebar(done);
    };
    paint();
    bar.appendChild(btn);
    section.insertBefore(bar, section.firstChild);
  }
  function fillHomeProgress() {
    var el = document.getElementById('hub-progress');
    if (!el) return;
    var done = loadDone();
    var links = sidebarLinks().map(function (a) { return pathOfHref(a.getAttribute('href')); });
    var uniq = links.filter(function (p, i) { return links.indexOf(p) === i && p !== '/' && p !== '/README'; });
    var n = uniq.filter(function (p) { return done[p]; }).length;
    var pct = uniq.length ? Math.round((n * 100) / uniq.length) : 0;
    el.innerHTML = '<div class="lh-prog"><div class="lh-prog-bar" style="width:' + pct + '%"></div></div>' +
      '<div class="lh-prog-text">' + n + ' of ' + uniq.length + ' topics done (' + pct + '%). Saved in this browser only.</div>';
  }

  /* ---------- markdown task-list checkboxes ---------- */
  // Docsify renders "- [ ]" as disabled inputs. Enable them and save state per page.
  var CHECK_STORE = 'learning-hub-checks-v1';
  function loadChecks() {
    try { return JSON.parse(localStorage.getItem(CHECK_STORE) || '{}'); } catch (e) { return {}; }
  }
  function enableCheckboxes(vm) {
    var boxes = document.querySelectorAll('.markdown-section input[type="checkbox"]');
    if (!boxes.length) return;
    var page = currentPath(vm);
    var all = loadChecks();
    var saved = all[page] || {};
    Array.prototype.forEach.call(boxes, function (box, i) {
      var li = box.closest('li');
      var label = li ? li.textContent.trim().slice(0, 80) : '';
      var key = i + ':' + label;
      box.disabled = false;
      box.removeAttribute('disabled');
      box.classList.add('lh-check');
      if (Object.prototype.hasOwnProperty.call(saved, key)) box.checked = saved[key];
      if (li) li.classList.toggle('lh-checked', box.checked);
      box.addEventListener('change', function () {
        var latest = loadChecks();
        latest[page] = latest[page] || {};
        latest[page][key] = box.checked;
        try { localStorage.setItem(CHECK_STORE, JSON.stringify(latest)); } catch (e) {}
        if (li) li.classList.toggle('lh-checked', box.checked);
      });
    });
  }

  /* ---------- plugin ---------- */
  function plugin(hook, vm) {
    hook.doneEach(function () {
      Array.prototype.slice.call(document.querySelectorAll('pre[data-lang="quiz"]')).forEach(buildQuiz);
      buildMermaid(Array.prototype.slice.call(document.querySelectorAll('pre[data-lang="mermaid"]')));
      addDoneButton(vm);
      enableCheckboxes(vm);
      var done = loadDone();
      markSidebar(done);
      fillHomeProgress();
    });
  }
  window.$docsify = window.$docsify || {};
  window.$docsify.plugins = [].concat(window.$docsify.plugins || [], plugin);
})();
