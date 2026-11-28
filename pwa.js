/* Application installable + lecture hors ligne + alertes de mises à jour et de nouveautés. */
(function() {
    if (/[?&]apercu=1/.test(location.search)) {
        const sp = document.getElementById('splash');
        if (sp)
            sp.remove();
        return
    }
    const MODE = 'biblio'
      , NAME = 'Bibliothèque NIO_G';
    const q = s => document.querySelector(s)
      , isSA = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    let reg = null
      , deferred = null
      , waiting = null;
    const T = m => {
        try {
            typeof toast == 'function' ? toast(m) : alert(m)
        } catch (_) {}
    }
    ;

    /* ---- écran de chargement avec le logo ---- */
    const t0 = Date.now();
    function hideSplash() {
        const s = q('#splash');
        if (!s || s.dataset.h)
            return;
        s.dataset.h = '1';
        s.classList.add('out');
        setTimeout( () => s.remove(), 600)
    }
    (function waitReady() {
        const ok = MODE === 'univers' ? ((q('#view') || {}).innerHTML || '').length > 60 : !!q('#grid .bk,#grid .cv,#grid *');
        if ((ok && Date.now() - t0 > 900) || Date.now() - t0 > 9000)
            hideSplash();
        else
            setTimeout(waitReady, 150)
    }
    )();

    /* ---- notifications (fonctionne aussi sur Android, où « new Notification » est interdit) ---- */
    window.NotifyUser = function(title, opts) {
        opts = opts || {};
        const o = {
            icon: 'icon-192.png',
            badge: 'icon-192.png',
            data: {
                url: location.href.split('#')[0]
            },
            ...opts
        };
        if (!('Notification' in window) || Notification.permission !== 'granted')
            return;
        if (reg && reg.showNotification)
            reg.showNotification(title, o).catch( () => {
                try {
                    new Notification(title,o)
                } catch (_) {}
            }
            );
        else
            try {
                new Notification(title,o)
            } catch (_) {}
    }
    ;

    /* ---- barres d'état ---- */
    function bar(id, html, css) {
        let b = q('#' + id);
        if (!b) {
            b = document.createElement('div');
            b.id = id;
            b.style.cssText = css;
            document.body.appendChild(b)
        }
        b.innerHTML = html;
        return b
    }
    const BASE = 'position:fixed;left:0;right:0;z-index:9998;color:#fff;font:600 14px/1.3 system-ui,sans-serif;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:center;text-align:center;';
    function offline() {
        const b = q('#pwaoff');
        if (!navigator.onLine)
            bar('pwaoff', '📴 Hors ligne — vous lisez la dernière version enregistrée', BASE + 'top:0;background:#b45309');
        else if (b)
            b.remove()
    }
    function updBanner(msg, btn, fn) {
        const b = bar('pwaupd', `<span>${msg}</span><button style="border:0;border-radius:8px;padding:8px 14px;font-weight:700;background:#fff;color:#111">${btn}</button><button aria-label="Fermer" style="border:0;background:none;color:#fff;font-size:20px">×</button>`, BASE + 'bottom:0;background:#0f6b3a');
        b.children[1].onclick = fn;
        b.children[2].onclick = () => b.remove()
    }

    /* ---- service worker ---- */
    async function setupSW() {
        if (!('serviceWorker' in navigator) || location.protocol === 'file:')
            return;
        try {
            reg = await navigator.serviceWorker.register('sw.js');
            const watch = w => {
                if (!w)
                    return;
                w.addEventListener('statechange', () => {
                    if (w.state === 'installed' && navigator.serviceWorker.controller) {
                        waiting = w;
                        updBanner('🔄 Une nouvelle version de l’application est prête.', 'Actualiser', () => {
                            w.postMessage({
                                type: 'SKIP'
                            })
                        }
                        )
                    }
                }
                )
            }
            ;
            if (reg.waiting && navigator.serviceWorker.controller) {
                waiting = reg.waiting;
                updBanner('🔄 Une nouvelle version de l’application est prête.', 'Actualiser', () => reg.waiting.postMessage({
                    type: 'SKIP'
                }))
            }
            reg.addEventListener('updatefound', () => watch(reg.installing));
            let rl = false;
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (rl)
                    return;
                rl = true;
                location.reload()
            }
            );
            const chk = () => {
                try {
                    reg.update()
                } catch (_) {}
            }
            ;
            chk();
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden)
                    chk()
            }
            );
            setInterval(chk, 30 * 60 * 1000);
            if (Notification && Notification.permission === 'granted')
                periodic()
        } catch (e) {}
    }
    async function periodic() {
        try {
            if (reg && reg.periodicSync) {
                const st = await navigator.permissions.query({
                    name: 'periodic-background-sync'
                });
                if (st.state === 'granted')
                    await reg.periodicSync.register('check-new', {
                        minInterval: 6 * 3600 * 1000
                    })
            }
        } catch (_) {}
    }
    function post(m) {
        try {
            (navigator.serviceWorker.controller || (reg && reg.active)).postMessage(m)
        } catch (_) {}
    }

    /* ---- installation ---- */
    addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        deferred = e
    }
    );
    addEventListener('appinstalled', () => {
        deferred = null;
        T('Application installée ✔')
    }
    );
    function install() {
        if (deferred) {
            deferred.prompt();
            deferred.userChoice.finally( () => {
                deferred = null
            }
            )
        } else {
            const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
            M(`<h3>Installer l’application</h3>${ios ? '<p>Sur iPhone / iPad : ouvrez ce site dans <b>Safari</b>, touchez le bouton <b>Partager</b> (carré avec une flèche), puis <b>« Sur l’écran d’accueil »</b>.</p>' : '<p>Ouvrez le menu de votre navigateur (<b>⋮</b>), puis touchez <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.</p>'}<p class="mut">Une fois installée, l’application s’ouvre comme une vraie appli et fonctionne aussi sans internet.</p>`)
        }
    }
    async function notif() {
        if (!('Notification' in window))
            return T('Notifications non prises en charge sur cet appareil');
        const p = await Notification.requestPermission();
        if (p !== 'granted')
            return T('Notifications refusées. Vous pouvez les réactiver dans les réglages du navigateur.');
        await periodic();
        window.NotifyUser(NAME, {
            body: 'Notifications activées : vous serez prévenu des nouveautés.',
            tag: 'ok'
        });
        T('Notifications activées ✔');
        menu()
    }
    async function upd() {
        T('Recherche de mises à jour…');
        try {
            await reg.update()
        } catch (_) {}
        post({
            type: 'CHECK'
        });
        if (MODE === 'biblio')
            await checkLive(true);
        setTimeout( () => {
            if (!waiting)
                T('Vous avez la dernière version ✔')
        }
        , 1500)
    }
    function menu() {
        const on = 'Notification' in window && Notification.permission === 'granted';
        M(`<h3>📲 Application ${e_(NAME)}</h3>
 ${isSA() ? '<p>✔ Application installée.</p>' : '<button class="btn" onclick="PWA.install()">📲 Installer l’application</button>'}
 <button class="btn ${on ? 'ghost' : 'gold'}" onclick="PWA.notif()">${on ? '🔔 Notifications activées' : '🔔 Activer les notifications'}</button>
 <button class="btn ghost" onclick="PWA.upd()">🔄 Vérifier les mises à jour</button>
 <p class="mut"><small>• Hors ligne : vous retrouvez ce que vous avez déjà ouvert, tel qu’il était à votre dernière connexion. Les nouveautés apparaissent dès que vous êtes reconnecté.<br>• Notifications : vous êtes prévenu d’un nouveau texte ou d’une nouvelle version. Quand l’application est fermée, l’alerte dépend de votre téléphone (surtout Android avec Chrome).</small></p>`)
    }
    const e_ = s => String(s).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    window.PWA = {
        install,
        notif,
        upd,
        menu
    };

    /* ---- bouton flottant ---- */
    function fab() {
        if (q('#pwafab'))
            return;
        const b = document.createElement('button');
        b.id = 'pwafab';
        b.setAttribute('aria-label', 'Application');
        b.textContent = isSA() ? '🔔' : '📲';
        b.style.cssText = 'position:fixed;left:12px;bottom:14px;z-index:60;width:48px;height:48px;border-radius:50%;border:0;background:#0f1b3d;color:#fff;font-size:22px;box-shadow:0 4px 14px #0006;cursor:pointer';
        b.onclick = menu;
        document.body.appendChild(b)
    }

    /* ---- nouveautés quand l'application est ouverte ---- */
    function sigOf(D) {
        const o = {};
        (D.books || []).forEach(b => {
            o['b:' + b.id] = [b.title, (b.chapters || []).length]
        }
        );
        (D.poems || []).forEach(p => {
            o['p:' + p.id] = [p.title, 0]
        }
        );
        (D.recueils || []).forEach(p => {
            o['r:' + p.id] = [p.title, 0]
        }
        );
        (D.essays || []).forEach(p => {
            o['e:' + p.id] = [p.title, 0]
        }
        );
        return o
    }
    let seenMsg = '';
    async function checkLive(force) {
        if (MODE !== 'biblio' || !navigator.onLine || typeof D === 'undefined' || !D)
            return;
        try {
            const r = await fetch(CFG.URL + '/rest/v1/site_data?id=eq.1&select=data', {
                headers: {
                    apikey: CFG.KEY
                },
                cache: 'no-store'
            });
            if (!r.ok)
                return;
            const j = await r.json()
              , N = j[0] && j[0].data;
            if (!N)
                return;
            const o = sigOf(D)
              , n = sigOf(N)
              , K = {
                b: 'livre',
                p: 'poème',
                r: 'recueil',
                e: 'essai'
            }
              , out = [];
            Object.keys(n).forEach(k => {
                if (!(k in o))
                    out.push('Nouveau ' + K[k[0]] + ' : « ' + n[k][0] + ' »');
                else if (k[0] === 'b' && n[k][1] > o[k][1])
                    out.push('Nouveau chapitre dans « ' + n[k][0] + ' »')
            }
            );
            const m = out.join(' · ');
            if (!m || m === seenMsg)
                return;
            seenMsg = m;
            updBanner('✨ ' + (out.length > 1 ? out.length + ' nouveautés : ' : '') + out[0], 'Voir', () => location.reload());
            window.NotifyUser('Nouveau sur la bibliothèque', {
                body: out.slice(0, 3).join('\n'),
                tag: 'live' + out.length
            })
        } catch (_) {}
    }
    async function saveSnapshot() {
        try {
            const c = await caches.open('meta-1');
            if (MODE === 'biblio' && typeof D !== 'undefined' && D)
                await c.put('/__sig', new Response(JSON.stringify(sigOf(D))));
            if (MODE === 'univers' && typeof ST !== 'undefined' && ST && ST.notifs) {
                const ids = ST.notifs.filter(n => n.public && n.kind !== 'PARTNER').map(n => +n.id || 0);
                if (ids.length) {
                    const old = await c.match('/__last')
                      , ov = old ? +await old.text() : 0;
                    await c.put('/__last', new Response(String(Math.max(ov, ...ids))))
                }
            }
        } catch (_) {}
    }

    addEventListener('online', () => {
        offline();
        T('Connexion rétablie ✔');
        if (MODE === 'univers' && typeof load == 'function') {
            load().then( () => {
                try {
                    route(1)
                } catch (_) {}
            }
            )
        } else
            checkLive()
    }
    );
    addEventListener('offline', offline);
    offline();
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            checkLive();
            try {
                if (navigator.clearAppBadge)
                    navigator.clearAppBadge()
            } catch (_) {}
        }
    }
    );
    setInterval( () => {
        checkLive();
        saveSnapshot()
    }
    , 60000);
    setTimeout( () => {
        saveSnapshot();
        checkLive()
    }
    , 4000);
    fab();
    setupSW();
}
)();
      
