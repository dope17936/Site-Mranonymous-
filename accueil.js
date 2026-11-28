/* Accueil et bibliothèque : les nouvelles apparaissent à côté des romans (2 par ligne),
   les 3 livres de l'accueil et l'ordre de la bibliothèque se choisissent depuis l'administration. */
(function() {
    const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    const isOmbre = b => /ombre.*cour/i.test(b.title || '');
    if (typeof document !== 'undefined' && !document.getElementById('acccss')) {
        const s = document.createElement('style');
        s.id = 'acccss';
        s.textContent = `.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.bk{min-width:0}.bk h3{overflow-wrap:anywhere}.grid.g-liste{grid-template-columns:minmax(0,1fr)}.grid.g-liste .bk{display:flex;gap:14px;align-items:flex-start}.grid.g-liste .bk .cv{width:110px;flex:none}
 .grid.g-mosaique{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.grid.g-mosaique .bk h3{font-size:14px}.grid.g-mosaique .bk p{font-size:12px}
 .bk .nvtag{display:inline-block;font-size:11px;font-weight:700;background:#0f6b3a;color:#fff;border-radius:6px;padding:1px 7px;margin-bottom:4px}
 .adm .accr{display:flex;gap:6px;align-items:center;margin:4px 0}.adm .accr b{flex:1;min-width:0;font-weight:600;font-size:14px}.adm .accr button{padding:4px 10px}`;
        document.head.appendChild(s)
    }
    function items() {
        return (typeof vis === 'function' ? vis() : []).concat(typeof visN === 'function' ? visN() : [])
    }
    function ordered() {
        const S = D.site || {}
          , base = items()
          , o = Array.isArray(S.libOrder) ? S.libOrder : [];
        const pos = b => {
            const i = o.indexOf(b.id);
            return i < 0 ? 1e6 + base.indexOf(b) : i
        }
        ;
        return S.nouvInLib === false ? base.filter(b => b.kind !== 'nouvelle') : base.slice().sort( (a, b) => pos(a) - pos(b))
    }
    function hero() {
        const S = D.site || {}
          , base = items();
        let ids = Array.isArray(S.heroIds) ? S.heroIds.filter(Boolean) : [];
        let l = ids.map(i => base.find(b => b.id == i)).filter(Boolean);
        if (l.length)
            return l.slice(0, 3);
        const nv = (typeof visN === 'function' ? visN() : [])[0]
          , bk = (typeof vis === 'function' ? vis() : []);
        if (!nv)
            return bk.slice(0, 3);
        const r = bk.filter(b => !isOmbre(b));
        return r.length >= 2 ? [r[0], nv, r[1]] : r.length === 1 ? [r[0], nv].concat(bk.filter(b => isOmbre(b)).slice(0, 1)) : [nv].concat(bk.slice(0, 2))
    }
    function sub(b) {
        return b.kind === 'nouvelle' ? 'Nouvelle' : E(b.genre)
    }
    function home() {
        if (typeof D === 'undefined' || !D)
            return;
        const g = document.getElementById('grid')
          , t = document.getElementById('tilt')
          , S = D.site || {}
          , st = ['liste', 'mosaique'].includes(S.libStyle) ? S.libStyle : 'grille';
        if (g) {
            g.className = 'grid g-' + st;
            g.innerHTML = ordered().map(b => `<div class="bk" onclick="detail('${E(b.id)}')">${cover(b)}<div>${b.kind === 'nouvelle' ? '<span class="nvtag">NOUVELLE</span>' : ''}<h3>${E(b.title)}</h3><p>${sub(b)}</p></div></div>`).join('')
        }
        if (t) {
            const v = hero();
            t.className = 'tilt n' + v.length;
            t.innerHTML = v.map( (b, i) => {
                const id = E(b.id);
                return cover(b, 't' + i).replace('<div class="cv', '<div role="button" tabindex="0" aria-label="Lire ' + E(b.title) + '" onclick="openBook(\'' + id + '\')" onkeydown="if(event.key===\'Enter\')openBook(\'' + id + '\')" class="cv')
            }
            ).join('')
        }
    }
    if (typeof render === 'function') {
        const _r = render;
        render = function() {
            _r.apply(this, arguments);
            home()
        }
        ;
        if (typeof D !== 'undefined' && D)
            home()
    }

    /* ---------- administration ---------- */
    const A = () => Admin.data()
      , S = () => (A().site = A().site || {});
    function all() {
        const D = A();
        return (D.books || []).filter(b => b.visible !== false)
    }
    function curOrder() {
        const D = A()
          , b = all()
          , o = Array.isArray(S().libOrder) ? S().libOrder : [];
        const pos = x => {
            const i = o.indexOf(x.id);
            return i < 0 ? 1e6 + b.indexOf(x) : i
        }
        ;
        return b.slice().sort( (x, y) => pos(x) - pos(y))
    }
    const ACC = {
        setHero() {
            const v = [0, 1, 2].map(i => document.getElementById('acch' + i).value).filter(Boolean);
            Admin.set('site.heroIds', v)
        },
        style(v) {
            Admin.set('site.libStyle', v)
        },
        nin(on) {
            Admin.set('site.nouvInLib', !!on)
        },
        mv(i, d) {
            const l = curOrder().map(b => b.id)
              , j = i + d;
            if (j < 0 || j >= l.length)
                return;
            [l[i],l[j]] = [l[j], l[i]];
            Admin.set('site.libOrder', l);
            Admin.redraw()
        },
        auto() {
            Admin.set('site.libOrder', []);
            Admin.set('site.heroIds', []);
            Admin.redraw()
        }
    };
    window.ACC = ACC;
    function panel() {
        if (typeof Admin === 'undefined' || !Admin.data || !A())
            return '';
        const b = all()
          , h = Array.isArray(S().heroIds) ? S().heroIds : []
          , st = S().libStyle || 'grille'
          , nin = S().nouvInLib !== false
          , o = curOrder();
        const opt = i => `<select id="acch${i}" onchange="ACC.setHero()"><option value="">(automatique)</option>${b.map(x => `<option value="${E(x.id)}" ${h[i] == x.id ? 'selected' : ''}>${E(x.title)}${x.kind === 'nouvelle' ? ' (nouvelle)' : ''}</option>`).join('')}</select>`;
        return `<details><summary>🏠 Accueil & bibliothèque</summary>
  <small>Choisissez les 3 livres montrés en haut de l’accueil (sous la présentation), l’ordre des livres dans la bibliothèque et leur style.</small>
  <p><b>Les 3 livres de l’accueil</b></p><label>Livre 1</label>${opt(0)}<label>Livre 2</label>${opt(1)}<label>Livre 3</label>${opt(2)}
  <p><b>Style de la bibliothèque</b></p><select onchange="ACC.style(this.value)">${[['grille', 'Grille : 2 livres par ligne'], ['liste', 'Liste : couverture + description'], ['mosaique', 'Mosaïque : 3 petits livres par ligne']].map(a => `<option value="${a[0]}" ${st == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>
  <label class="aptg"><input type="checkbox" ${nin ? 'checked' : ''} onchange="ACC.nin(this.checked)"> Montrer les nouvelles dans la bibliothèque, à côté des romans</label>
  <p><b>Ordre dans la bibliothèque</b> <small>(le premier apparaît en premier)</small></p>
  ${o.map( (x, i) => `<div class="accr"><b>${i + 1}. ${E(x.title)}${x.kind === 'nouvelle' ? ' <small>(nouvelle)</small>' : ''}</b><button onclick="ACC.mv(${i},-1)">▲</button><button onclick="ACC.mv(${i},1)">▼</button></div>`).join('') || '<small>Aucun livre.</small>'}
  <button class="g" onclick="ACC.auto()">Remettre l’ordre automatique</button></details>`
    }
    if (window.AP && AP.read) {
        const r = AP.read;
        AP.read = function() {
            return r.apply(this, arguments) + panel()
        }
    }
}
)();
          
