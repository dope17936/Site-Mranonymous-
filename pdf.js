/* Lecture en PDF (feuilles A5 avec vraie pagination) + outil « saut de page » de l'administrateur
   dans la lecture page par page. S'ajoute au reste sans le modifier. */
(function() {
    const PW = 559
      , PH = 794
      , FS = 15;
    const PREV = new URLSearchParams(location.search).get('apercu') === '1';
    let CUR = null
      , routed = false
      , dirty = {};

    /* ================= LECTURE PDF ================= */
    function shell() {
        let e = document.getElementById('pdfv');
        if (e)
            return e;
        e = document.createElement('div');
        e.id = 'pdfv';
        e.className = 'hide';
        e.innerHTML = `<div class="pdf-top"><button class="ghost" onclick="closePDF()">Fermer</button><div class="pdf-t"><b id="pdft"></b><small id="pdfn"></small></div><button class="ghost" onclick="pdfTo('flip')">Page par page</button><button class="ghost" onclick="pdfTo('scroll')">Défilement</button><button class="ghost hide" id="pdfdl" onclick="pdfDownload()">⬇ Télécharger</button></div><div class="pdf-scroll" id="pdfs"></div><div id="pdfm" class="pdfpg pdfm" aria-hidden="true"></div>`;
        document.body.appendChild(e);
        addEventListener('resize', () => {
            if (!e.classList.contains('hide'))
                scale()
        }
        );
        return e
    }
    function scale() {
        const s = document.getElementById('pdfs')
          , k = Math.min(1, Math.max(.3, (s.clientWidth - 16) / PW));
        s.style.setProperty('--k', k)
    }
    const canDl = () => {
        try {
            return Store.logged() || (D.site && D.site.pdfDl === true)
        } catch (e) {
            return false
        }
    }
    ;

    function pages(b) {
        const m = document.getElementById('pdfm')
          , out = []
          , add = (h, cls) => out.push({
            h,
            cls: cls || ''
        });
        m.classList.remove('intro');
        add(`<div class="fm fm-cover">${cover(b)}<h1>${esc(b.title)}</h1>${b.subtitle ? `<p class="fm-sub">${esc(b.subtitle)}</p>` : ''}<p class="fm-by">${esc(D.site.authorName || D.site.penName)}</p><p class="fm-pen">${esc(D.site.penName)} · ${esc(b.genre || '')}</p></div>`, 'nonum');
        NIO.frontPages(b, m, FS, {}).forEach(h => add(h, /^<div class="fm/.test(h) ? 'nonum' : ''));
        let all = true;
        b.chapters.forEach( (ch, i) => {
            if (!all)
                return;
            if (!ok(ch.date)) {
                all = false;
                return
            }
            const intro = NIO.isIntro(b, i);
            if (ch.cover)
                add(`<div class="fm fm-plate"><img src="${esc(ch.cover)}" alt=""><h2>${esc(ch.title)}</h2>${ch.subtitle ? `<p class="fm-sub">${esc(ch.subtitle)}</p>` : ''}</div>`, 'nonum');
            m.classList.toggle('intro', intro);
            NIO.pagIn(m, ch, FS, {
                label: intro ? 'INTRODUCTION' : '',
                subtitle: ch.subtitle
            }).forEach(h => add(h, intro ? 'intro' : ''))
        }
        );
        m.classList.remove('intro');
        if (all && NIO.signOn(b))
            add(`<div class="fm fm-sig">${NIO.signBlock(b)}</div>`, 'nonum');
        return out
    }

    async function openPDF(id) {
        const b = D.books.find(x => x.id == id);
        if (!b)
            return;
        if (!b.chapters.length)
            return alert('Aucun chapitre pour le moment.');
        X();
        try {
            closeR()
        } catch (e) {}
        try {
            closeSR()
        } catch (e) {}
        try {
            closeTV()
        } catch (e) {}
        CUR = b;
        const e = shell()
          , s = document.getElementById('pdfs');
        e.classList.remove('hide');
        document.getElementById('pdft').textContent = b.title;
        document.getElementById('pdfn').textContent = '';
        document.getElementById('pdfdl').classList.toggle('hide', !canDl());
        s.innerHTML = '<p class="pdf-load">Préparation des pages…</p>';
        scale();
        s.scrollTop = 0;
        try {
            if (document.fonts && document.fonts.ready)
                await document.fonts.ready
        } catch (_) {}
        await new Promise(r => setTimeout(r, 30));
        let pg;
        try {
            pg = pages(b)
        } catch (err) {
            s.innerHTML = '<p class="pdf-load">Impossible de préparer le PDF.</p>';
            return
        }
        if (CUR !== b)
            return;
        s.innerHTML = pg.map( (p, i) => `<div class="pdfsh"><div class="pdfpg ${p.cls}">${p.h}${/nonum/.test(p.cls) ? '' : `<span class="pno">${i + 1}</span>`}</div></div>`).join('');
        document.getElementById('pdfn').textContent = pg.length + ' pages';
        scale()
    }
    function closePDF() {
        const e = document.getElementById('pdfv');
        if (e)
            e.classList.add('hide');
        CUR = null;
        if (/^#pdf\//.test(location.hash))
            history.replaceState(null, '', location.pathname + location.search)
    }
    function pdfTo(m) {
        const b = CUR;
        closePDF();
        if (!b)
            return;
        m == 'flip' ? openBook(b.id) : openSR(b.id)
    }
    function pdfDownload() {
        if (!canDl())
            return;
        const h = document.documentElement;
        h.classList.add('printpdf');
        const off = () => {
            h.classList.remove('printpdf');
            removeEventListener('afterprint', off)
        }
        ;
        addEventListener('afterprint', off);
        setTimeout( () => {
            try {
                window.print()
            } catch (e) {
                off()
            }
        }
        , 50);
        setTimeout(off, 120000)
    }

    /* ================= OUTIL SAUT DE PAGE (administrateur) ================= */
    function bar() {
        let e = document.getElementById('pbbar');
        if (e)
            return e;
        e = document.createElement('div');
        e.id = 'pbbar';
        e.className = 'hide';
        e.innerHTML = `<div class="pbt"><b>✂ Sauts de page</b><span id="pbmsg"></span><button class="pbmin" onclick="this.closest('#pbbar').classList.toggle('min')">▾ / ▴</button></div><div class="pbr"><label><input type="radio" name="pbm" value="after" checked> Finir la page <b>après</b> le mot touché</label><label><input type="radio" name="pbm" value="before"> Commencer la page <b>avec</b> le mot touché</label></div><div class="pbr"><button class="btn" id="pbsave" onclick="pbSave()">💾 Enregistrer</button><button class="btn ghost" onclick="pbClear()">Effacer les sauts de ce chapitre</button><button class="btn ghost" onclick="pbOff()">✕ Fermer</button></div>`;
        document.getElementById('reader').appendChild(e);
        return e
    }
    function pbMsg(t) {
        const m = document.getElementById('pbmsg');
        if (m)
            m.textContent = t || ''
    }
    function pbOn() {
        if (!Store.logged())
            return;
        NIO.adm = true;
        bar().classList.remove('hide');
        document.getElementById('reader').classList.add('pbmode');
        pbMsg('Touchez le dernier mot que la page doit contenir. Retouchez-le pour annuler.');
        build()
    }
    function pbOff() {
        if (Object.keys(dirty).length && !confirm('Des sauts de page ne sont pas enregistrés. Fermer quand même ?'))
            return;
        Object.keys(dirty).forEach(i => {
            if (R.b && R.b.chapters[+i])
                R.b.chapters[+i].text = dirty[i]
        }
        );
        NIO.adm = false;
        dirty = {};
        const e = document.getElementById('pbbar');
        if (e)
            e.classList.add('hide');
        document.getElementById('reader').classList.remove('pbmode');
        if (R.b)
            build()
    }
    function pbTog() {
        NIO.adm ? pbOff() : pbOn()
    }
    function pbClick(ev) {
        if (!NIO.adm)
            return;
        const w = ev.target.closest && ev.target.closest('.w');
        if (!w)
            return;
        ev.preventDefault();
        ev.stopPropagation();
        const ch = R.b.chapters[R.c]
          , mode = (document.querySelector('input[name=pbm]:checked') || {}).value || 'after'
          , n = +w.dataset.w + (mode == 'after' ? 1 : 0)
          , total = NIO.words(ch.text).length;
        if (n >= total) {
            pbMsg('C’est déjà la fin du chapitre.');
            return
        }
        const t = NIO.togglePb(ch.text, n);
        if (t === ch.text)
            return;
        if (!(R.c in dirty))
            dirty[R.c] = ch.text;
        ch.text = t;
        pbMsg('● Non enregistré — ' + NIO.pbCount(t) + ' saut(s) dans ce chapitre');
        const p = R.p;
        build();
        R.p = Math.min(p, R.pages.length - 1);
        draw()
    }
    async function pbSave() {
        const idx = Object.keys(dirty);
        if (!idx.length) {
            pbMsg('Rien à enregistrer');
            return
        }
        pbMsg('Enregistrement…');
        try {
            for (const i of idx) {
                const c = R.b.chapters[+i];
                if (!await window.nioApply(R.b.id, +i, c.title, c.text))
                    throw Error('refusé')
            }
            dirty = {};
            pbMsg('✔ Enregistré');
            toast('Sauts de page enregistrés')
        } catch (e) {
            pbMsg('⚠ Échec : ' + (e.message || 'erreur'))
        }
    }
    function pbClear() {
        const ch = R.b.chapters[R.c];
        if (!NIO.pbCount(ch.text))
            return pbMsg('Aucun saut dans ce chapitre');
        if (!confirm('Effacer tous les sauts de page choisis dans ce chapitre ?'))
            return;
        if (!(R.c in dirty))
            dirty[R.c] = ch.text;
        ch.text = ch.text.replace(/[ \t]*\[pb\][ \t]*/g, ' ').replace(/ \n/g, '\n');
        pbMsg('● Non enregistré');
        const p = R.p;
        build();
        R.p = Math.min(p, R.pages.length - 1);
        draw()
    }

    Object.assign(window, {
        openPDF,
        closePDF,
        pdfTo,
        pdfDownload,
        pbOn,
        pbOff,
        pbTog,
        pbSave,
        pbClear
    });

    /* ================= branchements ================= */
    const rh = document.querySelector('.rh2');
    if (rh)
        rh.insertAdjacentHTML('beforeend', '<button class="ghost" onclick="pdfFromReader()">PDF</button><button class="ghost hide" id="rdpb" onclick="pbTog()">✂ Pages</button>');
    window.pdfFromReader = () => {
        const b = R.b;
        if (b) {
            closeR();
            openPDF(b.id)
        }
    }
    ;
    const rd = document.getElementById('reader');
    if (rd)
        rd.addEventListener('click', pbClick, true);
    const _ob = openBook;
    openBook = function() {
        if (NIO.adm) {
            NIO.adm = false;
            dirty = {};
            const e = document.getElementById('pbbar');
            if (e)
                e.classList.add('hide');
            if (rd)
                rd.classList.remove('pbmode')
        }
        _ob.apply(this, arguments);
        const e = document.getElementById('rdpb');
        if (e)
            e.classList.toggle('hide', !Store.logged())
    }
    ;
    const _oi = openItem;
    openItem = function(k, id) {
        _oi.apply(this, arguments);
        if (k == 'book') {
            const r = document.querySelector('#tv .tvh .row');
            if (r)
                r.insertAdjacentHTML('beforeend', `<button class="btn" onclick="openPDF('${esc(id)}')">Lire en PDF</button>`)
        }
    }
    ;
    function decorate() {
        document.querySelectorAll('#slib .si').forEach(c => {
            if (c.querySelector('.pdfb'))
                return;
            const b = c.querySelector('button[onclick*="openSR"]')
              , m = b && b.getAttribute('onclick').match(/openSR\('([^']+)'/);
            if (m)
                b.insertAdjacentHTML('afterend', `<button class="btn ghost dk pdfb" onclick="openPDF('${m[1]}')">Lire en PDF</button>`)
        }
        );
        const t = document.querySelector('#sr .sr-top');
        if (t && !t.querySelector('.pdfb'))
            t.insertAdjacentHTML('beforeend', '<button class="ghost pdfb" onclick="srToPdf()">PDF</button>')
    }
    window.srToPdf = () => {
        const e = document.getElementById('srt')
          , b = D.books.find(x => x.title === (e && e.textContent));
        if (b) {
            closeSR();
            openPDF(b.id)
        }
    }
    ;
    const _render = render;
    render = function() {
        _render.apply(this, arguments);
        decorate();
        if (!routed) {
            routed = true;
            const m = location.hash.match(/^#pdf\/([^/]+)$/);
            if (m && D)
                openPDF(decodeURIComponent(m[1]))
        }
    }
    ;
    const _os = openSR;
    openSR = function() {
        _os.apply(this, arguments);
        decorate()
    }
    ;
    window.openSR = openSR;
    if (typeof D !== 'undefined' && D)
        decorate();
}
)();
                                                                                                                                                               
