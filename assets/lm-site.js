/* Learning Morocco Tours: shared script for inner pages.
   Consent-first Google Analytics (same key as the homepage: lm-consent),
   cookie notice in the page language, floating WhatsApp button and
   contact_intent events. Homepages (/ and /fr/) keep their own inline code. */
(() => {
  'use strict';
  const GA = 'G-MQXP3ZD3LR';
  const WA = '212649497046';
  const lang = (document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
  const copy = {
    en: ['We use analytics cookies (Google Analytics) to improve this site.', 'Decline', 'Accept', 'Chat with us on WhatsApp'],
    fr: ['Nous utilisons des cookies de mesure d’audience (Google Analytics) pour améliorer ce site.', 'Refuser', 'Accepter', 'Discuter avec nous sur WhatsApp'],
    es: ['Usamos cookies de analítica (Google Analytics) para mejorar este sitio.', 'Rechazar', 'Aceptar', 'Escríbenos por WhatsApp'],
    de: ['Wir verwenden Analyse-Cookies (Google Analytics), um diese Website zu verbessern.', 'Ablehnen', 'Akzeptieren', 'Schreiben Sie uns auf WhatsApp']
  }[lang] || null;
  const t = copy || ['We use analytics cookies (Google Analytics) to improve this site.', 'Decline', 'Accept', 'Chat with us on WhatsApp'];

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
  gtag('js', new Date());
  gtag('config', GA);

  let loaded = false;
  const consent = () => { try { return localStorage.getItem('lm-consent'); } catch (e) { return null; } };
  const loadGA = () => {
    if (loaded) return; loaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    const s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
  };
  const track = (method) => { if (consent() === 'yes') gtag('event', 'contact_intent', { method }); };

  const css = '.lm-cookie{position:fixed;left:16px;bottom:16px;z-index:70;max-width:min(560px,calc(100% - 100px));background:#fff;color:#18243a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.2);padding:1rem 1.2rem;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;font-size:.9rem}.lm-cookie p{flex:1 1 220px;margin:0}.lm-cookie button{font:inherit;font-weight:600;border:1px solid #d5d9e2;background:#fff;border-radius:999px;padding:.5rem 1.1rem;cursor:pointer}.lm-cookie button[data-v=yes]{background:#f5b225;border-color:#f5b225}.lm-wa{position:fixed;right:18px;bottom:18px;z-index:60;width:58px;height:58px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 8px 24px rgba(0,0,0,.25)}.lm-wa svg{width:30px;height:30px;fill:#fff}';

  const ready = () => {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    if (!document.querySelector('a.wa, a.lm-wa')) {
      const a = document.createElement('a');
      a.className = 'lm-wa';
      a.href = 'https://wa.me/' + WA;
      a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', t[3]);
      a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';
      document.body.appendChild(a);
    }

    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const h = a.getAttribute('href') || '';
      if (h.includes('wa.me/')) track('whatsapp');
      else if (h.startsWith('mailto:')) track('email');
      else if (h.startsWith('tel:')) track('phone');
      else if (h.includes('#contact')) track('contact_form');
    });

    if (consent() === 'yes') { loadGA(); return; }
    if (consent()) return;
    const d = document.createElement('div');
    d.className = 'lm-cookie'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies');
    d.innerHTML = '<p>' + t[0] + ' <a href="' + (lang === 'fr' ? '/fr' : '') + '/privacy/">' + (lang === 'fr' ? 'En savoir plus' : lang === 'es' ? 'Más información' : lang === 'de' ? 'Mehr erfahren' : 'Learn more') + '</a></p><button type="button" data-v="no">' + t[1] + '</button><button type="button" data-v="yes">' + t[2] + '</button>';
    d.addEventListener('click', (e) => {
      const v = e.target.getAttribute && e.target.getAttribute('data-v');
      if (!v) return;
      try { localStorage.setItem('lm-consent', v); } catch (_) {}
      d.remove();
      if (v === 'yes') loadGA();
    });
    document.body.appendChild(d);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
