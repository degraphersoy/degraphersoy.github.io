/* =========================================================================
   M.S.V STUDIO – static site enhancements
   - Reservation 문의 폼: 무료 폼 엔드포인트(Web3Forms / Formspree)로 전송
   - 모바일 하단 고정 견적·카카오톡 CTA
   - FAQ 아코디언 보정
   ========================================================================= */
(function () {
  'use strict';

  var cfg = window.MSV_SITE_CONFIG || {};
  var CONTACT_EMAIL = cfg.contactEmail || 'msvstudio@naver.com';
  var KAKAO_LINK = cfg.kakaoLink || 'https://open.kakao.com/o/sk2XTpGe';
  var PHONE = cfg.phone || '010-2855-7609';
  var PHONE_TEL = 'tel:' + String(PHONE).replace(/[^0-9+]/g, '');

  /* ---------------------------------------------------------------- 1. Contact form */
  function initContactForm() {
    var form = document.getElementById('msv-contact-form');
    if (!form) return;
    var statusEl = document.getElementById('msv-contact-status');
    var btn = document.getElementById('msv-contact-submit');
    var privacy = document.getElementById('msv-privacy');
    var privacyArea = form.querySelector('.contact-privacy-area');
    var privacyText = form.querySelector('.contact-privacy-text');
    var privacyBox = form.querySelector('.contact-privacy-box');

    function setStatus(html, cls) {
      if (!statusEl) return;
      statusEl.className = 'msv-contact-status' + (cls ? ' ' + cls : '');
      statusEl.innerHTML = html;
    }

    var fallbackHtml =
      '지금은 온라인 접수 연결이 준비 중입니다. 아래 방법으로 바로 문의해 주실 수 있습니다.<br>' +
      '<a href="' + KAKAO_LINK + '" target="_blank" rel="noopener">카카오톡 1:1 문의</a> · ' +
      '<a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a> · ' +
      '<a href="' + PHONE_TEL + '">' + PHONE + '</a>';

    if (privacy) {
      privacy.addEventListener('change', function () {
        if (privacy.checked && privacyArea) privacyArea.classList.remove('contact-privacy-error');
      });
    }
    if (privacyText && privacyBox) {
      privacyText.addEventListener('click', function () {
        var isOpen = privacyBox.getAttribute('data-msv-open') === '1';
        privacyBox.setAttribute('data-msv-open', isOpen ? '0' : '1');
        privacyBox.style.display = isOpen ? '' : 'block';
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('');
      if (privacyArea) privacyArea.classList.remove('contact-privacy-error');

      var fd = new FormData(form);
      if (fd.get('_gotcha')) return; // honeypot: silently ignore bots

      if (privacy && !privacy.checked) {
        if (privacyArea) privacyArea.classList.add('contact-privacy-error');
        setStatus('개인정보 수집 및 이용에 동의해 주세요.', 'is-err');
        return;
      }

      var endpoint = '';
      var payload = {
        '브랜드명': (fd.get('brand') || '').toString(),
        '담당자 성함': (fd.get('name') || '').toString(),
        '휴대폰 번호': (fd.get('phone') || '').toString(),
        '이메일 주소': (fd.get('email') || '').toString(),
        '촬영 문의 내용': (fd.get('message') || '').toString(),
        subject: '[M.S.V STUDIO] 촬영 문의 - ' + ((fd.get('brand') || fd.get('name') || '홈페이지 예약 문의')).toString(),
        from_name: (fd.get('name') || 'Website Visitor').toString(),
        replyto: (fd.get('email') || '').toString(),
        page_url: location.href
      };

      if (cfg.formspreeEndpoint) {
        endpoint = cfg.formspreeEndpoint;
      } else if (cfg.web3formsAccessKey) {
        endpoint = 'https://api.web3forms.com/submit';
        payload.access_key = cfg.web3formsAccessKey;
        payload.botcheck = 'false';
      }

      if (!endpoint) {
        setStatus(fallbackHtml, 'is-err');
        return;
      }

      if (btn) btn.disabled = true;
      setStatus('전송 중입니다…', '');

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (j) {
            return { ok: res.ok, body: j || {} };
          });
        })
        .then(function (r) {
          var failed = !r.ok || r.body.success === false || (r.body.ok === false);
          if (failed) {
            throw new Error(r.body.message || r.body.error || ('HTTP ' + (r.body || {}).status));
          }
          setStatus('문의가 접수되었습니다. 확인 후 빠르게 연락드리겠습니다. 감사합니다.', 'is-ok');
          form.reset();
          if (btn) btn.disabled = false;
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          setStatus('전송에 실패했습니다. 잠시 후 다시 시도하시거나 ' +
            '<a href="' + KAKAO_LINK + '" target="_blank" rel="noopener">카카오톡</a> · ' +
            '<a href="mailto:' + CONTACT_EMAIL + '">이메일</a>로 문의해 주세요.', 'is-err');
        });
    });
  }

  /* ---------------------------------------------------------------- 2. Mobile floating CTA */
  function initMobileCta() {
    if (document.querySelector('.msv-mobile-cta')) return;
    if (document.getElementById('msv-contact-form')) return; // Reservation page already has form
    var path = location.pathname;
    if (/^\/(Reservation|Price-)/.test(path) || path.indexOf('/Reservation') === 0 || path.indexOf('/Price-') === 0) return;

    var wrap = document.createElement('div');
    wrap.className = 'msv-mobile-cta';
    wrap.setAttribute('aria-label', '빠른 문의');
    wrap.innerHTML =
      '<a href="/Price-%EC%B4%AC%EC%98%81%EA%B2%AC%EC%A0%81">견적 보기</a>' +
      '<a class="msv-mobile-cta-kakao" href="' + KAKAO_LINK + '" target="_blank" rel="noopener">카카오톡 문의</a>';
    document.body.appendChild(wrap);
    document.body.classList.add('msv-has-mobile-cta');
  }

  /* ---------------------------------------------------------------- 3. FAQ search (client-side filter) */
  function initFaqSearch() {
    var el = document.querySelector('.userEL19722473');
    if (!el) return;
    var btn = el.querySelector('.search-btn');
    var input = el.querySelector('#stx');
    var sfl = el.querySelector('#sfl');
    if (!btn || !input) return;
    function apply() {
      var q = (input.value || '').trim().toLowerCase();
      var field = sfl ? sfl.value : 'all';
      var items = el.querySelectorAll('.layout-row .item');
      var shown = 0;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var title = (it.querySelector('.tpl-forum-list-title') || {}).textContent || '';
        var cont = (it.querySelector('.tpl-forum-list-cont') || {}).textContent || '';
        var hay = field === 'title' ? title : field === 'content' ? cont : (title + ' ' + cont);
        var ok = !q || hay.toLowerCase().indexOf(q) >= 0;
        it.style.display = ok ? '' : 'none';
        if (ok) shown++;
      }
      var nav = el.querySelector('.pagination-box');
      if (nav) nav.style.display = q ? 'none' : '';
    }
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); apply(); }, true);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); apply(); }
    }, true);
  }

  function boot() {
    initContactForm();
    initMobileCta();
    initFaqSearch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
