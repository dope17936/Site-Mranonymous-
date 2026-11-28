/* Commentaires sous chaque livre et chaque chapitre, avec réponses de l'administrateur.
   Réutilise le système existant (Soc) : clé « book:ID » pour un livre, « chap:ID:N » pour un chapitre. */
(function() {
    const fdt2 = d => d ? new Date(d).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    }) : '';
    const nm = () => {
        try {
            return localStorage.nio_name || (JSON.parse(localStorage.nio_cu || 'null') || {}).name || ''
        } catch (e) {
            return ''
        }
    }
    ;

    Soc.reply = CFG.LOCAL ? async (id, t) => {
        localStorage.nio_cm = JSON.stringify(LJ('nio_cm', []).map(c => c.id == id ? {
            ...c,
            reply: t || null,
            reply_at: t ? new Date().toISOString() : null
        } : c))
    }
    : async (id, t) => {
        const tok = await Store.token()
          , r = await fetch(CFG.URL + '/rest/v1/book_comments?id=eq.' + id, {
            method: 'PATCH',
            headers: {
                ...Store.H(tok),
                Prefer: 'return=minimal'
            },
            body: JSON.stringify({
                reply: t || null,
                reply_at: t ? new Date().toISOString() : null
            })
        });
        if (!r.ok)
            throw Error('x')
    }
    ;

    const cmList = (rows, adm) => rows.map(x => `<div class="cmi"><b>${esc(x.name)}</b> <small class="mut">${fdt2(x.created_at)}</small><p>${esc(x.body)}</p>${x.reply ? `<div class="cmr"><b>✍️ ${esc(D.site.penName)} :</b><p>${esc(x.reply)}</p></div>` : ''}${adm ? `<textarea rows="2" placeholder="Répondre en tant que ${esc(D.site.penName)}…">${esc(x.reply || '')}</textarea><button onclick="cmReply(${x.id},this)">${x.reply ? 'Modifier la réponse' : 'Répondre'}</button> <button onclick="cmDel(${x.id},this)">Supprimer</button>` : ''}</div>`).join('') || '<p class="mut">Soyez le premier à commenter.</p>';
    const cmForm = () => `<div class="form"><label>Votre nom</label><input class="cmn" value="${esc(nm())}" maxlength="60"><label>Votre commentaire</label><textarea class="cmb" rows="3" maxlength="1000"></textarea><button class="btn" onclick="cmSend(this)">Commenter</button></div>`;

    async function cmRender(z, k) {
        z.dataset.k = k;
        z.innerHTML = '<p class="mut">Chargement…</p>';
        let rows;
        try {
            rows = await Soc.comments(k)
        } catch (e) {
            z.innerHTML = '<p class="mut">Les commentaires seront bientôt disponibles.</p>';
            return
        }
        z.innerHTML = `<div class="cml">${cmList(rows, Store.logged())}</div>` + cmForm();
        const b = z.previousElementSibling;
        if (b && b.dataset && b.dataset.k)
            b.textContent = b.textContent.replace(/\s*\(\d+\)$/, '') + ' (' + rows.length + ')'
    }
    function cmOpen(btn) {
        const z = btn.nextElementSibling;
        if (!z.classList.contains('hide')) {
            z.classList.add('hide');
            return
        }
        z.classList.remove('hide');
        cmRender(z, btn.dataset.k)
    }
    const cmRefresh = btn => {
        const z = btn.closest('.cmz');
        z ? cmRender(z, z.dataset.k) : refreshEng()
    }
    ;
    async function cmSend(btn) {
        const z = btn.closest('.cmz')
          , n = z.querySelector('.cmn').value.trim()
          , b = z.querySelector('.cmb').value.trim();
        if (!n || !b)
            return toast('Nom et commentaire obligatoires');
        try {
            await Soc.add(z.dataset.k, n, b);
            localStorage.nio_name = n;
            cmRender(z, z.dataset.k)
        } catch (e) {
            toast('Envoi impossible pour le moment')
        }
    }
    async function cmReply(id, btn) {
        const t = btn.closest('.cmi').querySelector('textarea').value.trim();
        try {
            await Soc.reply(id, t);
            toast(t ? 'Réponse publiée' : 'Réponse retirée');
            cmRefresh(btn)
        } catch (e) {
            toast('Échec : la colonne « reply » existe-t-elle ? (SQL)')
        }
    }
    async function cmDel(id, btn) {
        if (!confirm('Supprimer ce commentaire ?'))
            return;
        try {
            await Soc.del(id);
            cmRefresh(btn)
        } catch (e) {
            toast('Suppression impossible')
        }
    }
    function cmFlip() {
        const b = R.b
          , c = R.c;
        M(`<h3>Commentaires</h3><p><b>Ce chapitre : ${esc(b.chapters[c].title)}</b></p><div><button class="sr-cmb" data-k="chap:${esc(b.id)}:${c}" onclick="cmOpen(this)">💬 Voir / commenter ce chapitre</button><div class="cmz hide"></div></div><p><b>Le livre : ${esc(b.title)}</b></p><div><button class="sr-cmb" data-k="book:${esc(b.id)}" onclick="cmOpen(this)">💬 Voir / commenter le livre</button><div class="cmz hide"></div></div>`)
    }
    Object.assign(window, {
        cmOpen,
        cmSend,
        cmReply,
        cmDel,
        cmFlip
    });

    /* le bloc de commentaires de la fiche livre affiche maintenant les réponses */
    refreshEng = async function() {
        const k = CK;
        try {
            const [l,c] = await Promise.all([Soc.likes(k), Soc.comments(k)]);
            if (k != CK)
                return;
            $('#lc').textContent = l.count;
            $('#lk').classList.toggle('on', l.liked);
            $('#cml').innerHTML = cmList(c, Store.logged())
        } catch (e) {
            const m = $('#cml');
            if (m)
                m.textContent = 'J’aime et commentaires seront bientôt disponibles.'
        }
    }
    ;

    const rh = document.querySelector('.rh2');
    if (rh)
        rh.insertAdjacentHTML('beforeend', '<button class="ghost" onclick="cmFlip()">💬</button>');
}
)();
      
