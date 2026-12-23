/* =====================================================================
   DASHBOARD ADMIN CRUD ENGINE — DPW PKS PROVINSI SULAWESI BARAT
   Mendukung Create, Read, Update, Delete penuh untuk semua bagian web,
   upload gambar lokal (kompresi otomatis), ekspor data.js & JSON backup.
   ===================================================================== */
(function () {
  var P = window.PKS;
  var esc = P.esc;
  var data = P.loadData();
  var activeTab = 'dashboard';
  var editingCtx = null;
  var AUTH_USER = 'alifqiman16';
  var AUTH_PASS = 'Telkomsel123';

  var NAV_ITEMS = [
    { group: 'Utama', items: [
      { id: 'dashboard', label: 'Ringkasan' },
      { id: 'identitas', label: 'Identitas & Tampilan' },
      { id: 'hero', label: 'Hero Slider', count: function () { return (data.hero || []).length; } }
    ]},
    { group: 'Konten Website', items: [
      { id: 'berita', label: 'Berita', count: function () { return (data.berita || []).length; } },
      { id: 'profil', label: 'Profil, Visi Misi & Sejarah' },
      { id: 'pengurus', label: 'Struktur Pengurus', count: function () { return (data.pengurus || []).length; } },
      { id: 'fraksi', label: 'Fraksi DPRD Provinsi', count: function () { return (data.fraksi || []).length; } },
      { id: 'dpd', label: 'DPD Kabupaten', count: function () { return (data.dpd || []).length; } },
      { id: 'program', label: 'Program Unggulan', count: function () { return (data.program || []).length; } },
      { id: 'galeri', label: 'Galeri Foto (Album)', count: function () { return (data.galeri || []).length; } },
      { id: 'video', label: 'PKS TV / Video', count: function () { return (data.video || []).length; } },
      { id: 'publikasi', label: 'Publikasi Resmi', count: function () { return (data.publikasi || []).length; } }
    ]},
    { group: 'Interaksi & Data', items: [
      { id: 'pesan', label: 'Pesan Aspirasi', count: function () { return (data.pesanKontak || []).length; } },
      { id: 'backup', label: 'Ekspor & Backup Permanen' }
    ]}
  ];

  var PRESET_IMAGES = [
    'assets/img/hero-1.svg', 'assets/img/hero-2.svg', 'assets/img/hero-3.svg',
    'assets/img/news-1.svg', 'assets/img/news-2.svg', 'assets/img/news-3.svg',
    'assets/img/news-4.svg', 'assets/img/news-5.svg', 'assets/img/news-6.svg',
    'assets/img/prog-1.svg', 'assets/img/prog-2.svg', 'assets/img/prog-3.svg',
    'assets/img/prog-4.svg', 'assets/img/prog-5.svg', 'assets/img/prog-6.svg', 'assets/img/prog-7.svg',
    'assets/img/dpd-mamuju.svg', 'assets/img/dpd-majene.svg', 'assets/img/dpd-polman.svg',
    'assets/img/dpd-mamasa.svg', 'assets/img/dpd-pasangkayu.svg', 'assets/img/dpd-mateng.svg',
    'assets/img/avatar-ketua.svg', 'assets/img/avatar-pengurus.svg', 'assets/img/avatar-fraksi.svg'
  ];

  function toast(msg) {
    var t = document.getElementById('adm-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }

  function persist(msg) {
    var ok = P.saveData(data);
    renderSidebar();
    if (!ok) {
      toast('Peringatan: Ruang localStorage hampir penuh! Kecilkan ukuran foto atau segera Ekspor data.js.');
    } else if (msg) {
      toast(msg);
    }
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function exportDataJs() {
    var txt = '// =====================================================================\n' +
      '// BASIS DATA KONTEN — DPW PKS PROVINSI SULAWESI BARAT\n' +
      '// Diekspor dari admin.html pada ' + new Date().toISOString().slice(0, 10) + '\n' +
      '// Timpa file assets/js/data.js di folder website/hosting Anda.\n' +
      '// =====================================================================\n' +
      'window.PKS_DEFAULT_DATA = ' + JSON.stringify(data, null, 2) + ';\n';
    downloadFile('data.js', txt, 'application/javascript;charset=utf-8');
    toast('File data.js berhasil diunduh! Timpa assets/js/data.js agar permanen.');
  }

  function exportJson() {
    downloadFile('backup-pks-sulbar-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(data, null, 2), 'application/json');
    toast('Backup JSON berhasil diunduh.');
  }

  function readFileAsCompressedDataUrl(file, maxW, quality, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var res = ev.target.result;
      if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type) || file.type === 'image/png' && file.size < 180000) {
        cb(res); return;
      }
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        cb(cv.toDataURL(outType, quality));
      };
      img.onerror = function () { cb(res); };
      img.src = res;
    };
    reader.readAsDataURL(file);
  }

  function bindImageUploaders(container) {
    container.querySelectorAll('[data-upload-for]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        var targetId = inp.getAttribute('data-upload-for');
        var prevId = inp.getAttribute('data-preview-for');
        readFileAsCompressedDataUrl(f, 1200, 0.82, function (url) {
          var target = document.getElementById(targetId);
          if (target) target.value = url;
          var prev = document.getElementById(prevId);
          if (prev) prev.src = url;
          toast('Gambar siap disimpan. Klik Simpan Perubahan.');
        });
      });
    });
    container.querySelectorAll('[data-preset-for]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (!sel.value) return;
        var targetId = sel.getAttribute('data-preset-for');
        var prevId = sel.getAttribute('data-preview-for');
        var target = document.getElementById(targetId);
        if (target) target.value = sel.value;
        var prev = document.getElementById(prevId);
        if (prev) prev.src = P.resolveUrl(sel.value);
      });
    });
  }

  function imagePickerField(id, label, value, includePresets) {
    var presetHtml = includePresets ? (
      '<select data-preset-for="' + id + '" data-preview-for="' + id + '-prev" style="margin-top:6px;">' +
      '<option value="">— Atau pilih banner bawaan —</option>' +
      PRESET_IMAGES.map(function (im) { return '<option value="' + im + '">' + im.replace('assets/img/', '') + '</option>'; }).join('') +
      '</select>'
    ) : '';
    return '<div class="adm-field">' +
      '<label>' + esc(label) + '</label>' +
      '<input type="text" id="' + id + '" value="' + esc(value || '') + '" placeholder="assets/img/... atau https://...">' +
      '<div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap;">' +
        '<input type="file" accept="image/*" data-upload-for="' + id + '" data-preview-for="' + id + '-prev" style="font-size:0.78rem;">' +
      '</div>' +
      presetHtml +
      '<img id="' + id + '-prev" class="adm-preview-img" src="' + esc(P.resolveUrl(value || 'assets/img/news-1.svg')) + '" alt="Preview">' +
    '</div>';
  }

  function openModal(title, bodyHtml, onSave) {
    var bg = document.getElementById('adm-modal-bg');
    document.getElementById('adm-modal-title').textContent = title;
    var body = document.getElementById('adm-modal-body');
    body.innerHTML = bodyHtml;
    bindImageUploaders(body);
    bg.classList.add('open');
    editingCtx = onSave;
  }

  function closeModal() {
    document.getElementById('adm-modal-bg').classList.remove('open');
    editingCtx = null;
  }

  function renderSidebar() {
    var nav = document.getElementById('adm-nav');
    if (!nav) return;
    nav.innerHTML = NAV_ITEMS.map(function (g) {
      return '<div class="adm-nav-group">' + esc(g.group) + '</div>' +
        g.items.map(function (it) {
          var cnt = it.count ? '<span class="adm-badge">' + it.count() + '</span>' : '';
          return '<button type="button" class="adm-nav-btn' + (activeTab === it.id ? ' active' : '') + '" data-tab="' + it.id + '">' +
            '<span>' + esc(it.label) + '</span>' + cnt + '</button>';
        }).join('');
    }).join('');
    nav.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-tab');
        document.getElementById('adm-sidebar').classList.remove('open');
        renderSidebar();
        renderTab();
      });
    });
  }

  function setTitle(txt) {
    var el = document.getElementById('adm-page-title');
    if (el) el.textContent = txt;
  }

  function renderTab() {
    var host = document.getElementById('adm-content');
    if (!host) return;
    if (activeTab === 'dashboard') renderDashboard(host);
    else if (activeTab === 'identitas') renderIdentitas(host);
    else if (activeTab === 'hero') renderHero(host);
    else if (activeTab === 'berita') renderBerita(host);
    else if (activeTab === 'profil') renderProfil(host);
    else if (activeTab === 'pengurus') renderPengurus(host);
    else if (activeTab === 'fraksi') renderFraksi(host);
    else if (activeTab === 'dpd') renderDpd(host);
    else if (activeTab === 'program') renderProgram(host);
    else if (activeTab === 'galeri') renderGaleri(host);
    else if (activeTab === 'video') renderVideo(host);
    else if (activeTab === 'publikasi') renderPublikasi(host);
    else if (activeTab === 'pesan') renderPesan(host);
    else if (activeTab === 'backup') renderBackup(host);
  }

  /* ==================== TAB: DASHBOARD ==================== */
  function renderDashboard(host) {
    setTitle('Ringkasan Pengelolaan Website');
    var unread = (data.pesanKontak || []).filter(function (m) { return m.status === 'Baru'; }).length;
    host.innerHTML = '' +
      '<div class="adm-notice">' +
        '<strong>Cara Kerja Perubahan CRUD:</strong> Semua perubahan yang Anda simpan langsung tersimpan di browser ini dan langsung tampil di seluruh halaman website (<code>index.html</code>, <code>berita/index.html</code>, <code>profil/*.html</code>, dll). Agar perubahan menjadi <strong>permanen untuk semua pengunjung di HP/komputer lain</strong>, klik tombol <strong>Ekspor data.js</strong> lalu timpa file <code>assets/js/data.js</code> di folder website/hosting Anda.' +
      '</div>' +
      '<div class="adm-stats">' +
        '<div class="adm-stat"><strong>' + (data.berita || []).length + '</strong><span>Total Berita &amp; Opini</span></div>' +
        '<div class="adm-stat"><strong>' + (data.program || []).length + '</strong><span>Program Unggulan</span></div>' +
        '<div class="adm-stat"><strong>' + (data.dpd || []).length + '</strong><span>DPD Kabupaten</span></div>' +
        '<div class="adm-stat"><strong>' + unread + '</strong><span>Pesan Aspirasi Baru</span></div>' +
      '</div>' +
      '<div class="adm-panel">' +
        '<div class="adm-panel-head"><h2>Aksi Cepat</h2></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
          '<button class="adm-btn adm-btn-primary" id="q-add-news">+ Tambah Berita Baru</button>' +
          '<button class="adm-btn adm-btn-outline" id="q-go-id">Ubah Identitas &amp; Logo</button>' +
          '<button class="adm-btn adm-btn-outline" id="q-go-dpd">Edit Data 6 DPD</button>' +
          '<button class="adm-btn adm-btn-green" id="q-exp-js">Ekspor data.js (Permanen)</button>' +
          '<a class="adm-btn adm-btn-dark" href="index.html" target="_blank">Buka Beranda &rarr;</a>' +
        '</div>' +
      '</div>' +
      '<div class="adm-panel">' +
        '<div class="adm-panel-head"><h2>Statistik Konten Lainnya</h2></div>' +
        '<div class="adm-table-wrap"><table class="adm-table"><tbody>' +
          '<tr><td>Hero Slider Beranda</td><td><strong>' + (data.hero || []).length + '</strong> slide</td></tr>' +
          '<tr><td>Struktur Pengurus DPW</td><td><strong>' + (data.pengurus || []).length + '</strong> orang</td></tr>' +
          '<tr><td>Fraksi PKS DPRD Provinsi</td><td><strong>' + (data.fraksi || []).length + '</strong> orang</td></tr>' +
          '<tr><td>Album Galeri Foto</td><td><strong>' + (data.galeri || []).length + '</strong> album</td></tr>' +
          '<tr><td>Video PKS TV</td><td><strong>' + (data.video || []).length + '</strong> video</td></tr>' +
          '<tr><td>Publikasi (Artikel, Dokumen, Siaran Pers)</td><td><strong>' + (data.publikasi || []).length + '</strong> item</td></tr>' +
          '<tr><td>Terakhir Diperbarui</td><td><strong>' + esc((data.meta && data.meta.updatedAt) || '-') + '</strong></td></tr>' +
        '</tbody></table></div>' +
      '</div>';

    document.getElementById('q-add-news').onclick = function () { activeTab = 'berita'; renderSidebar(); renderTab(); openBeritaModal(null); };
    document.getElementById('q-go-id').onclick = function () { activeTab = 'identitas'; renderSidebar(); renderTab(); };
    document.getElementById('q-go-dpd').onclick = function () { activeTab = 'dpd'; renderSidebar(); renderTab(); };
    document.getElementById('q-exp-js').onclick = exportDataJs;
  }

  /* ==================== TAB: IDENTITAS & TAMPILAN ==================== */
  function renderIdentitas(host) {
    setTitle('Identitas, Logo & Kontak Resmi');
    var s = data.site;
    var soc = s.social || {};
    host.innerHTML = '<form id="form-identitas">' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>Identitas Utama &amp; Warna</h2><button type="submit" class="adm-btn adm-btn-primary">Simpan Perubahan</button></div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Nama Singkat</label><input type="text" id="id-name" value="' + esc(s.name) + '"></div>' +
          '<div class="adm-field"><label>Subjudul Header</label><input type="text" id="id-sub" value="' + esc(s.shortSub) + '"></div>' +
          '<div class="adm-field"><label>Nama Lengkap Resmi</label><input type="text" id="id-full" value="' + esc(s.fullName) + '"></div>' +
          '<div class="adm-field"><label>Warna Utama (Aksen)</label><input type="color" id="id-color" value="' + esc(s.accentColor || '#FF5001') + '" style="height:42px;padding:4px;"><small>Default sesuai logo PKS: #FF5001</small></div>' +
        '</div>' +
        '<div class="adm-field"><label>Tagline Organisasi</label><input type="text" id="id-tagline" value="' + esc(s.tagline) + '"></div>' +
        '<div class="adm-grid-2">' +
          imagePickerField('id-logo-light', 'Logo Header (latar terang)', s.logoLight, false) +
          imagePickerField('id-logo-dark', 'Logo Footer & Sidebar (latar gelap)', s.logoDark, false) +
        '</div>' +
      '</div>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>Kontak, Media Sosial &amp; Footer</h2></div>' +
        '<div class="adm-field"><label>Alamat Kantor Sekretariat</label><textarea id="id-addr" rows="2">' + esc(s.address) + '</textarea></div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Telepon</label><input type="text" id="id-phone" value="' + esc(s.phone) + '"></div>' +
          '<div class="adm-field"><label>Nomor WhatsApp (awalan 62)</label><input type="text" id="id-wa" value="' + esc(s.whatsapp) + '"></div>' +
          '<div class="adm-field"><label>Email Resmi</label><input type="email" id="id-email" value="' + esc(s.email) + '"></div>' +
          '<div class="adm-field"><label>Jam Layanan</label><input type="text" id="id-hours" value="' + esc(s.serviceHours) + '"></div>' +
        '</div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>URL Facebook</label><input type="url" id="soc-fb" value="' + esc(soc.facebook) + '"></div>' +
          '<div class="adm-field"><label>URL Instagram</label><input type="url" id="soc-ig" value="' + esc(soc.instagram) + '"></div>' +
          '<div class="adm-field"><label>URL YouTube</label><input type="url" id="soc-yt" value="' + esc(soc.youtube) + '"></div>' +
          '<div class="adm-field"><label>URL TikTok</label><input type="url" id="soc-tt" value="' + esc(soc.tiktok) + '"></div>' +
          '<div class="adm-field"><label>URL WhatsApp</label><input type="url" id="soc-wa" value="' + esc(soc.whatsapp) + '"></div>' +
          '<div class="adm-field"><label>Teks Copyright Footer</label><input type="text" id="id-copy" value="' + esc(s.copyright) + '"></div>' +
        '</div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label><input type="checkbox" id="id-show-adm" ' + (s.showAdminLink !== false ? 'checked' : '') + '> Tampilkan tombol "Kelola Konten" di footer publik</label></div>' +
          '<div class="adm-field"><label>Login Admin Aktif</label><div style="padding:9px 12px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:0.82rem;color:#334155;">Menggunakan <strong>username &amp; password</strong> yang dikonfigurasi di <code>assets/js/admin.js</code>.</div><small>Catatan keamanan: karena situs statis berjalan di browser, jangan gunakan password akun pribadi Anda.</small></div>' +
        '</div>' +
        '<div class="adm-field"><label>URL CSV Google Sheets untuk Berita (Opsional)</label><input type="url" id="id-gsheet" value="' + esc(s.googleSheetsCsvUrl || '') + '" placeholder="https://docs.google.com/spreadsheets/.../pub?output=csv"><small>Kolom yang dikenali: judul, kategori, penulis, tanggal, utama (ya/tidak), gambar, ringkasan, isi, galeri (opsional, pisah koma/baris).</small></div>' +
        '<button type="submit" class="adm-btn adm-btn-primary">Simpan Perubahan Identitas</button>' +
      '</div></form>';

    bindImageUploaders(host);
    document.getElementById('form-identitas').addEventListener('submit', function (e) {
      e.preventDefault();
      s.name = document.getElementById('id-name').value.trim();
      s.shortSub = document.getElementById('id-sub').value.trim();
      s.fullName = document.getElementById('id-full').value.trim();
      s.accentColor = document.getElementById('id-color').value;
      s.tagline = document.getElementById('id-tagline').value.trim();
      s.logoLight = document.getElementById('id-logo-light').value.trim();
      s.logoDark = document.getElementById('id-logo-dark').value.trim();
      s.address = document.getElementById('id-addr').value.trim();
      s.phone = document.getElementById('id-phone').value.trim();
      s.whatsapp = document.getElementById('id-wa').value.trim();
      s.email = document.getElementById('id-email').value.trim();
      s.serviceHours = document.getElementById('id-hours').value.trim();
      s.copyright = document.getElementById('id-copy').value.trim();
      s.showAdminLink = document.getElementById('id-show-adm').checked;
      s.adminPin = s.adminPin || '';
      s.googleSheetsCsvUrl = document.getElementById('id-gsheet').value.trim();
      s.social = {
        facebook: document.getElementById('soc-fb').value.trim(),
        instagram: document.getElementById('soc-ig').value.trim(),
        youtube: document.getElementById('soc-yt').value.trim(),
        tiktok: document.getElementById('soc-tt').value.trim(),
        whatsapp: document.getElementById('soc-wa').value.trim()
      };
      persist('Identitas & tampilan berhasil disimpan!');
    });
  }

  /* ==================== TAB: HERO SLIDER ==================== */
  function renderHero(host) {
    setTitle('Kelola Hero Slider Beranda');
    var list = data.hero || [];
    host.innerHTML = '<div class="adm-panel">' +
      '<div class="adm-panel-head"><h2>Daftar Slide (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-hero">+ Tambah Slide</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Banner</th><th>Label</th><th>Judul</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (h, i) {
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(h.image)) + '" alt=""></td>' +
          '<td><span class="adm-pill">' + esc(h.badge) + '</span></td>' +
          '<td><strong>' + esc(h.title) + '</strong><br><small style="color:var(--adm-muted);">' + esc(h.ctaUrl) + '</small></td>' +
          '<td style="white-space:nowrap;">' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-h-up="' + i + '">&uarr;</button> ' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-h-dn="' + i + '">&darr;</button> ' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-h-edit="' + i + '">Edit</button> ' +
            '<button class="adm-btn adm-btn-danger adm-btn-sm" data-h-del="' + i + '">Hapus</button>' +
          '</td></tr>';
      }).join('') + '</tbody></table></div></div>';

    document.getElementById('btn-add-hero').onclick = function () { openHeroModal(null); };
    host.querySelectorAll('[data-h-edit]').forEach(function (b) { b.onclick = function () { openHeroModal(parseInt(b.dataset.hEdit, 10)); }; });
    host.querySelectorAll('[data-h-del]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Hapus slide ini?')) return;
        data.hero.splice(parseInt(b.dataset.hDel, 10), 1);
        persist('Slide dihapus.'); renderTab();
      };
    });
    host.querySelectorAll('[data-h-up]').forEach(function (b) {
      b.onclick = function () {
        var i = parseInt(b.dataset.hUp, 10);
        if (i <= 0) return;
        var tmp = data.hero[i - 1]; data.hero[i - 1] = data.hero[i]; data.hero[i] = tmp;
        persist('Urutan slide diperbarui.'); renderTab();
      };
    });
    host.querySelectorAll('[data-h-dn]').forEach(function (b) {
      b.onclick = function () {
        var i = parseInt(b.dataset.hDn, 10);
        if (i >= data.hero.length - 1) return;
        var tmp = data.hero[i + 1]; data.hero[i + 1] = data.hero[i]; data.hero[i] = tmp;
        persist('Urutan slide diperbarui.'); renderTab();
      };
    });
  }

  function openHeroModal(idx) {
    var it = idx !== null ? data.hero[idx] : { id: 'hero-' + Date.now(), badge: 'Berita Utama', title: '', summary: '', image: 'assets/img/hero-1.svg', ctaText: 'Selengkapnya', ctaUrl: 'berita/index.html' };
    openModal(idx !== null ? 'Edit Slide Hero' : 'Tambah Slide Hero',
      '<div class="adm-grid-2">' +
        '<div class="adm-field"><label>Badge / Label</label><input type="text" id="m-h-badge" value="' + esc(it.badge) + '"></div>' +
        '<div class="adm-field"><label>Teks Tombol</label><input type="text" id="m-h-cta" value="' + esc(it.ctaText) + '"></div>' +
      '</div>' +
      '<div class="adm-field"><label>Judul Utama</label><input type="text" id="m-h-title" value="' + esc(it.title) + '"></div>' +
      '<div class="adm-field"><label>Ringkasan</label><textarea id="m-h-sum" rows="2">' + esc(it.summary) + '</textarea></div>' +
      '<div class="adm-field"><label>URL Tujuan Tombol</label><input type="text" id="m-h-url" value="' + esc(it.ctaUrl) + '"><small>Contoh: berita/utama.html atau program/kesehatan.html</small></div>' +
      imagePickerField('m-h-img', 'Gambar Banner Hero', it.image, true),
      function () {
        var updated = {
          id: it.id,
          badge: document.getElementById('m-h-badge').value.trim(),
          title: document.getElementById('m-h-title').value.trim(),
          summary: document.getElementById('m-h-sum').value.trim(),
          ctaText: document.getElementById('m-h-cta').value.trim(),
          ctaUrl: document.getElementById('m-h-url').value.trim(),
          image: document.getElementById('m-h-img').value.trim()
        };
        if (!updated.title) { toast('Judul slide wajib diisi.'); return false; }
        if (idx !== null) data.hero[idx] = updated; else data.hero.push(updated);
        persist('Slide hero disimpan!'); renderTab(); return true;
      }
    );
  }

  /* ==================== TAB: BERITA (FULL CRUD) ==================== */
  var newsFilter = 'SEMUA';
  var newsSearch = '';

  function renderBerita(host) {
    setTitle('Kelola Berita (CRUD Lengkap)');
    var all = (data.berita || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var shown = all.filter(function (b) {
      var okCat = newsFilter === 'SEMUA' || b.category === newsFilter;
      var okQ = !newsSearch || (b.title + ' ' + b.author + ' ' + b.category).toLowerCase().indexOf(newsSearch.toLowerCase()) !== -1;
      return okCat && okQ;
    });
    var cats = ['SEMUA', 'Berita Utama', 'Kegiatan PKS', 'Berita Daerah', 'Berita Nasional', 'Opini'];

    host.innerHTML = '<div class="adm-panel">' +
      '<div class="adm-panel-head"><h2>Daftar Artikel Berita (' + shown.length + '/' + all.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-news">+ Tambah Berita</button></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">' +
        '<input type="text" id="nf-search" placeholder="Cari judul berita..." value="' + esc(newsSearch) + '" style="flex:1;min-width:200px;padding:8px 12px;border:1.5px solid #CBD5E1;border-radius:7px;">' +
        '<select id="nf-cat" style="padding:8px 12px;border:1.5px solid #CBD5E1;border-radius:7px;">' +
          cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === newsFilter ? ' selected' : '') + '>' + (c === 'SEMUA' ? 'Semua Kategori' : c) + '</option>'; }).join('') +
        '</select>' +
      '</div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Foto</th><th>Judul &amp; Tanggal</th><th>Kategori</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
      shown.map(function (b) {
        var idx = data.berita.findIndex(function (x) { return x.id === b.id; });
        var href = P.articleHref(b);
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(b.image)) + '" alt=""></td>' +
          '<td><strong>' + esc(b.title) + '</strong><br><small style="color:var(--adm-muted);">' + esc(P.formatDateID(b.date)) + ' • ' + esc(b.author) + (b.featured ? ' • ★ Utama' : '') + ((Array.isArray(b.gallery) && b.gallery.length) ? ' • 📷 ' + (b.gallery.length + (b.image ? 1 : 0)) + ' foto' : '') + '</small></td>' +
          '<td><span class="adm-pill">' + esc(b.category) + '</span></td>' +
          '<td><span class="adm-pill ' + (b.status === 'Draf' ? 'gray' : 'green') + '">' + esc(b.status || 'Publik') + '</span></td>' +
          '<td style="white-space:nowrap;">' +
            '<a class="adm-btn adm-btn-outline adm-btn-sm" href="' + href + '" target="_blank">Lihat</a> ' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-b-edit="' + idx + '">Edit</button> ' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-b-dup="' + idx + '">Duplikat</button> ' +
            '<button class="adm-btn adm-btn-danger adm-btn-sm" data-b-del="' + idx + '">Hapus</button>' +
          '</td></tr>';
      }).join('') +
      '</tbody></table></div></div>';

    document.getElementById('btn-add-news').onclick = function () { openBeritaModal(null); };
    document.getElementById('nf-search').oninput = function (e) { newsSearch = e.target.value; renderTab(); var inp = document.getElementById('nf-search'); if (inp) { inp.focus(); inp.setSelectionRange(newsSearch.length, newsSearch.length); } };
    document.getElementById('nf-cat').onchange = function (e) { newsFilter = e.target.value; renderTab(); };
    host.querySelectorAll('[data-b-edit]').forEach(function (btn) { btn.onclick = function () { openBeritaModal(parseInt(btn.dataset.bEdit, 10)); }; });
    host.querySelectorAll('[data-b-dup]').forEach(function (btn) {
      btn.onclick = function () {
        var orig = data.berita[parseInt(btn.dataset.bDup, 10)];
        var copy = JSON.parse(JSON.stringify(orig));
        copy.id = 'brt-' + Date.now();
        copy.slug = orig.slug + '-salinan-' + String(Date.now()).slice(-4);
        copy.hasStaticPage = false;
        copy.title = orig.title + ' (Salinan)';
        data.berita.unshift(copy);
        persist('Berita berhasil diduplikat.'); renderTab();
      };
    });
    host.querySelectorAll('[data-b-del]').forEach(function (btn) {
      btn.onclick = function () {
        if (!confirm('Yakin hapus berita ini?')) return;
        data.berita.splice(parseInt(btn.dataset.bDel, 10), 1);
        persist('Berita dihapus.'); renderTab();
      };
    });
  }

  function openBeritaModal(idx) {
    var it = idx !== null ? data.berita[idx] : {
      id: 'brt-' + Date.now(), slug: '', hasStaticPage: false, title: '', category: 'Berita Utama',
      author: 'Tim Redaksi DPW', date: new Date().toISOString().slice(0, 10), featured: false,
      status: 'Publik', image: 'assets/img/news-1.svg', imageCaption: '', gallery: [], excerpt: '', content: ['']
    };
    var cats = ['Berita Utama', 'Kegiatan PKS', 'Berita Daerah', 'Berita Nasional', 'Opini'];
    var contentText = Array.isArray(it.content) ? it.content.join('\n\n') : String(it.content || '');

    // Gabungkan foto utama + foto tambahan ke satu daftar editor yang rapi
    var photos = [];
    var seenSrc = {};
    if (it.image && String(it.image).trim()) {
      var mSrc = String(it.image).trim();
      seenSrc[mSrc] = true;
      photos.push({ src: mSrc, caption: it.imageCaption || '', isMain: true });
    }
    if (Array.isArray(it.gallery)) {
      it.gallery.forEach(function (g) {
        var src = typeof g === 'string' ? g.trim() : String((g && g.src) || '').trim();
        var cap = typeof g === 'string' ? '' : String((g && g.caption) || '').trim();
        if (!src || seenSrc[src]) return;
        seenSrc[src] = true;
        photos.push({ src: src, caption: cap, isMain: false });
      });
    }
    if (photos.length && !photos.some(function (p) { return p.isMain; })) {
      photos[0].isMain = true;
    }
    var isNewDefaultPlaceholder = (idx === null && photos.length === 1 && photos[0].src === 'assets/img/news-1.svg');
    var uploadingCount = 0;

    openModal(idx !== null ? 'Edit Berita' : 'Tambah Berita Baru',
      '<div class="adm-field"><label>Judul Berita</label><input type="text" id="m-b-title" value="' + esc(it.title) + '" placeholder="Tulis judul berita..."></div>' +
      '<div class="adm-grid-2">' +
        '<div class="adm-field"><label>Kategori</label><select id="m-b-cat">' + cats.map(function (c) { return '<option' + (c === it.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
        '<div class="adm-field"><label>Tanggal</label><input type="date" id="m-b-date" value="' + esc(it.date) + '"></div>' +
        '<div class="adm-field"><label>Penulis / Redaksi</label><input type="text" id="m-b-author" value="' + esc(it.author) + '"></div>' +
        '<div class="adm-field"><label>Status</label><select id="m-b-status"><option value="Publik"' + (it.status !== 'Draf' ? ' selected' : '') + '>Publik (Tampil)</option><option value="Draf"' + (it.status === 'Draf' ? ' selected' : '') + '>Draf (Sembunyi)</option></select></div>' +
      '</div>' +
      '<div class="adm-field"><label><input type="checkbox" id="m-b-feat" ' + (it.featured ? 'checked' : '') + '> Tampilkan sebagai Berita Pilihan / Utama di Beranda</label></div>' +
      '<div class="adm-field"><label>Ringkasan Singkat</label><textarea id="m-b-exc" rows="2" placeholder="Ringkasan yang tampil di kartu beranda dan daftar berita...">' + esc(it.excerpt) + '</textarea></div>' +
      '<div class="adm-field"><label>Isi Berita Lengkap</label><textarea id="m-b-body" rows="7" placeholder="Pisahkan antar paragraf dengan baris kosong. Awali ## untuk subjudul.">' + esc(contentText) + '</textarea></div>' +
      '<div class="adm-field">' +
        '<label>Foto Berita (Bisa Tambah Banyak Foto Sekaligus)</label>' +
        '<div class="adm-gal-drop" id="m-b-drop">' +
          '<div class="adm-gal-drop-top">' +
            '<span class="adm-gal-drop-title">&#128247; Pilih atau seret beberapa foto ke sini</span>' +
            '<input type="file" id="m-b-gal-file" accept="image/*" multiple style="font-size:0.8rem;">' +
          '</div>' +
          '<small style="margin:0;">Bisa memilih banyak file sekaligus (tahan <strong>Ctrl/Shift</strong> di PC atau pilih banyak di galeri HP). Foto otomatis dikompresi agar ringan. Foto bertanda <strong>&#9733; Utama</strong> dipakai sebagai thumbnail &amp; sampul berita.</small>' +
        '</div>' +
        '<div class="adm-gal-url-row">' +
          '<textarea id="m-b-gal-url" rows="1" placeholder="Atau tempel URL / path lokal (contoh: assets/img/berita/foto-1.jpg — bisa banyak baris sekaligus)"></textarea>' +
          '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" id="m-b-gal-add">+ Tambah URL</button>' +
        '</div>' +
        '<select id="m-b-preset" style="margin-top:8px;">' +
          '<option value="">— Atau tambahkan ilustrasi bawaan —</option>' +
          PRESET_IMAGES.map(function (im) { return '<option value="' + im + '">' + im.replace('assets/img/', '') + '</option>'; }).join('') +
        '</select>' +
        '<div class="adm-gal-meta" id="m-b-gal-meta"></div>' +
        '<div id="m-b-gal-warn"></div>' +
        '<div class="adm-gal-grid" id="m-b-gal-list"></div>' +
      '</div>',
      function () {
        if (uploadingCount > 0) {
          toast('Tunggu sebentar, ' + uploadingCount + ' foto masih diproses...');
          return false;
        }
        var title = document.getElementById('m-b-title').value.trim();
        if (!title) { toast('Judul berita wajib diisi.'); return false; }

        var clean = photos.map(function (p) {
          return { src: String(p.src || '').trim(), caption: String(p.caption || '').trim(), isMain: !!p.isMain };
        }).filter(function (p) { return p.src; });

        var mainObj = null;
        if (clean.length) {
          mainObj = clean.find(function (p) { return p.isMain; }) || clean[0];
        }
        var restGallery = clean.filter(function (p) { return p !== mainObj; }).map(function (p) {
          return { src: p.src, caption: p.caption };
        });

        var obj = {
          id: it.id,
          slug: it.hasStaticPage ? it.slug : P.slugify(title),
          hasStaticPage: !!it.hasStaticPage,
          title: title,
          category: document.getElementById('m-b-cat').value,
          date: document.getElementById('m-b-date').value,
          author: document.getElementById('m-b-author').value.trim() || 'Redaksi DPW',
          status: document.getElementById('m-b-status').value,
          featured: document.getElementById('m-b-feat').checked,
          excerpt: document.getElementById('m-b-exc').value.trim(),
          content: document.getElementById('m-b-body').value.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean),
          image: mainObj ? mainObj.src : 'assets/img/news-1.svg',
          imageCaption: mainObj ? mainObj.caption : '',
          gallery: restGallery
        };
        if (idx !== null) data.berita[idx] = obj; else data.berita.unshift(obj);
        persist(idx !== null ? 'Berita & foto berhasil diperbarui!' : 'Berita baru berhasil ditambahkan!');
        renderTab();
        return true;
      }
    );

    var listEl = document.getElementById('m-b-gal-list');
    var metaEl = document.getElementById('m-b-gal-meta');
    var warnEl = document.getElementById('m-b-gal-warn');
    var dropEl = document.getElementById('m-b-drop');
    var galFile = document.getElementById('m-b-gal-file');
    var galUrl = document.getElementById('m-b-gal-url');
    var galAdd = document.getElementById('m-b-gal-add');
    var presetSel = document.getElementById('m-b-preset');

    function estimateBytes(list) {
      var total = 0;
      list.forEach(function (p) {
        if (p.src && p.src.indexOf('data:') === 0) total += p.src.length;
      });
      return total;
    }

    function formatSize(bytes) {
      if (bytes < 1024) return bytes + ' B';
      if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
      return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    function addFilesBatch(fileList) {
      var files = Array.prototype.slice.call(fileList || []).filter(function (f) {
        return /^image\//i.test(f.type);
      });
      if (!files.length) {
        toast('Tidak ada file gambar yang valid.');
        return;
      }
      if (isNewDefaultPlaceholder && photos.length === 1 && photos[0].src === 'assets/img/news-1.svg') {
        photos = [];
        isNewDefaultPlaceholder = false;
      }
      uploadingCount += files.length;
      renderPhotoList();
      toast('Memproses ' + files.length + ' foto...');
      var added = 0;
      files.forEach(function (f) {
        readFileAsCompressedDataUrl(f, 1000, 0.75, function (url) {
          var makeMain = photos.length === 0 || !photos.some(function (p) { return p.isMain; });
          photos.push({ src: url, caption: '', isMain: makeMain });
          uploadingCount -= 1;
          added += 1;
          renderPhotoList();
          if (uploadingCount === 0) {
            toast(added + ' foto siap disimpan. Klik Simpan Perubahan.');
          }
        });
      });
    }

    function renderPhotoList() {
      if (metaEl) {
        var bytes = estimateBytes(photos);
        metaEl.innerHTML = '<span><strong>' + photos.length + ' foto</strong> terpasang' +
          (uploadingCount > 0 ? ' (memproses ' + uploadingCount + ' foto...)' : '') +
          '</span>' +
          (bytes > 0 ? '<span>Ukuran upload lokal: <strong>~' + formatSize(bytes) + '</strong></span>' : '<span>Path/URL eksternal (ringan)</span>');
      }
      if (warnEl) {
        var bytesWarn = estimateBytes(photos);
        if (bytesWarn > 2 * 1024 * 1024) {
          warnEl.innerHTML = '<div class="adm-storage-warn">Total foto upload lokal cukup besar (~' + formatSize(bytesWarn) + '). Karena <code>localStorage</code> browser terbatas (~5 MB), untuk banyak foto disarankan menyimpan file ke folder <code>assets/img/berita/</code> lalu tambahkan via kolom URL/path.</div>';
        } else {
          warnEl.innerHTML = '';
        }
      }
      if (!listEl) return;
      if (!photos.length) {
        listEl.innerHTML = '<small style="color:var(--adm-muted);grid-column:1/-1;">Belum ada foto. Pilih beberapa file gambar atau tambahkan URL/path di atas.</small>';
        return;
      }
      listEl.innerHTML = photos.map(function (p, i) {
        return '<div class="adm-gal-card' + (p.isMain ? ' is-main' : '') + '">' +
          '<div class="adm-gal-thumb-wrap">' +
            '<img src="' + esc(P.resolveUrl(p.src)) + '" alt="">' +
            '<span class="adm-gal-badge' + (p.isMain ? ' main' : '') + '">' + (p.isMain ? '&#9733; Utama' : 'Foto ' + (i + 1)) + '</span>' +
          '</div>' +
          '<input type="text" data-bg-cap="' + i + '" value="' + esc(p.caption || '') + '" placeholder="Keterangan foto (opsional)">' +
          '<div class="adm-gal-actions">' +
            '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-bg-up="' + i + '" title="Geser kiri">&larr;</button>' +
            '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm" data-bg-dn="' + i + '" title="Geser kanan">&rarr;</button>' +
            (p.isMain
              ? '<span class="adm-btn adm-btn-sm btn-grow" style="background:var(--adm-orange-soft);color:var(--adm-orange-dark);cursor:default;">Thumbnail</span>'
              : '<button type="button" class="adm-btn adm-btn-outline adm-btn-sm btn-grow" data-bg-main="' + i + '" title="Jadikan foto utama &amp; thumbnail">&#9733; Utama</button>') +
            '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-bg-del="' + i + '" title="Hapus foto">&times;</button>' +
          '</div>' +
        '</div>';
      }).join('');

      listEl.querySelectorAll('[data-bg-cap]').forEach(function (inp) {
        inp.oninput = function () {
          photos[parseInt(inp.dataset.bgCap, 10)].caption = inp.value;
        };
      });
      listEl.querySelectorAll('[data-bg-up]').forEach(function (b) {
        b.onclick = function () {
          var i = parseInt(b.dataset.bgUp, 10);
          if (i <= 0) return;
          var tmp = photos[i - 1]; photos[i - 1] = photos[i]; photos[i] = tmp;
          renderPhotoList();
        };
      });
      listEl.querySelectorAll('[data-bg-dn]').forEach(function (b) {
        b.onclick = function () {
          var i = parseInt(b.dataset.bgDn, 10);
          if (i >= photos.length - 1) return;
          var tmp = photos[i + 1]; photos[i + 1] = photos[i]; photos[i] = tmp;
          renderPhotoList();
        };
      });
      listEl.querySelectorAll('[data-bg-main]').forEach(function (b) {
        b.onclick = function () {
          var chosenIdx = parseInt(b.dataset.bgMain, 10);
          photos.forEach(function (p, pi) { p.isMain = (pi === chosenIdx); });
          isNewDefaultPlaceholder = false;
          renderPhotoList();
          toast('Foto utama / thumbnail diperbarui.');
        };
      });
      listEl.querySelectorAll('[data-bg-del]').forEach(function (b) {
        b.onclick = function () {
          var dIdx = parseInt(b.dataset.bgDel, 10);
          var wasMain = photos[dIdx] && photos[dIdx].isMain;
          photos.splice(dIdx, 1);
          if (wasMain && photos.length) photos[0].isMain = true;
          isNewDefaultPlaceholder = false;
          renderPhotoList();
        };
      });
    }

    if (galFile) {
      galFile.addEventListener('change', function () {
        if (galFile.files && galFile.files.length) addFilesBatch(galFile.files);
        galFile.value = '';
      });
    }

    if (dropEl) {
      ['dragenter', 'dragover'].forEach(function (evName) {
        dropEl.addEventListener(evName, function (e) {
          e.preventDefault(); e.stopPropagation();
          dropEl.classList.add('dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (evName) {
        dropEl.addEventListener(evName, function (e) {
          e.preventDefault(); e.stopPropagation();
          dropEl.classList.remove('dragover');
        });
      });
      dropEl.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          addFilesBatch(e.dataTransfer.files);
        }
      });
    }

    if (galAdd && galUrl) {
      galAdd.onclick = function () {
        var lines = galUrl.value.split(/[\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!lines.length) return;
        if (isNewDefaultPlaceholder && photos.length === 1 && photos[0].src === 'assets/img/news-1.svg') {
          photos = [];
          isNewDefaultPlaceholder = false;
        }
        lines.forEach(function (u) {
          var exists = photos.some(function (p) { return p.src === u; });
          if (!exists) {
            photos.push({ src: u, caption: '', isMain: photos.length === 0 });
          }
        });
        galUrl.value = '';
        renderPhotoList();
      };
    }

    if (presetSel) {
      presetSel.onchange = function () {
        if (!presetSel.value) return;
        var u = presetSel.value;
        presetSel.value = '';
        if (isNewDefaultPlaceholder && photos.length === 1 && photos[0].src === 'assets/img/news-1.svg') {
          photos = [];
          isNewDefaultPlaceholder = false;
        }
        if (!photos.some(function (p) { return p.src === u; })) {
          photos.push({ src: u, caption: '', isMain: photos.length === 0 });
          renderPhotoList();
        }
      };
    }

    renderPhotoList();
  }

  /* ==================== TAB: PROFIL, VISI MISI & SEJARAH ==================== */
  function renderProfil(host) {
    setTitle('Edit Profil, Sambutan, Visi Misi & Sejarah');
    var pr = data.profil;
    host.innerHTML = '<form id="form-profil">' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>Tentang &amp; Sambutan Ketua</h2><button type="submit" class="adm-btn adm-btn-primary">Simpan Profil</button></div>' +
        '<div class="adm-field"><label>Paragraf Tentang DPW</label><textarea id="pr-tentang" rows="3">' + esc(pr.tentang) + '</textarea></div>' +
        '<div class="adm-field"><label>Paragraf Lanjutan</label><textarea id="pr-tentang2" rows="2">' + esc(pr.tentangLanjutan) + '</textarea></div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Nama Ketua DPW</label><input type="text" id="pr-nama" value="' + esc(pr.sambutanNama) + '"></div>' +
          '<div class="adm-field"><label>Jabatan / Keterangan</label><input type="text" id="pr-jab" value="' + esc(pr.sambutanJabatan) + '"></div>' +
        '</div>' +
        imagePickerField('pr-foto', 'Foto Ketua DPW', pr.sambutanFoto, true) +
        '<div class="adm-field"><label>Kutipan Utama</label><textarea id="pr-quote" rows="2">' + esc(pr.sambutanKutipan) + '</textarea></div>' +
        '<div class="adm-field"><label>Isi Sambutan (pisahkan paragraf dengan baris kosong)</label><textarea id="pr-isi" rows="5">' + esc((pr.sambutanIsi || []).join('\n\n')) + '</textarea></div>' +
      '</div>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>Visi &amp; Misi</h2></div>' +
        '<div class="adm-field"><label>Visi</label><textarea id="pr-visi" rows="2">' + esc(pr.visi) + '</textarea></div>' +
        '<div class="adm-field"><label>Misi (1 poin per baris)</label><textarea id="pr-misi" rows="5">' + esc((pr.misi || []).join('\n')) + '</textarea></div>' +
        '<button type="submit" class="adm-btn adm-btn-primary">Simpan Perubahan Profil</button>' +
      '</div></form>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>Timeline Sejarah (' + (pr.sejarah || []).length + ')</h2><button class="adm-btn adm-btn-outline" id="btn-add-sej">+ Tambah Peristiwa</button></div>' +
        '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Tahun</th><th>Judul</th><th>Aksi</th></tr></thead><tbody>' +
        (pr.sejarah || []).map(function (s, i) {
          return '<tr><td><strong>' + esc(s.tahun) + '</strong></td><td>' + esc(s.judul) + '</td><td style="white-space:nowrap;">' +
            '<button class="adm-btn adm-btn-outline adm-btn-sm" data-sej-edit="' + i + '">Edit</button> ' +
            '<button class="adm-btn adm-btn-danger adm-btn-sm" data-sej-del="' + i + '">Hapus</button></td></tr>';
        }).join('') + '</tbody></table></div></div>';

    bindImageUploaders(host);
    document.getElementById('form-profil').addEventListener('submit', function (e) {
      e.preventDefault();
      pr.tentang = document.getElementById('pr-tentang').value.trim();
      pr.tentangLanjutan = document.getElementById('pr-tentang2').value.trim();
      pr.sambutanNama = document.getElementById('pr-nama').value.trim();
      pr.sambutanJabatan = document.getElementById('pr-jab').value.trim();
      pr.sambutanFoto = document.getElementById('pr-foto').value.trim();
      pr.sambutanKutipan = document.getElementById('pr-quote').value.trim();
      pr.sambutanIsi = document.getElementById('pr-isi').value.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      pr.visi = document.getElementById('pr-visi').value.trim();
      pr.misi = document.getElementById('pr-misi').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      persist('Profil, sambutan & visi misi berhasil disimpan!');
    });

    function openSejModal(i) {
      var it = i !== null ? pr.sejarah[i] : { tahun: '', judul: '', deskripsi: '' };
      openModal(i !== null ? 'Edit Timeline Sejarah' : 'Tambah Timeline Sejarah',
        '<div class="adm-field"><label>Tahun / Periode</label><input type="text" id="ms-t" value="' + esc(it.tahun) + '"></div>' +
        '<div class="adm-field"><label>Judul Peristiwa</label><input type="text" id="ms-j" value="' + esc(it.judul) + '"></div>' +
        '<div class="adm-field"><label>Deskripsi</label><textarea id="ms-d" rows="4">' + esc(it.deskripsi) + '</textarea></div>',
        function () {
          var o = { tahun: document.getElementById('ms-t').value.trim(), judul: document.getElementById('ms-j').value.trim(), deskripsi: document.getElementById('ms-d').value.trim() };
          if (!o.judul) return false;
          if (i !== null) pr.sejarah[i] = o; else pr.sejarah.push(o);
          persist('Timeline sejarah disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-sej').onclick = function () { openSejModal(null); };
    host.querySelectorAll('[data-sej-edit]').forEach(function (b) { b.onclick = function () { openSejModal(parseInt(b.dataset.sejEdit, 10)); }; });
    host.querySelectorAll('[data-sej-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus peristiwa ini?')) return; pr.sejarah.splice(parseInt(b.dataset.sejDel, 10), 1); persist('Peristiwa dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: PENGURUS ==================== */
  function renderPengurus(host) {
    setTitle('Struktur Kepengurusan DPW');
    var list = data.pengurus || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Pengurus Wilayah (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-pgr">+ Tambah Pengurus</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Foto</th><th>Nama</th><th>Jabatan / Bidang</th><th>Urutan</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (p, i) {
        return '<tr><td><img class="adm-thumb" style="width:48px;height:54px;" src="' + esc(P.resolveUrl(p.foto)) + '" alt=""></td>' +
          '<td><strong>' + esc(p.nama) + '</strong></td>' +
          '<td>' + esc(p.jabatan) + '<br><small style="color:var(--adm-muted);">' + esc(p.bidang) + ' (' + esc(p.periode) + ')</small></td>' +
          '<td>' + esc(p.urutan) + '</td>' +
          '<td style="white-space:nowrap;"><button class="adm-btn adm-btn-outline adm-btn-sm" data-p-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-p-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openPgr(i) {
      var it = i !== null ? list[i] : { id: 'pgr-' + Date.now(), nama: '', jabatan: '', bidang: '', periode: '2025–2030', foto: 'assets/img/avatar-pengurus.svg', urutan: list.length + 1 };
      openModal(i !== null ? 'Edit Pengurus' : 'Tambah Pengurus',
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Nama Lengkap</label><input type="text" id="mp-n" value="' + esc(it.nama) + '"></div>' +
          '<div class="adm-field"><label>Jabatan</label><input type="text" id="mp-j" value="' + esc(it.jabatan) + '"></div>' +
          '<div class="adm-field"><label>Bidang / Divisi</label><input type="text" id="mp-b" value="' + esc(it.bidang) + '"></div>' +
          '<div class="adm-field"><label>Periode</label><input type="text" id="mp-per" value="' + esc(it.periode) + '"></div>' +
          '<div class="adm-field"><label>Urutan Tampil</label><input type="number" id="mp-u" value="' + esc(it.urutan) + '"></div>' +
        '</div>' + imagePickerField('mp-f', 'Foto Pengurus', it.foto, true),
        function () {
          var o = { id: it.id, nama: document.getElementById('mp-n').value.trim(), jabatan: document.getElementById('mp-j').value.trim(), bidang: document.getElementById('mp-b').value.trim(), periode: document.getElementById('mp-per').value.trim(), urutan: parseInt(document.getElementById('mp-u').value, 10) || 1, foto: document.getElementById('mp-f').value.trim() };
          if (!o.nama) return false;
          if (i !== null) list[i] = o; else list.push(o);
          persist('Data pengurus disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-pgr').onclick = function () { openPgr(null); };
    host.querySelectorAll('[data-p-edit]').forEach(function (b) { b.onclick = function () { openPgr(parseInt(b.dataset.pEdit, 10)); }; });
    host.querySelectorAll('[data-p-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus pengurus ini?')) return; list.splice(parseInt(b.dataset.pDel, 10), 1); persist('Pengurus dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: FRAKSI DPRD ==================== */
  function renderFraksi(host) {
    setTitle('Fraksi PKS DPRD Provinsi');
    var list = data.fraksi || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Anggota Fraksi (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-frk">+ Tambah Anggota</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Foto</th><th>Nama</th><th>Jabatan / Komisi</th><th>Dapil</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (f, i) {
        return '<tr><td><img class="adm-thumb" style="width:48px;height:54px;" src="' + esc(P.resolveUrl(f.foto)) + '" alt=""></td>' +
          '<td><strong>' + esc(f.nama) + '</strong></td><td>' + esc(f.jabatan) + ' • ' + esc(f.komisi) + '</td><td>' + esc(f.dapil) + '</td>' +
          '<td style="white-space:nowrap;"><button class="adm-btn adm-btn-outline adm-btn-sm" data-f-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-f-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openFrk(i) {
      var it = i !== null ? list[i] : { id: 'frk-' + Date.now(), nama: '', jabatan: 'Anggota Fraksi PKS', komisi: 'Komisi I', dapil: '', foto: 'assets/img/avatar-fraksi.svg' };
      openModal(i !== null ? 'Edit Anggota Fraksi' : 'Tambah Anggota Fraksi',
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Nama Lengkap</label><input type="text" id="mf-n" value="' + esc(it.nama) + '"></div>' +
          '<div class="adm-field"><label>Jabatan Fraksi</label><input type="text" id="mf-j" value="' + esc(it.jabatan) + '"></div>' +
          '<div class="adm-field"><label>Komisi</label><input type="text" id="mf-k" value="' + esc(it.komisi) + '"></div>' +
          '<div class="adm-field"><label>Daerah Pemilihan (Dapil)</label><input type="text" id="mf-d" value="' + esc(it.dapil) + '"></div>' +
        '</div>' + imagePickerField('mf-f', 'Foto Anggota', it.foto, true),
        function () {
          var o = { id: it.id, nama: document.getElementById('mf-n').value.trim(), jabatan: document.getElementById('mf-j').value.trim(), komisi: document.getElementById('mf-k').value.trim(), dapil: document.getElementById('mf-d').value.trim(), foto: document.getElementById('mf-f').value.trim() };
          if (!o.nama) return false;
          if (i !== null) list[i] = o; else list.push(o);
          persist('Anggota fraksi disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-frk').onclick = function () { openFrk(null); };
    host.querySelectorAll('[data-f-edit]').forEach(function (b) { b.onclick = function () { openFrk(parseInt(b.dataset.fEdit, 10)); }; });
    host.querySelectorAll('[data-f-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus anggota ini?')) return; list.splice(parseInt(b.dataset.fDel, 10), 1); persist('Anggota dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: 6 DPD KABUPATEN ==================== */
  function renderDpd(host) {
    setTitle('Kelola DPD PKS Kabupaten Se-Sulawesi Barat');
    var list = data.dpd || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Direktori DPD (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-dpd">+ Tambah DPD</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Banner</th><th>Nama DPD</th><th>Ketua &amp; Kontak</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (d, i) {
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(d.image)) + '" alt=""></td>' +
          '<td><strong>' + esc(d.nama) + '</strong><br><small>' + esc(d.dpc) + '</small></td>' +
          '<td>' + esc(d.ketua) + '<br><small style="color:var(--adm-muted);">' + esc(d.telepon) + '</small></td>' +
          '<td style="white-space:nowrap;"><a class="adm-btn adm-btn-outline adm-btn-sm" href="profil/dpd-detail.html?id=' + encodeURIComponent(d.id) + '" target="_blank">Lihat</a> <button class="adm-btn adm-btn-outline adm-btn-sm" data-d-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-d-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openDpd(i) {
      var it = i !== null ? list[i] : { id: 'dpd-' + Date.now(), nama: '', kabupaten: '', ketua: '', sekretaris: '', alamat: '', telepon: '', email: '', dpc: '', image: 'assets/img/dpd-mamuju.svg', profil: '' };
      openModal(i !== null ? 'Edit ' + it.nama : 'Tambah DPD',
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Nama Resmi DPD</label><input type="text" id="md-n" value="' + esc(it.nama) + '"></div>' +
          '<div class="adm-field"><label>Nama Kabupaten</label><input type="text" id="md-kab" value="' + esc(it.kabupaten) + '"></div>' +
          '<div class="adm-field"><label>Ketua DPD</label><input type="text" id="md-k" value="' + esc(it.ketua) + '"></div>' +
          '<div class="adm-field"><label>Sekretaris DPD</label><input type="text" id="md-s" value="' + esc(it.sekretaris) + '"></div>' +
          '<div class="adm-field"><label>Telepon / WA</label><input type="text" id="md-t" value="' + esc(it.telepon) + '"></div>' +
          '<div class="adm-field"><label>Email</label><input type="email" id="md-e" value="' + esc(it.email) + '"></div>' +
          '<div class="adm-field"><label>Jumlah DPC / Kecamatan</label><input type="text" id="md-dpc" value="' + esc(it.dpc) + '"></div>' +
        '</div>' +
        '<div class="adm-field"><label>Alamat Kantor</label><input type="text" id="md-a" value="' + esc(it.alamat) + '"></div>' +
        '<div class="adm-field"><label>Profil Singkat</label><textarea id="md-p" rows="3">' + esc(it.profil) + '</textarea></div>' +
        imagePickerField('md-img', 'Foto Banner DPD', it.image, true),
        function () {
          var o = {
            id: i !== null ? it.id : P.slugify(document.getElementById('md-kab').value || document.getElementById('md-n').value),
            nama: document.getElementById('md-n').value.trim(),
            kabupaten: document.getElementById('md-kab').value.trim(),
            ketua: document.getElementById('md-k').value.trim(),
            sekretaris: document.getElementById('md-s').value.trim(),
            alamat: document.getElementById('md-a').value.trim(),
            telepon: document.getElementById('md-t').value.trim(),
            email: document.getElementById('md-e').value.trim(),
            dpc: document.getElementById('md-dpc').value.trim(),
            profil: document.getElementById('md-p').value.trim(),
            image: document.getElementById('md-img').value.trim()
          };
          if (!o.nama) return false;
          if (i !== null) list[i] = o; else list.push(o);
          persist('Data DPD berhasil disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-dpd').onclick = function () { openDpd(null); };
    host.querySelectorAll('[data-d-edit]').forEach(function (b) { b.onclick = function () { openDpd(parseInt(b.dataset.dEdit, 10)); }; });
    host.querySelectorAll('[data-d-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus DPD ini?')) return; list.splice(parseInt(b.dataset.dDel, 10), 1); persist('DPD dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: PROGRAM ==================== */
  function renderProgram(host) {
    setTitle('Kelola Program Unggulan');
    var list = data.program || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Daftar Program (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-prog">+ Tambah Program</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Gambar</th><th>Kategori</th><th>Judul Program</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (p, i) {
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(p.image)) + '" alt=""></td>' +
          '<td><span class="adm-pill green">' + esc(p.kategori) + '</span></td>' +
          '<td><strong>' + esc(p.judul) + '</strong></td>' +
          '<td style="white-space:nowrap;"><a class="adm-btn adm-btn-outline adm-btn-sm" href="' + P.programHref(p) + '" target="_blank">Lihat</a> <button class="adm-btn adm-btn-outline adm-btn-sm" data-pr-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-pr-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openPr(i) {
      var it = i !== null ? list[i] : { id: 'prog-' + Date.now(), slug: '', hasStaticPage: false, kategori: '', judul: '', ringkasan: '', image: 'assets/img/prog-1.svg', deskripsi: [''], kegiatan: [] };
      openModal(i !== null ? 'Edit Program' : 'Tambah Program',
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Kategori Program</label><input type="text" id="mpr-k" value="' + esc(it.kategori) + '"></div>' +
          '<div class="adm-field"><label>Judul Program</label><input type="text" id="mpr-j" value="' + esc(it.judul) + '"></div>' +
        '</div>' +
        '<div class="adm-field"><label>Ringkasan Kartu</label><textarea id="mpr-r" rows="2">' + esc(it.ringkasan) + '</textarea></div>' +
        '<div class="adm-field"><label>Deskripsi Lengkap (pisahkan paragraf dengan baris kosong)</label><textarea id="mpr-d" rows="4">' + esc((it.deskripsi || []).join('\n\n')) + '</textarea></div>' +
        '<div class="adm-field"><label>Bentuk Kegiatan (1 baris per poin)</label><textarea id="mpr-kg" rows="3">' + esc((it.kegiatan || []).join('\n')) + '</textarea></div>' +
        imagePickerField('mpr-img', 'Gambar Program', it.image, true),
        function () {
          var kat = document.getElementById('mpr-k').value.trim();
          var jdl = document.getElementById('mpr-j').value.trim();
          if (!kat || !jdl) return false;
          var o = {
            id: it.id, slug: it.hasStaticPage ? it.slug : P.slugify(kat), hasStaticPage: !!it.hasStaticPage,
            kategori: kat, judul: jdl, ringkasan: document.getElementById('mpr-r').value.trim(),
            deskripsi: document.getElementById('mpr-d').value.split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean),
            kegiatan: document.getElementById('mpr-kg').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
            image: document.getElementById('mpr-img').value.trim()
          };
          if (i !== null) list[i] = o; else list.push(o);
          persist('Program berhasil disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-prog').onclick = function () { openPr(null); };
    host.querySelectorAll('[data-pr-edit]').forEach(function (b) { b.onclick = function () { openPr(parseInt(b.dataset.prEdit, 10)); }; });
    host.querySelectorAll('[data-pr-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus program ini?')) return; list.splice(parseInt(b.dataset.prDel, 10), 1); persist('Program dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: GALERI FOTO / ALBUM ==================== */
  function renderGaleri(host) {
    setTitle('Kelola Galeri Foto & Album');
    var list = data.galeri || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Daftar Album Foto (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-alb">+ Tambah Album</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Sampul</th><th>Judul Album</th><th>Kategori &amp; Foto</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (a, i) {
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(a.cover)) + '" alt=""></td>' +
          '<td><strong>' + esc(a.judul) + '</strong><br><small>' + esc(P.formatDateID(a.tanggal)) + '</small></td>' +
          '<td><span class="adm-pill">' + esc(a.kategori) + '</span> ' + (a.fotos ? a.fotos.length : 0) + ' foto</td>' +
          '<td style="white-space:nowrap;"><a class="adm-btn adm-btn-outline adm-btn-sm" href="galeri/album.html?id=' + encodeURIComponent(a.id) + '" target="_blank">Lihat</a> <button class="adm-btn adm-btn-outline adm-btn-sm" data-g-edit="' + i + '">Edit Album</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-g-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openAlb(i) {
      var it = i !== null ? list[i] : { id: 'alb-' + Date.now(), judul: '', kategori: 'Kegiatan Organisasi', tanggal: new Date().toISOString().slice(0, 10), cover: 'assets/img/hero-1.svg', deskripsi: '', fotos: [] };
      var fotosStr = (it.fotos || []).map(function (f) { return f.src + ' | ' + (f.caption || ''); }).join('\n');
      openModal(i !== null ? 'Edit Album Foto' : 'Tambah Album Foto',
        '<div class="adm-field"><label>Judul Album</label><input type="text" id="mg-j" value="' + esc(it.judul) + '"></div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Kategori</label><input type="text" id="mg-k" value="' + esc(it.kategori) + '"></div>' +
          '<div class="adm-field"><label>Tanggal</label><input type="date" id="mg-t" value="' + esc(it.tanggal) + '"></div>' +
        '</div>' +
        '<div class="adm-field"><label>Deskripsi Singkat</label><textarea id="mg-d" rows="2">' + esc(it.deskripsi) + '</textarea></div>' +
        imagePickerField('mg-c', 'Foto Sampul Album', it.cover, true) +
        '<div class="adm-field"><label>Daftar Foto dalam Album (format per baris: <code>path/atau/url | Keterangan foto</code>)</label><textarea id="mg-fs" rows="5">' + esc(fotosStr) + '</textarea>' +
          '<div style="margin-top:6px;"><small>Atau unggah foto tambahan langsung ke album:</small><input type="file" id="mg-add-file" accept="image/*" style="font-size:0.78rem;margin-top:4px;"></div>' +
        '</div>',
        function () {
          var j = document.getElementById('mg-j').value.trim();
          if (!j) return false;
          var fotos = document.getElementById('mg-fs').value.split('\n').map(function (ln) {
            var p = ln.split('|');
            var src = (p[0] || '').trim();
            if (!src) return null;
            return { src: src, caption: (p.slice(1).join('|') || '').trim() };
          }).filter(Boolean);
          var o = { id: it.id, judul: j, kategori: document.getElementById('mg-k').value.trim(), tanggal: document.getElementById('mg-t').value, cover: document.getElementById('mg-c').value.trim(), deskripsi: document.getElementById('mg-d').value.trim(), fotos: fotos };
          if (i !== null) list[i] = o; else list.unshift(o);
          persist('Album galeri disimpan!'); renderTab(); return true;
        }
      );
      var af = document.getElementById('mg-add-file');
      if (af) af.addEventListener('change', function () {
        var f = af.files && af.files[0]; if (!f) return;
        readFileAsCompressedDataUrl(f, 1100, 0.8, function (url) {
          var ta = document.getElementById('mg-fs');
          ta.value = (ta.value ? ta.value + '\n' : '') + url + ' | ' + f.name.replace(/\.[^.]+$/, '');
          toast('Foto ditambahkan ke daftar album. Klik Simpan.');
        });
      });
    }
    document.getElementById('btn-add-alb').onclick = function () { openAlb(null); };
    host.querySelectorAll('[data-g-edit]').forEach(function (b) { b.onclick = function () { openAlb(parseInt(b.dataset.gEdit, 10)); }; });
    host.querySelectorAll('[data-g-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus album ini?')) return; list.splice(parseInt(b.dataset.gDel, 10), 1); persist('Album dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: VIDEO / PKS TV ==================== */
  function renderVideo(host) {
    setTitle('Kelola Galeri Video / PKS TV');
    var list = data.video || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Daftar Video (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-vid">+ Tambah Video</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Thumb</th><th>Judul &amp; Kategori</th><th>YouTube</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (v, i) {
        return '<tr><td><img class="adm-thumb" src="' + esc(P.resolveUrl(v.thumbnail)) + '" alt=""></td>' +
          '<td><strong>' + esc(v.judul) + '</strong><br><small>' + esc(v.kategori) + ' • ' + esc(P.formatDateID(v.tanggal)) + '</small></td>' +
          '<td><span class="adm-pill ' + (v.youtubeUrl ? 'green' : 'gray') + '">' + (v.youtubeUrl ? 'Tersambung' : 'Kosong') + '</span></td>' +
          '<td style="white-space:nowrap;"><button class="adm-btn adm-btn-outline adm-btn-sm" data-v-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-v-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openVid(i) {
      var it = i !== null ? list[i] : { id: 'vid-' + Date.now(), judul: '', kategori: 'PKS TV Sulbar', tanggal: new Date().toISOString().slice(0, 10), deskripsi: '', youtubeUrl: '', thumbnail: 'assets/img/hero-1.svg' };
      openModal(i !== null ? 'Edit Video' : 'Tambah Video',
        '<div class="adm-field"><label>Judul Video</label><input type="text" id="mv-j" value="' + esc(it.judul) + '"></div>' +
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Kategori</label><input type="text" id="mv-k" value="' + esc(it.kategori) + '"></div>' +
          '<div class="adm-field"><label>Tanggal</label><input type="date" id="mv-t" value="' + esc(it.tanggal) + '"></div>' +
        '</div>' +
        '<div class="adm-field"><label>URL YouTube</label><input type="url" id="mv-yt" value="' + esc(it.youtubeUrl) + '" placeholder="https://www.youtube.com/watch?v=..."><small>Otomatis mengekstrak video ID untuk embed pemutar di halaman PKS TV.</small></div>' +
        '<div class="adm-field"><label>Deskripsi</label><textarea id="mv-d" rows="2">' + esc(it.deskripsi) + '</textarea></div>' +
        imagePickerField('mv-th', 'Thumbnail Video', it.thumbnail, true),
        function () {
          var j = document.getElementById('mv-j').value.trim();
          if (!j) return false;
          var yt = document.getElementById('mv-yt').value.trim();
          var th = document.getElementById('mv-th').value.trim();
          var o = { id: it.id, judul: j, kategori: document.getElementById('mv-k').value.trim(), tanggal: document.getElementById('mv-t').value, deskripsi: document.getElementById('mv-d').value.trim(), youtubeUrl: yt, thumbnail: th || 'assets/img/hero-1.svg' };
          if (i !== null) list[i] = o; else list.unshift(o);
          persist('Video berhasil disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-vid').onclick = function () { openVid(null); };
    host.querySelectorAll('[data-v-edit]').forEach(function (b) { b.onclick = function () { openVid(parseInt(b.dataset.vEdit, 10)); }; });
    host.querySelectorAll('[data-v-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus video ini?')) return; list.splice(parseInt(b.dataset.vDel, 10), 1); persist('Video dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: PUBLIKASI ==================== */
  function renderPublikasi(host) {
    setTitle('Kelola Publikasi (Artikel, Dokumen, Siaran Pers)');
    var list = data.publikasi || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Daftar Publikasi (' + list.length + ')</h2><button class="adm-btn adm-btn-primary" id="btn-add-pub">+ Tambah Publikasi</button></div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Jenis</th><th>Judul &amp; Nomor</th><th>Tanggal</th><th>Aksi</th></tr></thead><tbody>' +
      list.map(function (p, i) {
        return '<tr><td><span class="adm-pill">' + esc(p.kategori) + '</span></td>' +
          '<td><strong>' + esc(p.judul) + '</strong><br><small style="color:var(--adm-muted);">' + esc(p.nomor) + '</small></td>' +
          '<td>' + esc(P.formatDateID(p.tanggal)) + '</td>' +
          '<td style="white-space:nowrap;"><button class="adm-btn adm-btn-outline adm-btn-sm" data-pb-edit="' + i + '">Edit</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-pb-del="' + i + '">Hapus</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';

    function openPub(i) {
      var it = i !== null ? list[i] : { id: 'pub-' + Date.now(), kategori: 'Siaran Pers', nomor: '', tanggal: new Date().toISOString().slice(0, 10), judul: '', ringkasan: '', url: '#' };
      openModal(i !== null ? 'Edit Publikasi' : 'Tambah Publikasi',
        '<div class="adm-grid-2">' +
          '<div class="adm-field"><label>Kategori</label><select id="mpb-k">' + ['Artikel', 'Dokumen', 'Siaran Pers'].map(function (c) { return '<option' + (c === it.kategori ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
          '<div class="adm-field"><label>Tanggal</label><input type="date" id="mpb-t" value="' + esc(it.tanggal) + '"></div>' +
        '</div>' +
        '<div class="adm-field"><label>Nomor / Kode Dokumen</label><input type="text" id="mpb-n" value="' + esc(it.nomor) + '"></div>' +
        '<div class="adm-field"><label>Judul</label><input type="text" id="mpb-j" value="' + esc(it.judul) + '"></div>' +
        '<div class="adm-field"><label>Ringkasan</label><textarea id="mpb-r" rows="2">' + esc(it.ringkasan) + '</textarea></div>' +
        '<div class="adm-field"><label>Tautan File / Artikel (Google Drive PDF atau path halaman)</label><input type="text" id="mpb-u" value="' + esc(it.url) + '"></div>',
        function () {
          var j = document.getElementById('mpb-j').value.trim(); if (!j) return false;
          var o = { id: it.id, kategori: document.getElementById('mpb-k').value, tanggal: document.getElementById('mpb-t').value, nomor: document.getElementById('mpb-n').value.trim(), judul: j, ringkasan: document.getElementById('mpb-r').value.trim(), url: document.getElementById('mpb-u').value.trim() || '#' };
          if (i !== null) list[i] = o; else list.unshift(o);
          persist('Publikasi disimpan!'); renderTab(); return true;
        }
      );
    }
    document.getElementById('btn-add-pub').onclick = function () { openPub(null); };
    host.querySelectorAll('[data-pb-edit]').forEach(function (b) { b.onclick = function () { openPub(parseInt(b.dataset.pbEdit, 10)); }; });
    host.querySelectorAll('[data-pb-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus publikasi ini?')) return; list.splice(parseInt(b.dataset.pbDel, 10), 1); persist('Publikasi dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: PESAN ASPIRASI ==================== */
  function renderPesan(host) {
    setTitle('Kotak Masuk Pesan & Aspirasi');
    var list = data.pesanKontak || [];
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>Pesan Masuk (' + list.length + ')</h2><button class="adm-btn adm-btn-outline" id="btn-exp-csv">Ekspor CSV</button></div>' +
      (list.length ? '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Tanggal</th><th>Pengirim</th><th>Subjek &amp; Pesan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        list.map(function (m, i) {
          return '<tr><td style="white-space:nowrap;">' + esc(m.tanggal) + '</td>' +
            '<td><strong>' + esc(m.nama) + '</strong><br><small>' + esc(m.kabupaten) + ' • ' + esc(m.email) + '</small></td>' +
            '<td><strong>' + esc(m.subjek) + '</strong><br>' + esc(m.pesan) + '</td>' +
            '<td><span class="adm-pill ' + (m.status === 'Baru' ? '' : 'green') + '">' + esc(m.status) + '</span></td>' +
            '<td style="white-space:nowrap;"><button class="adm-btn adm-btn-outline adm-btn-sm" data-ms-ok="' + i + '">Tandai Dibaca</button> <button class="adm-btn adm-btn-danger adm-btn-sm" data-ms-del="' + i + '">Hapus</button></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p style="color:var(--adm-muted);">Belum ada pesan yang dikirim melalui halaman Kontak.</p>') + '</div>';

    document.getElementById('btn-exp-csv').onclick = function () {
      var rows = [['Tanggal', 'Nama', 'Email', 'Kabupaten', 'Subjek', 'Pesan', 'Status']];
      list.forEach(function (m) { rows.push([m.tanggal, m.nama, m.email, m.kabupaten, m.subjek, m.pesan, m.status]); });
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
      downloadFile('pesan-aspirasi-pks-sulbar.csv', csv, 'text/csv;charset=utf-8');
    };
    host.querySelectorAll('[data-ms-ok]').forEach(function (b) { b.onclick = function () { list[parseInt(b.dataset.msOk, 10)].status = 'Dibaca'; persist('Ditandai dibaca.'); renderTab(); }; });
    host.querySelectorAll('[data-ms-del]').forEach(function (b) { b.onclick = function () { if (!confirm('Hapus pesan ini?')) return; list.splice(parseInt(b.dataset.msDel, 10), 1); persist('Pesan dihapus.'); renderTab(); }; });
  }

  /* ==================== TAB: EKSPOR & BACKUP ==================== */
  function renderBackup(host) {
    setTitle('Ekspor Permanen, Backup & Reset');
    host.innerHTML = '<div class="adm-panel"><div class="adm-panel-head"><h2>1. Publikasi Permanen ke Seluruh Perangkat</h2></div>' +
      '<p style="margin:0 0 14px;color:#334155;">Setelah selesai mengedit berita, foto, logo, pengurus, atau program di dashboard ini, klik tombol di bawah untuk mengunduh file <strong><code>data.js</code></strong> terbaru. Ganti (timpa) file <code>assets/js/data.js</code> di folder website/hosting Anda agar seluruh perubahan tampil permanen bagi semua pengunjung. Jika berita memiliki banyak foto resolusi tinggi, simpan file JPG/WebP terkompresi di folder <code>assets/img/berita/</code> lalu tambahkan lewat kolom URL/path agar ukuran <code>data.js</code> tetap ringan.</p>' +
      '<button class="adm-btn adm-btn-green" id="bk-exp-js">Unduh data.js Terbaru</button></div>' +
      '<div class="adm-panel"><div class="adm-panel-head"><h2>2. Backup &amp; Pulihkan Data (JSON)</h2></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
          '<button class="adm-btn adm-btn-primary" id="bk-exp-json">Unduh Backup JSON</button>' +
          '<label class="adm-btn adm-btn-outline" style="cursor:pointer;">Impor File JSON <input type="file" id="bk-imp-json" accept="application/json" style="display:none;"></label>' +
        '</div>' +
      '</div>' +
      '<div class="adm-panel" style="border-color:#FECACA;"><div class="adm-panel-head"><h2>3. Kembalikan ke Data Bawaan</h2></div>' +
        '<p style="margin:0 0 12px;color:#475569;">Menghapus seluruh perubahan lokal di browser ini dan memuat ulang isi awal dari <code>assets/js/data.js</code>.</p>' +
        '<button class="adm-btn adm-btn-danger" id="bk-reset">Reset ke Data Bawaan</button></div>';

    document.getElementById('bk-exp-js').onclick = exportDataJs;
    document.getElementById('bk-exp-json').onclick = exportJson;
    document.getElementById('bk-imp-json').onchange = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function (ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          if (!parsed || !parsed.site || !parsed.berita) throw new Error('Struktur JSON tidak valid.');
          data = parsed;
          persist('Backup JSON berhasil dipulihkan!');
          renderTab();
        } catch (err) {
          toast('Gagal membaca JSON: ' + err.message);
        }
      };
      rd.readAsText(f);
    };
    document.getElementById('bk-reset').onclick = function () {
      if (!confirm('Reset semua perubahan lokal di browser ini?')) return;
      P.resetData();
      data = P.loadData();
      renderSidebar();
      renderTab();
      toast('Data dikembalikan ke bawaan data.js.');
    };
  }

  function initAdmin() {
    var gate = document.getElementById('adm-pin-gate');
    var app = document.getElementById('adm-shell');
    var form = document.getElementById('adm-pin-form');
    var err = document.getElementById('adm-pin-err');

    if (sessionStorage.getItem('pks_adm_unlocked') !== '1') {
      if (gate) gate.style.display = 'flex';
      if (app) app.style.display = 'none';
      if (form) {
        form.onsubmit = function (e) {
          e.preventDefault();
          var u = ((document.getElementById('adm-user-input') || {}).value || '').trim();
          var p = (document.getElementById('adm-pin-input') || {}).value || '';
          if (u === AUTH_USER && p === AUTH_PASS) {
            sessionStorage.setItem('pks_adm_unlocked', '1');
            if (err) err.textContent = '';
            if (gate) gate.style.display = 'none';
            if (app) app.style.display = 'grid';
            boot();
          } else {
            if (err) err.textContent = 'Username atau password salah.';
          }
        };
      }
      return;
    }

    if (gate) gate.style.display = 'none';
    if (app) app.style.display = 'grid';
    boot();
  }

  function boot() {
    var logo = document.getElementById('adm-logo-img');
    if (logo) logo.src = P.resolveUrl((data.site && data.site.logoDark) || 'assets/img/logo-pks-dark.png');
    renderSidebar();
    renderTab();
    document.getElementById('adm-btn-expjs-top').onclick = exportDataJs;
    document.getElementById('adm-modal-close').onclick = closeModal;
    document.getElementById('adm-modal-cancel').onclick = closeModal;
    document.getElementById('adm-modal-save').onclick = function () {
      if (typeof editingCtx === 'function' && editingCtx() !== false) closeModal();
    };
    document.getElementById('adm-mob-btn').onclick = function () {
      document.getElementById('adm-sidebar').classList.toggle('open');
    };
    var logoutBtn = document.getElementById('adm-btn-logout');
    if (logoutBtn) {
      logoutBtn.onclick = function () {
        sessionStorage.removeItem('pks_adm_unlocked');
        location.reload();
      };
    }
  }

  document.addEventListener('DOMContentLoaded', initAdmin);
})();
