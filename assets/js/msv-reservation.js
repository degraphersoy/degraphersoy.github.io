/* M.S.V STUDIO — Reservation shooting schedule calendar (Reservation pages only)
 * Reads assets/data/schedule.json (status only: available / booked / closed).
 * Clicking an available date fills the reservation form's 희망 촬영일 field
 * and syncs the "희망 촬영일(협의 가능)" line in the message template.
 */
(function () {
  'use strict';
  if (window.__msvReservationLoaded) return;
  window.__msvReservationLoaded = true;

  var SCHEDULE_URL = 'assets/data/schedule.json';
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var STATUS_TEXT = { available: '가능', booked: '마감', closed: '휴무' };
  var STATUS_ARIA = { available: '예약 가능', booked: '마감', closed: '휴무' };
  var DEFAULT_NOTE = '날짜를 선택하시면 아래 예약 폼의 희망 촬영일에 자동으로 입력됩니다.';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function kstToday() {
    // Asia/Seoul is UTC+9 all year (no DST).
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function parseYmd(s) {
    var p = String(s).split('-');
    return { y: parseInt(p[0], 10), m: parseInt(p[1], 10), d: parseInt(p[2], 10) };
  }
  function weekday(s) {
    var p = parseYmd(s);
    return WD[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()];
  }
  function formatLong(s) {
    var p = parseYmd(s);
    return p.y + '년 ' + p.m + '월 ' + p.d + '일 (' + weekday(s) + ')';
  }
  function monthIdx(s) {
    var p = parseYmd(s);
    return p.y * 12 + (p.m - 1);
  }
  function monthLabel(idx) {
    return Math.floor(idx / 12) + '년 ' + (idx % 12 + 1) + '월';
  }
  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') {
        var p = { page_path: location.pathname };
        if (params) for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) p[k] = params[k];
        window.gtag('event', name, p);
      }
    } catch (e) {}
  }

  function init() {
    var cal = document.querySelector('[data-msv-cal]');
    if (!cal || !cal.parentNode) return;
    var grid = cal.querySelector('[data-cal-grid]');
    var label = cal.querySelector('[data-cal-label]');
    var prevBtn = cal.querySelector('[data-cal-prev]');
    var nextBtn = cal.querySelector('[data-cal-next]');
    var note = document.querySelector('[data-cal-msg]');

    var dateInput = document.querySelector('[data-contact-date]');
    var timeSel = document.querySelector('[data-contact-timeslot]');
    var roleSel = document.querySelector('[data-contact-role]');
    var msgArea = document.querySelector('[data-contact-message]');

    var state = {
      days: null,
      today: kstToday(),
      minMonth: 0,
      maxMonth: 0,
      viewMonth: 0,
      selected: null
    };

    function setNote(text, active) {
      if (!note) return;
      note.textContent = text;
      if (active) note.classList.add('is-active');
      else note.classList.remove('is-active');
    }

    function syncMessageLine() {
      if (!msgArea || !dateInput) return;
      var d = dateInput.value;
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      var parts = [formatLong(d)];
      if (timeSel && timeSel.value) parts.push(timeSel.value);
      var line = parts.join(' / ');
      var re = /((?:•|·|-)?[ \t]*희망[ \t]*촬영일[ \t]*\(협의[ \t]*가능\)[ \t]*[:：][ \t]*)([^\n]*)/;
      if (re.test(msgArea.value)) {
        msgArea.value = msgArea.value.replace(re, function (m, pre) { return pre.replace(/[ \t]*$/, '') + ' ' + line; });
      }
    }

    function flashRow() {
      var row = document.querySelector('.msv-resv-row');
      if (!row) return;
      row.classList.remove('msv-flash');
      void row.offsetWidth;
      row.classList.add('msv-flash');
      window.setTimeout(function () {
        try { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { row.scrollIntoView(); }
      }, 60);
    }

    function selectDate(dateStr) {
      if (!state.days || state.days[dateStr] !== 'available') return;
      state.selected = dateStr;
      if (dateInput) dateInput.value = dateStr;
      syncMessageLine();
      render();
      setNote(formatLong(dateStr) + ' 선택됨 — 아래 예약 폼의 희망 촬영일에 입력되었습니다.', true);
      track('reservation_date_select', { date: dateStr });
      flashRow();
    }

    function render() {
      if (!state.days) return;
      var y = Math.floor(state.viewMonth / 12);
      var m = state.viewMonth % 12 + 1;
      if (label) label.textContent = monthLabel(state.viewMonth);
      if (prevBtn) prevBtn.disabled = state.viewMonth <= state.minMonth;
      if (nextBtn) nextBtn.disabled = state.viewMonth >= state.maxMonth;

      var frag = document.createDocumentFragment();
      var firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
      var lastDate = new Date(Date.UTC(y, m, 0)).getUTCDate();
      var i;
      for (i = 0; i < firstDow; i++) {
        var e = document.createElement('div');
        e.className = 'msv-cal-cell is-empty';
        e.setAttribute('aria-hidden', 'true');
        frag.appendChild(e);
      }
      for (var d = 1; d <= lastDate; d++) {
        var ds = y + '-' + pad2(m) + '-' + pad2(d);
        var status = state.days[ds];
        var cell;
        if (!status || !STATUS_TEXT[status] || ds < state.today) {
          cell = document.createElement('div');
          cell.className = 'msv-cal-cell is-off';
          cell.innerHTML = '<span class="msv-cal-d">' + d + '</span>';
          cell.setAttribute('aria-label', formatLong(ds) + ' 선택 불가');
          frag.appendChild(cell);
          continue;
        }
        cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'msv-cal-cell is-' + status + (state.selected === ds ? ' is-selected' : '');
        cell.dataset.date = ds;
        cell.dataset.status = status;
        cell.setAttribute('aria-label', formatLong(ds) + ' ' + STATUS_ARIA[status]);
        cell.innerHTML = '<span class="msv-cal-d">' + d + '</span><span class="msv-cal-st">' + STATUS_TEXT[status] + '</span>';
        if (status !== 'available') {
          cell.disabled = true;
          cell.setAttribute('aria-disabled', 'true');
        }
        frag.appendChild(cell);
      }
      grid.innerHTML = '';
      grid.appendChild(frag);
    }

    grid.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button[data-date]') : null;
      if (!btn || btn.disabled) return;
      selectDate(btn.dataset.date);
    });

    if (prevBtn) prevBtn.addEventListener('click', function () {
      if (state.viewMonth > state.minMonth) { state.viewMonth--; render(); }
    });
    if (nextBtn) nextBtn.addEventListener('click', function () {
      if (state.viewMonth < state.maxMonth) { state.viewMonth++; render(); }
    });
    if (timeSel) timeSel.addEventListener('change', function () {
      syncMessageLine();
      if (timeSel.value) track('reservation_time_select', { time: timeSel.value });
    });
    if (roleSel) roleSel.addEventListener('change', function () {
      if (roleSel.value) track('reservation_role_select', { role: roleSel.value });
    });
    if (dateInput) dateInput.addEventListener('change', function () {
      var v = dateInput.value;
      if (v && state.days && state.days[v] === 'available' && v >= state.today) {
        state.selected = v;
        if (state.days[v]) state.viewMonth = monthIdx(v);
        render();
        setNote(formatLong(v) + ' 선택됨 — 아래 예약 폼의 희망 촬영일에 입력되었습니다.', true);
        syncMessageLine();
      } else if (!v) {
        state.selected = null;
        render();
        setNote(DEFAULT_NOTE, false);
      }
    });
    document.addEventListener('msv:reservation:reset', function () {
      state.selected = null;
      if (dateInput) dateInput.value = '';
      if (timeSel) timeSel.value = '';
      if (roleSel) roleSel.value = '';
      render();
      setNote(DEFAULT_NOTE, false);
    });

    fetch(SCHEDULE_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        if (!data || !data.days || typeof data.days !== 'object') throw new Error('bad schedule');
        state.days = data.days;
        var from = data.from || Object.keys(data.days).sort()[0];
        var to = data.to || Object.keys(data.days).sort().slice(-1)[0];
        state.minMonth = monthIdx(from);
        state.maxMonth = monthIdx(to);
        var todayMonth = monthIdx(state.today);
        // open on the first month that actually has an available date (today or later)
        var firstAvail = Object.keys(data.days).sort().filter(function (k) {
          return data.days[k] === 'available' && k >= state.today;
        })[0];
        state.viewMonth = firstAvail ? monthIdx(firstAvail) : Math.min(Math.max(todayMonth, state.minMonth), state.maxMonth);
        if (dateInput) {
          dateInput.min = from;
          dateInput.max = to;
          var iv = dateInput.value;
          if (iv && data.days[iv] === 'available' && iv >= state.today) {
            state.selected = iv;
            state.viewMonth = monthIdx(iv);
            syncMessageLine();
            setNote(formatLong(iv) + ' 선택됨 — 아래 예약 폼의 희망 촬영일에 입력되었습니다.', true);
          }
        }
        render();
        if (!state.selected) setNote(DEFAULT_NOTE, false);
      })
      .catch(function () {
        if (label) label.textContent = '스케줄';
        grid.innerHTML = '';
        setNote('스케줄을 불러오지 못했습니다. 아래 예약 폼 또는 AI 빠른 상담으로 문의해 주세요.', false);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
