/* Protection des textes : empêche la sélection, la copie, le clic droit, le glisser et l'impression
   du texte des livres, poèmes et essais. Désactivable dans l'administration (Site > Protection).
   L'administrateur connecté n'est jamais bloqué (il doit pouvoir corriger). */
(function() {
    const AREA = '#pdfv .pdfpg,#sr .sr-fm,#sr .sr-pres,#tv .pres,#sr .sr-txt,#sr .sr-hero,#sr .sr-fig,#sr .sr-head,#sr .sr-cover,#reader .paper,#tv .ptx,#tv .tvh,#tv .tvc>h1';
    const on = () => {
        try {
            return !Store.logged() && !!D && !!D.site && D.site.noCopy !== false
        } catch (e) {
            return false
        }
    }
    ;
    const el = t => t && (t.nodeType == 1 ? t : t.parentElement);
    const inArea = t => {
        t = el(t);
        return !!t && !t.closest('input,textarea,[contenteditable=true]') && !!t.closest(AREA)
    }
    ;
    const sync = () => document.documentElement.classList.toggle('nocopy', on());
    ['copy', 'cut', 'dragstart', 'contextmenu', 'selectstart'].forEach(ev => document.addEventListener(ev, e => {
        if (on() && inArea(e.target)) {
            e.preventDefault();
            if (ev == 'copy' || ev == 'cut')
                try {
                    e.clipboardData.setData('text/plain', '')
                } catch (_) {}
        }
    }
    , true));
    document.addEventListener('keydown', e => {
        if (!on())
            return;
        const k = (e.key || '').toLowerCase()
          , a = document.activeElement;
        if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 'u', 's', 'p'].includes(k) && !(a && a.closest && a.closest('input,textarea,[contenteditable=true]'))) {
            const open = ['#sr', '#reader', '#tv', '#pdfv'].some(s => {
                const n = document.querySelector(s);
                return n && !n.classList.contains('hide')
            }
            );
            if (open)
                e.preventDefault()
        }
    }
    , true);
    document.addEventListener('keyup', e => {
        if (on() && e.key == 'PrintScreen')
            try {
                navigator.clipboard.writeText('Contenu protégé')
            } catch (_) {}
    }
    );
    const _r = render;
    render = function() {
        _r.apply(this, arguments);
        sync()
    }
    ;
    if (typeof D !== 'undefined' && D)
        sync();
}
)();
