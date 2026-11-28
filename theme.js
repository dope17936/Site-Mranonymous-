/* Apparence du site : thèmes complets, couleurs, polices, animations (papillons, oiseaux, animaux…),
   galerie de photos et sections d'informations, le tout réglé depuis l'administration. */
(function() {
    const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    const $ = id => document.getElementById(id);
    /* ---------- thèmes : n = couleur principale (haut de page), r = accent, bg = fond, w = fond des sections claires ---------- */
    const TH = {
        classique: {
            nom: 'Classique',
            n: '#0f1b3d',
            r: '#cc3322',
            bg: '#f3f5fa',
            w: '#ffffff',
            ink: '#1a2140'
        },
        nuitor: {
            nom: 'Nuit & or',
            n: '#070b1f',
            r: '#d4a017',
            bg: '#0e1330',
            w: '#141a42',
            ink: '#f3ecd4',
            dark: 1
        },
        savane: {
            nom: 'Savane',
            n: '#4a2c12',
            r: '#c8741a',
            bg: '#fbf3e6',
            w: '#fffaf0',
            ink: '#3a2410'
        },
        ocean: {
            nom: 'Océan',
            n: '#073b4c',
            r: '#e76f51',
            bg: '#eaf6f8',
            w: '#ffffff',
            ink: '#0b2e3a'
        },
        foret: {
            nom: 'Forêt',
            n: '#12372a',
            r: '#c9a227',
            bg: '#eff5ec',
            w: '#fbfdf9',
            ink: '#14301f'
        },
        rose: {
            nom: 'Rose poème',
            n: '#5a1740',
            r: '#e0488a',
            bg: '#fff1f6',
            w: '#ffffff',
            ink: '#3d1030'
        },
        royal: {
            nom: 'Royal',
            n: '#2a1458',
            r: '#f2a900',
            bg: '#f4f0ff',
            w: '#ffffff',
            ink: '#22123f'
        },
        papier: {
            nom: 'Papier ancien',
            n: '#2b2420',
            r: '#a8372a',
            bg: '#f7f1e3',
            w: '#fffaf0',
            ink: '#2b241c',
            font: 'elegant'
        },
        encre: {
            nom: 'Encre',
            n: '#000000',
            r: '#ffffff',
            bg: '#0b0b0b',
            w: '#151515',
            ink: '#eeeeee',
            dark: 1,
            btn: '#fff'
        },
        aube: {
            nom: 'Aube',
            n: '#7c2d12',
            r: '#f59e0b',
            bg: '#fff7ed',
            w: '#ffffff',
            ink: '#431407'
        },
        minuit: {
            nom: 'Minuit violet',
            n: '#1b1035',
            r: '#a78bfa',
            bg: '#120a26',
            w: '#1b1240',
            ink: '#ece6ff',
            dark: 1
        }
    };
    const FONTS = {
        defaut: ['Par défaut', ''],
        elegant: ['Élégant (livre ancien)', 'body{font-family:Georgia,"Palatino Linotype",serif}h1,h2,h3,.cv b,.ct,.brand b{font-family:"Palatino Linotype",Georgia,serif;letter-spacing:.2px}'],
        moderne: ['Moderne (sans empattement)', 'body,h1,h2,h3,.cv b,.ct,.brand b,.brand i{font-family:"Trebuchet MS",system-ui,Arial,sans-serif}'],
        manuscrit: ['Manuscrit', 'h1,h2,h3,.brand b,.brand i,.cv b{font-family:"Segoe Script","Bradley Hand","Comic Sans MS",cursive}'],
        machine: ['Machine à écrire', 'body,h1,h2,h3,.cv b,.brand b,.brand i{font-family:"Courier New",Courier,monospace}']
    };
    const BTN = {
        defaut: ['Par défaut', ''],
        arrondi: ['Très arrondis', '.btn,.ghost{border-radius:14px!important}'],
        pilule: ['En pilule', '.btn,.ghost{border-radius:999px!important}'],
        carre: ['Carrés', '.btn,.ghost{border-radius:0!important}']
    };
    const HEROS = {
        inclinee: ['Couvertures inclinées (par défaut)', ''],
        droite: ['Couvertures droites alignées', '.tilt .cv{transform:none!important;margin-top:0!important}.tilt.n3 .t1{transform:scale(1.1)!important;z-index:2}'],
        centre: ['Une grande couverture au centre', '.tilt .cv:not(.t1){opacity:.55;transform:scale(.8)!important;margin-top:30px!important}.tilt.n3 .t1{transform:scale(1.25)!important;z-index:2;margin-top:0!important}']
    };
    /* animations : mv = monte (flotte vers le haut) / tombe / traverse (marche ou vole d'un bord à l'autre) */
    const DEC = {
        aucune: ['Aucune', '', ''],
        papillons: ['Papillons 🦋', '🦋🦋🦋', 'monte'],
        oiseaux: ['Oiseaux 🕊️', '🕊️🐦🦅', 'traverse'],
        poissons: ['Poissons 🐟', '🐟🐠🐡', 'traverse'],
        chat: ['Chat et chien 🐈', '🐈🐕', 'sol'],
        lucioles: ['Lucioles ✨', '✨', 'monte'],
        etoiles: ['Étoiles ⭐', '⭐🌟✨', 'tombe'],
        neige: ['Neige ❄️', '❄️', 'tombe'],
        feuilles: ['Feuilles 🍃', '🍃🍂', 'tombe'],
        coeurs: ['Cœurs ❤️', '❤️💖💗', 'monte'],
        savane: ['Animaux de la savane 🦁', '🦁🐘🦒🦓', 'sol'],
        ferme: ['Animaux de la ferme 🐓', '🐓🐄🐖🐑', 'sol'],
        livres: ['Livres qui flottent 📚', '📚📖✒️', 'monte']
    };
    let decTimer = null;
    function css(S) {
        const t = TH[S.theme] || TH.classique
          , n = S.colN || t.n
          , r = S.colR || t.r
          , bg = S.colBg || t.bg
          , w = t.w
          , ink = t.ink
          , d = t.dark;
        let c = `:root{--n:${n};--r:${r};--ink:${ink};--bg:${bg}}body{background:${bg};color:${ink}}header{background:${n}}.white{background:${w}}.dark{background:${n}}`;
        if (t.btn)
            c += `.btn{color:#000}`;
        if (d)
            c += `.mut{color:#aab3d8!important}h2,h3{color:${ink}}.hero h1,.hero p{color:#fff}.card,.pc,.si,.pt{background:${w}!important;color:${ink}}.si{border-color:#ffffff22}blockquote{color:#cfd6f3}label{color:${ink}}input,select,textarea{background:#0006;color:${ink};border-color:#ffffff33}.bk p{color:#aab3d8}`;
        const f = FONTS[S.font || t.font || 'defaut'];
        if (f && f[1])
            c += f[1];
        const b = BTN[S.btn || 'defaut'];
        if (b && b[1])
            c += b[1];
        const h = HEROS[S.heroStyle || 'inclinee'];
        if (h && h[1])
            c += h[1];
        c += `.tilt.n3 .t1{transform:rotate(0deg) scale(1.14);z-index:2;margin-top:6px}.tilt.n3 .t0{transform:rotate(-8deg)}.tilt.n3 .t2{transform:rotate(8deg)}`;
        return c
    }
    function apply(S) {
        S = S || {};
        let st = $('thstyle');
        if (!st) {
            st = document.createElement('style');
            st.id = 'thstyle';
            document.head.appendChild(st)
        }
        st.textContent = css(S);
        decor(S)
    }
    /* ---------- animations ---------- */
    function decor(S) {
        clearInterval(decTimer);
        const old = $('thdecor');
        if (old)
            old.remove();
        const k = S.decor || 'aucune';
        if (k === 'aucune' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches))
            return;
        const d = DEC[k] || ['', S.decor, 'monte']
          , set = [...(S.decorEmoji && S.decorEmoji.trim() ? S.decorEmoji : d[1])].filter(x => x.trim())
          , mv = S.decorEmoji && S.decorEmoji.trim() ? (S.decorMove || 'monte') : d[2];
        if (!set.length)
            return;
        if (!$('thkf')) {
            const s = document.createElement('style');
            s.id = 'thkf';
            s.textContent = `#thdecor{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4}#thdecor i{position:absolute;font-style:normal;will-change:transform;line-height:1}
 @keyframes thUp{0%{transform:translate(0,0) rotate(0);opacity:0}10%{opacity:.95}50%{transform:translate(var(--dx),-55vh) rotate(var(--rt))}100%{transform:translate(calc(var(--dx)*-1),-115vh) rotate(calc(var(--rt)*-1));opacity:0}}
 @keyframes thDown{0%{transform:translate(0,-10vh) rotate(0);opacity:0}10%{opacity:.9}100%{transform:translate(var(--dx),115vh) rotate(var(--rt));opacity:.9}}
 @keyframes thAcross{0%{transform:translate(-20vw,0)}50%{transform:translate(50vw,var(--dy))}100%{transform:translate(125vw,0)}}
 @keyframes thAcrossR{0%{transform:translate(125vw,0) scaleX(-1)}50%{transform:translate(50vw,var(--dy)) scaleX(-1)}100%{transform:translate(-20vw,0) scaleX(-1)}}
 @keyframes thWalk{0%{transform:translate(-20vw,0)}25%{transform:translate(20vw,-8px)}50%{transform:translate(50vw,0)}75%{transform:translate(80vw,-8px)}100%{transform:translate(125vw,0)}}`;
            document.head.appendChild(s)
        }
        const box = document.createElement('div');
        box.id = 'thdecor';
        document.body.appendChild(box);
        const dens = {
            peu: 3200,
            moyen: 1700,
            beaucoup: 800
        }[S.decorDensity || 'moyen']
          , spd = {
            lent: 1.6,
            normal: 1,
            rapide: .65
        }[S.decorSpeed || 'normal'];
        const spawn = () => {
            if (box.children.length > 26)
                return;
            const e = document.createElement('i')
              , ch = set[Math.floor(Math.random() * set.length)]
              , sz = mv === 'sol' ? 34 + Math.random() * 16 : 18 + Math.random() * 22
              , dur = (mv === 'sol' ? 24 : mv === 'traverse' ? 16 : 12 + Math.random() * 10) * spd;
            e.textContent = ch;
            e.style.fontSize = sz + 'px';
            e.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px');
            e.style.setProperty('--rt', (Math.random() * 40 - 20) + 'deg');
            e.style.setProperty('--dy', (Math.random() * 18 - 9) + 'vh');
            if (mv === 'monte') {
                e.style.left = Math.random() * 95 + 'vw';
                e.style.bottom = '-8vh';
                e.style.animation = `thUp ${dur}s linear forwards`
            } else if (mv === 'tombe') {
                e.style.left = Math.random() * 95 + 'vw';
                e.style.top = '0';
                e.style.animation = `thDown ${dur}s linear forwards`
            } else if (mv === 'sol') {
                e.style.left = '0';
                e.style.bottom = '6px';
                e.style.animation = `thWalk ${dur}s linear forwards`
            } else {
                const r = Math.random() > .5;
                e.style.left = '0';
                e.style.top = (8 + Math.random() * 60) + 'vh';
                e.style.animation = `${r ? 'thAcrossR' : 'thAcross'} ${dur}s ease-in-out forwards`
            }
            box.appendChild(e);
            setTimeout( () => e.remove(), dur * 1000 + 500)
        }
        ;
        spawn();
        decTimer = setInterval(spawn, dens)
    }
    /* ---------- galerie de photos et sections d'informations ---------- */
    const POS = {
        apres: 'Juste après la bibliothèque',
        auteur: 'Avant « L’auteur »',
        fin: 'En bas de la page'
    };
    function anchor(p) {
        return p === 'auteur' ? $('author') : p === 'fin' ? $('links') : $('lib')
    }
    function sections(D) {
        document.querySelectorAll('.thsec').forEach(e => e.remove());
        const S = D.site || {};
        const mk = (html, cls) => {
            const s = document.createElement('section');
            s.className = 'pad thsec ' + (cls || '');
            s.innerHTML = html;
            return s
        }
        ;
        const sorted = [];
        const ph = (S.photos || []).filter(p => p && p.url);
        if (ph.length && S.photosOn !== false) {
            const L = S.photosLayout || 'grille';
            sorted.push([S.photosPos || 'apres', mk(`<h2>${E(S.photosTitle || 'Mes photos')}</h2>${S.photosText ? `<p class="mut" style="white-space:pre-line">${E(S.photosText)}</p>` : ''}<div class="thph ${L}">${ph.map( (p, i) => `<figure onclick="THM.zoom(${i})"><img loading="lazy" src="${E(p.url)}" alt="${E(p.cap || '')}">${p.cap ? `<figcaption>${E(p.cap)}</figcaption>` : ''}</figure>`).join('')}</div>`, 'white')])
        }
        (S.blocks || []).forEach(b => {
            if (!b || (!b.title && !b.text && !b.img))
                return;
            const lay = b.layout || 'haut';
            sorted.push([b.pos || 'apres', mk(`<div class="thbl ${lay}">${b.img && lay !== 'sans' ? `<img loading="lazy" src="${E(b.img)}" alt="">` : ''}<div>${b.title ? `<h2>${E(b.title)}</h2>` : ''}${b.text ? `<p style="white-space:pre-line">${E(b.text)}</p>` : ''}</div></div>`)])
        }
        );
        ['apres', 'auteur', 'fin'].forEach(pos => {
            const a = anchor(pos);
            if (!a)
                return;
            const l = sorted.filter(x => (x[0] || 'apres') === pos).map(x => x[1]);
            if (pos === 'apres') {
                let r = a;
                l.forEach(el => {
                    r.after(el);
                    r = el
                }
                )
            } else
                l.forEach(el => a.before(el))
        }
        )
    }
    if (!$('thcss')) {
        const s = document.createElement('style');
        s.id = 'thcss';
        s.textContent = `.thph{display:grid;gap:10px;margin-top:14px}.thph.grille{grid-template-columns:1fr 1fr}.thph.grille img{aspect-ratio:1;object-fit:cover}.thph.mosaique{display:block;columns:2;column-gap:10px}.thph.mosaique figure{break-inside:avoid;margin-bottom:10px}.thph.carrousel{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px}.thph.carrousel figure{flex:0 0 82%;scroll-snap-align:center}.thph.carrousel img{aspect-ratio:4/5;object-fit:cover}
 .thph figure{margin:0;cursor:zoom-in}.thph img{width:100%;border-radius:12px;display:block;box-shadow:0 4px 14px #0003}.thph figcaption{font-size:13px;color:#667;margin-top:4px}
 .thbl{display:grid;gap:14px;align-items:center}.thbl img{width:100%;border-radius:14px;max-height:420px;object-fit:cover}.thbl.gauche,.thbl.droite{grid-template-columns:1fr 1.4fr}.thbl.droite img{order:2}.thbl p{margin:6px 0}
 #thz{position:fixed;inset:0;z-index:2147480000;background:#000d;display:flex;align-items:center;justify-content:center;padding:14px;flex-direction:column;gap:8px}#thz img{max-width:100%;max-height:82vh;border-radius:8px}#thz span{color:#fff;font-size:14px}
 .adm .thr{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.adm .thc{border:2px solid #ccd;border-radius:10px;padding:6px 8px;font-size:13px;background:#fff;color:#223;display:flex;gap:6px;align-items:center;cursor:pointer}.adm .thc.on{border-color:#0f6b3a;box-shadow:0 0 0 2px #0f6b3a55}.adm .thc i{display:inline-block;width:14px;height:14px;border-radius:50%}`;
        document.head.appendChild(s)
    }
    const THM = {
        zoom(i) {
            const S = (typeof D !== 'undefined' && D && D.site) || {}
              , p = (S.photos || []).filter(x => x && x.url)[i];
            if (!p)
                return;
            const z = document.createElement('div');
            z.id = 'thz';
            z.onclick = () => z.remove();
            z.innerHTML = `<img src="${E(p.url)}" alt=""><span>${E(p.cap || '')}</span>`;
            document.body.appendChild(z)
        },
        /* administration */
        S() {
            const D = Admin.data();
            D.site = D.site || {};
            return D.site
        },
        set(k, v) {
            Admin.set('site.' + k, v);
            apply(THM.S())
        },
        theme(id) {
            const S = THM.S();
            Admin.set('site.theme', id);
            Admin.set('site.colN', '');
            Admin.set('site.colR', '');
            Admin.set('site.colBg', '');
            S.colN = S.colR = S.colBg = '';
            apply(S);
            Admin.redraw()
        },
        resetCols() {
            Admin.set('site.colN', '');
            Admin.set('site.colR', '');
            Admin.set('site.colBg', '');
            apply(THM.S());
            Admin.redraw()
        },
        addPhoto() {
            const S = THM.S();
            S.photos = S.photos || [];
            S.photos.push({
                url: '',
                cap: ''
            });
            Admin.mark();
            AP.pick('site.photos.' + (S.photos.length - 1) + '.url')
        },
        delPhoto(i) {
            const S = THM.S();
            S.photos.splice(i, 1);
            Admin.mark();
            Admin.redraw()
        },
        mvPhoto(i, d) {
            const l = THM.S().photos
              , j = i + d;
            if (j < 0 || j >= l.length)
                return;
            [l[i],l[j]] = [l[j], l[i]];
            Admin.mark();
            Admin.redraw()
        },
        addBlock() {
            const S = THM.S();
            S.blocks = S.blocks || [];
            S.blocks.push({
                title: '',
                text: '',
                img: '',
                pos: 'apres',
                layout: 'haut'
            });
            Admin.mark();
            Admin.redraw()
        },
        delBlock(i) {
            if (!confirm('Supprimer cette section ?'))
                return;
            THM.S().blocks.splice(i, 1);
            Admin.mark();
            Admin.redraw()
        }
    };
    window.THM = THM;
    const sel = (k, o, cur) => `<select onchange="THM.set('${k}',this.value)">${Object.keys(o).map(x => `<option value="${x}" ${(cur || Object.keys(o)[0]) == x ? 'selected' : ''}>${E(Array.isArray(o[x]) ? o[x][0] : o[x])}</option>`).join('')}</select>`;
    function panel() {
        if (typeof Admin === 'undefined' || !Admin.data || !Admin.data())
            return '';
        const S = THM.S()
          , t = TH[S.theme] || TH.classique;
        const chips = Object.keys(TH).map(k => `<button class="thc ${(S.theme || 'classique') == k ? 'on' : ''}" onclick="THM.theme('${k}')"><i style="background:${TH[k].n}"></i><i style="background:${TH[k].r}"></i><i style="background:${TH[k].bg};border:1px solid #bbb"></i>${E(TH[k].nom)}</button>`).join('');
        const ph = (S.photos || []).map( (p, i) => `<div class="c"><div style="display:flex;gap:8px;align-items:center">${p.url ? `<img src="${E(p.url)}" style="width:64px;height:64px;object-fit:cover;border-radius:8px">` : '<span>(pas de photo)</span>'}<button class="g" onclick="AP.pick('site.photos.${i}.url')">📷 Changer</button><button class="g" onclick="THM.mvPhoto(${i},-1)">▲</button><button class="g" onclick="THM.mvPhoto(${i},1)">▼</button><button class="g" onclick="THM.delPhoto(${i})">✕</button></div><label>Légende (facultatif)</label><input value="${E(p.cap || '')}" oninput="Admin.set('site.photos.${i}.cap',this.value)"></div>`).join('');
        const bl = (S.blocks || []).map( (b, i) => `<div class="c"><b>Section ${i + 1}</b><label>Titre</label><input value="${E(b.title || '')}" oninput="Admin.set('site.blocks.${i}.title',this.value)"><label>Texte</label><textarea rows="4" oninput="Admin.set('site.blocks.${i}.text',this.value)">${E(b.text || '')}</textarea>
  <div class="thr"><button class="g" onclick="AP.pick('site.blocks.${i}.img')">📷 ${b.img ? 'Changer la photo' : 'Ajouter une photo'}</button>${b.img ? `<button class="g" onclick="AP.clr('site.blocks.${i}.img')">Retirer la photo</button>` : ''}</div>
  <label>Disposition</label><select onchange="Admin.set('site.blocks.${i}.layout',this.value)">${[['haut', 'Photo en haut'], ['gauche', 'Photo à gauche'], ['droite', 'Photo à droite'], ['sans', 'Sans photo']].map(a => `<option value="${a[0]}" ${(b.layout || 'haut') == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>
  <label>Où l’afficher</label><select onchange="Admin.set('site.blocks.${i}.pos',this.value)">${Object.keys(POS).map(a => `<option value="${a}" ${(b.pos || 'apres') == a ? 'selected' : ''}>${POS[a]}</option>`).join('')}</select><button class="g" onclick="THM.delBlock(${i})">Supprimer cette section</button></div>`).join('');
        return `<details><summary>🎨 Apparence du site (thèmes, animations, photos)</summary>
  <small>Chaque choix s’applique tout de suite à cet écran pour l’essayer. Il devient visible pour tous après « 💾 Publier ».</small>
  <p><b>Thème complet</b></p><div class="thr">${chips}</div>
  <p><b>Mélanger les couleurs</b> <small>(par-dessus le thème)</small></p>
  <label>Couleur du haut de page</label><input type="color" value="${E(S.colN || t.n)}" onchange="THM.set('colN',this.value)"><label>Couleur d’accent (boutons)</label><input type="color" value="${E(S.colR || t.r)}" onchange="THM.set('colR',this.value)"><label>Couleur du fond</label><input type="color" value="${E(S.colBg || t.bg)}" onchange="THM.set('colBg',this.value)"><button class="g" onclick="THM.resetCols()">Remettre les couleurs du thème</button>
  <label>Police</label>${sel('font', FONTS, S.font || t.font)}<label>Boutons</label>${sel('btn', BTN, S.btn)}<label>Haut de l’accueil (les 3 livres)</label>${sel('heroStyle', HEROS, S.heroStyle)}
  <p><b>Animation (animaux, papillons…)</b></p><label>Choix</label>${sel('decor', DEC, S.decor)}
  <label>Ou vos propres emojis (ex : 🐘🦅🐢)</label><input value="${E(S.decorEmoji || '')}" placeholder="Laissez vide pour utiliser le choix ci-dessus" onchange="THM.set('decorEmoji',this.value)">
  <label>Mouvement de vos emojis</label><select onchange="THM.set('decorMove',this.value)">${[['monte', 'Ils montent'], ['tombe', 'Ils tombent'], ['traverse', 'Ils traversent l’écran'], ['sol', 'Ils marchent en bas']].map(a => `<option value="${a[0]}" ${(S.decorMove || 'monte') == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>
  <label>Quantité</label><select onchange="THM.set('decorDensity',this.value)">${['peu', 'moyen', 'beaucoup'].map(a => `<option ${(S.decorDensity || 'moyen') == a ? 'selected' : ''}>${a}</option>`).join('')}</select><label>Vitesse</label><select onchange="THM.set('decorSpeed',this.value)">${['lent', 'normal', 'rapide'].map(a => `<option ${(S.decorSpeed || 'normal') == a ? 'selected' : ''}>${a}</option>`).join('')}</select>
  <p><b>📸 Mes photos (galerie sous les livres)</b></p>
  <label class="aptg"><input type="checkbox" ${S.photosOn === false ? '' : 'checked'} onchange="Admin.set('site.photosOn',this.checked)"> Afficher la galerie</label>
  <label>Titre de la galerie</label><input value="${E(S.photosTitle || 'Mes photos')}" oninput="Admin.set('site.photosTitle',this.value)"><label>Petit texte (facultatif)</label><textarea rows="2" oninput="Admin.set('site.photosText',this.value)">${E(S.photosText || '')}</textarea>
  <label>Présentation</label><select onchange="Admin.set('site.photosLayout',this.value)">${[['grille', 'Grille de carrés'], ['mosaique', 'Mosaïque'], ['carrousel', 'Carrousel (on glisse)']].map(a => `<option value="${a[0]}" ${(S.photosLayout || 'grille') == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>
  <label>Où l’afficher</label><select onchange="Admin.set('site.photosPos',this.value)">${Object.keys(POS).map(a => `<option value="${a}" ${(S.photosPos || 'apres') == a ? 'selected' : ''}>${POS[a]}</option>`).join('')}</select>
  ${ph}<button onclick="THM.addPhoto()">＋ Ajouter une photo</button>
  <p><b>📝 Sections d’informations</b> <small>(texte + photo : ex. « À propos », « Mon parcours », « Contact »)</small></p>${bl}<button onclick="THM.addBlock()">＋ Ajouter une section</button></details>`
    }
    if (window.AP && AP.read) {
        const r = AP.read;
        AP.read = function() {
            return r.apply(this, arguments) + panel()
        }
    }
    /* ---------- branchement ---------- */
    if (typeof render === 'function') {
        const _r = render;
        render = function() {
            _r.apply(this, arguments);
            try {
                apply(D.site);
                sections(D)
            } catch (e) {}
        }
        ;
        if (typeof D !== 'undefined' && D) {
            apply(D.site);
            sections(D)
        }
    }
}
)();
