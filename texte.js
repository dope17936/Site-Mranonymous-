/* Mise en forme du texte (couleur, souligné, gras, italique) + introduction, sous-titres,
   page de signature, photo de l'auteur. Balises dans le texte :
   [c=#cc3322]phrase[/c]  [u]souligné[/u]  [b]gras[/b]  [i]italique[/i] */
(function() {
    const NIO = window.NIO = {};
    const TAG = /\[c=#[0-9a-fA-F]{3,8}\]|\[\/c\]|\[\/?[uib]\]|\[pb\]/g;
    NIO.strip = s => String(s == null ? '' : s).replace(TAG, '');
    /* s = texte DÉJÀ échappé (esc) ; la couleur est limitée à un code hexadécimal, donc sans risque */
    NIO.fmt = s => {
        let t = String(s).replace(/\[pb\]/g, '<span class="pbm" data-pb="1" contenteditable="false"></span>');
        for (let k = 0; k < 5; k++) {
            const b = t;
            t = t.replace(/\[c=(#[0-9a-fA-F]{3,8})\]([\s\S]*?)\[\/c\]/g, '<span class="tc" style="color:$1">$2</span>').replace(/\[u\]([\s\S]*?)\[\/u\]/g, '<u>$1</u>').replace(/\[b\]([\s\S]*?)\[\/b\]/g, '<b>$1</b>').replace(/\[i\]([\s\S]*?)\[\/i\]/g, '<i>$1</i>');
            if (t === b)
                break
        }
        return t
    }
    ;
    const wrap = (w, s) => {
        let r = w;
        if (s.i)
            r = `[i]${r}[/i]`;
        if (s.b)
            r = `[b]${r}[/b]`;
        if (s.u)
            r = `[u]${r}[/u]`;
        if (s.c)
            r = `[c=${s.c}]${r}[/c]`;
        return r
    }
    ;
    /* répète les balises sur chaque mot (la lecture page par page découpe le texte mot par mot) */
    NIO.spread = t => {
        const st = {
            c: null,
            u: 0,
            b: 0,
            i: 0
        }
          , re = /\[c=(#[0-9a-fA-F]{3,8})\]|\[\/c\]|\[(\/?)([uib])\]|(\[pb\])|([^\[]+|\[)/g;
        let out = '', m;
        while ((m = re.exec(t))) {
            if (m[1])
                st.c = m[1];
            else if (m[0] == '[/c]')
                st.c = null;
            else if (m[3])
                st[m[3]] = m[2] ? 0 : 1;
            else if (m[4])
                out += '[pb]';
            else
                out += m[5].split(/(\s+)/).map(w => !w || /^\s+$/.test(w) ? w : wrap(w, st)).join('')
        }
        return out
    }
    ;
    /* contenu d'un élément modifiable -> texte avec balises */
    const hx = c => {
        const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('') : /^#[0-9a-f]{3,8}$/i.test(c) ? c : ''
    }
    ;
    NIO.ser = n => {
        if (n.nodeType == 3)
            return n.nodeValue;
        if (n.nodeType != 1)
            return '';
        if (n.tagName == 'BR')
            return ' ';
        if (n.dataset && n.dataset.pb)
            return '[pb]';
        let r = [...n.childNodes].map(NIO.ser).join('');
        if (!r)
            return '';
        const t = n.tagName
          , s = n.style || {};
        const col = t == 'FONT' ? hx(n.getAttribute('color') || '') : hx(s.color || '')
          , fw = s.fontWeight
          , td = (s.textDecorationLine || s.textDecoration || '');
        if (t == 'I' || t == 'EM' || s.fontStyle == 'italic')
            r = `[i]${r}[/i]`;
        if (t == 'B' || t == 'STRONG' || fw == 'bold' || +fw >= 600)
            r = `[b]${r}[/b]`;
        if (t == 'U' || /underline/.test(td))
            r = `[u]${r}[/u]`;
        if (col)
            r = `[c=${col}]${r}[/c]`;
        return r
    }
    ;

    /* ---- introduction, sous-titre, auteur, signature ---- */
    NIO.introN = b => {
        const v = b && b.introCount;
        return v === undefined || v === null || v === '' ? 1 : Math.max(0, parseInt(v, 10) || 0)
    }
    ;
    NIO.isIntro = (b, i) => !!b && i < NIO.introN(b);
    NIO.photo = b => (b && b.authorPhoto) || (D.site && D.site.authorPhoto) || '';
    NIO.signOn = b => !!b && b.signOn !== false;
    NIO.hasPres = b => !!b && !!String(b.presentation || '').trim();
    const presLines = b => String(b.presentation || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(p => `<p>${NIO.fmt(esc(p))}</p>`).join('');
    NIO.presScroll = b => `<section class="sr-pres" id="srp"><small>PRÉSENTATION</small><h2 class="ct">Présentation du livre</h2><hr>${presLines(b)}</section>`;
    NIO.presPage = b => `<div class="pres-pg"><p class="c introl">PRÉSENTATION</p><h2 class="ct">${esc(b.title)}</h2><hr>${presLines(b)}</div>`;
    NIO.signBlock = b => {
        const S = D.site
          , name = b.signName || S.authorName || S.penName
          , ph = NIO.photo(b)
          , info = [b.signDate ? 'Paru le ' + fd(b.signDate) : '', b.signPlace || ''].filter(Boolean).join(' · ');
        return `<div class="sig"><div class="sig-orn">✦ ✦ ✦</div><p class="sig-fin">FIN</p>${b.signNote ? `<p class="sig-note">${NIO.fmt(esc(b.signNote))}</p>` : ''}${ph ? `<img class="sig-ph" src="${esc(ph)}" alt="">` : ''}${b.signImg ? `<img class="sig-img" src="${esc(b.signImg)}" alt="">` : `<p class="sig-name">${esc(name)}</p>`}<p class="sig-pen">${b.signImg ? esc(name) + ' · ' : ''}${esc(S.penName)} · ${esc(S.tagline)}</p>${info ? `<p class="sig-date">${esc(info)}</p>` : ''}</div>`
    }
    ;

    /* ---- mots : positions dans le texte brut (pour les sauts de page choisis par l'administrateur) ---- */
    NIO.words = t => {
        const r = []
          , re = /\S+/g
          , x = String(t || '').replace(/\[pb\]/g, '    ');
        let m;
        while ((m = re.exec(x))) {
            if (NIO.strip(m[0]).trim())
                r.push(m.index)
        }
        return r
    }
    ;
    /* ajoute ou retire un saut de page juste avant le mot n° n ; renvoie le nouveau texte */
    NIO.togglePb = (t, n) => {
        const w = NIO.words(t)
          , s = w[n];
        if (s === undefined)
            return t;
        const before = t.slice(0, s)
          , m = before.match(/\[pb\]\s*$/);
        if (m)
            return before.slice(0, before.length - m[0].length) + (/\s$/.test(before.slice(0, before.length - m[0].length)) || !before.length ? '' : ' ') + t.slice(s);
        return before + '[pb]' + t.slice(s)
    }
    ;
    NIO.pbCount = t => (String(t || '').match(/\[pb\]/g) || []).length;

    /* ---- pagination : aucun mot n'est coupé entre deux pages ; sauts de page [pb] respectés ---- */
    const PUN = /^[:;?!»…]+$/;
    /* el = élément où l'on mesure ; ch = {title,text,subtitle} ; o = {label,intro,adm} */
    NIO.pagIn = function(pp, ch, fs, o) {
        o = o || {};
        if (fs)
            pp.style.fontSize = fs + 'px';
        if (pp.id == 'pp')
            pp.classList.toggle('intro', !!o.intro);
        const segs = NIO.spread(String(ch.text || '')).split('[pb]');
        const head = (o.label ? `<p class="c introl">${esc(o.label)}</p>` : '') + `<h2 class="ct">${NIO.fmt(esc(ch.title))}</h2><hr>` + (ch.subtitle ? `<p class="c subt">${esc(ch.subtitle)}</p>` : '');
        const out = [];
        let wi = 0
          , prev = '';
        segs.forEach( (sg, si) => {
            const cont = si > 0 && prev.trim() && !/\n\s*$/.test(prev) && !/^\s*\n/.test(sg);
            prev = sg;
            const T = [];
            let pend = '';
            sg.split(/\n+/).map(x => x.trim()).filter(Boolean).forEach( (line, i) => {
                line.split(/\s+/).forEach( (w, j) => {
                    const plain = NIO.strip(w);
                    if (!plain.trim())
                        return;
                    let h = NIO.fmt(esc(w))
                      , idx = wi++;
                    if (PUN.test(plain) && T.length && T[T.length - 1].p == i) {
                        const q = T[T.length - 1];
                        q.h += ' ' + h;
                        return
                    }
                    if (plain == '«' || plain == '“') {
                        pend = (pend || '') + h + ' ';
                        return
                    }
                    if (pend) {
                        h = pend + h;
                        pend = ''
                    }
                    T.push({
                        p: i,
                        h: h,
                        w: idx,
                        s: !(j == 0 && i == 0 && cont) && j == 0
                    })
                }
                )
            }
            );
            if (!T.length)
                return;
            const H = t => o.adm ? `<span class="w" data-w="${t.w}">${t.h}</span>` : t.h;
            const render = (a, b, first) => {
                let h = first ? head : ''
                  , i = a;
                while (i < b) {
                    const p = T[i].p;
                    let j = i
                      , ws = [];
                    while (j < b && T[j].p == p) {
                        ws.push(H(T[j]));
                        j++
                    }
                    h += `<p${(i == a && !T[i].s) ? ' class="c"' : ''}${i == a && si > 0 && o.adm ? ' data-pbs="1"' : ''}>${ws.join(' ')}</p>`;
                    i = j
                }
                return h
            }
            ;
            const fits = (a, b, first) => {
                pp.innerHTML = render(a, b, first) + '<span class="pno">0</span>';
                return pp.scrollHeight <= pp.clientHeight + 1
            }
            ;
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
        }
        );
        if (!out.length)
            out.push(head);
        return out
    }
    ;

    NIO.adm = false;
    paginate = function(ch, fs) {
        const b = R.b;
        return NIO.pagIn($('#pp'), ch, fs, {
            label: NIO.isIntro(b, R.c) ? 'INTRODUCTION' : '',
            intro: NIO.isIntro(b, R.c),
            adm: NIO.adm
        })
    }
    ;
    const isFront = h => /^<div class="(fm|pres-pg)/.test(h || '');
    const _dr = draw;
    draw = function() {
        _dr.apply(this, arguments);
        try {
            $('#pp').classList.toggle('intro', NIO.isIntro(R.b, R.c) && !isFront(R.pages[R.p]))
        } catch (e) {}
    }
    ;

    /* ---- pages liminaires d'un roman : faux-titre, titre, mentions légales, dédicace, exergue, présentation, prologue ---- */
    const T1 = x => String(x || '').trim()
      , L2 = x => String(x || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(p => `<p>${NIO.fmt(esc(p))}</p>`).join('');
    NIO.hasFm = b => !!b && (b.fauxOn === true || b.titreOn === true || b.legalOn === true || !!T1(b.dedic) || !!T1(b.epig) || !!T1(b.prologue));
    NIO.fm = {
        faux: b => `<div class="fm fm-faux"><h1>${esc(b.title)}</h1></div>`,
        titre: b => `<div class="fm fm-titre"><div class="fm-orn">✦</div><h1>${esc(b.title)}</h1>${b.subtitle ? `<p class="fm-sub">${esc(b.subtitle)}</p>` : ''}<div class="fm-line"></div><p class="fm-by">${esc((D.site && D.site.authorName) || (D.site && D.site.penName) || '')}</p><p class="fm-pen">${esc((D.site && D.site.penName) || '')}${b.genre ? ' · ' + esc(b.genre) : ''}</p></div>`,
        legal: b => {
            const S = D.site || {}
              , yr = T1(b.legalYear) || (b.signDate ? String(b.signDate).slice(0, 4) : '') || new Date().getFullYear()
              , au = S.authorName || S.penName || '';
            return `<div class="fm fm-legal"><p>© ${esc(yr)} ${esc(au)}${S.penName && S.penName !== au ? ' (« ' + esc(S.penName) + ' »)' : ''}. Tous droits réservés.</p>${T1(b.legalPub) ? `<p>Éditeur : ${esc(b.legalPub)}</p>` : ''}${T1(b.legalIsbn) ? `<p>ISBN : ${esc(b.legalIsbn)}</p>` : ''}${L2(b.legalText)}<p class="fm-small">Toute reproduction ou représentation, intégrale ou partielle, sans le consentement de l’auteur est interdite.</p></div>`
        }
        ,
        dedic: b => `<div class="fm fm-ded"><div class="fm-in">${L2(b.dedic)}</div></div>`,
        epig: b => `<div class="fm fm-epi"><blockquote>${L2(b.epig)}</blockquote>${T1(b.epigAuth) ? `<p class="fm-au">— ${esc(b.epigAuth)}</p>` : ''}</div>`
    };
    /* pages liminaires déjà mises en page : tableau d'HTML. el = élément de mesure */
    NIO.frontPages = (b, el, fs, opt) => {
        opt = opt || {};
        const o = [];
        if (b.fauxOn === true)
            o.push(NIO.fm.faux(b));
        if (b.titreOn === true)
            o.push(NIO.fm.titre(b));
        if (b.legalOn === true)
            o.push(NIO.fm.legal(b));
        if (T1(b.dedic))
            o.push(NIO.fm.dedic(b));
        if (T1(b.epig))
            o.push(NIO.fm.epig(b));
        if (NIO.hasPres(b))
            NIO.pagIn(el, {
                title: 'Présentation du livre',
                text: b.presentation
            }, fs, {
                label: 'PRÉSENTATION'
            }).forEach(h => o.push(opt.wrap ? opt.wrap(h) : h));
        if (T1(b.prologue))
            NIO.pagIn(el, {
                title: T1(b.prologueTitle) || 'Prologue',
                text: b.prologue
            }, fs, {
                label: 'PROLOGUE'
            }).forEach(h => o.push(opt.wrap ? opt.wrap(h) : h));
        return o
    }
    ;
    const wrapPg = h => /^<div class="fm/.test(h) ? h : `<div class="pres-pg">${h}</div>`;
    /* version défilement : {pre, post} (post = prologue, après la présentation) */
    NIO.frontScroll = b => {
        let pre = '';
        if (b.titreOn === true || b.fauxOn === true)
            pre += `<section class="sr-fm sr-titre">${NIO.fm.titre(b).replace('class="fm fm-titre"', 'class="fm-t"')}</section>`;
        if (b.legalOn === true)
            pre += `<section class="sr-fm sr-legal">${NIO.fm.legal(b)}</section>`;
        if (T1(b.dedic))
            pre += `<section class="sr-fm sr-ded">${NIO.fm.dedic(b)}</section>`;
        if (T1(b.epig))
            pre += `<section class="sr-fm sr-epi">${NIO.fm.epig(b)}</section>`;
        const post = T1(b.prologue) ? `<section class="sr-pres sr-prol" id="srprol"><small>PROLOGUE</small><h2 class="ct">${esc(T1(b.prologueTitle) || 'Prologue')}</h2><hr>${L2(b.prologue.replace(/\[pb\]/g, ''))}</section>` : '';
        return {
            pre,
            post
        }
    }
    ;

    const _bd = build;
    build = function() {
        _bd.apply(this, arguments);
        try {
            const b = R.b;
            if (!b || !b.chapters.length)
                return;
            let ch = false;
            const pg = R.pages;
            if (R.c === b.chapters.length - 1 && NIO.signOn(b)) {
                pg.splice(pg.length - 1, 0, NIO.signBlock(b));
                ch = true
            }
            if (R.c === 0) {
                const f = NIO.frontPages(b, $('#pp'), R.fs, {
                    wrap: wrapPg
                });
                if (f.length) {
                    pg.unshift(...f);
                    ch = true
                }
            }
            if (ch) {
                R.p = Math.min(R.p, pg.length - 1);
                draw()
            }
        } catch (e) {}
    }
    ;

    /* ---- fiche livre, poèmes, essais : mise en forme + sous-titre ---- */
    const _oi = openItem;
    openItem = function(k, id) {
        _oi.apply(this, arguments);
        document.querySelectorAll('#tv .ptx').forEach(e => {
            e.innerHTML = NIO.fmt(e.innerHTML)
        }
        );
        if (k == 'book') {
            const b = D.books.find(x => x.id == id)
              , h = document.querySelector('#tv .tvh h1');
            if (b && b.subtitle && h)
                h.insertAdjacentHTML('afterend', '<p class="subt">' + esc(b.subtitle) + '</p>');
            const hd = document.querySelector('#tv .tvh');
            if (b && NIO.hasPres(b) && hd)
                hd.insertAdjacentHTML('afterend', '<div class="pres"><h3>Présentation</h3>' + presLines(b) + '</div>')
        }
    }
    ;
    const clean = () => document.querySelectorAll('.pc p').forEach(e => {
        if (e.textContent.indexOf('[') >= 0)
            e.textContent = NIO.strip(e.textContent)
    }
    );
    const _rl = renderLit;
    renderLit = function() {
        _rl.apply(this, arguments);
        clean()
    }
    ;
    const _rx = renderExtra;
    renderExtra = function() {
        _rx.apply(this, arguments);
        clean()
    }
    ;
    const _si = shareImg;
    shareImg = function() {
        if (CI && CI.line)
            CI.line = NIO.strip(CI.line);
        return _si.apply(this, arguments)
    }
    ;
    if (typeof D !== 'undefined' && D)
        clean();
}
)();
          
