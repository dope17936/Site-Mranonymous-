/* Lecture en défilement : texte qui défile vers le haut, photo de couverture par épisode,
   photos au milieu du texte, introduction, sous-titres, signature de l'auteur, mise en forme,
   correction directe par l'administrateur. S'ajoute à la lecture page par page, sans la remplacer. */
(function() {
    const paras = t => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
    const SR = {
        b: null,
        fs: 19,
        routed: false
    };
    const PREV = new URLSearchParams(location.search).get('apercu') === '1';
    const COLORS = ['#cc3322', '#1d4ed8', '#0a7a3c', '#d97706', '#7c3aed', '#111111'];
    window.nioReady = () => {
        try {
            return !!D
        } catch (e) {
            return false
        }
    }
    ;

    function shell() {
        let e = document.getElementById('sr');
        if (e)
            return e;
        e = document.createElement('div');
        e.id = 'sr';
        e.className = 'hide';
        const sw = COLORS.map(c => `<button type="button" class="sw" style="background:${c}" aria-label="Couleur ${c}" onmousedown="event.preventDefault()" onclick="srFmt('c','${c}')"></button>`).join('');
        e.innerHTML = `<div class="sr-top"><button class="ghost" onclick="closeSR()">Fermer</button><div class="sr-t"><b id="srt"></b><small id="src"></small></div><button class="ghost" onclick="srFs(-2)">A−</button><button class="ghost" onclick="srFs(2)">A+</button><button class="ghost" onclick="srNight()">Nuit</button><button class="ghost" onclick="srChaps()">Épisodes</button></div><div class="sr-bar"><i id="srbar"></i></div><div class="sr-scroll" id="srs"></div>
 <div class="sr-dock hide" id="srdock"><div class="sr-fb"><span>Mise en forme :</span>${sw}<label class="sw sw-c" title="Autre couleur">🎨<input type="color" onchange="srFmt('c',this.value)"></label><button type="button" onmousedown="event.preventDefault()" onclick="srFmt('u')"><u>S</u></button><button type="button" onmousedown="event.preventDefault()" onclick="srFmt('b')"><b>G</b></button><button type="button" onmousedown="event.preventDefault()" onclick="srFmt('i')"><i>I</i></button><button type="button" onmousedown="event.preventDefault()" onclick="srFmt('x')">✕</button></div><button class="sr-edb" id="sred" onclick="srEdit()">✏️ Corriger</button></div>`;
        document.body.appendChild(e);
        const s = document.getElementById('srs');
        s.addEventListener('scroll', prog, {
            passive: true
        });
        s.addEventListener('input', ev => {
            const c = ev.target.closest && ev.target.closest('.sr-ch');
            if (c) {
                c.dataset.d = '1';
                const sm = c.querySelector('.sr-sv small');
                if (sm)
                    sm.textContent = '● Modifications non enregistrées'
            }
        }
        );
        s.addEventListener('paste', ev => {
            if (!ev.target.isContentEditable)
                return;
            ev.preventDefault();
            const t = ((ev.clipboardData || window.clipboardData).getData('text/plain') || '').replace(/\s*\n+\s*/g, ' ');
            document.execCommand('insertText', false, t)
        }
        );
        s.addEventListener('keydown', ev => {
            const p = ev.target;
            if (ev.key !== 'Enter' || !p.isContentEditable)
                return;
            ev.preventDefault();
            if (p.tagName !== 'P')
                return;
            const sel = getSelection();
            if (!sel.rangeCount)
                return;
            const r = sel.getRangeAt(0);
            if (!r.collapsed)
                r.deleteContents();
            const post = document.createRange();
            post.selectNodeContents(p);
            post.setStart(r.startContainer, r.startOffset);
            const tail = post.extractContents();
            const np = document.createElement('p');
            np.contentEditable = 'true';
            np.spellcheck = true;
            np.lang = 'fr';
            np.appendChild(tail);
            p.after(np);
            const nr = document.createRange();
            nr.setStart(np, 0);
            nr.collapse(true);
            sel.removeAllRanges();
            sel.addRange(nr);
            np.focus();
            np.dispatchEvent(new Event('input',{
                bubbles: true
            }))
        }
        );
        return e
    }

    const fig = x => `<figure class="sr-fig"><img loading="lazy" src="${esc(x.src)}" alt="${esc(x.caption || '')}" onclick="srZoom(this)">${x.caption ? `<figcaption>${esc(x.caption)}</figcaption>` : ''}</figure>`;

    function chapter(ch, i, n, b) {
        const P = paras(ch.text)
          , I = (ch.images || []).filter(x => x && x.src)
          , inl = x => +x.after > 0 && +x.after <= P.length
          , intro = NIO.isIntro(b, i)
          , bid = b.id;
        let body = '';
        P.forEach( (p, k) => {
            body += `<p>${NIO.fmt(esc(p))}</p>` + I.filter(x => inl(x) && +x.after == k + 1).map(fig).join('')
        }
        );
        body += I.filter(x => !inl(x)).map(fig).join('');
        const lab = intro ? 'INTRODUCTION' : `${i + 1} / ${n}`
          , sub = ch.subtitle ? `<p class="sr-sub">${esc(ch.subtitle)}</p>` : '';
        const head = ch.cover ? `<figure class="sr-hero"><img src="${esc(ch.cover)}" alt="" loading="lazy"><figcaption><small>${lab}</small><h2>${esc(ch.title)}</h2>${ch.subtitle ? `<p>${esc(ch.subtitle)}</p>` : ''}</figcaption></figure>` : intro ? `<div class="sr-head sr-intro-h"><small>${lab}</small><h2 class="ct">${esc(ch.title)}</h2>${sub}<div class="sr-orn">✦</div></div>` : `<div class="sr-head"><small>${lab}</small><h2 class="ct">${esc(ch.title)}</h2>${sub}<hr></div>`;
        return `<section class="sr-ch${intro ? ' intro' : ''}" id="src${i}" data-t="${esc(ch.title)}">${head}<div class="sr-txt">${body}</div><p class="sr-fin">— Fin de « ${esc(ch.title)} » —</p><div class="sr-sv"><button class="btn" onclick="srSave(${i})">💾 Enregistrer les corrections</button><small></small></div><div class="sr-cmw"><button class="sr-cmb" data-k="chap:${esc(bid)}:${i}" onclick="cmOpen(this)">💬 Commentaires sur ce chapitre</button><div class="cmz hide"></div></div></section>`
    }

    function build(b) {
        const S = D.site
          , ph = NIO.photo(b)
          , FS = NIO.frontScroll(b);
        let h = `<article class="sr-doc"><div class="sr-cover">${cover(b)}<h1>${esc(b.title)}</h1>${b.subtitle ? `<p class="sr-sub">${esc(b.subtitle)}</p>` : ''}<p class="mut">${esc(b.genre)} · par ${esc(S.penName)}</p>${ph ? `<div class="sr-auth"><img src="${esc(ph)}" alt=""><span><b>${esc(S.authorName)}</b><small>${esc(S.penName)} · ${esc(S.tagline)}</small></span></div>` : ''}<p class="mut">↓ Faites défiler pour lire</p></div>${FS.pre}${NIO.hasPres(b) ? NIO.presScroll(b) : ''}${FS.post}`
          , stop = false;
        b.chapters.forEach( (ch, i) => {
            if (stop)
                return;
            if (!ok(ch.date)) {
                h += `<section class="sr-lock">🔒 <b>${esc(ch.title)}</b><br>Disponible le ${fd(ch.date)}</section>`;
                stop = true;
                return
            }
            h += chapter(ch, i, b.chapters.length, b)
        }
        );
        if (!stop && NIO.signOn(b))
            h += NIO.signBlock(b);
        h += `<div class="sr-end"><p class="end">${stop ? 'Le prochain chapitre arrive bientôt.' : 'Vous avez lu tous les chapitres disponibles.'}</p>${shopOpen() && b.shop !== false ? `<button class="btn" onclick="closeSR();order('${esc(b.id)}')">Commander ce livre</button>` : ''}<div class="sr-cmw"><button class="sr-cmb" data-k="book:${esc(b.id)}" onclick="cmOpen(this)">💬 Commentaires sur ce livre</button><div class="cmz hide"></div></div><button class="btn" onclick="closeSR();openItem('book','${esc(b.id)}')">J’aime ce livre</button><button class="btn ghost dk" onclick="closeSR();go('#lib')">Retour à la bibliothèque</button></div></article>`;
        return h
    }

    function openSR(id, c, edit) {
        X();
        closeR();
        if (typeof closeTV == 'function')
            closeTV();
        const b = D.books.find(x => x.id == id);
        if (!b)
            return;
        if (!b.chapters.length)
            return alert('Aucun chapitre pour le moment.');
        SR.b = b;
        shell();
        const s = document.getElementById('srs');
        s.innerHTML = build(b);
        s.style.setProperty('--sfs', SR.fs + 'px');
        document.getElementById('srt').textContent = b.title;
        const E = document.getElementById('sr');
        E.classList.remove('hide', 'sr-edit');
        document.getElementById('srdock').classList.toggle('hide', !Store.logged());
        document.getElementById('sred').textContent = '✏️ Corriger';
        s.scrollTop = 0;
        if (c)
            setTimeout( () => srJump(c, true), 60);
        prog();
        if (edit && Store.logged())
            srEdit(true)
    }
    function closeSR() {
        const e = document.getElementById('sr');
        if (e)
            e.classList.add('hide');
        if (/^#lire\//.test(location.hash))
            history.replaceState(null, '', location.pathname + location.search)
    }
    function prog() {
        const s = document.getElementById('srs');
        if (!s)
            return;
        const m = s.scrollHeight - s.clientHeight;
        document.getElementById('srbar').style.width = (m > 0 ? s.scrollTop / m * 100 : 0) + '%';
        let t = '';
        s.querySelectorAll('.sr-ch').forEach(e => {
            if (e.offsetTop <= s.scrollTop + 90)
                t = e.dataset.t
        }
        );
        document.getElementById('src').textContent = t
    }
    function srJump(i, now) {
        const e = document.getElementById('src' + i)
          , s = document.getElementById('srs');
        if (e && s)
            s.scrollTo({
                top: e.offsetTop - 4,
                behavior: now ? 'auto' : 'smooth'
            })
    }
    function srFs(d) {
        SR.fs = Math.max(14, Math.min(30, SR.fs + d));
        document.getElementById('srs').style.setProperty('--sfs', SR.fs + 'px')
    }
    const srNight = () => document.getElementById('sr').classList.toggle('night');
    function srChaps() {
        const b = SR.b;
        M('<h3>Épisodes</h3>' + b.chapters.map( (c, i) => ok(c.date) ? `<button class="btn" onclick="X();srJump(${i})">${NIO.isIntro(b, i) ? '✦ ' : ''}${esc(c.title)}</button>` : `<p class="mut">🔒 ${esc(c.title)} — disponible le ${fd(c.date)}</p>`).join(''))
    }
    const srZoom = im => M(`<img src="${esc(im.src)}" style="width:100%;border-radius:8px" alt="">`);

    /* ---- correction directe (administrateur connecté) ---- */
    function srEdit(force) {
        const e = document.getElementById('sr')
          , on = force === true ? true : !e.classList.contains('sr-edit');
        if (!on && e.querySelector('.sr-ch[data-d]') && !confirm('Des corrections ne sont pas enregistrées. Quitter le mode correction ?'))
            return;
        e.classList.toggle('sr-edit', on);
        e.querySelectorAll('.sr-txt p,.sr-ch h2').forEach(p => {
            p.contentEditable = on ? 'true' : 'false';
            p.spellcheck = on;
            p.lang = 'fr'
        }
        );
        document.getElementById('sred').textContent = on ? '✅ Terminer' : '✏️ Corriger';
        if (on)
            toast('Touchez un mot pour le corriger. Sélectionnez une phrase pour la colorer ou la souligner. Puis « Enregistrer » sous le texte.')
    }
    function srFmt(k, v) {
        const sel = getSelection();
        if (!sel.rangeCount || sel.isCollapsed)
            return toast('Sélectionnez d’abord les mots à mettre en forme');
        const n = sel.anchorNode
          , p = n && (n.nodeType == 1 ? n : n.parentElement).closest('.sr-txt p[contenteditable=true]');
        if (!p)
            return toast('Sélectionnez du texte du chapitre');
        try {
            document.execCommand('styleWithCSS', false, true)
        } catch (e) {}
        if (k == 'c')
            document.execCommand('foreColor', false, v);
        else if (k == 'u')
            document.execCommand('underline');
        else if (k == 'b')
            document.execCommand('bold');
        else if (k == 'i')
            document.execCommand('italic');
        else
            document.execCommand('removeFormat');
        p.dispatchEvent(new Event('input',{
            bubbles: true
        }))
    }
    async function applyEdit(bid, i, title, text) {
        const lb = D.books.find(x => x.id == bid)
          , lc = lb && lb.chapters[i];
        if (!lc)
            throw Error('chapitre introuvable');
        let api = null;
        try {
            if (window.parent !== window)
                api = window.parent.AdminAPI || null
        } catch (e) {}
        if (api) {
            const pa = api.data()
              , b = pa.books.find(x => x.id == bid)
              , c = b && b.chapters[i];
            if (!c)
                throw Error('introuvable dans l’administration');
            c.text = text;
            c.title = title;
            lc.text = text;
            lc.title = title;
            api.mark();
            await api.pub();
            api.redraw();
            return true
        }
        if (PREV)
            throw Error('ouvrez l’aperçu depuis l’administration pour enregistrer');
        lc.text = text;
        lc.title = title;
        return Store.save(D)
    }
    async function srSave(i) {
        const sec = document.getElementById('src' + i)
          , b = SR.b;
        if (!sec)
            return;
        const ps = [...sec.querySelectorAll('.sr-txt p')]
          , lines = ps.map(p => NIO.ser(p).replace(/\s*\n+\s*/g, ' ').trim())
          , txt = lines.filter(Boolean).join('\n')
          , h = sec.querySelector('h2')
          , tt = ((h && h.innerText) || '').trim() || b.chapters[i].title
          , sm = sec.querySelector('.sr-sv small');
        sm.textContent = 'Enregistrement…';
        try {
            if (!await applyEdit(b.id, i, tt, txt))
                throw Error('enregistrement refusé');
            ps.forEach( (p, k) => {
                if (!lines[k])
                    p.remove();
                else
                    p.innerHTML = NIO.fmt(esc(lines[k]))
            }
            );
            delete sec.dataset.d;
            sec.dataset.t = tt;
            sm.textContent = '✔ Enregistré';
            toast('Corrections enregistrées')
        } catch (e) {
            sm.textContent = '⚠ Échec : ' + (e.message || 'erreur')
        }
    }
    function srFromReader(edit) {
        const b = R.b
          , c = R.c;
        closeR();
        openSR(b.id, c, edit === true)
    }
    window.nioApply = applyEdit;
    Object.assign(window, {
        openSR,
        closeSR,
        srJump,
        srFs,
        srNight,
        srChaps,
        srZoom,
        srFromReader,
        srEdit,
        srSave,
        srFmt
    });

    /* ---- section d'accueil ---- */
    function lib() {
        const el = document.getElementById('slib');
        if (!el)
            return;
        const v = vis();
        el.innerHTML = `<h2>Lecture en défilement</h2><p class="mut">Faites défiler le texte vers le haut, comme sur un fil d’actualité, avec une photo pour chaque épisode.</p>` + (v.length ? v.map(b => `<div class="si">${cover(b)}<div><h3>${esc(b.title)}</h3>${b.subtitle ? `<p class="mut"><i>${esc(b.subtitle)}</i></p>` : ''}<p class="mut">${esc(b.genre)}</p><button class="btn" onclick="openSR('${esc(b.id)}')">Lire en défilement</button></div></div>`).join('') : '<p class="mut">Les premiers livres arrivent bientôt.</p>')
    }

    /* ---- accueil : 3 livres en échantillon, un clic = lecture directe ---- */
    function tilt() {
        const el = document.getElementById('tilt');
        if (!el)
            return;
        const v = vis().slice(0, 3);
        el.className = 'tilt n' + v.length;
        el.innerHTML = v.map( (b, i) => {
            const id = esc(b.id);
            return cover(b, 't' + i).replace('<div class="cv', '<div role="button" tabindex="0" aria-label="Lire ' + esc(b.title) + '" onclick="openBook(\'' + id + '\')" onkeydown="if(event.key===\'Enter\')openBook(\'' + id + '\')" class="cv')
        }
        ).join('')
    }

    /* ---- branchements sur l'existant (sans modifier ses fichiers) ---- */
    const _render = render;
    render = function() {
        _render.apply(this, arguments);
        tilt();
        lib();
        if (!SR.routed) {
            SR.routed = true;
            route()
        }
    }
    ;
    const _open = openItem;
    openItem = function(k, id) {
        _open.apply(this, arguments);
        if (k == 'book') {
            const r = document.querySelector('#tv .tvh .row');
            if (r)
                r.insertAdjacentHTML('beforeend', `<button class="btn" onclick="openSR('${esc(id)}')">Lire en défilement</button>`)
        }
    }
    ;
    const rh = document.querySelector('.rh2');
    if (rh)
        rh.insertAdjacentHTML('beforeend', '<button class="ghost" onclick="srFromReader()">Défiler ↓</button><button class="ghost hide" id="rdedit" onclick="srFromReader(true)">✏️ Corriger</button>');
    const _ob = openBook;
    openBook = function() {
        _ob.apply(this, arguments);
        const e = document.getElementById('rdedit');
        if (e)
            e.classList.toggle('hide', !Store.logged())
    }
    ;
    const mb = document.querySelector('header > .ghost');
    if (mb)
        mb.onclick = () => {
            menu();
            const a = document.querySelector('#mbox button[onclick*="#lib"]');
            if (a)
                a.insertAdjacentHTML('afterend', '<button class="btn" onclick="X();openSR(vis()[0]&&vis()[0].id)">Lecture en défilement</button>')
        }
        ;
    function route() {
        const m = location.hash.match(/^#lire\/([^/]+)(?:\/(\d+))?$/);
        if (m && D)
            openSR(decodeURIComponent(m[1]), +m[2] || 0)
    }
    addEventListener('hashchange', route);
    if (typeof D !== 'undefined' && D) {
        tilt();
        lib();
        route()
    }
}
)();
          
