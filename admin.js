const Admin = ( () => {
    let A, root, ov, onc;
    const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[c]));
    const get = p => p.split('.').reduce( (o, k) => o?.[k], A);
    const mark = () => {
        const b = document.getElementById('pub');
        if (b)
            b.textContent = '💾 Publier *'
    }
    ;
    const set = (p, v) => {
        const k = p.split('.')
          , l = k.pop();
        k.reduce( (o, x) => o[x], A)[l] = v;
        mark()
    }
    ;
    const F = (p, l, t='text') => {
        const v = get(p);
        return t == 'area' ? `<label>${l}</label><textarea rows="${p.includes('text') ? 9 : 4}" oninput="Admin.set('${p}',this.value)">${esc(v)}</textarea>` : t == 'check' ? `<label><input type="checkbox" ${v ? 'checked' : ''} onchange="Admin.set('${p}',this.checked)"> ${l}</label>` : `<label>${l}</label><input type="${t}" value="${esc(v)}" oninput="Admin.set('${p}',${t == 'number' ? '+this.value' : 'this.value'})">`
    }
    ;
    if (!document.getElementById('admcss')) {
        const s = document.createElement('style');
        s.id = 'admcss';
        s.textContent = `.adm{font:15px system-ui;color:#1a2140}.adm details{background:#fff;border-radius:10px;margin:10px 0;padding:12px}.adm summary{font-weight:700;font-size:17px}.adm label{display:block;margin-top:8px;font-size:13px;color:#556;font-weight:400}.adm input,.adm textarea,.adm select{width:100%;padding:10px;border:1px solid #ccd;border-radius:8px;font:inherit}.adm button{padding:10px 14px;border:0;border-radius:8px;background:#cc3322;color:#fff;font-weight:700;margin:6px 6px 0 0;cursor:pointer}.adm .g{background:#667}.adm .c{border:1px solid #dde;border-radius:8px;padding:10px;margin-top:10px}.adm input[type=checkbox]{width:auto}.adm input[type=color]{height:44px}.adm .top{position:sticky;top:0;background:#0f1b3d;padding:8px;border-radius:10px;z-index:3}.adm small{color:#667}`;
        document.head.appendChild(s)
    }
    function mount(el, onClose) {
        onc = onClose;
        ov = null;
        if (!el) {
            ov = el = document.createElement('div');
            ov.style.cssText = 'position:fixed;inset:0;z-index:50;background:#eef1f8;overflow:auto;padding:12px';
            document.body.appendChild(ov)
        }
        root = el;
        root.classList.add('adm');
        Store.logged() ? start() : loginUI()
    }
    function loginUI() {
        root.innerHTML = `<h2>Administration</h2><label>Imèl</label><input id="le" type="email" autocomplete="username"><label>Modpas</label><input id="lp" type="password" autocomplete="current-password"><button onclick="Admin.go()">Konekte</button>`
    }
    async function go() {
        try {
            await Store.login(document.getElementById('le').value.trim(), document.getElementById('lp').value);
            start()
        } catch (e) {
            alert(e.message)
        }
    }
    async function start() {
        root.innerHTML = 'Chajman...';
        A = await Store.load();
        A.poems = A.poems || [];
        A.recueils = A.recueils || [];
        A.essays = A.essays || [];
        draw()
    }
    function draw() {
        const o = [...root.querySelectorAll('details')].map(d => d.open)
          , y = ov ? ov.scrollTop : scrollY;
        let h = `<div class="top"><button id="pub" onclick="Admin.pub()">💾 Publier</button><button class="g" onclick="Admin.dl()">⬇ Sovgad</button>${CFG.LOCAL ? '' : '<button class="g" onclick="Admin.out()">Dekonekte</button>'}${ov ? '<button class="g" onclick="Admin.close()">Fèmen</button>' : ''}</div><p><small>${CFG.LOCAL ? 'Mòd tès lokal: done yo sove sèlman sou aparèy sa a.' : 'Chanjman yo parèt pou tout moun sèlman apre ou klike Publier.'}</small></p>`;
        h += `<details><summary>🌐 Sit la</summary>${[['site.title', 'Tit'], ['site.tagline', 'Soutit'], ['site.logo', 'Logo (non fichye oswa lyen)'], ['site.heroTitle', 'Gwo tit paj dakèy'], ['site.heroText', 'Tèks anba tit la', 'area'], ['site.penName', 'Non plim'], ['site.authorName', 'Non konplè'], ['site.roles', 'Pwofesyon'], ['site.quote', 'Sitasyon'], ['site.bio', 'Biyografi / karyè', 'area'], ['site.orderNumber', 'Nimewo WhatsApp kòmand (ak kòd peyi, san +)']].map(a => F(...a)).join('')}</details>`;
        h += `<details><summary>🛒 Boutik</summary>${F('shop.open', 'Boutik la ouvè', 'check')}${F('shop.opensOn', 'Dat ouvèti (vid = kounye a)', 'date')}${F('shop.rates.USD', '1 USD = ? HTG', 'number')}${F('shop.rates.EUR', '1 EUR = ? HTG', 'number')}${F('services.custom', 'Pèmèt demann powèm/liv sou mezi', 'check')}</details>`;
        h += `<details><summary>📢 Anons</summary><small>Si dat la nan lavni, l ap parèt "Bientôt".</small>${A.news.map( (n, i) => `<div class="c">${F(`news.${i}.text`, 'Mesaj')}${F(`news.${i}.date`, 'Dat', 'date')}<button class="g" onclick="Admin.del('news',${i})">Efase</button></div>`).join('')}<button onclick="Admin.add('news')">+ Anons</button></details>`;
        if (window.AP)
            h += AP.read();
        h += `<details><summary>📚 Liv</summary>${A.books.map( (b, i) => `<div class="c"><b>${esc(b.title)}</b>${[['title', 'Tit'], ['genre', 'Genre'], ['cover', 'Imaj kouvèti (lyen, opsyonèl)'], ['pdf', 'Pri PDF (HTG)', 'number'], ['paper', 'Pri papye (HTG)', 'number'], ['date', 'Disponib depi (vid = kounye a)', 'date']].map(a => F(`books.${i}.${a[0]}`, a[1], a[2])).join('')}${F(`books.${i}.color`, 'Koulè kouvèti', 'color')}${F(`books.${i}.visible`, 'Vizib sou sit la', 'check')}${F(`books.${i}.shop`, 'Vizib nan boutik', 'check')}<p><b>Chapit</b></p>${b.chapters.map( (c, j) => `<div class="c">${F(`books.${i}.chapters.${j}.title`, 'Tit chapit')}${F(`books.${i}.chapters.${j}.date`, 'Disponib depi', 'date')}${F(`books.${i}.chapters.${j}.text`, 'Tèks (chak liy = nouvo paragraf)', 'area')}<button class="g" onclick="Admin.del('ch',${i},${j})">Efase chapit</button></div>`).join('')}<button onclick="Admin.add('ch',${i})">+ Chapit</button><button class="g" onclick="Admin.del('books',${i})">Efase liv la</button></div>`).join('')}<button onclick="Admin.add('book')">+ Nouvo liv</button></details>`;
        h += `<details><summary>Powèm</summary>${A.poems.map( (p, i) => `<div class="c"><b>${esc(p.title)}</b>${F(`poems.${i}.title`, 'Tit powèm')}${F(`poems.${i}.theme`, 'Tèm (ex : lanmou, ekzil, espwa)')}${F(`poems.${i}.date`, 'Disponib depi (vid = kounye a)', 'date')}${F(`poems.${i}.visible`, 'Vizib sou sit la', 'check')}${F(`poems.${i}.text`, 'Tèks powèm lan', 'area')}<button class="g" onclick="Admin.del('poems',${i})">Efase</button></div>`).join('')}<button onclick="Admin.add('poem')">+ Nouvo powèm</button></details>`;
        h += `<details><summary>Recueil de poèmes</summary>${A.recueils.map( (r, i) => `<div class="c"><b>${esc(r.title)}</b>${F(`recueils.${i}.title`, 'Non recueil la')}${F(`recueils.${i}.summary`, 'Prezantasyon', 'area')}${F(`recueils.${i}.cover`, 'Imaj kouvèti (lyen, opsyonèl)')}${F(`recueils.${i}.color`, 'Koulè kouvèti', 'color')}${F(`recueils.${i}.date`, 'Disponib depi', 'date')}${F(`recueils.${i}.visible`, 'Vizib sou sit la', 'check')}<p><b>Powèm yo</b></p>${r.poems.map( (p, j) => `<div class="c">${F(`recueils.${i}.poems.${j}.title`, 'Tit powèm')}${F(`recueils.${i}.poems.${j}.theme`, 'Tèm (powèm yo klase pa tèm)')}${F(`recueils.${i}.poems.${j}.text`, 'Tèks', 'area')}<button class="g" onclick="Admin.del('rp',${i},${j})">Efase powèm</button></div>`).join('')}<button onclick="Admin.add('rp',${i})">+ Powèm</button><button class="g" onclick="Admin.del('recueils',${i})">Efase recueil la</button></div>`).join('')}<button onclick="Admin.add('rec')">+ Nouvo recueil</button></details>`;
        h += `<details><summary>Esè</summary>${A.essays.map( (p, i) => `<div class="c"><b>${esc(p.title)}</b>${F(`essays.${i}.title`, 'Tit esè a')}${F(`essays.${i}.theme`, 'Tèm (ex : edikasyon, sosyete, lavi)')}${F(`essays.${i}.date`, 'Disponib depi (vid = kounye a)', 'date')}${F(`essays.${i}.visible`, 'Vizib sou sit la', 'check')}${F(`essays.${i}.text`, 'Tèks esè a', 'area')}<button class="g" onclick="Admin.del('essays',${i})">Efase</button></div>`).join('')}<button onclick="Admin.add('essay')">+ Nouvo esè</button></details>`;
        h += `<details><summary id="psum">Partenaires</summary><div id="padm">Chajman…</div></details>`;
        h += `<details><summary>🔗 Lyen & platfòm</summary>${A.links.map( (l, i) => `<div class="c">${[['name', 'Non'], ['ic', 'Ti lèt ikòn'], ['handle', 'Tèks anba'], ['url', 'Lyen']].map(a => F(`links.${i}.${a[0]}`, a[1])).join('')}<button class="g" onclick="Admin.del('links',${i})">Efase</button></div>`).join('')}<button onclick="Admin.add('link')">+ Nouvo lyen</button></details>`;
        h += `<details><summary>💬 Mesaj WhatsApp otomatik</summary><small>Varyab: {titre} {format} {prix} {nom} {type} {details}. Kliyan an ka modifye mesaj la anvan l voye l.</small>${F('site.msgOrder', 'Mesaj kòmand liv', 'area')}${F('site.msgCustom', 'Mesaj demann powèm/liv', 'area')}</details>`;
        h += `<details><summary>💾 Done</summary><label>Enpòte yon sovgad (.json)</label><input type="file" accept=".json" onchange="Admin.imp(this.files[0])"><button class="g" onclick="Admin.reset()">Retounen done orijinal</button></details>`;
        root.innerHTML = h;
        if (window.AP)
            AP.enh(root);
        root.querySelectorAll('details').forEach( (d, i) => d.open = o[i] || false);
        (ov || window).scrollTo(0, y);
        plist()
    }
    function add(k, i) {
        ({
            news: () => A.news.unshift({
                text: '',
                date: ''
            }),
            link: () => A.links.push({
                ic: '',
                name: '',
                handle: '',
                url: ''
            }),
            book: () => A.books.push({
                id: 'b' + Date.now(),
                title: 'Nouveau livre',
                genre: 'Roman',
                color: '#cc3322',
                cover: '',
                pdf: 250,
                paper: 600,
                shop: true,
                visible: true,
                date: '',
                chapters: []
            }),
            essay: () => A.essays.unshift({
                id: 'e' + Date.now(),
                title: 'Nouvel essai',
                theme: '',
                text: '',
                date: '',
                visible: true
            }),
            poem: () => A.poems.unshift({
                id: 'p' + Date.now(),
                title: 'Nouveau poème',
                theme: '',
                text: '',
                date: '',
                visible: true
            }),
            rec: () => A.recueils.push({
                id: 'r' + Date.now(),
                title: 'Nouveau recueil',
                summary: '',
                color: '#12306b',
                cover: '',
                date: '',
                visible: true,
                poems: []
            }),
            rp: () => A.recueils[i].poems.push({
                id: 'q' + Date.now(),
                title: 'Nouveau poème',
                theme: '',
                text: ''
            }),
            ch: () => A.books[i].chapters.push({
                title: 'Chapitre ' + (A.books[i].chapters.length + 1),
                date: '',
                text: ''
            })
        })[k]();
        mark();
        draw()
    }
    function del(a, i, j) {
        if (!confirm('Efase?'))
            return;
        a == 'ch' ? A.books[i].chapters.splice(j, 1) : a == 'rp' ? A.recueils[i].poems.splice(j, 1) : A[a].splice(i, 1);
        mark();
        draw()
    }
    async function pub() {
        try {
            const ok = await Store.save(A);
            if (ok) {
                document.getElementById('pub').textContent = '💾 Publier';
                alert(CFG.LOCAL ? 'Sove ✔' : 'Pibliye ✔ Tout moun wè l kounye a.')
            } else
                alert(Store.err || 'Echèk: verifye imèl ou nan SQL la ak koneksyon entènèt la.')
        } catch (e) {
            Store.logout();
            alert('Sesyon fini. Rekonekte.');
            loginUI()
        }
    }
    function dl() {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(A, null, 1)],{
            type: 'application/json'
        }));
        a.download = 'sovgad-nio-g.json';
        a.click()
    }
    function imp(f) {
        const r = new FileReader();
        r.onload = () => {
            A = JSON.parse(r.result);
            mark();
            draw()
        }
        ;
        r.readAsText(f)
    }
    function reset() {
        if (confirm('Retounen nan done orijinal?')) {
            A = structuredClone(DEFAULT_DATA);
            mark();
            draw()
        }
    }
    function out() {
        Store.logout();
        loginUI()
    }
    function close() {
        ov.remove();
        onc && onc()
    }
    const lj = (k) => {
        try {
            return JSON.parse(localStorage[k]) || []
        } catch (_) {
            return []
        }
    }
    ;
    async function plist() {
        const el = document.getElementById('padm');
        if (!el)
            return;
        let rows;
        try {
            if (CFG.LOCAL)
                rows = lj('nio_pt');
            else {
                const t = await Store.token();
                const r = await fetch(CFG.URL + '/rest/v1/partners?select=id,kind,full_name,business,brand,slogan,bio,phone,email,approved,created_at&order=id.desc', {
                    headers: Store.H(t)
                });
                if (!r.ok)
                    throw Error('x');
                rows = await r.json()
            }
        } catch (e) {
            el.textContent = 'Impossible de charger les partenaires (SQL partenaires pas encore exécuté ?).';
            return
        }
        const n = rows.filter(x => !x.approved).length
          , sm = document.getElementById('psum');
        if (sm)
            sm.textContent = 'Partenaires' + (n ? ' (' + n + ' en attente)' : '');
        el.innerHTML = rows.map(x => `<div class="c"><b>${esc(x.kind)}</b> : ${esc(x.brand || x.business || x.full_name)} ${x.approved ? '(visible)' : '(en attente)'}<br><small>${esc(x.full_name)} · ${esc(x.phone)} · ${esc(x.email)}</small><br><i>${esc(x.slogan)}</i><p>${esc(x.bio)}</p><button onclick="Admin.pact(${x.id},${!x.approved})">${x.approved ? 'Masquer' : 'Approuver'}</button><button class="g" onclick="Admin.pdel(${x.id})">Efase</button></div>`).join('') || 'Pa gen demann pou kounye a.'
    }
    async function pact(id, v) {
        try {
            if (CFG.LOCAL)
                localStorage.nio_pt = JSON.stringify(lj('nio_pt').map(x => x.id == id ? {
                    ...x,
                    approved: v
                } : x));
            else {
                const t = await Store.token();
                await fetch(CFG.URL + '/rest/v1/partners?id=eq.' + id, {
                    method: 'PATCH',
                    headers: Store.H(t),
                    body: JSON.stringify({
                        approved: v
                    })
                })
            }
        } catch (e) {
            alert('Echèk')
        }
        plist()
    }
    async function pdel(id) {
        if (!confirm('Efase demann sa a ?'))
            return;
        try {
            if (CFG.LOCAL)
                localStorage.nio_pt = JSON.stringify(lj('nio_pt').filter(x => x.id != id));
            else {
                const t = await Store.token();
                await fetch(CFG.URL + '/rest/v1/partners?id=eq.' + id, {
                    method: 'DELETE',
                    headers: Store.H(t)
                })
            }
        } catch (e) {
            alert('Echèk')
        }
        plist()
    }
    return {
        mount,
        go,
        set,
        add,
        del,
        pub,
        dl,
        imp,
        reset,
        out,
        close,
        pact,
        pdel,
        data: () => A,
        redraw: () => draw(),
        mark
    }
}
)();
               
