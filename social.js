/* poèmes, recueils, j’aime, commentaires, partage */
const dev = () => {
    let d = localStorage.nio_dev;
    if (!d) {
        d = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.nio_dev = d
    }
    return d
}
;
const LJ = (k, d) => {
    try {
        return JSON.parse(localStorage[k]) ?? d
    } catch (_) {
        return d
    }
}
;
const fdt = d => new Date(d).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
const vp = () => (D.poems || []).filter(p => p.visible !== false && ok(p.date))
  , vr = () => (D.recueils || []).filter(r => r.visible !== false && ok(r.date));
const rcov = r => `<div class="cv" style="--c:${esc(r.color || '#12306b')}">${r.cover ? `<img src="${esc(r.cover)}" alt="">` : `<b>${esc(r.title)}</b><small>${esc(D.site.penName)}<br>Recueil de poèmes</small>`}</div>`;
let TH = ''
  , CI = null
  , CK = ''
  , first = true;
const setTH = i => {
    TH = i < 0 ? '' : [...new Set(vp().map(p => p.theme).filter(Boolean))][i];
    renderLit()
}
;
function renderLit() {
    const P = vp()
      , RS = vr()
      , th = [...new Set(P.map(p => p.theme).filter(Boolean))];
    $('#poems').innerHTML = `<h2>Les poèmes</h2><p class="mut">Touchez un poème pour le lire, l’aimer, le commenter et le partager.</p>${th.length ? `<div class="chips"><button class="${!TH ? 'on' : ''}" onclick="setTH(-1)">Tous</button>${th.map( (t, i) => `<button class="${TH == t ? 'on' : ''}" onclick="setTH(${i})">${esc(t)}</button>`).join('')}</div>` : ''}<div class="pl">${P.filter(p => !TH || p.theme == TH).map(p => `<a class="pc" href="#poem/${p.id}"><h3>${esc(p.title)}</h3>${p.theme ? `<span class="chip">${esc(p.theme)}</span>` : ''}<p>${esc(p.text.slice(0, 120))}${p.text.length > 120 ? '…' : ''}</p></a>`).join('') || '<p class="mut">Les premiers poèmes arrivent bientôt.</p>'}</div>`;
    $('#recs').innerHTML = `<h2>Recueils de poèmes</h2><p class="mut">Chaque recueil classe ses poèmes par thème.</p><div class="grid">${RS.map(r => `<a class="bk" href="#recueil/${r.id}">${rcov(r)}<h3>${esc(r.title)}</h3><p>Recueil, ${r.poems.length} poème${r.poems.length > 1 ? 's' : ''}</p></a>`).join('') || '<p class="mut">Les premiers recueils arrivent bientôt.</p>'}</div>`;
    if (typeof renderExtra == 'function')
        renderExtra();
    if (first) {
        first = false;
        tvRoute()
    }
}
/* ---- visionneuse ---- */
const closeTV = () => {
    const t = $('#tv');
    if (t && !t.classList.contains('hide')) {
        t.classList.add('hide');
        if (/^#(book|poem|recueil|essay|partner|join)/.test(location.hash))
            history.replaceState(null, '', location.pathname + location.search)
    }
}
;
function tvRoute() {
    if (!D)
        return;
    if (location.hash == '#join')
        return openJoin();
    const m = location.hash.match(/^#(book|poem|recueil|essay|partner)\/([^/]+)(?:\/([^/]+))?$/);
    if (m)
        openItem(m[1], decodeURIComponent(m[2]), m[3] && decodeURIComponent(m[3]));
    else
        $('#tv').classList.add('hide')
}
addEventListener('hashchange', tvRoute);
function openItem(kind, id, sub) {
    if (kind == 'essay')
        return openEssay(id);
    if (kind == 'partner')
        return openPartner(id);
    const S = D.site
      , u = baseUrl();
    let key, info, body;
    if (kind == 'book') {
        const b = D.books.find(x => x.id == id);
        if (!b)
            return;
        key = 'book:' + id;
        info = {
            title: b.title,
            type: 'livre',
            line: b.genre,
            url: u + '#book/' + id
        };
        body = `<div class="tvh">${cover(b)}<div><span class="chip">${esc(b.genre)}</span><h1>${esc(b.title)}</h1><p class="mut">par ${esc(S.penName)}</p><div class="row"><button class="btn" onclick="closeTV();openBook('${id}')">Lire</button>${shopOpen() && b.shop !== false ? `<button class="btn" onclick="closeTV();order('${id}')">Commander</button>` : ''}</div></div></div>`
    } else if (kind == 'poem') {
        const p = (D.poems || []).find(x => x.id == id);
        if (!p)
            return;
        key = 'poem:' + id;
        info = {
            title: p.title,
            type: 'poème',
            line: p.text.slice(0, 120),
            url: u + '#poem/' + id
        };
        body = `${p.theme ? `<span class="chip">${esc(p.theme)}</span>` : ''}<h1>${esc(p.title)}</h1><p class="mut">par ${esc(S.penName)}</p><div class="ptx">${esc(p.text)}</div>`
    } else {
        const r = (D.recueils || []).find(x => x.id == id);
        if (!r)
            return;
        if (sub) {
            const p = r.poems.find(x => x.id == sub);
            if (!p)
                return;
            key = `rp:${id}-${sub}`;
            info = {
                title: p.title,
                type: 'poème extrait du recueil « ' + r.title + ' »',
                line: p.text.slice(0, 120),
                url: u + '#recueil/' + id + '/' + sub
            };
            body = `<p><a href="#recueil/${id}">← ${esc(r.title)}</a></p>${p.theme ? `<span class="chip">${esc(p.theme)}</span>` : ''}<h1>${esc(p.title)}</h1><p class="mut">par ${esc(S.penName)}</p><div class="ptx">${esc(p.text)}</div>`
        } else {
            key = 'recueil:' + id;
            info = {
                title: r.title,
                type: 'recueil de poèmes',
                line: (r.summary || '').slice(0, 120),
                url: u + '#recueil/' + id
            };
            const th = [...new Set(r.poems.map(p => p.theme || 'Sans thème'))];
            body = `<div class="tvh">${rcov(r)}<div><span class="chip">Recueil de poèmes</span><h1>${esc(r.title)}</h1><p class="mut">par ${esc(S.penName)}</p><p>${esc(r.summary)}</p></div></div><h2>Poèmes par thème</h2>${th.map(t => `<h3 class="th2">${esc(t)}</h3>${r.poems.filter(p => (p.theme || 'Sans thème') == t).map(p => `<a class="rk" href="#recueil/${id}/${p.id}"><span>${esc(p.title)}</span><em>lire</em></a>`).join('')}`).join('') || '<p class="mut">Aucun poème pour le moment.</p>'}`
        }
    }
    $('#tv').innerHTML = `<div class="tvb"><button class="ghost" onclick="closeTV()">Fermer</button><b>${esc(S.title)}</b></div><div class="tvc">${body}<div id="eng"></div></div>`;
    $('#tv').classList.remove('hide');
    $('#tv').scrollTop = 0;
    engage(key, info)
}
/* ---- partage ---- */
const baseUrl = () => location.href.split('#')[0];
const stext = i => `« ${i.title} » — ${i.type} de ${D.site.penName}\n${D.site.title} · ${D.site.tagline}\n${i.url}`;
const shareBar = () => `<div class="share"><b>Partager :</b><button onclick="shareTo('wa')">WhatsApp</button><button onclick="shareTo('fb')">Facebook</button><button onclick="shareTo('x')">X</button><button onclick="shareTo('tg')">Telegram</button><button onclick="shareTo('copy')">Copier le lien</button><button onclick="shareImg()">En image</button></div>`;
function shareSite() {
    CI = {
        title: D.site.title,
        type: '',
        line: D.site.tagline,
        url: baseUrl(),
        site: 1
    };
    shareTo('native')
}
function shareTo(n) {
    const i = CI
      , t = encodeURIComponent(i.site ? `${D.site.title}\n${D.site.heroText}\n${i.url}` : stext(i))
      , u = encodeURIComponent(i.url);
    if (n == 'copy' || (n == 'native' && !navigator.share)) {
        (navigator.clipboard ? navigator.clipboard.writeText(i.url) : Promise.reject()).then( () => toast('Lien copié')).catch( () => prompt('Copiez ce lien :', i.url));
        return
    }
    if (n == 'native') {
        navigator.share({
            title: i.title,
            text: i.site ? D.site.heroText : stext(i),
            url: i.url
        });
        return
    }
    open({
        wa: 'https://wa.me/?text=' + t,
        fb: 'https://www.facebook.com/sharer/sharer.php?u=' + u + '&quote=' + t,
        x: 'https://twitter.com/intent/tweet?text=' + t,
        tg: 'https://t.me/share/url?url=' + u + '&text=' + t
    }[n], '_blank')
}
function toast(m) {
    let t = $('#toast');
    if (!t) {
        t = document.createElement('div');
        t.id = 'toast';
        t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0f1b3d;color:#fff;padding:12px 20px;border-radius:30px;z-index:60;transition:.3s';
        document.body.appendChild(t)
    }
    t.textContent = m;
    t.style.opacity = 1;
    setTimeout( () => t.style.opacity = 0, 2800)
}
const wrapT = (x, t, mw) => {
    const o = [];
    let l = '';
    String(t).split(/\s+/).forEach(s => {
        const m = l ? l + ' ' + s : s;
        if (x.measureText(m).width > mw && l) {
            o.push(l);
            l = s
        } else
            l = m
    }
    );
    if (l)
        o.push(l);
    return o
}
;
async function shareImg() {
    const i = CI
      , S = D.site
      , W = 1080
      , H = 1350
      , c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0f1b3d');
    g.addColorStop(1, '#1d3a8a');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.strokeStyle = '#cc3322';
    x.lineWidth = 10;
    x.strokeRect(30, 30, W - 60, H - 60);
    const im = await new Promise(r => {
        const m = new Image();
        m.onload = () => r(m);
        m.onerror = () => r(null);
        m.src = S.logo
    }
    );
    if (im) {
        x.save();
        x.beginPath();
        x.arc(W / 2, 190, 120, 0, 7);
        x.clip();
        x.drawImage(im, W / 2 - 120, 70, 240, 240);
        x.restore()
    }
    x.textAlign = 'center';
    x.fillStyle = '#f3b7ae';
    x.font = 'italic 34px Georgia,serif';
    x.fillText(S.tagline, W / 2, 360);
    let y = 470;
    if (i.type) {
        x.font = 'bold 30px Arial';
        const T = i.type.toUpperCase().slice(0, 40)
          , tw = x.measureText(T).width + 60;
        x.fillStyle = '#cc3322';
        x.fillRect(W / 2 - tw / 2, y - 40, tw, 56);
        x.fillStyle = '#fff';
        x.fillText(T, W / 2, y);
        y += 90
    }
    x.fillStyle = '#fff';
    x.font = 'bold 70px Georgia,serif';
    wrapT(x, i.title, W - 200).slice(0, 4).forEach(l => {
        x.fillText(l, W / 2, y);
        y += 84
    }
    );
    y += 20;
    if (i.line && !i.site) {
        x.fillStyle = '#d9def5';
        x.font = 'italic 36px Georgia,serif';
        wrapT(x, '« ' + i.line + '… »', W - 220).slice(0, 5).forEach(l => {
            x.fillText(l, W / 2, y);
            y += 50
        }
        )
    }
    x.fillStyle = '#fff';
    x.font = 'bold 46px Georgia,serif';
    x.fillText('par ' + S.penName, W / 2, H - 170);
    x.fillStyle = '#c9d0ee';
    x.font = '28px Arial';
    x.fillText(S.title, W / 2, H - 115);
    x.font = '24px Arial';
    x.fillText(i.url.replace(/^https?:\/\//, '').split('#')[0], W / 2, H - 75);
    const url = c.toDataURL('image/png');
    M(`<h3>Partager en image</h3><img src="${url}" style="width:100%;border-radius:12px"><a class="btn" download="publication.png" href="${url}">Télécharger l’image</a><button class="btn" id="shb">Partager l’image</button>`);
    $('#shb').onclick = () => c.toBlob(async b => {
        const f = new File([b],'publication.png',{
            type: 'image/png'
        });
        if (navigator.canShare && navigator.canShare({
            files: [f]
        }))
            try {
                await navigator.share({
                    files: [f],
                    title: i.title,
                    text: stext(i)
                })
            } catch (_) {}
        else
            toast('Téléchargez l’image puis partagez-la')
    }
    )
}
/* ---- j’aime et commentaires ---- */
const Soc = CFG.LOCAL ? {
    async likes(k) {
        const a = (LJ('nio_lk', {})[k] || []);
        return {
            count: a.length,
            liked: a.includes(dev())
        }
    },
    async toggle(k) {
        const m = LJ('nio_lk', {})
          , a = m[k] || []
          , d = dev();
        m[k] = a.includes(d) ? a.filter(x => x != d) : [...a, d];
        localStorage.nio_lk = JSON.stringify(m);
        return this.likes(k)
    },
    async comments(k) {
        return LJ('nio_cm', []).filter(c => c.item == k)
    },
    async add(k, n, b) {
        const a = LJ('nio_cm', []);
        a.push({
            id: Date.now(),
            item: k,
            name: n,
            body: b,
            created_at: new Date().toISOString()
        });
        localStorage.nio_cm = JSON.stringify(a)
    },
    async del(id) {
        localStorage.nio_cm = JSON.stringify(LJ('nio_cm', []).filter(c => c.id != id))
    }
} : {
    async rpc(f, k) {
        const r = await fetch(CFG.URL + '/rest/v1/rpc/' + f, {
            method: 'POST',
            headers: Store.H(),
            body: JSON.stringify({
                p_item: k,
                p_device: dev()
            })
        });
        if (!r.ok)
            throw Error('x');
        return r.json()
    },
    likes(k) {
        return this.rpc('get_likes', k)
    },
    toggle(k) {
        return this.rpc('toggle_like', k)
    },
    async comments(k) {
        const r = await fetch(CFG.URL + '/rest/v1/book_comments?item=eq.' + encodeURIComponent(k) + '&order=id.asc&select=*', {
            headers: Store.H(),
            cache: 'no-store'
        });
        if (!r.ok)
            throw Error('x');
        return r.json()
    },
    async add(k, n, b) {
        const r = await fetch(CFG.URL + '/rest/v1/book_comments', {
            method: 'POST',
            headers: {
                ...Store.H(),
                Prefer: 'return=minimal'
            },
            body: JSON.stringify({
                item: k,
                name: n,
                body: b
            })
        });
        if (!r.ok)
            throw Error('x')
    },
    async del(id) {
        const t = await Store.token();
        const r = await fetch(CFG.URL + '/rest/v1/book_comments?id=eq.' + id, {
            method: 'DELETE',
            headers: Store.H(t)
        });
        if (!r.ok)
            throw Error('x')
    }
};
function engage(k, i) {
    CK = k;
    CI = i;
    $('#eng').innerHTML = `${shareBar()}<div class="share"><button class="like" id="lk" onclick="likeIt()">J’aime <span id="lc">0</span></button></div><h3>Commentaires</h3><div id="cml">Chargement…</div><div class="form"><label>Votre nom</label><input id="cn" value="${esc(localStorage.nio_name || '')}" maxlength="60"><label>Votre commentaire</label><textarea id="cbx" rows="4" maxlength="1000"></textarea><button class="btn" onclick="sendCm()">Commenter</button></div>`;
    refreshEng()
}
async function refreshEng() {
    const k = CK;
    try {
        const [l,c] = await Promise.all([Soc.likes(k), Soc.comments(k)]);
        if (k != CK)
            return;
        $('#lc').textContent = l.count;
        $('#lk').classList.toggle('on', l.liked);
        const adm = Store.logged();
        $('#cml').innerHTML = c.map(x => `<div class="cmi"><b>${esc(x.name)}</b> <small class="mut">${fdt(x.created_at)}</small><p>${esc(x.body)}</p>${adm ? `<button onclick="delCmt(${x.id})">Supprimer</button>` : ''}</div>`).join('') || '<p class="mut">Soyez le premier à commenter.</p>'
    } catch (e) {
        const m = $('#cml');
        if (m)
            m.textContent = 'J’aime et commentaires seront bientôt disponibles.'
    }
}
const likeIt = async () => {
    try {
        const l = await Soc.toggle(CK);
        $('#lc').textContent = l.count;
        $('#lk').classList.toggle('on', l.liked)
    } catch (e) {
        toast('Indisponible pour le moment')
    }
}
;
const sendCm = async () => {
    const n = $('#cn').value.trim()
      , b = $('#cbx').value.trim();
    if (!n || !b)
        return toast('Nom et commentaire obligatoires');
    try {
        await Soc.add(CK, n, b);
        localStorage.nio_name = n;
        $('#cbx').value = '';
        refreshEng()
    } catch (e) {
        toast('Envoi impossible pour le moment')
    }
}
;
const delCmt = async id => {
    if (!confirm('Supprimer ce commentaire ?'))
        return;
    try {
        await Soc.del(id);
        refreshEng()
    } catch (e) {
        toast('Suppression impossible')
    }
}
;
if (typeof D !== 'undefined' && D)
    renderLit();
  
