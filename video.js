/* Vidéos « story » : petit carré animé dans un coin, liste verticale au clic, lecture plein écran, téléchargement.
   Tout se règle depuis l'administration (🎬 Vidéos & story). */
(function() {
    if (/apercu=1/.test(location.search))
        return;
    const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
    const SD = () => ((typeof D !== 'undefined' && D && D.site) || {});
    const isAdmin = /admin\.html/.test(location.pathname);
    const BUCKET = 'videos';
    function css() {
        if (document.getElementById('vdcss'))
            return;
        const s = document.createElement('style');
        s.id = 'vdcss';
        s.textContent = `
#vdst{position:fixed;z-index:9;width:var(--vs,104px);height:var(--vs,104px);border-radius:22px;overflow:hidden;background:#111;box-shadow:0 6px 22px #0007;border:3px solid var(--r,#c0392b);cursor:pointer;padding:0}
#vdst.bg{left:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px))}#vdst.bd{right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px))}#vdst.hg{left:12px;top:70px}#vdst.hd{right:12px;top:70px}
#vdst .vl{position:absolute;inset:0}#vdst .vl>*{width:100%;height:100%;object-fit:cover;display:block}
#vdst .vl.fondu{animation:vdf .7s both}#vdst .vl.glisse{animation:vdg .6s both}#vdst .vl.zoom{animation:vdz .8s both}
@keyframes vdf{from{opacity:0}to{opacity:1}}@keyframes vdg{from{transform:translateX(100%)}to{transform:none}}@keyframes vdz{from{opacity:0;transform:scale(1.5)}to{opacity:1;transform:none}}
#vdst .vp{position:absolute;left:6px;right:6px;top:6px;display:flex;gap:3px;z-index:2}#vdst .vp i{flex:1;height:3px;border-radius:3px;background:#fff6;overflow:hidden}#vdst .vp i b{display:block;height:100%;width:0;background:#fff}#vdst .vp i.d b{width:100%}#vdst .vp i.a b{animation:vdp linear forwards}
@keyframes vdp{from{width:0}to{width:100%}}
#vdst .vt{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 5px;background:linear-gradient(transparent,#000b);color:#fff;font:700 11px/1.15 system-ui,sans-serif;text-align:center;z-index:2}
#vdst .vx{position:absolute;right:3px;top:12px;z-index:3;background:#0008;color:#fff;border:0;border-radius:50%;width:20px;height:20px;font-size:11px;line-height:20px;padding:0}
#vdst .pl{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;width:30px;height:30px;border-radius:50%;background:#0009;color:#fff;font-size:14px;line-height:30px;text-align:center}
#vdov{position:fixed;inset:0;z-index:2147470000;background:#f3f5fa;overflow:auto;color:#111;font-family:system-ui,sans-serif}
#vdov .tb{position:sticky;top:0;background:#0f1b3d;color:#fff;display:flex;gap:12px;align-items:center;padding:12px 14px;z-index:2}#vdov .tb b{flex:1;font-size:17px}#vdov .tb button{background:#fff2;color:#fff;border:0;border-radius:10px;padding:8px 12px;font-size:16px}
#vdov .ls{max-width:720px;margin:0 auto;padding:12px;display:flex;flex-direction:column;gap:12px}
#vdov .it{background:#fff;border-radius:14px;box-shadow:0 2px 10px #0002;overflow:hidden;display:flex;gap:0;align-items:stretch}
#vdov .th{position:relative;width:42%;max-width:240px;min-width:130px;aspect-ratio:16/10;background:#000;flex:none;cursor:pointer}#vdov .th video{width:100%;height:100%;object-fit:cover;display:block}
#vdov .th span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:#000a;color:#fff;font-size:20px;line-height:44px;text-align:center}
#vdov .in{padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-width:0;flex:1;justify-content:center}#vdov .in h3{margin:0;font-size:16px;line-height:1.25;word-break:break-word}
#vdov .bt{display:flex;gap:8px;flex-wrap:wrap}#vdov .bt button{border:0;border-radius:20px;padding:9px 14px;font-weight:700;font-size:14px;background:var(--r,#c0392b);color:#fff}#vdov .bt button.g{background:#e6e9f2;color:#223}
#vdov .vide{padding:30px;text-align:center;color:#667}
#vdpl{position:fixed;inset:0;z-index:2147480000;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center}#vdpl video{width:100%;max-height:calc(100% - 110px);background:#000}#vdpl .t{color:#fff;padding:10px 14px;font-weight:700;text-align:center}#vdpl .c{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));right:12px;background:#fff3;color:#fff;border:0;border-radius:50%;width:38px;height:38px;font-size:18px}
#vdpl .d{margin:8px;border:0;border-radius:20px;padding:10px 18px;background:var(--r,#c0392b);color:#fff;font-weight:700}
.adm .vdr{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}.adm .vdp{height:8px;background:#dde;border-radius:6px;overflow:hidden;margin:6px 0}.adm .vdp b{display:block;height:100%;background:#0f6b3a;width:0}`;
        document.head.appendChild(s)
    }
    const items = () => (SD().story || []).filter(x => x && x.url && x.on !== false);
    const vids = () => items().filter(x => x.type !== 'photo');
    /* ---------- carré story ---------- */
    let T = null
      , idx = 0
      , seq = []
      , box = null
      , paused = false
      , closed = false;
    function build() {
        const S = SD();
        seq = [];
        const prof = S.storyPhoto || S.logo || 'logo.png';
        let L = items();
        if (S.storyLimit === 'jour') {
            const d = L.filter(x => x.ts && Date.now() - x.ts < 864e5);
            if (d.length)
                L = d
        }
        let arr = L.slice();
        if (S.storyMode === 'hasard')
            arr.sort( () => Math.random() - .5);
        const dd = Math.max(2, +S.storyDur || 5);
        if (S.storyProfile !== false)
            seq.push({
                type: 'profil',
                url: prof,
                title: S.penName || 'NIO_G',
                dur: Math.min(dd, 4)
            });
        arr.forEach(x => seq.push({
            type: x.type === 'photo' ? 'photo' : 'video',
            url: x.url,
            title: x.title || '',
            dur: Math.max(2, +x.dur || dd)
        }));
        if (S.storyProfile !== false && arr.length > 1)
            seq.push({
                type: 'profil',
                url: prof,
                title: S.penName || 'NIO_G',
                dur: Math.min(dd, 3)
            })
    }
    function show() {
        if (!box)
            return;
        clearTimeout(T);
        if (!seq.length)
            return;
        if (idx >= seq.length)
            idx = 0;
        const it = seq[idx]
          , S = SD();
        const st = box.querySelector('.vs');
        const lay = document.createElement('div');
        lay.className = 'vl ' + (S.storyTrans || 'fondu');
        let el;
        if (it.type === 'video') {
            el = document.createElement('video');
            el.src = it.url;
            el.muted = true;
            el.defaultMuted = true;
            el.setAttribute('playsinline', '');
            el.setAttribute('muted', '');
            el.preload = 'auto';
            el.loop = true;
            el.autoplay = true;
            const p = el.play();
            if (p && p.catch)
                p.catch( () => {}
                )
        } else {
            el = document.createElement('img');
            el.src = it.url;
            el.alt = ''
        }
        lay.appendChild(el);
        st.appendChild(lay);
        setTimeout( () => {
            [...st.children].forEach(c => {
                if (c !== lay)
                    c.remove()
            }
            )
        }
        , 900);
        box.querySelector('.vt').textContent = it.title || '';
        box.querySelector('.pl').style.display = it.type === 'video' ? 'block' : 'none';
        box.querySelector('.vp').innerHTML = seq.map( (_, i) => `<i class="${i < idx ? 'd' : i == idx ? 'a' : ''}"><b ${i == idx ? `style="animation-duration:${it.dur}s"` : ''}></b></i>`).join('');
        T = setTimeout( () => {
            idx++;
            show()
        }
        , it.dur * 1000)
    }
    function mount() {
        css();
        const S = SD();
        const old = document.getElementById('vdst');
        if (S.storyOn === false || closed || !items().length) {
            if (old)
                old.remove();
            box = null;
            clearTimeout(T);
            return
        }
        build();
        if (!seq.length)
            return;
        if (!old) {
            box = document.createElement('div');
            box.id = 'vdst';
            box.setAttribute('role', 'button');
            box.setAttribute('aria-label', 'Voir les vidéos');
            box.innerHTML = '<div class="vs"></div><div class="vp"></div><div class="vt"></div><div class="pl">▶</div><button class="vx" aria-label="Masquer">✕</button>';
            box.onclick = e => {
                if (e.target.closest('.vx')) {
                    closed = true;
                    mount();
                    return
                }
                openList()
            }
            ;
            document.body.appendChild(box);
            idx = 0
        } else
            box = old;
        box.className = S.storyPos || 'bg';
        box.style.setProperty('--vs', ({
            petit: '84px',
            moyen: '104px',
            grand: '136px'
        })[S.storySize || 'moyen']);
        if (!old || !T)
            show()
    }
    /* ---------- liste verticale ---------- */
    function openList() {
        closeList();
        clearTimeout(T);
        paused = true;
        const o = document.createElement('div');
        o.id = 'vdov';
        const V = vids();
        o.innerHTML = `<div class="tb"><b>🎬 ${E(SD().storyTitle || 'Mes vidéos')}</b><button onclick="VID.close()" aria-label="Fermer">✕</button></div><div class="ls">${V.length ? V.map( (v, i) => `<div class="it"><div class="th" onclick="VID.play(${i})"><video src="${E(v.url)}#t=0.6" preload="metadata" muted playsinline></video><span>▶</span></div><div class="in"><h3>${E(v.title || 'Vidéo ' + (i + 1))}</h3><div class="bt"><button onclick="VID.play(${i})">▶ Lire</button><button class="g" onclick="VID.dl(${i},this)">⬇ Télécharger</button></div></div></div>`).join('') : '<p class="vide">Aucune vidéo pour le moment.</p>'}</div>`;
        document.body.appendChild(o);
        document.body.style.overflow = 'hidden'
    }
    function closeList() {
        const o = document.getElementById('vdov');
        if (o)
            o.remove();
        closePl();
        document.body.style.overflow = '';
        if (paused) {
            paused = false;
            if (box)
                show()
        }
    }
    function closePl() {
        const p = document.getElementById('vdpl');
        if (p)
            p.remove()
    }
    const VID = window.VID = {
        close() {
            closeList()
        },
        play(i) {
            const v = vids()[i];
            if (!v)
                return;
            closePl();
            const p = document.createElement('div');
            p.id = 'vdpl';
            p.innerHTML = `<button class="c" onclick="VID.stop()" aria-label="Fermer">✕</button><video src="${E(v.url)}" controls autoplay playsinline></video><div class="t">${E(v.title || '')}</div><button class="d" onclick="VID.dl(${i},this)">⬇ Télécharger</button>`;
            document.body.appendChild(p)
        },
        stop() {
            closePl()
        },
        async dl(i, b) {
            const v = vids()[i];
            if (!v)
                return;
            const old = b && b.textContent;
            try {
                if (b)
                    b.textContent = '⏳ …';
                const r = await fetch(v.url);
                if (!r.ok)
                    throw 0;
                const bl = await r.blob();
                const a = document.createElement('a');
                a.href = URL.createObjectURL(bl);
                a.download = ((v.title || 'video').replace(/[^\w\-àâçéèêëîïôûùü ]+/gi, '').trim() || 'video') + '.mp4';
                document.body.appendChild(a);
                a.click();
                setTimeout( () => {
                    URL.revokeObjectURL(a.href);
                    a.remove()
                }
                , 4000)
            } catch (e) {
                window.open(v.url, '_blank')
            }
            if (b)
                b.textContent = old
        }
    };
    document.addEventListener('visibilitychange', () => {
        if (document.hidden)
            clearTimeout(T);
        else if (box && !paused)
            show()
    }
    );
    /* ---------- administration ---------- */
    const AD = {
        S() {
            const D = Admin.data();
            D.site = D.site || {};
            return D.site
        },
        add(type) {
            const S = AD.S();
            S.story = S.story || [];
            if (type === 'photo') {
                S.story.push({
                    type: 'photo',
                    url: '',
                    title: '',
                    dur: 5,
                    on: true,
                    ts: Date.now()
                });
                Admin.mark();
                AP.pick('site.story.' + (S.story.length - 1) + '.url')
            } else {
                const i = document.createElement('input');
                i.type = 'file';
                i.accept = 'video/*';
                i.multiple = true;
                i.onchange = () => AD.up([...i.files]);
                i.click()
            }
        },
        async up(fs) {
            for (const f of fs) {
                const S = AD.S();
                S.story = S.story || [];
                try {
                    const url = await AD.send(f);
                    S.story.push({
                        type: 'video',
                        url,
                        title: f.name.replace(/\.[^.]+$/, ''),
                        dur: 6,
                        on: true,
                        ts: Date.now()
                    });
                    Admin.mark();
                    Admin.redraw()
                } catch (e) {
                    alert('⚠ Envoi impossible : ' + (e.message || e) + '\n(Le SQL « vidéos » a-t-il été exécuté ? La vidéo dépasse-t-elle 50 Mo ?)')
                }
            }
            AD.busy('')
        },
        busy(m) {
            let b = document.getElementById('vdbusy');
            if (!m) {
                b && b.remove();
                return
            }
            if (!b) {
                b = document.createElement('div');
                b.id = 'vdbusy';
                b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:14px;z-index:99999;background:#0f1b3d;color:#fff;padding:12px;border-radius:12px;font:14px system-ui;text-align:center';
                document.body.appendChild(b)
            }
            b.textContent = m
        },
        async send(f) {
            const t = await Store.token()
              , ext = (f.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
              , name = 'v/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.' + ext;
            return new Promise( (res, rej) => {
                const x = new XMLHttpRequest();
                x.open('POST', CFG.URL + '/storage/v1/object/' + BUCKET + '/' + name);
                x.setRequestHeader('apikey', CFG.KEY);
                x.setRequestHeader('Authorization', 'Bearer ' + t);
                x.setRequestHeader('Content-Type', f.type || 'video/mp4');
                x.setRequestHeader('x-upsert', 'false');
                x.upload.onprogress = e => {
                    if (e.lengthComputable)
                        AD.busy('⏳ Envoi de « ' + f.name + ' » : ' + Math.round(e.loaded / e.total * 100) + ' %')
                }
                ;
                x.onload = () => x.status < 300 ? res(CFG.URL + '/storage/v1/object/public/' + BUCKET + '/' + name) : rej(Error(x.responseText || x.status));
                x.onerror = () => rej(Error('réseau'));
                x.send(f)
            }
            )
        },
        del(i) {
            if (!confirm('Retirer cet élément ?'))
                return;
            AD.S().story.splice(i, 1);
            Admin.mark();
            Admin.redraw()
        },
        mv(i, d) {
            const l = AD.S().story
              , j = i + d;
            if (j < 0 || j >= l.length)
                return;
            [l[i],l[j]] = [l[j], l[i]];
            Admin.mark();
            Admin.redraw()
        },
        pickProf() {
            AP.pick('site.storyPhoto')
        }
    };
    window.VAD = AD;
    const opt = (k, list, cur) => `<select onchange="Admin.set('site.${k}',this.value)">${list.map(a => `<option value="${a[0]}" ${cur == a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select>`;
    function panel() {
        if (typeof Admin === 'undefined' || !Admin.data || !Admin.data())
            return '';
        const S = AD.S();
        const L = (S.story || []).map( (x, i) => `<div class="c"><div class="vdr">${x.type === 'photo' ? (x.url ? `<img src="${E(x.url)}" style="width:64px;height:64px;object-fit:cover;border-radius:8px">` : '(pas de photo)') : `<video src="${E(x.url)}#t=0.5" style="width:96px;height:64px;object-fit:cover;border-radius:8px;background:#000" muted playsinline preload="metadata"></video>`}<b>${x.type === 'photo' ? '📷 Photo (animation seulement)' : '🎬 Vidéo'}</b></div>
  <label>Titre</label><input value="${E(x.title || '')}" oninput="Admin.set('site.story.${i}.title',this.value)">
  <label>Durée dans l’animation (secondes)</label><input type="number" min="2" max="60" value="${+x.dur || 5}" onchange="Admin.set('site.story.${i}.dur',+this.value)">
  <label class="aptg"><input type="checkbox" ${x.on === false ? '' : 'checked'} onchange="Admin.set('site.story.${i}.on',this.checked)"> Afficher</label>
  <div class="vdr"><button class="g" onclick="VAD.mv(${i},-1)">▲</button><button class="g" onclick="VAD.mv(${i},1)">▼</button>${x.type === 'photo' ? `<button class="g" onclick="AP.pick('site.story.${i}.url')">📷 Changer</button>` : ''}<button class="g" onclick="VAD.del(${i})">✕ Retirer</button></div></div>`).join('');
          return `<details><summary>🎬 Vidéos & story (petit carré animé)</summary>
 <small>Les vidéos passent en petit carré dans un coin, comme une story. Un clic ouvre la liste verticale (lire / télécharger). Publiez avec « 💾 Publier ».</small>
 <label class="aptg"><input type="checkbox" ${S.storyOn === false ? '' : 'checked'} onchange="Admin.set('site.storyOn',this.checked)"> Afficher le carré story sur le site</label>
 <label>Titre de la liste</label><input value="${E(S.storyTitle || 'Mes vidéos')}" oninput="Admin.set('site.storyTitle',this.value)">
 <label>Coin de l’écran</label>${opt('storyPos', [['bg', 'Bas gauche'], ['bd', 'Bas droite'], ['hg', 'Haut gauche'], ['hd', 'Haut droite']], S.storyPos || 'bg')}
 <label>Taille</label>${opt('storySize', [['petit', 'Petit'], ['moyen', 'Moyen'], ['grand', 'Grand']], S.storySize || 'moyen')}
 <label>Durée par défaut (secondes)</label><input type="number" min="2" max="60" value="${+S.storyDur || 5}" onchange="Admin.set('site.storyDur',+this.value)">
 <label>Effet de passage</label>${opt('storyTrans', [['fondu', 'Fondu'], ['glisse', 'Glissement'], ['zoom', 'Zoom']], S.storyTrans || 'fondu')}
 <label>Ordre</label>${opt('storyMode', [['ordre', 'Dans l’ordre de la liste'], ['hasard', 'Au hasard']], S.storyMode || 'ordre')}
 <label>Éléments montrés dans l’animation</label>${opt('storyLimit', [['tout', 'Tous (illimité)'], ['jour', 'Seulement ceux ajoutés aujourd’hui (s’il n’y en a pas, tous passent)']], S.storyLimit || 'tout')}
 <label class="aptg"><input type="checkbox" ${S.storyProfile === false ? '' : 'checked'} onchange="Admin.set('site.storyProfile',this.checked)"> Montrer la photo de profil dans l’animation</label>
 <div class="vdr"><button class="g" onclick="VAD.pickProf()">📷 ${S.storyPhoto ? 'Changer' : 'Choisir'} la photo de profil</button>${S.storyPhoto ? `<button class="g" onclick="Admin.set('site.storyPhoto','');Admin.redraw()">Remettre le logo</button>` : ''}</div>
 ${L}<div class="vdr"><button onclick="VAD.add('video')">＋ Ajouter des vidéos</button><button onclick="VAD.add('photo')">＋ Ajouter une photo à l’animation</button></div>
 <small>Une vidéo ne doit pas dépasser 50 Mo (vidéos courtes recommandées).</small></details>`
    }
    if (window.AP && AP.read) {
        const r = AP.read;
        AP.read = function() {
            return r.apply(this, arguments) + panel()
        }
    }
    /* ---------- branchement ---------- */
    if (!isAdmin) {
        let t0;
        const go = () => {
            clearTimeout(t0);
            t0 = setTimeout( () => {
                try {
                    mount()
                } catch (e) {}
            }
            , 50)
        }
        ;
        if (typeof render === 'function') {
            const _r = render;
            render = function() {
                _r.apply(this, arguments);
                go()
            }
        }
        if (document.readyState !== 'loading')
            go();
        else
            document.addEventListener('DOMContentLoaded', go);
        setTimeout(go, 1500)
    }
}
)();
