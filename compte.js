/* Compte client (email), fiche de commande sur mesure, « Mes demandes », notifications.
   Pour commander (livre existant ou texte sur mesure), il faut être inscrit/connecté avec son email. */
(function() {
    const g$ = id => document.getElementById(id);
    const nice = m => {
        m = String(m || '');
        if (/invalid login/i.test(m))
            return 'Email ou mot de passe incorrect.';
        if (/already registered|already been registered/i.test(m))
            return 'Cet email a déjà un compte. Connectez-vous.';
        if (/at least 6|weak|password/i.test(m) && /6|short|least/i.test(m))
            return 'Mot de passe : 6 caractères minimum.';
        if (/valid email|invalid.*email|email.*invalid/i.test(m))
            return 'Adresse email invalide.';
        if (/not confirmed/i.test(m))
            return 'Confirmez d’abord votre email (voir votre boîte mail).';
        if (/rate limit|too many/i.test(m))
            return 'Trop de tentatives. Réessayez dans quelques minutes.';
        return m || 'Une erreur est survenue.'
    }
    ;

    /* ---------- compte client (session séparée de celle de l'administrateur) ---------- */
    const Cu = {
        s() {
            try {
                return JSON.parse(localStorage.nio_cu)
            } catch (e) {
                return null
            }
        },
        async call(path, body) {
            const r = await fetch(CFG.URL + path, {
                method: 'POST',
                headers: Store.H(),
                body: JSON.stringify(body)
            });
            return {
                ok: r.ok,
                j: await r.json().catch( () => ({}))
            }
        },
        keep(j, name) {
            localStorage.nio_cu = JSON.stringify({
                a: j.access_token,
                r: j.refresh_token,
                e: Date.now() + (j.expires_in || 3600) * 1000 - 60000,
                email: (j.user && j.user.email) || '',
                uid: (j.user && j.user.id) || '',
                name: name || (j.user && j.user.user_metadata && j.user.user_metadata.full_name) || ''
            })
        },
        async login(email, pw) {
            const {j} = await this.call('/auth/v1/token?grant_type=password', {
                email,
                password: pw
            });
            if (!j.access_token)
                throw Error(nice(j.error_description || j.msg || j.message));
            this.keep(j)
        },
        async signup(name, email, pw) {
            const {ok, j} = await this.call('/auth/v1/signup', {
                email,
                password: pw,
                data: {
                    full_name: name
                }
            });
            if (!ok)
                throw Error(nice(j.msg || j.error_description || j.message));
            if (j.access_token) {
                this.keep(j, name);
                return true
            }
            return false
        },
        async token() {
            let s = this.s();
            if (!s)
                throw Error('Non connecté');
            if (Date.now() > s.e) {
                const {j} = await this.call('/auth/v1/token?grant_type=refresh_token', {
                    refresh_token: s.r
                });
                if (!j.access_token) {
                    this.out();
                    throw Error('Session expirée, reconnectez-vous.')
                }
                this.keep(j, s.name);
                s = this.s()
            }
            return s.a
        },
        out() {
            localStorage.removeItem('nio_cu')
        },
        logged() {
            return !!this.s()
        }
    };
    window.Cu = Cu;
    const gate = fn => Cu.logged() ? fn() : loginUI(fn, 'in');

    let CT = {
        then: null,
        tab: 'in'
    };
    function loginUI(then, tab) {
        CT = {
            then,
            tab: tab || 'in'
        };
        const up = CT.tab == 'up';
        M(`<h3>${up ? 'Créer un compte' : 'Connexion'}</h3><p class="mut">Pour commander, connectez-vous avec votre email. Vous suivrez ensuite la réponse de ${esc(D.site.penName)} directement sur le site.</p>
 <div class="chips"><button class="${up ? '' : 'on'}" onclick="cuTab('in')">Connexion</button><button class="${up ? 'on' : ''}" onclick="cuTab('up')">Créer un compte</button></div>
 ${up ? '<label>Nom & prénom</label><input id="cu_n" autocomplete="name" maxlength="120">' : ''}
 <label>Email</label><input id="cu_e" type="email" autocomplete="email" maxlength="160"><label>Mot de passe</label><input id="cu_p" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" maxlength="72">
 <p class="err" id="cu_err"></p><button class="btn" id="cu_go" onclick="cuGo()">${up ? 'Créer mon compte' : 'Se connecter'}</button>${up ? '' : '<button class="btn ghost" onclick="cuForgot()">Mot de passe oublié ?</button>'}`)
    }
    async function cuGo() {
        const up = CT.tab == 'up'
          , er = g$('cu_err')
          , b = g$('cu_go')
          , e = g$('cu_e').value.trim()
          , p = g$('cu_p').value
          , n = up ? g$('cu_n').value.trim() : '';
        er.textContent = '';
        if (up && !n)
            return er.textContent = 'Le nom & prénom est obligatoire.';
        if (!e || !p)
            return er.textContent = 'Email et mot de passe obligatoires.';
        b.disabled = true;
        const t = b.textContent;
        b.textContent = 'Patientez…';
        try {
            if (up) {
                const inn = await Cu.signup(n, e, p);
                if (!inn) {
                    M(`<h3>Compte créé ✔</h3><p>Un email de confirmation vient d’être envoyé à <b>${esc(e)}</b>. Cliquez sur le lien, puis revenez vous connecter.</p>`);
                    return
                }
            } else
                await Cu.login(e, p);
            X();
            toast('Bienvenue !');
            const f = CT.then;
            CT.then = null;
            f && f();
            cmCheck()
        } catch (x) {
            er.textContent = x.message;
            b.disabled = false;
            b.textContent = t
        }
    }
    async function cuForgot() {
        const e = g$('cu_e').value.trim()
          , er = g$('cu_err');
        if (!e)
            return er.textContent = 'Entrez votre email ci-dessus.';
        try {
            await Cu.call('/auth/v1/recover', {
                email: e
            });
            er.style.color = '#0a7a3c';
            er.textContent = 'Email envoyé : suivez le lien pour changer votre mot de passe.'
        } catch (x) {
            er.textContent = 'Envoi impossible.'
        }
    }
    function account() {
        if (!Cu.logged())
            return loginUI(null, 'in');
        const u = Cu.s();
        M(`<h3>Mon compte</h3><p>${esc(u.name || '')}<br><b>${esc(u.email)}</b></p><button class="btn" onclick="X();cmMine()">💌 Mes demandes</button><button class="btn" onclick="X();custom('Livre')">✍️ Nouvelle commande</button><button class="btn ghost" onclick="cuOut()">Se déconnecter</button>`)
    }
    const cuOut = () => {
        Cu.out();
        X();
        toast('Déconnecté')
    }
    ;
    Object.assign(window, {
        cuTab: t => loginUI(CT.then, t),
        cuGo,
        cuForgot,
        account,
        cuOut
    });

    /* ---------- commander un livre existant : connexion obligatoire ---------- */
    const _order = order;
    order = function(id) {
        X();
        gate( () => _order(id))
    }
    ;
    custom = function(t) {
        X();
        gate( () => cmForm(t || 'Livre'))
    }
    ;

    /* ---------- fiche de commande sur mesure ---------- */
    const KIND = {
        Livre: {
            t: 'TITRE LIVRE',
            c: 'JE SOUHAITE (NOMBRE DE CHAPITRES)',
            cs: 'NOMBRE DE CHAPITRES'
        },
        'Poème': {
            t: 'TITRE DU POÈME',
            c: 'JE SOUHAITE (NOMBRE DE STROPHES)',
            cs: 'NOMBRE DE STROPHES'
        },
        Essai: {
            t: 'TITRE DE L’ESSAI',
            c: '',
            cs: ''
        }
    };
    let CM = {
        kind: 'Livre'
    };
    function cmForm(k) {
        CM = {
            kind: KIND[k] ? k : 'Livre'
        };
        const u = Cu.s() || {}
          , S = D.site;
        const items = [...vis().map(b => ({
            v: b.title,
            t: '📘 ' + b.title,
            sub: b.genre
        })), ...(typeof vr == 'function' ? vr() : []).map(r => ({
            v: 'Recueil : ' + r.title,
            t: '🪶 ' + r.title,
            sub: 'Recueil de poèmes'
        }))];
        let el = g$('cmf');
        if (!el) {
            el = document.createElement('div');
            el.id = 'cmf';
            document.body.appendChild(el);
            el.addEventListener('input', e => {
                if (e.target.id == 'cf_m')
                    e.target.dataset.e = 1;
                else
                    cmUpd()
            }
            );
            el.addEventListener('change', e => {
                if (e.target.classList.contains('cf_b')) {
                    if (e.target.checked)
                        g$('cf_none').checked = false;
                    else if (!el.querySelector('.cf_b:checked'))
                        g$('cf_none').checked = true
                } else if (e.target.id == 'cf_none') {
                    if (e.target.checked)
                        el.querySelectorAll('.cf_b').forEach(c => c.checked = false);
                    else if (!el.querySelector('.cf_b:checked'))
                        e.target.checked = true
                }
                cmUpd()
            }
            )
        }
        el.className = '';
        el.innerHTML = `<div class="cmf-top"><button class="ghost" onclick="cmClose()">Fermer</button><b>Fiche de commande</b></div><div class="cmf-body"><div class="cmf-sheet">
 <p class="cmf-brand">${esc(S.penName)} · <i>${esc(S.tagline)}</i></p><h2>FICHE DE COMMANDE</h2><p class="mut">Remplissez cette feuille comme sur du papier. Puis envoyez-la sur WhatsApp ou directement sur le site.</p>
 <div class="cmf-k">${Object.keys(KIND).map(x => `<button type="button" data-k="${x}" onclick="cmKind('${x}')">${x == 'Livre' ? '📘' : x == 'Essai' ? '📝' : '🪶'} ${x}</button>`).join('')}</div>
 <label>NOM &amp; PRÉNOM *</label><input id="cf_n" maxlength="120" value="${esc(u.name || '')}" autocomplete="name">
 <label id="cf_tl">TITRE LIVRE *</label><input id="cf_t" maxlength="160">
 <label>DEUXIÈME TITRE</label><input id="cf_t2" maxlength="160" placeholder="(facultatif)">
 <label>GENRE LITTÉRAIRE</label><input id="cf_g" list="cf_gl" maxlength="80" placeholder="Roman, conte, fable, poésie, drame…"><datalist id="cf_gl"><option>Roman</option><option>Conte</option><option>Fable</option><option>Nouvelle</option><option>Drame</option><option>Poésie</option><option>Romance</option><option>Récit de vie</option><option>Motivation</option><option>Essai</option></datalist>
 <label>COMME JE LE VEUX</label><textarea id="cf_d" rows="5" maxlength="2500" placeholder="Décrivez l’histoire, le ton, les personnages, pour qui c’est, le message à passer…"></textarea>
 <div id="cf_cw"><label id="cf_cl">JE SOUHAITE (NOMBRE DE CHAPITRES)</label><input id="cf_c" type="number" min="1" max="500" inputmode="numeric"></div>
 <label>WHATSAPP (facultatif)</label><input id="cf_p" maxlength="40" placeholder="ex : 509 4370 1306" inputmode="tel">
 <h3 class="cmf-h">Parmi mes livres déjà écrits</h3><p class="mut">Cochez ceux qui ressemblent le plus à ce que vous voulez. Si aucun ne convient, « Aucun » reste coché.</p>
 <div class="cmf-bks">${items.map(i => `<label class="cmf-bk"><input type="checkbox" class="cf_b" value="${esc(i.v)}"><span><b>${esc(i.t)}</b><small>${esc(i.sub || '')}</small></span></label>`).join('')}<label class="cmf-bk"><input type="checkbox" id="cf_none" checked><span><b>❌ AUCUN</b><small>Aucun de ces livres ne correspond à ma demande</small></span></label></div>
 <label>APERÇU DE LA FICHE (vous pouvez la modifier)</label><textarea id="cf_m" rows="16"></textarea>
 <p class="err" id="cf_err"></p>
 <button class="btn" onclick="cmSendWA()">📲 Envoyer sur WhatsApp</button><button class="btn" id="cf_site" onclick="cmSendSite()" style="background:#0f1b3d">🔔 Envoyer sur le site (notification à ${esc(S.penName)})</button>
 <p class="mut" style="text-align:center">Connecté : ${esc(u.email || '')} · <a href="#" onclick="cuOut();cmClose();return false">changer de compte</a></p></div></div>`;
        cmKind(CM.kind);
        el.classList.add('on');
        document.body.classList.add('cmf-open')
    }
    function cmKind(k) {
        CM.kind = k;
        const K = KIND[k];
        document.querySelectorAll('#cmf .cmf-k button').forEach(b => b.classList.toggle('on', b.dataset.k == k));
        g$('cf_tl').textContent = K.t + ' *';
        g$('cf_cw').style.display = k == 'Essai' ? 'none' : '';
        g$('cf_cl').textContent = K.c;
        cmUpd()
    }
    function cmRead() {
        const g = id => ((g$(id) || {}).value || '').trim()
          , kind = CM.kind
          , c = g('cf_c');
        const v = {
            kind,
            nom: g('cf_n'),
            titre: g('cf_t'),
            titre2: g('cf_t2'),
            genre: g('cf_g'),
            details: g('cf_d'),
            phone: g('cf_p'),
            count: null,
            chosen: [...document.querySelectorAll('#cmf .cf_b:checked')].map(x => x.value)
        };
        if (kind != 'Essai' && c) {
            const n = parseInt(c, 10);
            if (n >= 1 && n <= 500)
                v.count = n;
            else
                v.err = 'Le nombre doit être entre 1 et 500.'
        }
        if (!v.titre)
            v.err = v.err || 'Le titre est obligatoire.';
        if (!v.nom)
            v.err = v.err || 'Le nom & prénom est obligatoire.';
        return v
    }
    function cmSheet(v) {
        const S = D.site
          , u = Cu.s() || {}
          , L = '━━━━━━━━━━━━━━━━━━━━'
          , K = KIND[v.kind]
          , a = [`Bonjour ${S.authorName}, connu sous le nom de plume ${S.penName} ${S.tagline},`, '', `Je m’appelle ${v.nom || '…'} et je vous écris depuis votre site. Voici ma fiche de commande :`, '', L, 'FICHE DE COMMANDE', L, `TYPE DE TEXTE : ${v.kind.toUpperCase()}`, `NOM & PRÉNOM : ${v.nom}`, `${K.t.replace('’', "'")} : ${v.titre}`, `DEUXIÈME TITRE : ${v.titre2 || '—'}`, `GENRE LITTÉRAIRE : ${v.genre || '—'}`, `COMME JE LE VEUX : ${v.details || '—'}`];
        if (v.kind != 'Essai')
            a.push(`JE SOUHAITE (${K.cs}) : ${v.count || '—'}`);
        a.push(`LIVRES DÉJÀ ÉCRITS QUI ME CONVIENNENT : ${v.chosen.length ? v.chosen.join(' ; ') : 'AUCUN'}`, `EMAIL : ${u.email || '—'}`);
        if (v.phone)
            a.push(`WHATSAPP : ${v.phone}`);
        a.push(L, '', 'Merci, et à très bientôt.', v.nom);
        return a.join('\n')
    }
    function cmUpd() {
        const m = g$('cf_m');
        if (!m || m.dataset.e)
            return;
        m.value = cmSheet(cmRead())
    }
    const cmClose = () => {
        const e = g$('cmf');
        if (e)
            e.classList.remove('on');
        document.body.classList.remove('cmf-open')
    }
    ;
    function cmSendWA() {
        const v = cmRead()
          , er = g$('cf_err');
        er.textContent = v.err || '';
        if (v.err)
            return;
        wa(g$('cf_m').value)
    }
    async function cmSendSite() {
        const v = cmRead()
          , er = g$('cf_err')
          , b = g$('cf_site');
        er.textContent = v.err || '';
        if (v.err)
            return;
        const t0 = b.textContent;
        b.disabled = true;
        b.textContent = 'Envoi en cours…';
        try {
            const t = await Cu.token()
              , u = Cu.s()
              , body = {
                email: u.email,
                full_name: v.nom,
                phone: v.phone || null,
                kind: v.kind,
                title: v.titre,
                subtitle: v.titre2 || null,
                genre: v.genre || null,
                details: v.details || null,
                count: v.count,
                chosen: v.chosen.join(' | ') || 'AUCUN'
            };
            const r = await fetch(CFG.URL + '/rest/v1/commandes', {
                method: 'POST',
                headers: {
                    ...Store.H(t),
                    Prefer: 'return=minimal'
                },
                body: JSON.stringify(body)
            });
            if (!r.ok)
                throw Error('Envoi impossible pour le moment. Réessayez, ou utilisez WhatsApp.');
            window.__sheet = g$('cf_m').value;
            cmClose();
            M(`<h3>Demande envoyée ✔</h3><p>${esc(D.site.penName)} a reçu votre fiche. Sa réponse (et la date de disponibilité) apparaîtra dans « Mes demandes ».</p><button class="btn" onclick="X();cmMine()">Voir mes demandes</button><button class="btn" onclick="wa(window.__sheet)">Prévenir aussi sur WhatsApp</button>`)
        } catch (x) {
            er.textContent = x.message || 'Erreur';
            b.disabled = false;
            b.textContent = t0
        }
    }

     /* ---------- Mes demandes ---------- */
    const ST = {
        nouveau: 'Envoyée',
        'en cours': 'En cours d’écriture',
        'terminé': 'Terminée',
        disponible: 'Disponible'
    };
    async function cmMine() {
        if (!Cu.logged())
            return loginUI(cmMine, 'in');
        M('<h3>Mes demandes</h3><p class="mut">Chargement…</p>');
        try {
            const t = await Cu.token()
              , r = await fetch(CFG.URL + '/rest/v1/commandes?select=*&order=id.desc&limit=50', {
                headers: Store.H(t),
                cache: 'no-store'
            });
            if (!r.ok)
                throw Error('x');
            const rows = (await r.json()).filter(x => x.user_id == Cu.s().uid || !Cu.s().uid);
            const last = rows.reduce( (m, x) => x.reply_at && x.reply_at > m ? x.reply_at : m, '');
            if (last)
                localStorage.nio_cu_seen = last;
            $('#mbox').innerHTML = '<h3>Mes demandes</h3>' + (rows.map(x => `<div class="cmq"><b>${esc(x.title)}</b> <span class="chip">${esc(ST[x.status] || x.status)}</span><small class="mut" style="display:block">${esc(x.kind)} · ${fdt(x.created_at)}${x.genre ? ' · ' + esc(x.genre) : ''}${x.count ? ' · ' + x.count + (x.kind == 'Poème' ? ' strophes' : ' chapitres') : ''}</small>${x.available_on ? `<p>📅 <b>Disponible le ${fd(x.available_on)}</b></p>` : ''}${x.reply ? `<div class="cmr"><b>✍️ ${esc(D.site.penName)} :</b><p>${esc(x.reply)}</p></div>` : '<small class="mut">En attente de réponse…</small>'}</div>`).join('') || '<p class="mut">Aucune demande pour le moment.</p>') + '<button class="btn" onclick="X();custom(\'Livre\')">✍️ Nouvelle commande</button><button class="btn ghost" onclick="X()">Fermer</button>'
        } catch (e) {
            $('#mbox').innerHTML = '<h3>Mes demandes</h3><p class="mut">Impossible de charger pour le moment (le SQL « commandes » est-il exécuté ?).</p><button class="btn ghost" onclick="X()">Fermer</button>'
        }
    }
    async function cmCheck() {
        try {
            if (Cu.logged()) {
                const t = await Cu.token()
                  , r = await fetch(CFG.URL + '/rest/v1/commandes?select=reply_at,available_on&order=reply_at.desc.nullslast&limit=1', {
                    headers: Store.H(t)
                });
                if (r.ok) {
                    const j = await r.json()
                      , l = j[0] && j[0].reply_at;
                    if (l && l > (localStorage.nio_cu_seen || ''))
                        toast('💌 ' + D.site.penName + ' a répondu à votre demande : Menu > Mon compte > Mes demandes')
                }
            }
            if (Store.logged() && !CFG.LOCAL) {
                const t = await Store.token()
                  , r = await fetch(CFG.URL + '/rest/v1/commandes?select=id&status=eq.nouveau', {
                    headers: Store.H(t)
                });
                if (r.ok) {
                    const n = (await r.json()).length;
                    if (n)
                        toast('💌 ' + n + ' nouvelle(s) commande(s) à traiter dans l’administration')
                }
            }
        } catch (e) {}
    }
    Object.assign(window, {
        cmForm,
        cmKind,
        cmClose,
        cmSendWA,
        cmSendSite,
        cmMine
    });

    /* ---------- section d'accueil « sur commande » plus belle ---------- */
    function customSec() {
        const el = $('#custom');
        if (!el)
            return;
        el.innerHTML = D.services.custom ? `<div class="cmx"><h2>Un texte écrit rien que pour vous</h2><p>Un livre, un poème ou un essai sur mesure, écrit par ${esc(D.site.penName)}. Remplissez la fiche de commande comme une feuille de papier, puis envoyez-la sur WhatsApp ou directement sur le site.</p>
 <ol class="cmx-s"><li><b>1</b> Connectez-vous avec votre email</li><li><b>2</b> Remplissez la fiche (titre, genre, ce que vous voulez…)</li><li><b>3</b> Recevez la réponse et la date de disponibilité</li></ol>
 <div class="row"><button class="btn" onclick="custom('Livre')">📘 Un livre</button><button class="btn" onclick="custom('Poème')">🪶 Un poème</button><button class="btn" onclick="custom('Essai')">📝 Un essai</button></div><div class="row"><button class="btn ghost" onclick="cmMine()">💌 Mes demandes</button><button class="btn ghost" onclick="account()">👤 Mon compte</button></div></div>` : ''
    }
    let first = true;
    const _r = render;
    render = function() {
        _r.apply(this, arguments);
        customSec();
        if (first) {
            first = false;
            cmCheck()
        }
    }
    ;
    const mb = document.querySelector('header > .ghost')
      , pm = mb && mb.onclick;
    if (mb)
        mb.onclick = () => {
            if (pm)
                pm();
            const m = g$('mbox');
            if (m && m.lastElementChild)
                m.lastElementChild.insertAdjacentHTML('beforebegin', '<button class="btn" onclick="X();custom(\'Livre\')">✍️ Commander un texte</button><button class="btn" onclick="account()">👤 Mon compte</button>')
        }
        ;
    if (typeof D !== 'undefined' && D) {
        customSec();
        if (first) {
            first = false;
            cmCheck()
        }
    }
}
)();
