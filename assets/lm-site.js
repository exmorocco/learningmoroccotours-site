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
    en: ['We use analytics cookies (Google Analytics) to improve this site.', 'Decline', 'Accept', 'Chat with us on WhatsApp', 'Cookie settings', 'Learn more'],
    fr: ['Nous utilisons des cookies de mesure d’audience (Google Analytics) pour améliorer ce site.', 'Refuser', 'Accepter', 'Discuter avec nous sur WhatsApp', 'Réglages cookies', 'En savoir plus'],
    es: ['Usamos cookies de analítica (Google Analytics) para mejorar este sitio.', 'Rechazar', 'Aceptar', 'Escríbenos por WhatsApp', 'Ajustes de cookies', 'Más información'],
    de: ['Wir verwenden Analyse-Cookies (Google Analytics), um diese Website zu verbessern.', 'Ablehnen', 'Akzeptieren', 'Schreiben Sie uns auf WhatsApp', 'Cookie-Einstellungen', 'Mehr erfahren']
  }[lang] || null;
  const t = copy || ['We use analytics cookies (Google Analytics) to improve this site.', 'Decline', 'Accept', 'Chat with us on WhatsApp', 'Cookie settings', 'Learn more'];

  const disableKey = 'ga-disable-' + GA;
  let deniedLocally = false;
  const consent = () => { if (deniedLocally) return 'no'; try { return localStorage.getItem('lm-consent'); } catch (_) { return null; } };
  window[disableKey] = consent() !== 'yes';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });

  let loaded = false;
  const loadGA = () => {
    if (consent() !== 'yes') return;
    window[disableKey] = false;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    if (loaded) return;
    loaded = true;
    gtag('js', new Date());
    gtag('config', GA);
    const s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
  };
  const disableGA = () => {
    window[disableKey] = true;
    if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
    // Expire GA cookies on this host and the site's registrable domain.
    try {
      for (const pair of document.cookie.split(';')) {
        const name = pair.split('=')[0].trim();
        if (!/^_ga(?:_|$)/.test(name) && name !== '_gid' && !/^_gat(?:_|$)/.test(name)) continue;
        const expiration = name + '=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie = expiration;
        document.cookie = expiration + '; Domain=' + window.location.hostname;
        if (window.location.hostname === 'learningmoroccotours.com' || window.location.hostname.endsWith('.learningmoroccotours.com')) {
          document.cookie = expiration + '; Domain=learningmoroccotours.com';
        }
      }
    } catch (_) {}
  };
  const syncConsent = () => consent() === 'yes' ? loadGA() : disableGA();
  const track = (method) => { if (consent() === 'yes' && !window[disableKey]) gtag('event', 'contact_intent', { method }); };

  const css = '.lm-cookie{position:fixed;left:16px;bottom:16px;z-index:70;max-width:min(560px,calc(100% - 100px));background:#fff;color:#18243a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.2);padding:1rem 1.2rem;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;font-size:.9rem}.lm-cookie p{flex:1 1 220px;margin:0}.lm-cookie button{font:inherit;font-weight:600;border:1px solid #d5d9e2;background:#fff;border-radius:999px;padding:.5rem 1.1rem;cursor:pointer}.lm-cookie button[data-v=yes]{background:#f5b225;border-color:#f5b225}.lm-wa{position:fixed;right:18px;bottom:18px;z-index:60;width:58px;height:58px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 8px 24px rgba(0,0,0,.25)}.lm-wa svg{width:30px;height:30px;fill:#fff}.lm-cookie-settings{font:inherit;background:none;color:inherit;border:0;text-decoration:underline;cursor:pointer;padding:0}.lm-cookie-settings:focus-visible{outline:2px solid currentColor;outline-offset:4px}';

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

    let settings = document.getElementById('cookie-settings');
    if (!settings) {
      const footer = document.querySelector('footer .wrap') || document.querySelector('footer');
      if (footer) {
        settings = document.createElement('button');
        settings.type = 'button';
        settings.id = 'cookie-settings';
        settings.className = 'lm-cookie-settings';
        settings.textContent = t[4];
        footer.appendChild(settings);
      }
    }

    const prompt = (fromSettings = false) => {
      if (document.querySelector('.lm-cookie')) return;
      const d = document.createElement('div');
      d.className = 'lm-cookie'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', t[4]);
      d.innerHTML = '<p>' + t[0] + ' <a href="' + (lang === 'fr' ? '/fr' : '') + '/privacy/">' + t[5] + '</a></p><button type="button" data-v="no">' + t[1] + '</button><button type="button" data-v="yes">' + t[2] + '</button>';
      const dismiss = () => {
        d.remove();
        if (fromSettings && settings) settings.focus();
      };
      d.addEventListener('keydown', (e) => { if (e.key === 'Escape') dismiss(); });
      d.addEventListener('click', (e) => {
        const v = e.target.getAttribute && e.target.getAttribute('data-v');
        if (v !== 'yes' && v !== 'no') return;
        try { localStorage.setItem('lm-consent', v); deniedLocally = false; } catch (_) { deniedLocally = true; }
        if (v === 'no') disableGA();
        else syncConsent();
        dismiss();
      });
      document.body.appendChild(d);
      if (fromSettings) d.querySelector('button')?.focus();
    };
    if (settings) settings.addEventListener('click', () => prompt(true));
    window.addEventListener('storage', (e) => { if (e.key === 'lm-consent' || e.key === null) syncConsent(); });
    window.addEventListener('pageshow', syncConsent);
    syncConsent();
    if (consent() !== 'yes' && consent() !== 'no') prompt();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
