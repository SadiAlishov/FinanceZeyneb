/* ==========================================================================
   ZEYNƏB FINANCE — ULTRA PREMIUM EDITION
   Vanilla JavaScript Application Engine (No Frameworks / No Build Tools)
   ========================================================================== */

(function () {
  'use strict';

  /* ========================================================================
     CONSTANTS & CONFIGURATION
     ======================================================================== */
  const AUTH_USERNAME = 'zeynəb';
  const AUTH_PIN = '2008';

  const STORAGE_KEYS = {
    DATA: 'zf_ultra_data_v2',
    THEME: 'zf_ultra_theme_v2',
    CURRENCY: 'zf_ultra_currency_v2',
    ANIMATIONS: 'zf_ultra_animations_v2',
    SESSION: 'zf_ultra_session_v2'
  };

  const THEMES = [
    { id: 'obsidian', name: 'Obsidian', desc: 'Premium qara · İndiqo', metaColor: '#07080a' },
    { id: 'light', name: 'Light', desc: 'Açıq ağ · Safir mavi', metaColor: '#f4f7fb' },
    { id: 'midnight', name: 'Midnight', desc: 'Tünd göy · Səma mavisi', metaColor: '#071021' },
    { id: 'emerald', name: 'Emerald', desc: 'Tünd yaşıl · Zümrüd', metaColor: '#05130f' },
    { id: 'lavender', name: 'Lavender', desc: 'Bənövşəyi · Lavanda', metaColor: '#110b1d' },
    { id: 'sand', name: 'Sand', desc: 'İsti bej · Minimalist', metaColor: '#f4eee5' }
  ];

  const CURRENCIES = {
    AZN: { code: 'AZN', symbol: '₼', position: 'suffix' },
    USD: { code: 'USD', symbol: '$', position: 'prefix' },
    EUR: { code: 'EUR', symbol: '€', position: 'suffix' },
    TRY: { code: 'TRY', symbol: '₺', position: 'suffix' }
  };

  const EXPENSE_CATEGORIES = [
    'Ərzaq',
    'Nəqliyyat',
    'Alış-veriş',
    'Təhsil',
    'Sağlamlıq',
    'Əyləncə',
    'Kommunal',
    'Digər'
  ];

  const INCOME_CATEGORIES = [
    'Maaş',
    'Freelance',
    'Hədiyyə',
    'İnvestisiya',
    'Digər gəlir'
  ];

  const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  const CATEGORY_COLORS = {
    'Ərzaq': '#10b981',
    'Nəqliyyat': '#38bdf8',
    'Alış-veriş': '#a855f7',
    'Təhsil': '#6366f1',
    'Sağlamlıq': '#f43f5e',
    'Əyləncə': '#f59e0b',
    'Kommunal': '#14b8a6',
    'Digər': '#94a3b8'
  };

  const AZ_MONTHS = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun',
    'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'
  ];

  const AZ_MONTHS_SHORT = [
    'Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn',
    'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'
  ];

  const VIEW_META = {
    dashboard: { title: 'İcmal', subtitle: 'Şəxsi maliyyə vəziyyətinizin ümumi görünüşü' },
    transactions: { title: 'Əməliyyatlar', subtitle: 'Bütün gəlir və xərclərin idarə olunması' },
    budgets: { title: 'Büdcələr', subtitle: 'Aylıq kateqoriya limitləri və xərc nəzarəti' },
    goals: { title: 'Maliyyə məqsədləri', subtitle: 'Yığım hədəflərinizin izlənməsi' },
    analytics: { title: 'Analitika', subtitle: 'Aylıq dinamika, kateqoriya bölgüsü və müqayisə' },
    settings: { title: 'Tənzimləmələr', subtitle: 'Theme Studio, valyuta və hesab idarəetməsi' }
  };

  /* ========================================================================
     SAFE STORAGE LAYER (LocalStorage + SessionStorage with Memory Fallback)
     ======================================================================== */
  const memoryStorage = {};
  let storageAvailable = true;

  function testStorage(type) {
    try {
      const store = window[type];
      const testKey = '__zf_storage_test__';
      store.setItem(testKey, '1');
      store.removeItem(testKey);
      return true;
    } catch (_) {
      return false;
    }
  }

  const hasLocalStorage = testStorage('localStorage');
  const hasSessionStorage = testStorage('sessionStorage');
  storageAvailable = hasLocalStorage;

  function safeLocalGet(key) {
    if (hasLocalStorage) {
      try {
        return window.localStorage.getItem(key);
      } catch (_) {
        storageAvailable = false;
      }
    }
    return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null;
  }

  function safeLocalSet(key, value) {
    memoryStorage[key] = value;
    if (hasLocalStorage) {
      try {
        window.localStorage.setItem(key, value);
        return true;
      } catch (_) {
        storageAvailable = false;
        showStorageWarning();
      }
    }
    return false;
  }

  function safeSessionGet(key) {
    if (hasSessionStorage) {
      try {
        return window.sessionStorage.getItem(key);
      } catch (_) {
        return memoryStorage['sess_' + key] || null;
      }
    }
    return memoryStorage['sess_' + key] || null;
  }

  function safeSessionSet(key, value) {
    memoryStorage['sess_' + key] = value;
    if (hasSessionStorage) {
      try {
        window.sessionStorage.setItem(key, value);
      } catch (_) {
        // Fallback already stored in memory
      }
    }
  }

  function safeSessionRemove(key) {
    delete memoryStorage['sess_' + key];
    if (hasSessionStorage) {
      try {
        window.sessionStorage.removeItem(key);
      } catch (_) {
        // Ignore
      }
    }
  }

  function showStorageWarning() {
    const el = document.getElementById('storage-warning');
    if (el) el.classList.remove('hidden');
  }

  /* ========================================================================
     APPLICATION STATE
     ======================================================================== */
  const state = {
    currentView: 'dashboard',
    theme: 'obsidian',
    currency: 'AZN',
    animations: true,
    transactions: [],
    budgets: [],
    goals: [],
    filters: {
      search: '',
      type: 'all',
      category: 'all',
      sort: 'date-desc'
    },
    analyticsMonth: '',
    confirmCallback: null,
    chartHoverState: {
      dashboard: null,
      analyticsBar: null
    }
  };

  /* ========================================================================
     DATE & FORMATTING UTILITIES (Timezone-Safe Local Dates)
     ======================================================================== */
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getTodayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function getCurrentMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function getOffsetMonthKey(monthKey, deltaMonths) {
    const [y, m] = monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + deltaMonths, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function getLastNMonthKeys(count, endMonthKey) {
    const keys = [];
    const base = endMonthKey || getCurrentMonthKey();
    for (let i = count - 1; i >= 0; i--) {
      keys.push(getOffsetMonthKey(base, -i));
    }
    return keys;
  }

  function makeDateInMonth(monthKey, day) {
    const [y, m] = monthKey.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const clampedDay = Math.min(Math.max(1, day), maxDay);
    return `${y}-${pad2(m)}-${pad2(clampedDay)}`;
  }

  function formatMonthLabel(monthKey, shortFormat) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return '';
    const [y, m] = monthKey.split('-').map(Number);
    const names = shortFormat ? AZ_MONTHS_SHORT : AZ_MONTHS;
    return `${names[m - 1]} ${y}`;
  }

  function formatDateDisplay(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
    const [y, m, d] = isoDate.split('-').map(Number);
    return `${pad2(d)} ${AZ_MONTHS_SHORT[m - 1]} ${y}`;
  }

  function daysUntilDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return 0;
    const [y, m, d] = isoDate.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  }

  function formatMoney(amount, options) {
    const opts = options || {};
    const num = Number(amount) || 0;
    const abs = Math.abs(num);
    const cur = CURRENCIES[state.currency] || CURRENCIES.AZN;

    const fixed = abs.toFixed(2);
    const parts = fixed.split('.');
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const formatted = `${intPart},${parts[1]}`;

    const sign = num < 0 ? '-' : (opts.showPlus && num > 0 ? '+' : '');
    if (cur.position === 'prefix') {
      return `${sign}${cur.symbol}${formatted}`;
    }
    return `${sign}${formatted} ${cur.symbol}`;
  }

  function formatShortNumber(value) {
    const abs = Math.abs(value);
    if (abs >= 1000000) return (value / 1000000).toFixed(1).replace('.0', '') + 'M';
    if (abs >= 1000) return (value / 1000).toFixed(1).replace('.0', '') + 'k';
    return String(Math.round(value));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function prefersReducedMotion() {
    return !state.animations || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ========================================================================
     DEMO DATA SEEDING (Dynamic Relative to Current Month)
     ======================================================================== */
  function createDemoData() {
    const nowKey = getCurrentMonthKey();
    const m0 = nowKey;
    const m1 = getOffsetMonthKey(nowKey, -1);
    const m2 = getOffsetMonthKey(nowKey, -2);
    const m3 = getOffsetMonthKey(nowKey, -3);
    const m4 = getOffsetMonthKey(nowKey, -4);
    const m5 = getOffsetMonthKey(nowKey, -5);

    const transactions = [
      // Current Month
      { id: 'tx_1', title: 'Aylıq əməkhaqqı', amount: 2450, date: makeDateInMonth(m0, 2), category: 'Maaş', type: 'income', note: 'Əsas iş yeri' },
      { id: 'tx_2', title: 'UI/UX dizayn layihəsi', amount: 680, date: makeDateInMonth(m0, 5), category: 'Freelance', type: 'income', note: 'Mobil tətbiq dizaynı' },
      { id: 'tx_3', title: 'Bravo Supermarket', amount: 185.5, date: makeDateInMonth(m0, 3), category: 'Ərzaq', type: 'expense', note: 'Həftəlik ərzaq alış-verişi' },
      { id: 'tx_4', title: 'İşıq, qaz və internet', amount: 94.2, date: makeDateInMonth(m0, 4), category: 'Kommunal', type: 'expense', note: 'Aylıq kommunal ödənişlər' },
      { id: 'tx_5', title: 'BakıKart və taksi', amount: 62, date: makeDateInMonth(m0, 6), category: 'Nəqliyyat', type: 'expense', note: 'Şəhərdaxili gediş-gəliş' },
      { id: 'tx_6', title: 'Onlayn ingilis dili kursu', amount: 140, date: makeDateInMonth(m0, 6), category: 'Təhsil', type: 'expense', note: 'Aylıq abunəlik' },
      { id: 'tx_7', title: 'Qış geyimi alış-verişi', amount: 230, date: makeDateInMonth(m0, 7), category: 'Alış-veriş', type: 'expense', note: 'Palto və aksesuarlar' },
      { id: 'tx_8', title: 'Kino və kafe görüşü', amount: 78.4, date: makeDateInMonth(m0, 7), category: 'Əyləncə', type: 'expense', note: 'Dostlarla axşam görüşü' },
      { id: 'tx_9', title: 'Aptek və vitaminlər', amount: 54, date: makeDateInMonth(m0, 5), category: 'Sağlamlıq', type: 'expense', note: 'Mövsümi vitamin kompleksi' },

      // Month -1
      { id: 'tx_10', title: 'Aylıq əməkhaqqı', amount: 2450, date: makeDateInMonth(m1, 2), category: 'Maaş', type: 'income', note: 'Əsas iş yeri' },
      { id: 'tx_11', title: 'Brendinq konsultasiyası', amount: 420, date: makeDateInMonth(m1, 14), category: 'Freelance', type: 'income', note: 'Loqo və stil bələdçisi' },
      { id: 'tx_12', title: 'Aylıq ərzaq xərcləri', amount: 410, date: makeDateInMonth(m1, 10), category: 'Ərzaq', type: 'expense', note: 'Supermarket və bazar' },
      { id: 'tx_13', title: 'Kommunal ödənişlər', amount: 112, date: makeDateInMonth(m1, 8), category: 'Kommunal', type: 'expense', note: 'İşıq, su, internet' },
      { id: 'tx_14', title: 'Nəqliyyat xərcləri', amount: 95, date: makeDateInMonth(m1, 18), category: 'Nəqliyyat', type: 'expense', note: 'Aylıq nəqliyyat' },
      { id: 'tx_15', title: 'Kitablar və kurs', amount: 165, date: makeDateInMonth(m1, 20), category: 'Təhsil', type: 'expense', note: 'Dizayn kitabları' },
      { id: 'tx_16', title: 'Restoran və istirahət', amount: 180, date: makeDateInMonth(m1, 25), category: 'Əyləncə', type: 'expense', note: 'Həftəsonu' },
      { id: 'tx_17', title: 'Aksesuar alış-verişi', amount: 245, date: makeDateInMonth(m1, 22), category: 'Alış-veriş', type: 'expense', note: 'Çanta' },

      // Month -2
      { id: 'tx_18', title: 'Aylıq əməkhaqqı', amount: 2300, date: makeDateInMonth(m2, 3), category: 'Maaş', type: 'income', note: 'Əsas iş yeri' },
      { id: 'tx_19', title: 'Divident gəliri', amount: 190, date: makeDateInMonth(m2, 16), category: 'İnvestisiya', type: 'income', note: 'Rüblük gəlir' },
      { id: 'tx_20', title: 'Ərzaq alış-verişi', amount: 390, date: makeDateInMonth(m2, 12), category: 'Ərzaq', type: 'expense', note: '' },
      { id: 'tx_21', title: 'Kommunal və telefon', amount: 105, date: makeDateInMonth(m2, 9), category: 'Kommunal', type: 'expense', note: '' },
      { id: 'tx_22', title: 'Stomatoloq müayinəsi', amount: 210, date: makeDateInMonth(m2, 19), category: 'Sağlamlıq', type: 'expense', note: 'Profilaktik baxış' },
      { id: 'tx_23', title: 'Payız alış-verişi', amount: 320, date: makeDateInMonth(m2, 24), category: 'Alış-veriş', type: 'expense', note: '' },

      // Month -3
      { id: 'tx_24', title: 'Aylıq əməkhaqqı', amount: 2300, date: makeDateInMonth(m3, 2), category: 'Maaş', type: 'income', note: '' },
      { id: 'tx_25', title: 'Veb sayt dizaynı', amount: 550, date: makeDateInMonth(m3, 18), category: 'Freelance', type: 'income', note: 'Landing page' },
      { id: 'tx_26', title: 'Ərzaq və market', amount: 425, date: makeDateInMonth(m3, 14), category: 'Ərzaq', type: 'expense', note: '' },
      { id: 'tx_27', title: 'Nəqliyyat', amount: 110, date: makeDateInMonth(m3, 15), category: 'Nəqliyyat', type: 'expense', note: '' },
      { id: 'tx_28', title: 'Konsert və əyləncə', amount: 240, date: makeDateInMonth(m3, 22), category: 'Əyləncə', type: 'expense', note: '' },
      { id: 'tx_29', title: 'Kommunal', amount: 98, date: makeDateInMonth(m3, 8), category: 'Kommunal', type: 'expense', note: '' },

      // Month -4
      { id: 'tx_30', title: 'Aylıq əməkhaqqı', amount: 2200, date: makeDateInMonth(m4, 2), category: 'Maaş', type: 'income', note: '' },
      { id: 'tx_31', title: 'Ad günü hədiyyəsi', amount: 300, date: makeDateInMonth(m4, 15), category: 'Hədiyyə', type: 'income', note: 'Ailədən hədiyyə' },
      { id: 'tx_32', title: 'Ərzaq xərcləri', amount: 375, date: makeDateInMonth(m4, 11), category: 'Ərzaq', type: 'expense', note: '' },
      { id: 'tx_33', title: 'Yay alış-verişi', amount: 460, date: makeDateInMonth(m4, 20), category: 'Alış-veriş', type: 'expense', note: '' },
      { id: 'tx_34', title: 'Kommunal', amount: 89, date: makeDateInMonth(m4, 7), category: 'Kommunal', type: 'expense', note: '' },

      // Month -5
      { id: 'tx_35', title: 'Aylıq əməkhaqqı', amount: 2200, date: makeDateInMonth(m5, 3), category: 'Maaş', type: 'income', note: '' },
      { id: 'tx_36', title: 'Ərzaq', amount: 360, date: makeDateInMonth(m5, 13), category: 'Ərzaq', type: 'expense', note: '' },
      { id: 'tx_37', title: 'Təhsil seminarı', amount: 290, date: makeDateInMonth(m5, 19), category: 'Təhsil', type: 'expense', note: '' },
      { id: 'tx_38', title: 'Nəqliyyat və taksi', amount: 115, date: makeDateInMonth(m5, 24), category: 'Nəqliyyat', type: 'expense', note: '' }
    ];

    const budgets = [
      { id: 'b_1', category: 'Ərzaq', limit: 450 },
      { id: 'b_2', category: 'Alış-veriş', limit: 200 },
      { id: 'b_3', category: 'Nəqliyyat', limit: 120 },
      { id: 'b_4', category: 'Kommunal', limit: 130 },
      { id: 'b_5', category: 'Təhsil', limit: 200 },
      { id: 'b_6', category: 'Əyləncə', limit: 150 }
    ];

    const futureDate = (monthsAhead) => {
      const k = getOffsetMonthKey(nowKey, monthsAhead);
      return makeDateInMonth(k, 15);
    };

    const goals = [
      { id: 'g_1', name: 'Yeni noutbuk', target: 3200, saved: 2150, deadline: futureDate(4) },
      { id: 'g_2', name: 'Avropa səyahəti', target: 4500, saved: 1850, deadline: futureDate(8) },
      { id: 'g_3', name: 'Yeni telefon', target: 2400, saved: 1920, deadline: futureDate(2) },
      { id: 'g_4', name: 'Şəxsi təhlükəsizlik fondu', target: 8000, saved: 4600, deadline: futureDate(12) }
    ];

    return { transactions, budgets, goals };
  }

  /* ========================================================================
     LOAD & SAVE STATE
     ======================================================================== */
  function loadState() {
    const savedTheme = safeLocalGet(STORAGE_KEYS.THEME);
    if (savedTheme && THEMES.some((t) => t.id === savedTheme)) {
      state.theme = savedTheme;
    }

    const savedCurrency = safeLocalGet(STORAGE_KEYS.CURRENCY);
    if (savedCurrency && CURRENCIES[savedCurrency]) {
      state.currency = savedCurrency;
    }

    const savedAnim = safeLocalGet(STORAGE_KEYS.ANIMATIONS);
    if (savedAnim === 'off') {
      state.animations = false;
    }

    const raw = safeLocalGet(STORAGE_KEYS.DATA);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.transactions) &&
          Array.isArray(parsed.budgets) &&
          Array.isArray(parsed.goals)
        ) {
          state.transactions = parsed.transactions;
          state.budgets = parsed.budgets;
          state.goals = parsed.goals;
        } else {
          seedAndSaveDemo();
        }
      } catch (_) {
        seedAndSaveDemo();
      }
    } else {
      seedAndSaveDemo();
    }

    state.analyticsMonth = getCurrentMonthKey();

    if (!storageAvailable) {
      showStorageWarning();
    }
  }

  function seedAndSaveDemo() {
    const demo = createDemoData();
    state.transactions = demo.transactions;
    state.budgets = demo.budgets;
    state.goals = demo.goals;
    saveData();
  }

  function saveData() {
    const payload = JSON.stringify({
      transactions: state.transactions,
      budgets: state.budgets,
      goals: state.goals
    });
    safeLocalSet(STORAGE_KEYS.DATA, payload);
  }

  /* ========================================================================
     TOAST NOTIFICATIONS
     ======================================================================== */
  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type || 'info'}`;
    toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add('toast-exit');
      window.setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }, 3000);
  }

  /* ========================================================================
     THEME ENGINE & ANIMATIONS TOGGLE
     ======================================================================== */
  function applyTheme(themeId, animate) {
    const themeObj = THEMES.find((t) => t.id === themeId) || THEMES[0];
    state.theme = themeObj.id;

    if (animate && !prefersReducedMotion()) {
      document.documentElement.classList.add('theme-transitioning');
      window.setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
      }, 360);
    }

    document.documentElement.setAttribute('data-theme', themeObj.id);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', themeObj.metaColor);

    safeLocalSet(STORAGE_KEYS.THEME, themeObj.id);
    renderThemeQuickMenu();
    renderThemeStudio();

    // Redraw visible charts so colors immediately adapt to new theme
    window.requestAnimationFrame(() => {
      if (state.currentView === 'dashboard') {
        renderDashboardChart(false);
      } else if (state.currentView === 'analytics') {
        renderAnalyticsCharts(false);
      }
    });
  }

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === state.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id, true);
    showToast(`Tema dəyişdirildi: ${next.name}`, 'success');
  }

  function applyAnimationsPreference(enabled) {
    state.animations = Boolean(enabled);
    document.documentElement.setAttribute('data-animations', state.animations ? 'on' : 'off');
    safeLocalSet(STORAGE_KEYS.ANIMATIONS, state.animations ? 'on' : 'off');
    const toggle = document.getElementById('animations-toggle');
    if (toggle) toggle.checked = state.animations;
  }

  function renderThemeQuickMenu() {
    const menu = document.getElementById('theme-quick-menu');
    if (!menu) return;

    menu.innerHTML = THEMES.map((t) => {
      const isActive = t.id === state.theme;
      return `
        <button type="button" class="theme-quick-item ${isActive ? 'active' : ''}" role="menuitemradio" aria-checked="${isActive}" data-pick-theme="${t.id}">
          <span class="theme-quick-left">
            <span class="theme-swatch-dot swatch-${t.id}" aria-hidden="true"></span>
            <span>${escapeHtml(t.name)}</span>
          </span>
          ${isActive ? '<span class="badge badge-active">Aktiv</span>' : ''}
        </button>
      `;
    }).join('');
  }

  function renderThemeStudio() {
    const grid = document.getElementById('theme-studio-grid');
    if (!grid) return;

    grid.innerHTML = THEMES.map((t) => {
      const isActive = t.id === state.theme;
      return `
        <button type="button" class="theme-card ${isActive ? 'active' : ''}" role="radio" aria-checked="${isActive}" data-pick-theme="${t.id}">
          <div class="theme-preview preview-${t.id}" aria-hidden="true">
            <div class="theme-preview-sidebar">
              <span class="theme-preview-dot"></span>
              <span class="theme-preview-dot"></span>
              <span class="theme-preview-dot"></span>
            </div>
            <div class="theme-preview-main">
              <div class="theme-preview-bar"></div>
              <div class="theme-preview-cards">
                <div class="theme-preview-card"></div>
                <div class="theme-preview-card"></div>
              </div>
            </div>
          </div>
          <div class="theme-card-meta">
            <div>
              <div class="theme-card-name">${escapeHtml(t.name)}</div>
              <div class="theme-card-desc">${escapeHtml(t.desc)}</div>
            </div>
            <span class="badge ${isActive ? 'badge-active' : 'badge-category'}">${isActive ? 'Aktiv' : 'Seç'}</span>
          </div>
        </button>
      `;
    }).join('');
  }

  /* ========================================================================
     LOGIN & SESSION MANAGEMENT
     ======================================================================== */
  function isAuthenticated() {
    return safeSessionGet(STORAGE_KEYS.SESSION) === 'authenticated';
  }

  function enterApp(withEntranceAnimation) {
    const loginScreen = document.getElementById('login-screen');
    const appShell = document.getElementById('app-shell');
    if (!loginScreen || !appShell) return;

    loginScreen.classList.add('hidden');
    appShell.classList.remove('hidden');

    if (withEntranceAnimation && !prefersReducedMotion()) {
      appShell.classList.add('entering');
      window.setTimeout(() => appShell.classList.remove('entering'), 650);
    }

    renderAll(true);
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    const usernameInput = document.getElementById('login-username');
    const passwordInput = document.getElementById('login-password');
    const errorBox = document.getElementById('login-error');
    const errorText = document.getElementById('login-error-text');
    const loginCard = document.getElementById('login-card');
    const successOverlay = document.getElementById('login-success');

    if (!usernameInput || !passwordInput || !loginCard) return;

    const rawUser = usernameInput.value.trim();
    const normalizedUser = rawUser.toLocaleLowerCase('az');
    const rawPin = passwordInput.value.trim();

    if (!rawUser || !rawPin) {
      errorText.textContent = 'Zəhmət olmasa istifadəçi adı və giriş kodunu daxil edin.';
      errorBox.classList.remove('hidden');
      triggerLoginShake(loginCard);
      return;
    }

    if (normalizedUser !== AUTH_USERNAME || rawPin !== AUTH_PIN) {
      errorText.textContent = 'İstifadəçi adı və ya giriş kodu yanlışdır.';
      errorBox.classList.remove('hidden');
      triggerLoginShake(loginCard);
      return;
    }

    // Valid credentials
    errorBox.classList.add('hidden');
    safeSessionSet(STORAGE_KEYS.SESSION, 'authenticated');

    if (prefersReducedMotion()) {
      enterApp(false);
      return;
    }

    if (successOverlay) successOverlay.classList.remove('hidden');

    window.setTimeout(() => {
      loginCard.classList.add('is-leaving');
      window.setTimeout(() => {
        loginCard.classList.remove('is-leaving');
        if (successOverlay) successOverlay.classList.add('hidden');
        enterApp(true);
      }, 380);
    }, 820);
  }

  function triggerLoginShake(card) {
    card.classList.remove('is-shaking');
    void card.offsetWidth;
    card.classList.add('is-shaking');
    window.setTimeout(() => card.classList.remove('is-shaking'), 420);
  }

  function handleLogout() {
    safeSessionRemove(STORAGE_KEYS.SESSION);
    closeMobileSidebar();
    closeAllModals();

    const appShell = document.getElementById('app-shell');
    const loginScreen = document.getElementById('login-screen');
    const passwordInput = document.getElementById('login-password');
    const errorBox = document.getElementById('login-error');

    if (appShell) appShell.classList.add('hidden');
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (passwordInput) {
      passwordInput.value = '';
      passwordInput.type = 'password';
    }
    if (errorBox) errorBox.classList.add('hidden');

    const toggleBtn = document.getElementById('toggle-password');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.setAttribute('aria-label', 'Şifrəni göstər');
      const eyeOpen = toggleBtn.querySelector('.eye-open');
      const eyeClosed = toggleBtn.querySelector('.eye-closed');
      if (eyeOpen) eyeOpen.classList.remove('hidden');
      if (eyeClosed) eyeClosed.classList.add('hidden');
    }

    showToast('Hesabdan təhlükəsiz çıxış edildi.', 'info');
  }

  /* ========================================================================
     NAVIGATION & MOBILE DRAWER
     ======================================================================== */
  function navigateTo(viewId) {
    if (!VIEW_META[viewId]) return;
    state.currentView = viewId;

    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.id === `view-${viewId}`);
    });

    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      const active = btn.getAttribute('data-view') === viewId;
      btn.classList.toggle('active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    if (pageTitle) pageTitle.textContent = VIEW_META[viewId].title;
    if (pageSubtitle) pageSubtitle.textContent = VIEW_META[viewId].subtitle;

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });

    if (viewId === 'dashboard') {
      renderDashboard(false);
    } else if (viewId === 'transactions') {
      renderTransactions();
    } else if (viewId === 'budgets') {
      renderBudgets();
    } else if (viewId === 'goals') {
      renderGoals();
    } else if (viewId === 'analytics') {
      renderAnalytics(true);
    } else if (viewId === 'settings') {
      renderSettings();
    }
  }

  function openMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (sidebar) sidebar.classList.add('is-open');
    if (backdrop) backdrop.classList.remove('hidden');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (sidebar) sidebar.classList.remove('is-open');
    if (backdrop) backdrop.classList.add('hidden');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  /* ========================================================================
     FINANCIAL CALCULATIONS (100% Derived from Real Transactions)
     ======================================================================== */
  function computeSummary(monthKey) {
    const targetMonth = monthKey || getCurrentMonthKey();
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let monthIncome = 0;
    let monthExpense = 0;

    for (const tx of state.transactions) {
      const amt = Number(tx.amount) || 0;
      const txMonth = (tx.date || '').slice(0, 7);

      if (tx.type === 'income') {
        totalIncome += amt;
        incomeCount++;
        if (txMonth === targetMonth) monthIncome += amt;
      } else {
        totalExpense += amt;
        expenseCount++;
        if (txMonth === targetMonth) monthExpense += amt;
      }
    }

    const totalBalance = totalIncome - totalExpense;
    const monthNet = monthIncome - monthExpense;
    const savingsRate = monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : 0;

    return {
      totalBalance,
      totalIncome,
      totalExpense,
      incomeCount,
      expenseCount,
      monthIncome,
      monthExpense,
      monthNet,
      savingsRate
    };
  }

  function getMonthlySeries(count, endMonthKey) {
    const keys = getLastNMonthKeys(count, endMonthKey);
    const map = {};
    for (const k of keys) {
      map[k] = { key: k, label: formatMonthLabel(k, true), fullLabel: formatMonthLabel(k, false), income: 0, expense: 0 };
    }

    for (const tx of state.transactions) {
      const k = (tx.date || '').slice(0, 7);
      if (map[k]) {
        const amt = Number(tx.amount) || 0;
        if (tx.type === 'income') map[k].income += amt;
        else map[k].expense += amt;
      }
    }

    return keys.map((k) => {
      const item = map[k];
      item.net = item.income - item.expense;
      item.savingsRate = item.income > 0 ? Math.round(((item.income - item.expense) / item.income) * 100) : 0;
      return item;
    });
  }

  function getCategoryExpensesForMonth(monthKey) {
    const totals = {};
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      if ((tx.date || '').slice(0, 7) !== monthKey) continue;
      totals[tx.category] = (totals[tx.category] || 0) + (Number(tx.amount) || 0);
    }
    return totals;
  }

  /* ========================================================================
     ANIMATED NUMBER COUNT-UP
     ======================================================================== */
  function animateValue(element, targetValue, formatter, shouldAnimate) {
    if (!element) return;
    if (!shouldAnimate || prefersReducedMotion()) {
      element.textContent = formatter(targetValue);
      return;
    }

    const duration = 520;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = formatter(targetValue * eased);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        element.textContent = formatter(targetValue);
      }
    }

    window.requestAnimationFrame(step);
  }

  /* ========================================================================
     RENDER: DASHBOARD
     ======================================================================== */
  function renderDashboard(animateNumbers) {
    const currentMonth = getCurrentMonthKey();
    const stats = computeSummary(currentMonth);
    const monthName = formatMonthLabel(currentMonth, false);

    animateValue(document.getElementById('kpi-total-balance'), stats.totalBalance, (v) => formatMoney(v), animateNumbers);
    animateValue(document.getElementById('kpi-total-income'), stats.totalIncome, (v) => formatMoney(v), animateNumbers);
    animateValue(document.getElementById('kpi-total-expense'), stats.totalExpense, (v) => formatMoney(v), animateNumbers);
    animateValue(document.getElementById('kpi-month-income'), stats.monthIncome, (v) => formatMoney(v), animateNumbers);
    animateValue(document.getElementById('kpi-month-expense'), stats.monthExpense, (v) => formatMoney(v), animateNumbers);
    animateValue(document.getElementById('kpi-savings-rate'), stats.savingsRate, (v) => `${Math.round(v)}%`, animateNumbers);

    const incomeCountEl = document.getElementById('kpi-income-count');
    const expenseCountEl = document.getElementById('kpi-expense-count');
    const mLabel1 = document.getElementById('kpi-month-label-1');
    const mLabel2 = document.getElementById('kpi-month-label-2');
    const savingsMeta = document.getElementById('kpi-savings-meta');

    if (incomeCountEl) incomeCountEl.textContent = `${stats.incomeCount} gəlir əməliyyatı`;
    if (expenseCountEl) expenseCountEl.textContent = `${stats.expenseCount} xərc əməliyyatı`;
    if (mLabel1) mLabel1.textContent = monthName;
    if (mLabel2) mLabel2.textContent = monthName;
    if (savingsMeta) {
      savingsMeta.textContent = stats.monthIncome > 0
        ? `Xalis yığım: ${formatMoney(stats.monthNet)}`
        : 'Cari ay üçün gəlir əlavə edilməyib';
    }

    renderDashboardBudgets(currentMonth);
    renderDashboardRecent();
    renderDashboardGoals();
    renderDashboardChart(animateNumbers);
  }

  function renderDashboardBudgets(monthKey) {
    const container = document.getElementById('dashboard-budgets-list');
    if (!container) return;

    if (state.budgets.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="empty-subtitle">Büdcə limiti təyin edilməyib.</p></div>';
      return;
    }

    const spentByCat = getCategoryExpensesForMonth(monthKey);
    const items = state.budgets.slice(0, 4);

    container.innerHTML = items.map((b) => {
      const spent = spentByCat[b.category] || 0;
      const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      const fillPct = Math.min(pct, 100);
      const statusClass = pct >= 100 ? 'is-danger' : (pct >= 75 ? 'is-warn' : 'is-safe');

      return `
        <div class="mini-progress-item">
          <div class="mini-progress-top">
            <span class="mini-progress-title">${escapeHtml(b.category)}</span>
            <span class="mini-progress-numbers">${formatMoney(spent)} / ${formatMoney(b.limit)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${statusClass}" data-progress="${fillPct}"></div>
          </div>
        </div>
      `;
    }).join('');

    applyProgressWidths(container);
  }

  function renderDashboardRecent() {
    const container = document.getElementById('dashboard-recent-list');
    if (!container) return;

    const sorted = [...state.transactions]
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id))
      .slice(0, 5);

    if (sorted.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="empty-subtitle">Hələ əməliyyat əlavə edilməyib.</p></div>';
      return;
    }

    container.innerHTML = sorted.map((tx) => {
      const isIncome = tx.type === 'income';
      return `
        <div class="recent-tx-row">
          <div class="recent-tx-left">
            <div class="tx-type-badge ${isIncome ? 'income' : 'expense'}" aria-hidden="true">
              ${isIncome ? '+' : '−'}
            </div>
            <div class="recent-tx-info">
              <div class="recent-tx-title">${escapeHtml(tx.title)}</div>
              <div class="recent-tx-meta">${escapeHtml(tx.category)} · ${formatDateDisplay(tx.date)}</div>
            </div>
          </div>
          <div class="recent-tx-amount ${isIncome ? 'text-income' : 'text-expense'}">
            ${formatMoney(isIncome ? tx.amount : -tx.amount, { showPlus: isIncome })}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDashboardGoals() {
    const container = document.getElementById('dashboard-goals-list');
    if (!container) return;

    if (state.goals.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="empty-subtitle">Hələ maliyyə məqsədi yaradılmayıb.</p></div>';
      return;
    }

    container.innerHTML = state.goals.slice(0, 4).map((g) => {
      const pct = g.target > 0 ? Math.min(Math.round((g.saved / g.target) * 100), 100) : 0;
      const statusClass = pct >= 100 ? 'is-safe' : '';

      return `
        <div class="mini-progress-item">
          <div class="mini-progress-top">
            <span class="mini-progress-title">${escapeHtml(g.name)}</span>
            <span class="mini-progress-numbers">${formatMoney(g.saved)} / ${formatMoney(g.target)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${statusClass}" data-progress="${pct}"></div>
          </div>
        </div>
      `;
    }).join('');

    applyProgressWidths(container);
  }

  function applyProgressWidths(root) {
    const bars = root.querySelectorAll('.progress-fill[data-progress]');
    bars.forEach((bar) => {
      const pct = Number(bar.getAttribute('data-progress')) || 0;
      bar.style.setProperty('--progress', `${Math.max(0, Math.min(100, pct))}%`);
    });
  }

  /* ========================================================================
     RENDER: TRANSACTIONS
     ======================================================================== */
  function populateFilterCategories() {
    const select = document.getElementById('tx-filter-category');
    if (!select) return;
    const current = state.filters.category;
    select.innerHTML = '<option value="all">Bütün kateqoriyalar</option>' +
      ALL_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    select.value = ALL_CATEGORIES.includes(current) ? current : 'all';
  }

  function getFilteredTransactions() {
    const q = state.filters.search.trim().toLocaleLowerCase('az');
    const type = state.filters.type;
    const cat = state.filters.category;
    const sort = state.filters.sort;

    let list = state.transactions.filter((tx) => {
      if (type !== 'all' && tx.type !== type) return false;
      if (cat !== 'all' && tx.category !== cat) return false;
      if (q) {
        const hay = `${tx.title} ${tx.category} ${tx.note || ''}`.toLocaleLowerCase('az');
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sort === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      if (sort === 'amount-desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (sort === 'amount-asc') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      return (b.date || '').localeCompare(a.date || '') || b.id.localeCompare(a.id);
    });

    return list;
  }

  function renderTransactions() {
    const tbody = document.getElementById('tx-table-body');
    const emptyState = document.getElementById('tx-empty-state');
    if (!tbody || !emptyState) return;

    const list = getFilteredTransactions();

    let inc = 0;
    let exp = 0;
    for (const tx of list) {
      if (tx.type === 'income') inc += Number(tx.amount) || 0;
      else exp += Number(tx.amount) || 0;
    }

    const countEl = document.getElementById('tx-filtered-count');
    const incEl = document.getElementById('tx-filtered-income');
    const expEl = document.getElementById('tx-filtered-expense');
    const netEl = document.getElementById('tx-filtered-net');

    if (countEl) countEl.textContent = String(list.length);
    if (incEl) incEl.textContent = formatMoney(inc);
    if (expEl) expEl.textContent = formatMoney(exp);
    if (netEl) netEl.textContent = formatMoney(inc - exp, { showPlus: true });

    if (list.length === 0) {
      tbody.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    tbody.innerHTML = list.map((tx) => {
      const isIncome = tx.type === 'income';
      return `
        <tr>
          <td>${formatDateDisplay(tx.date)}</td>
          <td>
            <span class="tx-title-cell">${escapeHtml(tx.title)}</span>
            ${tx.note ? `<span class="tx-note-sub">${escapeHtml(tx.note)}</span>` : ''}
          </td>
          <td><span class="badge badge-category">${escapeHtml(tx.category)}</span></td>
          <td><span class="badge ${isIncome ? 'badge-income' : 'badge-expense'}">${isIncome ? 'Gəlir' : 'Xərc'}</span></td>
          <td class="text-right ${isIncome ? 'text-income' : 'text-expense'}">
            <strong>${formatMoney(isIncome ? tx.amount : -tx.amount, { showPlus: isIncome })}</strong>
          </td>
          <td class="text-right">
            <div class="table-actions">
              <button type="button" class="icon-btn-sm" data-edit-tx="${escapeHtml(tx.id)}" aria-label="Əməliyyatı redaktə et" title="Redaktə et">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button type="button" class="icon-btn-sm icon-btn-danger" data-delete-tx="${escapeHtml(tx.id)}" aria-label="Əməliyyatı sil" title="Sil">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  /* ========================================================================
     RENDER: BUDGETS
     ======================================================================== */
  function renderBudgets() {
    const grid = document.getElementById('budgets-grid');
    const emptyState = document.getElementById('budgets-empty-state');
    const caption = document.getElementById('budgets-month-caption');
    if (!grid || !emptyState) return;

    const currentMonth = getCurrentMonthKey();
    if (caption) {
      caption.textContent = `${formatMonthLabel(currentMonth, false)} ayı üzrə kateqoriya limitləri və real xərclər`;
    }

    const spentByCat = getCategoryExpensesForMonth(currentMonth);
    let totalLimit = 0;
    let totalSpent = 0;

    for (const b of state.budgets) {
      totalLimit += Number(b.limit) || 0;
      totalSpent += spentByCat[b.category] || 0;
    }

    const totalRemaining = totalLimit - totalSpent;
    const totalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

    const limitEl = document.getElementById('budget-total-limit');
    const spentEl = document.getElementById('budget-total-spent');
    const remEl = document.getElementById('budget-total-remaining');
    const pctEl = document.getElementById('budget-total-percent');

    if (limitEl) limitEl.textContent = formatMoney(totalLimit);
    if (spentEl) spentEl.textContent = formatMoney(totalSpent);
    if (remEl) {
      remEl.textContent = formatMoney(totalRemaining);
      remEl.className = totalRemaining < 0 ? 'text-expense' : 'text-income';
    }
    if (pctEl) pctEl.textContent = `${totalPct}%`;

    if (state.budgets.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = state.budgets.map((b) => {
      const spent = spentByCat[b.category] || 0;
      const remaining = b.limit - spent;
      const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
      const fillPct = Math.min(pct, 100);
      const isExceeded = spent > b.limit;
      const statusClass = isExceeded ? 'is-danger' : (pct >= 75 ? 'is-warn' : 'is-safe');

      return `
        <article class="entity-card ${isExceeded ? 'is-exceeded' : ''}">
          <div class="entity-card-top">
            <div>
              <h3 class="entity-title">${escapeHtml(b.category)}</h3>
              <p class="entity-meta">Aylıq büdcə limiti</p>
            </div>
            <div class="table-actions">
              <button type="button" class="icon-btn-sm" data-edit-budget="${escapeHtml(b.id)}" aria-label="Büdcəni redaktə et" title="Redaktə et">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button type="button" class="icon-btn-sm icon-btn-danger" data-delete-budget="${escapeHtml(b.id)}" aria-label="Büdcəni sil" title="Sil">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="entity-metrics">
            <div class="entity-metric">
              <span class="entity-metric-label">Limit</span>
              <span class="entity-metric-val">${formatMoney(b.limit)}</span>
            </div>
            <div class="entity-metric">
              <span class="entity-metric-label">Xərclənmiş</span>
              <span class="entity-metric-val text-expense">${formatMoney(spent)}</span>
            </div>
            <div class="entity-metric">
              <span class="entity-metric-label">${isExceeded ? 'Artıq xərc' : 'Qalan'}</span>
              <span class="entity-metric-val ${isExceeded ? 'text-expense' : 'text-income'}">${formatMoney(Math.abs(remaining))}</span>
            </div>
          </div>

          <div>
            <div class="entity-progress-row">
              <span>İstifadə səviyyəsi</span>
              <strong>${pct}%</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${statusClass}" data-progress="${fillPct}"></div>
            </div>
          </div>

          ${isExceeded ? `
            <div class="alert-inline" role="alert">
              <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <span>Aylıq limit ${formatMoney(Math.abs(remaining))} aşılıb!</span>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');

    applyProgressWidths(grid);
  }

  /* ========================================================================
     RENDER: FINANCIAL GOALS
     ======================================================================== */
  function renderGoals() {
    const grid = document.getElementById('goals-grid');
    const emptyState = document.getElementById('goals-empty-state');
    if (!grid || !emptyState) return;

    let totalTarget = 0;
    let totalSaved = 0;
    for (const g of state.goals) {
      totalTarget += Number(g.target) || 0;
      totalSaved += Number(g.saved) || 0;
    }

    const overallPct = totalTarget > 0 ? Math.min(Math.round((totalSaved / totalTarget) * 100), 100) : 0;

    const countEl = document.getElementById('goals-count');
    const targetEl = document.getElementById('goals-total-target');
    const savedEl = document.getElementById('goals-total-saved');
    const pctEl = document.getElementById('goals-overall-percent');

    if (countEl) countEl.textContent = String(state.goals.length);
    if (targetEl) targetEl.textContent = formatMoney(totalTarget);
    if (savedEl) savedEl.textContent = formatMoney(totalSaved);
    if (pctEl) pctEl.textContent = `${overallPct}%`;

    if (state.goals.length === 0) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      return;
    }

    emptyState.classList.add('hidden');
    grid.innerHTML = state.goals.map((g) => {
      const pct = g.target > 0 ? Math.min(Math.round((g.saved / g.target) * 100), 100) : 0;
      const remaining = Math.max(0, g.target - g.saved);
      const isDone = g.saved >= g.target;
      const daysLeft = daysUntilDate(g.deadline);
      const deadlineLabel = isDone
        ? 'Hədəf tamamlandı'
        : (daysLeft >= 0 ? `${daysLeft} gün qalıb` : `${Math.abs(daysLeft)} gün gecikib`);

      return `
        <article class="entity-card">
          <div class="entity-card-top">
            <div>
              <h3 class="entity-title">${escapeHtml(g.name)}</h3>
              <p class="entity-meta">Hədəf tarixi: ${formatDateDisplay(g.deadline)} · ${deadlineLabel}</p>
            </div>
            <div class="table-actions">
              <button type="button" class="icon-btn-sm" data-edit-goal="${escapeHtml(g.id)}" aria-label="Məqsədi redaktə et" title="Redaktə et">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
              <button type="button" class="icon-btn-sm icon-btn-danger" data-delete-goal="${escapeHtml(g.id)}" aria-label="Məqsədi sil" title="Sil">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="entity-metrics">
            <div class="entity-metric">
              <span class="entity-metric-label">Hədəf</span>
              <span class="entity-metric-val">${formatMoney(g.target)}</span>
            </div>
            <div class="entity-metric">
              <span class="entity-metric-label">Yığılmış</span>
              <span class="entity-metric-val text-income">${formatMoney(g.saved)}</span>
            </div>
            <div class="entity-metric">
              <span class="entity-metric-label">Qalıq</span>
              <span class="entity-metric-val">${formatMoney(remaining)}</span>
            </div>
          </div>

          <div>
            <div class="entity-progress-row">
              <span>Tamamlanma</span>
              <strong>${pct}%</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${isDone ? 'is-safe' : ''}" data-progress="${pct}"></div>
            </div>
          </div>

          <div class="entity-card-footer">
            <span class="badge ${isDone ? 'badge-income' : 'badge-active'}">${isDone ? 'Tamamlandı' : 'Davam edir'}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-fund-goal="${escapeHtml(g.id)}">
              + Yığım əlavə et
            </button>
          </div>
        </article>
      `;
    }).join('');

    applyProgressWidths(grid);
  }

  /* ========================================================================
     RENDER: ANALYTICS & RESPONSIVE CANVAS CHARTS
     ======================================================================== */
  function populateAnalyticsMonths() {
    const select = document.getElementById('analytics-month-select');
    if (!select) return;

    const monthSet = new Set(getLastNMonthKeys(6, getCurrentMonthKey()));
    for (const tx of state.transactions) {
      if (tx.date && /^\d{4}-\d{2}/.test(tx.date)) {
        monthSet.add(tx.date.slice(0, 7));
      }
    }

    const sortedMonths = Array.from(monthSet).sort((a, b) => b.localeCompare(a));
    if (!monthSet.has(state.analyticsMonth)) {
      state.analyticsMonth = sortedMonths[0] || getCurrentMonthKey();
    }

    select.innerHTML = sortedMonths.map((k) =>
      `<option value="${k}">${escapeHtml(formatMonthLabel(k, false))}</option>`
    ).join('');
    select.value = state.analyticsMonth;
  }

  function renderAnalytics(animateCharts) {
    populateAnalyticsMonths();
    const selectedMonth = state.analyticsMonth || getCurrentMonthKey();
    const prevMonth = getOffsetMonthKey(selectedMonth, -1);

    const curStats = computeSummary(selectedMonth);
    const prevStats = computeSummary(prevMonth);

    const incEl = document.getElementById('an-month-income');
    const expEl = document.getElementById('an-month-expense');
    const netEl = document.getElementById('an-month-net');
    const savEl = document.getElementById('an-savings-rate');
    const incDiffEl = document.getElementById('an-income-diff');
    const expDiffEl = document.getElementById('an-expense-diff');
    const topCatEl = document.getElementById('an-top-category');
    const topCatAmtEl = document.getElementById('an-top-category-amount');
    const donutSub = document.getElementById('an-donut-subtitle');

    if (incEl) incEl.textContent = formatMoney(curStats.monthIncome);
    if (expEl) expEl.textContent = formatMoney(curStats.monthExpense);
    if (netEl) {
      netEl.textContent = formatMoney(curStats.monthNet, { showPlus: true });
      netEl.className = `kpi-value ${curStats.monthNet >= 0 ? 'text-income' : 'text-expense'}`;
    }
    if (savEl) savEl.textContent = `Yığım faizi: ${curStats.savingsRate}%`;

    if (incDiffEl) incDiffEl.textContent = formatComparisonText(curStats.monthIncome, prevStats.monthIncome);
    if (expDiffEl) expDiffEl.textContent = formatComparisonText(curStats.monthExpense, prevStats.monthExpense);
    if (donutSub) donutSub.textContent = `${formatMonthLabel(selectedMonth, false)} üzrə paylanma`;

    const catMap = getCategoryExpensesForMonth(selectedMonth);
    const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

    if (catEntries.length > 0) {
      if (topCatEl) topCatEl.textContent = catEntries[0][0];
      if (topCatAmtEl) topCatAmtEl.textContent = formatMoney(catEntries[0][1]);
    } else {
      if (topCatEl) topCatEl.textContent = 'Məlumat yoxdur';
      if (topCatAmtEl) topCatAmtEl.textContent = formatMoney(0);
    }

    // Comparison Table
    const compBody = document.getElementById('analytics-comparison-body');
    if (compBody) {
      const series = getMonthlySeries(6, selectedMonth).reverse();
      compBody.innerHTML = series.map((row) => `
        <tr>
          <td><strong>${escapeHtml(row.fullLabel)}</strong></td>
          <td class="text-right text-income">${formatMoney(row.income)}</td>
          <td class="text-right text-expense">${formatMoney(row.expense)}</td>
          <td class="text-right ${row.net >= 0 ? 'text-income' : 'text-expense'}"><strong>${formatMoney(row.net, { showPlus: true })}</strong></td>
          <td class="text-right">${row.savingsRate}%</td>
        </tr>
      `).join('');
    }

    renderAnalyticsCharts(animateCharts);
  }

  function formatComparisonText(current, previous) {
    if (previous <= 0 && current <= 0) return 'Əvvəlki ayla müqayisə: 0%';
    if (previous <= 0) return 'Əvvəlki ayla müqayisə: Yeni aktivlik';
    const pct = Math.round(((current - previous) / previous) * 100);
    const sign = pct > 0 ? '+' : '';
    return `Əvvəlki ayla müqayisə: ${sign}${pct}%`;
  }

  function getThemeChartColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      income: styles.getPropertyValue('--income').trim() || '#10b981',
      expense: styles.getPropertyValue('--expense').trim() || '#f43f5e',
      accent: styles.getPropertyValue('--accent').trim() || '#6366f1',
      textSecondary: styles.getPropertyValue('--text-secondary').trim() || '#94a3b8',
      textMuted: styles.getPropertyValue('--text-muted').trim() || '#64748b',
      grid: styles.getPropertyValue('--chart-grid').trim() || 'rgba(255,255,255,0.08)',
      surface: styles.getPropertyValue('--bg-surface').trim() || '#0e1015'
    };
  }

  function setupHiDPICanvas(canvas) {
    if (!canvas || !canvas.parentElement) return null;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(220, Math.floor(rect.width));
    const height = Math.max(180, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawRoundedBar(ctx, x, y, w, h, r) {
    if (h <= 0 || w <= 0) return;
    const radius = Math.min(r, w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function drawGroupedBarChart(canvasId, series, animate) {
    const canvas = document.getElementById(canvasId);
    const setup = setupHiDPICanvas(canvas);
    if (!setup) return;

    const { ctx, width, height } = setup;
    const colors = getThemeChartColors();
    const maxVal = Math.max(100, ...series.map((s) => Math.max(s.income, s.expense))) * 1.15;

    const padLeft = width < 380 ? 40 : 52;
    const padRight = 14;
    const padTop = 16;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // Store bar hit areas for interactive tooltips
    const hitRegions = [];

    function renderFrame(progress) {
      ctx.clearRect(0, 0, width, height);

      // Grid lines & Y-axis labels
      const ticks = 4;
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "Inter", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      for (let i = 0; i <= ticks; i++) {
        const ratio = i / ticks;
        const y = padTop + plotH - ratio * plotH;
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.stroke();

        ctx.fillStyle = colors.textMuted;
        ctx.fillText(formatShortNumber(maxVal * ratio), padLeft - 8, y);
      }

      // Bars
      const groupW = plotW / series.length;
      const barGap = Math.max(4, Math.min(8, groupW * 0.1));
      const barW = Math.max(8, Math.min(24, (groupW - barGap * 3) / 2));

      hitRegions.length = 0;

      series.forEach((item, idx) => {
        const centerX = padLeft + idx * groupW + groupW / 2;
        const incH = (item.income / maxVal) * plotH * progress;
        const expH = (item.expense / maxVal) * plotH * progress;

        const xInc = centerX - barW - barGap / 2;
        const xExp = centerX + barGap / 2;

        ctx.fillStyle = colors.income;
        drawRoundedBar(ctx, xInc, padTop + plotH - incH, barW, incH, 5);

        ctx.fillStyle = colors.expense;
        drawRoundedBar(ctx, xExp, padTop + plotH - expH, barW, expH, 5);

        // X-axis label
        ctx.fillStyle = colors.textSecondary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const shortLbl = width < 380 ? item.label.split(' ')[0] : item.label;
        ctx.fillText(shortLbl, centerX, padTop + plotH + 10);

        hitRegions.push({
          x: padLeft + idx * groupW,
          w: groupW,
          centerX,
          topY: padTop + plotH - Math.max(incH, expH),
          item
        });
      });
    }

    canvas._hitRegions = hitRegions;

    if (!animate || prefersReducedMotion()) {
      renderFrame(1);
      return;
    }

    const duration = 560;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      renderFrame(eased);
      if (p < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  function renderDashboardChart(animate) {
    const series = getMonthlySeries(6, getCurrentMonthKey());
    drawGroupedBarChart('dashboard-cashflow-chart', series, animate);
  }

  function renderAnalyticsCharts(animate) {
    const selectedMonth = state.analyticsMonth || getCurrentMonthKey();
    const series = getMonthlySeries(6, selectedMonth);
    drawGroupedBarChart('analytics-bar-chart', series, animate);
    renderDonutChart(selectedMonth, animate);
  }

  function renderDonutChart(monthKey, animate) {
    const canvas = document.getElementById('analytics-donut-chart');
    const legendEl = document.getElementById('analytics-donut-legend');
    const centerTotalEl = document.getElementById('an-donut-total');
    if (!canvas || !legendEl) return;

    const catMap = getCategoryExpensesForMonth(monthKey);
    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, v]) => sum + v, 0);

    if (centerTotalEl) centerTotalEl.textContent = formatMoney(total);

    const setup = setupHiDPICanvas(canvas);
    if (!setup) return;

    const { ctx, width, height } = setup;
    const colors = getThemeChartColors();
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 - 12;
    const thickness = Math.max(20, radius * 0.28);

    if (entries.length === 0 || total <= 0) {
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.arc(cx, cy, radius - thickness / 2, 0, Math.PI * 2);
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = thickness;
      ctx.stroke();

      legendEl.innerHTML = '<p class="empty-subtitle">Bu ay üçün xərc qeydə alınmayıb.</p>';
      return;
    }

    legendEl.innerHTML = entries.map(([cat, val]) => {
      const pct = Math.round((val / total) * 100);
      const color = CATEGORY_COLORS[cat] || colors.accent;
      return `
        <div class="donut-legend-row">
          <div class="donut-legend-left">
            <span class="donut-color-dot" data-color="${escapeHtml(color)}"></span>
            <span class="donut-cat-name">${escapeHtml(cat)}</span>
          </div>
          <div class="donut-legend-right">
            <strong>${formatMoney(val)}</strong>
            <span class="donut-pct">${pct}%</span>
          </div>
        </div>
      `;
    }).join('');

    // Apply legend dot colors via style property
    legendEl.querySelectorAll('.donut-color-dot[data-color]').forEach((dot) => {
      dot.style.backgroundColor = dot.getAttribute('data-color');
    });

    function drawFrame(progress) {
      ctx.clearRect(0, 0, width, height);
      let startAngle = -Math.PI / 2;

      entries.forEach(([cat, val]) => {
        const sliceAngle = (val / total) * Math.PI * 2 * progress;
        const endAngle = startAngle + sliceAngle;

        ctx.beginPath();
        ctx.arc(cx, cy, radius - thickness / 2, startAngle, endAngle);
        ctx.strokeStyle = CATEGORY_COLORS[cat] || colors.accent;
        ctx.lineWidth = thickness;
        ctx.lineCap = 'butt';
        ctx.stroke();

        startAngle = endAngle;
      });
    }

    if (!animate || prefersReducedMotion()) {
      drawFrame(1);
      return;
    }

    const duration = 560;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      drawFrame(eased);
      if (p < 1) window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  function bindChartTooltip(canvasId, tooltipId) {
    const canvas = document.getElementById(canvasId);
    const tooltip = document.getElementById(tooltipId);
    if (!canvas || !tooltip) return;

    function handlePointer(event) {
      const regions = canvas._hitRegions;
      if (!regions || regions.length === 0) return;

      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const match = regions.find((r) => x >= r.x && x <= r.x + r.w);

      if (!match) {
        tooltip.classList.add('hidden');
        return;
      }

      tooltip.innerHTML = `
        <strong>${escapeHtml(match.item.fullLabel)}</strong><br>
        Gəlir: <span class="text-income">${formatMoney(match.item.income)}</span><br>
        Xərc: <span class="text-expense">${formatMoney(match.item.expense)}</span>
      `;
      const clampedX = Math.max(76, Math.min(rect.width - 76, match.centerX));
      const clampedY = Math.max(58, match.topY);
      tooltip.style.left = `${clampedX}px`;
      tooltip.style.top = `${clampedY}px`;
      tooltip.classList.remove('hidden');
    }

    canvas.addEventListener('mousemove', handlePointer);
    canvas.addEventListener('click', handlePointer);
    canvas.addEventListener('mouseleave', () => tooltip.classList.add('hidden'));
  }

  /* ========================================================================
     RENDER: SETTINGS
     ======================================================================== */
  function renderSettings() {
    const curBadge = document.getElementById('settings-active-currency');
    const statsEl = document.getElementById('settings-record-stats');
    const curSelect = document.getElementById('currency-select');
    const animToggle = document.getElementById('animations-toggle');

    if (curBadge) curBadge.textContent = state.currency;
    if (statsEl) {
      statsEl.textContent = `${state.transactions.length} əməliyyat · ${state.budgets.length} büdcə · ${state.goals.length} məqsəd`;
    }
    if (curSelect) curSelect.value = state.currency;
    if (animToggle) animToggle.checked = state.animations;
    renderThemeStudio();
  }

  function renderAll(animateNumbers) {
    populateFilterCategories();
    renderThemeQuickMenu();
    renderThemeStudio();
    renderDashboard(animateNumbers);
    renderTransactions();
    renderBudgets();
    renderGoals();
    renderAnalytics(false);
    renderSettings();
  }

  /* ========================================================================
     MODALS MANAGEMENT
     ======================================================================== */
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    const firstInput = modal.querySelector('input:not([type="hidden"]), select, button.btn-primary');
    if (firstInput) {
      window.setTimeout(() => firstInput.focus(), 60);
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add('hidden');

    const anyOpen = document.querySelector('.modal-overlay:not(.hidden)');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.add('hidden'));
    document.body.style.overflow = '';
  }

  function openConfirmModal(title, message, onConfirm) {
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    state.confirmCallback = onConfirm;
    openModal('confirm-modal');
  }

  /* ========================================================================
     TRANSACTION MODAL & CRUD
     ======================================================================== */
  function populateTxCategories(type, selectedCategory) {
    const select = document.getElementById('tx-category');
    if (!select) return;
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    select.innerHTML = list.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (selectedCategory && list.includes(selectedCategory)) {
      select.value = selectedCategory;
    }
  }

  function setTxModalType(type, selectedCategory) {
    const typeInput = document.getElementById('tx-type');
    if (typeInput) typeInput.value = type;

    document.querySelectorAll('#tx-modal .segment-btn').forEach((btn) => {
      const active = btn.getAttribute('data-tx-type') === type;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    populateTxCategories(type, selectedCategory);
  }

  function openTransactionModal(txId) {
    const titleEl = document.getElementById('tx-modal-title');
    const idInput = document.getElementById('tx-id');
    const nameInput = document.getElementById('tx-title');
    const amountInput = document.getElementById('tx-amount');
    const dateInput = document.getElementById('tx-date');
    const noteInput = document.getElementById('tx-note');
    const errorEl = document.getElementById('tx-form-error');

    if (errorEl) errorEl.classList.add('hidden');

    if (txId) {
      const tx = state.transactions.find((t) => t.id === txId);
      if (!tx) return;
      if (titleEl) titleEl.textContent = 'Əməliyyatı redaktə et';
      if (idInput) idInput.value = tx.id;
      setTxModalType(tx.type, tx.category);
      if (nameInput) nameInput.value = tx.title;
      if (amountInput) amountInput.value = String(tx.amount);
      if (dateInput) dateInput.value = tx.date;
      if (noteInput) noteInput.value = tx.note || '';
    } else {
      if (titleEl) titleEl.textContent = 'Yeni əməliyyat';
      if (idInput) idInput.value = '';
      setTxModalType('expense');
      if (nameInput) nameInput.value = '';
      if (amountInput) amountInput.value = '';
      if (dateInput) dateInput.value = getTodayISO();
      if (noteInput) noteInput.value = '';
    }

    openModal('tx-modal');
  }

  function handleTxSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('tx-id').value.trim();
    const type = document.getElementById('tx-type').value === 'income' ? 'income' : 'expense';
    const title = document.getElementById('tx-title').value.trim();
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const date = document.getElementById('tx-date').value.trim();
    const category = document.getElementById('tx-category').value;
    const note = document.getElementById('tx-note').value.trim();
    const errorEl = document.getElementById('tx-form-error');

    if (!title) {
      showFormError(errorEl, 'Əməliyyat adını daxil edin.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showFormError(errorEl, 'Məbləğ 0-dan böyük olmalıdır.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      showFormError(errorEl, 'Düzgün tarix seçin.');
      return;
    }

    const record = {
      id: id || generateId('tx'),
      title,
      amount: Math.round(amount * 100) / 100,
      date,
      category,
      type,
      note
    };

    if (id) {
      const idx = state.transactions.findIndex((t) => t.id === id);
      if (idx !== -1) state.transactions[idx] = record;
      showToast('Əməliyyat yeniləndi.', 'success');
    } else {
      state.transactions.unshift(record);
      showToast('Yeni əməliyyat əlavə edildi.', 'success');
    }

    saveData();
    closeModal('tx-modal');
    renderAll(false);
  }

  function deleteTransaction(txId) {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    openConfirmModal(
      'Əməliyyatı sil',
      `"${tx.title}" əməliyyatını (${formatMoney(tx.amount)}) silmək istədiyinizə əminsiniz?`,
      () => {
        state.transactions = state.transactions.filter((t) => t.id !== txId);
        saveData();
        renderAll(false);
        showToast('Əməliyyat silindi.', 'info');
      }
    );
  }

  /* ========================================================================
     BUDGET MODAL & CRUD
     ======================================================================== */
  function openBudgetModal(budgetId) {
    const titleEl = document.getElementById('budget-modal-title');
    const idInput = document.getElementById('budget-id');
    const catSelect = document.getElementById('budget-category');
    const limitInput = document.getElementById('budget-limit');
    const errorEl = document.getElementById('budget-form-error');

    if (errorEl) errorEl.classList.add('hidden');

    if (catSelect) {
      catSelect.innerHTML = EXPENSE_CATEGORIES.map(
        (c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`
      ).join('');
    }

    if (budgetId) {
      const b = state.budgets.find((item) => item.id === budgetId);
      if (!b) return;
      if (titleEl) titleEl.textContent = 'Büdcə limitini redaktə et';
      if (idInput) idInput.value = b.id;
      if (catSelect) catSelect.value = b.category;
      if (limitInput) limitInput.value = String(b.limit);
    } else {
      if (titleEl) titleEl.textContent = 'Yeni büdcə limiti';
      if (idInput) idInput.value = '';
      // Select first unused category if available
      const used = new Set(state.budgets.map((b) => b.category));
      const firstUnused = EXPENSE_CATEGORIES.find((c) => !used.has(c)) || EXPENSE_CATEGORIES[0];
      if (catSelect) catSelect.value = firstUnused;
      if (limitInput) limitInput.value = '';
    }

    openModal('budget-modal');
  }

  function handleBudgetSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('budget-id').value.trim();
    const category = document.getElementById('budget-category').value;
    const limit = parseFloat(document.getElementById('budget-limit').value);
    const errorEl = document.getElementById('budget-form-error');

    if (!Number.isFinite(limit) || limit <= 0) {
      showFormError(errorEl, 'Aylıq limit 0-dan böyük olmalıdır.');
      return;
    }

    const duplicate = state.budgets.find((b) => b.category === category && b.id !== id);
    if (duplicate) {
      showFormError(errorEl, `"${category}" kateqoriyası üçün artıq büdcə limiti mövcuddur.`);
      return;
    }

    const record = {
      id: id || generateId('b'),
      category,
      limit: Math.round(limit * 100) / 100
    };

    if (id) {
      const idx = state.budgets.findIndex((b) => b.id === id);
      if (idx !== -1) state.budgets[idx] = record;
      showToast('Büdcə limiti yeniləndi.', 'success');
    } else {
      state.budgets.push(record);
      showToast('Yeni büdcə limiti əlavə edildi.', 'success');
    }

    saveData();
    closeModal('budget-modal');
    renderAll(false);
  }

  function deleteBudget(budgetId) {
    const b = state.budgets.find((item) => item.id === budgetId);
    if (!b) return;
    openConfirmModal(
      'Büdcəni sil',
      `"${b.category}" kateqoriyası üzrə aylıq büdcə limitini silmək istəyirsiniz?`,
      () => {
        state.budgets = state.budgets.filter((item) => item.id !== budgetId);
        saveData();
        renderAll(false);
        showToast('Büdcə silindi.', 'info');
      }
    );
  }

  /* ========================================================================
     GOALS MODAL, DEPOSIT & CRUD
     ======================================================================== */
  function openGoalModal(goalId) {
    const titleEl = document.getElementById('goal-modal-title');
    const idInput = document.getElementById('goal-id');
    const nameInput = document.getElementById('goal-name');
    const targetInput = document.getElementById('goal-target');
    const savedInput = document.getElementById('goal-saved');
    const deadlineInput = document.getElementById('goal-deadline');
    const errorEl = document.getElementById('goal-form-error');

    if (errorEl) errorEl.classList.add('hidden');

    if (goalId) {
      const g = state.goals.find((item) => item.id === goalId);
      if (!g) return;
      if (titleEl) titleEl.textContent = 'Məqsədi redaktə et';
      if (idInput) idInput.value = g.id;
      if (nameInput) nameInput.value = g.name;
      if (targetInput) targetInput.value = String(g.target);
      if (savedInput) savedInput.value = String(g.saved);
      if (deadlineInput) deadlineInput.value = g.deadline;
    } else {
      if (titleEl) titleEl.textContent = 'Yeni maliyyə məqsədi';
      if (idInput) idInput.value = '';
      if (nameInput) nameInput.value = '';
      if (targetInput) targetInput.value = '';
      if (savedInput) savedInput.value = '0';
      if (deadlineInput) deadlineInput.value = makeDateInMonth(getOffsetMonthKey(getCurrentMonthKey(), 6), 15);
    }

    openModal('goal-modal');
  }

  function handleGoalSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('goal-id').value.trim();
    const name = document.getElementById('goal-name').value.trim();
    const target = parseFloat(document.getElementById('goal-target').value);
    const saved = parseFloat(document.getElementById('goal-saved').value);
    const deadline = document.getElementById('goal-deadline').value.trim();
    const errorEl = document.getElementById('goal-form-error');

    if (!name) {
      showFormError(errorEl, 'Məqsəd adını daxil edin.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      showFormError(errorEl, 'Hədəf məbləği 0-dan böyük olmalıdır.');
      return;
    }
    if (!Number.isFinite(saved) || saved < 0) {
      showFormError(errorEl, 'Yığılmış məbləğ mənfi ola bilməz.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
      showFormError(errorEl, 'Hədəf tarixini seçin.');
      return;
    }

    const record = {
      id: id || generateId('g'),
      name,
      target: Math.round(target * 100) / 100,
      saved: Math.round(saved * 100) / 100,
      deadline
    };

    if (id) {
      const idx = state.goals.findIndex((g) => g.id === id);
      if (idx !== -1) state.goals[idx] = record;
      showToast('Maliyyə məqsədi yeniləndi.', 'success');
    } else {
      state.goals.push(record);
      showToast('Yeni maliyyə məqsədi yaradıldı.', 'success');
    }

    saveData();
    closeModal('goal-modal');
    renderAll(false);
  }

  function openGoalFundModal(goalId) {
    const g = state.goals.find((item) => item.id === goalId);
    if (!g) return;
    const idInput = document.getElementById('goal-fund-id');
    const subEl = document.getElementById('goal-fund-subtitle');
    const amtInput = document.getElementById('goal-fund-amount');
    const errEl = document.getElementById('goal-fund-error');

    if (idInput) idInput.value = g.id;
    if (subEl) subEl.textContent = `"${g.name}" — cari yığım: ${formatMoney(g.saved)} / ${formatMoney(g.target)}`;
    if (amtInput) amtInput.value = '';
    if (errEl) errEl.classList.add('hidden');

    openModal('goal-fund-modal');
  }

  function handleGoalFundSubmit(event) {
    event.preventDefault();
    const id = document.getElementById('goal-fund-id').value.trim();
    const amount = parseFloat(document.getElementById('goal-fund-amount').value);
    const errEl = document.getElementById('goal-fund-error');

    if (!Number.isFinite(amount) || amount <= 0) {
      showFormError(errEl, 'Əlavə ediləcək məbləğ 0-dan böyük olmalıdır.');
      return;
    }

    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;

    goal.saved = Math.round((goal.saved + amount) * 100) / 100;
    saveData();
    closeModal('goal-fund-modal');
    renderAll(false);
    showToast(`"${goal.name}" məqsədinə ${formatMoney(amount)} əlavə edildi.`, 'success');
  }

  function deleteGoal(goalId) {
    const g = state.goals.find((item) => item.id === goalId);
    if (!g) return;
    openConfirmModal(
      'Məqsədi sil',
      `"${g.name}" maliyyə məqsədini silmək istədiyinizə əminsiniz?`,
      () => {
        state.goals = state.goals.filter((item) => item.id !== goalId);
        saveData();
        renderAll(false);
        showToast('Maliyyə məqsədi silindi.', 'info');
      }
    );
  }

  function showFormError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  /* ========================================================================
     CSV EXPORT (UTF-8 BOM for Full Azerbaijani Character Support)
     ======================================================================== */
  function escapeCsvCell(value) {
    const str = String(value == null ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportTransactionsCsv() {
    if (state.transactions.length === 0) {
      showToast('İxrac ediləcək əməliyyat yoxdur.', 'warning');
      return;
    }

    const headers = ['Tarix', 'Əməliyyat adı', 'Kateqoriya', 'Növ', `Məbləğ (${state.currency})`, 'Qeyd'];
    const sorted = [...state.transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const rows = sorted.map((tx) => [
      tx.date,
      tx.title,
      tx.category,
      tx.type === 'income' ? 'Gəlir' : 'Xərc',
      (Number(tx.amount) || 0).toFixed(2),
      tx.note || ''
    ]);

    const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const bom = '\uFEFF';
    const blob = new Blob([bom + csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `Zeyneb_Finance_Hesabat_${getTodayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast('CSV hesabatı uğurla ixrac edildi.', 'success');
  }

  /* ========================================================================
     EVENT BINDINGS
     ======================================================================== */
  function bindEvents() {
    // Storage warning close
    const closeWarn = document.getElementById('close-storage-warning');
    if (closeWarn) {
      closeWarn.addEventListener('click', () => {
        const banner = document.getElementById('storage-warning');
        if (banner) banner.classList.add('hidden');
      });
    }

    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);

    const togglePwd = document.getElementById('toggle-password');
    if (togglePwd) {
      togglePwd.addEventListener('click', () => {
        const pwd = document.getElementById('login-password');
        if (!pwd) return;
        const showing = pwd.type === 'text';
        pwd.type = showing ? 'password' : 'text';
        togglePwd.setAttribute('aria-pressed', String(!showing));
        togglePwd.setAttribute('aria-label', showing ? 'Şifrəni göstər' : 'Şifrəni gizlət');
        const eyeOpen = togglePwd.querySelector('.eye-open');
        const eyeClosed = togglePwd.querySelector('.eye-closed');
        if (eyeOpen) eyeOpen.classList.toggle('hidden', !showing);
        if (eyeClosed) eyeClosed.classList.toggle('hidden', showing);
      });
    }

    const loginThemeBtn = document.getElementById('login-theme-btn');
    if (loginThemeBtn) loginThemeBtn.addEventListener('click', cycleTheme);

    // Navigation (Sidebar + Bottom Nav + Jump Links)
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        if (view) navigateTo(view);
      });
    });

    document.querySelectorAll('[data-nav-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-nav-jump');
        if (view) navigateTo(view);
      });
    });

    // Mobile Sidebar Drawer
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebarCloseBtn = document.getElementById('sidebar-close-btn');
    const sidebarBackdrop = document.getElementById('sidebar-backdrop');
    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', openMobileSidebar);
    if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeMobileSidebar);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Header Actions
    const headerAddTx = document.getElementById('header-add-tx-btn');
    if (headerAddTx) headerAddTx.addEventListener('click', () => openTransactionModal());

    const headerProfile = document.getElementById('header-profile-btn');
    if (headerProfile) headerProfile.addEventListener('click', () => navigateTo('settings'));

    // Quick Theme Menu
    const headerThemeBtn = document.getElementById('header-theme-btn');
    const themeQuickMenu = document.getElementById('theme-quick-menu');
    if (headerThemeBtn && themeQuickMenu) {
      headerThemeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = !themeQuickMenu.classList.contains('hidden');
        themeQuickMenu.classList.toggle('hidden', isOpen);
        headerThemeBtn.setAttribute('aria-expanded', String(!isOpen));
      });

      document.addEventListener('click', (e) => {
        if (!themeQuickMenu.classList.contains('hidden') && !themeQuickMenu.contains(e.target) && e.target !== headerThemeBtn) {
          themeQuickMenu.classList.add('hidden');
          headerThemeBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Delegated Theme Pick (Quick Menu + Theme Studio)
    document.addEventListener('click', (e) => {
      const themeBtn = e.target.closest('[data-pick-theme]');
      if (themeBtn) {
        const picked = themeBtn.getAttribute('data-pick-theme');
        if (picked) {
          applyTheme(picked, true);
          const themeObj = THEMES.find((t) => t.id === picked);
          if (themeObj) showToast(`${themeObj.name} teması tətbiq edildi.`, 'success');
          if (themeQuickMenu) themeQuickMenu.classList.add('hidden');
          if (headerThemeBtn) headerThemeBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });

    // Logout buttons
    const sidebarLogout = document.getElementById('sidebar-logout-btn');
    const settingsLogout = document.getElementById('settings-logout-btn');
    if (sidebarLogout) sidebarLogout.addEventListener('click', handleLogout);
    if (settingsLogout) settingsLogout.addEventListener('click', handleLogout);

    // Transactions toolbar & actions
    const txAddBtn = document.getElementById('tx-add-btn');
    if (txAddBtn) txAddBtn.addEventListener('click', () => openTransactionModal());

    const txSearch = document.getElementById('tx-search');
    if (txSearch) {
      txSearch.addEventListener('input', (e) => {
        state.filters.search = e.target.value;
        renderTransactions();
      });
    }

    const txFilterType = document.getElementById('tx-filter-type');
    if (txFilterType) {
      txFilterType.addEventListener('change', (e) => {
        state.filters.type = e.target.value;
        renderTransactions();
      });
    }

    const txFilterCat = document.getElementById('tx-filter-category');
    if (txFilterCat) {
      txFilterCat.addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        renderTransactions();
      });
    }

    const txSort = document.getElementById('tx-sort');
    if (txSort) {
      txSort.addEventListener('change', (e) => {
        state.filters.sort = e.target.value;
        renderTransactions();
      });
    }

    // CSV Export buttons
    const txCsvBtn = document.getElementById('tx-export-csv-btn');
    const anCsvBtn = document.getElementById('analytics-export-csv-btn');
    const setCsvBtn = document.getElementById('settings-export-csv-btn');
    if (txCsvBtn) txCsvBtn.addEventListener('click', exportTransactionsCsv);
    if (anCsvBtn) anCsvBtn.addEventListener('click', exportTransactionsCsv);
    if (setCsvBtn) setCsvBtn.addEventListener('click', exportTransactionsCsv);

    // Budgets & Goals Add buttons
    const budgetAddBtn = document.getElementById('budget-add-btn');
    if (budgetAddBtn) budgetAddBtn.addEventListener('click', () => openBudgetModal());

    const goalAddBtn = document.getElementById('goal-add-btn');
    if (goalAddBtn) goalAddBtn.addEventListener('click', () => openGoalModal());

    // Analytics month selector
    const anMonthSelect = document.getElementById('analytics-month-select');
    if (anMonthSelect) {
      anMonthSelect.addEventListener('change', (e) => {
        state.analyticsMonth = e.target.value;
        renderAnalytics(true);
      });
    }

    // Settings controls
    const currencySelect = document.getElementById('currency-select');
    if (currencySelect) {
      currencySelect.addEventListener('change', (e) => {
        if (CURRENCIES[e.target.value]) {
          state.currency = e.target.value;
          safeLocalSet(STORAGE_KEYS.CURRENCY, state.currency);
          renderAll(false);
          showToast(`Valyuta formatı ${state.currency} olaraq yeniləndi.`, 'success');
        }
      });
    }

    const animToggle = document.getElementById('animations-toggle');
    if (animToggle) {
      animToggle.addEventListener('change', (e) => {
        applyAnimationsPreference(e.target.checked);
        showToast(e.target.checked ? 'Animasiyalar aktiv edildi.' : 'Animasiyalar deaktiv edildi.', 'info');
      });
    }

    const restoreDemoBtn = document.getElementById('restore-demo-btn');
    if (restoreDemoBtn) {
      restoreDemoBtn.addEventListener('click', () => {
        openConfirmModal(
          'Demo məlumatlarını bərpa et',
          'Mövcud əməliyyat, büdcə və məqsədlər nümunə məlumatlarla əvəz olunacaq. Davam edilsin?',
          () => {
            seedAndSaveDemo();
            renderAll(true);
            showToast('Demo məlumatları bərpa edildi.', 'success');
          }
        );
      });
    }

    const clearAllBtn = document.getElementById('clear-all-data-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        openConfirmModal(
          'Bütün məlumatları sil',
          'Bütün əməliyyatlar, büdcə limitləri və maliyyə məqsədləri birdəfəlik silinəcək. Əminsiniz?',
          () => {
            state.transactions = [];
            state.budgets = [];
            state.goals = [];
            saveData();
            renderAll(false);
            showToast('Bütün məlumatlar silindi.', 'warning');
          }
        );
      });
    }

    // Delegated Table / Card Action Buttons (Edit / Delete / Fund)
    document.addEventListener('click', (e) => {
      const editTx = e.target.closest('[data-edit-tx]');
      if (editTx) return openTransactionModal(editTx.getAttribute('data-edit-tx'));

      const delTx = e.target.closest('[data-delete-tx]');
      if (delTx) return deleteTransaction(delTx.getAttribute('data-delete-tx'));

      const editBudget = e.target.closest('[data-edit-budget]');
      if (editBudget) return openBudgetModal(editBudget.getAttribute('data-edit-budget'));

      const delBudget = e.target.closest('[data-delete-budget]');
      if (delBudget) return deleteBudget(delBudget.getAttribute('data-delete-budget'));

      const editGoal = e.target.closest('[data-edit-goal]');
      if (editGoal) return openGoalModal(editGoal.getAttribute('data-edit-goal'));

      const delGoal = e.target.closest('[data-delete-goal]');
      if (delGoal) return deleteGoal(delGoal.getAttribute('data-delete-goal'));

      const fundGoal = e.target.closest('[data-fund-goal]');
      if (fundGoal) return openGoalFundModal(fundGoal.getAttribute('data-fund-goal'));
    });

    // Modal Forms & Segmented Control
    document.querySelectorAll('#tx-modal .segment-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-tx-type');
        setTxModalType(type);
      });
    });

    const txForm = document.getElementById('tx-form');
    if (txForm) txForm.addEventListener('submit', handleTxSubmit);

    const budgetForm = document.getElementById('budget-form');
    if (budgetForm) budgetForm.addEventListener('submit', handleBudgetSubmit);

    const goalForm = document.getElementById('goal-form');
    if (goalForm) goalForm.addEventListener('submit', handleGoalSubmit);

    const goalFundForm = document.getElementById('goal-fund-form');
    if (goalFundForm) goalFundForm.addEventListener('submit', handleGoalFundSubmit);

    const confirmActionBtn = document.getElementById('confirm-modal-action');
    if (confirmActionBtn) {
      confirmActionBtn.addEventListener('click', () => {
        const cb = state.confirmCallback;
        state.confirmCallback = null;
        closeModal('confirm-modal');
        if (typeof cb === 'function') cb();
      });
    }

    // Modal Close Buttons & Backdrop Click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    // Keyboard Accessibility (Escape)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
        closeMobileSidebar();
        if (themeQuickMenu) themeQuickMenu.classList.add('hidden');
        if (headerThemeBtn) headerThemeBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Chart Tooltips
    bindChartTooltip('dashboard-cashflow-chart', 'dashboard-chart-tooltip');
    bindChartTooltip('analytics-bar-chart', 'analytics-bar-tooltip');

    // Responsive Chart Redraw on Window Resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!isAuthenticated()) return;
        if (state.currentView === 'dashboard') {
          renderDashboardChart(false);
        } else if (state.currentView === 'analytics') {
          renderAnalyticsCharts(false);
        }
      }, 120);
    });
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  function init() {
    loadState();
    applyTheme(state.theme, false);
    applyAnimationsPreference(state.animations);
    bindEvents();

    if (isAuthenticated()) {
      enterApp(false);
    } else {
      const loginScreen = document.getElementById('login-screen');
      const appShell = document.getElementById('app-shell');
      if (loginScreen) loginScreen.classList.remove('hidden');
      if (appShell) appShell.classList.add('hidden');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
