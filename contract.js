/* Écrire à l'auteur depuis le site (avec son email), même pour discuter ou se divertir.
   Côté administrateur : boîte « Messages » avec réponse. */
(function() {
    const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    const g = id => document.getElementById(id);
    const SUBJ = ['Discussion libre', 'Question', 'Pour me divertir', 'Encouragement', 'Idée ou suggestion', 'Collaboration', 'Autre'];
    const fdt = d => {
        try {
            return new Date(d).toLocaleString('fr-FR', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit'
            })
        } catch (_) {
            return ''
        }
    }
    ;
    const tbl = CFG.URL + '/rest/v1/messages_site';
    /* ================= côté visiteur ================= */
    const pub = typeof D !== 'undefined' || document.getElementById('author');
    function section() {
        if (typeof document === 'undefined' || !g('custom'))
            return;
        let el = g('contact');
        if (!el) {
            el = document.createElement('section');
            el.id = 'contact';
            el.className = 'pad white';
            g('custom').after(el)
        }
        const n = (typeof D !== 'undefined' && D && D.site && D.site.penName) || 'l’auteur';
        el.innerHTML = `<h2>Écrire à ${E(n)}</h2><p class="mut">Un mot, une question, une idée, ou simplement pour discuter et vous divertir : écrivez ici. Il suffit de vous connecter avec votre email.</p><div class="row"><button class="btn" onclick="ctWrite()">✉️ Écrire un message</button><button class="btn ghost dk" onclick="ctMine()">💬 Mes messages</button></div>`
    }
    function login(then) {
        M(`<h3>Connexion</h3><p class="mut">Connectez-vous avec votre email pour écrire.</p><div class="chips"><button class="on" id="ct_a" onclick="ctTab('in')">Connexion</button><button id="ct_b" onclick="ctTab('up')">Créer un compte</button></div>
  <div id="ct_n" style="display:none"><label>Nom & prénom</label><input id="ct_nm" maxlength="120" autocomplete="name"></div><label>Email</label><input id="ct_e" type="email" autocomplete="email"><label>Mot de passe</label><input id="ct_p" type="password" autocomplete="current-password" maxlength="72"><p class="err" id="ct_err"></p><button class="btn" id="ct_go">Se connecter</button>`);
        let up = false;
        window.ctTab = t => {
            up = t === 'up';
            g('ct_n').style.display = up ? '' : 'none';
            g('ct_a').className = up ? '' : 'on';
            g('ct_b').className = up ? 'on' : '';
            g('ct_go').textContent = up ? 'Créer mon compte' : 'Se connecter'
        }
        ;
        g('ct_go').onclick = async () => {
            const er = g('ct_err')
              , e = g('ct_e').value.trim()
              , p = g('ct_p').value;
            er.textContent = '';
            if (!e || !p)
                return er.textContent = 'Email et mot de passe obligatoires.';
            try {
                if (up) {
                    const n = g('ct_nm').value.trim();
                    if (!n)
                        return er.textContent = 'Le nom est obligatoire.';
                    const ok = await Cu.signup(n, e, p);
                    if (!ok) {
                        M('<h3>Compte créé ✔</h3><p>Confirmez votre email (message envoyé), puis revenez vous connecter.</p>');
                        return
                    }
                } else
                    await Cu.login(e, p);
                X();
                then && then()
            } catch (x) {
                er.textContent = x.message || 'Erreur'
            }
        }
    }
    const gate = f => (window.Cu && Cu.logged()) ? f() : login(f);
    function write() {
        gate( () => {
            const u = Cu.s() || {};
            M(`<h3>Écrire un message</h3><p class="mut">Connecté : <b>${E(u.email || '')}</b></p><label>Sujet</label><select id="ct_s">${SUBJ.map(s => `<option>${s}</option>`).join('')}</select><label>Votre message</label><textarea id="ct_m" rows="7" maxlength="3000" placeholder="Écrivez librement…"></textarea><p class="err" id="ct_err"></p><button class="btn" id="ct_send">Envoyer</button>`);
            g('ct_send').onclick = async () => {
                const b = g('ct_send')
                  , er = g('ct_err')
                  , body = g('ct_m').value.trim();
                er.textContent = '';
                if (body.length < 2)
                    return er.textContent = 'Écrivez votre message.';
                b.disabled = true;
                b.textContent = 'Envoi…';
                try {
                    const t = await Cu.token()
                      , r = await fetch(tbl, {
                        method: 'POST',
                        headers: {
                            ...Store.H(t),
                            Prefer: 'return=minimal'
                        },
                        body: JSON.stringify({
                            email: u.email,
                            full_name: u.name || '',
                            subject: g('ct_s').value,
                            body
                        })
                    });
                    if (!r.ok)
                        throw Error('Envoi impossible (le SQL « messages » est-il exécuté ?).');
                    M('<h3>Message envoyé ✔</h3><p>Merci ! La réponse apparaîtra dans « Mes messages ».</p><button class="btn" onclick="ctMine()">Mes messages</button>')
                } catch (x) {
                    er.textContent = x.message;
                    b.disabled = false;
                    b.textContent = 'Envoyer'
                }
            }
        }
        )
    }
    async function mine() {
        gate(async () => {
            M('<h3>Mes messages</h3><p class="mut">Chargement…</p>');
            try {
                const t = await Cu.token()
                  , u = Cu.s()
                  , r = await fetch(tbl + '?select=*&order=id.desc&limit=50', {
                    headers: Store.H(t),
                    cache: 'no-store'
                });
                if (!r.ok)
                    throw Error('x');
                const rows = (await r.json()).filter(x => !u.uid || x.user_id == u.uid);
                g('mbox') && (g('mbox').innerHTML = '<h3>Mes messages</h3>' + (rows.map(x => `<div class="card" style="margin:8px 0;text-align:left"><small class="mut">${E(x.subject || '')} · ${fdt(x.created_at)}</small><p style="white-space:pre-wrap">${E(x.body)}</p>${x.reply ? `<div style="border-left:4px solid #0f6b3a;padding-left:10px;margin-top:8px"><small class="mut">Réponse · ${fdt(x.replied_at)}</small><p style="white-space:pre-wrap">${E(x.reply)}</p></div>` : '<small class="mut">En attente de réponse…</small>'}</div>`).join('') || '<p class="mut">Aucun message pour le moment.</p>') + '<button class="btn" onclick="ctWrite()">✉️ Écrire</button><button class="btn ghost" onclick="X()">Fermer</button>')
            } catch (e) {
                g('mbox').innerHTML = '<h3>Mes messages</h3><p class="mut">Impossible de charger pour le moment.</p><button class="btn ghost" onclick="X()">Fermer</button>'
            }
        }
        )
    }
    window.ctWrite = write;
    window.ctMine = mine;
    if (typeof render === 'function') {
        const _r = render;
        render = function() {
            _r.apply(this, arguments);
            section()
        }
    }
    if (typeof D !== 'undefined' && D)
        section();
    try {
        const mb = document.querySelector('header > .ghost');
        if (mb) {
            const o = mb.onclick;
            mb.onclick = function() {
                o && o.apply(this, arguments);
                const a = document.querySelector('#mbox button[onclick*="#shop"]');
                if (a && !document.querySelector('#mbox button[onclick*="#contact"]'))
                    a.insertAdjacentHTML('afterend', '<button class="btn" onclick="go(\'#contact\')">Écrire à l’auteur</button>')
            }
        }
    } catch (_) {}

    /* ================= côté administrateur ================= */
    let MS = [];
    async function load() {
        const el = g('ctadm');
        if (!el)
            return;
        try {
            const t = await Store.token()
              , r = await fetch(tbl + '?select=*&order=id.desc&limit=200', {
                headers: Store.H(t),
                cache: 'no-store'
            });
            if (!r.ok)
                throw Error('x');
            MS = await r.json()
        } catch (e) {
            el.textContent = 'Impossible de charger les messages (le SQL « messages » est-il exécuté ?).';
            return
        }
        const n = MS.filter(x => !x.reply).length
          , sm = g('ctsum');
        if (sm)
            sm.textContent = '💬 Messages des visiteurs' + (n ? ' (' + n + ' sans réponse)' : '');
        el.innerHTML = MS.map(x => `<div class="c"><b>${E(x.full_name || x.email)}</b> <small>· ${E(x.email || '')} · ${E(x.subject || '')} · ${fdt(x.created_at)}</small><p style="white-space:pre-wrap">${E(x.body)}</p>
  <label>Votre réponse</label><textarea class="cr" rows="3">${E(x.reply || '')}</textarea><button onclick="CTA.reply(${x.id},this)">Répondre</button><button class="g" onclick="CTA.del(${x.id})">Effacer</button></div>`).join('') || 'Aucun message pour le moment.'
    }
    window.CTA = {
        async reply(id, b) {
            const c = b.closest('.c')
              , txt = c.querySelector('.cr').value.trim();
            if (!txt)
                return;
            b.disabled = true;
            try {
                const t = await Store.token()
                  , r = await fetch(tbl + '?id=eq.' + id, {
                    method: 'PATCH',
                    headers: Store.H(t),
                    body: JSON.stringify({
                        reply: txt,
                        replied_at: new Date().toISOString(),
                        status: 'répondu'
                    })
                });
                if (!r.ok)
                    throw 0;
                b.textContent = '✔ Envoyé'
            } catch (e) {
                alert('Échec')
            }
            b.disabled = false;
            load()
        },
        async del(id) {
            if (!confirm('Effacer ce message ?'))
                return;
            try {
                const t = await Store.token();
                await fetch(tbl + '?id=eq.' + id, {
                    method: 'DELETE',
                    headers: Store.H(t)
                })
            } catch (e) {}
            load()
        }
    };
    function panel() {
        return `<details ontoggle="if(this.open)CTA.load()"><summary id="ctsum">💬 Messages des visiteurs</summary><small>Les visiteurs connectés avec leur email vous écrivent ici. Votre réponse apparaît dans « Mes messages » sur le site.</small><div id="ctadm">Chargement…</div></details>`
    }
    CTA.load = load;
    if (window.AP && AP.read) {
        const r = AP.read;
        AP.read = function() {
            return r.apply(this, arguments) + panel()
        }
    }
}
)();
          
