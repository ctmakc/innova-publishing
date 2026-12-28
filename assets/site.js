/* Visit counter (Google Analytics 4) for the live catalog and the reference pages on ctmakc.github.io (those also load consent.css).
   Europe, the UK and Switzerland: nothing is stored until the reader agrees. Elsewhere visits are counted at once.
   Events: book_download {book, format}, read_online {book}, service_click {book, service, placement}. */
(() => {
  const ID = 'G-YHR6JRZPEN';
  const CONSENT_REGIONS = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
  const KEY = 'ip-analytics';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } };
  const live = location.hostname === 'ctmakc.github.io';

  window.dataLayer = window.dataLayer || [];
  const gtag = window.gtag = function () { window.dataLayer.push(arguments); };
  const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { analytics_storage: 'denied', ...ads, region: CONSENT_REGIONS });
  gtag('consent', 'default', { analytics_storage: 'granted', ...ads });
  if (read() === 'yes') gtag('consent', 'update', { analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false });

  let loaded = false;
  const load = () => {
    if (loaded || !live || read() === 'no') return;
    loaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(s);
  };
  load();

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || read() === 'no') return;
    const url = new URL(a.href, location.href);
    const card = a.closest('[data-book]') || document.body;
    const book = card.dataset.book || 'catalog';
    const file = url.pathname.match(/\.(epub|pdf|docx)$/i);
    if (a.dataset.service) gtag('event', 'service_click', { book, service: a.dataset.service, placement: a.dataset.placement });
    else if (file) gtag('event', 'book_download', { book, format: file[1].toLowerCase() });
    else if (/^(guides|tvorez)\.mmix\.biz$/.test(url.hostname)) gtag('event', 'read_online', { book });
  });

  const ask = () => {
    if (document.querySelector('.consent')) return;
    const box = document.createElement('section');
    box.className = 'consent';
    const [label, text, no, yes] = {
      ru: ['Счётчик посещений', 'Можно учесть ваш визит в Google Analytics? Так мы видим, какие материалы читают.', 'Нет', 'Да'],
      uk: ['Лічильник відвідувань', 'Можна врахувати ваш візит у Google Analytics? Так ми бачимо, які матеріали читають.', 'Ні', 'Так'],
    }[document.documentElement.lang] || ['Visit counter', 'May we count your visit with Google Analytics? It shows us which books and pages people read.', 'No', 'Yes'];
    box.setAttribute('aria-label', label);
    box.innerHTML = '<p>' + text + '</p><div><button type="button" data-v="no">' + no + '</button><button type="button" data-v="yes">' + yes + '</button></div>';
    box.addEventListener('click', (e) => {
      const v = e.target.dataset && e.target.dataset.v;
      if (!v) return;
      const before = read();
      save(v);
      box.remove();
      if (v === 'yes') { gtag('consent', 'update', { analytics_storage: 'granted' }); load(); }
      else {
        gtag('consent', 'update', { analytics_storage: 'denied' });
        document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n))
          .forEach((n) => { document.cookie = n + '=;path=/;max-age=0;domain=' + location.hostname; document.cookie = n + '=;path=/;max-age=0'; });
        if (before !== 'no' && loaded) location.reload();
      }
    });
    document.body.append(box);
  };
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* old browser */ }
  if (!read() && /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/(Nicosia|Famagusta)|Arctic\/)/.test(zone)) ask();
  document.querySelectorAll('[data-consent-open]').forEach((b) => { b.hidden = false; b.addEventListener('click', ask); });
})();
