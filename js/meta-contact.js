(function () {
  'use strict';

  const pixelId = document.currentScript.dataset.pixelId;
  const googleId = 'AW-18553763424';
  const googleLead = googleId + '/IQuVCPSwq7cdEODsj49F';
  const googleCalls = googleId + '/99J-CPboq7cdEODsj49F';
  const originalPhone = '777938915';

  const consentName = 'rs_ads_consent';
  const leadName = 'rs_ads_lead';
  const thankYou = /^\/dekujeme(?:\.html)?\/?$/.test(location.pathname);
  const copy = {
    cs: ['Měření reklam', 'Se souhlasem měříme odeslání formuláře a telefonní kontakty pomocí Google Ads a Meta Pixelu.', 'Odmítnout', 'Povolit', 'Ochrana soukromí', 'Nastavení měření'],
    en: ['Ad measurement', 'With consent, we measure form submissions and phone contacts using Google Ads and Meta Pixel.', 'Decline', 'Allow', 'Privacy', 'Measurement settings'],
    de: ['Werbemessung', 'Mit Ihrer Einwilligung messen wir Formularsendungen und Telefonkontakte mit Google Ads und Meta Pixel.', 'Ablehnen', 'Erlauben', 'Datenschutz', 'Messeinstellungen'],
    pl: ['Pomiar reklam', 'Za zgodą mierzymy wysłanie formularza i kontakty telefoniczne za pomocą Google Ads i piksela Meta.', 'Odrzuć', 'Zezwól', 'Prywatność', 'Ustawienia pomiaru'],
  };

  function cookie(name) {
    return document.cookie.split('; ').find((entry) => entry.startsWith(name + '='))?.split('=')[1];
  }

  function writeCookie(name, value, path, maxAge) {
    document.cookie = `${name}=${value}; Path=${path}; Max-Age=${maxAge}; Secure; SameSite=Lax`;
  }

  function safeContext() {
    if (location.hash && location.hash !== '#nastaveni-soukromi') return false;
    const params = new URLSearchParams(location.search);
    for (const [name, value] of params) {
      if (name !== 'fbclid' || !/^[\w-]{1,250}$/.test(value)) return false;
    }
    if (!document.referrer) return true;
    try {
      const referrer = new URL(document.referrer);
      return referrer.pathname === '/' && !referrer.search && !referrer.hash;
    } catch {
      return false;
    }
  }

  let initialized = false;
  let pixelConsent = false;
  function enablePixel() {
    if (!pixelId || cookie(consentName) !== 'v1-yes' || !safeContext()) return false;
    if (!initialized) {
      if (typeof window.fbq !== 'function') {
        const queue = function () {
          if (queue.callMethod) queue.callMethod.apply(queue, arguments);
          else queue.queue.push(arguments);
        };
        queue.push = queue;
        queue.loaded = true;
        queue.version = '2.0';
        queue.queue = [];
        window.fbq = window._fbq = queue;
        const script = document.createElement('script');
        script.async = true;
        script.referrerPolicy = 'no-referrer';
        script.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.append(script);
      }
      window.fbq('consent', 'grant');
      window.fbq('set', 'autoConfig', false, pixelId);
      window.fbq('init', pixelId);
      initialized = true;
      pixelConsent = true;
    } else if (!pixelConsent) {
      window.fbq('consent', 'grant');
      pixelConsent = true;
    }
    return true;
  }

  const originalLinks = new Map();
  let googleInitialized = false;
  let googleConsent = false;
  let forwardingNumber;

  function updatePhoneLinks() {
    if (!forwardingNumber || cookie(consentName) !== 'v1-yes') return;
    const { formatted, dialable } = forwardingNumber;
    for (const link of document.querySelectorAll('a[href="tel:+420777938915"]')) {
      const textNodes = Array.from(link.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
      originalLinks.set(link, textNodes.map((node) => [node, node.textContent]));
      link.href = 'tel:' + dialable;
      for (const node of textNodes) {
        node.textContent = node.textContent.replace(/(?:\+420[\s\u00a0]*)?777[\s\u00a0]*938[\s\u00a0]*915/g, formatted);
      }
    }
  }

  function enableGoogle() {
    if (cookie(consentName) !== 'v1-yes') return false;
    if (googleInitialized) {
      if (!googleConsent) {
        window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted' });
        googleConsent = true;
        updatePhoneLinks();
      }
      return true;
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
    });
    window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted' });
    window.gtag('set', 'allow_ad_personalization_signals', false);
    window.gtag('js', new Date());
    window.gtag('config', googleId, { send_page_view: false });
    window.gtag('config', googleCalls, {
      phone_conversion_number: originalPhone,
      phone_conversion_callback(formatted, dialable) {
        if (!/^\+?\d{5,15}$/.test(dialable) || dialable.endsWith(originalPhone)) return;
        forwardingNumber = { formatted, dialable };
        updatePhoneLinks();
      },
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + googleId;
    document.head.append(script);
    googleInitialized = true;
    googleConsent = true;
    return true;
  }

  function trackLead() {
    if (!thankYou || cookie(leadName) !== '1') return;
    writeCookie(leadName, '', '/dekujeme', 0);
    if (enablePixel()) window.fbq('trackSingle', pixelId, 'Lead');
    if (enableGoogle()) window.gtag('event', 'conversion', { send_to: googleLead });
  }

  const banner = document.createElement('aside');
  banner.className = 'meta-consent';
  banner.setAttribute('aria-labelledby', 'meta-consent-title');
  banner.hidden = true;
  banner.innerHTML = '<strong id="meta-consent-title"></strong><p><span></span> <a href="/zasady-ochrany-osobnich-udaju"></a></p><div class="meta-consent-actions"><button type="button"></button><button type="button"></button></div>';
  const [deny, allow] = banner.querySelectorAll('button');
  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'meta-consent-settings';
  settings.setAttribute('aria-controls', 'meta-consent');
  banner.id = 'meta-consent';
  document.querySelector('footer').append(settings);
  document.body.append(banner);

  function renderText() {
    const [title, details, reject, accept, privacy, settingsText] = copy[document.documentElement.lang] || copy.cs;
    banner.querySelector('strong').textContent = title;
    banner.querySelector('span').textContent = details;
    banner.querySelector('a').textContent = privacy;
    deny.textContent = reject;
    allow.textContent = accept;
    settings.textContent = settingsText;
  }
  renderText();
  new MutationObserver(() => {
    renderText();
    updatePhoneLinks();
  }).observe(document.documentElement, { attributeFilter: ['lang'] });

  function showBanner(show) {
    banner.hidden = !show;
    settings.setAttribute('aria-expanded', String(show));
  }

  settings.addEventListener('click', () => {
    showBanner(banner.hidden);
    if (!banner.hidden) deny.focus();
  });

  function setConsent(granted) {
    writeCookie(consentName, granted ? 'v1-yes' : 'v1-no', '/', 180 * 24 * 60 * 60);
    showBanner(false);
    settings.focus();
    if (granted) {
      enablePixel();
      enableGoogle();
    } else if (pixelConsent) {
      window.fbq('consent', 'revoke');
      pixelConsent = false;
    }
    if (!granted) {
      writeCookie(leadName, '', '/dekujeme', 0);
      if (googleInitialized) {
        window.gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied' });
        googleConsent = false;
        for (const [link, nodes] of originalLinks) {
          link.href = 'tel:+420777938915';
          for (const [node, original] of nodes) node.textContent = original;
        }
        originalLinks.clear();

      }
      const adsCookies = document.cookie.split('; ').map((entry) => entry.split('=')[0])
        .filter((name) => /^_(?:gcl_|gac_)/.test(name));
      for (const name of ['_fbp', '_fbc', ...adsCookies]) {
        writeCookie(name, '', '/', 0);
        document.cookie = `${name}=; Domain=refreshstudio.cz; Path=/; Max-Age=0; Secure; SameSite=Lax`;
      }
    }
  }
  deny.addEventListener('click', () => setConsent(false));
  allow.addEventListener('click', () => setConsent(true));
  showBanner(!cookie(consentName) || location.hash === '#nastaveni-soukromi');

  const isMobile = navigator.userAgentData?.mobile ||
    /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
    matchMedia('(pointer: coarse) and (max-width: 1024px)').matches;
  if (isMobile) {
    document.addEventListener('click', (event) => {
      if (event.target.closest?.('a[href^="tel:"]') && enablePixel()) {
        window.fbq('trackSingle', pixelId, 'Contact');
      }
    });
  }
  enablePixel();
  enableGoogle();
  trackLead();
})();
