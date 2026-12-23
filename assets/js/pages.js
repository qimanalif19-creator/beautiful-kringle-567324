/* =====================================================================
   PAGE RENDERERS — DPW PKS PROVINSI SULAWESI BARAT (MULTI-PAGE)
   Menghubungkan setiap file HTML terpisah ke data terpadu (data.js + localStorage)
   ===================================================================== */
(function () {
  var P = window.PKS;
  var esc = P.esc;

  function sortNews(list) {
    return (list || []).filter(function (n) { return n.status !== 'Draf'; })
      .slice()
      .sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
  }

  function normalizeBeritaGallery(item) {
    var raw = Array.isArray(item && item.gallery) ? item.gallery : [];
    var seen = {};
    if (item && item.image) seen[String(item.image).trim()] = true;
    var out = [];
    raw.forEach(function (g) {
      var src = typeof g === 'string' ? g.trim() : String((g && g.src) || '').trim();
      var cap = typeof g === 'string' ? '' : String((g && g.caption) || '').trim();
      if (!src || seen[src]) return;
      seen[src] = true;
      out.push({ src: src, caption: cap });
    });
    return out;
  }

  function photoCountBadge(item, small) {
    var extra = normalizeBeritaGallery(item).length;
    if (!extra) return '';
    var total = extra + (item && item.image ? 1 : 0);
    return '<span class="photo-count-badge' + (small ? ' sm' : '') + '" title="' + total + ' foto dalam berita ini">&#128247; ' + total + (small ? '' : ' Foto') + '</span>';
  }

  function newsCardHtml(item) {
    var href = P.articleHref(item);
    return '<article class="card">' +
      '<a class="card-media" href="' + href + '">' +
        photoCountBadge(item, false) +
        '<img src="' + esc(P.resolveUrl(item.image)) + '" alt="' + esc(item.title) + '" loading="lazy">' +
      '</a>' +
      '<div class="card-body">' +
        '<div class="news-meta">' +
          '<a class="cat-badge" href="' + P.newsCatPage(item.category) + '">' + esc(item.category) + '</a>' +
          '<span>' + esc(P.formatDateID(item.date)) + '</span>' +
        '</div>' +
        '<h3 class="card-title"><a href="' + href + '">' + esc(item.title) + '</a></h3>' +
        '<p class="card-text">' + esc(item.excerpt) + '</p>' +
        '<a class="card-link" href="' + href + '">Baca selengkapnya &rarr;</a>' +
      '</div>' +
    '</article>';
  }

  function programCardHtml(item) {
    var href = P.programHref(item);
    return '<article class="card">' +
      '<a class="card-media" href="' + href + '">' +
        '<img src="' + esc(P.resolveUrl(item.image)) + '" alt="' + esc(item.judul) + '" loading="lazy">' +
      '</a>' +
      '<div class="card-body">' +
        '<div class="news-meta"><span class="cat-badge green">' + esc(item.kategori) + '</span></div>' +
        '<h3 class="card-title"><a href="' + href + '">' + esc(item.judul) + '</a></h3>' +
        '<p class="card-text">' + esc(item.ringkasan) + '</p>' +
        '<a class="card-link" href="' + href + '">Detail program &rarr;</a>' +
      '</div>' +
    '</article>';
  }

  function personCardHtml(p, roleText, metaText) {
    return '<article class="person-card">' +
      '<img src="' + esc(P.resolveUrl(p.foto)) + '" alt="' + esc(p.nama) + '" loading="lazy">' +
      '<div class="person-body">' +
        '<h3 class="person-name">' + esc(p.nama) + '</h3>' +
        '<p class="person-role">' + esc(roleText) + '</p>' +
        '<p class="person-meta">' + esc(metaText) + '</p>' +
      '</div>' +
    '</article>';
  }

  function initHeroSlider(data) {
    var mount = document.getElementById('hero-mount');
    if (!mount) return;
    var slides = data.hero || [];
    if (!slides.length) { mount.innerHTML = ''; return; }

    var slidesHtml = slides.map(function (sl, i) {
      return '<div class="hero-slide' + (i === 0 ? ' active' : '') + '" data-slide="' + i + '">' +
        '<img class="hero-bg" src="' + esc(P.resolveUrl(sl.image)) + '" alt="' + esc(sl.title) + '">' +
        '<div class="hero-scrim"></div>' +
        '<div class="container">' +
          '<div class="hero-content">' +
            '<span class="hero-kicker">' + esc(sl.badge || 'Informasi') + '</span>' +
            '<h1 class="hero-title">' + esc(sl.title) + '</h1>' +
            '<p class="hero-desc">' + esc(sl.summary) + '</p>' +
            '<a class="btn btn-primary" href="' + esc(P.resolveUrl(sl.ctaUrl || 'berita/index.html')) + '">' + esc(sl.ctaText || 'Selengkapnya') + ' &rarr;</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    var dotsHtml = slides.map(function (_, i) {
      return '<button class="hero-dot' + (i === 0 ? ' active' : '') + '" type="button" data-dot="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
    }).join('');

    mount.innerHTML = '<section class="hero-section" aria-label="Sorotan Utama">' +
      '<div class="hero-track">' + slidesHtml + '</div>' +
      (slides.length > 1 ? '<div class="hero-controls"><div class="container">' +
        '<div class="hero-dots">' + dotsHtml + '</div>' +
        '<div class="hero-arrows">' +
          '<button class="hero-arrow" type="button" id="hero-prev" aria-label="Slide Sebelumnya">&#8249;</button>' +
          '<button class="hero-arrow" type="button" id="hero-next" aria-label="Slide Berikutnya">&#8250;</button>' +
        '</div>' +
      '</div></div>' : '') +
    '</section>';

    if (slides.length <= 1) return;
    var cur = 0;
    var els = mount.querySelectorAll('.hero-slide');
    var dots = mount.querySelectorAll('.hero-dot');
    function go(idx) {
      cur = (idx + slides.length) % slides.length;
      els.forEach(function (el, i) { el.classList.toggle('active', i === cur); });
      dots.forEach(function (d, i) { d.classList.toggle('active', i === cur); });
    }
    var timer = setInterval(function () { go(cur + 1); }, 6500);
    function manual(idx) { clearInterval(timer); go(idx); timer = setInterval(function () { go(cur + 1); }, 6500); }
    var prev = document.getElementById('hero-prev');
    var next = document.getElementById('hero-next');
    if (prev) prev.addEventListener('click', function () { manual(cur - 1); });
    if (next) next.addEventListener('click', function () { manual(cur + 1); });
    dots.forEach(function (d) {
      d.addEventListener('click', function () { manual(parseInt(d.getAttribute('data-dot'), 10)); });
    });
  }

  function renderHome(data) {
    initHeroSlider(data);
    var allNews = sortNews(data.berita);

    // Berita Utama Portal (responsif otomatis untuk 1, 2, 3, atau 4+ berita)
    var portal = document.getElementById('home-news-portal');
    if (portal && allNews.length) {
      if (!document.getElementById('pks-portal-layout-fix')) {
        var stFix = document.createElement('style');
        stFix.id = 'pks-portal-layout-fix';
        stFix.textContent =
          '.news-portal-grid.is-single{grid-template-columns:1fr;}' +
          '.news-portal-grid.is-single .news-lead{display:grid;grid-template-columns:1.15fr 1fr;}' +
          '.news-portal-grid.is-single .news-lead-media{aspect-ratio:auto;min-height:300px;}' +
          '.news-portal-grid.is-single .news-lead-body{justify-content:center;}' +
          '.news-portal-grid.is-duo{grid-template-columns:repeat(2,1fr);}' +
          '.news-portal-grid.is-few .news-side-card{flex:0 0 auto;}' +
          '@media (max-width:860px){' +
            '.news-portal-grid.is-duo{grid-template-columns:1fr;}' +
            '.news-portal-grid.is-single .news-lead{grid-template-columns:1fr;}' +
            '.news-portal-grid.is-single .news-lead-media{aspect-ratio:16/10;min-height:0;}' +
          '}';
        document.head.appendChild(stFix);
      }

      var featured = allNews.filter(function (n) { return n.featured; });
      var lead = featured[0] || allNews[0];
      var side = allNews.filter(function (n) { return n.id !== lead.id; }).slice(0, 3);

      portal.classList.toggle('is-single', side.length === 0);
      portal.classList.toggle('is-duo', side.length === 1);
      portal.classList.toggle('is-few', side.length === 2);

      function renderBigCard(it, btnLabel) {
        var h = P.articleHref(it);
        return '<article class="news-lead">' +
          '<a class="news-lead-media" href="' + h + '">' + photoCountBadge(it, false) + '<img src="' + esc(P.resolveUrl(it.image)) + '" alt="' + esc(it.title) + '"></a>' +
          '<div class="news-lead-body">' +
            '<div class="news-meta">' +
              '<a class="cat-badge" href="' + P.newsCatPage(it.category) + '">' + esc(it.category) + '</a>' +
              '<span>' + esc(P.formatDateID(it.date)) + '</span>' +
              (it.author ? '<span>&bull; ' + esc(it.author) + '</span>' : '') +
            '</div>' +
            '<h3 class="news-lead-title"><a href="' + h + '">' + esc(it.title) + '</a></h3>' +
            (it.excerpt ? '<p class="news-lead-excerpt">' + esc(it.excerpt) + '</p>' : '') +
            '<div style="margin-top:auto;padding-top:6px;">' +
              '<a class="btn btn-primary btn-sm" href="' + h + '">' + btnLabel + ' &rarr;</a>' +
            '</div>' +
          '</div>' +
        '</article>';
      }

      if (side.length === 0) {
        portal.innerHTML = renderBigCard(lead, 'Baca Berita Utama');
      } else if (side.length === 1) {
        portal.innerHTML = renderBigCard(lead, 'Baca Berita Utama') + renderBigCard(side[0], 'Baca Selengkapnya');
      } else {
        portal.innerHTML = renderBigCard(lead, 'Baca Berita Utama') +
          '<div class="news-side-stack">' +
            side.map(function (it) {
              var h = P.articleHref(it);
              return '<article class="news-side-card">' +
                '<a class="news-side-thumb" href="' + h + '">' + photoCountBadge(it, true) + '<img src="' + esc(P.resolveUrl(it.image)) + '" alt="' + esc(it.title) + '" loading="lazy"></a>' +
                '<div>' +
                  '<div class="news-meta"><a class="cat-badge" href="' + P.newsCatPage(it.category) + '">' + esc(it.category) + '</a><span>' + esc(P.formatDateID(it.date)) + '</span></div>' +
                  '<h4 class="news-side-title"><a href="' + h + '">' + esc(it.title) + '</a></h4>' +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>';
      }
    }

    // Profile Intro
    var profMount = document.getElementById('home-profile-mount');
    if (profMount) {
      var pr = data.profil;
      var stats = (data.site.stats || []).map(function (st) {
        return '<div class="stat-box"><div class="stat-num">' + esc(st.value) + '</div><div class="stat-label">' + esc(st.label) + '</div></div>';
      }).join('');
      profMount.innerHTML = '<div class="profile-split">' +
        '<div class="chairman-card">' +
          '<img src="' + esc(P.resolveUrl(pr.sambutanFoto)) + '" alt="' + esc(pr.sambutanNama) + '">' +
          '<div class="chairman-caption"><h3>' + esc(pr.sambutanNama) + '</h3><p>' + esc(pr.sambutanJabatan) + '</p></div>' +
        '</div>' +
        '<div>' +
          '<span class="section-label">Profil Organisasi</span>' +
          '<h2 class="section-title">' + esc(data.site.fullName) + '</h2>' +
          '<p style="color:var(--pks-slate);margin:14px 0 0;">' + esc(pr.tentang) + '</p>' +
          '<blockquote class="quote-block">“' + esc(pr.sambutanKutipan) + '”</blockquote>' +
          '<div class="stat-strip">' + stats + '</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
            '<a class="btn btn-primary" href="profil/index.html">Selengkapnya Tentang Kami</a>' +
            '<a class="btn btn-outline" href="profil/struktur.html">Struktur Kepengurusan</a>' +
            '<a class="btn btn-outline" href="profil/dpd.html">6 DPD Kabupaten</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // Program Grid
    var progMount = document.getElementById('home-program-grid');
    if (progMount) {
      progMount.innerHTML = (data.program || []).slice(0, 6).map(programCardHtml).join('');
    }

    // Video / PKS TV
    var vidMount = document.getElementById('home-video-grid');
    if (vidMount) {
      var vids = (data.video || []).slice(0, 4);
      vidMount.innerHTML = vids.map(function (v) {
        return '<article class="video-card" data-vid-id="' + esc(v.id) + '">' +
          '<div class="video-thumb">' +
            '<img src="' + esc(P.resolveUrl(v.thumbnail)) + '" alt="' + esc(v.judul) + '" loading="lazy">' +
            '<div class="video-play"><div class="video-play-circle">&#9654;</div></div>' +
          '</div>' +
          '<div class="video-body">' +
            '<span class="cat-badge dark">' + esc(v.kategori) + '</span>' +
            '<h3>' + esc(v.judul) + '</h3>' +
            '<p>' + esc(P.formatDateID(v.tanggal)) + '</p>' +
          '</div>' +
        '</article>';
      }).join('');
      vidMount.querySelectorAll('[data-vid-id]').forEach(function (el) {
        el.addEventListener('click', function () {
          var id = el.getAttribute('data-vid-id');
          var obj = (data.video || []).find(function (x) { return x.id === id; });
          P.openVideo(obj);
        });
      });
    }

    // Galeri Foto
    var galMount = document.getElementById('home-gallery-grid');
    if (galMount) {
      var albums = (data.galeri || []).slice(0, 4);
      galMount.innerHTML = albums.map(function (a) {
        return '<a class="gallery-item" href="galeri/album.html?id=' + encodeURIComponent(a.id) + '">' +
          '<img src="' + esc(P.resolveUrl(a.cover)) + '" alt="' + esc(a.judul) + '" loading="lazy">' +
          '<div class="gallery-cap"><strong>' + esc(a.judul) + '</strong><span>' + esc(a.kategori) + ' &bull; ' + (a.fotos ? a.fotos.length : 0) + ' foto</span></div>' +
        '</a>';
      }).join('');
    }

    // Berita Daerah Terbaru
    var daerMount = document.getElementById('home-berita-daerah');
    if (daerMount) {
      var latest3 = allNews.slice(4, 7).length >= 3 ? allNews.slice(4, 7) : allNews.slice(0, 3);
      daerMount.innerHTML = latest3.map(newsCardHtml).join('');
    }

    // DPD Kabupaten Grid
    var dpdMount = document.getElementById('home-dpd-grid');
    if (dpdMount) {
      dpdMount.innerHTML = (data.dpd || []).map(function (d) {
        return '<article class="card">' +
          '<a class="card-media" href="profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' +
            '<img src="' + esc(P.resolveUrl(d.image)) + '" alt="' + esc(d.nama) + '" loading="lazy">' +
          '</a>' +
          '<div class="card-body">' +
            '<span class="cat-badge green" style="align-self:flex-start;">' + esc(d.dpc) + '</span>' +
            '<h3 class="card-title"><a href="profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' + esc(d.nama) + '</a></h3>' +
            '<p class="card-text">' + esc(d.profil) + '</p>' +
            '<a class="card-link" href="profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '">Lihat profil DPD &rarr;</a>' +
          '</div>' +
        '</article>';
      }).join('');
    }
  }

  function renderProfilTentang(data) {
    var m = document.getElementById('profil-tentang-mount');
    if (!m) return;
    var pr = data.profil;
    m.innerHTML = '<div class="profile-split" style="align-items:start;">' +
      '<div class="chairman-card">' +
        '<img src="' + esc(P.resolveUrl(pr.sambutanFoto)) + '" alt="' + esc(pr.sambutanNama) + '">' +
        '<div class="chairman-caption"><h3>' + esc(pr.sambutanNama) + '</h3><p>' + esc(pr.sambutanJabatan) + '</p></div>' +
      '</div>' +
      '<div>' +
        '<div class="article-shell" style="padding:28px;">' +
          '<span class="section-label">Tentang Kami</span>' +
          '<h2 style="margin:6px 0 12px;">' + esc(data.site.fullName) + '</h2>' +
          '<p style="color:var(--pks-ink-soft);">' + esc(pr.tentang) + '</p>' +
          '<p style="color:var(--pks-ink-soft);">' + esc(pr.tentangLanjutan) + '</p>' +
          '<blockquote class="quote-block">“' + esc(pr.sambutanKutipan) + '”</blockquote>' +
          '<h3 style="margin:24px 0 10px;">Sambutan Ketua DPW</h3>' +
          '<div class="article-prose">' + P.renderProse(pr.sambutanIsi) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderProfilSejarah(data) {
    var m = document.getElementById('profil-sejarah-mount');
    if (!m) return;
    m.innerHTML = '<div class="timeline">' + (data.profil.sejarah || []).map(function (it) {
      return '<div class="timeline-item">' +
        '<div class="timeline-year">' + esc(it.tahun) + '</div>' +
        '<h3>' + esc(it.judul) + '</h3>' +
        '<p>' + esc(it.deskripsi) + '</p>' +
      '</div>';
    }).join('') + '</div>';
  }

  function renderProfilVisiMisi(data) {
    var m = document.getElementById('profil-visimisi-mount');
    if (!m) return;
    var pr = data.profil;
    var misiHtml = (pr.misi || []).map(function (x, i) {
      return '<li style="display:flex;gap:12px;align-items:flex-start;margin-bottom:12px;">' +
        '<span style="flex-shrink:0;width:28px;height:28px;border-radius:50%;background:var(--pks-orange);color:#fff;font-weight:800;font-size:0.82rem;display:inline-flex;align-items:center;justify-content:center;">' + (i + 1) + '</span>' +
        '<span>' + esc(x) + '</span>' +
      '</li>';
    }).join('');
    var nilaiHtml = (pr.nilai || []).map(function (n) {
      return '<div class="card"><div class="card-body"><span class="cat-badge green" style="align-self:flex-start;">Nilai Dasar</span><h3 class="card-title">' + esc(n.judul) + '</h3><p class="card-text" style="margin:0;">' + esc(n.deskripsi) + '</p></div></div>';
    }).join('');
    m.innerHTML = '<div class="article-shell" style="margin-bottom:24px;border-left:5px solid var(--pks-orange);">' +
      '<span class="section-label">Visi Organisasi</span>' +
      '<h2 style="margin:6px 0 0;font-size:1.45rem;line-height:1.4;">“' + esc(pr.visi) + '”</h2>' +
    '</div>' +
    '<div class="article-shell" style="margin-bottom:28px;">' +
      '<span class="section-label">Misi Organisasi</span>' +
      '<h2 style="margin:6px 0 18px;">Langkah Strategis DPW PKS Sulawesi Barat</h2>' +
      '<ul style="list-style:none;margin:0;padding:0;">' + misiHtml + '</ul>' +
    '</div>' +
    '<span class="section-label green">Prinsip &amp; Karakter</span>' +
    '<h2 class="section-title" style="margin-bottom:18px;">Nilai-Nilai Pelayanan</h2>' +
    '<div class="grid-4">' + nilaiHtml + '</div>';
  }

  function renderProfilStruktur(data) {
    var m = document.getElementById('profil-struktur-mount');
    if (!m) return;
    var list = (data.pengurus || []).slice().sort(function (a, b) { return (a.urutan || 99) - (b.urutan || 99); });
    m.innerHTML = '<div class="alert alert-info">Catatan: Nama pengurus di bawah merupakan struktur contoh yang dapat langsung Anda sesuaikan dengan SK kepengurusan resmi melalui <strong>admin.html</strong> &rarr; menu <strong>Struktur Pengurus</strong>.</div>' +
      '<div class="grid-4">' + list.map(function (p) { return personCardHtml(p, p.jabatan, p.bidang + ' • Periode ' + p.periode); }).join('') + '</div>';
  }

  function renderProfilFraksi(data) {
    var m = document.getElementById('profil-fraksi-mount');
    if (!m) return;
    m.innerHTML = '<div class="alert alert-info">Catatan: Daftar anggota Fraksi PKS DPRD Provinsi dapat diperbarui beserta foto resmi, komisi, dan daerah pemilihan melalui <strong>admin.html</strong> &rarr; menu <strong>Fraksi DPRD</strong>.</div>' +
      '<div class="grid-4">' + (data.fraksi || []).map(function (f) { return personCardHtml(f, f.jabatan, f.komisi + ' • ' + f.dapil); }).join('') + '</div>';
  }

  function renderProfilDpd(data) {
    var m = document.getElementById('profil-dpd-mount');
    if (!m) return;
    m.innerHTML = '<div class="grid-3">' + (data.dpd || []).map(function (d) {
      return '<article class="card">' +
        '<a class="card-media" href="dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' +
          '<img src="' + esc(P.resolveUrl(d.image)) + '" alt="' + esc(d.nama) + '">' +
        '</a>' +
        '<div class="card-body">' +
          '<span class="cat-badge green" style="align-self:flex-start;">' + esc(d.dpc) + '</span>' +
          '<h3 class="card-title"><a href="dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' + esc(d.nama) + '</a></h3>' +
          '<p class="card-text">' + esc(d.profil) + '</p>' +
          '<div style="font-size:0.82rem;color:var(--pks-muted);margin-bottom:12px;"><strong>Ketua:</strong> ' + esc(d.ketua) + '<br><strong>Alamat:</strong> ' + esc(d.alamat) + '</div>' +
          '<a class="card-link" href="dpd-detail.html?id=' + encodeURIComponent(d.id) + '">Halaman lengkap DPD &rarr;</a>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
  }

  function renderProfilDpdDetail(data) {
    var m = document.getElementById('profil-dpd-detail-mount');
    if (!m) return;
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id') || '';
    var d = (data.dpd || []).find(function (x) { return x.id === id; }) || (data.dpd || [])[0];
    if (!d) { m.innerHTML = '<div class="empty-state">Data DPD belum tersedia.</div>'; return; }

    var tEl = document.getElementById('page-title-dpd');
    var pEl = document.getElementById('page-desc-dpd');
    var bcEl = document.getElementById('page-bc-dpd');
    if (tEl) tEl.textContent = d.nama;
    if (pEl) pEl.textContent = 'Profil struktur tingkat kabupaten — ' + d.kabupaten + ', Provinsi Sulawesi Barat (' + d.dpc + ')';
    if (bcEl) bcEl.textContent = d.kabupaten;
    document.title = d.nama + ' — ' + data.site.name;

    var others = (data.dpd || []).filter(function (x) { return x.id !== d.id; }).map(function (x) {
      return '<li><a href="dpd-detail.html?id=' + encodeURIComponent(x.id) + '">' + esc(x.nama) + '<span>' + esc(x.dpc) + '</span></a></li>';
    }).join('');

    m.innerHTML = '<div class="article-layout">' +
      '<div class="article-shell">' +
        '<img class="article-hero-img" src="' + esc(P.resolveUrl(d.image)) + '" alt="' + esc(d.nama) + '">' +
        '<span class="cat-badge green">' + esc(d.dpc) + '</span>' +
        '<h2 style="margin:10px 0 12px;">' + esc(d.nama) + '</h2>' +
        '<p class="article-prose">' + esc(d.profil) + '</p>' +
        '<div class="grid-2" style="margin-top:22px;">' +
          '<div class="stat-box"><div class="stat-label">Ketua DPD</div><div style="font-weight:800;margin-top:4px;">' + esc(d.ketua) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">Sekretaris DPD</div><div style="font-weight:800;margin-top:4px;">' + esc(d.sekretaris) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">Telepon / WhatsApp</div><div style="font-weight:700;margin-top:4px;">' + esc(d.telepon) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">Email Resmi</div><div style="font-weight:700;margin-top:4px;">' + esc(d.email) + '</div></div>' +
        '</div>' +
        '<div class="stat-box" style="margin-top:14px;"><div class="stat-label">Alamat Kantor Sekretariat</div><div style="font-weight:700;margin-top:4px;">' + esc(d.alamat) + '</div></div>' +
      '</div>' +
      '<aside>' +
        '<div class="sidebar-box"><h3>DPD Kabupaten Lainnya</h3><ul class="sidebar-list">' + others + '</ul></div>' +
        '<div class="sidebar-box"><h3>Hubungi DPW Sulbar</h3><p style="font-size:0.86rem;color:var(--pks-slate);margin:0 0 12px;">Punya aspirasi atau kebutuhan koordinasi lintas kabupaten?</p><a class="btn btn-primary btn-sm" href="../kontak/index.html">Buka Halaman Kontak</a></div>' +
      '</aside>' +
    '</div>';
  }

  function renderBeritaList(data) {
    var mount = document.getElementById('berita-list-mount');
    var pager = document.getElementById('berita-pagination');
    var searchInp = document.getElementById('berita-search-inp');
    if (!mount) return;
    var catFilter = document.body.dataset.category || 'SEMUA';
    var all = sortNews(data.berita);
    if (catFilter !== 'SEMUA') {
      all = all.filter(function (b) { return b.category === catFilter; });
    }
    var page = 1;
    var perPage = 6;

    function paint() {
      var q = searchInp ? searchInp.value.trim().toLowerCase() : '';
      var filtered = q ? all.filter(function (b) {
        return (b.title + ' ' + b.excerpt + ' ' + b.category + ' ' + b.author).toLowerCase().indexOf(q) !== -1;
      }) : all;

      var totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      if (page > totalPages) page = 1;
      var slice = filtered.slice((page - 1) * perPage, page * perPage);

      if (!slice.length) {
        mount.innerHTML = '<div class="empty-state">Belum ada berita pada kategori atau kata kunci tersebut. Anda dapat menambah berita baru kapan saja melalui <strong>admin.html</strong>.</div>';
        if (pager) pager.innerHTML = '';
        return;
      }

      // Highlight top card when showing Berita Utama
      if (page === 1 && catFilter === 'Berita Utama' && slice.length) {
        var top = slice[0];
        var rest = slice.slice(1);
        var th = P.articleHref(top);
        mount.innerHTML = '<article class="news-lead" style="margin-bottom:28px;">' +
          '<div class="grid-2" style="gap:0;align-items:stretch;">' +
            '<a class="news-lead-media" style="aspect-ratio:auto;min-height:280px;" href="' + th + '">' + photoCountBadge(top, false) + '<img src="' + esc(P.resolveUrl(top.image)) + '" alt="' + esc(top.title) + '"></a>' +
            '<div class="news-lead-body" style="justify-content:center;">' +
              '<div class="news-meta"><span class="cat-badge">' + esc(top.category) + '</span><span>' + esc(P.formatDateID(top.date)) + '</span><span>&bull; ' + esc(top.author) + '</span></div>' +
              '<h2 class="news-lead-title"><a href="' + th + '">' + esc(top.title) + '</a></h2>' +
              '<p class="news-lead-excerpt">' + esc(top.excerpt) + '</p>' +
              '<a class="btn btn-primary btn-sm" style="align-self:flex-start;" href="' + th + '">Baca Berita Utama &rarr;</a>' +
            '</div>' +
          '</div>' +
        '</article>' + (rest.length ? '<div class="grid-3">' + rest.map(newsCardHtml).join('') + '</div>' : '');
      } else {
        mount.innerHTML = '<div class="grid-3">' + slice.map(newsCardHtml).join('') + '</div>';
      }

      if (pager) {
        if (totalPages <= 1) { pager.innerHTML = ''; return; }
        var btns = '';
        for (var i = 1; i <= totalPages; i++) {
          btns += '<button class="page-btn' + (i === page ? ' active' : '') + '" type="button" data-pg="' + i + '">' + i + '</button>';
        }
        pager.innerHTML = btns;
        pager.querySelectorAll('[data-pg]').forEach(function (b) {
          b.addEventListener('click', function () {
            page = parseInt(b.getAttribute('data-pg'), 10);
            paint();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        });
      }
    }

    if (searchInp) searchInp.addEventListener('input', function () { page = 1; paint(); });
    paint();
  }

  function renderBeritaDetail(data) {
    var mount = document.getElementById('berita-detail-mount');
    if (!mount) return;
    var all = sortNews(data.berita);
    var slugAttr = document.body.dataset.slug || '';
    var params = new URLSearchParams(window.location.search);
    var qId = params.get('id') || '';
    var idx = all.findIndex(function (b) {
      return (slugAttr && b.slug === slugAttr) || (qId && (b.id === qId || b.slug === qId));
    });
    if (idx === -1) {
      mount.innerHTML = '<div class="empty-state"><h2>Berita tidak ditemukan</h2><p>Artikel mungkin telah dihapus atau dipindahkan.</p><a class="btn btn-primary" href="' + P.BASE + 'berita/index.html">Kembali ke Daftar Berita</a></div>';
      return;
    }
    var item = all[idx];
    var prev = all[idx + 1] || null;
    var next = all[idx - 1] || null;
    document.title = item.title + ' — ' + data.site.name;
    var bcT = document.getElementById('bc-article-cat');
    if (bcT) { bcT.textContent = item.category; bcT.href = P.newsCatPage(item.category); }
    var bcTitle = document.getElementById('bc-article-title');
    if (bcTitle) bcTitle.textContent = item.title;

    var related = all.filter(function (b) { return b.id !== item.id; }).slice(0, 5);
    var shareUrl = encodeURIComponent(window.location.href);
    var shareText = encodeURIComponent(item.title + ' — ' + data.site.name);
    var extraPhotos = normalizeBeritaGallery(item);
    var lbPhotos = [];
    if (item.image) {
      lbPhotos.push({ src: item.image, title: item.imageCaption || item.title, sub: item.title + ' • ' + P.formatDateID(item.date) });
    }
    extraPhotos.forEach(function (g, gi) {
      lbPhotos.push({ src: g.src, title: g.caption || (item.title + ' (Foto ' + (gi + 2) + ')'), sub: item.title + ' • ' + P.formatDateID(item.date) });
    });
    var galleryHtml = extraPhotos.length ? (
      '<section class="article-gallery" aria-label="Dokumentasi Foto Berita">' +
        '<div class="article-gallery-head">' +
          '<h3>Dokumentasi Foto</h3>' +
          '<span class="article-gallery-count">' + lbPhotos.length + ' Foto (klik untuk perbesar)</span>' +
        '</div>' +
        '<div class="article-gallery-grid">' +
          extraPhotos.map(function (g, gi) {
            return '<figure class="article-gallery-item" data-art-lb="' + (item.image ? gi + 1 : gi) + '">' +
              '<div class="article-gallery-thumb">' +
                '<img src="' + esc(P.resolveUrl(g.src)) + '" alt="' + esc(g.caption || item.title) + '" loading="lazy">' +
              '</div>' +
              (g.caption ? '<figcaption class="article-gallery-cap">' + esc(g.caption) + '</figcaption>' : '') +
            '</figure>';
          }).join('') +
        '</div>' +
      '</section>'
    ) : '';

    mount.innerHTML = '<div class="article-layout">' +
      '<article class="article-shell">' +
        '<a class="cat-badge" href="' + P.newsCatPage(item.category) + '">' + esc(item.category) + '</a>' +
        '<h1 class="article-title">' + esc(item.title) + '</h1>' +
        '<div class="article-meta-bar">' +
          '<span>Oleh: <strong>' + esc(item.author) + '</strong></span>' +
          '<span>&bull; ' + esc(P.formatDateID(item.date)) + '</span>' +
        '</div>' +
        '<figure class="article-hero-wrap' + (extraPhotos.length ? ' has-gallery' : '') + '">' +
          '<img class="article-hero-img" data-art-lb="0" src="' + esc(P.resolveUrl(item.image)) + '" alt="' + esc(item.imageCaption || item.title) + '">' +
          (item.imageCaption ? '<figcaption class="article-hero-cap">' + esc(item.imageCaption) + '</figcaption>' : '') +
        '</figure>' +
        galleryHtml +
        '<div class="article-prose">' + P.renderProse(item.content) + '</div>' +
        '<div class="share-bar">' +
          '<strong style="font-size:0.84rem;">Bagikan:</strong>' +
          '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + shareText + '%20' + shareUrl + '">WhatsApp</a>' +
          '<a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + shareUrl + '">Facebook</a>' +
          '<button class="btn btn-outline btn-sm" type="button" id="btn-copy-link">Salin Tautan</button>' +
        '</div>' +
        '<div class="prev-next-grid">' +
          (prev ? '<a class="pn-card" href="' + P.articleHref(prev) + '"><div class="pn-label">&larr; Berita Sebelumnya</div><div class="pn-title">' + esc(prev.title) + '</div></a>' : '<div></div>') +
          (next ? '<a class="pn-card" style="text-align:right;" href="' + P.articleHref(next) + '"><div class="pn-label">Berita Berikutnya &rarr;</div><div class="pn-title">' + esc(next.title) + '</div></a>' : '<div></div>') +
        '</div>' +
      '</article>' +
      '<aside>' +
        '<div class="sidebar-box"><h3>Berita Lainnya</h3><ul class="sidebar-list">' +
          related.map(function (r) {
            return '<li><a href="' + P.articleHref(r) + '">' + esc(r.title) + '<span>' + esc(r.category) + ' &bull; ' + esc(P.formatDateID(r.date)) + '</span></a></li>';
          }).join('') +
        '</ul></div>' +
        '<div class="sidebar-box"><h3>Kategori Berita</h3><ul class="sidebar-list">' +
          '<li><a href="' + P.BASE + 'berita/index.html">Semua Berita</a></li>' +
          '<li><a href="' + P.BASE + 'berita/utama.html">Berita Utama</a></li>' +
          '<li><a href="' + P.BASE + 'berita/kegiatan.html">Kegiatan PKS</a></li>' +
          '<li><a href="' + P.BASE + 'berita/daerah.html">Berita Daerah</a></li>' +
          '<li><a href="' + P.BASE + 'berita/nasional.html">Berita Nasional</a></li>' +
          '<li><a href="' + P.BASE + 'berita/opini.html">Opini</a></li>' +
        '</ul></div>' +
      '</aside>' +
    '</div>';

    mount.querySelectorAll('[data-art-lb]').forEach(function (el) {
      el.addEventListener('click', function () {
        var sIdx = parseInt(el.getAttribute('data-art-lb'), 10) || 0;
        P.openLightboxGallery(lbPhotos, sIdx);
      });
    });

    var cp = document.getElementById('btn-copy-link');
    if (cp) cp.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).then(function () { cp.textContent = 'Tautan Disalin!'; });
      else cp.textContent = 'Salin manual di bilah alamat';
    });
  }

  function renderProgramList(data) {
    var m = document.getElementById('program-list-mount');
    if (!m) return;
    m.innerHTML = '<div class="grid-3">' + (data.program || []).map(programCardHtml).join('') + '</div>';
  }

  function renderProgramDetail(data) {
    var m = document.getElementById('program-detail-mount');
    if (!m) return;
    var slugAttr = document.body.dataset.slug || '';
    var qId = new URLSearchParams(window.location.search).get('id') || '';
    var item = (data.program || []).find(function (p) { return (slugAttr && p.slug === slugAttr) || (qId && (p.id === qId || p.slug === qId)); });
    if (!item) { m.innerHTML = '<div class="empty-state">Program tidak ditemukan.</div>'; return; }
    document.title = item.kategori + ' — ' + data.site.name;
    var pt = document.getElementById('prog-banner-title');
    var pd = document.getElementById('prog-banner-desc');
    if (pt) pt.textContent = item.kategori;
    if (pd) pd.textContent = item.judul;

    var others = (data.program || []).filter(function (x) { return x.id !== item.id; }).map(function (x) {
      return '<li><a href="' + P.programHref(x) + '">' + esc(x.kategori) + '<span>' + esc(x.judul) + '</span></a></li>';
    }).join('');
    var keg = (item.kegiatan || []).map(function (k) {
      return '<li style="padding:8px 0;border-bottom:1px solid var(--pks-border);">&#10003; &nbsp;' + esc(k) + '</li>';
    }).join('');

    m.innerHTML = '<div class="article-layout">' +
      '<div class="article-shell">' +
        '<img class="article-hero-img" src="' + esc(P.resolveUrl(item.image)) + '" alt="' + esc(item.judul) + '">' +
        '<span class="cat-badge green">' + esc(item.kategori) + '</span>' +
        '<h2 style="margin:10px 0 12px;">' + esc(item.judul) + '</h2>' +
        '<div class="article-prose">' + P.renderProse(item.deskripsi) + '</div>' +
        (keg ? '<h3 style="margin:24px 0 10px;">Bentuk Kegiatan Utama</h3><ul style="list-style:none;margin:0;padding:0;color:var(--pks-ink-soft);">' + keg + '</ul>' : '') +
      '</div>' +
      '<aside>' +
        '<div class="sidebar-box"><h3>Program Lainnya</h3><ul class="sidebar-list">' + others + '</ul></div>' +
        '<div class="sidebar-box"><h3>Usulkan Sinergi Program</h3><p style="font-size:0.86rem;color:var(--pks-slate);margin:0 0 12px;">Sampaikan kebutuhan layanan masyarakat atau usulan kegiatan di wilayah Anda.</p><a class="btn btn-primary btn-sm" href="../kontak/index.html">Hubungi Kami</a></div>' +
      '</aside>' +
    '</div>';
  }

  function renderGaleriFoto(data) {
    var m = document.getElementById('galeri-foto-mount');
    var filters = document.getElementById('galeri-filters');
    if (!m) return;
    var albums = data.galeri || [];
    var cats = ['Semua'];
    albums.forEach(function (a) { if (cats.indexOf(a.kategori) === -1) cats.push(a.kategori); });
    var active = 'Semua';

    function paint() {
      if (filters) {
        filters.innerHTML = cats.map(function (c) {
          return '<button class="subnav-tab' + (c === active ? ' active' : '') + '" type="button" data-gcat="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('');
        filters.querySelectorAll('[data-gcat]').forEach(function (b) {
          b.addEventListener('click', function () { active = b.getAttribute('data-gcat'); paint(); });
        });
      }
      var list = active === 'Semua' ? albums : albums.filter(function (a) { return a.kategori === active; });
      m.innerHTML = list.length ? '<div class="grid-3">' + list.map(function (a) {
        return '<article class="card">' +
          '<a class="card-media" href="album.html?id=' + encodeURIComponent(a.id) + '">' +
            '<img src="' + esc(P.resolveUrl(a.cover)) + '" alt="' + esc(a.judul) + '">' +
          '</a>' +
          '<div class="card-body">' +
            '<div class="news-meta"><span class="cat-badge">' + esc(a.kategori) + '</span><span>' + esc(P.formatDateID(a.tanggal)) + '</span></div>' +
            '<h3 class="card-title"><a href="album.html?id=' + encodeURIComponent(a.id) + '">' + esc(a.judul) + '</a></h3>' +
            '<p class="card-text">' + esc(a.deskripsi) + '</p>' +
            '<a class="card-link" href="album.html?id=' + encodeURIComponent(a.id) + '">Buka album (' + (a.fotos ? a.fotos.length : 0) + ' foto) &rarr;</a>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>' : '<div class="empty-state">Belum ada album di kategori ini.</div>';
    }
    paint();
  }

  function renderGaleriAlbum(data) {
    var m = document.getElementById('galeri-album-mount');
    if (!m) return;
    var id = new URLSearchParams(window.location.search).get('id') || '';
    var a = (data.galeri || []).find(function (x) { return x.id === id; }) || (data.galeri || [])[0];
    if (!a) { m.innerHTML = '<div class="empty-state">Album tidak ditemukan.</div>'; return; }
    var at = document.getElementById('album-title');
    var ad = document.getElementById('album-desc');
    if (at) at.textContent = a.judul;
    if (ad) ad.textContent = a.kategori + ' • ' + P.formatDateID(a.tanggal) + ' — ' + a.deskripsi;
    document.title = a.judul + ' — Galeri ' + data.site.name;

    var fotos = a.fotos || [];
    m.innerHTML = '<div class="grid-3">' + fotos.map(function (f, i) {
      return '<div class="gallery-item" data-fidx="' + i + '">' +
        '<img src="' + esc(P.resolveUrl(f.src)) + '" alt="' + esc(f.caption || a.judul) + '">' +
        '<div class="gallery-cap"><strong>' + esc(f.caption || ('Foto ' + (i + 1))) + '</strong><span>Klik untuk perbesar</span></div>' +
      '</div>';
    }).join('') + '</div>';
    var albLb = fotos.map(function (f) {
      return { src: f.src, title: f.caption || a.judul, sub: a.judul + ' • ' + P.formatDateID(a.tanggal) };
    });
    m.querySelectorAll('[data-fidx]').forEach(function (el) {
      el.addEventListener('click', function () {
        P.openLightboxGallery(albLb, parseInt(el.getAttribute('data-fidx'), 10) || 0);
      });
    });
  }

  function renderGaleriVideo(data) {
    var m = document.getElementById('galeri-video-mount');
    if (!m) return;
    var vids = data.video || [];
    m.innerHTML = '<div class="grid-3">' + vids.map(function (v) {
      return '<article class="video-card" style="background:var(--pks-ink);" data-vid-id="' + esc(v.id) + '">' +
        '<div class="video-thumb">' +
          '<img src="' + esc(P.resolveUrl(v.thumbnail)) + '" alt="' + esc(v.judul) + '">' +
          '<div class="video-play"><div class="video-play-circle">&#9654;</div></div>' +
        '</div>' +
        '<div class="video-body">' +
          '<span class="cat-badge">' + esc(v.kategori) + '</span>' +
          '<h3>' + esc(v.judul) + '</h3>' +
          '<p>' + esc(v.deskripsi) + '</p>' +
          '<p style="margin-top:8px;color:#FFA070;font-size:0.78rem;">' + esc(P.formatDateID(v.tanggal)) + (v.youtubeUrl ? ' • YouTube Tersambung' : ' • Belum ada URL YouTube') + '</p>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    m.querySelectorAll('[data-vid-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        var obj = vids.find(function (x) { return x.id === el.getAttribute('data-vid-id'); });
        P.openVideo(obj);
      });
    });
  }

  function renderPublikasiList(data) {
    var m = document.getElementById('publikasi-list-mount');
    if (!m) return;
    var cat = document.body.dataset.category || 'SEMUA';
    var items = (data.publikasi || []).slice().sort(function (a, b) { return String(b.tanggal || '').localeCompare(String(a.tanggal || '')); });
    if (cat !== 'SEMUA') items = items.filter(function (x) { return x.kategori === cat; });
    if (!items.length) { m.innerHTML = '<div class="empty-state">Belum ada publikasi pada kategori ini.</div>'; return; }
    m.innerHTML = '<div style="display:flex;flex-direction:column;gap:14px;">' + items.map(function (p) {
      var hasLink = p.url && p.url !== '#';
      return '<div class="pub-row">' +
        '<div>' +
          '<div class="news-meta"><span class="cat-badge">' + esc(p.kategori) + '</span><span>' + esc(p.nomor || '') + '</span><span>&bull; ' + esc(P.formatDateID(p.tanggal)) + '</span></div>' +
          '<h3>' + esc(p.judul) + '</h3>' +
          '<p>' + esc(p.ringkasan) + '</p>' +
        '</div>' +
        (hasLink
          ? '<a class="btn btn-primary btn-sm" href="' + esc(P.resolveUrl(p.url)) + '">Buka Publikasi &rarr;</a>'
          : '<span class="btn btn-outline btn-sm" style="cursor:default;opacity:0.75;">Lampiran via Admin</span>') +
      '</div>';
    }).join('') + '</div>';
  }

  function renderKontak(data) {
    var info = document.getElementById('kontak-info-mount');
    var form = document.getElementById('kontak-form');
    var msgBox = document.getElementById('kontak-msg');
    var s = data.site;
    if (info) {
      info.innerHTML = '<div class="article-shell" style="padding:26px;">' +
        '<span class="section-label">Sekretariat Wilayah</span>' +
        '<h2 style="margin:6px 0 18px;">Informasi Kontak Resmi</h2>' +
        '<div style="display:flex;flex-direction:column;gap:14px;font-size:0.93rem;">' +
          '<div><strong>Alamat Kantor</strong><br><span style="color:var(--pks-slate);">' + esc(s.address) + '</span></div>' +
          '<div><strong>Telepon / WhatsApp</strong><br><span style="color:var(--pks-slate);">' + esc(s.phone) + '</span></div>' +
          '<div><strong>Email Resmi</strong><br><a href="mailto:' + esc(s.email) + '" style="color:var(--pks-orange);font-weight:700;">' + esc(s.email) + '</a></div>' +
          '<div><strong>Jam Layanan</strong><br><span style="color:var(--pks-slate);">' + esc(s.serviceHours) + '</span></div>' +
        '</div>' +
        '<hr style="border:none;border-top:1px solid var(--pks-border);margin:22px 0;">' +
        '<h3 style="margin:0 0 10px;font-size:0.96rem;">Kantor 6 DPD Kabupaten</h3>' +
        '<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:0.88rem;">' +
          (data.dpd || []).map(function (d) {
            return '<li><a style="color:var(--pks-orange-dark);font-weight:600;" href="../profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '">' + esc(d.nama) + '</a> &mdash; <span style="color:var(--pks-muted);">' + esc(d.dpc) + '</span></li>';
          }).join('') +
        '</ul>' +
      '</div>';
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        var entry = {
          id: 'msg-' + Date.now(),
          tanggal: new Date().toISOString().slice(0, 16).replace('T', ' '),
          nama: String(fd.get('nama') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          kabupaten: String(fd.get('kabupaten') || '').trim(),
          subjek: String(fd.get('subjek') || '').trim(),
          pesan: String(fd.get('pesan') || '').trim(),
          status: 'Baru'
        };
        if (!entry.nama || !entry.pesan) return;
        var current = P.loadData();
        current.pesanKontak = current.pesanKontak || [];
        current.pesanKontak.unshift(entry);
        P.saveData(current);
        form.reset();
        if (msgBox) {
          msgBox.innerHTML = '<div class="alert alert-success">Terima kasih, <strong>' + esc(entry.nama) + '</strong>. Pesan dan aspirasi Anda telah tersimpan di kotak masuk lokal website (dapat dilihat di <strong>admin.html &rarr; Pesan Aspirasi</strong>).</div>';
        }
      });
    }
  }

  function renderPencarian(data) {
    var m = document.getElementById('search-results-mount');
    var qShow = document.getElementById('search-query-label');
    if (!m) return;
    var q = (new URLSearchParams(window.location.search).get('q') || '').trim();
    if (qShow) qShow.textContent = q ? ('Menampilkan hasil untuk: “' + q + '”') : 'Masukkan kata kunci untuk mencari konten.';
    if (!q) { m.innerHTML = '<div class="empty-state">Silakan ketik kata kunci pada kolom pencarian di atas.</div>'; return; }
    var ql = q.toLowerCase();
    var hits = [];
    sortNews(data.berita).forEach(function (b) {
      if ((b.title + ' ' + b.excerpt + ' ' + b.category).toLowerCase().indexOf(ql) !== -1) {
        hits.push({ type: 'Berita • ' + b.category, title: b.title, desc: b.excerpt, href: P.articleHref(b) });
      }
    });
    (data.program || []).forEach(function (p) {
      if ((p.kategori + ' ' + p.judul + ' ' + p.ringkasan).toLowerCase().indexOf(ql) !== -1) {
        hits.push({ type: 'Program', title: p.kategori + ' — ' + p.judul, desc: p.ringkasan, href: P.programHref(p) });
      }
    });
    (data.dpd || []).forEach(function (d) {
      if ((d.nama + ' ' + d.kabupaten + ' ' + d.profil).toLowerCase().indexOf(ql) !== -1) {
        hits.push({ type: 'DPD Kabupaten', title: d.nama, desc: d.profil, href: P.BASE + 'profil/dpd-detail.html?id=' + encodeURIComponent(d.id) });
      }
    });
    (data.publikasi || []).forEach(function (p) {
      if ((p.judul + ' ' + p.ringkasan + ' ' + p.kategori).toLowerCase().indexOf(ql) !== -1) {
        hits.push({ type: 'Publikasi • ' + p.kategori, title: p.judul, desc: p.ringkasan, href: p.url && p.url !== '#' ? P.resolveUrl(p.url) : (P.BASE + 'publikasi/index.html') });
      }
    });
    if (!hits.length) {
      m.innerHTML = '<div class="empty-state">Tidak ditemukan hasil untuk “<strong>' + esc(q) + '</strong>”. Coba kata kunci lain seperti <em>Mamuju, Majene, kesehatan, UMKM, atau rakerwil</em>.</div>';
      return;
    }
    m.innerHTML = '<p style="color:var(--pks-muted);margin:0 0 18px;">Ditemukan <strong>' + hits.length + '</strong> hasil.</p>' +
      '<div style="display:flex;flex-direction:column;gap:14px;">' + hits.map(function (h) {
        return '<div class="pub-row"><div><span class="cat-badge">' + esc(h.type) + '</span><h3><a href="' + esc(h.href) + '">' + esc(h.title) + '</a></h3><p>' + esc(h.desc) + '</p></div><a class="btn btn-outline btn-sm" href="' + esc(h.href) + '">Buka &rarr;</a></div>';
      }).join('') + '</div>';
  }

  function dispatch(data) {
    var page = document.body.dataset.page || '';
    var map = {
      'home': renderHome,
      'profil-tentang': renderProfilTentang,
      'profil-sejarah': renderProfilSejarah,
      'profil-visi-misi': renderProfilVisiMisi,
      'profil-struktur': renderProfilStruktur,
      'profil-fraksi': renderProfilFraksi,
      'profil-dpd': renderProfilDpd,
      'profil-dpd-detail': renderProfilDpdDetail,
      'berita-list': renderBeritaList,
      'berita-detail': renderBeritaDetail,
      'program-list': renderProgramList,
      'program-detail': renderProgramDetail,
      'galeri-foto': renderGaleriFoto,
      'galeri-album': renderGaleriAlbum,
      'galeri-video': renderGaleriVideo,
      'publikasi-list': renderPublikasiList,
      'kontak': renderKontak,
      'pencarian': renderPencarian
    };
    if (map[page]) map[page](data);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var data = P.loadData();
    P.applyTheme(data.site);
    P.renderHeader(data, document.body.dataset.nav || '');
    P.renderFooter(data);
    dispatch(data);

    P.maybeSyncGoogleSheets(data, function (updated) {
      dispatch(updated);
    });
  });
})();
