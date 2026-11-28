/* Section « Nouvelles » : récits courts, à lire page par page, en défilement ou en PDF. */
(function() {
    function nouv() {
        const el = document.getElementById('snouv');
        if (!el)
            return;
        const v = visN();
        el.innerHTML = `<h2>Nouvelles</h2><p class="mut">Des récits courts à lire d’une traite. Choisissez comment lire : page par page, en défilement ou en PDF.</p>` + (v.length ? v.map(b => {
            const id = esc(b.id)
              , n = (b.chapters || []).filter(c => ok(c.date)).length;
            return `<div class="si">${cover(b)}<div><h3>${esc(b.title)}</h3>${b.subtitle ? `<p class="mut"><i>${esc(b.subtitle)}</i></p>` : ''}<p class="mut">${esc(b.genre || 'Nouvelle')}</p>
  <div class="nvb"><button class="btn" onclick="openBook('${id}')">📖 Page par page</button><button class="btn ghost dk" onclick="openSR('${id}')">📜 Défilement</button><button class="btn ghost dk" onclick="openPDF('${id}')">📄 PDF</button></div></div></div>`
        }
        ).join('') : '<p class="mut">Les premières nouvelles arrivent bientôt.</p>')
    }
    const _r = render;
    render = function() {
        _r.apply(this, arguments);
        nouv()
    }
    ;
    const mb = document.querySelector('header > .ghost');
    if (mb) {
        const o = mb.onclick;
        mb.onclick = function() {
            o && o.apply(this, arguments);
            const a = document.querySelector('#mbox button[onclick*="#lib"]');
            if (a && !document.querySelector('#mbox button[onclick*="#snouv"]'))
                a.insertAdjacentHTML('afterend', '<button class="btn" onclick="go(\'#snouv\')">Nouvelles</button>')
        }
    }
    if (typeof D !== 'undefined' && D)
        nouv();
}
)();
 
