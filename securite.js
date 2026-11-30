/* securite.js : TOUTE la sécurité dans un seul fichier. Ajoutez-le au site et une seule ligne dans index.html / admin.html. */
/* Garde de domaine : ce site ne fonctionne que sur les adresses officielles.
   Sur une copie, il signale l'intrusion à l'administrateur et n'affiche plus aucune donnée. */
(function() {
    var OK = ['livre-nio-gvisionnaireobstineinspirat.netlify.app', 'nio-g-inspiration.netlify.app', 'univers-des-inspirations.netlify.app', 'dope17936.github.io/Site-Mranonymous-/', 'localhost', '127.0.0.1']
      , h = location.hostname.toLowerCase();
    window.__nf = window.fetch;
    if (OK.indexOf(h) > -1 || /(^|--)(livre-nio-gvisionnaireobstineinspirat|nio-g-inspiration|univers-des-inspirations)\.netlify\.app$/.test(h) || location.protocol === 'file:')
        return;
    try {
        var C = window.CFG;
        if (C && C.URL)
            window.__nf(C.URL + '/rest/v1/security_events', {
                method: 'POST',
                headers: {
                    apikey: C.KEY,
                    'Content-Type': 'application/json',
                    Prefer: 'return=minimal'
                },
                body: JSON.stringify({
                    kind: 'copie',
                    host: h,
                    detail: location.href.slice(0, 250),
                    ua: navigator.userAgent.slice(0, 250)
                })
            }).catch(function() {})
    } catch (e) {}
    try {
        window.fetch = function() {
            return Promise.reject(new Error('domaine non autorisé'))
        }
        ;
        if (window.XMLHttpRequest)
            window.XMLHttpRequest = function() {
                throw new Error('domaine non autorisé')
            }
    } catch (e) {}
    document.title = 'Copie non autorisée';
    function show() {
        document.body.innerHTML = '<div style="font:18px/1.6 system-ui;max-width:520px;margin:14vh auto;padding:24px;text-align:center"><h1 style="font-size:24px">Contenu protégé</h1><p>Ce site est une copie non autorisée. Les textes appartiennent à leur auteur.</p></div>'
    }
    if (document.body)
        show();
    else
        document.addEventListener('DOMContentLoaded', show);
}
)();

/* Sécurité administrateur : 3 verrous (mot de passe + photo-clé + empreinte), alertes vers le téléphone.
   Utilisé par le site bibliothèque ET par Univers des inspirations. */
