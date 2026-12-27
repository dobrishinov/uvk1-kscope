// The guide window (KGuide): the page's guide in a window - its subjects on the left, the text of one on the right, a search across
// all of them at the top. On a narrow screen (700 px or less) the subjects become a row of chips that scrolls sideways. No
// dependencies; it stands alone. KScope's text is in
// guide-text.js, its look in kscope.css ("the guide"), and panes.js opens it (the book in the top bar, the settings' last row).
//
//   KGuide.open({
//     title: 'The guide', sub: 'what this app does, simply',      // the window's title, and a few words after it
//     subjects: [...] or () => [...],                             // the subjects (a function: read when opened)
//     general: [...],                                             // more subjects after them
//     remember: 'myapp.guideAt',                                  // a localStorage key: the subject last read opens again
//     at: 'start',                                                // or open at this subject
//     icons: { name: [x, y, size, 'path d'] or 'path d' },        // pictures of your own, used as icon: 'my:name'
//     pics: { name: 'svg shapes' },                               // the pictures of the 'pics' blocks
//     words: { find, close, nothing, subjects },                  // the window's own words (another language)
//   }) -> { close(), show(id) }
//
// A subject: { id, title, icon, blocks: [block...] }; icon: one of KGuide.ICONS' names, or 'my:<name>' for one of yours.
// A block:
//   ['p', 'text']                      a paragraph
//   ['h', 'text']                      a small heading
//   ['steps', ['text', ...]]           numbered steps
//   ['note', 'text']                   a box: a tip, a caution
//   ['dl', [['word', 'meaning'], ...]] words and what they mean (on a phone: one under the other)
//   ['pics', [['name', 'words', 'more'], ...]] pictures (300 x 40, from pics) with their words beside them, the first ones strong
// Text only: the guide builds its own elements (no HTML is taken from the text).
// Esc, a click outside or the X closes it. The search finds every block that has the words, under its subject's name
// (a click on the name opens that subject).
(function (root) {
  'use strict';
  // the line pictures (16 x 16, drawn with the text's colour)
  const ICONS = {
    book: '<path d="M8 4.2C6.3 3 4.2 2.7 1.8 3.2v9.6c2.4-.5 4.5-.2 6.2 1M8 4.2c1.7-1.2 3.8-1.5 6.2-1v9.6c-2.4-.5-4.5-.2-6.2 1M8 4.2v9.6"/>',
    x: '<path d="m4 4 8 8M12 4l-8 8"/>',
    search: '<circle cx="7" cy="7" r="4.2"/><path d="m10.2 10.2 3.3 3.3"/>',
    play: '<path d="M4.5 2.8v10.4L13 8z" fill="currentColor" stroke="none"/>',
    pin: '<path d="M8 14.2s4.3-4 4.3-7.4a4.3 4.3 0 0 0-8.6 0C3.7 10.2 8 14.2 8 14.2z"/><circle cx="8" cy="6.8" r="1.5"/>',
    chat: '<path d="M2.5 3.5h11v7.5H7l-3.2 2.5V11H2.5z" stroke-linejoin="round"/>',
    flag: '<path d="M3.5 14V2.5M3.5 3h8.2l-1.9 2.9 1.9 2.9H3.5"/>',
    rings: '<circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="3.8"/><circle cx="8" cy="8" r="6.4"/>',
    route:
      '<circle cx="3.2" cy="12.4" r="1.5"/><circle cx="12.8" cy="3.6" r="1.5"/><path d="M4.8 12.4h4.4a2.2 2.2 0 0 0 0-4.4H7.4a2.2 2.2 0 0 1 0-4.4h3.8" stroke-dasharray="2 1.6"/>',
    note: '<path d="M10.5 2.5 13.5 5.5 6 13H3v-3z"/>',
    power: '<path d="M8 2.4v5.4"/><path d="M4.7 4.6a4.9 4.9 0 1 0 6.6 0"/>',
    send: '<path d="M13.8 2.2 2.2 6.9l4.6 2.3 2.3 4.6z"/><path d="m13.8 2.2-7 7"/>',
    swap: '<path d="M2.5 5.5h11m0 0-3-3m3 3-3 3M13.5 10.5h-11m0 0 3-3m-3 3 3 3"/>',
    gear: '<path d="M6.79 3.15 L7.04 1.17 L8.96 1.17 L9.21 3.15 L10.58 3.71 L12.15 2.49 L13.51 3.85 L12.29 5.42 L12.85 6.79 L14.83 7.04 L14.83 8.96 L12.85 9.21 L12.29 10.58 L13.51 12.15 L12.15 13.51 L10.58 12.29 L9.21 12.85 L8.96 14.83 L7.04 14.83 L6.79 12.85 L5.42 12.29 L3.85 13.51 L2.49 12.15 L3.71 10.58 L3.15 9.21 L1.17 8.96 L1.17 7.04 L3.15 6.79 L3.71 5.42 L2.49 3.85 L3.85 2.49 L5.42 3.71 Z"/><circle cx="8" cy="8" r="2.1"/>',
    star: '<path d="M8.00 2.20 L9.59 6.32 L13.99 6.55 L10.57 9.33 L11.70 13.60 L8.00 11.20 L4.30 13.60 L5.43 9.33 L2.01 6.55 L6.41 6.32Z"/>',
    text: '<path d="M3 4V2.8h10V4M8 2.8v10.4M6 13.2h4"/>',
    img: '<rect x="2" y="3" width="12" height="10" rx="1.4"/><circle cx="5.6" cy="6.4" r="1.1"/><path d="m2.6 11.6 3.4-3 2.4 2 2-1.6 3 2.6"/>',
    wave: '<path d="M1.5 8h2l1.5-4.5 3 9 2.5-6.5 1 2h3"/>',
    layers: '<path d="M8 2 1.8 5.3 8 8.6l6.2-3.3z"/><path d="m1.8 8.2 6.2 3.3 6.2-3.3"/><path d="m1.8 11 6.2 3.3 6.2-3.3" opacity=".55"/>',
    file: '<path d="M4 1.8h5.2L12.5 5v9.2H4z"/><path d="M9 1.8V5.2h3.5"/>',
    mic: '<rect x="5.8" y="1.8" width="4.4" height="7.6" rx="2.2"/><path d="M3.4 7.6a4.6 4.6 0 0 0 9.2 0M8 12.2v2.2"/>',
    link: '<path d="M9.2 3H13v3.8M13 3 7.6 8.4M11.2 9.4v2.9a.8.8 0 0 1-.8.8H3.8a.8.8 0 0 1-.8-.8V5.6a.8.8 0 0 1 .8-.8h2.9"/>',
    check: '<path d="M3 8.5 L6.5 12 L13 4.5"/>',
    eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
    head: '<path d="M3 11V8a5 5 0 0 1 10 0v3"/><path d="M3 9.6h1.6V13H3.9a.9.9 0 0 1-.9-.9zM13 9.6h-1.6V13h.7a.9.9 0 0 0 .9-.9z" fill="currentColor" fill-opacity=".35"/>',
    vol: '<path d="M2.5 6.3h2.2L8 3.6v8.8L4.7 9.7H2.5z"/><path d="M10.4 6a2.8 2.8 0 0 1 0 4M12.2 4.3a5.2 5.2 0 0 1 0 7.4"/>',
    apps: '<rect x="2.5" y="2.5" width="4.4" height="4.4" rx="1"/><rect x="9.1" y="2.5" width="4.4" height="4.4" rx="1"/><rect x="2.5" y="9.1" width="4.4" height="4.4" rx="1"/><rect x="9.1" y="9.1" width="4.4" height="4.4" rx="1"/>',
    copy: '<rect x="5.2" y="5.2" width="8.3" height="8.3" rx="1.2"/><path d="M10.8 5.2V3.4a1 1 0 0 0-1-1H3.4a1 1 0 0 0-1 1v6.4a1 1 0 0 0 1 1h1.8"/>',
    me: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3"/>',
    usb: '<rect x="5.3" y="1.7" width="5.4" height="3.7" rx=".5"/><path d="M3.8 5.4h8.4v4.4a3.4 3.4 0 0 1-3.4 3.4H7.2a3.4 3.4 0 0 1-3.4-3.4z"/><path d="M8 13.2v1.4"/>',
    // KScope's own
    radio: '<rect x="4" y="5" width="8" height="9.5" rx="1.3"/><path d="M5.5 5V1.5M6 8h4M6 10.5h4M6 12.8h2"/>',
    range: '<path d="M1.8 8h12.4M1.8 4.8v6.4M14.2 4.8v6.4"/><path d="M4.5 8 6 5.2 7.5 10l1.6-6 1.4 4" stroke-width="1.2"/>',
    bars: '<path d="M3 14V9.5M6.3 14V5M9.7 14V7.5M13 14V3"/>',
    thr: '<path d="M1.5 8.5h13" stroke-dasharray="2.2 1.6"/><path d="M2.5 13.5h2.2l1.5-9 1.6 6 1.5-3 1.3 6H13.5"/>',
    fm: '<rect x="2" y="5.5" width="12" height="8" rx="1.5"/><path d="m4.5 3.2 6.5 2.3"/><circle cx="10.4" cy="9.5" r="1.8"/><path d="M4.5 8.5h2.4M4.5 10.5h2.4"/>',
    keys: '<rect x="1.5" y="4.3" width="13" height="7.4" rx="1.2"/><path d="M4 6.9h.01M6.5 6.9h.01M9 6.9h.01M11.5 6.9h.01M5 9.3h6"/>',
    help: '<circle cx="8" cy="8" r="6"/><path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1v.4"/><path d="M8 11.6v.1"/>'
  };
  const NS = 'http://www.w3.org/2000/svg';
  function h(tag, attrs, ...kids) {
    const [name, ...cls] = tag.split('.'),
      e = document.createElement(name);
    if (cls.length) e.className = cls.join(' ');
    if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) {
      kids.unshift(attrs);
      attrs = null;
    }
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'data') Object.assign(e.dataset, v);
      else e.setAttribute(k, v);
    }
    const add = (k) => {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) k.forEach(add);
      else e.append(k instanceof Node ? k : String(k));
    };
    kids.forEach(add);
    return e;
  }
  function icon(name, mine) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('aria-hidden', 'true');
    if (name && name.startsWith('my:') && mine && mine[name.slice(3)]) {
      // one of the app's own: filled
      const d = mine[name.slice(3)],
        p = document.createElementNS(NS, 'path');
      s.setAttribute('class', 'kg-fi');
      if (Array.isArray(d)) {
        s.setAttribute('viewBox', `${d[0]} ${d[1]} ${d[2]} ${d[2]}`);
        p.setAttribute('d', d[3]);
      } else {
        s.setAttribute('viewBox', '0 0 16 16');
        p.setAttribute('d', d);
      }
      s.append(p);
      return s;
    }
    s.setAttribute('class', 'kg-ic');
    s.setAttribute('viewBox', '0 0 16 16');
    s.innerHTML = ICONS[name] || ICONS.note;
    return s;
  }
  const WORDS = { find: 'Find in the guide', close: 'Close', nothing: 'Nothing about "%s".', subjects: 'Subjects' };

  function picture(shapes) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('viewBox', '0 0 300 40');
    s.innerHTML = shapes || '';
    return s;
  }
  function open(o) {
    const W = Object.assign({}, WORDS, o.words);
    const own = typeof o.subjects === 'function' ? o.subjects() : o.subjects;
    const G = [...(own || []), ...(o.general || [])].filter(Boolean);
    if (!G.length) return null;
    const get = () => {
      try {
        return o.remember && localStorage.getItem(o.remember);
      } catch (e) {
        return null;
      }
    };
    const put = (id) => {
      try {
        if (o.remember) localStorage.setItem(o.remember, id);
      } catch (e) {
        /* a private window */
      }
    };
    const back = h('div.kg-back'),
      art = h('article'),
      nav = h('nav', { 'aria-label': W.subjects });
    const find = h('input.kg-find', { type: 'search', placeholder: W.find, spellcheck: 'false', autocomplete: 'off', 'aria-label': W.find });
    const block = ([k, x]) =>
      k === 'h'
        ? h('h5', x)
        : k === 'note'
          ? h('div.kg-note', x)
          : k === 'steps'
            ? h('ol.kg-steps', ...x.map((t) => h('li', t)))
            : k === 'dl'
              ? h('dl.kg-dl', ...x.flatMap(([a, c]) => [h('dt', a), h('dd', c)]))
              : k === 'pics'
                ? h('div.kg-pics', ...x.flatMap(([n, a, c]) => [picture((o.pics || {})[n]), h('p', h('b', a), ' ' + c)]))
                : h('p', x);
    const text = (b) => (b[0] === 'pics' ? b[1].map((r) => r.slice(1)) : [].concat(b[1])).flat().join(' ');
    let cur = o.at || get() || G[0].id;
    const show = () => {
      const q = find.value.trim().toLowerCase();
      if (q) {
        // every block that says it, under its subject's name
        const hits = G.map((g) => [g, g.blocks.filter((b) => text(b).toLowerCase().includes(q) || g.title.toLowerCase().includes(q))]).filter(
          ([, b]) => b.length
        );
        for (const b of nav.children)
          b.classList.toggle(
            'on',
            hits.some(([g]) => g.id === b.dataset.id)
          );
        art.replaceChildren(
          ...(hits.length
            ? hits.flatMap(([g, bs]) => [
                h(
                  'h4',
                  h(
                    'a',
                    {
                      href: '#',
                      onclick: (e) => {
                        e.preventDefault();
                        find.value = '';
                        cur = g.id;
                        show();
                      }
                    },
                    g.title
                  )
                ),
                ...bs.map(block)
              ])
            : [h('p.kg-none', W.nothing.replace('%s', find.value.trim()))])
        );
      } else {
        const g = G.find((x) => x.id === cur) || G[0];
        for (const b of nav.children) {
          const on = b.dataset.id === g.id;
          b.classList.toggle('on', on);
          if (on) b.setAttribute('aria-current', 'true');
          else b.removeAttribute('aria-current');
        }
        art.replaceChildren(h('h4', g.title), ...g.blocks.map(block));
        put(g.id);
        const on = nav.querySelector('.on');
        if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); // (the chip in sight, on a phone)
      }
      art.scrollTop = 0;
    };
    nav.append(
      ...G.map((g) =>
        h(
          'button',
          {
            type: 'button',
            data: { id: g.id },
            onclick: () => {
              find.value = '';
              cur = g.id;
              show();
            }
          },
          icon(g.icon, o.icons),
          h('span', g.title)
        )
      )
    );
    find.addEventListener('input', show);
    const close = () => {
      back.remove();
      document.removeEventListener('keydown', key, true);
      if (o.onclose) o.onclose();
    };
    const key = (e) => {
      // Esc: the topmost window only
      if (e.key !== 'Escape') return;
      const all = document.querySelectorAll('.kg-back');
      if (all[all.length - 1] !== back) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      close();
    };
    back.append(
      h(
        'div.kg-dlg',
        { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || 'Guide' },
        h(
          'div.kg-head',
          h('b', o.title || 'Guide'),
          o.sub ? h('small', o.sub) : null,
          find,
          h('button.kg-x', { type: 'button', title: W.close, 'aria-label': W.close, onclick: close }, icon('x'))
        ),
        h('div.kg-body', nav, art)
      )
    );
    back.addEventListener('mousedown', (e) => {
      if (e.target === back) close();
    });
    document.addEventListener('keydown', key, true);
    document.body.append(back);
    show();
    return {
      close,
      show: (id) => {
        find.value = '';
        cur = id;
        show();
      }
    };
  }
  // a round button with the book, for a top bar: it opens the guide (o as for open())
  const button = (o, title) =>
    h(
      'button.kg-book',
      { type: 'button', title: title || o.title || 'Guide', 'aria-label': title || o.title || 'Guide', onclick: () => open(o) },
      icon('book')
    );
  root.KGuide = { open, button, icon, ICONS };
})(typeof window !== 'undefined' ? window : globalThis);
