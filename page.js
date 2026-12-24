/* Pui Corjeuți: one state (the picked weight) drives the chick on the lawn, the price, the photo and the order. */
{
  const $ = (id) => document.getElementById(id), root = document.documentElement, send = $('order').querySelector('[type=submit]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MON = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  /* open: the month in which sign-up opens; dates: about when the chicks can be taken [day, month] or [first day, month, last day]; when there are several, the client picks one.
     When a date fills up, a fourth word goes to it: [7, 3, 10, 'refuzuri'] writes people down in case someone gives up, [7, 3, 10, 'plin'] takes no more orders */
  const W = [
    { id: '500', name: '500-600g', lei: 46, open: 1, dates: [[7, 3, 10], [7, 4, 10], [7, 5, 10]], img: 'doi-pui', at: '50% 70%', alt: 'Doi pui galbeni pe pământ, în lumina soarelui', why: 'Au trecut de primele săptămâni, cele mai riscante. Cresc la voi, așa că știți ce au mâncat.' },
    { id: '1kg', name: '1kg', lei: 50, open: 3, dates: [[1, 7]], img: 'pui-pene', at: '50% 28%', alt: 'Pui de carne cu primele pene albe, pe rumeguș', why: 'O parte din creștere a <span class="nb">făcut-o</span> la noi, deci cer mai puțină hrană. Suportă frigul și vremea schimbătoare.' },
    { id: '2kg', name: '2kg+', lei: 100, open: 5, dates: [[30, 9]], img: 'pui-paie', at: '50% 16%', alt: 'Un pui mai mare, în picioare pe paie', why: 'Sunt gata aproape imediat. Nu trebuie coteț pregătit și nici hrană pentru săptămâni.' }
  ];

  /* ------------------------------------------------ nothing pops: helpers for everything that arrives, changes or leaves */
  /* root: document, so the margins also count when the page sits inside a frame */
  const watch = (els, fn, o) => { const cb = (es) => es.forEach((e) => fn(e, io)); let io; try { io = new IntersectionObserver(cb, { root: document, ...o }); } catch (e) { io = new IntersectionObserver(cb, o); } els.forEach((el) => io.observe(el)); return io; };
  const drawn = (el) => Promise.all([...(el.matches('img') ? [el] : el.querySelectorAll('img'))].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
  /* words arrive softly and always whole, close behind one another, so a fast reader never waits; afterwards the text is plain again */
  const TEXT = 'h1, h2, h3, p, .price b, .t', LINE = TEXT + ', .btn, ol > li';
  const plain = (els) => els.forEach((s) => { const p = s.parentNode; if (p) { s.replaceWith(s.textContent); p.normalize(); } });
  function arrive(el, late = 0, step = 50) {
    if (reduce || !el.animate) return; plain([...el.querySelectorAll('.w')]);
    const all = [], runs = [], live = el.closest('[aria-live]'); live?.setAttribute('aria-busy', 'true');
    [el, ...el.querySelectorAll(LINE)].filter((t) => t.matches(LINE) && !t.closest('form, [hidden]')).forEach((t, k) => {
      const at = late + Math.min(k, 5) * 75, time = { duration: 760, easing: 'ease', fill: 'backwards' };
      /* a button and the number of a step come whole, in their turn */
      if (!t.matches(TEXT)) { t.animate([{ opacity: 0 }, { opacity: 1 }], { ...time, delay: at, ...(t.matches('li') && { pseudoElement: '::before' }) }); return; }
      const walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), nodes = [], own = []; while (walk.nextNode()) if (walk.currentNode.data.trim() && !walk.currentNode.parentElement.closest('.btn, .w')) nodes.push(walk.currentNode);
      nodes.forEach((n) => { const f = document.createDocumentFragment(); n.data.split(/(\s+)/).filter(Boolean).forEach((x) => { if (!x.trim()) { f.append(x); return; } const s = document.createElement('span'); s.className = 'w'; s.textContent = x; f.append(s); own.push(s); }); n.replaceWith(f); });
      const gap = Math.min(step, 380 / own.length); all.push(...own);
      own.forEach((s, i) => runs.push(s.animate([{ opacity: 0, transform: 'translateY(min(.3em, 12px))' }, { opacity: 1, transform: 'none' }], { ...time, delay: at + i * gap }).finished));
    });
    Promise.allSettled(runs).then(() => { plain(all); live?.removeAttribute('aria-busy'); });
  }
  const jobs = new Map();
  function swap(el, write, text) { /* old words fade out together, new ones fade in; running text comes word by word */
    if (reduce || !met || !el.animate) { write(); return; }
    if (jobs.has(el)) { jobs.set(el, write); return; } jobs.set(el, write);
    const out = el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: text ? 180 : 120, easing: 'ease', fill: 'forwards' });
    out.finished.then(() => { jobs.get(el)(); jobs.delete(el); if (text) arrive(el); else el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease' }); out.cancel(); });
  }
  const turn = (fn) => { if (reduce || !document.startViewTransition) fn(); else document.startViewTransition(fn); };
  let met = false;

  /* ------------------------------------------------ the date in Chișinău */
  const now = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Chisinau', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).forEach((p) => { now[p.type] = +p.value; });
  const pad = (n) => String(n).padStart(2, '0');
  const zile = (n) => n === 1 ? 'o zi' : n + (n % 100 >= 1 && n % 100 <= 19 ? ' zile' : ' de zile');
  const isOpen = (m) => now.month >= m && now.month <= 10;
  function signup(m) {
    if (isOpen(m)) return 'Înscrierile sunt deschise acum, până în octombrie.';
    return 'Înscrierile încep pe 1 ' + MON[m - 1] + ', ' + until(m) + '.';
  }
  function until(m) { const y = now.month < m ? now.year : now.year + 1; return 'peste ' + zile(Math.round((Date.UTC(y, m - 1, 1) - Date.UTC(now.year, now.month - 1, now.day)) / 864e5)); }

  /* ------------------------------------------------ what is drawn from the list */
  const radios = (g) => W.map((w, i) => `<label><input type="radio" name="${g}" id="${g}-${w.id}" value="${i}"${i ? '' : ' checked'}><span>${w.name}<small>${w.lei} lei</small></span></label>`).join('');
  $('pick-hero').innerHTML = radios('hero'); $('pick-order').innerHTML = radios('com');
  $('wide').innerHTML = W.map((w, i) => `<img src="img/${w.img}.webp" style="object-position:${w.at}" alt="${w.alt}"${i ? ' aria-hidden="true"' : ' class="on"'} loading="lazy">`).join('');
  $('fast').innerHTML = [10, 25, 50, 100].map((n) => `<button class="soft-btn" type="button" data-n="${n}" aria-label="${n} pui">${n}</button>`).join('');
  $('telefoane').innerHTML = [['Administrator', '069 132 335', '37369132335', 1], ['Suport', '069 045 002', '37369045002', 1], ['Suport', '069 026 436', '37369026436', 1], ['Număr fix', '0247 57 166', '37324757166', 0]].map(([r, n, t, m]) => `<li><span>${r}</span><a class="no" href="tel:+${t}">${n}</a>${m ? `<span class="on"><a href="viber://chat?number=%2B${t}">Viber</a><a href="https://wa.me/${t}" target="_blank" rel="noopener">WhatsApp</a></span>` : ''}</li>`).join('');
  $('sleepers').innerHTML = [0, 1, 2, 0, 1, 2, 1].map((k) => `<img src="img/doarme-${k}.webp" alt="" loading="lazy" width="400" height="440">`).join('');

  /* ------------------------------------------------ the year: a bed of grass stands in the months when sign-up is open */
  {
    const day = new Date(Date.UTC(now.year, now.month, 0)).getUTCDate(), at = ((now.month - 1) + (now.day - 0.5) / day) / 12;
    const bed = (t, p, a, b, inside) => `<div class="bed"><div class="soft"><h3>${t}</h3><p>${p}</p></div><div class="track"><div class="up turf" style="--a:${a - 1};--b:${b}">${inside}</div></div></div>`;
    $('beds').innerHTML = `<div class="months" aria-hidden="true">${MON.map((m) => `<span>${m.slice(0, 3)}</span>`).join('')}</div>`
      + W.map((x, i) => bed(x.name, signup(x.open), x.open, 10, `<img src="img/pui-${i}2.webp" alt="" style="width:${[62, 72, 84][i]}px" width="340" height="400">`)).join('')
      + `<div class="today${at < 0.5 ? ' lft' : ''}" style="--t:${at}"><b>azi, ${now.day} ${MON[now.month - 1]}</b></div>`
      /* the same year standing up, for phones: every month has its full name and its own line */
      + `<div class="cal" aria-hidden="true">${W.map((x, i) => `<b class="wt" style="grid-column:${i + 2}">${x.name}</b>`).join('')}${MON.map((m, i) => `<span style="grid-row:${i + 3}">${m}</span>`).join('')}`
      + W.map((x, i) => `<div class="col turf" style="grid-column:${i + 2};grid-row:${x.open + 2} / 13"><img src="img/pui-${i}2.webp" alt="" style="width:${[40, 46, 54][i]}px" width="340" height="400"></div>`).join('')
      + `<div class="now" style="grid-row:${now.month + 2}"><b>azi, ${now.day} ${MON[now.month - 1]}</b></div></div>`;
  }

  /* ------------------------------------------------ the picked weight */
  let w = 0, day = 0, scene = null;
  const q = $('q');
  /* one wide photo: the new one fades in over the old one; a quick second choice waits its turn */
  const faces = [...$('wide').children]; let face = 0, turning = false;
  function look() {
    if (turning || face === w) return;
    faces[face].classList.remove('on'); faces[face].setAttribute('aria-hidden', 'true'); face = w; faces[w].classList.add('on'); faces[w].removeAttribute('aria-hidden');
    if (!reduce) { turning = true; setTimeout(() => { turning = false; look(); }, 640); }
  }
  function pick(i, quiet) {
    const changed = i !== w; w = i;
    ['pick-hero', 'pick-order'].forEach((g) => $(g).style.setProperty('--i', i));
    $('hero-' + W[i].id).checked = $('com-' + W[i].id).checked = true;
    const write = () => { $('hp').textContent = W[w].lei; $('hu').innerHTML = `un pui de <span class="nb">${W[w].name}</span>`; $('hs').textContent = signup(W[w].open); }, about = () => { $('wn').textContent = W[w].name; $('wt').innerHTML = W[w].why; };
    if (changed && !quiet) { swap($('price'), write, true); swap($('why'), about, true); look(); if (scene) scene.weigh(i); } else if (!changed) { write(); about(); }
    if (changed) { dates(); room(); }
    total();
  }
  document.addEventListener('change', (e) => { if (e.target.name === 'hero' || e.target.name === 'com') pick(+e.target.value); if (e.target.name === 'zi') { day = +e.target.value; $('d').firstChild.style.setProperty('--i', day); room(); } });
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-pick]'); if (a) pick(+a.dataset.pick); });

  /* ------------------------------------------------ the lawn: every chick you ask for stands on it, first in the crate, then around it */
  const spots = (() => {
    const o = [], small = innerWidth < 701, j = (a, b) => (((a * 37 + b * 53) % 23) / 23 - 0.5), L = small ? 3 : -13, R = small ? 97 : 107;
    [[56.5, 5, 13], [51.5, 6, 11.2]].forEach(([b, n, st], r) => { for (let c = 0; c < n; c++) o.push({ to: 'inbox', l: 50 + (c - (n - 1) / 2) * st + j(c, r) * 2, b: b + j(r, c) * 3, s: 17.5, z: r, d: Math.abs(c - n / 2) + (1 - r) * 0.5 }); });
    const rows = small ? [[50, 0.52], [45, 0.58], [40, 0.65], [34, 0.74], [28, 0.84], [17, 1], [10, 1.08], [2, 1.16]] : [[66, 0.5], [59, 0.56], [51, 0.63], [43, 0.72], [34, 0.82], [18, 1], [9, 1.1], [0, 1.2]];
    rows.forEach(([b, k], r) => { const front = b < 26, step = (small ? 5.5 : 7.2) * (0.62 + k * 0.42); let c = 0; for (let l = L + (r % 2) * step / 2; l < R; l += step, c++) { if (!front && l > 19 && l < 85) continue; o.push({ to: front ? 'before' : 'behind', l: l + j(c, r) * step * 0.42, b: b + j(r, c) * 4, s: (small ? 12.5 : 10.6) * k, z: Math.round(100 - b), d: 20 + Math.abs(l - 52) * (front ? 0.95 : 0.8) + (front ? 26 - b * 0.6 : (b - 34) * 0.5) + j(c, r + 5) * 9 }); } });
    return o.sort((a, b) => a.d - b.d);
  })(), GROW = [1, 1.16, 1.36], homes = ['inbox', 'behind', 'before'];
  let lots = null, live = [], kind = -1;
  const leave = (el) => { el.classList.add('out'); setTimeout(() => el.remove(), reduce ? 0 : 360); };
  function fill(n) {
    n = Math.min(n, spots.length);
    if (kind !== w) { if (lots) homes.forEach((h) => leave(lots[h])); lots = {}; homes.forEach((h) => { lots[h] = document.createElement('div'); lots[h].className = 'lot'; $(h).append(lots[h]); }); live = []; kind = w; }
    while (live.length > n) leave(live.pop());
    const had = live.length;
    for (let i = had; i < n; i++) {
      const p = spots[i], im = new Image(); im.src = `img/pui-${w}${(i * 7 + (i >> 2)) % 4}.webp`; im.alt = ''; im.style.cssText = `--l:${p.l.toFixed(1)}%;--b:${p.b.toFixed(1)}%;--s:${(p.s * GROW[w]).toFixed(1)}%;--d:${Math.min(900, (i - had) * 18)}ms;z-index:${p.z}`;
      lots[p.to].append(im); live.push(im); im.decode().catch(() => {}).then(() => { void im.offsetWidth; im.classList.add('in'); });
    }
  }
  const count = () => { const n = Math.floor(+q.value); return n >= 1 ? n : 0; };
  const lei = (n) => n.toLocaleString('ro-RO', { maximumFractionDigits: 2 }) + ' lei';
  const pui = (n) => n === 1 ? 'un pui' : n + (n % 100 >= 1 && n % 100 <= 19 ? ' pui' : ' de pui');
  let last = '';
  function total() {
    const n = count(), txt = n ? lei(n * W[w].lei) : W[w].lei + ' lei', calc = n ? pui(n) + ' × ' + W[w].lei + ' lei' + (w === 2 ? '. Avans 10%: ' + lei(n * 10) : '') : 'pentru un pui. Scrieți câți vreți.';
    if (txt + calc !== last) { last = txt + calc; swap($('label'), () => { $('tot').textContent = txt; $('calc').textContent = calc; }); }
    fill(n);
  }
  q.addEventListener('input', total);
  const setN = (n) => { q.value = Math.max(1, n); q.dispatchEvent(new Event('input', { bubbles: true })); };
  $('less').onclick = () => setN(count() - 1); $('more').onclick = () => setN(count() + 1);
  $('fast').onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) setN(+b.dataset.n); };

  /* ------------------------------------------------ the order form */
  const phone = (s) => { s = s.trim(); if (/[^\d\s+()\-.]/.test(s)) return false; let n = s.replace(/\D/g, ''); if (/^(\+|00)/.test(s)) { n = n.replace(/^00/, ''); return /^373\d{8}$/.test(n); } return /^373\d{8}$/.test(n) || /^0\d{8}$/.test(n); };
  const rules = { q: () => count() > 0, loc: () => $('loc').value.trim(), nume: () => $('nume').value.trim(), tel: () => phone($('tel').value) };
  const mark = (k) => { const ok = !!rules[k](); $(k + '-e').classList.toggle('on', !ok); $(k).setAttribute('aria-invalid', String(!ok)); if (ok) $(k).removeAttribute('aria-describedby'); else $(k).setAttribute('aria-describedby', k + '-e'); return ok; };
  /* the dates still ahead for the chosen weight; once all have passed, the farm says the day on the phone */
  const year = now.month > 10 ? now.year + 1 : now.year;
  const dm = ([d, m, z]) => (z ? d + '-' + z : d) + ' ' + MON[m - 1], code = (d, m) => `${pad(d)}.${pad(m)}.${year}`;
  const days = () => W[w].dates.filter(([d, m, z]) => year > now.year || now.month * 100 + now.day <= m * 100 + (z || d)).map((x) => ({ short: dm(x), long: dm(x) + ' ' + year, code: code(x[0], x[1]) + (x[2] ? ' - ' + code(x[2], x[1]) : ''), full: x[3] === 'plin' ? 2 : x[3] === 'refuzuri' ? 1 : 0 }));
  const ready = () => days()[day] || null;
  let busy = false;
  /* what the form says about the chosen weight and date, and whether the order can be sent */
  function room() {
    const l = days(), r = ready(), shut = !isOpen(W[w].open), k = shut || !r ? 0 : r.full;
    if (shut) $('w-n').firstChild.textContent = `Înscrierile la ${W[w].name} încep pe 1 ${MON[W[w].open - 1]}, ${until(W[w].open)}. Până atunci comanda nu se poate trimite.`;
    if (k) $('d-n').firstChild.textContent = k === 1 ? `Puii pentru ${r.short} s-au terminat, dar vă putem înscrie din refuzuri: când cineva renunță, vă sunăm.` : `Puii pentru ${r.short} s-au terminat, și cei din refuzuri. ${l.length > 1 ? 'Alegeți altă dată sau sunați' : 'Sunați'} la 069 132 335.`;
    $('w-n').classList.toggle('on', shut); $('d-n').classList.toggle('on', k > 0); $('d').querySelectorAll('small').forEach((s, i) => { s.textContent = shut ? '' : ['', 'din refuzuri', 'terminați'][l[i] ? l[i].full : 0]; });
    send.disabled = shut || k === 2 || busy; send.textContent = shut ? 'Înscrierile încep pe 1 ' + MON[W[w].open - 1] : ['Trimite comanda', 'Înscrie-mă din refuzuri', 'Puii s-au terminat'][k];
    return k;
  }
  function dates() {
    day = Math.max(0, days().findIndex((r) => r.full < 2));
    swap($('d'), () => { const l = days(); $('d').innerHTML = l.length > 1 ? `<div class="trio dates" role="radiogroup" aria-labelledby="d-l" style="--n:${l.length};--i:${day}">${l.map((r, i) => `<label><input type="radio" name="zi" value="${i}"${i === day ? ' checked' : ''}><span><b>${r.short.replace(/^\S+/, '<i>$&</i>')}</b><small></small></span></label>`).join('')}</div>` : `<output class="when" aria-labelledby="d-l">${l.length ? l[0].short : 'Vă spunem la telefon'}</output>`; room(); });
  }
  $('order').addEventListener('input', (e) => { if (rules[e.target.id] && e.target.getAttribute('aria-invalid') === 'true') mark(e.target.id); });
  /* the order goes to the farm's Google form "Comenzi pui"; each entry number is one of its questions. The date goes next to the weight, "500-600g, 07.03.2027 - 10.03.2027"; the column "Data" of the table takes it from there */
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSe40QRbKwyclLM1Q36gdPV2orK3nT6Qc-xIhICv6gp4gBkfmQ/formResponse';
  const deliver = (n, r) => fetch(FORM, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ 'entry.2090575500': $('nume').value.trim(), 'entry.1760751672': $('tel').value.trim(), 'entry.882310339': $('loc').value.trim(), 'entry.2124864754': W[w].name + (r ? ', ' + r.code : ''), 'entry.578841771': n }) });
  $('order').addEventListener('submit', async (e) => {
    e.preventDefault(); if (send.disabled || busy) return; const bad = Object.keys(rules).filter((k) => !mark(k));
    swap($('st'), () => { $('st').textContent = bad.length ? (bad.length === 1 ? 'Un câmp de completat.' : bad.length + ' câmpuri de completat.') : ''; });
    if (bad.length) { $(bad[0]).focus(); return; }
    const n = count(), s = n * W[w].lei, r = ready(), late = room();
    $('done-h').textContent = late ? 'V-am înscris din refuzuri' : 'Comanda a fost trimisă'; $('done-p').textContent = late ? 'Dacă cineva renunță la pui, vă sunăm. Până atunci nu veniți după ei.' : 'Vă sunăm ca să vă spunem când să veniți. Vânzări de la 7:00 la 19:00.';
    $('sum').textContent = `${$('nume').value.trim()}: ${pui(n)} de ${W[w].name}, ${lei(s)}, ${r ? 'aproximativ pe ' + r.long : 'ziua v-o spunem la telefon'}. Telefon ${$('tel').value.trim()}, ${$('loc').value.trim()}.`;
    $('av').hidden = w !== 2 || late > 0; $('av').textContent = 'Avans de plătit: ' + lei(s / 10) + ' (10%).';
    busy = send.disabled = true; swap($('st'), () => { $('st').textContent = 'Se trimite…'; });
    try { await deliver(n, r); } catch (err) { swap($('st'), () => { $('st').textContent = 'Comanda nu s-a trimis. Verificați internetul și încercați din nou, sau sunați la 069 132 335.'; }); return; } finally { busy = false; room(); }
    swap($('st'), () => { $('st').textContent = ''; }); turn(() => { $('order').hidden = true; $('done').hidden = false; $('done').focus({ preventScroll: true }); $('done').scrollIntoView({ block: 'nearest', behavior: 'instant' }); });
  });
  $('again').onclick = () => turn(() => { $('done').hidden = true; $('order').hidden = false; q.focus({ preventScroll: true }); $('comanda').scrollIntoView({ behavior: 'instant' }); });

  /* ------------------------------------------------ feed */
  const MIX = [['Porumb', 58, 'corn'], ['Grâu', 15, 'wheat'], ['Șrot de soia', 15, 'soy'], ['Macuc', 6, 'cake'], ['Făină de pește', 2, 'fish'], ['Premix', 2, 'mix'], ['Meluză', 2, 'bran']];
  $('layers').innerHTML = MIX.map(([, p, c]) => `<i style="--p:${p};--c:var(--${c})"></i>`).join('');
  $('parts').innerHTML = MIX.map(([n, , c]) => `<li><i style="--c:var(--${c})"></i>${n}<b></b></li>`).join('');
  const amounts = [...$('parts').querySelectorAll('b')];
  function feed() { const k = +$('kg').value; $('kgv').textContent = k; amounts.forEach((b, i) => { b.textContent = (k * MIX[i][1] / 100).toLocaleString('ro-RO', { maximumFractionDigits: 1 }) + ' kg'; }); }
  $('kg').addEventListener('input', feed); feed();

  /* ------------------------------------------------ arrivals: the words of a block one close behind the other, a picture only when it is fully loaded */
  if (reduce || !('IntersectionObserver' in window)) root.classList.add('show');
  else {
    const seen = (then) => (e, io) => { if (e.isIntersecting) { io.unobserve(e.target); then(e.target); } }, show = (el) => el.classList.add('in');
    watch(document.querySelectorAll('.soft'), seen((el) => { arrive(el); show(el); }));
    watch(document.querySelectorAll('.pic, .brood'), seen((el) => drawn(el).then(() => show(el))));
    watch([$('beds')], seen((el) => drawn(el).then(() => show(el))), { threshold: 0.3 });
  }

  /* ------------------------------------------------ the opening: the film alone for a moment, then the words over it */
  const film = $('film'), pause = $('pause'), still = $('still'); let stopped = reduce, opened; const opening = new Promise((r) => { opened = r; });
  still.decode().catch(() => {}).then(() => still.classList.add('in')); film.addEventListener('playing', () => film.classList.add('in'));
  function meet() {
    if (met) return; met = true; document.querySelectorAll('.words').forEach((e) => arrive(e, 120, 90)); root.classList.add('met'); setTimeout(opened, 900);
    /* the rest of the pictures come in quietly, long before anyone scrolls to them */
    setTimeout(() => { document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }); for (let g = 0; g < 3; g++) for (let p = 0; p < 4; p++) new Image().src = `img/pui-${g}${p}.webp`; }, 1200);
  }
  if (reduce) { film.autoplay = false; film.pause(); }
  if (reduce || (location.hash && location.hash !== '#sus')) meet();
  else {
    try { history.scrollRestoration = 'manual'; } catch (e) {} scrollTo(0, 0);
    setTimeout(meet, 1500); ['pointerdown', 'wheel', 'keydown', 'touchmove'].forEach((t) => addEventListener(t, meet, { once: true, passive: true }));
  }
  const say = () => { pause.textContent = film.paused ? 'Pornește filmul' : 'Oprește filmul'; };
  film.addEventListener('play', say); film.addEventListener('pause', say);
  watch([film], (e) => { if (e.isIntersecting && !stopped) film.play().catch(say); else film.pause(); }, { threshold: 0.05 });
  pause.onclick = () => { stopped = !film.paused; if (stopped) film.pause(); else film.play().catch(say); }; say();

  /* ------------------------------------------------ the living lawn (the still picture stays if it cannot load) */
  const load3d = async () => {
    if (reduce) return; await opening; /* the heavy work waits until the first words have settled */
    let T; for (const u of ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', 'https://unpkg.com/three@0.170.0/build/three.module.js']) { try { T = await import(u); break; } catch (e) {} }
    if (!T) return;
    try { scene = Pajiste(T).stage($('live3d'), { start: w, hit: $('yard'), ready: (ms) => { $('live3d').dataset.ms = Math.round(ms); $('live3d').classList.add('live'); } }); } catch (e) { $('live3d').querySelector('canvas')?.remove(); }
  };
  watch([$('yard')], (e, io) => { if (e.isIntersecting) { io.disconnect(); load3d(); } }, { rootMargin: '1200px 0px' });

  /* ------------------------------------------------ menu, chat button, phone bar */
  const sheet = $('sheet'), burger = $('burger'), bar = $('bar');
  const rest = [...document.body.children].filter((e) => e !== sheet && e.tagName !== 'SCRIPT');
  const menu = (open) => { sheet.hidden = !open; rest.forEach((e) => { e.inert = open; }); root.style.overflowY = open ? 'hidden' : ''; burger.setAttribute('aria-expanded', String(open)); };
  const shut = (back) => { if (sheet.hidden) return; menu(false); if (back) burger.focus({ preventScroll: true }); };
  burger.onclick = () => { menu(true); $('sheet-x').focus({ preventScroll: true }); }; $('sheet-x').onclick = () => shut(true); matchMedia('(min-width: 901px)').addEventListener('change', () => shut());
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') { shut(true); close(); } });
  let past = false, atOrder = false, atPick = false, atAsk = false; const bars = () => { const on = past && !atOrder && !atPick && $('chat').hidden; bar.classList.toggle('up', on); $('fab').classList.toggle('up', on && !atAsk); };
  watch([$('film-top')], (e) => { past = !e.isIntersecting; bars(); }, { rootMargin: '-70px 0px 0px' });
  watch([$('comanda')], (e) => { atOrder = e.isIntersecting; bars(); }, { rootMargin: '-15% 0px -15% 0px' });
  watch([$('intrebari')], (e) => { atAsk = e.isIntersecting; bars(); }, { rootMargin: '-40% 0px -20% 0px' });
  watch([$('pui')], (e) => { atPick = e.isIntersecting; bars(); }, { rootMargin: '0px 0px -10% 0px' });

  /* ------------------------------------------------ chat with ready answers */
  const FAQ = [
    ['Cât costă puii?', 'pret cost lei tarif', 'Prețuri pentru puii Hubbard vii:\n500-600g: 46 lei bucata\n1kg: 50 lei bucata\n2kg+: 100 lei bucata\n\nDe exemplu, 10 pui de 1kg costă 500 lei. Pentru 2kg+ se plătește un avans de 10%.'],
    ['Ce program aveți?', 'program orar ora deschis veni', 'Vânzările sunt de la 7:00 la 19:00, în zilele stabilite (nu în fiecare zi), din martie până în octombrie. După comandă vă sunăm noi ca să vă spunem când să veniți.'],
    ['Unde vă aflați?', 'unde locatie adresa harta drum corjeuti', 'Ferma e în Corjeuți, raionul Briceni. Linkul spre hartă e mai jos pe pagină, la Contact. Dacă nu găsiți drumul, sunați la 069 132 335.'],
    ['Când mă pot înscrie?', 'inscri sezon martie limitat anul data gata', 'Puii sunt limitați, înscrieți-vă din timp:\n500-600g: după Anul Nou\n1kg: din martie\n2kg+: din mai\n\nData aproximativă când îi luați:\n' + W.map((x) => `${x.name}: ${x.dates.map(dm).join(', ').replace(/, ([^,]*)$/, ' sau $1')}`).join('\n') + '\n\nZiua exactă v-o spunem la telefon.'],
    ['Trebuie avans?', 'avans procent inainte', 'Avans doar pentru 2kg+: 10% din cost. Pentru 10 pui de 2kg+ (1000 lei), avansul e 100 lei. La 500-600g și 1kg plătiți totul la ridicare.'],
    ['Cum se plătește?', 'plat card numerar cash', 'În lei, cu numerar, sau cu cardul.'],
    ['Sunt vaccinați?', 'vaccin boli sanatos bolnav', 'Da. Toți puii sunt vaccinați cu toate vaccinurile, conform vârstei, înainte să fie vânduți.'],
    ['Ce să iau cu mine?', 'aduc iau cutie sac transport lada', 'Luați ceva în care să puneți puii: o cutie, o ladă sau un sac.'],
    ['Cum fac mâncarea?', 'mancare hrana reteta porumb furaj hranesc', 'Rețeta pentru 100 kg:\nPorumb 58 kg\nGrâu 15 kg\nȘrot de soia 15 kg\nMacuc 6 kg\nFăină de pește 2 kg\nPremix 2 kg\nMeluză 2 kg\n\nPentru 50 kg, luați jumătate din fiecare.'],
    ['Cum comand?', 'comand rezerv cumpar vreau', 'Completați formularul „Comandă pui” de pe pagină sau sunați la administrator: 069 132 335.'],
    ['Telefoane', 'telefon contact numar suna viber whatsapp', 'Administrator: 069 132 335\nSuport: 069 045 002\nSuport: 069 026 436\nFix: 0247 57 166']
  ];
  const chat = $('chat'), log = $('log'), wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms)); let from = null, line = Promise.resolve();
  const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* the log follows new lines at a reading pace instead of jumping */
  let goal = 0, moving = false;
  function follow(to) { goal = Math.min(to, log.scrollHeight - log.clientHeight); if (reduce) { log.scrollTop = goal; return; } if (moving) return; moving = true; let y = log.scrollTop, was = performance.now(); (function step(t) { const dt = Math.min(48, Math.max(0, t - was)); was = t; y += (goal - y) * (1 - Math.exp(-dt / 130)); log.scrollTop = y; if (Math.abs(goal - y) > 0.6) requestAnimationFrame(step); else moving = false; })(was); }
  log.addEventListener('wheel', () => { goal = log.scrollTop; }, { passive: true });
  function mine(t) { const p = document.createElement('p'); p.className = 'me new'; p.textContent = t; log.append(p); follow(1e6); }
  /* an answer: someone reads the question, types, then the bubble opens and the answer comes in, word by word */
  async function reply(t, quick) {
    await wait(quick ? 260 : 450); if (quick && asked) return;
    const dots = document.createElement('div'); dots.className = 'typing new'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i><i></i><i></i>'; if (!reduce) { log.append(dots); follow(1e6); }
    await wait(quick ? 800 : Math.min(1900, 800 + t.length * 6));
    const p = document.createElement('p'), s = document.createElement('span'); s.className = 't'; s.textContent = t; p.append(s);
    const a = dots.offsetWidth, b = dots.offsetHeight; if (dots.isConnected) dots.replaceWith(p); else log.append(p);
    if (!reduce) { p.style.setProperty('--cr', Math.max(0, p.offsetWidth - a) + 'px'); p.style.setProperty('--cb', Math.max(0, p.offsetHeight - b) + 'px'); p.classList.add('open'); void p.offsetWidth; arrive(s, 160, 42); p.classList.add('full'); }
    follow(1e6); await wait(700);
  }
  function find(t) { const f = fold(t); let best = null, top = 0; FAQ.forEach((x) => { const s = (fold(x[0]) === f ? 99 : 0) + x[1].split(' ').reduce((a, k) => a + (f.includes(k) ? k.length : 0), 0); if (s > top) { top = s; best = x; } }); return best; }
  /* three questions at a time, and never one that was already answered */
  const told = new Set();
  function offer() { $('chips').classList.remove('busy'); const left = FAQ.filter((x) => !told.has(x)); $('chips').innerHTML = left.slice(0, 3).map((x) => `<button class="say-link" type="button">${x[0]}</button>`).join(''); $('chips').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 0 : 420, easing: 'ease' }); }
  let asked = false;
  function ask(t) {
    t = t.trim(); if (!t) return; asked = true; mine(t); $('chips').classList.add('busy'); const x = find(t); if (x) told.add(x);
    line = line.then(() => reply(x ? x[2] : 'Nu știu răspunsul la această întrebare. Sunați la administrator, 069 132 335, și vă răspundem cu drag.')).then(offer);
  }
  $('chips').onclick = (e) => { const b = e.target.closest('button'); if (b) ask(b.textContent); };
  $('ask').addEventListener('submit', (e) => { e.preventDefault(); ask($('ask-q').value); $('ask-q').value = ''; });
  let greeted = false;
  function close() { if (chat.hidden) return; chat.hidden = true; bars(); from?.focus(); }
  document.querySelectorAll('[data-chat]').forEach((b) => b.addEventListener('click', () => { from = b; chat.hidden = false; bars(); if (!greeted) { greeted = true; line = line.then(() => reply('Bună ziua! Ce vreți să știți despre pui?', true)).then(offer); } $('ask-q').focus({ preventScroll: true }); }));
  $('chat-x').onclick = close;

  pick(0, true); dates(); window.puiReady = true;
}
