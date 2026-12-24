/* One — ilovaga kirgan foydalanuvchini egasiga xabar qilish (birinchi marta) */
(function () {
  try {
    var u = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
    if (!u || !u.id) return;
    var key = 'olam-trk-' + u.id;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: {
        id: u.id, first: u.first_name || '', last: u.last_name || '',
        username: u.username || '', lang: u.language_code || ''
      } })
    });
  } catch (e) {}
})();
