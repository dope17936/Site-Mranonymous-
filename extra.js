/* essais et partenariat */
const veas = () => (D.essays || []).filter(p => p.visible !== false && ok(p.date));
let ETH = ''
  , PTL = []
  , PTLOAD = false
  , JBUSY = false;
const setETH = i => {
    ETH = i < 0 ? '' : [...new Set(veas().map(p => p.theme).filter(Boolean))][i];
    renderExtra()
}
;
const lj2 = k => {
    try {
        return JSON.parse(localStorage[k]) || []
    } catch (_) {
        return []
    }
}
;
const PT = CFG.LOCAL ? {
    async list() {
        return lj2('nio_pt').filter(p => p.approved)
    },
    async photos(id) {
        return lj2('nio_ptph').filter(x => x.partner_id == id)
    },
    async submit(r, photos) {
        const a = lj2('nio_pt')
          , id = Date.now();
        a.push({
            ...r,
            id,
            approved: false,
            created_at: new Date().toISOString()
        });
        localStorage.nio_pt = JSON.stringify(a);
        const b = lj2('nio_ptph');
        photos.forEach( (im, i) => b.push({
            id: id + i + 1,
            partner_id: id,
            img: im
        }));
        localStorage.nio_ptph = JSON.stringify(b);
        return true
    }
} : {
    async list() {
        const r = await fetch(CFG.URL + '/rest/v1/partners?select=*&approved=eq.true&order=id.desc', {
            headers: Store.H(),
            cache: 'no-store'
        });
        if (!r.ok)
            throw Error('x');
        return r.json()
    },
    async photos(id) {
        const r = await fetch(CFG.URL + '/rest/v1/partner_photos?partner_id=eq.' + id + '&select=*&order=id.asc', {
            headers: Store.H()
        });
        if (!r.ok)
            throw Error('x');
        return r.json()
    },
    async submit(r, photos) {
        const H = Store.H()
          , rp = await fetch(CFG.URL + '/rest/v1/rpc/submit_partner', {
            method: 'POST',
            headers: H,
            body: JSON.stringify({
                ...r,
                photos
            })
        });
        if (rp.ok)
            return true;
        const t = await rp.text();
        if (!/function|schema cache|Could not find|column/i.test(t))
            throw Error('Envoi impossible pour le moment');
        const post = b => fetch(CFG.URL + '/rest/v1/partners', {
            method: 'POST',
            headers: {
                ...H,
                Prefer: 'return=minimal'
            },
            body: JSON.stringify({
                ...b,
                approved: false
            })
        });
        let ins = await post(r);
        if (!ins.ok) {
            const {bio, slogan, ...base} = r;
            base.message = 'DESCRIPTION : ' + bio + (slogan ? '\nSLOGAN : ' + slogan : '') + '\n\n' + (r.message || '');
            ins = await post(base)
        }
        if (!ins.ok)
            throw Error('Envoi impossible pour le moment');
        return false
    }
};
const fdate = d => new Date(d).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
function renderExtra() {
    const E = veas()
      , th = [...new Set(E.map(p => p.theme).filter(Boolean))];
    $('#essays').innerHTML = `<h2>Les essais</h2><p class="mut">Réflexions et idées à lire, aimer, commenter et partager.</p>${th.length ? `<div class="chips"><button class="${!ETH ? 'on' : ''}" onclick="setETH(-1)">Tous</button>${th.map( (t, i) => `<button class="${ETH == t ? 'on' : ''}" onclick="setETH(${i})">${esc(t)}</button>`).join('')}</div>` : ''}<div class="pl">${E.filter(p => !ETH || p.theme == ETH).map(p => `<a class="pc" href="#essay/${p.id}"><h3>${esc(p.title)}</h3>${p.theme ? `<span class="chip">${esc(p.theme)}</span>` : ''}<p>${esc(p.text.slice(0, 140))}${p.text.length > 140 ? '…' : ''}</p></a>`).join('') || '<p class="mut">Les premiers essais arrivent bientôt.</p>'}</div>`;
    if (!PTLOAD) {
        PTLOAD = true;
        PT.list().then(r => {
            PTL = r;
            renderPartners()
        }
        ).catch( () => {
            PTL = [];
            renderPartners()
        }
        )
    } else
        renderPartners()
}
function renderPartners() {
    $('#partners').innerHTML = `<h2>Partenariat</h2><p class="mut">Des entreprises et des personnes qui soutiennent la littérature.</p>${PTL.length ? `<div class="pts">${PTL.map(p => `<a class="pt" href="#partner/${p.id}">${p.logo ? `<img src="${esc(p.logo)}" alt="">` : ''}<b>${esc(p.brand || p.business || p.full_name)}</b>${p.slogan ? `<i>${esc(p.slogan)}</i>` : ''}<small>${p.kind == 'DON' ? 'DONATEUR' : esc(p.kind)}</small></a>`).join('')}</div>` : '<p class="mut">Les premiers partenaires apparaîtront ici.</p>'}<a class="btn" href="#join">Devenir partenaire, sponsor ou donateur</a>`
}
function tvFrame(body) {
    $('#tv').innerHTML = `<div class="tvb"><button class="ghost" onclick="closeTV()">Fermer</button><b>${esc(D.site.title)}</b></div><div class="tvc">${body}</div>`;
    $('#tv').classList.remove('hide');
    $('#tv').scrollTop = 0
}
function openEssay(id) {
    const p = (D.essays || []).find(x => x.id == id);
    if (!p)
        return;
    const i = {
        title: p.title,
        type: 'essai',
        line: p.text.slice(0, 120),
        url: baseUrl() + '#essay/' + id
    };
    tvFrame(`${p.theme ? `<span class="chip">${esc(p.theme)}</span>` : ''}<h1>${esc(p.title)}</h1><p class="mut">par ${esc(D.site.penName)}</p><div class="ptx">${esc(p.text)}</div><div id="eng"></div>`);
    engage('essay:' + id, i)
}
async function openPartner(id) {
    const p = PTL.find(x => x.id == id);
    if (!p)
        return;
    const wa = String(p.phone || '').replace(/\D/g, '');
    tvFrame(`<div style="text-align:center">${p.logo ? `<img src="${esc(p.logo)}" style="width:110px;height:110px;object-fit:contain" alt="">` : ''}<h1>${esc(p.brand || p.business || p.full_name)}</h1>${p.slogan ? `<p class="slg">${esc(p.slogan)}</p>` : ''}<span class="chip">${p.kind == 'DON' ? 'DONATEUR' : esc(p.kind)}</span></div>${p.business ? `<p><b>Entreprise :</b> ${esc(p.business)}${p.brand ? ' · <b>Marque :</b> ' + esc(p.brand) : ''}</p>` : ''}${p.bio ? `<h2>À propos</h2><p style="white-space:pre-wrap">${esc(p.bio)}</p>` : ''}${p.phone ? `<p><b>Téléphone :</b> <a href="tel:${esc(p.phone)}">${esc(p.phone)}</a>${wa ? ` · <a target="_blank" rel="noopener" href="https://wa.me/${wa}">WhatsApp</a>` : ''}</p>` : ''}<div id="pgal"><p class="mut">Chargement des photos…</p></div>`);
    try {
        const ph = await PT.photos(id);
        if (location.hash == '#partner/' + id)
            $('#pgal').innerHTML = ph.length ? `<h2>Nos produits et réalisations</h2><div class="gal">${ph.map(x => `<img src="${esc(x.img)}" alt="" onclick="M('<img src=&quot;'+this.src+'&quot; style=&quot;width:100%&quot;>')">`).join('')}</div>` : ''
    } catch (e) {
        const g = $('#pgal');
        if (g)
            g.innerHTML = ''
    }
}
/* ---- formulaire partenaire ---- */
const jfields = ['jk', 'jn', 'jb', 'jm', 'js', 'jbio', 'je', 'jt', 'ja', 'jx'];
function openJoin() {
    const d = lj2('nio_jd_o') || [];
    const dr = ( () => {
        try {
            return JSON.parse(localStorage.nio_jd) || {}
        } catch (_) {
            return {}
        }
    }
    )();
    const v = k => esc(dr[k] || '');
    tvFrame(`<h1>Devenir partenaire</h1><p class="mut">Remplissez le formulaire. Votre demande sera examinée par l’administrateur ; si elle est approuvée, votre fiche apparaîtra sur le site avec votre logo.</p><div class="form"><label>Je souhaite être</label><select id="jk"><option value="PARTENAIRE">PARTENAIRE</option><option value="SPONSOR">SPONSOR</option><option value="DON">DONATEUR (don volontaire)</option></select><label>Nom complet *</label><input id="jn" value="${v('jn')}"><label>Nom de l’entreprise</label><input id="jb" value="${v('jb')}"><label>Nom de la marque</label><input id="jm" value="${v('jm')}"><label>Slogan (facultatif)</label><input id="js" maxlength="120" value="${v('js')}"><label>Description de l’entreprise * (au moins 3 lignes)</label><textarea id="jbio" rows="6" maxlength="2000">${v('jbio')}</textarea><label>Logo (facultatif)</label><input id="jl" type="file" accept="image/*"><label>Photos de vos produits (4 maximum)</label><input id="jph" type="file" accept="image/*" multiple><label>Email</label><input id="je" type="email" value="${v('je')}"><label>Téléphone / WhatsApp *</label><input id="jt" value="${v('jt')}"><label>Montant ou type de soutien (facultatif)</label><input id="ja" value="${v('ja')}"><label>Message</label><textarea id="jx" rows="3">${v('jx')}</textarea><p class="mut">Votre téléphone et votre description seront affichés sur la fiche publique.</p><p id="jerr" class="err"></p><button class="btn" id="jsend" onclick="sendJoin()">Envoyer ma demande</button></div>`);
    if (dr.jk)
        $('#jk').value = dr.jk
}
document.addEventListener('input', e => {
    if (location.hash == '#join' && jfields.includes(e.target.id)) {
        let d = {};
        try {
            d = JSON.parse(localStorage.nio_jd) || {}
        } catch (_) {}
        d[e.target.id] = e.target.value;
        localStorage.nio_jd = JSON.stringify(d)
    }
}
);
const rdImg = (f, max, q, png) => new Promise(ok => {
    if (!f)
        return ok('');
    const r = new FileReader();
    r.onload = () => {
        const i = new Image();
        i.onload = () => {
            const k = Math.min(1, max / Math.max(i.width, i.height))
              , c = document.createElement('canvas');
            c.width = Math.round(i.width * k);
            c.height = Math.round(i.height * k);
            c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
            ok(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q))
        }
        ;
        i.onerror = () => ok('');
        i.src = r.result
    }
    ;
    r.readAsDataURL(f)
}
);
async function sendJoin() {
    if (JBUSY)
        return;
    const er = $('#jerr')
      , bt = $('#jsend')
      , V2 = id => ($('#' + id).value || '').trim();
    er.textContent = '';
    try {
        const bio = V2('jbio')
          , k = $('#jk').value;
        if (!V2('jn'))
            throw Error('Le nom complet est obligatoire.');
        if (!V2('jt'))
            throw Error('Le téléphone est obligatoire.');
        if (k != 'DON' && bio.length < 120)
            throw Error('La description doit faire au moins 3 lignes (environ 120 caractères).');
        JBUSY = true;
        bt.disabled = true;
        bt.textContent = 'Envoi en cours…';
        const logo = await rdImg($('#jl').files[0], 220, 0, 1)
          , photos = (await Promise.all([...$('#jph').files].slice(0, 4).map(f => rdImg(f, 720, .78)))).filter(Boolean);
        const r = {
            kind: k,
            full_name: V2('jn'),
            business: V2('jb'),
            brand: V2('jm'),
            email: V2('je'),
            phone: V2('jt'),
            amount: V2('ja'),
            message: V2('jx'),
            logo,
            bio,
            slogan: V2('js')
        };
        const full = await PT.submit(r, photos);
        localStorage.removeItem('nio_jd');
        const t = r.brand || r.business || r.full_name;
        closeTV();
        history.replaceState(null, '', location.pathname + location.search);
        M(`<h3>Demande envoyée</h3><p>Merci ! L’administrateur va examiner votre demande.${full || !photos.length ? '' : ' Les photos seront ajoutées par l’administrateur.'}</p><a class="btn" target="_blank" href="https://wa.me/${esc(D.site.orderNumber)}?text=${encodeURIComponent('Bonjour NIO_G le visionnaire obstiné ✍️, je viens de faire une demande de ' + r.kind + ' (' + t + ') sur votre site.')}">Prévenir sur WhatsApp</a>`)
    } catch (x) {
        er.textContent = x.message || 'Erreur'
    } finally {
        JBUSY = false;
        if ($('#jsend')) {
            $('#jsend').disabled = false;
            $('#jsend').textContent = 'Envoyer ma demande'
        }
    }
}