(function() {
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    const enc = new TextEncoder();
    const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const css = 'width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:2px solid #c9d1ea;border-radius:10px;margin:6px 0';
    const btn = 'border:0;border-radius:10px;padding:12px 16px;font:700 15px system-ui;cursor:pointer;margin:6px 6px 0 0;';
    function box(html) {
        let o = document.getElementById('secu2');
        if (!o) {
            o = document.createElement('div');
            o.id = 'secu2';
            o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1229ee;display:flex;align-items:center;justify-content:center;padding:16px;font:16px/1.5 system-ui,sans-serif;overflow:auto';
            document.body.appendChild(o)
        }
        o.innerHTML = `<div style="background:#fff;color:#111;border-radius:16px;max-width:400px;width:100%;padding:22px;box-shadow:0 20px 60px #000a;margin:auto">${html}</div>`;
        return o
    }
    const close = () => {
        const o = document.getElementById('secu2');
        if (o)
            o.remove()
    }
    ;

    const ADM = String((typeof CFG !== 'undefined' && CFG.ADMIN) || 'niogvisionnaireobstine@gmail.com').toLowerCase();
    const S = window.SECU = {
        /* empreinte numérique d'une photo : ses octets exacts (donc la photo ORIGINALE de la galerie) */
        async photoHash(file) {
            let buf;
            try {
                buf = await file.arrayBuffer()
            } catch (e) {
                buf = await new Promise( (ok, ko) => {
                    const r = new FileReader();
                    r.onload = () => ok(r.result);
                    r.onerror = () => ko(r.error);
                    r.readAsArrayBuffer(file)
                }
                )
            }
            return hex(await crypto.subtle.digest('SHA-256', buf))
        },
        /* mot de passe réel envoyé au serveur = combinaison du mot de passe tapé et de la photo (43 caractères) */
        async derive(pw, ph) {
            return b64u(await crypto.subtle.digest('SHA-256', enc.encode(pw + '|' + ph))).slice(0, 43)
        },
        askPhoto() {
            return new Promise(ok => {
                const o = box(`<h3 style="margin:0 0 6px">📷 Photo-clé <small style="font-weight:400">(étape 2 sur 3)</small></h3><p style="margin:0 0 8px;font-size:14px">Choisissez dans la galerie <b>votre photo spéciale</b> (la photo originale, pas une copie reçue par WhatsApp).</p>
   <input id="sph" type="file" accept="image/*" style="display:none"><button id="spb" style="${btn}background:#0f6b3a;color:#fff">Choisir la photo dans la galerie</button><div id="spn" style="font-size:14px;margin:6px 0;min-height:20px"></div>
   <button id="spo" style="${btn}background:#1a73e8;color:#fff" disabled>Continuer</button><button id="spx" style="${btn}background:#e5e7eb;color:#111">Annuler</button>`);
                let ph = null;
                const f = o.querySelector('#sph');
                o.querySelector('#spb').onclick = () => f.click();
                f.onchange = async () => {
                    if (!f.files[0])
                        return;
                    ph = await S.photoHash(f.files[0]);
                    o.querySelector('#spn').textContent = '✔ ' + f.files[0].name;
                    o.querySelector('#spo').disabled = false
                }
                ;
                o.querySelector('#spo').onclick = () => {
                    close();
                    ok(ph)
                }
                ;
                o.querySelector('#spx').onclick = () => {
                    close();
                    ok(null)
                }
            }
            )
        },
        /* empreinte digitale / visage de CET appareil (WebAuthn) */
        hasFinger() {
            try {
                return !!localStorage.sec_cred
            } catch (_) {
                return false
            }
        },
        async finger() {
            if (!S.hasFinger()) {
                await S.fingerOn();
                return
            }
            const id = unb64u(localStorage.sec_cred);
            await navigator.credentials.get({
                publicKey: {
                    challenge: crypto.getRandomValues(new Uint8Array(32)),
                    allowCredentials: [{
                        id,
                        type: 'public-key'
                    }],
                    userVerification: 'required',
                    timeout: 60000
                }
            })
        },
        async fingerOn() {
            if (!window.PublicKeyCredential)
                throw new Error('Cet appareil ne gère pas l’empreinte dans le navigateur.');
            const c = await navigator.credentials.create({
                publicKey: {
                    rp: {
                        name: 'NIO_G'
                    },
                    user: {
                        id: crypto.getRandomValues(new Uint8Array(16)),
                        name: 'admin',
                        displayName: 'Admin'
                    },
                    challenge: crypto.getRandomValues(new Uint8Array(32)),
                    pubKeyCredParams: [{
                        type: 'public-key',
                        alg: -7
                    }, {
                        type: 'public-key',
                        alg: -257
                    }],
                    authenticatorSelection: {
                        authenticatorAttachment: 'platform',
                        userVerification: 'required',
                        residentKey: 'discouraged'
                    },
                    timeout: 60000
                }
            });
            localStorage.sec_cred = b64u(c.rawId)
        },
        /* connexion administrateur : doTok(motDePasse) renvoie la réponse de Supabase */
        async login(email, pw, doTok) {
            if (!pw)
                throw new Error('Mot de passe obligatoire');
            const ph = await S.askPhoto();
            if (!ph)
                throw new Error('La photo-clé est obligatoire');
            let j;
            try {
                j = await doTok(await S.derive(pw, ph))
            } catch (e) {
                S.report('login_fail', email);
                throw new Error('Accès refusé : email, mot de passe ou photo incorrect')
            }
            /* étape 3 : l'empreinte est OBLIGATOIRE (première fois sur cet appareil : on l'enregistre) */
            try {
                if (S.hasFinger())
                    await S.finger();
                else
                    await S.fingerOn()
            } catch (e) {
                S.report('empreinte_fail', email);
                throw new Error('Empreinte obligatoire : accès refusé.')
            }
            S.report('login_ok', email);
            S.idleStart();
            return j
        },
        idleStart() {
            if (S._i)
                return;
            S._i = 1;
            S.idle(15, () => S.logout(true))
        },
        logout(reload) {
            try {
                localStorage.removeItem('nio_sess');
                const u = JSON.parse(localStorage.uni_s || 'null');
                if (u && String(u.email).toLowerCase() === ADM)
                    localStorage.removeItem('uni_s')
            } catch (_) {}
            if (reload)
                location.reload()
        },
        /* alerte envoyée au serveur (puis au téléphone) */
        report(kind, detail) {
            try {
                if (typeof CFG === 'undefined' || CFG.LOCAL)
                    return;
                const f = window.__nf || window.fetch;
                f(CFG.URL + '/rest/v1/security_events', {
                    method: 'POST',
                    headers: {
                        apikey: CFG.KEY,
                        'Content-Type': 'application/json',
                        Prefer: 'return=minimal'
                    },
                    body: JSON.stringify({
                        kind,
                        host: location.hostname,
                        detail: String(detail || '').slice(0, 250),
                        ua: navigator.userAgent.slice(0, 250)
                    })
                }).catch( () => {}
                )
            } catch (_) {}
        },
        tok() {
            return (typeof Store !== 'undefined' && Store.token) ? Store.token() : tok()
        },
        /* panneau « Sécurité » de l'administrateur */
        panel() {
            const o = box(`<h3 style="margin:0 0 8px">🔐 Sécurité</h3>
   <button id="p1" style="${btn}background:#0f6b3a;color:#fff;width:100%">📷 Activer ou changer la photo-clé</button>
   <button id="p2" style="${btn}background:#1a73e8;color:#fff;width:100%">👆 ${S.hasFinger() ? 'Empreinte déjà activée sur cet appareil' : 'Activer l’empreinte sur cet appareil'}</button>
   <div id="pm" style="font-size:14px;min-height:20px;margin-top:8px"></div><button id="px" style="${btn}background:#e5e7eb;color:#111">Fermer</button>`);
            const m = t => o.querySelector('#pm').textContent = t;
            o.querySelector('#px').onclick = close;
            o.querySelector('#p2').onclick = async () => {
                if (S.hasFinger())
                    return m('L’empreinte est déjà exigée sur cet appareil.');
                try {
                    await S.fingerOn();
                    m('✔ Empreinte activée. Elle sera demandée à chaque connexion sur cet appareil.')
                } catch (e) {
                    m('Échec : ' + (e.message || 'refusé'))
                }
            }
            ;
            o.querySelector('#p1').onclick = () => {
                o.firstChild.innerHTML = `<h3 style="margin:0 0 6px">📷 Photo-clé</h3><p style="font-size:13px;margin:0 0 6px"><b>Important :</b> après cela, il faudra à chaque connexion : votre mot de passe <b>+</b> cette photo exacte. Gardez la photo originale en lieu sûr (pas de copie compressée). Si vous la perdez, la réinitialisation se fait dans Supabase (Authentication → Users).</p>
    <label style="font-size:13px">Mot de passe à utiliser (tapez-le deux fois)</label><input id="a1" type="password" style="${css}" autocomplete="new-password"><input id="a2" type="password" style="${css}" autocomplete="new-password">
    <input id="sph" type="file" accept="image/*" style="display:none"><button id="spb" style="${btn}background:#0f6b3a;color:#fff">Choisir la photo-clé</button><span id="spn" style="font-size:13px"></span>
    <div id="pm" style="color:#b3261e;font-size:14px;min-height:20px"></div><button id="ok" style="${btn}background:#0f6b3a;color:#fff">Enregistrer</button><button id="px" style="${btn}background:#e5e7eb;color:#111">Annuler</button>`;
                const f = o.querySelector('#sph');
                let PH = null;
                o.querySelector('#spb').onclick = () => f.click();
                f.onchange = async () => {
                    PH = null;
                    const n = o.querySelector('#spn');
                    if (!f.files[0]) {
                        n.textContent = '';
                        return
                    }
                    n.textContent = 'Lecture…';
                    try {
                        PH = await S.photoHash(f.files[0]);
                        n.textContent = '✔ ' + f.files[0].name
                    } catch (x) {
                        n.textContent = '⚠ Photo illisible : choisissez-la à nouveau (depuis « Galerie » / « Photos »)'
                    }
                }
                ;
                o.querySelector('#px').onclick = close;
                o.querySelector('#ok').onclick = async () => {
                    const p = o.querySelector('#a1').value
                      , q = o.querySelector('#a2').value
                      , e = o.querySelector('#pm');
                    if (p.length < 8)
                        return e.textContent = 'Mot de passe : 8 caractères minimum.';
                    if (p !== q)
                        return e.textContent = 'Les deux mots de passe sont différents.';
                    if (!PH)
                        return e.textContent = 'Choisissez la photo (puis attendez le ✔).';
                    try {
                        const np = await S.derive(p, PH)
                          , t = await S.tok();
                        const r = await fetch(CFG.URL + '/auth/v1/user', {
                            method: 'PUT',
                            headers: {
                                apikey: CFG.KEY,
                                'Content-Type': 'application/json',
                                Authorization: 'Bearer ' + t
                            },
                            body: JSON.stringify({
                                password: np
                            })
                        });
                        if (!r.ok) {
                            const j = await r.json().catch( () => ({}))
                              , m = j.msg || j.message || 'refusé';
                            if (/different from the old/i.test(m)) {
                                e.style.color = '#0f6b3a';
                                e.textContent = '✔ Déjà active avec ce mot de passe et cette photo.';
                                return
                            }
                            throw new Error(m)
                        }
                        e.style.color = '#0f6b3a';
                        e.textContent = '✔ Photo-clé activée. Dès maintenant : mot de passe + photo à chaque connexion.'
                    } catch (x) {
                        if (/different from the old password/i.test(x.message || '')) {
                            e.style.color = '#0f6b3a';
                            e.textContent = '✔ Cette combinaison mot de passe + photo est déjà active.'
                        } else {
                            e.style.color = '#b3261e';
                            e.textContent = 'Échec : ' + (x.message || 'erreur')
                        }
                    }
                }
            }
        },
        idle(min, fn) {
            let t;
            const r = () => {
                clearTimeout(t);
                t = setTimeout(fn, min * 60000)
            }
            ;
            ['click', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(e => addEventListener(e, r, {
                passive: true
            }));
            r()
        }
    };
}
)();

/* ============ BRANCHEMENT SUR LE SITE (aucun autre fichier à modifier) ============ */
(function() {
    const ADMIN = String((typeof CFG !== 'undefined' && CFG.ADMIN) || 'niogvisionnaireobstine@gmail.com').toLowerCase();
    const isA = e => String(e || '').toLowerCase() === ADMIN;
    /* Site bibliothèque : connexion admin = mot de passe + photo-clé + empreinte */
    try {
        if (typeof Store !== 'undefined' && Store.login) {
            Store.login = async function(email, password) {
                const tk = async p => {
                    const r = await fetch(CFG.URL + '/auth/v1/token?grant_type=password', {
                        method: 'POST',
                        headers: Store.H(),
                        body: JSON.stringify({
                            email,
                            password: p
                        })
                    });
                    const j = await r.json();
                    if (!j.access_token)
                        throw new Error(j.error_description || j.msg || 'Koneksyon echwe');
                    return j
                }
                ;
                const f = (!CFG.LOCAL && isA(email)) ? await SECU.login(email, password, tk) : await tk(password);
                localStorage.nio_sess = JSON.stringify({
                    a: f.access_token,
                    r: f.refresh_token,
                    e: Date.now() + f.expires_in * 1000 - 60000
                })
            }
        }
    } catch (e) {}
    /* Site Univers : même chose */
    try {
        if (typeof Auth !== 'undefined' && Auth.in && typeof aq === 'function') {
            const orig = Auth.in.bind(Auth);
            Auth.in = async function(email, pw) {
                if (CFG.LOCAL || !isA(email))
                    return orig(email, pw);
                const tk = p => aq('token?grant_type=password', {
                    email,
                    password: p
                });
                setS(await SECU.login(email, pw, tk))
            }
        }
    } catch (e) {}
    /* Bouton flottant 🔐 visible seulement quand l'administrateur est connecté */
    function logged() {
        try {
            if (typeof Store !== 'undefined' && Store.logged)
                return !CFG.LOCAL && Store.logged();
            const u = JSON.parse(localStorage.uni_s || 'null');
            return !!u && isA(u.email)
        } catch (_) {
            return false
        }
    }
    const b = document.createElement('button');
    b.textContent = '🔐';
    b.title = 'Sécurité';
    b.setAttribute('aria-label', 'Sécurité');
    b.style.cssText = 'position:fixed;right:12px;bottom:80px;z-index:2147482000;width:46px;height:46px;border-radius:50%;border:0;background:#0f6b3a;color:#fff;font-size:22px;box-shadow:0 4px 14px #0006;display:none;cursor:pointer';
    b.onclick = () => SECU.panel();
    document.body.appendChild(b);
    setInterval( () => {
        b.style.display = logged() ? 'block' : 'none'
    }
    , 1500);
}
)();

/* ============ AUCUNE SESSION ADMIN NE SURVIT À UN REFRESH / UNE FERMETURE ============ */
(function() {
    const ADM = String((typeof CFG !== 'undefined' && CFG.ADMIN) || 'niogvisionnaireobstine@gmail.com').toLowerCase();
    function adminSess() {
        try {
            if (localStorage.getItem('nio_sess'))
                return true;
            const u = JSON.parse(localStorage.uni_s || 'null');
            return !!u && String(u.email).toLowerCase() === ADM
        } catch (_) {
            return false
        }
    }
    if (adminSess()) {
        SECU.logout(false);
        let n = +(sessionStorage.sec_rl || 0);
        if (n < 2) {
            sessionStorage.sec_rl = n + 1;
            location.reload()
        }
    } else {
        try {
            sessionStorage.sec_rl = 0
        } catch (_) {}
    }
    addEventListener('pagehide', () => SECU.logout(false));
}
)();
