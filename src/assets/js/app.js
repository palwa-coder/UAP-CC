(function () {
  'use strict';

  var KEY = 'noteku.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var now = function () { return Date.now(); };
  var uid = function () { return 'n' + now().toString(36) + Math.random().toString(36).slice(2, 7); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var COLORS = {
    default: 'var(--ink-3)',
    green: 'var(--green-500)',
    amber: 'var(--amber)',
    blue: 'var(--blue)',
    violet: 'var(--violet)',
    rose: 'var(--rose)'
  };
  var COLOR_LABEL = { default: 'Netral', green: 'Hijau', amber: 'Kuning', blue: 'Biru', violet: 'Ungu', rose: 'Merah muda' };
  var VIEW_TITLE = { all: 'Semua catatan', pinned: 'Tersemat', archive: 'Arsip', trash: 'Sampah' };
  var SORT_LABEL = { updated: 'terbaru diubah', created: 'terbaru dibuat', oldest: 'paling lama', az: 'judul A–Z', za: 'judul Z–A', manual: 'urutan manual' };

  var dtShort = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  var dtFull = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  var notes = [];
  var savedViews = [];
  var prefs = { theme: 'light', layout: 'grid', density: 'cozy', font: 'sans', size: 15, preview: false, sort: 'updated' };
  var ui = { view: 'all', query: '', tags: [], selected: new Set(), openId: null, mode: 'write', lastIndex: -1 };
  var undoStack = [];
  var dragId = null;
  var dropTarget = null;
  var saveTimer = null;
  var listTimer = null;
  var modalFinish = null;

  var el = {};
  ['app', 'sidebar', 'scrim', 'openSidebar', 'closeSidebar', 'newNote', 'nav', 'savedViews', 'saveView',
    'tagList', 'clearTags', 'densitySeg', 'fontSel', 'sizeRange', 'sizeVal', 'themeSwitch', 'previewSwitch',
    'meterFill', 'meterText', 'exportAll', 'importBtn', 'importFile', 'viewTitle', 'viewSub', 'search',
    'clearSearch', 'sort', 'layoutSeg', 'selectAll', 'helpBtn', 'emptyTrash', 'tagChips', 'dragHint',
    'content', 'notes', 'empty', 'emptyTitle', 'emptyText', 'emptyAction', 'drawer', 'closeDrawer',
    'saveState', 'dPin', 'dArchive', 'dCopy', 'dDownload', 'dDelete', 'trashBanner', 'dRestore', 'dPurge',
    'swatches', 'dTitle', 'dMeta', 'dTags', 'dTagInput', 'tagOptions', 'editorTabs', 'dBody', 'dPreview',
    'dStats', 'dUpdated', 'bulkbar', 'bulkCount', 'toasts', 'modalRoot', 'modalScrim', 'modalTitle',
    'modalBody', 'modalActions'].forEach(function (id) { el[id] = document.getElementById(id); });

  function seed() {
    var t = now();
    var m = 60000, h = 3600000, d = 86400000;
    var raw = [
      {
        title: 'Checklist UAP Cloud Computing', tags: ['kuliah', 'docker'], color: 'green', pinned: true, age: 22 * m, created: 3 * d,
        body: 'Fokus penilaian ada di implementasi Docker, bukan tampilan aplikasi.\n\n- [x] Susun Dockerfile untuk image web\n- [x] Buat compose.yaml berisi service web dan db\n- [x] Uji docker compose up sampai container sehat\n- [ ] Rekam layar proses build dan run\n- [ ] Latihan tanya jawab antar anggota\n- [ ] Pastikan repo GitHub bisa diakses asisten\n\n## Pembagian tugas\n1. Dockerfile dan compose — anggota 1 dan 2\n2. Frontend catatan — anggota 3\n3. PPT dan demo — anggota 4 dan 5\n\n> Setiap anggota harus bisa menjelaskan alur build image sampai container berjalan.'
      },
      {
        title: 'Notulen rapat kelompok', tags: ['kuliah', 'kerja'], color: 'default', pinned: false, age: 2 * h, created: 2 * d,
        body: 'Rabu, 20.15 — ruang baca lantai 2.\n\n## Keputusan\n- Tema aplikasi: manajemen catatan online\n- Stack: HTML, CSS, JS di depan, Node.js (Express) di belakang\n- Database PostgreSQL menyimpan tabel notes dan app_state\n\n## Tindak lanjut\n- [x] Kirim draf Dockerfile sebelum Jumat\n- [x] Buat repo dan undang semua anggota\n- [ ] Susun PPT presentasi UAP\n\nCatatan: demo maksimal 10 menit, sisanya tanya jawab.'
      },
      {
        title: 'Perintah Docker yang sering dipakai', tags: ['docker', 'kuliah'], color: 'blue', pinned: true, age: 5 * h, created: 6 * d,
        body: 'Ringkasan biar tidak bolak-balik cari di dokumentasi.\n\n```\ndocker compose build\ndocker compose up -d\ndocker compose ps\ndocker compose logs -f web\ndocker compose down -v\n```\n\n- `docker images` untuk melihat daftar image\n- `docker exec -it noteku-web sh` masuk ke container\n- Volume `pgdata` dipakai supaya data PostgreSQL tidak hilang saat container dihapus.'
      },
      {
        title: 'Ide fitur NoteKu', tags: ['ide'], color: 'violet', pinned: false, age: 9 * h, created: 4 * d,
        body: 'Yang masuk akal untuk versi pertama:\n\n--mode fokus menulis tanpa gangguan\n- checklist yang bisa dicentang langsung dari pratinjau\n- filter tag ganda dan tampilan tersimpan\n- ekspor satu catatan ke markdown\n\nYang ditunda dulu: kolaborasi realtime, lampiran gambar, dan sinkronisasi akun.\n\n*Prinsipnya tetap ringan seperti Simplenote, tapi rapi seperti Evernote.*'
      },
      {
        title: 'Belanja minggu ini', tags: ['pribadi'], color: 'amber', pinned: false, age: 1 * d, created: 1 * d,
        body: '- [x] Beras 5 kg\n- [x] Telur 1 tray\n- [ ] Kopi bubuk\n- [ ] Sayur dan buah\n- [ ] Sabun cuci piring\n\nPerkiraan total Rp235.000. Bawa tas belanja sendiri.'
      },
      {
        title: 'Catatan bacaan: Atomic Habits', tags: ['bacaan'], color: 'default', pinned: false, age: 2 * d, created: 12 * d,
        body: '## Inti yang paling nempel\nPerbaikan 1% setiap hari terasa kecil, tapi berlipat dalam setahun.\n\n> You do not rise to the level of your goals. You fall to the level of your systems.\n\nEmpat kaidah perubahan perilaku:\n1. Buat terlihat\n2. Buat menarik\n3. Buat mudah\n4. Buat memuaskan\n\nPenerapan: taruh laptop di meja sebelum tidur supaya besok pagi langsung membuka repo.'
      },
      {
        title: 'Anggaran bulanan', tags: ['keuangan', 'pribadi'], color: 'green', pinned: false, age: 3 * d, created: 20 * d,
        body: 'Pemasukan tetap Rp2.500.000.\n\n- Kos Rp850.000\n- Makan Rp700.000\n- Transport Rp200.000\n- Internet Rp150.000\n- Tabungan Rp400.000\n- Cadangan Rp200.000\n\nSisa bulan ini Rp180.000, masukkan ke tabungan. **Jangan sentuh dana cadangan.**'
      },
      {
        title: 'Resep nasi goreng kampung', tags: ['resep'], color: 'amber', pinned: false, age: 4 * d, created: 30 * d,
        body: 'Untuk 2 porsi, sekitar 15 menit.\n\n## Bahan\n- 2 piring nasi dingin\n- 3 siung bawang merah, 2 siung bawang putih\n- 2 sdm kecap manis, 1 sdt terasi bakar\n- 1 butir telur, garam dan merica\n\n## Langkah\n1. Tumis bawang sampai harum, masukkan terasi.\n2. Sisihkan telur, orak-arik sebentar.\n3. Masukkan nasi, aduk cepat dengan api besar.\n4. Tambahkan kecap, koreksi rasa, angkat.\n\n*Sajikan dengan kerupuk dan irisan timun.*'
      },
      {
        title: 'Jurnal pagi', tags: ['pribadi'], color: 'rose', pinned: false, age: 5 * d, created: 5 * d,
        body: 'Bangun jam 05.10, udara dingin dan langit masih abu-abu.\n\nTiga hal yang disyukuri hari ini: kesehatan orang rumah, kopi yang enak, dan teman kelompok yang responsif.\n\nSatu hal yang mau diselesaikan hari ini: bagian compose.yaml sampai container web benar-benar terhubung ke db.'
      },
      {
        title: 'Rencana liburan semester', tags: ['ide', 'pribadi'], color: 'blue', pinned: false, archived: true, age: 16 * d, created: 45 * d,
        body: 'Opsi yang masih dipertimbangkan:\n\n- Pantai Mutun, dua hari satu malam\n- Naik kereta ke Jogja, cari penginapan dekat Malioboro\n- Trekking singkat di sekitar Pesawaran\n\nPerkiraan biaya Rp600.000 per orang. Simpan dulu sampai UAP selesai.'
      },
      {
        title: 'Draf lama: proposal sponsor', tags: ['kerja'], color: 'default', pinned: false, trashed: true, age: 8 * d, created: 60 * d,
        body: 'Versi awal yang sudah tidak dipakai. Struktur penawaran diganti mengikuti template baru dari panitia.\n\nSimpan sementara di sampah, hapus permanen kalau tidak diperlukan lagi.'
      }
    ];
    return raw.map(function (r, i) {
      return {
        id: uid(),
        title: r.title,
        body: r.body.replace('数据库', 'Basis data'),
        tags: r.tags.slice(),
        color: r.color,
        pinned: !!r.pinned,
        archived: !!r.archived,
        trashed: !!r.trashed,
        createdAt: t - r.created,
        updatedAt: t - r.age,
        order: i
      };
    });
  }

  function load() {
    var ok = false;
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.notes)) {
          notes = data.notes.map(function (n, i) {
            return {
              id: n.id || uid(),
              title: typeof n.title === 'string' ? n.title : '',
              body: typeof n.body === 'string' ? n.body : '',
              tags: Array.isArray(n.tags) ? n.tags.slice(0, 8) : [],
              color: COLORS[n.color] ? n.color : 'default',
              pinned: !!n.pinned,
              archived: !!n.archived,
              trashed: !!n.trashed,
              createdAt: Number(n.createdAt) || now(),
              updatedAt: Number(n.updatedAt) || now(),
              order: typeof n.order === 'number' ? n.order : i
            };
          });
          savedViews = Array.isArray(data.savedViews) ? data.savedViews : [];
          if (data.prefs) Object.keys(prefs).forEach(function (k) { if (data.prefs[k] !== undefined) prefs[k] = data.prefs[k]; });
          ok = true;
        }
      }
    } catch (e) { ok = false; }
    if (!ok) {
      notes = seed();
      savedViews = [
        { id: 'v1', name: 'Tugas kuliah', view: 'all', query: '', tags: ['kuliah'], sort: 'updated', layout: 'grid' },
        { id: 'v2', name: 'Ide & inspirasi', view: 'all', query: '', tags: ['ide'], sort: 'created', layout: 'list' }
      ];
      saveLocal();
    }
  }

  function saveLocal() {
    var payload = JSON.stringify({ notes: notes, prefs: prefs, savedViews: savedViews });
    try {
      localStorage.setItem(KEY, payload);
    } catch (e) {
      toast('Penyimpanan browser penuh. Ekspor lalu hapus sebagian catatan.', { kind: 'warn', icon: '!', duration: 6000 });
    }
    return payload;
  }

  function persist() {
    var payload = saveLocal();
    if (typeof fetch === 'function') {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: payload
      }).catch(function () {});
    }
    meter();
  }

  function meter() {
    var bytes = 0;
    try { bytes = new Blob([JSON.stringify({ notes: notes, prefs: prefs, savedViews: savedViews })]).size; }
    catch (e) { bytes = JSON.stringify(notes).length; }
    var pct = Math.max(2, Math.min(100, (bytes / 5000000) * 100));
    el.meterFill.style.width = pct.toFixed(2) + '%';
    el.meterText.textContent = (bytes / 1024).toFixed(1) + ' KB · ' + notes.length + ' catatan';
  }

  function getNote(id) { return notes.find(function (n) { return n.id === id; }); }

  function rel(ts) {
    var diff = now() - ts;
    if (diff < 45000) return 'baru saja';
    if (diff < 3600000) return Math.round(diff / 60000) + ' mnt lalu';
    if (diff < 86400000) return Math.round(diff / 3600000) + ' jam lalu';
    if (diff < 604800000) return Math.round(diff / 86400000) + ' hari lalu';
    return dtShort.format(ts);
  }

  function normTag(t) {
    return String(t || '').trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-').replace(/[^\w\-]/g, '').slice(0, 24);
  }

  function tagCounts() {
    var map = {};
    notes.forEach(function (n) {
      if (n.trashed) return;
      n.tags.forEach(function (t) { map[t] = (map[t] || 0) + 1; });
    });
    return Object.keys(map).sort().map(function (t) { return { tag: t, count: map[t] }; });
  }

  function counts() {
    var c = { all: 0, pinned: 0, archive: 0, trash: 0 };
    notes.forEach(function (n) {
      if (n.trashed) { c.trash++; return; }
      if (n.archived) { c.archive++; return; }
      c.all++;
      if (n.pinned) c.pinned++;
    });
    return c;
  }

  function excerpt(body) {
    var text = String(body || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .split('\n')
      .map(function (l) { return l.replace(/^\s*(?:[-*+]\s+\[[ xX]\]\s*|[-*+]\s+|#{1,6}\s+|>\s?|\d+\.\s+)/, ''); })
      .join(' ')
      .replace(/[*_`~]/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    return text.slice(0, 220);
  }

  function taskStats(body) {
    var lines = String(body || '').split('\n');
    var total = 0, done = 0;
    lines.forEach(function (l) {
      if (/^\s*[-*+]\s+\[[ xX]\]/.test(l)) { total++; if (/^\s*[-*+]\s+\[[xX]\]/.test(l)) done++; }
    });
    return { total: total, done: done };
  }

  function hl(text, q) {
    var s = esc(text);
    if (!q) return s;
    var rq = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try { return s.replace(new RegExp('(' + rq + ')', 'gi'), '<mark>$1</mark>'); }
    catch (e) { return s; }
  }

  function visible() {
    var q = ui.query.toLowerCase();
    var list = notes.filter(function (n) {
      if (ui.view === 'trash') { if (!n.trashed) return false; }
      else if (ui.view === 'archive') { if (n.trashed || !n.archived) return false; }
      else if (ui.view === 'pinned') { if (n.trashed || n.archived || !n.pinned) return false; }
      else if (n.trashed || n.archived) return false;
      if (ui.tags.length && !ui.tags.every(function (t) { return n.tags.indexOf(t) >= 0; })) return false;
      if (q) {
        var hay = (n.title + ' ' + n.body + ' ' + n.tags.join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var s = prefs.sort;
    list.sort(function (a, b) {
      if (s === 'manual') return a.order - b.order;
      if (s === 'az') return (a.title || 'Tanpa judul').localeCompare(b.title || 'Tanpa judul', 'id');
      if (s === 'za') return (b.title || 'Tanpa judul').localeCompare(a.title || 'Tanpa judul', 'id');
      if (s === 'created') return b.createdAt - a.createdAt;
      if (s === 'oldest') return a.updatedAt - b.updatedAt;
      return b.updatedAt - a.updatedAt;
    });
    if (s !== 'manual' && (ui.view === 'all' || ui.view === 'archive')) {
      list.sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0); });
    }
    return list;
  }

  function cardHTML(n, i) {
    var title = n.title.trim() || 'Tanpa judul';
    var ex = excerpt(n.body);
    var t = taskStats(n.body);
    var sel = ui.selected.has(n.id);
    var acts;
    if (ui.view === 'trash') {
      acts = '<button class="icon-btn sm" data-act="restore" title="Pulihkan" aria-label="Pulihkan">↺</button>' +
        '<button class="icon-btn sm danger" data-act="purge" title="Hapus permanen" aria-label="Hapus permanen">⌦</button>';
    } else {
      acts = '<button class="icon-btn sm' + (n.pinned ? ' on' : '') + '" data-act="pin" title="' + (n.pinned ? 'Lepas sematan' : 'Sematkan') + '" aria-label="Sematkan">✦</button>' +
        '<button class="icon-btn sm" data-act="archive" title="' + (n.archived ? 'Keluarkan dari arsip' : 'Arsipkan') + '" aria-label="Arsipkan">' + (n.archived ? '⊞' : '⊟') + '</button>' +
        '<button class="icon-btn sm danger" data-act="delete" title="Pindah ke sampah" aria-label="Hapus">⌫</button>';
    }
    return '<article class="card' + (sel ? ' is-selected' : '') + (ui.openId === n.id ? ' is-open' : '') + '" data-id="' + n.id + '" draggable="true" tabindex="0" role="button" aria-label="Buka catatan ' + esc(title) + '" style="--accent:' + COLORS[n.color] + ';--i:' + Math.min(i, 14) + '">' +
      '<div class="card-head"><button class="check" data-act="select" aria-pressed="' + sel + '" aria-label="Pilih catatan"><span>✓</span></button><div class="card-acts">' + acts + '</div></div>' +
      '<h3 class="card-title">' + hl(title, ui.query) + '</h3>' +
      '<p class="card-excerpt">' + (ex ? hl(ex, ui.query) : '<span class="muted">Catatan kosong</span>') + '</p>' +
      '<div class="card-tags">' + n.tags.map(function (t) { return '<span class="tag">⌗' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="card-foot"><time datetime="' + new Date(n.updatedAt).toISOString() + '">' + rel(n.updatedAt) + '</time>' +
      (t.total ? '<span class="prog' + (t.done === t.total ? ' complete' : '') + '">✓ ' + t.done + '/' + t.total + '</span>' : '') +
      (n.pinned ? '<span class="pin-flag" title="Tersemat">✦</span>' : '') + '</div></article>';
  }

  function renderNotes(animate) {
    var list = visible();
    el.notes.dataset.layout = prefs.layout;
    el.notes.classList.toggle('stagger', !!animate);
    el.notes.innerHTML = list.map(cardHTML).join('');
    el.empty.hidden = list.length > 0;
    if (!list.length) {
      var filtered = ui.query || ui.tags.length;
      if (filtered) {
        el.emptyTitle.textContent = 'Tidak ada yang cocok';
        el.emptyText.textContent = 'Coba kata kunci lain atau bersihkan filter tag yang aktif.';
        el.emptyAction.textContent = '⟲ Bersihkan filter';
        el.emptyAction.dataset.mode = 'reset';
        el.emptyAction.hidden = false;
      } else if (ui.view === 'trash') {
        el.emptyTitle.textContent = 'Sampah kosong';
        el.emptyText.textContent = 'Catatan yang dihapus akan singgah di sini dan masih bisa dipulihkan.';
        el.emptyAction.hidden = true;
      } else if (ui.view === 'archive') {
        el.emptyTitle.textContent = 'Belum ada arsip';
        el.emptyText.textContent = 'Arsipkan catatan yang sudah selesai supaya daftar utama tetap ringkas.';
        el.emptyAction.hidden = true;
      } else if (ui.view === 'pinned') {
        el.emptyTitle.textContent = 'Belum ada yang disematkan';
        el.emptyText.textContent = 'Tekan ikon ✦ pada catatan penting agar selalu berada di atas.';
        el.emptyAction.textContent = '＋ Catatan baru';
        el.emptyAction.dataset.mode = 'new';
        el.emptyAction.hidden = false;
      } else {
        el.emptyTitle.textContent = 'Ruang tulis masih kosong';
        el.emptyText.textContent = 'Mulai dari satu ide kecil. Semua catatan tersimpan otomatis di perangkatmu.';
        el.emptyAction.textContent = '＋ Catatan baru';
        el.emptyAction.dataset.mode = 'new';
        el.emptyAction.hidden = false;
      }
    }
    header(list.length);
    document.body.classList.toggle('selecting', ui.selected.size > 0);
  }

  function header(total) {
    el.viewTitle.textContent = VIEW_TITLE[ui.view];
    var bits = [total + ' catatan'];
    if (ui.tags.length) bits.push('tag: ' + ui.tags.join(' + '));
    if (ui.query) bits.push('pencarian "' + ui.query + '"');
    bits.push(SORT_LABEL[prefs.sort]);
    el.viewSub.textContent = bits.join(' · ');
    el.clearSearch.hidden = !ui.query;
    el.emptyTrash.hidden = !(ui.view === 'trash' && counts().trash > 0);
    el.dragHint.textContent = ui.view === 'trash' ? 'Catatan di sampah bisa dipulihkan kapan saja'
      : (prefs.sort === 'manual' ? 'Urutan manual aktif — seret kartu untuk menata' : 'Seret kartu untuk beralih ke urutan manual');
    var list = visible();
    var allSel = list.length > 0 && list.every(function (n) { return ui.selected.has(n.id); });
    el.selectAll.classList.toggle('on', allSel);
    el.selectAll.title = allSel ? 'Batalkan pilihan' : 'Pilih semua';
  }

  function renderSidebar() {
    var c = counts();
    $$('[data-count]', el.nav).forEach(function (s) { s.textContent = c[s.dataset.count]; });
    $$('.nav-item', el.nav).forEach(function (b) { b.classList.toggle('is-active', b.dataset.view === ui.view); });

    el.savedViews.innerHTML = savedViews.length ? savedViews.map(function (v) {
      var active = v.view === ui.view && v.query === ui.query && v.tags.join(',') === ui.tags.join(',') && v.sort === prefs.sort;
      return '<button class="saved-item' + (active ? ' is-active' : '') + '" data-view-id="' + v.id + '"><span aria-hidden="true">◈</span><span class="name">' + esc(v.name) + '</span><span class="del" data-del-view="' + v.id + '" role="button" aria-label="Hapus tampilan">✕</span></button>';
    }).join('') : '<p class="side-empty">Simpan kombinasi filter yang sering dipakai.</p>';

    var tags = tagCounts();
    el.tagList.innerHTML = tags.length ? tags.map(function (t) {
      return '<button class="tag-item' + (ui.tags.indexOf(t.tag) >= 0 ? ' is-active' : '') + '" data-tag="' + esc(t.tag) + '"><span class="hash" aria-hidden="true">⌗</span><span class="name">' + esc(t.tag) + '</span><span class="count">' + t.count + '</span></button>';
    }).join('') : '<p class="side-empty">Belum ada tag.</p>';

    el.tagOptions.innerHTML = tags.map(function (t) { return '<option value="' + esc(t.tag) + '"></option>'; }).join('');
  }

  function renderChips() {
    var tags = tagCounts();
    var html = tags.map(function (t) {
      return '<button class="chip' + (ui.tags.indexOf(t.tag) >= 0 ? ' is-active' : '') + '" data-chip="' + esc(t.tag) + '">⌗ ' + esc(t.tag) + '</button>';
    }).join('');
    if (ui.tags.length || ui.query) html += '<button class="chip reset" data-chip-reset="1">⟲ Bersihkan</button>';
    el.tagChips.innerHTML = html;
  }

  function renderBulk() {
    var n = ui.selected.size;
    el.bulkbar.hidden = n === 0;
    document.body.classList.toggle('has-bulk', n > 0);
    el.bulkCount.textContent = n;
    var trash = ui.view === 'trash';
    $$('[data-bulk]', el.bulkbar).forEach(function (b) {
      var k = b.dataset.bulk;
      if (k === 'restore' || k === 'purge') b.hidden = !trash;
      if (k === 'pin' || k === 'archive' || k === 'delete') b.hidden = trash;
    });
  }

  function renderAll(animate) {
    renderSidebar();
    renderChips();
    renderNotes(animate);
    renderBulk();
  }

  function applyPrefs() {
    var root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.density = prefs.density;
    root.dataset.font = prefs.font;
    root.style.setProperty('--editor-size', prefs.size + 'px');
    el.sort.value = prefs.sort;
    el.fontSel.value = prefs.font;
    el.sizeRange.value = prefs.size;
    el.sizeVal.textContent = prefs.size + 'px';
    el.themeSwitch.setAttribute('aria-checked', String(prefs.theme === 'dark'));
    el.previewSwitch.setAttribute('aria-checked', String(!!prefs.preview));
    $$('#layoutSeg button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.layout === prefs.layout); });
    $$('#densitySeg button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.density === prefs.density); });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', prefs.theme === 'dark' ? '#0b1210' : '#12a150');
  }

  function toast(msg, opts) {
    opts = opts || {};
    var life = opts.duration || (opts.action ? 7000 : 3600);
    var node = document.createElement('div');
    node.className = 'toast' + (opts.kind ? ' ' + opts.kind : '');
    node.style.setProperty('--life', life + 'ms');
    node.innerHTML = '<span class="toast-ico">' + esc(opts.icon || '✓') + '</span><span class="toast-msg">' + esc(msg) + '</span>' +
      (opts.action ? '<button class="toast-act">' + esc(opts.action) + '</button>' : '') +
      '<button class="toast-x" aria-label="Tutup notifikasi">✕</button><i class="toast-bar"></i>';
    el.toasts.appendChild(node);
    var timer = setTimeout(close, life);
    function close() {
      clearTimeout(timer);
      node.classList.add('out');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 230);
    }
    if (opts.action) node.querySelector('.toast-act').addEventListener('click', function () { if (opts.onAction) opts.onAction(); close(); });
    node.querySelector('.toast-x').addEventListener('click', close);
    while (el.toasts.children.length > 3) el.toasts.removeChild(el.toasts.firstElementChild);
  }

  function snapshot(label) {
    undoStack.push({ label: label, data: JSON.stringify(notes) });
    if (undoStack.length > 25) undoStack.shift();
  }

  function undo() {
    var s = undoStack.pop();
    if (!s) { toast('Tidak ada tindakan yang bisa diurungkan', { icon: 'ⓘ' }); return; }
    notes = JSON.parse(s.data);
    if (ui.openId && !getNote(ui.openId)) closeDrawer();
    ui.selected.clear();
    persist();
    renderAll();
    toast('Diurungkan: ' + s.label, { icon: '↺' });
  }

  function openModal(cfg) {
    return new Promise(function (resolve) {
      var prev = document.activeElement;
      el.modalTitle.textContent = cfg.title;
      el.modalBody.innerHTML = cfg.body || '';
      el.modalActions.innerHTML = '';
      function finish(val) {
        document.removeEventListener('keydown', onKey, true);
        el.modalRoot.hidden = true;
        modalFinish = null;
        if (prev && prev.focus) try { prev.focus(); } catch (e) { }
        resolve(val);
      }
      (cfg.actions || [{ label: 'Tutup', kind: 'btn-ghost', value: null }]).forEach(function (a) {
        var b = document.createElement('button');
        b.className = 'btn ' + (a.kind || 'btn-ghost');
        b.textContent = a.label;
        b.addEventListener('click', function () {
          if (a.collect) {
            var inp = el.modalBody.querySelector('input,textarea');
            finish(inp ? inp.value.trim() : '');
          } else finish(a.value);
        });
        el.modalActions.appendChild(b);
      });
      el.modalRoot.hidden = false;
      modalFinish = finish;
      var input = el.modalBody.querySelector('input');
      var focusEl = input || el.modalActions.querySelector('button');
      setTimeout(function () { if (focusEl) { focusEl.focus(); if (input) input.select(); } }, 50);
      if (input) input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); finish(input.value.trim()); }
      });
      el.modalScrim.onclick = function () { finish(null); };
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(null); return; }
        if (e.key === 'Tab') {
          var f = $$('button, input, textarea, select, a[href]', el.modalRoot).filter(function (n) { return !n.disabled && n.offsetParent !== null; });
          if (!f.length) return;
          var first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
      document.addEventListener('keydown', onKey, true);
    });
  }

  function confirmDialog(title, text, label) {
    return openModal({
      title: title,
      body: '<p class="modal-text">' + esc(text) + '</p>',
      actions: [{ label: 'Batal', kind: 'btn-ghost', value: false }, { label: label, kind: 'btn-danger', value: true }]
    });
  }

  function promptDialog(title, text, placeholder, value) {
    return openModal({
      title: title,
      body: '<p class="modal-text">' + esc(text) + '</p><input class="modal-input" type="text" placeholder="' + esc(placeholder) + '" value="' + esc(value || '') + '" maxlength="40">',
      actions: [{ label: 'Batal', kind: 'btn-ghost', value: null }, { label: 'Simpan', kind: 'btn-primary', collect: true }]
    });
  }

  function setSaved(saving) {
    el.saveState.classList.toggle('saving', !!saving);
    el.saveState.innerHTML = '<i></i> ' + (saving ? 'Menyimpan…' : 'Tersimpan');
  }

  function scheduleSave() {
    setSaved(true);
    clearTimeout(saveTimer);
    clearTimeout(listTimer);
    saveTimer = setTimeout(function () { persist(); setSaved(false); }, 450);
    listTimer = setTimeout(function () { renderNotes(false); renderSidebar(); renderChips(); }, 260);
  }

  function touch(n) { n.updatedAt = now(); }

  function stats(n) {
    var text = String(n.body || '').trim();
    var words = text ? text.split(/\s+/).length : 0;
    var mins = Math.max(1, Math.round(words / 200));
    el.dStats.textContent = words + ' kata · ' + text.length + ' karakter · ±' + mins + ' mnt baca';
    el.dUpdated.textContent = 'Diubah ' + rel(n.updatedAt);
  }

  function renderDrawerTags(n) {
    el.dTags.innerHTML = n.tags.map(function (t) {
      return '<span class="tag-chip">⌗' + esc(t) + '<button data-rm-tag="' + esc(t) + '" aria-label="Hapus tag ' + esc(t) + '">✕</button></span>';
    }).join('');
  }

  function renderSwatches(n) {
    el.swatches.innerHTML = Object.keys(COLORS).map(function (c) {
      return '<button class="swatch' + (n.color === c ? ' is-active' : '') + '" data-color="' + c + '" style="--sw:' + COLORS[c] + '" title="' + COLOR_LABEL[c] + '" aria-label="Warna ' + COLOR_LABEL[c] + '"></button>';
    }).join('');
  }

  function setMode(mode) {
    ui.mode = mode;
    $$('#editorTabs button').forEach(function (b) { b.classList.toggle('is-active', b.dataset.mode === mode); });
    var n = getNote(ui.openId);
    if (mode === 'preview') {
      el.dPreview.innerHTML = mdToHtml(n ? n.body : '');
      el.dPreview.hidden = false;
      el.dBody.hidden = true;
    } else {
      el.dPreview.hidden = true;
      el.dBody.hidden = false;
    }
  }

  function fillDrawer(n) {
    el.dTitle.value = n.title;
    el.dBody.value = n.body;
    el.dMeta.innerHTML = '<span>Dibuat ' + esc(dtFull.format(n.createdAt)) + '</span><span>·</span><span>' + esc(dtFull.format(n.updatedAt)) + ' terakhir diubah</span>';
    renderDrawerTags(n);
    renderSwatches(n);
    el.dPin.classList.toggle('on', n.pinned);
    el.dPin.title = n.pinned ? 'Lepas sematan' : 'Sematkan';
    el.dArchive.textContent = n.archived ? '⊞' : '⊟';
    el.dArchive.title = n.archived ? 'Keluarkan dari arsip' : 'Arsipkan';
    el.trashBanner.hidden = !n.trashed;
    el.dTitle.readOnly = n.trashed;
    el.dBody.readOnly = n.trashed;
    el.dTagInput.disabled = n.trashed;
    [el.dPin, el.dArchive, el.dDelete].forEach(function (b) { b.hidden = n.trashed; });
    stats(n);
    setMode(n.trashed ? 'preview' : (prefs.preview ? 'preview' : 'write'));
    setSaved(false);
  }

  function openNote(id) {
    var n = getNote(id);
    if (!n) return;
    ui.openId = id;
    fillDrawer(n);
    el.app.classList.add('drawer-open');
    el.drawer.classList.add('open');
    el.drawer.setAttribute('aria-hidden', 'false');
    renderNotes(false);
    updateScrim();
    setTimeout(function () {
      if (n.trashed || ui.mode === 'preview') return;
      if (!n.title) el.dTitle.focus();
      else { el.dBody.focus(); el.dBody.setSelectionRange(el.dBody.value.length, el.dBody.value.length); }
    }, 120);
  }

  function closeDrawer() {
    clearTimeout(saveTimer);
    persist();
    ui.openId = null;
    el.app.classList.remove('drawer-open');
    el.drawer.classList.remove('open');
    el.drawer.setAttribute('aria-hidden', 'true');
    renderNotes(false);
    updateScrim();
  }

  function updateScrim() {
    var small = window.innerWidth <= 860;
    var drawerOverlay = window.innerWidth <= 1180 && el.drawer.classList.contains('open');
    var show = (small && el.sidebar.classList.contains('open')) || drawerOverlay;
    el.scrim.hidden = !show;
  }

  function newNote() {
    var minOrder = notes.reduce(function (m, n) { return Math.min(m, n.order); }, 0);
    var n = {
      id: uid(), title: '', body: '', tags: ui.tags.slice(0, 3), color: 'default',
      pinned: ui.view === 'pinned', archived: ui.view === 'archive', trashed: false,
      createdAt: now(), updatedAt: now(), order: minOrder - 1
    };
    notes.unshift(n);
    if (ui.view === 'trash') ui.view = 'all';
    ui.query = '';
    el.search.value = '';
    ui.selected.clear();
    persist();
    renderAll(true);
    openNote(n.id);
    closeSidebar();
  }

  function toggleSelect(id, shift) {
    var list = visible();
    var idx = list.findIndex(function (n) { return n.id === id; });
    if (shift && ui.lastIndex >= 0 && idx >= 0) {
      var a = Math.min(ui.lastIndex, idx), b = Math.max(ui.lastIndex, idx);
      for (var i = a; i <= b; i++) ui.selected.add(list[i].id);
    } else if (ui.selected.has(id)) ui.selected.delete(id);
    else ui.selected.add(id);
    ui.lastIndex = idx;
    renderNotes(false);
    renderBulk();
  }

  function clearSelection() {
    ui.selected.clear();
    ui.lastIndex = -1;
    renderNotes(false);
    renderBulk();
  }

  function softDelete(ids) {
    snapshot('hapus catatan');
    ids.forEach(function (id) {
      var n = getNote(id);
      if (n) { n.trashed = true; n.pinned = false; n.updatedAt = now(); }
    });
    if (ids.indexOf(ui.openId) >= 0) closeDrawer();
    ui.selected.clear();
    persist();
    renderAll();
    toast(ids.length > 1 ? ids.length + ' catatan dipindah ke sampah' : 'Catatan dipindah ke sampah', { icon: '⌫', action: 'Urungkan', onAction: undo });
  }

  async function purge(ids) {
    var ok = await confirmDialog('Hapus permanen?', ids.length > 1 ? ids.length + ' catatan akan dihapus dari sampah. Masih bisa diurungkan lewat notifikasi.' : 'Catatan ini akan dihapus dari sampah. Masih bisa diurungkan lewat notifikasi.', 'Hapus permanen');
    if (!ok) return;
    snapshot('hapus permanen');
    notes = notes.filter(function (n) { return ids.indexOf(n.id) < 0; });
    if (ids.indexOf(ui.openId) >= 0) closeDrawer();
    ui.selected.clear();
    persist();
    renderAll();
    toast(ids.length + ' catatan dihapus permanen', { kind: 'danger', icon: '⌦', action: 'Urungkan', onAction: undo });
  }

  function restore(ids) {
    snapshot('pulihkan catatan');
    ids.forEach(function (id) { var n = getNote(id); if (n) { n.trashed = false; n.updatedAt = now(); } });
    if (ids.indexOf(ui.openId) >= 0) closeDrawer();
    ui.selected.clear();
    persist();
    renderAll();
    toast(ids.length + ' catatan dipulihkan', { icon: '↺', action: 'Urungkan', onAction: undo });
  }

  function archive(ids, value) {
    snapshot(value ? 'arsipkan catatan' : 'keluarkan dari arsip');
    ids.forEach(function (id) {
      var n = getNote(id);
      if (n) { n.archived = value; if (value) n.pinned = false; n.updatedAt = now(); }
    });
    if (ids.indexOf(ui.openId) >= 0 && ui.view !== 'archive') closeDrawer();
    ui.selected.clear();
    persist();
    renderAll();
    toast(value ? ids.length + ' catatan diarsipkan' : ids.length + ' catatan dikembalikan', { icon: value ? '⊟' : '⊞', action: 'Urungkan', onAction: undo });
  }

  function togglePin(ids) {
    var all = ids.every(function (id) { var n = getNote(id); return n && n.pinned; });
    snapshot(all ? 'lepas sematan' : 'sematkan catatan');
    ids.forEach(function (id) { var n = getNote(id); if (n) { n.pinned = !all; n.updatedAt = now(); } });
    persist();
    renderAll();
    if (ui.openId && ids.indexOf(ui.openId) >= 0) fillDrawer(getNote(ui.openId));
    toast(all ? 'Sematan dilepas' : 'Catatan disematkan', { icon: '✦', action: 'Urungkan', onAction: undo });
  }

  async function bulk(kind) {
    var ids = Array.from(ui.selected);
    if (kind === 'clear') { clearSelection(); return; }
    if (!ids.length) return;
    if (kind === 'pin') { togglePin(ids); ui.selected.clear(); renderAll(); return; }
    if (kind === 'archive') { archive(ids, true); return; }
    if (kind === 'restore') { restore(ids); return; }
    if (kind === 'delete') { softDelete(ids); return; }
    if (kind === 'purge') { purge(ids); return; }
    if (kind === 'tag') {
      var val = await promptDialog('Tambah tag', 'Tag akan ditambahkan ke ' + ids.length + ' catatan yang dipilih.', 'mis. kuliah', '');
      if (!val) return;
      var tag = normTag(val);
      if (!tag) { toast('Tag tidak valid', { kind: 'warn', icon: '!' }); return; }
      snapshot('tambah tag');
      var added = 0;
      ids.forEach(function (id) {
        var n = getNote(id);
        if (n && n.tags.indexOf(tag) < 0 && n.tags.length < 8) { n.tags.push(tag); n.updatedAt = now(); added++; }
      });
      ui.selected.clear();
      persist();
      renderAll();
      toast('Tag ⌗' + tag + ' ditambahkan ke ' + added + ' catatan', { icon: '⌗', action: 'Urungkan', onAction: undo });
    }
  }

  function cardAction(act, id, ev) {
    var n = getNote(id);
    if (!n) return;
    if (act === 'select') { toggleSelect(id, ev.shiftKey); return; }
    if (act === 'pin') { togglePin([id]); return; }
    if (act === 'archive') { archive([id], !n.archived); return; }
    if (act === 'delete') { softDelete([id]); return; }
    if (act === 'restore') { restore([id]); return; }
    if (act === 'purge') { purge([id]); }
  }

  function reorder(targetId, before) {
    if (!dragId || dragId === targetId) return;
    var arr = notes.slice().sort(function (a, b) { return a.order - b.order; });
    var from = arr.findIndex(function (n) { return n.id === dragId; });
    if (from < 0) return;
    var item = arr.splice(from, 1)[0];
    var to = targetId ? arr.findIndex(function (n) { return n.id === targetId; }) : arr.length;
    if (to < 0) to = arr.length;
    if (!before && targetId) to += 1;
    arr.splice(to, 0, item);
    arr.forEach(function (n, i) { n.order = i; });
    var switched = prefs.sort !== 'manual';
    prefs.sort = 'manual';
    applyPrefs();
    persist();
    renderNotes(false);
    if (switched) toast('Urutan manual aktif. Seret kartu untuk menata ulang.', { icon: '⇅' });
  }

  function clearDropMarks() {
    $$('.card', el.notes).forEach(function (c) { c.classList.remove('drop-before', 'drop-after'); });
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function slug(s) {
    return (String(s || 'catatan').toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 48)) || 'catatan';
  }

  function mdToHtml(src) {
    var lines = String(src || '').split('\n');
    var out = '', i = 0;
    function inline(t) {
      var s = esc(t);
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
      s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      return s;
    }
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*```/.test(line)) {
        var buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        out += '<pre><code>' + esc(buf.join('\n')) + '</code></pre>';
        continue;
      }
      if (/^\s*$/.test(line)) { i++; continue; }
      var m = line.match(/^(#{1,3})\s+(.*)$/);
      if (m) { var lv = m[1].length; out += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; i++; continue; }
      if (/^\s*(---|\*\*\*)\s*$/.test(line)) { out += '<hr>'; i++; continue; }
      if (/^\s*>\s?/.test(line)) {
        var q = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out += '<blockquote>' + inline(q.join(' ')) + '</blockquote>';
        continue;
      }
      if (/^\s*[-*+]\s+\[[ xX]\]/.test(line)) {
        out += '<ul class="tasks">';
        while (i < lines.length && /^\s*[-*+]\s+\[[ xX]\]/.test(lines[i])) {
          var done = /^\s*[-*+]\s+\[[xX]\]/.test(lines[i]);
          var txt = lines[i].replace(/^\s*[-*+]\s+\[[ xX]\]\s*/, '');
          out += '<li class="task' + (done ? ' done' : '') + '"><label><input type="checkbox" data-line="' + i + '"' + (done ? ' checked' : '') + '><span>' + inline(txt) + '</span></label></li>';
          i++;
        }
        out += '</ul>';
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        out += '<ul>';
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i]) && !/^\s*[-*+]\s+\[[ xX]\]/.test(lines[i])) {
          out += '<li>' + inline(lines[i].replace(/^\s*[-*+]\s+/, '')) + '</li>';
          i++;
        }
        out += '</ul>';
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        out += '<ol>';
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          out += '<li>' + inline(lines[i].replace(/^\s*\d+\.\s+/, '')) + '</li>';
          i++;
        }
        out += '</ol>';
        continue;
      }
      var p = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*(#{1,3}\s|```|>|[-*+]\s|\d+\.\s|---)/.test(lines[i])) { p.push(lines[i]); i++; }
      if (p.length) out += '<p>' + p.map(inline).join('<br>') + '</p>';
      else { out += '<p>' + inline(lines[i]) + '</p>'; i++; }
    }
    return out || '<p class="muted">Belum ada isi. Kembali ke mode Tulis untuk mulai menulis.</p>';
  }

  function toggleTask(lineIndex, checked) {
    var n = getNote(ui.openId);
    if (!n || n.trashed) return;
    var lines = n.body.split('\n');
    if (lines[lineIndex] === undefined) return;
    lines[lineIndex] = lines[lineIndex].replace(/\[[ xX]\]/, checked ? '[x]' : '[ ]');
    n.body = lines.join('\n');
    el.dBody.value = n.body;
    touch(n);
    persist();
    el.dPreview.innerHTML = mdToHtml(n.body);
    stats(n);
    renderNotes(false);
    var t = taskStats(n.body);
    if (t.total && t.done === t.total) toast('Semua tugas di catatan ini selesai', { icon: '✓' });
  }

  function addTag(raw) {
    var n = getNote(ui.openId);
    if (!n || n.trashed) return;
    var tag = normTag(raw);
    if (!tag) return;
    if (n.tags.indexOf(tag) >= 0) { toast('Tag sudah ada di catatan ini', { icon: 'ⓘ' }); return; }
    if (n.tags.length >= 8) { toast('Maksimal 8 tag per catatan', { kind: 'warn', icon: '!' }); return; }
    n.tags.push(tag);
    touch(n);
    renderDrawerTags(n);
    persist();
    renderNotes(false);
    renderSidebar();
    renderChips();
  }

  function duplicate() {
    var n = getNote(ui.openId);
    if (!n) return;
    var minOrder = notes.reduce(function (m, x) { return Math.min(m, x.order); }, 0);
    var copy = {
      id: uid(), title: (n.title || 'Tanpa judul') + ' (salinan)', body: n.body, tags: n.tags.slice(),
      color: n.color, pinned: false, archived: false, trashed: false,
      createdAt: now(), updatedAt: now(), order: minOrder - 1
    };
    notes.unshift(copy);
    persist();
    renderAll(true);
    openNote(copy.id);
    toast('Catatan diduplikat', { icon: '⧉' });
  }

  function setView(v) {
    ui.view = v;
    ui.tags = [];
    ui.selected.clear();
    ui.lastIndex = -1;
    if (ui.openId) closeDrawer();
    renderAll(true);
    closeSidebar();
    el.content.scrollTop = 0;
  }

  function toggleTagFilter(tag) {
    var i = ui.tags.indexOf(tag);
    if (i >= 0) ui.tags.splice(i, 1);
    else ui.tags.push(tag);
    ui.selected.clear();
    renderAll(true);
  }

  function openSidebar() {
    el.sidebar.classList.add('open');
    updateScrim();
  }
  function closeSidebar() {
    el.sidebar.classList.remove('open');
    updateScrim();
  }

  function isTyping(t) {
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  }

  function bind() {
    el.newNote.addEventListener('click', newNote);
    el.openSidebar.addEventListener('click', openSidebar);
    el.closeSidebar.addEventListener('click', closeSidebar);
    el.scrim.addEventListener('click', function () { closeSidebar(); if (el.drawer.classList.contains('open')) closeDrawer(); });

    el.nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-view]');
      if (b) setView(b.dataset.view);
    });

    el.tagList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tag]');
      if (!b) return;
      if (ui.view === 'trash' || ui.view === 'archive') ui.view = 'all';
      toggleTagFilter(b.dataset.tag);
      closeSidebar();
    });

    el.clearTags.addEventListener('click', function () {
      ui.tags = [];
      renderAll(true);
    });

    el.tagChips.addEventListener('click', function (e) {
      if (e.target.closest('[data-chip-reset]')) {
        ui.tags = [];
        ui.query = '';
        el.search.value = '';
        renderAll(true);
        return;
      }
      var b = e.target.closest('[data-chip]');
      if (b) toggleTagFilter(b.dataset.chip);
    });

    el.savedViews.addEventListener('click', async function (e) {
      var del = e.target.closest('[data-del-view]');
      if (del) {
        e.stopPropagation();
        var id = del.dataset.delView;
        var v = savedViews.find(function (x) { return x.id === id; });
        savedViews = savedViews.filter(function (x) { return x.id !== id; });
        persist();
        renderSidebar();
        toast('Tampilan "' + (v ? v.name : '') + '" dihapus', { icon: '◈' });
        return;
      }
      var b = e.target.closest('[data-view-id]');
      if (!b) return;
      var view = savedViews.find(function (x) { return x.id === b.dataset.viewId; });
      if (!view) return;
      ui.view = view.view;
      ui.query = view.query || '';
      ui.tags = (view.tags || []).slice();
      ui.selected.clear();
      el.search.value = ui.query;
      prefs.sort = view.sort || 'updated';
      prefs.layout = view.layout || prefs.layout;
      applyPrefs();
      persist();
      renderAll(true);
      closeSidebar();
      toast('Tampilan "' + view.name + '" diterapkan', { icon: '◈' });
    });

    el.saveView.addEventListener('click', async function () {
      var def = VIEW_TITLE[ui.view] + (ui.tags.length ? ' · ' + ui.tags.join(' + ') : '');
      var name = await promptDialog('Simpan tampilan', 'Filter, kata kunci, dan urutan saat ini akan disimpan sebagai pintasan.', 'Nama tampilan', def);
      if (!name) return;
      savedViews.push({ id: uid(), name: name.slice(0, 40), view: ui.view, query: ui.query, tags: ui.tags.slice(), sort: prefs.sort, layout: prefs.layout });
      persist();
      renderSidebar();
      toast('Tampilan "' + name + '" tersimpan', { icon: '◈' });
    });

    el.search.addEventListener('input', function () {
      ui.query = el.search.value.trim();
      ui.selected.clear();
      renderNotes(false);
      renderBulk();
      renderChips();
    });
    el.search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { el.search.value = ''; ui.query = ''; renderAll(false); el.search.blur(); }
    });
    el.clearSearch.addEventListener('click', function () {
      el.search.value = '';
      ui.query = '';
      renderAll(false);
      el.search.focus();
    });

    el.sort.addEventListener('change', function () {
      prefs.sort = el.sort.value;
      persist();
      renderNotes(true);
    });

    el.layoutSeg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-layout]');
      if (!b) return;
      prefs.layout = b.dataset.layout;
      applyPrefs();
      persist();
      renderNotes(true);
    });

    el.densitySeg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-density]');
      if (!b) return;
      prefs.density = b.dataset.density;
      applyPrefs();
      persist();
    });

    el.fontSel.addEventListener('change', function () {
      prefs.font = el.fontSel.value;
      applyPrefs();
      persist();
    });

    el.sizeRange.addEventListener('input', function () {
      prefs.size = Number(el.sizeRange.value);
      applyPrefs();
      persist();
    });

    el.themeSwitch.addEventListener('click', function () {
      prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
      applyPrefs();
      persist();
    });

    el.previewSwitch.addEventListener('click', function () {
      prefs.preview = !prefs.preview;
      applyPrefs();
      persist();
      if (ui.openId) setMode(prefs.preview ? 'preview' : 'write');
    });

    el.selectAll.addEventListener('click', function () {
      var list = visible();
      if (!list.length) return;
      var all = list.every(function (n) { return ui.selected.has(n.id); });
      if (all) ui.selected.clear();
      else list.forEach(function (n) { ui.selected.add(n.id); });
      renderNotes(false);
      renderBulk();
    });

    el.helpBtn.addEventListener('click', function () {
      openModal({
        title: 'Pintasan keyboard',
        body: '<div class="keys">' +
          '<kbd>N</kbd><span>Catatan baru</span>' +
          '<kbd>/</kbd><span>Fokus ke pencarian</span>' +
          '<kbd>Ctrl + S</kbd><span>Simpan sekarang</span>' +
          '<kbd>Ctrl + Z</kbd><span>Urungkan tindakan terakhir</span>' +
          '<kbd>Ctrl + A</kbd><span>Pilih semua catatan tampil</span>' +
          '<kbd>Shift + klik</kbd><span>Pilih rentang catatan</span>' +
          '<kbd>Esc</kbd><span>Tutup panel atau bersihkan pilihan</span>' +
          '<kbd>?</kbd><span>Buka daftar pintasan</span>' +
          '</div>',
        actions: [{ label: 'Mengerti', kind: 'btn-primary', value: true }]
      });
    });

    el.emptyTrash.addEventListener('click', async function () {
      var ids = notes.filter(function (n) { return n.trashed; }).map(function (n) { return n.id; });
      if (!ids.length) return;
      var ok = await confirmDialog('Kosongkan sampah?', ids.length + ' catatan akan dihapus permanen dari perangkat ini.', 'Kosongkan');
      if (!ok) return;
      snapshot('kosongkan sampah');
      notes = notes.filter(function (n) { return !n.trashed; });
      if (ui.openId && !getNote(ui.openId)) closeDrawer();
      ui.selected.clear();
      persist();
      renderAll();
      toast('Sampah dikosongkan', { kind: 'danger', icon: '⌦', action: 'Urungkan', onAction: undo });
    });

    el.emptyAction.addEventListener('click', function () {
      if (el.emptyAction.dataset.mode === 'reset') {
        ui.query = '';
        ui.tags = [];
        el.search.value = '';
        renderAll(true);
      } else newNote();
    });

    el.notes.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var act = e.target.closest('[data-act]');
      if (act) { e.stopPropagation(); cardAction(act.dataset.act, card.dataset.id, e); return; }
      openNote(card.dataset.id);
    });

    el.notes.addEventListener('keydown', function (e) {
      var card = e.target.closest('.card');
      if (!card || e.target !== card) return;
      if (e.key === 'Enter') { e.preventDefault(); openNote(card.dataset.id); }
      if (e.key === ' ') { e.preventDefault(); toggleSelect(card.dataset.id, e.shiftKey); }
    });

    el.notes.addEventListener('dragstart', function (e) {
      var card = e.target.closest('.card');
      if (!card || ui.view === 'trash') { e.preventDefault(); return; }
      dragId = card.dataset.id;
      card.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', dragId); } catch (err) { }
      }
    });

    el.notes.addEventListener('dragover', function (e) {
      if (!dragId) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      var card = e.target.closest('.card');
      clearDropMarks();
      if (!card || card.dataset.id === dragId) { dropTarget = { id: null, before: false }; return; }
      var r = card.getBoundingClientRect();
      var before = prefs.layout === 'list' ? (e.clientY < r.top + r.height / 2) : (e.clientX < r.left + r.width / 2);
      card.classList.add(before ? 'drop-before' : 'drop-after');
      dropTarget = { id: card.dataset.id, before: before };
    });

    el.notes.addEventListener('drop', function (e) {
      if (!dragId) return;
      e.preventDefault();
      if (dropTarget) reorder(dropTarget.id, dropTarget.before);
      clearDropMarks();
      dragId = null;
      dropTarget = null;
      $$('.card', el.notes).forEach(function (c) { c.classList.remove('dragging'); });
    });

    el.notes.addEventListener('dragend', function () {
      clearDropMarks();
      $$('.card', el.notes).forEach(function (c) { c.classList.remove('dragging'); });
      dragId = null;
      dropTarget = null;
    });

    el.bulkbar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bulk]');
      if (b) bulk(b.dataset.bulk);
    });

    el.closeDrawer.addEventListener('click', closeDrawer);

    el.dTitle.addEventListener('input', function () {
      var n = getNote(ui.openId);
      if (!n || n.trashed) return;
      n.title = el.dTitle.value;
      touch(n);
      stats(n);
      scheduleSave();
    });

    el.dBody.addEventListener('input', function () {
      var n = getNote(ui.openId);
      if (!n || n.trashed) return;
      n.body = el.dBody.value;
      touch(n);
      stats(n);
      scheduleSave();
    });

    el.dTitle.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); el.dBody.focus(); }
    });

    el.dTagInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addTag(el.dTagInput.value);
        el.dTagInput.value = '';
      } else if (e.key === 'Backspace' && !el.dTagInput.value) {
        var n = getNote(ui.openId);
        if (n && n.tags.length && !n.trashed) {
          n.tags.pop();
          touch(n);
          renderDrawerTags(n);
          persist();
          renderAll(false);
        }
      }
    });
    el.dTagInput.addEventListener('blur', function () {
      if (el.dTagInput.value.trim()) { addTag(el.dTagInput.value); el.dTagInput.value = ''; }
    });

    el.dTags.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm-tag]');
      if (!b) return;
      var n = getNote(ui.openId);
      if (!n || n.trashed) return;
      n.tags = n.tags.filter(function (t) { return t !== b.dataset.rmTag; });
      touch(n);
      renderDrawerTags(n);
      persist();
      renderAll(false);
    });

    el.swatches.addEventListener('click', function (e) {
      var b = e.target.closest('[data-color]');
      if (!b) return;
      var n = getNote(ui.openId);
      if (!n || n.trashed) return;
      n.color = b.dataset.color;
      touch(n);
      renderSwatches(n);
      persist();
      renderNotes(false);
    });

    el.editorTabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mode]');
      if (b) setMode(b.dataset.mode);
    });

    el.dPreview.addEventListener('change', function (e) {
      var box = e.target.closest('input[data-line]');
      if (box) toggleTask(Number(box.dataset.line), box.checked);
    });

    el.dPin.addEventListener('click', function () { if (ui.openId) togglePin([ui.openId]); });
    el.dArchive.addEventListener('click', function () {
      var n = getNote(ui.openId);
      if (n) archive([n.id], !n.archived);
    });
    el.dCopy.addEventListener('click', duplicate);
    el.dDelete.addEventListener('click', function () { if (ui.openId) softDelete([ui.openId]); });
    el.dRestore.addEventListener('click', function () { if (ui.openId) restore([ui.openId]); });
    el.dPurge.addEventListener('click', function () { if (ui.openId) purge([ui.openId]); });

    el.dDownload.addEventListener('click', function () {
      var n = getNote(ui.openId);
      if (!n) return;
      var text = '# ' + (n.title || 'Tanpa judul') + '\n\n' + n.body + '\n\n---\nTag: ' + (n.tags.join(', ') || '-') + '\nDibuat: ' + dtFull.format(n.createdAt) + '\nDiubah: ' + dtFull.format(n.updatedAt) + '\n';
      download(slug(n.title) + '.md', text, 'text/markdown;charset=utf-8');
      toast('Catatan diunduh sebagai markdown', { icon: '⤓' });
    });

    el.exportAll.addEventListener('click', function () {
      var payload = { app: 'NoteKu', version: 1, exportedAt: new Date().toISOString(), notes: notes, savedViews: savedViews };
      var d = new Date();
      var stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      download('noteku-ekspor-' + stamp + '.json', JSON.stringify(payload, null, 2), 'application/json');
      toast(notes.length + ' catatan diekspor', { icon: '⤓' });
    });

    el.importBtn.addEventListener('click', function () { el.importFile.click(); });

    el.importFile.addEventListener('change', function () {
      var file = el.importFile.files && el.importFile.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          var arr = Array.isArray(data) ? data : (Array.isArray(data.notes) ? data.notes : null);
          if (!arr) throw new Error('format');
          var maxOrder = notes.reduce(function (m, n) { return Math.max(m, n.order); }, 0);
          var added = 0;
          arr.forEach(function (raw) {
            if (!raw || typeof raw !== 'object') return;
            var id = raw.id && !getNote(raw.id) ? raw.id : uid();
            maxOrder += 1;
            notes.push({
              id: id,
              title: typeof raw.title === 'string' ? raw.title : '',
              body: typeof raw.body === 'string' ? raw.body : '',
              tags: Array.isArray(raw.tags) ? raw.tags.map(normTag).filter(Boolean).slice(0, 8) : [],
              color: COLORS[raw.color] ? raw.color : 'default',
              pinned: !!raw.pinned,
              archived: !!raw.archived,
              trashed: !!raw.trashed,
              createdAt: Number(raw.createdAt) || now(),
              updatedAt: Number(raw.updatedAt) || now(),
              order: maxOrder
            });
            added++;
          });
          if (!added) throw new Error('kosong');
          snapshot('impor catatan');
          persist();
          renderAll(true);
          toast(added + ' catatan diimpor', { icon: '⤒', action: 'Urungkan', onAction: undo });
        } catch (err) {
          toast('Berkas tidak dikenali. Gunakan hasil ekspor NoteKu (.json).', { kind: 'danger', icon: '!', duration: 5000 });
        }
        el.importFile.value = '';
      };
      reader.onerror = function () {
        toast('Gagal membaca berkas', { kind: 'danger', icon: '!' });
        el.importFile.value = '';
      };
      reader.readAsText(file);
    });

    document.addEventListener('keydown', function (e) {
      if (!el.modalRoot.hidden) return;
      var mod = e.ctrlKey || e.metaKey;
      var typing = isTyping(e.target);
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        clearTimeout(saveTimer);
        persist();
        setSaved(false);
        toast('Semua perubahan tersimpan', { icon: '✓', duration: 2200 });
        return;
      }
      if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); return; }
      if (mod && e.key.toLowerCase() === 'a' && !typing) {
        e.preventDefault();
        visible().forEach(function (n) { ui.selected.add(n.id); });
        renderNotes(false);
        renderBulk();
        return;
      }
      if (mod) return;
      if (e.key === '/' && !typing) { e.preventDefault(); el.search.focus(); el.search.select(); return; }
      if ((e.key === 'n' || e.key === 'N') && !typing) { e.preventDefault(); newNote(); return; }
      if (e.key === '?' && !typing) { e.preventDefault(); el.helpBtn.click(); return; }
      if (e.key === 'Escape') {
        if (el.sidebar.classList.contains('open')) { closeSidebar(); return; }
        if (ui.selected.size) { clearSelection(); return; }
        if (el.drawer.classList.contains('open')) { closeDrawer(); return; }
        if (ui.query || ui.tags.length) { ui.query = ''; ui.tags = []; el.search.value = ''; renderAll(false); }
      }
    });

    window.addEventListener('resize', updateScrim);
    window.addEventListener('beforeunload', function () { clearTimeout(saveTimer); persist(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) persist(); });

    setInterval(function () {
      if (document.hidden || dragId) return;
      renderNotes(false);
      if (ui.openId) { var n = getNote(ui.openId); if (n) stats(n); }
    }, 60000);
  }

  load();
  applyPrefs();
  bind();
  renderAll(true);
  meter();

  if (typeof fetch === 'function') {
    fetch('/api/state')
      .then(function (r) {
        if (!r.ok) throw new Error('API error');
        return r.json();
      })
      .then(function (data) {
        if (data && Array.isArray(data.notes)) {
          notes = data.notes;
          savedViews = Array.isArray(data.savedViews) ? data.savedViews : savedViews;
          if (data.prefs) Object.keys(prefs).forEach(function (k) { if (data.prefs[k] !== undefined) prefs[k] = data.prefs[k]; });
          saveLocal();
          applyPrefs();
          renderAll(true);
          meter();
        } else if (data === null) {
          persist();
        }
      })
      .catch(function () {});
  }
})();