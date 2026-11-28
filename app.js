const $ = s => document.querySelector(s)
  , esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;'
}[c]));
let D, cur = 'HTG', R = {
    b: null,
    c: 0,
    p: 0,
    fs: 18,
    pages: []
};
const today = () => new Date().toISOString().slice(0, 10)
  , ok = d => !d || d <= today();
const vis = () => D.books.filter(b => b.visible !== false && ok(b.date) && b.kind !== 'nouvelle');
const visN = () => D.books.filter(b => b.visible !== false && ok(b.date) && b.kind === 'nouvelle');
const shopOpen = () => D.shop.open && ok(D.shop.opensOn);
const price = h => cur == 'HTG' ? h + ' HTG' : (h / D.shop.rates[cur]).toFixed(2) + ' ' + cur;
const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
const fd = d => new Date(d + 'T00:00').toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
const cover = (b, c='') => `<div class="cv ${c}" style="--c:${esc(b.color)}">${b.cover ? `<img src="${esc(b.cover)}" alt="">` : `<b>${esc(b.title)}</b><small>${esc(D.site.penName)}<br>${esc(b.genre)}</small>`}</div>`;
async function load() {
    D = await Store.load();
    render()
}
function render() {
    const s = D.site
      , v = vis();
    document.title = s.title;
    const ad = $('#adm');
    if (ad && CFG.LOCAL) {
        ad.classList.remove('hide');
        ad.onclick = e => {
            e.preventDefault();
            Admin.mount(null, load)
        }
    }
    $('#logo').src = $('#logo2').src = s.logo;
    $('#t1').textContent = s.title;
    $('#t2').textContent = s.tagline;
    $('#h1').textContent = s.heroTitle;
    $('#hp').textContent = s.heroText;
    $('#copy').textContent = '© ' + s.title + '. Tous droits réservés.';
    $('#tilt').innerHTML = v.slice(0, 2).map( (b, i) => cover(b, 't' + i)).join('');
    let n = D.news.map(x => `<p>📢 ${ok(x.date) ? '' : '<b>Bientôt · ' + fd(x.date) + '</b> — '}${esc(x.text)}</p>`);
    D.books.forEach(b => {
        if (b.visible !== false && !ok(b.date))
            n.push(`<p>📚 Nouveau livre « ${esc(b.title)} » disponible le ${fd(b.date)}</p>`);
        else if (b.visible !== false)
            b.chapters.forEach(c => {
                if (!ok(c.date))
                    n.push(`<p>📖 « ${esc(b.title)} » : ${esc(c.title)} disponible le ${fd(c.date)}</p>`)
            }
            )
    }
    );
    $('#news').innerHTML = n.length ? `<div class="news">${n.join('')}</div>` : '';
    $('#grid').innerHTML = v.map(b => `<div class="bk" onclick="detail('${b.id}')">${cover(b)}<h3>${esc(b.title)}</h3><p>${esc(b.genre)}</p></div>`).join('');
    let sh = '<h2>La boutique</h2>';
    if (!shopOpen())
        sh += `<p class="mut">${D.shop.opensOn ? 'La boutique ouvrira le ' + fd(D.shop.opensOn) + '.' : 'La boutique ouvrira bientôt.'}</p>`;
    else
        sh += `<p class="mut">Choisissez un livre, puis envoyez votre commande sur WhatsApp.</p><label>Devise</label><select onchange="cur=this.value;render()">${['HTG', ...Object.keys(D.shop.rates)].map(c => `<option ${c == cur ? 'selected' : ''}>${c}</option>`).join('')}</select><div style="margin-top:14px">` + v.filter(b => b.shop !== false).map(b => `<div class="si">${cover(b)}<div><h3>${esc(b.title)}</h3><p class="mut">${esc(b.genre)}</p><p><b>PDF : ${price(b.pdf)}</b><br><b>Livre papier : ${price(b.paper)}</b></p><button class="btn" onclick="order('${b.id}')">Commander</button></div></div>`).join('') + '</div>';
    $('#shop').innerHTML = sh;
    $('#custom').innerHTML = D.services.custom ? `<h2>Sur commande</h2><p class="mut">Vous voulez un texte écrit rien que pour vous ?</p><div class="row"><button class="btn" onclick="custom('Poème')">Un poème pour moi</button><button class="btn" onclick="custom('Livre')">Un livre pour moi</button></div>` : '';
    $('#author').innerHTML = `<h2>L’auteur</h2><blockquote>« ${esc(s.quote)} »</blockquote><div class="card"><h3>${esc(s.authorName)}</h3><p><i>connu sous le nom de plume <b>${esc(s.penName)}</b></i></p><p><b>${esc(s.roles)}</b></p></div><p>${esc(s.bio)}</p>`;
    $('#links').innerHTML = `<h2>Retrouvez ${esc(s.penName.split(' ')[0])} partout</h2><p style="color:#b9c3e6">Tous mes comptes et mes pages au même endroit.</p>` + D.links.map(l => `<div class="lk"><i>${esc(l.ic)}</i><div><b>${esc(l.name)}</b><small>${esc(l.handle)}</small></div><a href="${esc(l.url)}" target="_blank" rel="noopener">Ouvrir</a></div>`).join('');
    if (window.renderLit)
        renderLit()
}
const M = h => {
    $('#mbox').innerHTML = h + '<button class="btn ghost" onclick="X()">Fermer</button>';
    $('#modal').classList.remove('hide')
}
  , X = () => $('#modal').classList.add('hide');
