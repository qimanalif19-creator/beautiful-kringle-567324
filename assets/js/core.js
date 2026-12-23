/* =====================================================================
   CORE ENGINE — DPW PKS PROVINSI SULAWESI BARAT (MULTI-PAGE)
   Menangani penyimpanan localStorage, path relatif, header/footer bersama,
   slider, lightbox, pemutar YouTube, dan utilitas umum.
   ===================================================================== */
(function () {
  var BASE = typeof window.PKS_BASE === 'string' ? window.PKS_BASE : '';
  var STORAGE_KEY = 'pks_sulbar_cms_v1';

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function safeGetStorage(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSetStorage(key, val) {
    try { window.localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }

  function safeRemoveStorage(key) {
    try { window.localStorage.removeItem(key); return true; } catch (e) { return false; }
  }

  function loadData() {
    var def = deepClone(window.PKS_DEFAULT_DATA || {});
    var raw = safeGetStorage(STORAGE_KEY);
    if (!raw) return def;
    try {
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return def;
      var merged = Object.assign({}, def, saved);
      merged.site = Object.assign({}, def.site, saved.site || {});
      merged.site.social = Object.assign({}, (def.site && def.site.social) || {}, (saved.site && saved.site.social) || {});
      merged.profil = Object.assign({}, def.profil, saved.profil || {});
      return merged;
    } catch (e) {
      return def;
    }
  }

  function saveData(data) {
    data.meta = data.meta || {};
    data.meta.updatedAt = new Date().toISOString().slice(0, 10);
    return safeSetStorage(STORAGE_KEY, JSON.stringify(data));
  }

  function resetData() {
    return safeRemoveStorage(STORAGE_KEY);
  }

  function resolveUrl(url) {
    if (!url) return '';
    if (/^(https?:|data:|mailto:|tel:|#|javascript:)/i.test(url)) return url;
    return BASE + url.replace(/^\.?\//, '');
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateID(iso) {
    if (!iso) return '';
    var parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    var months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    var m = parseInt(parts[1], 10) - 1;
    return parseInt(parts[2], 10) + ' ' + (months[m] || parts[1]) + ' ' + parts[0];
  }

  function slugify(str) {
    return String(str || '').toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || ('item-' + Date.now());
  }

  function articleHref(item) {
    if (!item) return BASE + 'berita/index.html';
    if (item.hasStaticPage && item.slug) {
      return BASE + 'berita/artikel/' + encodeURIComponent(item.slug) + '.html';
    }
    return BASE + 'berita/detail.html?id=' + encodeURIComponent(item.id || item.slug || '');
  }

  function programHref(item) {
    if (!item) return BASE + 'program/index.html';
    if (item.hasStaticPage && item.slug) {
      return BASE + 'program/' + encodeURIComponent(item.slug) + '.html';
    }
    return BASE + 'program/detail.html?id=' + encodeURIComponent(item.id || item.slug || '');
  }

  function newsCatPage(cat) {
    var map = {
      'Berita Utama': 'berita/utama.html',
      'Kegiatan PKS': 'berita/kegiatan.html',
      'Berita Daerah': 'berita/daerah.html',
      'Berita Nasional': 'berita/nasional.html',
      'Opini': 'berita/opini.html'
    };
    return BASE + (map[cat] || 'berita/index.html');
  }

  function getYouTubeId(url) {
    if (!url) return '';
    var m = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  }

  function renderProse(paragraphs) {
    var arr = Array.isArray(paragraphs) ? paragraphs : String(paragraphs || '').split(/\n\s*\n/);
    return arr.map(function (p) {
      p = String(p || '').trim();
      if (!p) return '';
      if (p.indexOf('## ') === 0) return '<h2>' + esc(p.slice(3)) + '</h2>';
      if (p.indexOf('### ') === 0) return '<h3>' + esc(p.slice(4)) + '</h3>';
      return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }

  function applyTheme(site) {
    var root = document.documentElement;
    if (site && site.accentColor) {
      root.style.setProperty('--pks-orange', site.accentColor);
      root.style.setProperty('--adm-orange', site.accentColor);
    }
  }

  function socialIconsHtml(social) {
    social = social || {};
    var items = [
      { key: 'facebook', label: 'Facebook', path: 'M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z' },
      { key: 'instagram', label: 'Instagram', path: 'M12 2.2c3.2 0 3.6 0 4.9.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.82s0 3.55-.07 4.82c-.05 1.17-.25 1.8-.41 2.22-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.9.07s-3.6 0-4.9-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.2 15.55 2.2 15.17 2.2 12s0-3.55.07-4.82c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.4 2.2 8.8 2.2 12 2.2zm0 5.8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 6.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2zm5.2-6.8a1 1 0 1 1-2 0 1 1 0 0 1 2 0z' },
      { key: 'youtube', label: 'YouTube', path: 'M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77C22 15.2 22 12 22 12s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z' },
      { key: 'tiktok', label: 'TikTok', path: 'M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z' },
      { key: 'whatsapp', label: 'WhatsApp', path: 'M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.79 14.02c-.24.68-1.42 1.31-1.97 1.39-.51.08-1.15.11-1.85-.12-.43-.14-.98-.32-1.69-.62-2.98-1.29-4.92-4.3-5.07-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.19.01.44-.07.68.52.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.07.12.07.72-.17 1.4z' }
    ];
    return items.map(function (it) {
      var href = social[it.key] || '#';
      return '<a class="social-link" href="' + esc(href) + '" target="_blank" rel="noopener" aria-label="' + esc(it.label) + '" title="' + esc(it.label) + '"><svg viewBox="0 0 24 24"><path d="' + it.path + '"/></svg></a>';
    }).join('');
  }

  var NAV_TREE = [
    { key: 'beranda', label: 'Beranda', href: 'index.html' },
    {
      key: 'profil', label: 'Profil', href: 'profil/index.html',
      children: [
        { label: 'Tentang DPW PKS Sulbar', href: 'profil/index.html' },
        { label: 'Sejarah PKS', href: 'profil/sejarah.html' },
        { label: 'Visi dan Misi', href: 'profil/visi-misi.html' },
        { label: 'Struktur Kepengurusan', href: 'profil/struktur.html' },
        { label: 'Fraksi PKS DPRD Provinsi', href: 'profil/fraksi.html' },
        { label: 'DPD PKS Kabupaten', href: 'profil/dpd.html' }
      ]
    },
    {
      key: 'berita', label: 'Berita', href: 'berita/index.html',
      children: [
        { label: 'Semua Berita', href: 'berita/index.html' },
        { label: 'Berita Utama', href: 'berita/utama.html' },
        { label: 'Kegiatan PKS', href: 'berita/kegiatan.html' },
        { label: 'Berita Daerah', href: 'berita/daerah.html' },
        { label: 'Berita Nasional', href: 'berita/nasional.html' },
        { label: 'Opini', href: 'berita/opini.html' }
      ]
    },
    {
      key: 'program', label: 'Program', href: 'program/index.html',
      children: [
        { label: 'Semua Program', href: 'program/index.html' },
        { label: 'Pelayanan Masyarakat', href: 'program/pelayanan-masyarakat.html' },
        { label: 'Pendidikan dan Sosial', href: 'program/pendidikan-sosial.html' },
        { label: 'Kesehatan', href: 'program/kesehatan.html' },
        { label: 'Pemberdayaan Ekonomi', href: 'program/pemberdayaan-ekonomi.html' },
        { label: 'Kegiatan Kepemudaan', href: 'program/kepemudaan.html' },
        { label: 'Program Kemanusiaan', href: 'program/kemanusiaan.html' },
        { label: 'Lingkungan Hidup', href: 'program/lingkungan-hidup.html' }
      ]
    },
    {
      key: 'galeri', label: 'Galeri', href: 'galeri/index.html',
      children: [
        { label: 'Galeri Foto', href: 'galeri/index.html' },
        { label: 'Galeri Video / PKS TV', href: 'galeri/video.html' }
      ]
    },
    {
      key: 'publikasi', label: 'Publikasi', href: 'publikasi/index.html',
      children: [
        { label: 'Semua Publikasi', href: 'publikasi/index.html' },
        { label: 'Artikel', href: 'publikasi/artikel.html' },
        { label: 'Dokumen', href: 'publikasi/dokumen.html' },
        { label: 'Siaran Pers', href: 'publikasi/siaran-pers.html' }
      ]
    },
    { key: 'kontak', label: 'Kontak', href: 'kontak/index.html' }
  ];

  function renderHeader(data, activeNav) {
    var host = document.getElementById('site-header-mount');
    if (!host) return;
    var s = data.site;
    var chev = '<svg class="chev" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

    var desktopNavHtml = NAV_TREE.map(function (n) {
      var isAct = activeNav === n.key ? ' active' : '';
      if (!n.children) {
        return '<div class="nav-item"><a class="nav-link' + isAct + '" href="' + BASE + n.href + '">' + esc(n.label) + '</a></div>';
      }
      var subs = n.children.map(function (c) {
        return '<a href="' + BASE + c.href + '">' + esc(c.label) + '</a>';
      }).join('');
      return '<div class="nav-item"><a class="nav-link' + isAct + '" href="' + BASE + n.href + '">' + esc(n.label) + chev + '</a><div class="dropdown">' + subs + '</div></div>';
    }).join('');

    var mobileNavHtml = NAV_TREE.map(function (n, idx) {
      if (!n.children) {
        return '<a class="mobile-direct-link" href="' + BASE + n.href + '">' + esc(n.label) + '</a>';
      }
      var subs = n.children.map(function (c) {
        return '<a href="' + BASE + c.href + '">' + esc(c.label) + '</a>';
      }).join('');
      return '<div><button class="mobile-group-title" type="button" data-mob-toggle="msub-' + idx + '"><span>' + esc(n.label) + '</span><span>+</span></button><div class="mobile-sub" id="msub-' + idx + '">' + subs + '</div></div>';
    }).join('');

    host.innerHTML = '' +
      '<div class="topbar">' +
        '<div class="container topbar-inner">' +
          '<div class="topbar-left">' +
            '<span class="topbar-badge"><span class="topbar-dot"></span> Portal Resmi ' + esc(s.name) + '</span>' +
            '<span>' + esc(s.serviceHours) + '</span>' +
          '</div>' +
          '<div class="topbar-right">' +
            '<div class="social-row">' + socialIconsHtml(s.social) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<header class="site-header">' +
        '<div class="container header-inner">' +
          '<a class="brand" href="' + BASE + 'index.html">' +
            '<img class="brand-logo" src="' + esc(resolveUrl(s.logoLight)) + '" alt="Logo Resmi PKS">' +
            '<div class="brand-text">' +
              '<span class="brand-title">PKS</span>' +
              '<span class="brand-sub">' + esc(s.shortSub || 'Sulawesi Barat') + '</span>' +
            '</div>' +
          '</a>' +
          '<nav class="nav-desktop" aria-label="Navigasi Utama">' + desktopNavHtml + '</nav>' +
          '<div class="header-actions">' +
            '<button class="icon-btn" type="button" id="btn-toggle-search" aria-label="Cari Berita" title="Cari Berita">' +
              '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
            '</button>' +
            '<button class="icon-btn hamburger-btn" type="button" id="btn-open-mobile" aria-label="Buka Menu">' +
              '<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="search-overlay" id="search-overlay">' +
          '<div class="container">' +
            '<form class="search-form-inline" action="' + BASE + 'pencarian.html" method="get">' +
              '<input type="search" name="q" placeholder="Cari berita, program, pengurus, atau DPD kabupaten..." aria-label="Kata kunci pencarian" required>' +
              '<button class="btn btn-primary" type="submit">Cari</button>' +
              '<button class="btn btn-outline" type="button" id="btn-close-search">Tutup</button>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="mobile-drawer" id="mobile-drawer" aria-hidden="true">' +
        '<div class="mobile-panel">' +
          '<div class="mobile-head">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<img src="' + esc(resolveUrl(s.logoLight)) + '" alt="PKS" style="height:38px;">' +
              '<strong style="font-size:0.9rem;">' + esc(s.name) + '</strong>' +
            '</div>' +
            '<button class="icon-btn" type="button" id="btn-close-mobile" aria-label="Tutup Menu">&times;</button>' +
          '</div>' +
          mobileNavHtml +
          '<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--pks-border);">' +
            '<div class="social-row">' + socialIconsHtml(s.social) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Events
    var btnS = document.getElementById('btn-toggle-search');
    var btnSC = document.getElementById('btn-close-search');
    var ov = document.getElementById('search-overlay');
    if (btnS && ov) btnS.addEventListener('click', function () {
      ov.classList.toggle('open');
      if (ov.classList.contains('open')) {
        var inp = ov.querySelector('input');
        if (inp) inp.focus();
      }
    });
    if (btnSC && ov) btnSC.addEventListener('click', function () { ov.classList.remove('open'); });

    var drw = document.getElementById('mobile-drawer');
    var btnO = document.getElementById('btn-open-mobile');
    var btnC = document.getElementById('btn-close-mobile');
    if (btnO && drw) btnO.addEventListener('click', function () { drw.classList.add('open'); });
    if (btnC && drw) btnC.addEventListener('click', function () { drw.classList.remove('open'); });
    if (drw) drw.addEventListener('click', function (e) { if (e.target === drw) drw.classList.remove('open'); });

    host.querySelectorAll('[data-mob-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-mob-toggle'));
        if (target) target.classList.toggle('open');
      });
    });
  }

  function renderFooter(data) {
    var host = document.getElementById('site-footer-mount');
    if (!host) return;
    var s = data.site;
    var dpdLinks = (data.dpd || []).map(function (d) {
      return '<li><a href="' + BASE + 'profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' + esc(d.nama) + '</a></li>';
    }).join('');

    var adminPill = s.showAdminLink !== false
      ? '<a class="admin-link-pill" href="' + BASE + 'admin.html">&#9881; Kelola Konten (Admin CRUD)</a>'
      : '';

    host.innerHTML = '' +
      '<footer class="site-footer">' +
        '<div class="container footer-grid">' +
          '<div>' +
            '<img class="footer-logo" src="' + esc(resolveUrl(s.logoDark)) + '" alt="Logo Resmi PKS">' +
            '<p class="footer-desc">' + esc(s.fullName) + '. ' + esc(s.tagline) + '.</p>' +
            '<div class="social-row">' + socialIconsHtml(s.social) + '</div>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>Navigasi Utama</h4>' +
            '<ul class="footer-links">' +
              '<li><a href="' + BASE + 'index.html">Beranda</a></li>' +
              '<li><a href="' + BASE + 'profil/index.html">Profil Organisasi</a></li>' +
              '<li><a href="' + BASE + 'profil/struktur.html">Struktur Kepengurusan</a></li>' +
              '<li><a href="' + BASE + 'berita/index.html">Portal Berita</a></li>' +
              '<li><a href="' + BASE + 'program/index.html">Program Unggulan</a></li>' +
              '<li><a href="' + BASE + 'galeri/index.html">Galeri Foto &amp; PKS TV</a></li>' +
              '<li><a href="' + BASE + 'publikasi/index.html">Publikasi Resmi</a></li>' +
              '<li><a href="' + BASE + 'kontak/index.html">Kontak &amp; Aspirasi</a></li>' +
            '</ul>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>DPD Kabupaten</h4>' +
            '<ul class="footer-links">' + dpdLinks + '</ul>' +
          '</div>' +
          '<div class="footer-col">' +
            '<h4>Kantor Sekretariat</h4>' +
            '<div class="footer-contact-item"><strong style="color:#fff;">Alamat:</strong><br>' + esc(s.address) + '</div>' +
            '<div class="footer-contact-item"><strong style="color:#fff;">Telepon:</strong> ' + esc(s.phone) + '</div>' +
            '<div class="footer-contact-item"><strong style="color:#fff;">Email:</strong> <a href="mailto:' + esc(s.email) + '" style="color:#FFA070;">' + esc(s.email) + '</a></div>' +
            '<div class="footer-contact-item"><strong style="color:#fff;">Jam Layanan:</strong> ' + esc(s.serviceHours) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<div class="container footer-bottom-inner">' +
            '<span>' + esc(s.copyright) + '</span>' +
            adminPill +
          '</div>' +
        '</div>' +
      '</footer>' +
      '<div class="modal-backdrop" id="pks-modal-lightbox" aria-hidden="true">' +
        '<div class="modal-box dark">' +
          '<button class="modal-close" type="button" data-close-modal="pks-modal-lightbox">&times;</button>' +
          '<div class="modal-media-wrap">' +
            '<button class="modal-nav prev" type="button" id="lb-prev" aria-label="Foto sebelumnya">&#8249;</button>' +
            '<img id="lb-img" src="" alt="">' +
            '<button class="modal-nav next" type="button" id="lb-next" aria-label="Foto berikutnya">&#8250;</button>' +
          '</div>' +
          '<div class="modal-info">' +
            '<div class="lb-info-row">' +
              '<div><strong id="lb-title" style="display:block;font-size:1rem;"></strong><span id="lb-sub" style="font-size:0.84rem;color:#CBD5E1;"></span></div>' +
              '<span class="lb-counter" id="lb-counter"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="modal-backdrop" id="pks-modal-video" aria-hidden="true">' +
        '<div class="modal-box dark">' +
          '<button class="modal-close" type="button" data-close-modal="pks-modal-video">&times;</button>' +
          '<div class="modal-media-wrap" id="vid-player-wrap"></div>' +
          '<div class="modal-info"><strong id="vid-title" style="display:block;font-size:1rem;"></strong><p id="vid-desc" style="margin:6px 0 0;font-size:0.86rem;color:#CBD5E1;"></p></div>' +
        '</div>' +
      '</div>';

    document.querySelectorAll('[data-close-modal]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(b.getAttribute('data-close-modal')); });
    });
    document.querySelectorAll('.modal-backdrop').forEach(function (bd) {
      bd.addEventListener('click', function (e) { if (e.target === bd) closeModal(bd.id); });
    });
    var lbPrev = document.getElementById('lb-prev');
    var lbNext = document.getElementById('lb-next');
    if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('open');
    if (id === 'pks-modal-video') {
      var w = document.getElementById('vid-player-wrap');
      if (w) w.innerHTML = '';
    }
  }

  var lbItems = [];
  var lbIndex = 0;

  function renderLightboxItem() {
    var m = document.getElementById('pks-modal-lightbox');
    if (!m || !lbItems.length) return;
    var cur = lbItems[lbIndex];
    var img = document.getElementById('lb-img');
    var titleEl = document.getElementById('lb-title');
    var subEl = document.getElementById('lb-sub');
    var cntEl = document.getElementById('lb-counter');
    var prevBtn = document.getElementById('lb-prev');
    var nextBtn = document.getElementById('lb-next');
    if (img) {
      img.src = resolveUrl(cur.src);
      img.alt = cur.title || '';
    }
    if (titleEl) titleEl.textContent = cur.title || '';
    if (subEl) subEl.textContent = cur.sub || '';
    var multi = lbItems.length > 1;
    if (cntEl) cntEl.textContent = multi ? ((lbIndex + 1) + ' / ' + lbItems.length) : '';
    if (prevBtn) prevBtn.classList.toggle('show', multi);
    if (nextBtn) nextBtn.classList.toggle('show', multi);
  }

  function stepLightbox(delta) {
    if (lbItems.length <= 1) return;
    lbIndex = (lbIndex + delta + lbItems.length) % lbItems.length;
    renderLightboxItem();
  }

  function openLightboxGallery(items, startIndex) {
    var m = document.getElementById('pks-modal-lightbox');
    if (!m || !Array.isArray(items) || !items.length) return;
    lbItems = items.filter(function (it) { return it && it.src; });
    if (!lbItems.length) return;
    lbIndex = Math.max(0, Math.min(startIndex || 0, lbItems.length - 1));
    renderLightboxItem();
    m.classList.add('open');
  }

  function openLightbox(src, title, sub) {
    openLightboxGallery([{ src: src, title: title || '', sub: sub || '' }], 0);
  }

  function openVideo(vidObj) {
    var m = document.getElementById('pks-modal-video');
    if (!m || !vidObj) return;
    var wrap = document.getElementById('vid-player-wrap');
    var ytId = getYouTubeId(vidObj.youtubeUrl);
    if (ytId) {
      wrap.innerHTML = '<iframe src="https://www.youtube.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    } else {
      wrap.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:28px;text-align:center;color:#E2E8F0;background:linear-gradient(135deg,#101920,#1D2D3A);">' +
        '<img src="' + esc(resolveUrl(vidObj.thumbnail)) + '" alt="" style="max-height:55%;border-radius:8px;margin-bottom:16px;opacity:0.8;">' +
        '<p style="margin:0 0 6px;font-weight:700;">Tautan YouTube belum ditambahkan</p>' +
        '<p style="margin:0;font-size:0.85rem;color:#94A3B8;max-width:440px;">Silakan buka <strong>admin.html</strong> &rarr; menu <strong>PKS TV / Video</strong> lalu tempel link YouTube resmi DPW PKS Sulawesi Barat agar video langsung terputar di sini.</p>' +
      '</div>';
    }
    document.getElementById('vid-title').textContent = vidObj.judul || '';
    document.getElementById('vid-desc').textContent = vidObj.deskripsi || '';
    m.classList.add('open');
  }

  function parseCsv(text) {
    var rows = [], row = [], cur = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], nx = text[i + 1];
      if (inQ) {
        if (ch === '"' && nx === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { row.push(cur); cur = ''; }
        else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && nx === '\n') i++;
          row.push(cur); cur = '';
          if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
          row = [];
        } else cur += ch;
      }
    }
    if (cur.length || row.length) {
      row.push(cur);
      if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
    }
    return rows;
  }

  function maybeSyncGoogleSheets(data, onUpdated) {
    var url = data && data.site && data.site.googleSheetsCsvUrl;
    if (!url || !/^https?:\/\//i.test(url)) return;
    fetch(url).then(function (r) { return r.ok ? r.text() : ''; }).then(function (txt) {
      if (!txt) return;
      var rows = parseCsv(txt);
      if (rows.length < 2) return;
      var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
      var idx = function (name) { return head.indexOf(name); };
      var imported = [];
      for (var i = 1; i < rows.length; i++) {
        var r = rows[i];
        var title = r[idx('judul')] || r[idx('title')] || '';
        if (!title.trim()) continue;
        imported.push({
          id: 'gs-' + i,
          slug: slugify(title),
          hasStaticPage: false,
          title: title.trim(),
          category: (r[idx('kategori')] || r[idx('category')] || 'Berita Daerah').trim(),
          author: (r[idx('penulis')] || r[idx('author')] || 'Redaksi DPW').trim(),
          date: (r[idx('tanggal')] || r[idx('date')] || new Date().toISOString().slice(0, 10)).trim(),
          featured: /^(ya|yes|true|1)$/i.test((r[idx('utama')] || '').trim()),
          status: 'Publik',
          image: (r[idx('gambar')] || r[idx('image')] || 'assets/img/news-1.svg').trim(),
          imageCaption: '',
          gallery: String(r[idx('galeri')] || r[idx('gallery')] || '').split(/[\n;,]+/).map(function (u) { return u.trim(); }).filter(Boolean).map(function (u) { return { src: u, caption: '' }; }),
          excerpt: (r[idx('ringkasan')] || r[idx('excerpt')] || '').trim(),
          content: String(r[idx('isi')] || r[idx('content')] || '').split(/\n\s*\n/).filter(Boolean)
        });
      }
      if (imported.length) {
        data.berita = imported;
        if (typeof onUpdated === 'function') onUpdated(data);
      }
    }).catch(function () {});
  }

  window.PKS = {
    BASE: BASE,
    STORAGE_KEY: STORAGE_KEY,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    resolveUrl: resolveUrl,
    esc: esc,
    formatDateID: formatDateID,
    slugify: slugify,
    articleHref: articleHref,
    programHref: programHref,
    newsCatPage: newsCatPage,
    getYouTubeId: getYouTubeId,
    renderProse: renderProse,
    applyTheme: applyTheme,
    renderHeader: renderHeader,
    renderFooter: renderFooter,
    openLightbox: openLightbox,
    openLightboxGallery: openLightboxGallery,
    openVideo: openVideo,
    closeModal: closeModal,
    maybeSyncGoogleSheets: maybeSyncGoogleSheets
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal('pks-modal-lightbox');
      closeModal('pks-modal-video');
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var lb = document.getElementById('pks-modal-lightbox');
      if (lb && lb.classList.contains('open')) {
        stepLightbox(e.key === 'ArrowRight' ? 1 : -1);
      }
    }
  });
})();
