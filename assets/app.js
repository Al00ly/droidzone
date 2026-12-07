/* DroidZone — shared frontend logic (no dependencies) */
(function () {
  'use strict';

  var PAGE_SIZE = 24;

  var I18N = {
    en: {
      dir: 'ltr', lang: 'en',
      home: 'Home', apps: 'Apps', games: 'Games',
      searchPlaceholder: 'Search apps, games, developers…',
      search: 'Search',
      heroTitle: 'Discover Android apps & games',
      heroSub: 'Automatically updated daily from official open sources (F-Droid & GitHub). Free, open-source, and privacy-friendly.',
      featured: 'Featured',
      latestApps: 'Latest apps',
      latestGames: 'Latest games',
      viewAll: 'View all',
      categories: 'Categories',
      all: 'All',
      importStatus: 'Import status',
      lastImport: 'Last successful import',
      totalApps: 'Apps',
      totalGames: 'Games',
      updated: 'Updated',
      skipped: 'Skipped',
      errors: 'Errors',
      never: 'Never',
      details: 'Details',
      get: 'Get',
      officialSource: 'Official source',
      version: 'Version',
      size: 'Size',
      minAndroid: 'Minimum Android',
      updatedAt: 'Updated',
      developer: 'Developer',
      category: 'Category',
      package: 'Package',
      source: 'Source',
      screenshots: 'Screenshots',
      description: 'Description',
      related: 'Related',
      sortNewest: 'Newest first',
      sortOldest: 'Oldest first',
      sortName: 'Name A–Z',
      sort: 'Sort',
      loadMore: 'Load more',
      showing: 'Showing',
      of: 'of',
      noResults: 'No results found. Try a different search or category.',
      loading: 'Loading…',
      downloadNote: 'DroidZone lists official sources only and does not host APK files. Use the official source link to download safely.',
      back: 'Back',
      theme: 'Theme',
      language: 'Language',
      footerNote: 'Metadata from F-Droid & GitHub. No APK files are hosted here.',
      homeMeta: 'DroidZone — discover Android apps and games, updated daily from official open sources.',
      appsMeta: 'Browse Android apps on DroidZone — automatically updated from F-Droid and GitHub.',
      gamesMeta: 'Browse Android games on DroidZone — automatically updated from F-Droid and GitHub.',
      about: 'About', contact: 'Contact', privacy: 'Privacy', terms: 'Terms', disclaimer: 'Disclaimer', dmca: 'DMCA',
      allRights: 'All rights reserved.',
      directApk: 'Direct .apk',
      // Category translations
      cat_Tools: 'Tools', cat_Productivity: 'Productivity', cat_Education: 'Education', cat_Communication: 'Communication', cat_Photography: 'Photography', cat_Multimedia: 'Multimedia', cat_Security: 'Security', cat_Lifestyle: 'Lifestyle', cat_Personalization: 'Personalization',
      cat_Action: 'Action', cat_Adventure: 'Adventure', cat_Arcade: 'Arcade', cat_Puzzle: 'Puzzle', cat_Racing: 'Racing', cat_Strategy: 'Strategy', cat_Simulation: 'Simulation', cat_Casual: 'Casual',
    },
    ar: {
      dir: 'rtl', lang: 'ar',
      home: 'الرئيسية', apps: 'التطبيقات', games: 'الألعاب',
      searchPlaceholder: 'ابحث عن تطبيقات وألعاب ومطورين…',
      search: 'بحث',
      heroTitle: 'اكتشف تطبيقات وألعاب أندرويد',
      heroSub: 'يُحدَّث تلقائيًا يوميًا من مصادر مفتوحة رسمية (F-Droid وGitHub). مجاني ومفتوح المصدر ويحترم الخصوصية.',
      featured: 'مميزة',
      latestApps: 'أحدث التطبيقات',
      latestGames: 'أحدث الألعاب',
      viewAll: 'عرض الكل',
      categories: 'الفئات',
      all: 'الكل',
      importStatus: 'حالة الاستيراد',
      lastImport: 'آخر استيراد ناجح',
      totalApps: 'التطبيقات',
      totalGames: 'الألعاب',
      updated: 'مُحدَّثة',
      skipped: 'متخطاة',
      errors: 'أخطاء',
      never: 'أبدًا',
      details: 'التفاصيل',
      get: 'تنزيل التطبيق',
      officialSource: 'المصدر الرسمي',
      version: 'الإصدار',
      size: 'الحجم',
      minAndroid: 'أندرويد الأدنى',
      updatedAt: 'آخر تحديث',
      developer: 'المطور',
      category: 'الفئة',
      package: 'الحزمة',
      source: 'المصدر',
      screenshots: 'لقطات الشاشة',
      description: 'الوصف',
      related: 'ذات صلة',
      sortNewest: 'الأحدث أولًا',
      sortOldest: 'الأقدم أولًا',
      sortName: 'الاسم أ–ي',
      sort: 'ترتيب',
      loadMore: 'عرض المزيد',
      showing: 'عرض',
      of: 'من',
      noResults: 'لا توجد نتائج. جرّب بحثًا أو فئة مختلفة.',
      loading: 'جارٍ التحميل…',
      downloadNote: 'يعرض DroidZone المصادر الرسمية فقط ولا يستضيف ملفات APK. استخدم رابط المصدر الرسمي للتحميل بأمان.',
      back: 'رجوع',
      theme: 'المظهر',
      language: 'اللغة',
      footerNote: 'البيانات من F-Droid وGitHub. لا تُستضاف هنا ملفات APK.',
      homeMeta: 'DroidZone — اكتشف تطبيقات وألعاب أندرويد، تُحدَّث يوميًا من مصادر مفتوحة رسمية.',
      appsMeta: 'تصفح تطبيقات أندرويد على DroidZone — تُحدَّث تلقائيًا من F-Droid وGitHub.',
      gamesMeta: 'تصفح ألعاب أندرويد على DroidZone — تُحدَّث تلقائيًا من F-Droid وGitHub.',
      about: 'من نحن', contact: 'اتصل بنا', privacy: 'سياسة الخصوصية', terms: 'الشروط والأحكام', disclaimer: 'إخلاء المسؤولية', dmca: 'DMCA',
      allRights: 'جميع الحقوق محفوظة.',
      directApk: 'تحميل مباشر .apk',
      cat_Tools: 'أدوات', cat_Productivity: 'إنتاجية', cat_Education: 'تعليم', cat_Communication: 'تواصل', cat_Photography: 'تصوير', cat_Multimedia: 'وسائط', cat_Security: 'أمان', cat_Lifestyle: 'نمط حياة', cat_Personalization: 'تخصيص',
      cat_Action: 'أكشن', cat_Adventure: 'مغامرات', cat_Arcade: 'أركيد', cat_Puzzle: 'ألغاز', cat_Racing: 'سباق', cat_Strategy: 'استراتيجية', cat_Simulation: 'محاكاة', cat_Casual: 'كاجوال',
    }
  };

  var APP_CATEGORIES = ['Communication', 'Multimedia', 'Photography', 'Productivity', 'Education', 'Lifestyle', 'Personalization', 'Security', 'Tools'];
  var GAME_CATEGORIES = ['Puzzle', 'Casual', 'Action', 'Adventure', 'Arcade', 'Racing', 'Strategy', 'Simulation']; // most common first
  var CATEGORY_I18N = {
    en: { Tools: 'Tools', Productivity: 'Productivity', Education: 'Education', Communication: 'Communication', Photography: 'Photography', Multimedia: 'Multimedia', Security: 'Security', Lifestyle: 'Lifestyle', Personalization: 'Personalization', Action: 'Action', Adventure: 'Adventure', Arcade: 'Arcade', Puzzle: 'Puzzle', Racing: 'Racing', Strategy: 'Strategy', Simulation: 'Simulation', Casual: 'Casual' },
    ar: { Tools: 'أدوات', Productivity: 'إنتاجية', Education: 'تعليم', Communication: 'تواصل', Photography: 'تصوير', Multimedia: 'وسائط', Security: 'أمان', Lifestyle: 'نمط حياة', Personalization: 'تخصيص', Action: 'أكشن', Adventure: 'مغامرات', Arcade: 'أركيد', Puzzle: 'ألغاز', Racing: 'سباق', Strategy: 'استراتيجية', Simulation: 'محاكاة', Casual: 'كاجوال' }
  };
  function catLabel(cat) { var lang = getLang(); var map = CATEGORY_I18N[getLang()] || CATEGORY_I18N.en; return map[cat] || cat; }

  // Footer/legal page keys will be handled via static bilingual HTML; no JS needed

  function getLang() {
    try { return localStorage.getItem('dz-lang') || 'ar'; } catch (e) { return 'ar'; }
  }
  function t(key) { return (I18N[getLang()] && I18N[getLang()][key]) || I18N.en[key] || key; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function displayName(item) {
    var lang = getLang();
    if (lang === 'ar' && item.nameAr) return item.nameAr;
    return item.name || '';
  }
  function displayDesc(item) {
    var lang = getLang();
    if (lang === 'ar' && item.descriptionAr) return item.descriptionAr;
    return item.description || '';
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return esc(iso);
    try { return d.toLocaleDateString(getLang() === 'ar' ? 'ar' : 'en', { year: 'numeric', month: 'short', day: 'numeric' }); }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  function fmtDateTime(iso) {
    if (!iso) return t('never');
    var d = new Date(iso);
    if (isNaN(d.getTime())) return esc(iso);
    try { return d.toLocaleString(getLang() === 'ar' ? 'ar' : 'en', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return d.toISOString(); }
  }
  function initial(name) {
    var s = String(name || '?').trim();
    return s ? s.charAt(0).toUpperCase() : '?';
  }
  function fetchJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }

  // ---------- Theme ----------
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem('dz-theme'); } catch (e) {}
    var theme = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️' : '🌙';
      btn.setAttribute('aria-label', t('theme'));
      btn.addEventListener('click', function () {
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('dz-theme', next); } catch (e) {}
        btn.textContent = next === 'dark' ? '☀️' : '🌙';
      });
    }
  }

  // ---------- Language ----------
  function applyLang() {
    var lang = getLang();
    var pack = I18N[lang] || I18N.en;
    document.documentElement.lang = pack.lang;
    document.documentElement.dir = pack.dir;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (pack[key]) el.textContent = pack[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-ph');
      if (pack[key]) el.setAttribute('placeholder', pack[key]);
    });
    var btn = document.getElementById('lang-toggle');
    if (btn) btn.textContent = lang === 'ar' ? 'EN' : 'عربي';
    var page = document.body.getAttribute('data-page');
    var metaKey = page === 'apps' ? 'appsMeta' : page === 'games' ? 'gamesMeta' : 'homeMeta';
    var meta = document.querySelector('meta[name="description"]');
    if (meta && pack[metaKey]) meta.setAttribute('content', pack[metaKey]);
    document.title = 'DroidZone — ' + (page === 'apps' ? pack.apps : page === 'games' ? pack.games : pack.heroTitle);
  }
  function initLang() {
    var btn = document.getElementById('lang-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = getLang() === 'ar' ? 'en' : 'ar';
        try { localStorage.setItem('dz-lang', next); } catch (e) {}
        applyLang();
        // Re-render current page
        initPage(true);
      });
    }
    applyLang();
  }

  // ---------- Cards ----------
  function cardHtml(item) {
    var name = displayName(item);
    var desc = displayDesc(item);
    var icon = item.icon
      ? '<img class="card-icon" src="' + esc(item.icon) + '" alt="' + esc(name) + '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="card-icon-fallback" style="display:none">' + esc(initial(name)) + '</span>'
      : '<span class="card-icon-fallback">' + esc(initial(name)) + '</span>';
    var badges = '';
    if (item.category) badges += '<span class="badge badge-cat">' + esc(catLabel(item.category)) + '</span>';
    if (item.version) badges += '<span class="badge">v' + esc(item.version) + '</span>';
    if (item.featured) badges += '<span class="badge">★ ' + esc(t('featured')) + '</span>';
    return '' +
      '<article class="card">' +
        '<div class="card-top">' + icon +
          '<div><h3><a href="app.html?id=' + encodeURIComponent(item.id) + '">' + esc(name) + '</a></h3>' +
          '<div class="dev">' + esc(item.developer || '') + '</div></div>' +
        '</div>' +
        '<p class="desc">' + esc(desc) + '</p>' +
        '<div class="card-meta">' + badges + '</div>' +
        '<div class="card-actions">' +
          '<a class="btn btn-sm btn-primary" href="app.html?id=' + encodeURIComponent(item.id) + '">' + esc(t('get')) + '</a>' +
        '</div>' +
      '</article>';
  }

  function sortItems(items, mode) {
    var arr = items.slice();
    if (mode === 'name') arr.sort(function (a, b) { return displayName(a).localeCompare(displayName(b)); });
    else if (mode === 'oldest') arr.sort(function (a, b) { return new Date(a.updatedAt || 0) - new Date(b.updatedAt || 0); });
    else arr.sort(function (a, b) { return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0); });
    return arr;
  }
  function filterItems(items, query, category) {
    var q = String(query || '').trim().toLowerCase();
    return items.filter(function (it) {
      if (category && category !== 'all' && it.category !== category) return false;
      if (!q) return true;
      var hay = [it.name, it.nameAr, it.developer, it.packageName, it.category, it.description, it.descriptionAr].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  // ---------- List page (apps/games) ----------
  function renderListPage(allItems, categories) {
    var grid = document.getElementById('grid');
    var chipsWrap = document.getElementById('chips');
    var searchInput = document.getElementById('filter-search');
    var sortSelect = document.getElementById('sort');
    var countLabel = document.getElementById('count');
    var loadMoreBtn = document.getElementById('load-more');
    if (!grid) return;
    var state = { query: '', category: 'all', sort: 'newest', shown: PAGE_SIZE };
    // init from URL params
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('q')) { state.query = params.get('q'); if (searchInput) searchInput.value = state.query; }
      if (params.get('category')) state.category = params.get('category');
    } catch (e) {}
    function renderChips() {
      if (!chipsWrap) return;
      var cats = ['all'].concat(categories);
      chipsWrap.innerHTML = cats.map(function (c) {
        var label = c === 'all' ? t('all') : catLabel(c);
        var active = state.category === c ? ' active' : '';
        return '<button type="button" class="chip' + active + '" data-cat="' + esc(c) + '">' + esc(label) + '</button>';
      }).join('');
      chipsWrap.querySelectorAll('.chip').forEach(function (btn) {
        btn.addEventListener('click', function () { state.category = btn.getAttribute('data-cat'); state.shown = PAGE_SIZE; render(); });
      });
    }
    function render() {
      renderChips();
      var filtered = filterItems(allItems, state.query, state.category);
      var sorted = sortItems(filtered, state.sort);
      var visible = sorted.slice(0, state.shown);
      if (!visible.length) {
        grid.innerHTML = '<div class="empty">' + esc(t('noResults')) + '</div>';
      } else {
        grid.innerHTML = visible.map(cardHtml).join('');
      }
      if (countLabel) countLabel.textContent = t('showing') + ' ' + visible.length + ' ' + t('of') + ' ' + sorted.length;
      if (loadMoreBtn) {
        loadMoreBtn.style.display = sorted.length > state.shown ? '' : 'none';
        loadMoreBtn.textContent = t('loadMore');
      }
    }
    if (searchInput) searchInput.addEventListener('input', function () { state.query = searchInput.value; state.shown = PAGE_SIZE; render(); });
    if (sortSelect) sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; render(); });
    if (loadMoreBtn) loadMoreBtn.addEventListener('click', function () { state.shown += PAGE_SIZE; render(); });
    render();
  }

  // ---------- Home page ----------
  function renderHome(apps, games, status) {
    var featuredWrap = document.getElementById('featured-grid');
    var appsWrap = document.getElementById('latest-apps');
    var gamesWrap = document.getElementById('latest-games');
    var statsApps = document.getElementById('stat-apps');
    var statsGames = document.getElementById('stat-games');
    var statsUpdated = document.getElementById('stat-updated');
    if (statsApps) statsApps.textContent = apps.length;
    if (statsGames) statsGames.textContent = games.length;
    if (statsUpdated) statsUpdated.textContent = fmtDate(status && status.lastSuccessfulImport);
    var featured = apps.concat(games).filter(function (x) { return x.featured; });
    if (!featured.length) featured = sortItems(apps.concat(games), 'newest').slice(0, 8);
    if (featuredWrap) featuredWrap.innerHTML = featured.slice(0, 8).map(cardHtml).join('');
    if (appsWrap) appsWrap.innerHTML = sortItems(apps, 'newest').slice(0, 8).map(cardHtml).join('');
    if (gamesWrap) gamesWrap.innerHTML = sortItems(games, 'newest').slice(0, 8).map(cardHtml).join('');
    renderStatus(status);
  }

  function renderStatus(status) {
    var wrap = document.getElementById('status-grid');
    if (!wrap) return;
    if (!status) { wrap.innerHTML = '<div class="empty">' + esc(t('loading')) + '</div>'; return; }
    var items = [
      [t('lastImport'), fmtDateTime(status.lastSuccessfulImport)],
      [t('totalApps'), status.totalApps != null ? status.totalApps : '—'],
      [t('totalGames'), status.totalGames != null ? status.totalGames : '—'],
      [t('updated'), status.updated != null ? status.updated : '—'],
      [t('skipped'), status.skipped != null ? status.skipped : '—'],
      [t('errors'), status.errors != null ? status.errors : '—'],
    ];
    wrap.innerHTML = items.map(function (pair) {
      return '<div class="status-item"><b>' + esc(pair[1]) + '</b><span>' + esc(pair[0]) + '</span></div>';
    }).join('');
  }

  // ---------- Detail page ----------
  function renderDetail(allItems) {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var item = allItems.filter(function (x) { return x.id === id; })[0];
    var wrap = document.getElementById('detail');
    if (!wrap) return;
    if (!item) {
      wrap.innerHTML = '<div class="empty">' + esc(t('noResults')) + '</div>';
      return;
    }
    document.title = displayName(item) + ' — DroidZone';
    var name = displayName(item);
    var desc = displayDesc(item);
    var icon = item.icon
      ? '<img class="detail-icon" src="' + esc(item.icon) + '" alt="' + esc(name) + '" onerror="this.style.display=\'none\'">'
      : '<span class="card-icon-fallback" style="width:96px;height:96px;font-size:2.2rem">' + esc(initial(name)) + '</span>';
    var shots = (item.screenshots || []).map(function (s) {
      return '<img src="' + esc(s) + '" alt="' + esc(name) + '" loading="lazy">';
    }).join('');
    var rows = [
      [t('developer'), item.developer || '—'],
      [t('category'), catLabel(item.category) || '—'],
      [t('version'), item.version || '—'],
      [t('size'), item.fileSize || '—'],
      [t('minAndroid'), item.minimumAndroid || '—'],
      [t('updatedAt'), fmtDate(item.updatedAt)],
      [t('package'), item.packageName || '—'],
      [t('source'), item.sourceName || '—'],
    ].map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');
    var related = allItems.filter(function (x) {
      return x.id !== item.id && x.contentType === item.contentType && x.category === item.category;
    }).slice(0, 4);
    if (related.length < 4) {
      var extra = allItems.filter(function (x) {
        return x.id !== item.id && x.contentType === item.contentType && related.indexOf(x) === -1;
      }).slice(0, 4 - related.length);
      related = related.concat(extra);
    }
    wrap.innerHTML =
      '<p><a href="javascript:history.back()">' + esc(t('back')) + '</a></p>' +
      '<div class="detail-head">' + icon +
        '<div class="detail-title"><h1>' + esc(name) + '</h1>' +
        '<div class="dev">' + esc(item.developer || '') + ' · ' + esc(item.category || '') + '</div>' +
        '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
          (item.storeUrl ? '<a class="btn ' + (item.sourceName === 'F-Droid' ? 'btn-info' : 'btn-danger') + '" href="' + esc(item.storeUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t('officialSource')) + ' ↗</a>' : '') +
          ((item.downloadUrls && item.downloadUrls.length ? item.downloadUrls : (item.downloadUrl ? [item.downloadUrl] : [])).map(function(u, i){ var lbl = (item.downloadUrls && item.downloadUrls.length>1) ? t('directApk')+' '+(i+1) : t('directApk'); var isFdroidMirror = u.indexOf('f-droid')!==-1 || u.indexOf('fdroid')!==-1 || u.indexOf('tetaneutral')!==-1 || u.indexOf('agdsn')!==-1 || u.indexOf('fau.de')!==-1; var isIzzy = u.indexOf('izzy')!==-1 || u.indexOf('codeberg')!==-1; var src = u.indexOf('github')!==-1 ? ' (GitHub)' : isFdroidMirror ? ' (F-Droid)' : isIzzy ? ' (IzzyOnDroid)' : ''; return '<a class="btn btn-primary" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" download>'+esc(lbl+src)+' ⬇</a>'; }).join('')) +
          (item.sourceUrl && item.sourceUrl !== item.storeUrl ? '<a class="btn" href="' + esc(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(t('source')) + '</a>' : '') +
        '</div></div>' +
      '</div>' +
      '<div class="notice">' + esc(t('downloadNote')) + '</div>' +
      '<h2>' + esc(t('description')) + '</h2>' +
      '<div class="detail-body">' + esc(desc || '—') + '</div>' +
      (shots ? '<h2>' + esc(t('screenshots')) + '</h2><div class="screenshots">' + shots + '</div>' : '') +
      '<table class="meta-table">' + rows + '</table>' +
      '<h2>' + esc(t('related')) + '</h2>' +
      '<div class="grid">' + related.map(cardHtml).join('') + '</div>';
  }

  // ---------- Page init ----------
  function initPage(rerender) {
    var page = document.body.getAttribute('data-page');
    if (!page) return;
    var loadingEls = document.querySelectorAll('.loading');
    loadingEls.forEach(function (el) { el.textContent = t('loading'); });
    Promise.all([
      fetchJson('src/data/apps.json').catch(function () { return []; }),
      fetchJson('src/data/games.json').catch(function () { return []; }),
      fetchJson('src/data/import-status.json').catch(function () { return null; }),
    ]).then(function (results) {
      var apps = Array.isArray(results[0]) ? results[0] : [];
      var games = Array.isArray(results[1]) ? results[1] : [];
      var status = results[2];
      var all = apps.concat(games);
      if (page === 'home') renderHome(apps, games, status);
      else if (page === 'apps') { renderStatus(status); renderListPage(apps, APP_CATEGORIES); }
      else if (page === 'games') { renderStatus(status); renderListPage(games, GAME_CATEGORIES); }
      else if (page === 'detail') renderDetail(all);
    }).catch(function () {
      var wrap = document.getElementById('grid') || document.getElementById('detail');
      if (wrap) wrap.innerHTML = '<div class="empty">' + esc(t('noResults')) + '</div>';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initLang();
    initPage(false);
    // Header search -> go to apps page with query
    var headerSearch = document.getElementById('header-search');
    var headerForm = document.getElementById('header-search-form');
    if (headerForm && headerSearch) {
      headerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = headerSearch.value.trim();
        window.location.href = 'apps.html' + (q ? '?q=' + encodeURIComponent(q) : '');
      });
    }
  });
})();