const go = h => {
    X();
    closeR();
    if (typeof closeTV == 'function')
        closeTV();
    location.hash = h
}
;
const menu = () => M(['#top|Accueil', '#lib|Bibliothèque', '#poems|Poèmes', '#recs|Recueils de poèmes', '#essays|Essais', '#partners|Partenariat', '#shop|Boutique', '#author|L’auteur', '#links|Mes comptes'].map(a => `<button class="btn" onclick="go('${a.split('|')[0]}')">${a.split('|')[1]}</button>`).join(''));
const assistant = () => M(`<h3>Assistant</h3><p>Bonjour ! Que puis-je faire pour vous ?</p><button class="btn" onclick="go('#lib')">Voir les livres</button>${shopOpen() ? `<button class="btn" onclick="go('#shop')">Commander un livre</button>` : ''}${D.services.custom ? `<button class="btn" onclick="custom('Poème')">Demander un poème</button><button class="btn" onclick="custom('Livre')">Demander un livre</button>` : ''}<button class="btn" onclick="wa('Bonjour ! J’ai une question.')">Écrire sur WhatsApp</button>`);
const wa = t => window.open('https://wa.me/' + D.site.orderNumber + '?text=' + encodeURIComponent(t), '_blank');
const sendWA = () => wa($('#om').value);
function msgBox(up) {
    const m = $('#om');
    m.oninput = () => m.dataset.e = 1;
    document.querySelectorAll('.box input,.box select').forEach(e => e.oninput = e.onchange = () => {
        if (!m.dataset.e)
            up()
    }
    );
    up()
}
function detail(id) {
    openItem('book', id)
}
function order(id) {
    const b = D.books.find(x => x.id == id);
    M(`<h3>Commander</h3><p>${esc(b.title)}</p><label>Format</label><select id="of"><option value="PDF">PDF · ${price(b.pdf)}</option><option value="Livre papier">Livre papier · ${price(b.paper)}</option></select><label>Votre nom</label><input id="on" placeholder="Votre nom"><label>Message (vous pouvez le modifier)</label><textarea id="om" rows="6"></textarea><button class="btn" onclick="sendWA()">Envoyer sur WhatsApp</button>`);
    msgBox( () => {
        const f = $('#of').value;
        $('#om').value = fill(D.site.msgOrder, {
            titre: b.title,
            format: f,
            prix: price(f == 'PDF' ? b.pdf : b.paper),
            nom: $('#on').value
        })
    }
    )
}
function custom(t) {
    M(`<h3>Demande sur mesure</h3><label>Je veux</label><select id="ot"><option ${t == 'Poème' ? 'selected' : ''}>Poème</option><option ${t == 'Livre' ? 'selected' : ''}>Livre</option></select><label>Le titre</label><input id="oi" placeholder="Titre souhaité"><label>Comment le voulez-vous ?</label><textarea id="od" rows="3" placeholder="Thème, ton, pour qui, longueur..."></textarea><label>Votre nom</label><input id="on"><label>Message (vous pouvez le modifier)</label><textarea id="om" rows="6"></textarea><button class="btn" onclick="sendWA()">Envoyer sur WhatsApp</button>`);
    msgBox( () => {
        $('#om').value = fill(D.site.msgCustom, {
            type: $('#ot').value,
            titre: $('#oi').value,
            details: $('#od').value,
            nom: $('#on').value
        })
    }
    );
    $('#od').oninput = () => {
        if (!$('#om').dataset.e)
            $('#om').value = fill(D.site.msgCustom, {
                type: $('#ot').value,
                titre: $('#oi').value,
                details: $('#od').value,
                nom: $('#on').value
            })
    }
}
function paginate(ch, fs) {
    const pp = $('#pp');
    pp.style.fontSize = fs + 'px';
    const T = [];
    ch.text.split(/\n+/).map(s => s.trim()).filter(Boolean).forEach( (p, i) => p.split(/\s+/).forEach( (w, j) => T.push([i, w, j == 0])));
    const head = `<h2 class="ct">${esc(ch.title)}</h2><hr>`;
    const render = (a, b, first) => {
        let h = first ? head : ''
          , i = a;
        while (i < b) {
            const p = T[i][0];
            let j = i
              , ws = [];
            while (j < b && T[j][0] == p) {
                ws.push(esc(T[j][1]));
                j++
            }
            h += `<p${i == a && !T[i][2] ? ' class="c"' : ''}>${ws.join(' ')}</p>`;
            i = j
        }
        return h
    }
    ;
    const fits = (a, b, first) => {
        pp.innerHTML = render(a, b, first) + '<span class="pno">0</span>';
        return pp.scrollHeight <= pp.clientHeight
    }
    ;
    const out = [];
    let a = 0;
    while (a < T.length) {
        const first = !out.length;
        let best = a + 1;
        if (fits(a, T.length, first))
            best = T.length;
        else {
            let lo = a + 1
              , hi = T.length - 1;
            while (lo <= hi) {
                const m = (lo + hi) >> 1;
                if (fits(a, m, first)) {
                    best = m;
                    lo = m + 1
                } else
                    hi = m - 1
            }
        }
        out.push(render(a, best, first));
        a = best
    }
    if (!out.length)
        out.push(head);
    return out
}
function openBook(id, c=0) {
    X();
    const b = D.books.find(x => x.id == id);
    if (!b.chapters.length)
        return alert('Aucun chapitre pour le moment.');
    R.b = b;
    R.c = c;
    R.p = 0;
    $('#reader').classList.remove('hide');
    build();
    if (document.fonts)
        document.fonts.ready.then( () => {
            if (!$('#reader').classList.contains('hide'))
                build()
        }
        )
}
function build() {
    const ch = R.b.chapters[R.c]
      , nx = R.b.chapters[R.c + 1];
    let pg = paginate(ch, R.fs);
    pg.push(nx ? (ok(nx.date) ? `<p class="end">Fin du ${esc(ch.title)}.</p><button class="btn" onclick="R.c++;R.p=0;build()">Chapitre suivant</button>` : `<p class="end">Fin du ${esc(ch.title)}.</p><p>Le prochain chapitre sera disponible le ${fd(nx.date)}.</p>`) : `<p class="end">Vous avez lu tous les chapitres disponibles.</p>${shopOpen() ? `<button class="btn" onclick="closeR();order('${R.b.id}')">Commander ce livre</button>` : ''}<button class="btn ghost dk" onclick="closeR()">Retour à la bibliothèque</button>`);
    R.pages = pg;
    R.p = Math.min(R.p, pg.length - 1);
    draw()
}
function draw() {
    const t = R.pages.length;
    $('#rt').textContent = R.b.title;
    $('#rc').textContent = R.b.chapters[R.c].title;
    $('#pp').style.fontSize = R.fs + 'px';
    $('#pp').innerHTML = R.pages[R.p] + `<span class="pno">${R.p + 1}</span>`;
    $('#pp').scrollTop = 0;
    $('#pn').textContent = `${R.p + 1} / ${t}`;
    $('#pb').disabled = !R.p;
    $('#pf').disabled = R.p == t - 1;
    $('#bar').style.width = (R.p + 1) / t * 100 + '%'
}
const fs = d => {
    R.fs = Math.max(14, Math.min(28, R.fs + d));
    build()
}
  , night = () => $('#reader').classList.toggle('night')
  , closeR = () => $('#reader').classList.add('hide');
