/* Fiche de commande « sur papier » : au lieu d'un simple texte, WhatsApp reçoit une vraie feuille
   (papier ligné, marge rouge, écriture à l'encre) sous forme d'image. */
(function() {
    const g = id => document.getElementById(id);
    const val = id => ((g(id) || {}).value || '').trim();
    function wrap(ctx, t, w) {
        const out = [];
        String(t || '').split('\n').forEach(par => {
            let l = '';
            par.split(/\s+/).forEach(wd => {
                const x = l ? l + ' ' + wd : wd;
                if (ctx.measureText(x).width > w && l) {
                    out.push(l);
                    l = wd
                } else
                    l = x
            }
            );
            out.push(l)
        }
        );
        return out
    }
    function sheet(title, rows, body) {
        const W = 1080
          , LH = 46
          , M0 = 150
          , TW = W - M0 - 70
          , c = document.createElement('canvas')
          , x = c.getContext('2d');
        x.font = 'italic 30px Georgia,serif';
        const lay = rows.map(r => ({
            l: r[0],
            v: wrap(x, r[1] || '—', TW)
        }));
        let bl = body ? wrap(x, body, TW) : [];
        let H = 360 + lay.reduce( (a, r) => a + LH * (1 + r.v.length) + 10, 0) + (bl.length ? LH * (bl.length + 2) : 0) + 220;
        H = Math.max(H, 1000);
        c.width = W;
        c.height = H;
        x.fillStyle = '#fffdf6';
        x.fillRect(0, 0, W, H);
        x.strokeStyle = '#c9d7ee';
        x.lineWidth = 2;
        for (let y = 300; y < H - 60; y += LH) {
            x.beginPath();
            x.moveTo(0, y);
            x.lineTo(W, y);
            x.stroke()
        }
        x.strokeStyle = '#e08a8a';
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(110, 0);
        x.lineTo(110, H);
        x.stroke();
        x.fillStyle = '#e9e6dc';
        [160, H / 2, H - 160].forEach(y => {
            x.beginPath();
            x.arc(46, y, 16, 0, 7);
            x.fill()
        }
        );
        const S = (typeof D !== 'undefined' && D && D.site) || {};
        x.fillStyle = '#14224f';
        x.font = 'bold 40px Georgia,serif';
        x.fillText(S.penName || 'NIO_G', M0, 90);
        x.font = 'italic 26px Georgia,serif';
        x.fillStyle = '#4a5680';
        x.fillText(S.tagline || '', M0, 130);
        x.fillStyle = '#14224f';
        x.font = 'bold 54px Georgia,serif';
        x.fillText(title, M0, 225);
        x.font = '24px Georgia,serif';
        x.fillStyle = '#6b7399';
        x.fillText(new Date().toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }), W - 330, 90);
        let y = 300 + LH - 10;
        lay.forEach(r => {
            x.fillStyle = '#8a5a1a';
            x.font = 'bold 22px Georgia,serif';
            x.fillText(r.l.toUpperCase(), M0, y - 12);
            y += LH - 6;
            x.fillStyle = '#1b2f8f';
            x.font = 'italic 32px Georgia,serif';
            r.v.forEach(t => {
                x.fillText(t, M0, y);
                y += LH
            }
            );
            y += 10
        }
        );
        if (bl.length) {
            x.fillStyle = '#8a5a1a';
            x.font = 'bold 22px Georgia,serif';
            x.fillText('MESSAGE', M0, y);
            y += LH;
            x.fillStyle = '#1b2f8f';
            x.font = 'italic 30px Georgia,serif';
            bl.forEach(t => {
                x.fillText(t, M0, y);
                y += LH
            }
            )
        }
        x.fillStyle = '#14224f';
        x.font = 'italic 28px Georgia,serif';
        x.fillText('Merci, et à très bientôt.', M0, H - 100);
        return new Promise(ok => c.toBlob(b => ok(b), 'image/png'))
    }
    async function show(title, rows, body, text) {
        const blob = await sheet(title, rows, body)
          , url = URL.createObjectURL(blob)
          , file = new File([blob],'fiche-de-commande.png',{
            type: 'image/png'
        });
        const o = document.createElement('div');
        o.id = 'pap';
        o.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:#0b1229f2;overflow:auto;padding:14px;font:16px system-ui';
        o.innerHTML = `<div style="max-width:520px;margin:0 auto"><p style="color:#fff;margin:6px 0 10px">Voici votre fiche, sur papier. Elle sera envoyée comme image.</p><img src="${url}" alt="Fiche de commande" style="width:100%;border-radius:8px;background:#fff">
 <div style="display:grid;gap:8px;margin:12px 0 24px"><button id="pp1" class="btn">📲 Envoyer sur WhatsApp</button><button id="pp2" class="btn ghost" style="background:#fff;color:#0f1b3d">⬇ Enregistrer l’image</button><button id="pp3" class="btn ghost" style="background:#fff;color:#0f1b3d">Envoyer seulement en texte</button><button id="pp4" class="btn ghost" style="background:#fff;color:#0f1b3d">Fermer</button></div><p id="ppm" style="color:#9fe3b6;font-size:14px;min-height:18px"></p></div>`;
        document.body.appendChild(o);
        const m = t => g('ppm').textContent = t;
        const save = () => {
            const a = document.createElement('a');
            a.href = url;
            a.download = 'fiche-de-commande.png';
            document.body.appendChild(a);
            a.click();
            a.remove()
        }
        ;
        g('pp4').onclick = () => {
            o.remove();
            URL.revokeObjectURL(url)
        }
        ;
        g('pp2').onclick = () => {
            save();
            m('Image enregistrée dans vos téléchargements.')
        }
        ;
        g('pp3').onclick = () => wa(text);
        g('pp1').onclick = async () => {
            try {
                if (navigator.canShare && navigator.canShare({
                    files: [file]
                })) {
                    await navigator.share({
                        files: [file],
                        text: 'Fiche de commande'
                    });
                    m('✔ Choisissez WhatsApp puis le contact.');
                    return
                }
            } catch (e) {
                if (e && e.name === 'AbortError')
                    return
            }
            save();
            m('Image enregistrée. WhatsApp va s’ouvrir : joignez l’image (📎 Galerie).');
            setTimeout( () => wa('Bonjour, voici ma fiche de commande (image jointe).'), 900)
        }
    }
    /* intercepte les boutons WhatsApp existants */
    document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('button');
        if (!b)
            return;
        const on = b.getAttribute('onclick') || '';
        if (on === 'cmSendWA()' && g('cf_n')) {
            if (!val('cf_t') || !val('cf_n')) {
                return
            }
            // laisse l'ancien code afficher l'erreur
            e.preventDefault();
            e.stopImmediatePropagation();
            const k = (document.querySelector('#cmf .cmf-k button.on') || {}).dataset;
            const kind = (k && k.k) || 'Livre';
            const chosen = [...document.querySelectorAll('#cmf .cf_b:checked')].map(x => x.value).join(' ; ') || 'AUCUN';
            const rows = [['Type de texte', kind], ['Nom & prénom', val('cf_n')], [((g('cf_tl') || {}).textContent || 'Titre').replace(/\s*\*$/, ''), val('cf_t')], ['Deuxième titre', val('cf_t2')], ['Genre littéraire', val('cf_g')], ['Comme je le veux', val('cf_d')]];
            if (g('cf_cw') && g('cf_cw').style.display !== 'none')
                rows.push([(g('cf_cl') || {}).textContent || 'Souhait', val('cf_c')]);
            rows.push(['Livres déjà écrits qui me conviennent', chosen]);
            const u = (window.Cu && Cu.s()) || {};
            rows.push(['Email', u.email || '']);
            if (val('cf_p'))
                rows.push(['WhatsApp', val('cf_p')]);
            show('FICHE DE COMMANDE', rows, '', val('cf_m'))
        } else if (on === 'sendWA()' && g('of') && g('om')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            const p = document.querySelector('#mbox p')
              , t = p ? p.textContent : ''
              , f = g('of');
            show('BON DE COMMANDE', [['Livre', t], ['Format', f.options[f.selectedIndex].text], ['Nom du client', val('on')]], val('om'), val('om'))
        }
    }
    , true);
}
)();
             
