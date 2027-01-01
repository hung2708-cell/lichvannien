/**
 * Module mở rộng 10 tính năng cho Lịch Vạn Niên Việt Nam (2026–2050)
 * - Nhắc ngày Giỗ / Sự kiện lặp lại theo Âm lịch hàng năm + đếm ngược
 * - Sổ tiền mừng (thu / chi đám tiệc)
 * - Lọc & chấm điểm ngày tốt theo việc cần làm + tuổi gia chủ
 * - Xuất file .ics cho Google / Apple Calendar
 * - Đếm số ngày giữa 2 mốc
 * - Gợi ý tuổi xông nhà đầu năm & tính lịch cúng 49 - 100 ngày / Giỗ đầu / Giỗ hết
 * - Thước Lỗ Ban (52.2cm, 42.9cm, 38.8cm)
 * - Kho Văn Khấn cổ truyền (tăng/giảm cỡ chữ, copy)
 * - Chế độ nền tối dịu mắt (Dark Mode)
 * - Chia sẻ nhanh thông tin ngày
 * Chạy 100% offline, lưu dữ liệu cục bộ bằng localStorage.
 */
(function () {
  'use strict';

  var LE = window.LunarEngine;
  var ED = window.ExtraData;
  if (!LE || !ED) return;

  var GIO_KEY = 'lich_van_nien_gio_v1';
  var GIFT_KEY = 'lich_van_nien_gifts_v1';
  var DARK_KEY = 'lich_van_nien_dark_v1';
  var VK_SIZE_KEY = 'lich_van_nien_vk_size_v1';

  var TAM_HOP = {
    0: [4, 8], 4: [0, 8], 8: [0, 4],   // Thân - Tý - Thìn
    1: [5, 9], 5: [1, 9], 9: [1, 5],   // Tỵ - Dậu - Sửu
    2: [6, 10], 6: [2, 10], 10: [2, 6], // Dần - Ngọ - Tuất
    3: [7, 11], 7: [3, 11], 11: [3, 7]  // Hợi - Mão - Mùi
  };
  var LUC_XUNG = [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5];

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function formatMoney(num) {
    var n = Math.round(Number(num) || 0);
    return n.toLocaleString('vi-VN') + 'đ';
  }
  function notify(msg, title) {
    if (typeof window.showCalModal === 'function') {
      window.showCalModal(title || 'Thông báo', msg);
      return;
    }
    var toast = document.getElementById('pwa-toast');
    if (toast) {
      toast.textContent = msg;
      toast.hidden = false;
      clearTimeout(toast._extraTimer);
      toast._extraTimer = setTimeout(function () { toast.hidden = true; }, 3200);
    }
  }
  function getActiveYear() {
    var sel = document.getElementById('global-year-selector');
    return sel ? (parseInt(sel.value, 10) || new Date().getFullYear()) : new Date().getFullYear();
  }
  function downloadText(filename, content, mime) {
    var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  function icsDate(y, m, d) {
    return y + pad2(m) + pad2(d);
  }
  function icsEscape(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  // ==================== 1. DARK MODE ====================
  function initDarkMode() {
    var btn = document.getElementById('btn-dark-mode');
    var isDark = localStorage.getItem(DARK_KEY) === '1';
    function apply(dark) {
      document.body.classList.toggle('is-dark', dark);
      if (btn) btn.textContent = dark ? '☀️ Sáng' : '🌙 Tối';
    }
    apply(isDark);
    if (btn) {
      btn.addEventListener('click', function () {
        isDark = !isDark;
        localStorage.setItem(DARK_KEY, isDark ? '1' : '0');
        apply(isDark);
      });
    }
  }

  // ==================== 2. CHIA SẺ NHANH NGÀY ====================
  function initShareDay() {
    var btn = document.getElementById('btn-share-day');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var monthText = (document.getElementById('block-solar-month') || {}).textContent || '';
      var dayText = (document.getElementById('block-solar-day') || {}).textContent || '';
      var wdText = (document.getElementById('block-weekday') || {}).textContent || '';
      var lunarDay = (document.getElementById('block-lunar-day') || {}).textContent || '';
      var lunarMonth = (document.getElementById('block-lunar-month') || {}).textContent || '';
      var ccDay = (document.getElementById('cc-day') || {}).textContent || '';
      var statusText = (document.getElementById('block-thansat-text') || {}).textContent || '';
      var termText = (document.getElementById('block-solarterm-text') || {}).textContent || '';
      var msg =
        '📅 ' + wdText + ' — Ngày ' + dayText + ' ' + monthText + '\n' +
        '🌙 Âm lịch: Ngày ' + lunarDay + ' ' + lunarMonth + ' (Ngày ' + ccDay + ')\n' +
        '✨ ' + statusText + ' • ' + termText;

      if (navigator.share) {
        navigator.share({ title: 'Lịch Vạn Niên', text: msg }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () {
          notify('Đã sao chép thông tin ngày! Anh dán gửi Zalo/Messenger là xong 💜');
        }).catch(function () { notify(msg); });
      } else {
        notify(msg);
      }
    });
  }

  // ==================== 3. NHẮC NGÀY GIỖ / SỰ KIỆN ÂM LỊCH ====================
  var gioItems = loadJSON(GIO_KEY, []);

  function getNextOccurrenceSolar(lDay, lMonth) {
    var now = new Date();
    var todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    for (var y = now.getFullYear(); y <= now.getFullYear() + 2; y++) {
      var s = LE.convertLunar2Solar(lDay, lMonth, y, 0, 7);
      if (!s) s = LE.convertLunar2Solar(Math.min(29, lDay), lMonth, y, 0, 7);
      if (!s) continue;
      var ms = new Date(s[2], s[1] - 1, s[0]).getTime();
      if (ms >= todayMid) {
        return { d: s[0], m: s[1], y: s[2], diffDays: Math.round((ms - todayMid) / 86400000) };
      }
    }
    return null;
  }

  function renderGioList() {
    var listEl = document.getElementById('gio-list');
    if (!listEl) return;
    if (!gioItems.length) {
      listEl.innerHTML = '<li class="note-empty">Chưa có ngày giỗ / sự kiện Âm lịch nào. Thêm ở trên để app tự đếm ngược hàng năm!</li>';
      return;
    }
    var enriched = gioItems.map(function (it) {
      return { item: it, next: getNextOccurrenceSolar(it.lDay, it.lMonth) };
    }).sort(function (a, b) {
      return (a.next ? a.next.diffDays : 9999) - (b.next ? b.next.diffDays : 9999);
    });
    listEl.innerHTML = '';
    enriched.forEach(function (entry) {
      var it = entry.item;
      var next = entry.next;
      var li = document.createElement('li');
      li.className = 'gio-item';
      var cdText = !next ? '' : (next.diffDays === 0 ? 'Hôm nay!' : 'Còn ' + next.diffDays + ' ngày');
      li.innerHTML =
        '<div class="gio-item-main">' +
        '<strong>' + escapeHTML(it.name) + '</strong>' +
        '<span class="gio-item-sub">ÂL: ' + pad2(it.lDay) + '/' + pad2(it.lMonth) + ' hàng năm' +
        (next ? ' → Dương: ' + pad2(next.d) + '/' + pad2(next.m) + '/' + next.y : '') + '</span>' +
        '</div>' +
        (cdText ? '<span class="gio-countdown">' + cdText + '</span>' : '') +
        '<button type="button" class="note-del" title="Xóa">×</button>';
      li.querySelector('.note-del').addEventListener('click', function () {
        gioItems = gioItems.filter(function (g) { return g.id !== it.id; });
        saveJSON(GIO_KEY, gioItems);
        renderGioList();
      });
      listEl.appendChild(li);
    });
  }

  function exportGioICS() {
    if (!gioItems.length) {
      notify('Chưa có ngày giỗ / sự kiện Âm lịch nào để xuất.');
      return;
    }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LichVanNienVN//VI', 'CALSCALE:GREGORIAN'];
    var startY = new Date().getFullYear();
    gioItems.forEach(function (it) {
      for (var y = startY; y <= startY + 10; y++) {
        var s = LE.convertLunar2Solar(it.lDay, it.lMonth, y, 0, 7);
        if (!s) s = LE.convertLunar2Solar(Math.min(29, it.lDay), it.lMonth, y, 0, 7);
        if (!s) continue;
        var nextDay = LE.jdToDate(LE.jdFromDate(s[0], s[1], s[2]) + 1);
        lines.push('BEGIN:VEVENT');
        lines.push('UID:gio-' + it.id + '-' + y + '@lichvannien');
        lines.push('DTSTART;VALUE=DATE:' + icsDate(s[2], s[1], s[0]));
        lines.push('DTEND;VALUE=DATE:' + icsDate(nextDay[2], nextDay[1], nextDay[0]));
        lines.push('SUMMARY:' + icsEscape(it.name + ' (' + it.lDay + '/' + it.lMonth + ' ÂL)'));
        lines.push('DESCRIPTION:' + icsEscape('Sự kiện Âm lịch lặp lại hàng năm từ Lịch Vạn Niên Việt Nam.'));
        lines.push('END:VEVENT');
      }
    });
    lines.push('END:VCALENDAR');
    downloadText('lich-gio-am-lich.ics', lines.join('\r\n'), 'text/calendar');
    notify('Đã xuất file lich-gio-am-lich.ics (10 năm tới)!');
  }

  function exportAllNotesICS() {
    var rawNotes = loadJSON('lich_van_nien_2027_notes_v1', {});
    var keys = Object.keys(rawNotes);
    if (!keys.length && !gioItems.length) {
      notify('Chưa có ghi chú hay ngày giỗ nào để xuất.');
      return;
    }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LichVanNienVN//VI', 'CALSCALE:GREGORIAN'];
    keys.forEach(function (k) {
      var parts = k.split('-');
      if (parts.length !== 3) return;
      var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
      var nextDay = LE.jdToDate(LE.jdFromDate(d, m, y) + 1);
      (rawNotes[k] || []).forEach(function (n, idx) {
        if (!n || !n.text) return;
        lines.push('BEGIN:VEVENT');
        lines.push('UID:note-' + k + '-' + idx + '@lichvannien');
        lines.push('DTSTART;VALUE=DATE:' + icsDate(y, m, d));
        lines.push('DTEND;VALUE=DATE:' + icsDate(nextDay[2], nextDay[1], nextDay[0]));
        lines.push('SUMMARY:' + icsEscape((n.time ? '[' + n.time + '] ' : '') + n.text));
        lines.push('END:VEVENT');
      });
    });
    lines.push('END:VCALENDAR');
    downloadText('ghi-chu-lich-van-nien.ics', lines.join('\r\n'), 'text/calendar');
    notify('Đã xuất file ghi-chu-lich-van-nien.ics cho Google/Apple Calendar!');
  }

  function initGioAndICS() {
    var form = document.getElementById('form-gio');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('gio-name').value.trim();
        var d = parseInt(document.getElementById('gio-day').value, 10);
        var m = parseInt(document.getElementById('gio-month').value, 10);
        if (!name || !d || !m || d < 1 || d > 30 || m < 1 || m > 12) return;
        gioItems.push({ id: 'g_' + Date.now(), name: name, lDay: d, lMonth: m });
        saveJSON(GIO_KEY, gioItems);
        document.getElementById('gio-name').value = '';
        renderGioList();
        notify('Đã thêm "' + name + '" (' + d + '/' + m + ' ÂL)!');
      });
    }
    var btnGioIcs = document.getElementById('btn-export-gio-ics');
    if (btnGioIcs) btnGioIcs.addEventListener('click', exportGioICS);
    var btnAllIcs = document.getElementById('btn-export-ics');
    if (btnAllIcs) btnAllIcs.addEventListener('click', exportAllNotesICS);
    renderGioList();
  }

  // ==================== 4. SỔ TIỀN MỪNG ====================
  var gifts = loadJSON(GIFT_KEY, []);

  function renderGifts() {
    var listEl = document.getElementById('gift-list');
    var sumEl = document.getElementById('gift-summary');
    var totEl = document.getElementById('gift-totals');
    if (!listEl) return;

    var totalDi = 0, totalNhan = 0;
    gifts.forEach(function (g) {
      if (g.type === 'nhan') totalNhan += Number(g.amount) || 0;
      else totalDi += Number(g.amount) || 0;
    });
    if (sumEl) sumEl.textContent = gifts.length + ' mục';
    if (totEl) {
      totEl.innerHTML =
        '<span class="gift-pill">Đã đi mừng: ' + formatMoney(totalDi) + '</span>' +
        '<span class="gift-pill gift-pill--in">Đã nhận mừng: ' + formatMoney(totalNhan) + '</span>';
    }
    if (!gifts.length) {
      listEl.innerHTML = '<li class="note-empty">Chưa có khoản tiền mừng nào được ghi lại.</li>';
      return;
    }
    listEl.innerHTML = '';
    gifts.slice().reverse().forEach(function (g) {
      var li = document.createElement('li');
      li.className = 'gift-item is-' + g.type;
      li.innerHTML =
        '<div class="gift-item-main">' +
        '<strong>' + escapeHTML(g.person) + '</strong>' +
        '<span class="gift-item-sub">' + escapeHTML(g.event) + ' • ' + (g.type === 'nhan' ? 'Mừng mình' : 'Mình đi') + ' • ' + escapeHTML(g.date || '') + '</span>' +
        '</div>' +
        '<span class="gift-amount">' + (g.type === 'nhan' ? '+' : '−') + formatMoney(g.amount) + '</span>' +
        '<button type="button" class="note-del" title="Xóa">×</button>';
      li.querySelector('.note-del').addEventListener('click', function () {
        gifts = gifts.filter(function (x) { return x.id !== g.id; });
        saveJSON(GIFT_KEY, gifts);
        renderGifts();
      });
      listEl.appendChild(li);
    });
  }

  function initGifts() {
    var form = document.getElementById('form-gift');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var person = document.getElementById('gift-person').value.trim();
        var ev = document.getElementById('gift-event').value.trim();
        var type = document.getElementById('gift-type').value === 'nhan' ? 'nhan' : 'di';
        var amount = parseInt(document.getElementById('gift-amount').value, 10) || 0;
        if (!person || !ev || amount <= 0) return;
        var now = new Date();
        gifts.push({
          id: 'gf_' + Date.now(),
          person: person,
          event: ev,
          type: type,
          amount: amount,
          date: pad2(now.getDate()) + '/' + pad2(now.getMonth() + 1) + '/' + now.getFullYear()
        });
        saveJSON(GIFT_KEY, gifts);
        document.getElementById('gift-person').value = '';
        document.getElementById('gift-event').value = '';
        document.getElementById('gift-amount').value = '';
        renderGifts();
        notify('Đã ghi "' + person + '" (' + (type === 'nhan' ? 'Mừng mình +' : 'Mình đi −') + formatMoney(amount) + ').', 'Đã lưu tiền mừng');
      });
    }
    renderGifts();
  }

  // ==================== 5. LỌC NGÀY TỐT THEO VIỆC & TUỔI ====================
  var PURPOSE_GOOD_TRUC = {
    general: ['Khai', 'Thành', 'Mãn', 'Định', 'Kiến'],
    wedding: ['Thành', 'Mãn', 'Định', 'Khai', 'Bình'],
    opening: ['Khai', 'Thành', 'Mãn', 'Mở', 'Kiến'],
    ground: ['Thành', 'Định', 'Chấp', 'Khai', 'Bình'],
    car: ['Khai', 'Thành', 'Định', 'Mãn']
  };

  function runGoodDays() {
    var birthY = parseInt(document.getElementById('gd-birth-year').value, 10) || 1990;
    var purpose = document.getElementById('gd-purpose').value;
    var month = parseInt(document.getElementById('gd-month').value, 10) || (new Date().getMonth() + 1);
    var year = getActiveYear();
    var out = document.getElementById('good-days-result');
    if (!out) return;

    var ownerChiIdx = ((birthY + 8) % 12 + 12) % 12;
    var xungChiIdx = LUC_XUNG[ownerChiIdx];
    var totalDays = new Date(year, month, 0).getDate();
    var goodTrucs = PURPOSE_GOOD_TRUC[purpose] || PURPOSE_GOOD_TRUC.general;
    var scored = [];

    for (var d = 1; d <= totalDays; d++) {
      var info = LE.getDayInfo(d, month, year);
      var dayChiIdx = info.canChi.day.chiIdx;
      var score = 50;
      if (info.isHoangDao) score += 25;
      else score -= 15;
      if (goodTrucs.indexOf(info.truc.name) !== -1) score += 15;
      if (info.truc.rating === 'Đại cát') score += 10;
      else if (info.truc.rating === 'Tốt') score += 5;
      else if (info.truc.rating === 'Xấu') score -= 15;
      if (TAM_HOP[ownerChiIdx].indexOf(dayChiIdx) !== -1) score += 10;
      if (dayChiIdx === xungChiIdx) score -= 35;

      scored.push({ d: d, info: info, score: Math.max(0, Math.min(100, score)) });
    }

    scored.sort(function (a, b) { return b.score - a.score; });
    var top = scored.slice(0, 6);
    out.innerHTML = top.map(function (it) {
      var i = it.info;
      return (
        '<div class="gd-row">' +
        '<div><strong>' + i.solar.weekdayShort + ', ' + pad2(it.d) + '/' + pad2(month) + '/' + year + '</strong>' +
        '<div class="gio-item-sub">ÂL: ' + i.lunar.day + '/' + i.lunar.month + ' • ' + i.canChi.day.text + ' • Trực ' + i.truc.name + ' • ' + (i.isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo') + '</div></div>' +
        '<span class="gd-score">' + it.score + '/100</span>' +
        '</div>'
      );
    }).join('');
  }

  function initGoodDays() {
    var form = document.getElementById('form-good-days');
    var monthSel = document.getElementById('gd-month');
    if (monthSel) monthSel.value = String(new Date().getMonth() + 1);
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        runGoodDays();
      });
      runGoodDays();
    }
  }

  // ==================== 6. ĐẾM SỐ NGÀY GIỮA 2 MỐC ====================
  function initDateDiff() {
    var form = document.getElementById('form-date-diff');
    var sInput = document.getElementById('diff-start');
    var eInput = document.getElementById('diff-end');
    var out = document.getElementById('date-diff-result');
    if (!form || !sInput || !eInput || !out) return;
    var now = new Date();
    var todayStr = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    if (!sInput.value) sInput.value = todayStr;
    if (!eInput.value) eInput.value = (now.getFullYear() + 1) + '-01-01';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d1 = new Date(sInput.value + 'T00:00:00');
      var d2 = new Date(eInput.value + 'T00:00:00');
      var days = Math.round(Math.abs(d2.getTime() - d1.getTime()) / 86400000);
      var weeks = Math.floor(days / 7);
      var rem = days % 7;
      var months = (days / 30.4375).toFixed(1);
      out.innerHTML =
        'Khoảng cách: <strong>' + days.toLocaleString('vi-VN') + ' ngày</strong> ' +
        '(' + weeks + ' tuần ' + rem + ' ngày • khoảng ' + months + ' tháng).';
    });
  }

  // ==================== 7. TUỔI XÔNG NHÀ & LỊCH CÚNG 49 - 100 NGÀY ====================
  function runXongNha() {
    var birthY = parseInt(document.getElementById('xn-birth-year').value, 10) || 1990;
    var out = document.getElementById('xong-nha-result');
    if (!out) return;
    var targetYear = getActiveYear();
    var ownerChiIdx = ((birthY + 8) % 12 + 12) % 12;
    var yearChiIdx = ((targetYear + 8) % 12 + 12) % 12;
    var goodChiSet = {};
    TAM_HOP[ownerChiIdx].forEach(function (c) { goodChiSet[c] = true; });
    TAM_HOP[yearChiIdx].forEach(function (c) { goodChiSet[c] = true; });

    var suggestions = [];
    for (var y = targetYear - 60; y <= targetYear - 15; y++) {
      var ci = ((y + 8) % 12 + 12) % 12;
      if (goodChiSet[ci] && ci !== LUC_XUNG[ownerChiIdx] && ci !== LUC_XUNG[yearChiIdx]) {
        suggestions.push(y + ' (' + LE.CAN[((y + 6) % 10 + 10) % 10] + ' ' + LE.CHI[ci] + ')');
      }
    }
    var ownerName = LE.CAN[((birthY + 6) % 10 + 10) % 10] + ' ' + LE.CHI[ownerChiIdx];
    out.innerHTML =
      '<div>Gia chủ sinh <strong>' + birthY + ' (' + ownerName + ')</strong> — xông nhà năm <strong>' + targetYear + '</strong>:</div>' +
      '<div style="margin-top:6px">Các tuổi tam hợp, không xung khắc nổi bật: <strong>' + suggestions.slice(-8).join(' • ') + '</strong></div>';
  }

  function initMemorial() {
    var form = document.getElementById('form-memorial');
    var input = document.getElementById('mem-date');
    var out = document.getElementById('memorial-result');
    if (!form || !input || !out) return;
    var now = new Date();
    if (!input.value) input.value = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var parts = input.value.split('-');
      if (parts.length !== 3) return;
      var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
      var jd0 = LE.jdFromDate(d, m, y);
      var deathLunar = LE.convertSolar2Lunar(d, m, y, 7);
      var milestones = [
        { label: 'Thất đầu (7 ngày)', offset: 6 },
        { label: 'Chung thất (49 ngày)', offset: 48 },
        { label: 'Tốt khốc (100 ngày)', offset: 99 }
      ];
      var html = milestones.map(function (ms) {
        var sd = LE.jdToDate(jd0 + ms.offset);
        var ld = LE.convertSolar2Lunar(sd[0], sd[1], sd[2], 7);
        return '<div><strong>' + ms.label + ':</strong> ' + pad2(sd[0]) + '/' + pad2(sd[1]) + '/' + sd[2] + ' (ÂL: ' + ld[0] + '/' + ld[1] + ')</div>';
      }).join('');
      var y1 = LE.convertLunar2Solar(deathLunar[0], deathLunar[1], deathLunar[2] + 1, 0, 7);
      var y2 = LE.convertLunar2Solar(deathLunar[0], deathLunar[1], deathLunar[2] + 2, 0, 7);
      if (y1) html += '<div><strong>Giỗ đầu (Tiểu tường):</strong> ' + pad2(y1[0]) + '/' + pad2(y1[1]) + '/' + y1[2] + ' (ÂL: ' + deathLunar[0] + '/' + deathLunar[1] + ')</div>';
      if (y2) html += '<div><strong>Giỗ hết (Đại tường):</strong> ' + pad2(y2[0]) + '/' + pad2(y2[1]) + '/' + y2[2] + ' (ÂL: ' + deathLunar[0] + '/' + deathLunar[1] + ')</div>';
      out.innerHTML = html;
    });
  }

  // ==================== 8. THƯỚC LỖ BAN ====================
  function runLoBan() {
    var type = document.getElementById('loban-type').value;
    var cm = parseFloat(document.getElementById('loban-cm').value);
    var out = document.getElementById('loban-result');
    if (!out) return;
    var res = ED.lookupLoBan(type, cm);
    if (!res) {
      out.className = 'loban-result';
      out.textContent = 'Vui lòng nhập kích thước hợp lệ (> 0 cm).';
      return;
    }
    out.className = 'loban-result ' + (res.segment.good ? 'is-good' : 'is-bad');
    out.innerHTML =
      '<div><strong>' + res.cm + ' cm</strong> trên <strong>' + escapeHTML(res.rulerName) + '</strong></div>' +
      '<div>Rơi vào cung: <strong>' + escapeHTML(res.segment.name) + ' (' + (res.segment.good ? 'CUNG ĐỎ — CÁT' : 'CUNG ĐEN — HUNG') + ')</strong></div>' +
      '<div>' + escapeHTML(res.segment.meaning) + '</div>';
  }

  function initLoBan() {
    var form = document.getElementById('form-loban');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      runLoBan();
    });
    document.getElementById('loban-type').addEventListener('change', runLoBan);
    runLoBan();
  }

  // ==================== 9. KHO VĂN KHẤN ====================
  function initVanKhan() {
    var sel = document.getElementById('vk-selector');
    var occ = document.getElementById('vk-occasion');
    var content = document.getElementById('vk-content');
    var decBtn = document.getElementById('vk-font-dec');
    var incBtn = document.getElementById('vk-font-inc');
    var copyBtn = document.getElementById('vk-copy');
    if (!sel || !content) return;

    ED.VAN_KHAN.forEach(function (vk) {
      var o = document.createElement('option');
      o.value = vk.id;
      o.textContent = '[' + vk.category + '] ' + vk.title;
      sel.appendChild(o);
    });

    function showSelected() {
      var found = ED.VAN_KHAN.find(function (v) { return v.id === sel.value; }) || ED.VAN_KHAN[0];
      if (occ) occ.textContent = 'Dịp dùng: ' + found.occasion;
      content.textContent = found.content;
    }

    var fontSize = parseInt(localStorage.getItem(VK_SIZE_KEY), 10) || 16;
    function applyFont() {
      content.style.fontSize = fontSize + 'px';
      localStorage.setItem(VK_SIZE_KEY, String(fontSize));
    }
    applyFont();
    showSelected();

    sel.addEventListener('change', showSelected);
    if (decBtn) decBtn.addEventListener('click', function () {
      fontSize = Math.max(13, fontSize - 2);
      applyFont();
    });
    if (incBtn) incBtn.addEventListener('click', function () {
      fontSize = Math.min(28, fontSize + 2);
      applyFont();
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var found = ED.VAN_KHAN.find(function (v) { return v.id === sel.value; }) || ED.VAN_KHAN[0];
      var text = found.title + '\n\n' + found.content;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          notify('Đã sao chép bài "' + found.title + '"!');
        });
      }
    });
  }

  // ==================== BOOT ====================
  initDarkMode();
  initShareDay();
  initGioAndICS();
  initGifts();
  initGoodDays();
  initDateDiff();
  var xnForm = document.getElementById('form-xong-nha');
  if (xnForm) {
    xnForm.addEventListener('submit', function (e) { e.preventDefault(); runXongNha(); });
    runXongNha();
  }
  initMemorial();
  initLoBan();
  initVanKhan();
})();