const chaps = () => M('<h3>Chapitres</h3>' + R.b.chapters.map( (c, i) => ok(c.date) ? `<button class="btn" onclick="X();R.c=${i};R.p=0;build()">${esc(c.title)}</button>` : `<p class="mut">🔒 ${esc(c.title)} — disponible le ${fd(c.date)}</p>`).join(''));
const readFirst = () => {
    const v = vis();
    if (v.length)
        openBook(v[0].id)
}
;
let busy = false
  , g = null;
const ST = $('#stage');
function flipStart(k) {
    const a = $('#pp')
      , b = $('#pp2');
    b.style.fontSize = R.fs + 'px';
    b.innerHTML = R.pages[k.t] + `<span class="pno">${k.t + 1}</span>`;
    b.classList.remove('hide');
    k.top = k.dir == 1 ? a : b;
    k.under = k.dir == 1 ? b : a;
    k.top.style.zIndex = 3;
    k.under.style.zIndex = 1;
    a.style.transition = b.style.transition = 'none';
    flipSet(k, 0)
}
function flipSet(k, p) {
    k.prog = p;
    const s = Math.sin(p * Math.PI);
    k.top.style.transform = `rotateY(${k.dir == 1 ? -180 * p : -180 * (1 - p)}deg)`;
    k.top.style.boxShadow = `0 0 ${30 * s}px rgba(0,0,0,${.45 * s})`;
    k.under.style.filter = `brightness(${1 - .14 * (k.dir == 1 ? 1 - p : p)})`
}
function flipEnd(k, commit) {
    busy = true;
    const t = k.top;
    t.style.transition = 'transform .4s cubic-bezier(.3,.7,.3,1),box-shadow .4s';
    void t.offsetWidth;
    t.style.boxShadow = '0 0 0 rgba(0,0,0,0)';
    k.under.style.filter = '';
    t.style.transform = `rotateY(${k.dir == 1 ? (commit ? -180 : 0) : (commit ? 0 : -180)}deg)`;
    setTimeout( () => {
        ['#pp', '#pp2'].forEach(x => {
            const e = $(x);
            e.style.transition = e.style.transform = e.style.zIndex = e.style.boxShadow = e.style.filter = ''
        }
        );
        $('#pp2').classList.add('hide');
        if (commit)
            R.p = k.t;
        draw();
        busy = false
    }
    , 420)
}
const pg = d => {
    if (busy)
        return;
    const t = R.p + d;
    if (t < 0 || t >= R.pages.length)
        return;
    const k = {
        dir: d,
        t
    };
    flipStart(k);
    flipEnd(k, true)
}
;
ST.addEventListener('pointerdown', e => {
    if (busy || e.target.closest('button,a,input'))
        return;
    g = {
        x: e.clientX,
        y: e.clientY,
        w: ST.clientWidth,
        dir: 0,
        t0: 0
    }
}
);
ST.addEventListener('pointermove', e => {
    if (!g || g.dead)
        return;
    const dx = e.clientX - g.x
      , dy = e.clientY - g.y;
    if (!g.dir) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12)
            return;
        if (Math.abs(dy) > Math.abs(dx)) {
            g = null;
            return
        }
        const d = dx < 0 ? 1 : -1
          , t = R.p + d;
        if (t < 0 || t >= R.pages.length) {
            g.dead = true;
            return
        }
        g.dir = d;
        g.t = t;
        g.t0 = performance.now();
        try {
            ST.setPointerCapture(e.pointerId)
        } catch (_) {}
        flipStart(g)
    }
    flipSet(g, Math.max(0, Math.min(1, (g.dir == 1 ? -dx : dx) / (g.w * .85))))
}
);
const up = () => {
    if (!g)
        return;
    const k = g;
    g = null;
    if (!k.dir)
        return;
    flipEnd(k, k.prog > .35 || (k.prog > .08 && performance.now() - k.t0 < 350))
}
;
ST.addEventListener('pointerup', up);
ST.addEventListener('pointercancel', up);
let rz;
addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout( () => {
        if (R.b && !$('#reader').classList.contains('hide')) {
            const r = R.p / Math.max(1, R.pages.length - 1);
            build();
            R.p = Math.round(r * (R.pages.length - 1));
            draw()
        }
    }
    , 250)
}
);
addEventListener('keydown', e => {
    if ($('#reader').classList.contains('hide'))
        return;
    if (e.key == 'ArrowRight')
        pg(1);
    if (e.key == 'ArrowLeft')
        pg(-1)
}
);
load();
