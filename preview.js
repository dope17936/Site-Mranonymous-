/* Site public : n'affiche que le contenu publié.
   Mode aperçu (?apercu=1, ouvert depuis l'administration) : montre tout, brouillons compris. */
(function() {
    const PREV = new URLSearchParams(location.search).get('apercu') === '1'
      , KEYS = ['books', 'poems', 'recueils', 'essays'];
    const O = Store.load.bind(Store);
    const pubOnly = D => {
        if (!D)
            return D;
        KEYS.forEach(k => {
            if (Array.isArray(D[k]))
                D[k] = D[k].filter(x => x.published !== false)
        }
        );
        (D.books || []).forEach(b => {
            if (Array.isArray(b.chapters))
                b.chapters = b.chapters.filter(c => c.published !== false)
        }
        );
        return D
    }
    ;
    const force = D => {
        KEYS.forEach(k => (D[k] || []).forEach(x => {
            x.visible = true;
            x.date = ''
        }
        ));
        (D.books || []).forEach(b => (b.chapters || []).forEach(c => c.date = ''));
        return D
    }
    ;
    Store.load = async function() {
        if (PREV && Store.logged()) {
            try {
                const src = window.parent !== window && window.parent.__NIO_PREV_DATA;
                if (src)
                    return force(structuredClone(src))
            } catch (e) {}
        }
        const D = await O();
        return CFG.LOCAL ? D : pubOnly(D)
    }
    ;
    if (PREV)
        addEventListener('DOMContentLoaded', () => {
            const d = document.createElement('div');
            d.textContent = '👁 APERÇU ADMIN · brouillons visibles';
            d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:60;background:#0f1b3d;color:#fff;border:2px solid #cc3322;border-radius:20px;padding:6px 12px;font:700 12px system-ui;opacity:.92;pointer-events:none';
            document.body.appendChild(d)
        }
        );
}
)();
