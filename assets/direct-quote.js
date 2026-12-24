(() => {
  'use strict';
  const form = document.getElementById('quote');
  // Staged off: keep the existing email and WhatsApp experience unchanged.
  if (!form || form.dataset.directQuote !== 'enabled' || !window.fetch) return;
  const language = document.documentElement.lang.toLowerCase().split('-')[0];
  const copy = {
    en: ['Submit enquiry', 'Sending…', 'Your enquiry was submitted.', 'Check your details, then try again.', 'Too many attempts. Please wait or use email or WhatsApp.', 'We could not confirm submission. Your details are still here. Use email or WhatsApp if needed.', 'Leave this field empty', 'You can also send your request from your email app or WhatsApp. Please do not include sensitive student information.'],
    fr: ['Envoyer la demande', 'Envoi…', 'Votre demande a été envoyée.', 'Vérifiez vos informations, puis réessayez.', 'Trop de tentatives. Patientez ou utilisez l’e-mail ou WhatsApp.', 'Impossible de confirmer l’envoi. Vos informations sont toujours ici. Utilisez l’e-mail ou WhatsApp si nécessaire.', 'Laissez ce champ vide', 'Vous pouvez aussi envoyer votre demande par e-mail ou WhatsApp. Ne saisissez aucune donnée sensible d’élève.'],
    es: ['Enviar solicitud', 'Enviando…', 'Tu solicitud se ha enviado.', 'Revisa tus datos y vuelve a intentarlo.', 'Demasiados intentos. Espera o usa el correo o WhatsApp.', 'No pudimos confirmar el envío. Tus datos siguen aquí. Si lo necesitas, usa el correo o WhatsApp.', 'Deja este campo vacío', 'También puedes enviar la solicitud por correo o WhatsApp. No incluyas datos sensibles de estudiantes.'],
    de: ['Anfrage senden', 'Wird gesendet…', 'Ihre Anfrage wurde gesendet.', 'Prüfen Sie Ihre Angaben und versuchen Sie es erneut.', 'Zu viele Versuche. Warten Sie oder nutzen Sie E-Mail oder WhatsApp.', 'Wir konnten den Versand nicht bestätigen. Ihre Angaben sind noch da. Nutzen Sie bei Bedarf E-Mail oder WhatsApp.', 'Lassen Sie dieses Feld leer', 'Sie können Ihre Anfrage auch per E-Mail oder WhatsApp senden. Bitte geben Sie keine sensiblen Schülerdaten an.']
  }[language];
  if (!copy) return;
  const [submit, pending, success, invalid, limited, failed, empty, alternatives] = copy;
  const anchor = form.querySelector('button[type="submit"]');
  if (!anchor) return;
  const note = form.querySelector('[data-direct-quote-note]');
  if (note?.firstChild?.nodeType === 3) note.firstChild.nodeValue = alternatives + ' ';
  const trap = document.createElement('label');
  trap.hidden = true;
  trap.style.display = 'none';
  trap.textContent = empty;
  const hp = document.createElement('input');
  hp.name = 'website';
  hp.type = 'text';
  hp.tabIndex = -1;
  hp.autocomplete = 'off';
  trap.append(hp);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = anchor.className;
  button.textContent = submit;
  const status = document.createElement('p');
  status.className = 'note full';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  anchor.before(trap, status, button);

  function markSubmitted(isAgencyPartner) {
    try {
      if (localStorage.getItem('lm-consent') === 'yes' && typeof window.gtag === 'function') {
        window.gtag('event', 'generate_lead', isAgencyPartner ? {method: 'website_form', lead_type: 'agency_partner'} : {method: 'website_form'});
      }
    } catch (_) {}
  }
  button.addEventListener('click', async () => {
    if (!form.reportValidity() || button.disabled) return;
    const fields = new FormData(form);
    const data = {language};
    for (const field of ['name', 'org', 'email', 'phone', 'type', 'size', 'dates', 'budget', 'website']) {
      data[field] = String(fields.get(field) || '');
    }
    data.message = String(fields.get('message') ?? fields.get('msg') ?? '');
    button.disabled = true;
    button.textContent = pending;
    status.textContent = pending;
    const controller = window.AbortController ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 20000) : null;
    try {
      const response = await fetch('/quote.php', {
        method: 'POST',
        mode: 'same-origin',
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data),
        signal: controller?.signal
      });
      const result = await response.json().catch(() => null);
      if (response.status === 202 && result?.ok === true && result.code === 'accepted') {
        status.textContent = success;
        form.reset();
        markSubmitted(data.type === 'Travel agency / tour operator');
      } else {
        status.textContent = response.status === 422 ? invalid : response.status === 429 ? limited : failed;
      }
    } catch (_) {
      status.textContent = failed;
    } finally {
      if (timer !== null) window.clearTimeout(timer);
      button.textContent = submit;
      button.disabled = false;
    }
  });
})();
