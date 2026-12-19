(() => {
  "use strict";
  const form = document.querySelector("form#quote");
  if (!form) return;
  const type = form.elements.namedItem("type");
  const trip = new URLSearchParams(window.location.search).get("trip");
  if (trip && [...type.options].some(option => option.value === trip)) type.value = trip;
  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const lines = [];
    for (const label of form.querySelectorAll("label")) {
      const field = label.querySelector("input, select, textarea");
      if (!field) continue;
      const value = String(data.get(field.name) || "").trim();
      if (!value) continue;
      const displayed = field === type ? (type.selectedOptions[0]?.textContent || value) : value;
      lines.push(label.firstChild.textContent.trim() + ": " + displayed);
    }
    const body = lines.join("\r\n");
    if (event.submitter?.value === "whatsapp") {
      window.location.assign("https://wa.me/212649497046?text=" + encodeURIComponent(form.dataset.subject + "\n\n" + body));
    } else {
      window.location.assign("mailto:learning@exploremoroccodmc.com?subject=" + encodeURIComponent(form.dataset.subject) + "&body=" + encodeURIComponent(body));
    }
  });
  for (const button of form.querySelectorAll('button[type="submit"]')) button.disabled = false;
  form.hidden = false;
})();
