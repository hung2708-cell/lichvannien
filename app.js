/**
 * Controller giao diện Web App Lịch Vạn Niên & Lịch 12 Tháng (2027 – 2050)
 * Hỗ trợ đầy đủ 24 năm Âm–Dương lịch, Tờ Block cổ truyền, Toàn cảnh 12 tháng,
 * Đổi ngày 1900–2100 và Sổ Ghi Chú từng ngày (thêm/sửa/hoàn thành/xóa/lọc/xuất-nhập JSON).
 * Không phụ thuộc thư viện ngoài — hoạt động hoàn toàn offline.
 */
(function () {
  'use strict';

  var LE = window.LunarEngine;
  var STORAGE_KEY = 'lich_van_nien_2027_notes_v1';
  var UI_STATE_KEY = 'lich_van_nien_ui_state_v1';
  var nowBoot = new Date();
  var MIN_YEAR = 1900;
  var MAX_YEAR = 2100;

  var CATEGORY_META = {
    personal: { label: 'Cá nhân', cls: 'note-cat-badge--personal' },
    work: { label: 'Công việc', cls: 'note-cat-badge--work' },
    family: { label: 'Gia đình', cls: 'note-cat-badge--family' },
    event: { label: 'Sự kiện / Giỗ chạp', cls: 'note-cat-badge--event' },
    important: { label: 'Quan trọng', cls: 'note-cat-badge--important' }
  };

  function getTodayObj() {
    var d = new Date();
    return { d: d.getDate(), m: d.getMonth() + 1, y: d.getFullYear() };
  }

  function getCurrentHourChiIdx(hour24) {
    // 23h-01h -> Tý(0), 01h-03h -> Sửu(1), ...
    return Math.floor(((hour24 + 1) % 24) / 2);
  }

  var initialDate = {
    d: nowBoot.getDate(),
    m: nowBoot.getMonth() + 1,
    y: Math.min(MAX_YEAR, Math.max(MIN_YEAR, nowBoot.getFullYear()))
  };
  var lastRenderedTodayKey = dateKey(nowBoot.getDate(), nowBoot.getMonth() + 1, nowBoot.getFullYear());

  function loadUIState() {
    try {
      var raw = sessionStorage.getItem(UI_STATE_KEY) || localStorage.getItem(UI_STATE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveUIState() {
    try {
      var payload = {
        view: state.view,
        selected: state.selected,
        viewMonth: state.viewMonth,
        viewYear: state.viewYear,
        highlightHD: state.highlightHD,
        scrollY: Math.round(window.scrollY || window.pageYOffset || 0)
      };
      var str = JSON.stringify(payload);
      sessionStorage.setItem(UI_STATE_KEY, str);
      localStorage.setItem(UI_STATE_KEY, str);
    } catch (e) {
      // ignore storage errors
    }
  }

  var savedUI = loadUIState();
  var validViews = { month: true, year: true, notes: true, tools: true };
  var restoredView = savedUI && validViews[savedUI.view] ? savedUI.view : 'month';
  var restoredYear = savedUI && savedUI.viewYear ? Math.min(MAX_YEAR, Math.max(MIN_YEAR, parseInt(savedUI.viewYear, 10) || initialDate.y)) : initialDate.y;
  var restoredMonth = savedUI && savedUI.viewMonth ? Math.min(12, Math.max(1, parseInt(savedUI.viewMonth, 10) || initialDate.m)) : initialDate.m;
  var restoredSelected = initialDate;
  if (savedUI && savedUI.selected && savedUI.selected.y && savedUI.selected.m && savedUI.selected.d) {
    var sy = Math.min(MAX_YEAR, Math.max(MIN_YEAR, parseInt(savedUI.selected.y, 10) || initialDate.y));
    var sm = Math.min(12, Math.max(1, parseInt(savedUI.selected.m, 10) || initialDate.m));
    var sdMax = new Date(sy, sm, 0).getDate();
    var sd = Math.min(sdMax, Math.max(1, parseInt(savedUI.selected.d, 10) || initialDate.d));
    restoredSelected = { d: sd, m: sm, y: sy };
  }
  var pendingRestoreScrollY = savedUI && typeof savedUI.scrollY === 'number' ? savedUI.scrollY : 0;

  var state = {
    view: restoredView, // 'month' | 'year' | 'notes' | 'tools'
    selected: restoredSelected,
    viewMonth: restoredMonth,
    viewYear: restoredYear,
    highlightHD: !!(savedUI && savedUI.highlightHD),
    notes: loadNotes(),
    editingNoteId: null,
    toolsRenderedYear: null
  };

  // --- Helpers ---
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function clampYear(y) {
    if (y < MIN_YEAR) return MIN_YEAR;
    if (y > MAX_YEAR) return MAX_YEAR;
    return y;
  }

  function dateKey(d, m, y) {
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseDateKey(key) {
    var parts = String(key).split('-');
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (!y || !m || !d) return null;
    return { d: d, m: m, y: y };
  }

  function formatDMY(d, m, y) {
    return pad2(d) + '/' + pad2(m) + '/' + y;
  }

  function daysInSolarMonth(month, year) {
    return new Date(year, month, 0).getDate();
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function makeNoteId() {
    return 'n_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
  }

  function normalizeNoteItem(item) {
    if (typeof item === 'string') {
      return {
        id: makeNoteId(),
        text: item,
        time: '',
        category: 'personal',
        done: false,
        createdAt: Date.now()
      };
    }
    if (!item || typeof item !== 'object') return null;
    var text = String(item.text || '').trim();
    if (!text) return null;
    var cat = CATEGORY_META[item.category] ? item.category : 'personal';
    return {
      id: item.id || makeNoteId(),
      text: text,
      time: typeof item.time === 'string' ? item.time : '',
      category: cat,
      done: !!item.done,
      createdAt: item.createdAt || Date.now()
    };
  }

  function loadNotes() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return {};
      var result = {};
      Object.keys(parsed).forEach(function (k) {
        if (!Array.isArray(parsed[k])) return;
        var list = parsed[k].map(normalizeNoteItem).filter(Boolean);
        if (list.length > 0) result[k] = list;
      });
      return result;
    } catch (e) {
      return {};
    }
  }

  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
    } catch (e) {
      // ignore storage quota errors
    }
    updateNotesBadge();
  }

  function getTotalNotesCount() {
    var total = 0;
    Object.keys(state.notes).forEach(function (k) {
      total += state.notes[k].length;
    });
    return total;
  }

  function updateNotesBadge() {
    var count = getTotalNotesCount();
    var badge = document.getElementById('tab-notes-count');
    if (badge) badge.textContent = String(count);
    var mBadge = document.getElementById('mobile-notes-count');
    if (mBadge) {
      mBadge.textContent = count > 99 ? '99+' : String(count);
      mBadge.hidden = count === 0;
    }
  }

  // --- Populate các dropdown chọn năm 2027..2050 ---
  function populateYearSelectors() {
    var navSel = document.getElementById('global-year-selector');
    var monthSel = document.getElementById('year-selector');
    var filterSel = document.getElementById('notes-filter-year');

    if (navSel) navSel.innerHTML = '';
    if (monthSel) monthSel.innerHTML = '';
    if (filterSel) {
      filterSel.innerHTML = '<option value="all">Tất cả các năm</option>';
    }

    for (var y = MIN_YEAR; y <= MAX_YEAR; y++) {
      var summary = LE.getYearSummary(y);
      var labelFull = y + ' — ' + summary.canChi.text + (summary.leapMonth ? ' (Nhuận T.' + summary.leapMonth + ')' : '');

      if (navSel) {
        var o1 = document.createElement('option');
        o1.value = String(y);
        o1.textContent = y + ' • ' + summary.canChi.text;
        navSel.appendChild(o1);
      }
      if (monthSel) {
        var o2 = document.createElement('option');
        o2.value = String(y);
        o2.textContent = labelFull;
        monthSel.appendChild(o2);
      }
      if (filterSel) {
        var o3 = document.createElement('option');
        o3.value = String(y);
        o3.textContent = 'Năm ' + y + ' (' + summary.canChi.text + ')';
        filterSel.appendChild(o3);
      }
    }
  }

  // --- Đồng bộ Header & nhãn theo năm đang xem ---
  function updateHeaderForYear(year) {
    var summary = LE.getYearSummary(year);
    var tet = summary.tetSolar;

    document.getElementById('brand-title').textContent = 'LỊCH VẠN NIÊN ' + year;
    document.getElementById('brand-subtitle').textContent =
      'Xuân ' + summary.canChi.text + ' • ' + summary.napAm.name +
      (summary.leapMonth ? ' • Nhuận tháng ' + summary.leapMonth : '') +
      ' • ' + MIN_YEAR + '–' + MAX_YEAR;
    var hanEl = document.getElementById('emblem-han');
    if (hanEl) hanEl.textContent = summary.canChiHan;

    document.getElementById('tab-year-label').textContent = 'Toàn Cảnh 12 Tháng ' + year;

    var notesHubTitle = document.getElementById('notes-hub-title');
    if (notesHubTitle) notesHubTitle.textContent = '📒 Sổ Ghi Chú Cá Nhân (' + MIN_YEAR + '–' + MAX_YEAR + ')';
    var footerRange = document.getElementById('footer-range-text');
    if (footerRange) {
      footerRange.textContent =
        'Lịch Vạn Niên Việt Nam ' + MIN_YEAR + '–' + MAX_YEAR +
        ' • Thuật toán Thiên văn Hồ Ngọc Đức (UTC+7) • Ghi chú lưu cục bộ trên trình duyệt, hỗ trợ sao lưu JSON.';
    }

    var navSel = document.getElementById('global-year-selector');
    if (navSel) navSel.value = String(year);
    var monthYearSel = document.getElementById('year-selector');
    if (monthYearSel) monthYearSel.value = String(year);

    document.getElementById('btn-prev-year').disabled = year <= MIN_YEAR;
    document.getElementById('btn-next-year').disabled = year >= MAX_YEAR;

    updateTetCountdownBadge(year);
  }

  function updateTetCountdownBadge(activeYear) {
    var lblTet = document.getElementById('tet-countdown-label');
    var txtTet = document.getElementById('tet-countdown-text');
    if (!lblTet || !txtTet) return;

    var now = new Date();
    var currentYear = now.getFullYear();
    var targetYear = activeYear;
    var targetTet = LE.getTetDateInYear(targetYear);

    // Khi đang ở năm hiện tại và đã qua Tết năm đó, tự động đếm ngược sang Tết năm kế tiếp!
    if (activeYear === currentYear && targetTet) {
      var tetMsThisYear = new Date(targetTet[2], targetTet[1] - 1, targetTet[0], 0, 0, 0).getTime();
      if (now.getTime() >= tetMsThisYear + 86400000 && currentYear + 1 <= MAX_YEAR) {
        targetYear = currentYear + 1;
        targetTet = LE.getTetDateInYear(targetYear);
      }
    }

    if (!targetTet) return;
    var summary = LE.getYearSummary(targetYear);
    lblTet.textContent = 'Tết Nguyên Đán ' + summary.canChi.text + ' ' + targetYear;
    var tetStr = formatDMY(targetTet[0], targetTet[1], targetTet[2]);
    var tetStartMs = new Date(targetTet[2], targetTet[1] - 1, targetTet[0], 0, 0, 0).getTime();
    var diffMs = tetStartMs - now.getTime();
    var isTodayTet =
      now.getFullYear() === targetTet[2] &&
      now.getMonth() + 1 === targetTet[1] &&
      now.getDate() === targetTet[0];

    if (isTodayTet) {
      txtTet.textContent = 'Chúc Mừng Năm Mới!';
    } else if (diffMs > 0) {
      var totalSec = Math.floor(diffMs / 1000);
      var days = Math.floor(totalSec / 86400);
      var hours = Math.floor((totalSec % 86400) / 3600);
      var mins = Math.floor((totalSec % 3600) / 60);
      var secs = totalSec % 60;
      txtTet.textContent = days + ' ngày ' + pad2(hours) + ':' + pad2(mins) + ':' + pad2(secs);
    } else {
      txtTet.textContent = 'Mùng 1 Tết: ' + tetStr;
    }
  }

  function updateLiveClock() {
    var now = new Date();
    var d = now.getDate();
    var m = now.getMonth() + 1;
    var y = now.getFullYear();
    var todayKey = dateKey(d, m, y);

    var dateEl = document.getElementById('live-clock-date');
    var timeEl = document.getElementById('live-clock-time');
    var hourEl = document.getElementById('live-hour-chi');

    var todayInfo = LE.getDayInfo(d, m, y);
    if (dateEl) {
      dateEl.textContent = todayInfo.solar.weekdayShort + ', ' + formatDMY(d, m, y) +
        ' • ' + todayInfo.lunar.day + '/' + todayInfo.lunar.month + ' ÂL';
    }
    if (timeEl) {
      timeEl.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
    }
    if (hourEl) {
      var hChiIdx = getCurrentHourChiIdx(now.getHours());
      var isHdHour = todayInfo.hoangDaoHours.some(function (h) { return h.chiIdx === hChiIdx; });
      hourEl.textContent = 'Giờ ' + LE.CHI[hChiIdx] + ' • ' + (isHdHour ? 'Hoàng Đạo' : 'Hắc Đạo');
    }

    updateTetCountdownBadge(state.viewYear);

    // Tự động chuyển dấu "Hôm nay" khi bước qua nửa đêm
    if (todayKey !== lastRenderedTodayKey) {
      lastRenderedTodayKey = todayKey;
      if (state.view === 'month') renderAllMonthView();
      else if (state.view === 'year') renderYearOverview();
    }
  }

  // --- Đổi năm toàn cục ---
  function setActiveYear(newYear, syncSelectedDay) {
    var y = clampYear(newYear);
    state.viewYear = y;
    if (syncSelectedDay !== false) {
      var maxD = daysInSolarMonth(state.viewMonth, y);
      var d = Math.min(state.selected.d, maxD);
      state.selected = { d: d, m: state.viewMonth, y: y };
      cancelEditNote();
    }
    updateHeaderForYear(y);
    if (state.view === 'month') {
      renderAllMonthView();
    } else if (state.view === 'year') {
      renderYearOverview();
    } else if (state.view === 'tools') {
      renderToolsTables(y);
    } else if (state.view === 'notes') {
      renderNotesHub();
    }
    saveUIState();
  }

  // --- Chuyển tab ---
  function switchView(viewName, skipScrollReset) {
    state.view = viewName;
    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-view') === viewName;
      tabs[i].classList.toggle('is-active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    var mTabs = document.querySelectorAll('.mnav-item');
    for (var k = 0; k < mTabs.length; k++) {
      mTabs[k].classList.toggle('is-active', mTabs[k].getAttribute('data-view') === viewName);
    }
    var sections = document.querySelectorAll('.view-section');
    for (var j = 0; j < sections.length; j++) {
      sections[j].classList.toggle('is-active', sections[j].id === 'view-' + viewName);
    }
    updateHeaderForYear(state.viewYear);
    if (viewName === 'year') {
      renderYearOverview();
    } else if (viewName === 'month') {
      renderAllMonthView();
    } else if (viewName === 'notes') {
      renderNotesHub();
    } else if (viewName === 'tools') {
      renderToolsTables(state.viewYear);
    }
    if (!skipScrollReset && window.innerWidth <= 768) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    saveUIState();
  }

  // --- Chọn ngày ---
  function selectDate(d, m, y, goToMonthView, focusNote) {
    var safeY = clampYear(y);
    var maxD = daysInSolarMonth(m, safeY);
    var safeD = Math.min(Math.max(1, d), maxD);
    state.selected = { d: safeD, m: m, y: safeY };
    state.viewMonth = m;
    state.viewYear = safeY;
    cancelEditNote();
    updateHeaderForYear(safeY);

    if (goToMonthView) {
      switchView('month');
    } else if (state.view === 'month') {
      renderAllMonthView();
    } else if (state.view === 'year') {
      renderYearOverview();
    }
    if (focusNote) {
      var input = document.getElementById('note-input');
      if (input) {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { input.focus(); }, 180);
      }
    }
    saveUIState();
  }

  function shiftSelectedDay(delta) {
    var jd = LE.jdFromDate(state.selected.d, state.selected.m, state.selected.y) + delta;
    var next = LE.jdToDate(jd);
    if (next[2] < MIN_YEAR || next[2] > MAX_YEAR) return;
    selectDate(next[0], next[1], next[2], false, false);
  }

  // --- Thanh chọn nhanh 12 tháng ---
  function renderQuickMonths() {
    var bar = document.getElementById('quick-months-bar');
    if (!bar) return;
    bar.innerHTML = '';
    for (var m = 1; m <= 12; m++) {
      (function (month) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qm-btn' + (state.viewMonth === month ? ' is-active' : '');
        btn.textContent = 'Th.' + month;
        btn.addEventListener('click', function () {
          state.viewMonth = month;
          renderAllMonthView();
        });
        bar.appendChild(btn);
      })(m);
    }
  }

  // --- Render Tờ Lịch Block & Panel Chi Tiết Vạn Niên ---
  function renderBlockAndDetail() {
    var info = LE.getDayInfo(state.selected.d, state.selected.m, state.selected.y);
    var s = info.solar;
    var l = info.lunar;
    var cc = info.canChi;

    document.getElementById('block-solar-month').textContent = 'THÁNG ' + s.month + ' NĂM ' + s.year;
    document.getElementById('block-weekday').textContent = s.weekday.toUpperCase();

    var dayEl = document.getElementById('block-solar-day');
    dayEl.textContent = pad2(s.day);
    dayEl.classList.toggle('is-sunday', s.weekdayIdx === 0);

    var badgesEl = document.getElementById('block-badges');
    badgesEl.innerHTML = '';
    if (l.day === 1) {
      badgesEl.innerHTML += '<span class="mini-badge mini-badge--lunar">Mùng 1 Âm lịch</span>';
    } else if (l.day === 15) {
      badgesEl.innerHTML += '<span class="mini-badge mini-badge--lunar">Ngày Rằm</span>';
    }
    if (l.day === 1 && l.month === 1) {
      badgesEl.innerHTML += '<span class="mini-badge mini-badge--tet">Tết Nguyên Đán</span>';
    }

    var holBanner = document.getElementById('block-holiday-banner');
    if (info.holidays.length > 0) {
      holBanner.hidden = false;
      holBanner.textContent = '🎊 ' + info.holidays.map(function (h) { return h.name; }).join(' • ');
    } else {
      holBanner.hidden = true;
      holBanner.textContent = '';
    }

    document.getElementById('block-quote-text').textContent = '“' + info.quote.text + '”';
    document.getElementById('block-quote-author').textContent = '— ' + info.quote.author;

    document.getElementById('block-lunar-day').textContent = pad2(l.day);
    document.getElementById('block-lunar-month').textContent = 'Tháng ' + l.monthName + ' (' + l.monthType + ')';
    document.getElementById('block-lunar-year').textContent = 'Năm ' + cc.year.text + ' (' + cc.year.animal + ')';

    document.getElementById('cc-year').textContent = cc.year.text;
    document.getElementById('cc-month').textContent = cc.month.text;
    document.getElementById('cc-day').textContent = cc.day.text;
    document.getElementById('cc-hour0').textContent = cc.hour0.text;

    var hdPill = document.getElementById('block-hoangdao-pill');
    hdPill.className = 'status-pill ' + (info.isHoangDao ? 'is-hd' : 'is-hac');
    document.getElementById('block-thansat-text').textContent =
      (info.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo') + ' • ' + info.thanSat.name;
    document.getElementById('block-solarterm-text').textContent =
      (info.solarTerm.isExact ? '★ Giao tiết: ' : 'Tiết ') + info.solarTerm.name;

    document.getElementById('almanac-date-heading').textContent =
      s.weekday + ', ' + formatDMY(s.day, s.month, s.year);
    document.getElementById('detail-napam-badge').textContent =
      'Nạp Âm ngày: ' + info.napAmDay.name + ' (' + info.napAmDay.element + ')';

    var nowCheck = new Date();
    var isViewingToday =
      s.day === nowCheck.getDate() &&
      s.month === nowCheck.getMonth() + 1 &&
      s.year === nowCheck.getFullYear();
    var currentChiIdx = isViewingToday ? getCurrentHourChiIdx(nowCheck.getHours()) : -1;

    var hoursWrap = document.getElementById('detail-hd-hours');
    hoursWrap.innerHTML = info.hoangDaoHours
      .map(function (h) {
        var isNow = h.chiIdx === currentChiIdx;
        return (
          '<div class="hd-hour-chip' + (isNow ? ' is-current-hour' : '') + '">' +
          '<strong>Giờ ' + h.chi + '</strong>' +
          '<span>' + h.range + '</span>' +
          (isNow ? '<em class="now-tag">Đang diễn ra</em>' : '') +
          '</div>'
        );
      })
      .join('');

    document.getElementById('detail-truc-name').textContent = 'Trực ' + info.truc.name;
    var trucTag = document.getElementById('detail-truc-rating');
    trucTag.textContent = info.truc.rating;
    trucTag.className =
      'tag-pill ' +
      (info.truc.rating === 'Đại cát' || info.truc.rating === 'Tốt'
        ? 'is-good'
        : info.truc.rating === 'Xấu'
          ? 'is-bad'
          : '');
    document.getElementById('detail-truc-should').textContent = info.truc.should;
    document.getElementById('detail-truc-avoid').textContent = info.truc.avoid;

    document.getElementById('detail-thansat-name').textContent = info.thanSat.name;
    var tsTag = document.getElementById('detail-thansat-type');
    tsTag.textContent = info.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo';
    tsTag.className = 'tag-pill ' + (info.isHoangDao ? 'is-good' : 'is-bad');
    document.getElementById('detail-thansat-note').textContent = info.thanSat.note;
    document.getElementById('detail-napam-year').textContent =
      info.napAmYear.name + ' (' + info.napAmYear.desc + ')';

    document.getElementById('detail-hy-than').textContent = info.xuatHanh.hyThan;
    document.getElementById('detail-tai-than').textContent = info.xuatHanh.taiThan;
    document.getElementById('detail-hac-than').textContent = info.xuatHanh.hacThan;

    document.getElementById('detail-tuoi-xung').textContent = info.tuoiXung.xung;
    document.getElementById('detail-tuoi-hop').textContent = info.tuoiXung.hop;
    document.getElementById('detail-solar-term').textContent =
      info.solarTerm.name + (info.solarTerm.isExact ? ' (Ngày giao tiết)' : '');
    document.getElementById('detail-solar-term-desc').textContent = info.solarTerm.desc;

    renderNotesForSelected();
  }

  // --- CRUD Ghi chú từng ngày ---
  function startEditNote(note) {
    state.editingNoteId = note.id;
    document.getElementById('note-input').value = note.text;
    document.getElementById('note-time').value = note.time || '';
    document.getElementById('note-category').value = note.category || 'personal';
    document.getElementById('note-submit-btn').textContent = '✓ Cập nhật ghi chú';
    document.getElementById('note-cancel-edit').hidden = false;
    document.getElementById('note-input').focus();
  }

  function cancelEditNote() {
    state.editingNoteId = null;
    var input = document.getElementById('note-input');
    var timeEl = document.getElementById('note-time');
    var submitBtn = document.getElementById('note-submit-btn');
    var cancelBtn = document.getElementById('note-cancel-edit');
    if (input) input.value = '';
    if (timeEl) timeEl.value = '';
    if (submitBtn) submitBtn.textContent = '💾 Lưu ghi chú';
    if (cancelBtn) cancelBtn.hidden = true;
  }

  function sortNotes(list) {
    return list.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }

  function buildNoteElement(key, note, afterChange) {
    var meta = CATEGORY_META[note.category] || CATEGORY_META.personal;
    var li = document.createElement('li');
    li.className = 'note-item' + (note.done ? ' is-done' : '');
    li.setAttribute('data-cat', note.category);

    var top = document.createElement('div');
    top.className = 'note-item-top';

    var badges = document.createElement('div');
    badges.className = 'note-badges';
    badges.innerHTML =
      '<span class="note-cat-badge ' + meta.cls + '">' + escapeHTML(meta.label) + '</span>' +
      (note.time ? '<span class="note-time-badge">⏰ ' + escapeHTML(note.time) + '</span>' : '');

    var actions = document.createElement('div');
    actions.className = 'note-actions';

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'note-edit-btn';
    editBtn.title = 'Sửa ghi chú';
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', function () {
      var parsed = parseDateKey(key);
      if (parsed && (state.view !== 'month' || dateKey(state.selected.d, state.selected.m, state.selected.y) !== key)) {
        selectDate(parsed.d, parsed.m, parsed.y, true, false);
      }
      startEditNote(note);
    });

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'note-del';
    delBtn.title = 'Xóa ghi chú';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', function () {
      if (!state.notes[key]) return;
      state.notes[key] = state.notes[key].filter(function (n) { return n.id !== note.id; });
      if (state.notes[key].length === 0) delete state.notes[key];
      if (state.editingNoteId === note.id) cancelEditNote();
      saveNotes();
      afterChange();
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    top.appendChild(badges);
    top.appendChild(actions);

    var body = document.createElement('div');
    body.className = 'note-item-body';

    var chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.className = 'note-check';
    chk.checked = !!note.done;
    chk.title = 'Đánh dấu hoàn thành';
    chk.addEventListener('change', function () {
      note.done = chk.checked;
      saveNotes();
      afterChange();
    });

    var textSpan = document.createElement('span');
    textSpan.className = 'note-text';
    textSpan.textContent = note.text;

    body.appendChild(chk);
    body.appendChild(textSpan);

    li.appendChild(top);
    li.appendChild(body);
    return li;
  }

  function renderNotesForSelected() {
    var s = state.selected;
    var key = dateKey(s.d, s.m, s.y);
    document.getElementById('notes-date-label').textContent = formatDMY(s.d, s.m, s.y);
    var listEl = document.getElementById('notes-list');
    var items = state.notes[key] ? sortNotes(state.notes[key]) : [];
    document.getElementById('notes-day-count').textContent = items.length + ' mục';

    // Hiển thị ghi chú nhanh ngay trên Tờ Lịch Block của ngày đang chọn
    var bqTitle = document.getElementById('block-quick-notes-title');
    var bqList = document.getElementById('block-quick-notes-list');
    if (bqTitle) {
      bqTitle.textContent = '📝 Ghi chú ' + formatDMY(s.d, s.m, s.y) + (items.length ? ' (' + items.length + ')' : '');
    }
    if (bqList) {
      if (items.length === 0) {
        bqList.innerHTML = '<li class="block-quick-note-empty">Chưa có ghi chú nào trong ngày này.</li>';
      } else {
        bqList.innerHTML = items
          .map(function (n) {
            return (
              '<li class="block-quick-note-item' + (n.done ? ' is-done' : '') + '" data-cat="' + escapeHTML(n.category || 'personal') + '">' +
              (n.time ? '<span class="block-quick-note-time">' + escapeHTML(n.time) + '</span>' : '') +
              '<span>' + escapeHTML(n.text) + '</span>' +
              '</li>'
            );
          })
          .join('');
      }
    }

    if (items.length === 0) {
      listEl.innerHTML = '<li class="note-empty">Chưa có ghi chú nào cho ngày này. Nhấp đúp vào bất kỳ ô ngày nào để thêm nhanh!</li>';
      return;
    }
    listEl.innerHTML = '';
    items.forEach(function (note) {
      var li = buildNoteElement(key, note, function () {
        renderNotesForSelected();
        renderMonthGrid();
      });
      listEl.appendChild(li);
    });
  }

  // --- Render Lưới Lịch Tháng ---
  function renderMonthGrid() {
    var m = state.viewMonth;
    var y = state.viewYear;
    document.getElementById('month-selector').value = String(m);
    document.getElementById('year-selector').value = String(y);
    document.getElementById('grid-month-title').textContent = 'Tháng ' + m + ', ' + y;

    var totalDays = daysInSolarMonth(m, y);
    var firstInfo = LE.getDayInfo(1, m, y);
    var lastInfo = LE.getDayInfo(totalDays, m, y);
    var lunarRange =
      firstInfo.lunar.month === lastInfo.lunar.month && firstInfo.lunar.leap === lastInfo.lunar.leap
        ? 'Tháng ' + firstInfo.lunar.monthName + ' Âm lịch'
        : 'Tháng ' + firstInfo.lunar.monthName + ' – ' + lastInfo.lunar.monthName + ' Âm lịch';
    var yearLabel =
      firstInfo.canChi.year.text === lastInfo.canChi.year.text
        ? 'Năm ' + firstInfo.canChi.year.text
        : 'Giao năm ' + firstInfo.canChi.year.text + ' → ' + lastInfo.canChi.year.text;
    document.getElementById('grid-month-subtitle').textContent = lunarRange + ' • ' + yearLabel;

    var grid = document.getElementById('days-grid');
    grid.innerHTML = '';

    var leadingEmpty = (firstInfo.solar.weekdayIdx + 6) % 7;
    var prevM = m === 1 ? 12 : m - 1;
    var prevY = m === 1 ? y - 1 : y;
    var prevTotal = daysInSolarMonth(prevM, prevY);

    var cells = [];
    for (var p = leadingEmpty - 1; p >= 0; p--) {
      cells.push({ d: prevTotal - p, m: prevM, y: prevY, other: true });
    }
    for (var d = 1; d <= totalDays; d++) {
      cells.push({ d: d, m: m, y: y, other: false });
    }
    var trailing = (7 - (cells.length % 7)) % 7;
    var nextM = m === 12 ? 1 : m + 1;
    var nextY = m === 12 ? y + 1 : y;
    for (var n = 1; n <= trailing; n++) {
      cells.push({ d: n, m: nextM, y: nextY, other: true });
    }

    var selKey = dateKey(state.selected.d, state.selected.m, state.selected.y);
    var todayObj = getTodayObj();
    var todayKey = dateKey(todayObj.d, todayObj.m, todayObj.y);

    cells.forEach(function (c) {
      var info = LE.getDayInfo(c.d, c.m, c.y);
      var k = dateKey(c.d, c.m, c.y);
      var dayNotes = state.notes[k] || [];
      var hasNotes = dayNotes.length > 0;
      var isWeekend = info.solar.weekdayIdx === 0 || info.solar.weekdayIdx === 6;
      var isSelected = k === selKey;
      var isToday = k === todayKey;
      var isHoliday = info.holidays.length > 0;

      var btn = document.createElement('button');
      btn.type = 'button';
      var cls = ['day-cell'];
      if (c.other) cls.push('is-other-month');
      if (isWeekend) cls.push('is-weekend');
      if (isHoliday) cls.push('is-holiday');
      if (isToday) cls.push('is-today');
      if (isSelected) cls.push('is-selected');
      if (state.highlightHD) {
        cls.push(info.isHoangDao ? 'is-hd-highlight' : 'is-hd-dim');
      }
      btn.className = cls.join(' ');

      var indicators =
        (isToday ? '<span class="cell-today-pill">Hôm nay</span>' : '') +
        '<span class="cell-dot ' +
        (info.isHoangDao ? 'cell-dot--hd' : 'cell-dot--hac') +
        '" title="' +
        (info.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo') +
        ' (' +
        info.thanSat.name +
        ')"></span>';
      if (hasNotes) {
        indicators +=
          '<span class="cell-dot cell-dot--note" title="' +
          dayNotes.length +
          ' ghi chú"></span>';
      }

      var middleHtml = '';
      if (info.holidays.length > 0) {
        var hName = info.holidays[0].name;
        middleHtml +=
          '<span class="cell-tag cell-tag--holiday" title="' +
          escapeHTML(hName) +
          '">' +
          escapeHTML(hName) +
          '</span>';
      }
      if (info.solarTerm.isExact) {
        middleHtml +=
          '<span class="cell-tag cell-tag--term" title="Giao tiết ' +
          escapeHTML(info.solarTerm.name) +
          '">' +
          escapeHTML(info.solarTerm.name) +
          '</span>';
      }
      if (hasNotes) {
        var previewText =
          dayNotes.length === 1
            ? '📝 ' + dayNotes[0].text
            : '📝 ' + dayNotes.length + ' ghi chú';
        middleHtml +=
          '<span class="cell-note-preview" title="' +
          escapeHTML(dayNotes.map(function (it) { return '• ' + it.text; }).join('\n')) +
          '">' +
          escapeHTML(previewText) +
          '</span>';
      }

      var isLunarSpecial = info.lunar.day === 1 || info.lunar.day === 15;
      var lunarText =
        info.lunar.day === 1
          ? '1/' + info.lunar.month + (info.lunar.leap ? 'N' : '')
          : String(info.lunar.day);

      btn.innerHTML =
        '<div class="cell-top">' +
        '<span class="cell-solar">' + c.d + '</span>' +
        '<span class="cell-indicators">' + indicators + '</span>' +
        '</div>' +
        '<div class="cell-middle">' + middleHtml + '</div>' +
        '<div class="cell-bottom">' +
        '<span class="cell-lunar' + (isLunarSpecial ? ' is-special' : '') + '">' + lunarText + '</span>' +
        '<span class="cell-canchi">' + info.canChi.day.text + '</span>' +
        '</div>';

      btn.addEventListener('click', function () {
        if (c.y < MIN_YEAR || c.y > MAX_YEAR) return;
        selectDate(c.d, c.m, c.y, false, false);
      });
      btn.addEventListener('dblclick', function () {
        if (c.y < MIN_YEAR || c.y > MAX_YEAR) return;
        selectDate(c.d, c.m, c.y, false, true);
      });
      grid.appendChild(btn);
    });
  }

  function renderAllMonthView() {
    renderQuickMonths();
    renderMonthGrid();
    renderBlockAndDetail();
  }

  // --- VIEW 2: TOÀN CẢNH 12 THÁNG ---
  function renderYearOverview() {
    var y = state.viewYear;
    var summary = LE.getYearSummary(y);
    var tetStr = summary.tetSolar ? formatDMY(summary.tetSolar[0], summary.tetSolar[1], summary.tetSolar[2]) : '';

    document.getElementById('year-banner-title').textContent =
      'Tờ Lịch Toàn Cảnh 12 Tháng — Năm ' + y + ' (' + summary.canChi.text + ' • ' + summary.napAm.name + ')';
    document.getElementById('year-banner-subtitle').textContent =
      'Mùng 1 Tết: ' + tetStr +
      (summary.leapMonth ? ' • Năm nhuận tháng ' + summary.leapMonth + ' Âm lịch' : ' • Năm không nhuận Âm lịch') +
      ' — Nhấn vào bất kỳ ngày nào để mở Tờ Lịch Block & ghi chú.';

    document.getElementById('btn-yearview-prev').disabled = y <= MIN_YEAR;
    document.getElementById('btn-yearview-next').disabled = y >= MAX_YEAR;

    var container = document.getElementById('year-grid');
    if (!container) return;
    container.innerHTML = '';
    var selKey = dateKey(state.selected.d, state.selected.m, state.selected.y);
    var todayObj = getTodayObj();
    var todayKey = dateKey(todayObj.d, todayObj.m, todayObj.y);

    for (var m = 1; m <= 12; m++) {
      var card = document.createElement('article');
      card.className = 'mini-month-card';
      var totalDays = daysInSolarMonth(m, y);
      var firstInfo = LE.getDayInfo(1, m, y);
      var lastInfo = LE.getDayInfo(totalDays, m, y);
      var lunarSubtitle =
        firstInfo.lunar.month === lastInfo.lunar.month && firstInfo.lunar.leap === lastInfo.lunar.leap
          ? 'Th.' + firstInfo.lunar.month + (firstInfo.lunar.leap ? 'N' : '') + ' ÂL'
          : 'Th.' + firstInfo.lunar.month + (firstInfo.lunar.leap ? 'N' : '') +
            '–' + lastInfo.lunar.month + (lastInfo.lunar.leap ? 'N' : '') + ' ÂL';

      card.innerHTML =
        '<div class="mini-month-header">' +
        '<h3>Tháng ' + m + ' / ' + y + '</h3>' +
        '<span>' + lunarSubtitle + '</span>' +
        '</div>' +
        '<div class="mini-weekdays">' +
        '<div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div class="is-sun">CN</div>' +
        '</div>' +
        '<div class="mini-days"></div>';

      var daysWrap = card.querySelector('.mini-days');
      var leadingEmpty = (firstInfo.solar.weekdayIdx + 6) % 7;
      for (var e = 0; e < leadingEmpty; e++) {
        var empty = document.createElement('span');
        empty.className = 'mini-day is-empty';
        daysWrap.appendChild(empty);
      }

      for (var d = 1; d <= totalDays; d++) {
        (function (day, month) {
          var info = LE.getDayInfo(day, month, y);
          var k = dateKey(day, month, y);
          var hasNote = state.notes[k] && state.notes[k].length > 0;
          var btn = document.createElement('button');
          btn.type = 'button';
          var cls = ['mini-day'];
          if (info.solar.weekdayIdx === 0) cls.push('is-sun');
          if (info.holidays.length > 0 && info.holidays[0].isMajor) cls.push('is-holiday');
          if (info.lunar.day === 1 || info.lunar.day === 15) cls.push('is-lunar-first');
          if (k === todayKey) cls.push('is-today');
          if (k === selKey) cls.push('is-selected');
          if (hasNote) cls.push('has-note');
          btn.className = cls.join(' ');
          var lText =
            info.lunar.day === 1
              ? '1/' + info.lunar.month + (info.lunar.leap ? 'N' : '')
              : String(info.lunar.day);
          btn.title =
            formatDMY(day, month, y) +
            ' — ÂL: ' + info.lunar.day + '/' + info.lunar.month + (info.lunar.leap ? 'N' : '') +
            ' (' + info.canChi.day.text + ')' +
            (info.holidays.length ? ' • ' + info.holidays[0].name : '') +
            (hasNote ? ' • 📝 ' + state.notes[k].length + ' ghi chú' : '');
          btn.innerHTML = '<span class="ms">' + day + '</span><span class="ml">' + lText + '</span>';
          btn.addEventListener('click', function () {
            selectDate(day, month, y, true, false);
          });
          daysWrap.appendChild(btn);
        })(d, m);
      }
      container.appendChild(card);
    }
  }

  // --- VIEW 3: SỔ GHI CHÚ TOÀN BỘ (2027–2050) ---
  function renderNotesHub() {
    var listEl = document.getElementById('notes-hub-list');
    var query = (document.getElementById('notes-search').value || '').trim().toLowerCase();
    var yearFilter = document.getElementById('notes-filter-year').value;
    var catFilter = document.getElementById('notes-filter-cat').value;

    var keys = Object.keys(state.notes).sort();
    var groups = [];
    var matchedCount = 0;

    keys.forEach(function (k) {
      var parsed = parseDateKey(k);
      if (!parsed) return;
      if (yearFilter !== 'all' && String(parsed.y) !== yearFilter) return;
      var filtered = sortNotes(state.notes[k]).filter(function (note) {
        if (catFilter !== 'all' && note.category !== catFilter) return false;
        if (query && note.text.toLowerCase().indexOf(query) === -1) return false;
        return true;
      });
      if (filtered.length > 0) {
        matchedCount += filtered.length;
        groups.push({ key: k, parsed: parsed, items: filtered });
      }
    });

    document.getElementById('notes-hub-summary').textContent = matchedCount + ' ghi chú';
    listEl.innerHTML = '';

    if (groups.length === 0) {
      listEl.innerHTML =
        '<div class="notes-hub-empty">' +
        (getTotalNotesCount() === 0
          ? 'Sổ ghi chú hiện đang trống. Hãy chọn một ngày bất kỳ trong khoảng ' + MIN_YEAR + '–' + MAX_YEAR + ' để bắt đầu ghi lại lời nhắc, lịch hẹn hoặc ngày giỗ chạp!'
          : 'Không tìm thấy ghi chú nào khớp với bộ lọc hiện tại.') +
        '</div>';
      return;
    }

    groups.forEach(function (g) {
      var info = LE.getDayInfo(g.parsed.d, g.parsed.m, g.parsed.y);
      var card = document.createElement('div');
      card.className = 'notes-hub-group';

      var header = document.createElement('div');
      header.className = 'notes-hub-group-header';
      header.innerHTML =
        '<strong>' + info.solar.weekday + ', ' + formatDMY(g.parsed.d, g.parsed.m, g.parsed.y) + '</strong>' +
        '<span>ÂL: ' + info.lunar.day + '/' + info.lunar.monthName + ' năm ' + info.canChi.year.text + ' • ' + g.items.length + ' ghi chú (Nhấn để mở ngày)</span>';
      header.addEventListener('click', function () {
        selectDate(g.parsed.d, g.parsed.m, g.parsed.y, true, false);
      });

      var wrap = document.createElement('div');
      wrap.className = 'notes-hub-items';
      g.items.forEach(function (note) {
        var el = buildNoteElement(g.key, note, function () {
          renderNotesHub();
        });
        wrap.appendChild(el);
      });

      card.appendChild(header);
      card.appendChild(wrap);
      listEl.appendChild(card);
    });
  }

  function exportNotesJSON() {
    var payload = {
      app: 'Lịch Vạn Niên Việt Nam 2027–2050',
      exportedAt: new Date().toISOString(),
      notes: state.notes
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'ghi-chu-lich-van-nien-2027-2050.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importNotesJSON(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(String(ev.target.result || '{}'));
        var source = parsed && parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : parsed;
        var added = 0;
        Object.keys(source).forEach(function (k) {
          if (!parseDateKey(k) || !Array.isArray(source[k])) return;
          if (!state.notes[k]) state.notes[k] = [];
          var existingIds = {};
          state.notes[k].forEach(function (n) { existingIds[n.id] = true; });
          source[k].forEach(function (raw) {
            var item = normalizeNoteItem(raw);
            if (item && !existingIds[item.id]) {
              state.notes[k].push(item);
              existingIds[item.id] = true;
              added++;
            }
          });
        });
        saveNotes();
        renderNotesHub();
        showCalModal('Nhập sao lưu thành công', 'Đã nhập thành công ' + added + ' ghi chú mới!');
      } catch (err) {
        showCalModal('Lỗi sao lưu', 'File sao lưu không hợp lệ. Vui lòng chọn đúng file .json đã xuất từ ứng dụng.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // --- VIEW 4: ĐỔI NGÀY & BẢNG LỄ TẾT / 24 TIẾT KHÍ ---
  function renderToolsTables(year) {
    if (state.toolsRenderedYear === year) return;

    document.getElementById('tools-holidays-title').textContent =
      '🎊 Ngày Lễ Lớn & Tết Cổ Truyền ' + year;
    document.getElementById('tools-terms-title').textContent =
      '🌿 24 Tiết Khí Năm ' + year + ' (Giờ Việt Nam UTC+7)';

    var holidays = LE.getAllHolidaysInYear(year);
    document.getElementById('holidays-count').textContent = holidays.length + ' mốc';
    var hBody = document.getElementById('holidays-tbody');
    hBody.innerHTML = '';
    holidays.forEach(function (h) {
      var tr = document.createElement('tr');
      if (h.isMajor) tr.className = 'row-major';
      tr.innerHTML =
        '<td><strong>' + formatDMY(h.solar.day, h.solar.month, h.solar.year) + '</strong>' +
        '<span class="tbl-sub">' + h.solar.weekday + '</span></td>' +
        '<td>' + pad2(h.lunar.day) + '/' + pad2(h.lunar.month) + (h.lunar.leap ? 'N' : '') +
        '<span class="tbl-sub">' + (h.type === 'lunar' ? 'Âm lịch' : 'Dương lịch') + '</span></td>' +
        '<td><strong>' + escapeHTML(h.name) + '</strong>' +
        (h.off ? '<span class="tbl-tag">Nghỉ lễ</span>' : '') + '</td>';
      tr.addEventListener('click', function () {
        selectDate(h.solar.day, h.solar.month, h.solar.year, true, false);
      });
      hBody.appendChild(tr);
    });

    var terms = LE.getAllSolarTermsInYear(year);
    var tBody = document.getElementById('terms-tbody');
    tBody.innerHTML = '';
    terms.forEach(function (t) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td><strong>' + formatDMY(t.solar.day, t.solar.month, t.solar.year) + '</strong></td>' +
        '<td>' + pad2(t.lunar.day) + '/' + pad2(t.lunar.month) + (t.lunar.leap ? 'N' : '') + '</td>' +
        '<td><strong>' + escapeHTML(t.name) + '</strong>' +
        '<span class="tbl-sub">' + escapeHTML(t.desc) + '</span></td>';
      tr.addEventListener('click', function () {
        selectDate(t.solar.day, t.solar.month, t.solar.year, true, false);
      });
      tBody.appendChild(tr);
    });

    state.toolsRenderedYear = year;
  }

  function runSolarToLunar() {
    var d = parseInt(document.getElementById('s2l-day').value, 10);
    var m = parseInt(document.getElementById('s2l-month').value, 10);
    var y = parseInt(document.getElementById('s2l-year').value, 10);
    var out = document.getElementById('s2l-result');
    var maxD = daysInSolarMonth(m, y);
    if (!d || !m || !y || y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > maxD) {
      out.innerHTML = 'Ngày Dương lịch không hợp lệ (hỗ trợ năm 1900–2100).';
      return;
    }
    var info = LE.getDayInfo(d, m, y);
    out.innerHTML =
      '<div><strong>' + info.solar.weekday + ', ' + formatDMY(d, m, y) + '</strong></div>' +
      '<div>Âm lịch: <strong>Ngày ' + info.lunar.day + ' tháng ' + info.lunar.monthName +
      ' năm ' + info.canChi.year.text + '</strong> (' + info.lunar.monthType + ')</div>' +
      '<div>Can Chi: Tháng ' + info.canChi.month.text + ' • Ngày ' + info.canChi.day.text +
      ' • ' + (info.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo') + ' (' + info.thanSat.name + ')</div>';
  }

  function runLunarToSolar() {
    var d = parseInt(document.getElementById('l2s-day').value, 10);
    var m = parseInt(document.getElementById('l2s-month').value, 10);
    var y = parseInt(document.getElementById('l2s-year').value, 10);
    var leap = document.getElementById('l2s-leap').checked ? 1 : 0;
    var out = document.getElementById('l2s-result');
    if (!d || !m || !y || y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 30) {
      out.innerHTML = 'Ngày Âm lịch không hợp lệ.';
      return;
    }
    var solar = LE.convertLunar2Solar(d, m, y, leap, 7);
    if (!solar) {
      out.innerHTML =
        'Ngày <strong>' + d + '/' + m + (leap ? ' (Nhuận)' : '') + '/' + y +
        '</strong> không tồn tại trong lịch Âm (có thể tháng chỉ có 29 ngày hoặc năm không nhuận tháng này).';
      return;
    }
    var info = LE.getDayInfo(solar[0], solar[1], solar[2]);
    out.innerHTML =
      '<div>Âm lịch: <strong>' + d + '/' + m + (leap ? ' (Nhuận)' : '') + '/' + y + ' (' + info.canChi.year.text + ')</strong></div>' +
      '<div>Dương lịch: <strong>' + info.solar.weekday + ', ' + formatDMY(solar[0], solar[1], solar[2]) + '</strong></div>' +
      '<div>Ngày ' + info.canChi.day.text + ' • Trực ' + info.truc.name + ' • ' + (info.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo') + '</div>';
  }

  // --- Gắn sự kiện ---
  function bindEvents() {
    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        switchView(this.getAttribute('data-view'));
      });
    }
    var mTabs = document.querySelectorAll('.mnav-item');
    for (var mi = 0; mi < mTabs.length; mi++) {
      mTabs[mi].addEventListener('click', function () {
        switchView(this.getAttribute('data-view'));
      });
    }

    // Cử chỉ vuốt trái/phải trên Tờ Lịch Block để xé lịch đổi ngày trên điện thoại
    var blockCard = document.getElementById('calendar-block-card');
    if (blockCard) {
      var touchStartX = 0;
      var touchStartY = 0;
      blockCard.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      }, { passive: true });
      blockCard.addEventListener('touchend', function (e) {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          shiftSelectedDay(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }

    document.getElementById('global-year-selector').addEventListener('change', function () {
      setActiveYear(parseInt(this.value, 10), true);
    });
    document.getElementById('year-selector').addEventListener('change', function () {
      setActiveYear(parseInt(this.value, 10), true);
    });
    document.getElementById('btn-prev-year').addEventListener('click', function () {
      setActiveYear(state.viewYear - 1, true);
    });
    document.getElementById('btn-next-year').addEventListener('click', function () {
      setActiveYear(state.viewYear + 1, true);
    });
    document.getElementById('btn-yearview-prev').addEventListener('click', function () {
      setActiveYear(state.viewYear - 1, true);
    });
    document.getElementById('btn-yearview-next').addEventListener('click', function () {
      setActiveYear(state.viewYear + 1, true);
    });

    document.getElementById('btn-prev-day').addEventListener('click', function () { shiftSelectedDay(-1); });
    document.getElementById('btn-next-day').addEventListener('click', function () { shiftSelectedDay(1); });
    var btnBlockAddNote = document.getElementById('btn-block-add-note');
    if (btnBlockAddNote) {
      btnBlockAddNote.addEventListener('click', function () {
        var input = document.getElementById('note-input');
        if (input) {
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(function () { input.focus(); }, 180);
        }
      });
    }

    document.getElementById('btn-prev-month').addEventListener('click', function () {
      var m = state.viewMonth - 1;
      var y = state.viewYear;
      if (m < 1) {
        if (y <= MIN_YEAR) return;
        m = 12;
        y -= 1;
      }
      state.viewMonth = m;
      state.viewYear = y;
      updateHeaderForYear(y);
      renderAllMonthView();
      saveUIState();
    });
    document.getElementById('btn-next-month').addEventListener('click', function () {
      var m = state.viewMonth + 1;
      var y = state.viewYear;
      if (m > 12) {
        if (y >= MAX_YEAR) return;
        m = 1;
        y += 1;
      }
      state.viewMonth = m;
      state.viewYear = y;
      updateHeaderForYear(y);
      renderAllMonthView();
      saveUIState();
    });

    document.getElementById('month-selector').addEventListener('change', function () {
      state.viewMonth = parseInt(this.value, 10);
      renderAllMonthView();
      saveUIState();
    });

    document.getElementById('chk-highlight-hd').addEventListener('change', function () {
      state.highlightHD = this.checked;
      renderMonthGrid();
      saveUIState();
    });

    document.getElementById('btn-goto-today').addEventListener('click', function () {
      var t = getTodayObj();
      selectDate(t.d, t.m, t.y, true, false);
    });
    document.getElementById('btn-goto-tet').addEventListener('click', function () {
      var tet = LE.getTetDateInYear(state.viewYear);
      if (tet) selectDate(tet[0], tet[1], tet[2], true, false);
    });
    document.getElementById('btn-print').addEventListener('click', function () {
      window.print();
    });
    document.getElementById('btn-print-year').addEventListener('click', function () {
      switchView('year');
      setTimeout(function () { window.print(); }, 100);
    });

    document.getElementById('note-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('note-input');
      var text = input.value.trim();
      if (!text) return;
      var timeVal = document.getElementById('note-time').value || '';
      var catVal = document.getElementById('note-category').value || 'personal';
      var k = dateKey(state.selected.d, state.selected.m, state.selected.y);
      if (!state.notes[k]) state.notes[k] = [];

      if (state.editingNoteId) {
        var isEditing = true;
        var found = state.notes[k].find(function (n) { return n.id === state.editingNoteId; });
        if (found) {
          found.text = text;
          found.time = timeVal;
          found.category = catVal;
        }
        cancelEditNote();
      } else {
        var isEditing = false;
        state.notes[k].push({
          id: makeNoteId(),
          text: text,
          time: timeVal,
          category: catVal,
          done: false,
          createdAt: Date.now()
        });
        input.value = '';
        document.getElementById('note-time').value = '';
      }

      saveNotes();
      renderNotesForSelected();
      renderMonthGrid();
      showCalModal(
        isEditing ? 'Cập nhật ghi chú' : 'Đã lưu ghi chú',
        (isEditing ? 'Đã cập nhật ghi chú cho ngày ' : 'Đã lưu ghi chú mới vào ngày ') +
          formatDMY(state.selected.d, state.selected.m, state.selected.y) + '!'
      );
    });

    document.getElementById('note-cancel-edit').addEventListener('click', cancelEditNote);

    document.getElementById('notes-search').addEventListener('input', renderNotesHub);
    document.getElementById('notes-filter-year').addEventListener('change', renderNotesHub);
    document.getElementById('notes-filter-cat').addEventListener('change', renderNotesHub);

    document.getElementById('btn-export-notes').addEventListener('click', exportNotesJSON);
    document.getElementById('btn-import-notes').addEventListener('click', function () {
      document.getElementById('input-import-notes').click();
    });
    document.getElementById('input-import-notes').addEventListener('change', function () {
      if (this.files && this.files[0]) {
        importNotesJSON(this.files[0]);
      }
      this.value = '';
    });

    document.getElementById('form-s2l').addEventListener('submit', function (e) {
      e.preventDefault();
      runSolarToLunar();
    });
    document.getElementById('form-l2s').addEventListener('submit', function (e) {
      e.preventDefault();
      runLunarToSolar();
    });

    document.addEventListener('keydown', function (e) {
      if (state.view !== 'month') return;
      var tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') shiftSelectedDay(-1);
      if (e.key === 'ArrowRight') shiftSelectedDay(1);
    });
  }

  // --- Popup thông báo mang phong cách Tờ Lịch Block ---
  function showCalModal(title, message) {
    var backdrop = document.getElementById('cal-modal-backdrop');
    var titleEl = document.getElementById('cal-modal-title');
    var bodyEl = document.getElementById('cal-modal-body');
    var okBtn = document.getElementById('cal-modal-ok');
    if (!backdrop || !bodyEl) {
      showToast(message, 4500);
      return;
    }
    if (titleEl) titleEl.textContent = (title || 'THÔNG BÁO').toUpperCase();
    bodyEl.textContent = String(message || '');
    backdrop.hidden = false;

    function close() {
      backdrop.hidden = true;
      if (okBtn) okBtn.removeEventListener('click', close);
      backdrop.removeEventListener('click', onBackdropClick);
    }
    function onBackdropClick(e) {
      if (e.target === backdrop) close();
    }
    if (okBtn) {
      okBtn.addEventListener('click', close);
      okBtn.focus();
    }
    backdrop.addEventListener('click', onBackdropClick);
  }
  window.showCalModal = showCalModal;

  // --- PWA: Service Worker & Nút Cài Đặt App ---
  var toastTimer = null;
  function showToast(msg, durationMs) {
    var toast = document.getElementById('pwa-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, durationMs || 4500);
  }

  function initPWA() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {
          // ignore SW registration failure in restricted environments
        });
      });
    }

    var installBtn = document.getElementById('btn-install-pwa');
    var deferredPrompt = null;
    var isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn && !isStandalone) installBtn.hidden = false;
    });

    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
      showCalModal('Cài đặt thành công', 'Đã cài đặt Lịch Vạn Niên lên màn hình chính! 🏮');
    });

    if (installBtn) {
      if (isIOS && !isStandalone) {
        installBtn.hidden = false;
      }
      installBtn.addEventListener('click', function () {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          deferredPrompt.userChoice.then(function () {
            deferredPrompt = null;
            installBtn.hidden = true;
          });
        } else if (isIOS && !isStandalone) {
          showCalModal('Cài đặt lên iPhone / iPad', 'Nhấn nút Chia sẻ (⬆️) ở Safari rồi chọn "Thêm vào Màn hình chính".');
        }
      });
    }
  }

  // --- Boot ---
  populateYearSelectors();
  updateNotesBadge();
  updateHeaderForYear(state.viewYear);
  var chkHD = document.getElementById('chk-highlight-hd');
  if (chkHD) chkHD.checked = !!state.highlightHD;
  bindEvents();
  switchView(state.view, true);
  if (pendingRestoreScrollY > 0) {
    setTimeout(function () {
      window.scrollTo(0, pendingRestoreScrollY);
    }, 60);
  }
  runSolarToLunar();
  runLunarToSolar();
  updateLiveClock();
  setInterval(updateLiveClock, 1000);
  initPWA();

  var scrollSaveTimer = null;
  window.addEventListener('scroll', function () {
    if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(saveUIState, 200);
  }, { passive: true });
  window.addEventListener('beforeunload', saveUIState);
  window.addEventListener('pagehide', saveUIState);
})();
