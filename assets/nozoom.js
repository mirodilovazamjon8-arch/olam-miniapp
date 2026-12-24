/* One — fokusda zoom va klaviatura qoplamasligi uchun */
document.addEventListener('focusin', function (e) {
  var t = e.target;
  if (!t || !t.matches || !t.matches('input, textarea, select')) return;
  try {
    var fs = parseFloat(window.getComputedStyle(t).fontSize);
    if (fs && fs < 16) t.style.fontSize = '16px';
  } catch (err) {}
  setTimeout(function () {
    try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {}
  }, 250);
}, true);
