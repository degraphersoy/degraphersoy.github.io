let robots_css = ` 
  .robots-button {all: unset; display: inline-block; background: none; border: none; padding: 0; margin: 0; font: inherit; color: inherit; cursor: pointer; text-align: center; text-decoration: none; line-height: normal; -webkit-appearance: none; -moz-appearance: none;}
  .robots-svg:not(.robots-form__itemCancel):not(.robots-form__itemConfirm) {width: 15px;height: 15px;}
  .robots-divider {width: 100%;height: 1px;background-color: #e6e8ea;}

  .robots-background {box-sizing: border-box;display: none;position: fixed;top: 50%; left: 50%;transform: translate(-50%, -50%);width: 100%;height: 100%;opacity: 0.9;background-color: #eeeff3;z-index: 9998;}
  .robots-modal > :nth-child(1 of .robots-divider) {position: sticky;top: 130px;z-index: 10000;}
  .robots-modal > :nth-child(2 of .robots-divider) {position: sticky;top: 181px;z-index: 10000;}
  .robots-modal > :nth-child(3 of .robots-divider) {position: sticky;top: 182px;height: 30px;background: #fff;z-index: 10000;}
  .robots-modal {box-sizing: border-box;display: none;position: fixed;top: 50%; left: 50%;transform: translate(-50%, -50%);width: 900px;height: 100%;background-color: #fff;font-family: 'Noto Sans KR';z-index: 9999;overflow-y: auto;-ms-overflow-style: none;}
  .robots-modal::-webkit-scrollbar {width: 3px;}
  .robots-modal::-webkit-scrollbar-thumb {background-color: #d1d3d5;}
  .robots-modal::-webkit-scrollbar-track {background-color: #f3f4f5;}
  .robots-modal .tab-content {display: none;}
  .robots-modal .tab-content.active {display: block;}

  .robots-header {padding: 24px 40px 24px;position: sticky;top: 1px;z-index: 10000;background: #fff;height: 142px;border-bottom: 1px solid #e6e8ea;}
  .robots-header2 {display:flex; justify-content: space-between;}
  .robots-header__title {height: 35px;font-family: 'Noto Sans KR';font-size: 24px;font-weight: normal;font-stretch: normal;font-style: normal;line-height: 1.46;letter-spacing: normal;text-align: left;color: #222428;margin-bottom:20px;}
  .robots-header__title-explain {line-height: 1.63;font-size: 12px;color: #696c71;background: #fff;}
  .robots-header__btns {display: flex;justify-content: space-between;}
  .robots-header__btn {width: 120px;height: 40px;border-radius: 3px;border: none;color: #696c71;}
  .robots-header__btn--close {background-color: #f5f5f5;margin-right:10px;}
  .robots-header__btn--save {background-color: #4789e7;color: #fff;}
  
  .robots-site-menu {border-bottom:1px solid #e6e8ea; background-color:#fff; padding: 0 40px; position: sticky; top: 143px; z-index:10000; height: 50px;}
  .robots-site-menu ul {display: flex;}
  .robots-site-menu li {display: inline-block; position:relative; padding:0;}
  .robots-site-menu li a {padding:10px 15px; font-size:14px; color:#222428; min-width:104px; text-align: center; box-sizing: border-box; line-height: 1.43; letter-spacing: -0.35px; height: 50px; display: flex; justify-content: center; align-items: center;}
  .robots-site-menu li.active a {border-bottom:3px solid #4789e7; color:#222428;}
  .robots-site-menu li:not(.active) a {opacity: 0.3;}
  .robots-site-menu li:hover:not(.active) a {border-bottom:3px solid rgba(107,137,231, .15); color:#222428; opacity: 1;}
  .robots-site-menu .robots-site-menu-container:before, .site-menu .container:after {display:block; content:none;}

  #robots-content .robots-toggle {display: flex;align-items: center;width: 100%;height: 50px;padding: 0 40px;position: sticky;top: 193px;z-index: 10000;background: white;border-bottom: 1px solid #e6e8ea;}
  #robots-content .robots-toggle__switch {position: relative;display: inline-block;width: 34px;height: 18px;}
  #robots-content .robots-toggle__switch input {display: none;}
  #robots-content .robots-toggle__slider {position: absolute;cursor: pointer;background-color: var(--color-bg-disabled, #d6d9dc);border: solid 1px var(--color-content-placeholder, #b4b5b5);border-radius: 50px;width: 34px;height: 18px;transition: background-color 0.2s ease, border-color 0.2s ease;}
  #robots-content .robots-toggle__slider::before {position: absolute;content: "";height: 16px;width: 16px;background-color: #fff;border-radius: 50%;transition: transform 0.2s ease;left: 0;top: 0;}
  #robots-content .robots-toggle__slider:hover {border: solid 1px #adcbf3;background-color: #c3dbfc;}
  #robots-content .robots-toggle__switch input:checked + .robots-toggle__slider {background-color: #3b89ff;border: 1px solid #0e62cd;}
  #robots-content .robots-toggle__switch input:checked + .robots-toggle__slider::before {transform: translateX(16px);}
  #robots-content .robots-toggle__switch input:checked + .robots-toggle__slider:hover {background-color: #1b6eeb;border: 1px solid #0759c2;}
  #robots-content .robots-toggle div {display: flex;align-items: center;width: 164px;}
  #robots-content .robots-toggle div > span {font-family: 'Noto Sans KR';font-size: 13px;font-weight: normal;font-stretch: normal;font-style: normal;line-height: 1.46;letter-spacing: -0.33px;text-align: left;margin-right: 10px;}

  #robots-content .robots-form {display: flex;flex-direction: column;padding: 0 40px;margin-top: 2px;}
  #robots-content .robots-form table {width: 100%;border-radius: 3px;border: solid 1px #e6e8ea;border-collapse: collapse;}
  #robots-content .robots-form table tr {box-sizing: border-box;width: 100%;border-bottom: solid 1px #e6e8ea;}
  #robots-content .robots-form table th {padding: 10px 0 11px 0;height: 19px;font-family: 'Noto Sans KR';font-size: 13px;font-weight: normal;font-stretch: normal;font-style: normal;line-height: 1.46;letter-spacing: -0.13px;}
  #robots-content .robots-form table th:first-child,
  #robots-content .robots-form table td:first-child {width: 38px;text-align: center;vertical-align: middle;position: relative;}
  #robots-content .robots-form table th:nth-child(2),
  #robots-content .robots-form table td:nth-child(2) {width: 50px;text-align: center;}
  #robots-content .robots-form table th:nth-child(3),
  #robots-content .robots-form table td:nth-child(3) {width: 236px;}
  #robots-content .robots-form table th:nth-child(4),
  #robots-content .robots-form table td:nth-child(4) {width: 122px;}
  #robots-content .robots-form table th:last-child,
  #robots-content .robots-form table td:last-child {width: auto;}
  #robots-content .robots-form table td {height: 40px;padding: 0;}
  #robots-content .robots-form table tbody tr.ui-sortable-helper {display: table;table-layout: fixed;background-color: #fff;box-sizing: border-box;}
  #robots-content .robots-form table tbody tr.ui-sortable-helper td,
  #robots-content .robots-form table tbody tr.ui-sortable-helper input {box-sizing: border-box;}
  #robots-content .robots-form__dragHandle {opacity: 0;transition: opacity 0.5s;cursor: move;display: block;width: 20px;height: 20px;margin: 0 auto;fill: #949fab;}
  #robots-content .robots-form__dragHandle:hover {fill: #4789E7;}
  #robots-content .robots-form table tr:hover .robots-form__dragHandle {opacity: 1;}
  #robots-content .robots-form table tbody tr:hover{outline: 1px solid #4789e7;}
  #robots-content .robots-form table td:nth-child(3) input {color: var(--color-content-secondary);width: 90%;height: 30px;border-radius: 3px;border: solid 1px #dbdcdf;padding: 5px;}
  #robots-content .robots-form table td:last-child {display: grid;grid-template-columns: minmax(0, 1fr) 32px 32px;align-items: center;column-gap: 8px;padding: 4px 10px;}
  #robots-content .robots-form table td:last-child input {color: var(--color-content-secondary);width: 100%;height: 30px;border-radius: 3px;border: solid 1px #dbdcdf;padding: 6px 10px;}
  #robots-content .robots-form table td:last-child button {position: static;width: 32px;height: 32px;display: flex;justify-content: center;align-items: center;}
  #robots-content .robots-form table td:last-child .robots-form__cancelBtn {background-color: transparent;}
  #robots-content .robots-form table td:last-child .robots-form__confirmBtn {border-radius: 3px;background-color: #4789e7;fill: #fff;transition: background-color 0.2s ease;}
  #robots-content .robots-form table td:last-child .robots-form__confirmBtn:hover {background-color: #5997F1;}
  #robots-content .robots-form table input:focus {border-color: #4789e7;}
  #robots-content .robots-form table input[name="user-agent"]:not([readonly]):hover,
  #robots-content .robots-form table input[name="value"]:not([readonly]):hover {border-color: #9bc5ff;}
  #robots-content .robots-form table input[readonly] {pointer-events: none;background-color: #fafafa;color: #b1b3b7 !important;}
  #robots-content .robots-form table select {width: 85%;height: 30px;border-radius: 3px;border: solid 1px #e6e8ea;background-color: #fff;}
  #robots-content .robots-form table select:focus {border-color: #4789e7;}
  #robots-content .robots-form table .bootstrap-select {width: 85% !important;height: 32px; cursor:default;}
  #robots-content .robots-form table .bootstrap-select > .dropdown-toggle {height: 32px;padding: 6px 10px;border-radius: 3px;border: solid 1px var(--color-line-primary);background-color: var(--color-bg-white);font-size: 14px;line-height: 1.5;color: #222428;}
  #robots-content .robots-form table .bootstrap-select:not(.disabled) .filter-option,
  #robots-content .robots-form table .bootstrap-select:not(.disabled) .filter-option-inner-inner {font-size: 14px;line-height: 1.5;color: #696c71;}
  #robots-content .robots-form table .bootstrap-select.disabled .filter-option,
  #robots-content .robots-form table .bootstrap-select.disabled .filter-option-inner-inner {font-size: 14px;line-height: 1.5;color: var(--color-content-placeholder);}
  #robots-content .robots-form table .bootstrap-select.disabled > .dropdown-toggle,
  #robots-content .robots-form table .bootstrap-select > .dropdown-toggle.disabled {padding: 6px 10px;border-radius: 3px;border: solid 1px var(--color-line-primary);background-color: var(--color-bg-white);}
  #robots-content .robots-form table .bootstrap-select .btn.btn-default.dropdown-toggle.disabled {background-color: #ffffff !important;border: solid 1px var(--color-line-primary) !important;opacity: 1;}
  #robots-content .robots-form table .bootstrap-select.open > .dropdown-toggle,
  #robots-content .robots-form table .dropdown.bootstrap-select.bs3.open > .dropdown-toggle {border: solid 1px var(--color-brand-primary);background-color: var(--color-bg-white);}
  #robots-content .robots-form table .bootstrap-select > .dropdown-toggle .bs-caret .caret {border-top-color: #696c71;}
  #robots-content .robots-form table .bootstrap-select > .dropdown-toggle:focus,
  #robots-content .robots-form table .bootstrap-select > .dropdown-toggle:active,
  #robots-content .robots-form table .bootstrap-select.open > .dropdown-toggle,
  #robots-content .robots-form table .bootstrap-select.open > .dropdown-toggle:focus,
  #robots-content .robots-form table .bootstrap-select.open > .dropdown-toggle:active {outline: none !important;box-shadow: none !important;}
  #robots-content .robots-form table .bootstrap-select.open > .dropdown-toggle .bs-caret .caret,
  #robots-content .robots-form table .dropdown.bootstrap-select.bs3.open > .dropdown-toggle .bs-caret .caret {border-top: 0;border-bottom: 4px dashed #4789e7;border-right: 4px solid transparent;border-left: 4px solid transparent;}
  .robots-modal .bootstrap-select .dropdown-menu > li > a {padding: 7px 10px;font-size: 14px;line-height: 1.5;}
  .robots-modal .bootstrap-select .dropdown-menu > li:not(.selected):not(.active) > a {color: #696c71;}
  .robots-modal .bootstrap-select .dropdown-menu > li > a:hover,
  .robots-modal .bootstrap-select .dropdown-menu > li > a:focus {background-color: #fafafa;}
  .robots-modal .bootstrap-select .dropdown-menu > li.selected > a,
  .robots-modal .bootstrap-select .dropdown-menu > li.active > a {background-color: var(--color-bg-white);color: var(--color-brand-primary);}
  .robots-modal .bootstrap-select .dropdown-menu > li.selected > a:hover,
  .robots-modal .bootstrap-select .dropdown-menu > li.active > a:hover,
  .robots-modal .bootstrap-select .dropdown-menu > li.selected > a:focus,
  .robots-modal .bootstrap-select .dropdown-menu > li.active > a:focus {background-color: #fafafa;}
  .robots-modal .bootstrap-select .dropdown-menu.open {z-index: 10002;border-radius: 3px;box-shadow: 0 10px 20px 0 rgba(0, 0, 0, 0.1);border: solid 1px var(--color-line-primary);background-color: var(--color-bg-white);}
  #robots-content .robots-form__itemModify,
  #robots-content .robots-form__itemConfirm,
  #robots-content .robots-form__itemDelete {cursor: pointer;position: static;justify-self: center;align-self: center;margin: 0;}
  #robots-content .robots-form__itemModify,
  #robots-content .robots-form__itemDelete {width: 24px;height: 24px;fill: #b1b3b7;}
  #robots-content .robots-form__itemCancel {fill: #b1b3b7;}
  #robots-content .robots-form__itemCancel:hover,
  #robots-content .robots-form__itemModify:hover,
  #robots-content .robots-form__itemDelete:hover {fill: #696C71 !important;}
  #robots-content .robots-form-btns {display: flex;margin-top: 15.5px;margin-bottom: 25px;justify-content: space-between;}
  #robots-content .robots-form-btns > div {display: flex;}
  #robots-content .robots-form-btns__btn {display: inline-flex;align-items: center;justify-content: center;gap: 3px;height: 36px;border-radius: 3px;border: solid 1px var(--color-line-primary);background-color: var(--color-bg-white);color: #222428;fill: #222428;}
  #robots-content .robots-form-btns__btn:hover {background-color: #FAFAFA;}
  #robots-content .robots-form-btns__addItem,
  #robots-content .robots-form-btns__loadFileBtn {width: 98px;}
  #robots-content .robots-form-btns__resetItem {width: 82px;}
  #robots-content .robots-form-btns__btn svg {width: 20px;height: 20px;flex: 0 0 20px;}
  #robots-content .robots-form-btns > div > .robots-form-btns__addItem {margin-right: 10px;}
  #robots-content .robots-form-btns__btn span {font-family: 'Noto Sans KR';font-size: 14px;font-weight: normal;font-stretch: normal;font-style: normal;line-height: 1;color: #222428;}

  #robots-content .robots-tooltip + .tooltip > .tooltip-inner {width: 200px;white-space: normal; border-color: #b1b3b7;}
  #robots-content .robots-preview {display: flex;flex-direction: column;padding: 0 40px 30px 40px;}
  #robots-content .robots-preview__title {width: 100%;height: 20px;font-family: 'Noto Sans KR';color: #222428;margin: 25px 0 15px 0;font-size: 14px;}
  #robots-content .robots-preview__content {width: 100%;height: 554px;border: solid 1px var(--color-line-primary); background-color: var(--color-bg-hover-primary);resize: none;padding: 20px;color: #696c71;letter-spacing: -0.13px;line-height: 1.5;font-size: 14px;overflow-y: auto;-ms-overflow-style: none;}
  #robots-content .robots-preview__content::-webkit-scrollbar {width: 3px;}
  #robots-content .robots-preview__content::-webkit-scrollbar-thumb {background-color: #d1d3d5; cursor: pointer;}
  #robots-content .robots-preview__content::-webkit-scrollbar-track {background-color: #f3f4f5;}
  #robots-content .sortable-placeholder {background-color: #f0f0f0;height: 40px;}

  #sitemap-content .sitemap-btns {padding: 30px 40px 0 40px;}
  #sitemap-content .sitemap-btns .sitemap-btn {width: 104px; height: 30px; border-radius:3px; border:1px solid #e6e8ea; background-color: #fdfdfd;}
  #sitemap-content .sitemap-btns .sitemap-btn .robots-svg {transform: translateY(3px);}
  #sitemap-content .sitemap-btns .sitemap-btn#sitemap-btn__upload {margin-right: 10px;}
  #sitemap-content .sitemap-btns .sitemap-btn#sitemap-btn__upload + .tooltip > .tooltip-inner {max-width: 130px;white-space: normal; border-color: #b1b3b7;}
  #sitemap-content .sitemap-preview {display: flex;flex-direction: column;padding: 0 40px 30px 40px;}
  #sitemap-content .sitemap-preview__title {width: 100%;height: 20px;font-family: 'Noto Sans KR';color: #222428;margin: 25px 0 15px 0;font-size: 14px;}
  #sitemap-content .sitemap-preview__content {width: 100%;height: 554px;border: solid 1px #e6e8ea;background-color: #fdfdfd;resize: none;padding: 15px 20px;color: #222428;letter-spacing: -0.13px;line-height: 1.46;font-size: 13px;overflow-y: auto;-ms-overflow-style: none;}
  #sitemap-content .sitemap-preview__content::-webkit-scrollbar {width: 3px;}
  #sitemap-content .sitemap-preview__content::-webkit-scrollbar-thumb {background-color: #d1d3d5; cursor: pointer;}
  #sitemap-content .sitemap-preview__content::-webkit-scrollbar-track {background-color: #f3f4f5;}
  
  @media (max-width:900px) {
    .robots-modal {width: 100%;}
  }
`;

(function ($) {
  $.seoConfig = {
    initialState: {
      searchBotSwitch: false,
      aiBotSwitch: false,
      robotsText: '',
      sitemapText: ''
    },
  }

  $.robots = {
    isOpen: false,
    robotsText: '',
    robotsRules: {},
    siteMaps: new Set(),
    domain: '',
    itemIndex: 1,
    searchBots: [
      "AhrefsBot", "Applebot", "archive.org_bot", "Baiduspider", "Bingbot",
      "CCBot", "DaumBot", "Daumoa", "DotBot", "Exabot", "facebot",
      "Gigablast", "Googlebot", "ia_archiver", "LinkedInBot", "Magpie-crawler",
      "MegaIndex", "MJ12bot", "MojeekBot", "NaverBot", "Pinterestbot",
      "Qwantify", "SerpstatBot", "Slurp", "Twitterbot", "UpdownerBot",
      "VelenPublicWebCrawler", "Yeti", "ZumBot"
    ],
    aiBots: [
      "AIbot", "Amazonbot", "Bytespider", "ChatGPT-User", "ClaudeBot",
      "Claude-Web", "Cohere-ai", "DeepSeekBot", "Diffbot", "FacebookBot",
      "GroqBot", "GPTBot", "Huggingfacebot", "MetaBot", "MistralAI-User/1.0",
      "OpenAI-User", "OpenRetriever", "Omigili", "OmigiliBot", "PalmBot",
      "PerplexityBot", "Quora-Quivr", "YouBot"
    ],
    daumWebmaster: '',
    open: function (options = {}) {
      const {
        searchBot = false,
        aiBot = false,
        isToggle = false,
      } = options;
      this.getDaumWebmaster();
      // 중복오픈 체크
      if($.robots.isOpen) return;
      $.robots.isOpen = true;
      $.robots.generation = null;

      $.processON('robots 파일을 가져오는중...');
      $.ajax({
        url: '/template/open_robots',
        type: 'POST',
        data: {
          'user_dir': RPATH,
          'sid': SID,
          'host': HOST,

        },
        success: function (response) {
          $.processOFF();
          $.robots.display(searchBot, aiBot, isToggle);
          $.robots.renderInitialRobotsRules(response.content);  // robots.txt 초기 렌더링
          $.robots.generation = response.generation;
          $.robots.domain = response.domain;
          if (response.source === "default") {
            $.robots.siteMaps.add(response.sitemap); // Storage에 robots.txt 없다면 sitemap 추가
          } else if (response.source === "file") {  // 2025.09.09: 외부 도메인 연결 + robots.txt 수정한 고객의 Sitemap이 기본 도메인이기 때문에 이를 외부 도메인으로 변경하기 위해 추가함
            let lines = response.content.split('\n');
            const targetSitemap = ($.robots.domain || "").replace(/\/$/, '') + '/user-sitemap';
            for (let line of lines) {
              line = line.trim();

              if (!line.toLowerCase().startsWith('sitemap:') || !line.includes('creatorlink.net')) continue;

              const url = line.replace(/^sitemap:\s*/i, '').trim(); // "Sitemap: " 제거해서 순수 URL을 얻음

              if (url === targetSitemap) break; // 외부 도메인 연결 안했기 때문에 도메인이 기본 도메인이라면

              const arr = [...$.robots.siteMaps];
              const idx = arr.findIndex(v => v.replace(/\/$/, '') === url.replace(/\/$/, ''));  // Set을 배열로 바꿔 위치(인덱스)를 찾아 같은 자리에 교체

              if (idx !== -1) {
                arr[idx] = targetSitemap;
                $.robots.siteMaps = new Set(arr);
              }
            }
          }
          $.robots.event();
        },
        error: function (xhr, status, error) {
          $.robots.isOpen = false;
          alert('robots.txt를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.');
          $.processOFF();
        }
      });
      $.sitemap.init();
      // 초기 상태 저장
      setTimeout(() => {
        $.seoConfig.initialState = {
          searchBotSwitch: $('input[name="searchBot"]').prop('checked'),
          aiBotSwitch: $('input[name="aiBot"]').prop('checked'),
          robotsText: $.robots.robotsText || '',
          sitemapText: $.sitemap.sitemapPreviewText || ''
        };
      }, 500);
    },
    event: function () {
      // 사이트맵 파일 input change 이벤트 (한 번만 등록)
      $(document)
        .off('change', '#sitemap-content input[type="file"]')
        .on('change', '#sitemap-content input[type="file"]', function(e) {
          const file = e.target.files[0];
          if(!file) return;

          // 확장자 체크
          if(!file.name.match(/\.xml$/i)){
            alert($.lang[LANG]['editor.sitemap.upload.error.filename-extension']);
            $(this).val('');
            return;
          }
          // 파일명 문자 검증 (영문 대소문자, 숫자, 하이픈, 밑줄, 점만 허용)
          if(!/^[a-zA-Z0-9._-]+$/.test(file.name)){
            alert($.lang[LANG]['editor.sitemap.upload.error.filename']);
            $(this).val('');
            return;
          }
          $.sitemap.loadFile(e);
        });
      // 사이트맵 업로드 버튼
      $(document).off('click', '#sitemap-btn__upload').on('click', '#sitemap-btn__upload', function() {
        const $btn = $(this);
        $btn.tooltip('hide');
        $btn.blur();
        $('#sitemap-content input[type="file"]').click();
      });
      // 사이트맵 초기화 버튼
      $(document).on('click', '#sitemap-btn__reset', function() {
        $.sitemap.reset();
      });
      // 닫기
      $(document)
        .off('click', '.robots-header__btn--close')
        .on('click', '.robots-header__btn--close', function (e) {
          $.robots.close();
        });
      // 저장
      $(document)
        .off('click', '.robots-header__btn--save')
        .on('click', '.robots-header__btn--save', function () {
          $.robots.save();
          // if($.sitemap.isFileUploaded) $.sitemap.save();
          $.sitemap.save();
        });
      // 메뉴탭
      $(document).on('click', '.robots-site-menu li', function(e){
        e.preventDefault();
        let tabName = $(this).data('tab');
        $('.robots-site-menu li').removeClass('active');
        $('.tab-content').removeClass('active');
        $(this).addClass('active');
        $('#' + tabName + '-content').addClass('active');
      });
      // 검색봇 스위치 클릭 바인딩
      $(`.robots-toggle div:first-child input[type='checkbox']`).off('change').on('change', (e) => this.blockSearchBot(e.target.checked));
      // AI봇 스위치 클릭 바인딩
      $(`.robots-toggle div:nth-child(2) input[type='checkbox']`).off('change').on('change', (e) => this.blockAIBot(e.target.checked));
      // Confirm(체크) 버튼 클릭 바인딩
      $(document)
        .off('click', '.robots-form__itemConfirm')
        .on('click', '.robots-form__itemConfirm', () => this.previewText());
      // 취소버튼
      $(document)
        .off('click', '.robots-form__itemCancel')
        .on('click', '.robots-form__itemCancel', (e) => {
          $.robots.cancelItem(e);
        });
      // 확인버튼
      $(document)
        .off('click', '.robots-form__confirmBtn')
        .on('click', '.robots-form__confirmBtn', (e) => {
          $.robots.confirmItem(e);
        });
      // 수정버튼
      $(document)
        .off('click', '.robots-form__itemModify')
        .on('click', '.robots-form__itemModify', (e) => {
          $.robots.modifyItem(e);
        });
      // 삭제버튼
      $(document)
        .off('click', '.robots-form__itemDelete')
        .on('click', '.robots-form__itemDelete', (e) => {
          $.robots.deleteItem(e);
        });
      // 항목추가 버튼
      $('.robots-form-btns__addItem')
        .off('click', '.robots-form-btns__addItem')
        .on('click', () => {
          $.robots.addItem();
        });
      // 가져오기 버튼
      $('.robots-form-btns__loadFileBtn').on('click', function () {
        const $fileInput = $(`.robots-form-btns input[type="file"]`);
        $fileInput.click();  // 클릭 시 숨겨진 input[type=file] 클릭 유도
        // 파일 선택 후 처리
        $fileInput.off('change').on('change', function (e) {
          $.robots.loadFile(e);
        });
      });
      // 초기화 버튼
      $('.robots-form-btns__resetItem').on('click', function () {
        if (confirm($.lang[LANG]['editor.robots.reset.message'])) {
          $.robots.resetItem();
        }
      })
    },
    display: function (searchBot, aiBot, isToggle) {
      $('head').append(`<style data-robots-style>${robots_css}</style>`);
      // $('head').append(`<script data-robots-script src="https://code.jquery.com/ui/1.13.0/jquery-ui.min.js"></script>`);
      $('head').append(`<link data-robots-css rel="stylesheet" href="https://code.jquery.com/ui/1.13.0/themes/base/jquery-ui.css" />`);
      $('body').append(`
        <div class="robots-background"></div>
        <div class="robots-modal">
          <div class="robots-header">
            <div class="robots-header2">
              <span class="robots-header__title">` + $.lang[LANG]['editor.robots.advanced-settings'] + `</span>
              <div class="robots-header__btns">
                <button class="robots-header__btn robots-header__btn--close">` + $.lang[LANG]['editor.robots.close'] + `</button>
                <button class="robots-header__btn robots-header__btn--save">` + $.lang[LANG]['editor.robots.save'] + `</button>
              </div>
            </div>
            <div class="robots-header__title-explain">` + $.lang[LANG]['editor.robots.explain'] + `</div>
          </div>

          <div class="robots-site-menu">
            <div class="robots-site-menu-container">
              <ul>
                <li class="active" data-tab="robots"><a href="#">Robots.txt</a></li>
                <li class="" data-tab="sitemap"><a href="#">Sitemap</a></li>
              </ul>
            </div>
          </div>

          <div class="tab-content active" id="robots-content">
            <div class="robots-toggle">
              <div>
                <span>` + $.lang[LANG]['editor.robots.block.webcrawler'] + `</span>
                <label class="robots-toggle__switch" style="margin-bottom: 0;">
                  <input type="checkbox" name="searchBot" ${searchBot ? 'checked' : ''}>
                  <span class="robots-toggle__slider"></span>
                </label>
              </div>
              <div>
                <span>` + $.lang[LANG]['editor.robots.block.aibot'] + `</span>
                <label class="robots-toggle__switch" style="margin-bottom: 0;">
                  <input type="checkbox" name="aiBot" ${aiBot ? 'checked' : ''}>
                  <span class="robots-toggle__slider"></span>
                </label>
              </div>
            </div>
            <div style="height:30px; background-color: white; position:sticky; top: 243px; z-index: 10000"></div>
            <div class="robots-form">
                <table>
                  <thead>
                    <tr>
                      <th></th>
                      <th>#</th>
                      <th>User Agent</th>
                      <th>Directive</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                  </tbody>
                </table>
                <div class="robots-form-btns">
                  <div>
                    <button class="robots-form-btns__btn robots-form-btns__addItem">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M9.38 2.5v6.88H2.5v1.25h6.88v6.88h1.25v-6.88h6.88V9.38h-6.88V2.5z"/></svg>
                      <span>` + $.lang[LANG]['editor.robots.additem'] + `</span>
                    </button>
                    <button data-html="true" data-placement="bottom" data-toggle="tooltip" data-original-title="` + $.lang[LANG]['editor.robots.tooltip'] + `" class="robots-form-btns__btn robots-form-btns__loadFileBtn robots-tooltip">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><g data-name="그룹_6486"><path d="M12.38 3H7C5.55 3 4.38 4.18 4.38 5.62v8.75c0 1.45 1.18 2.62 2.62 2.62h6c1.45 0 2.62-1.18 2.62-2.62V6.25L12.37 3Zm-.13 1.64 1.73 1.73H13c-.41 0-.75-.34-.75-.75zm2.13 9.74c0 .76-.62 1.37-1.38 1.38H7c-.76 0-1.37-.62-1.38-1.38V5.62c0-.76.62-1.37 1.38-1.38h4v1.38c0 1.1.9 2 2 2h1.38v6.75Z"/></g></svg>
                      <span>` + $.lang[LANG]['editor.robots.import'] + `</span>
                    </button>
                    <input type="file" accept=".txt" style="display:none" />
                  </div>
                  <div>
                    <button class="robots-form-btns__btn robots-form-btns__resetItem">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M7.32 5.34c1.66-.95 3.7-.95 5.37 0l.63-1.08a6.68 6.68 0 0 0-6.62 0 6.61 6.61 0 0 0-3.31 5.73h-.88l1.5 2.5 1.5-2.5h-.88c0-1.92 1.03-3.69 2.69-4.65M16 7.49l-1.5 2.5h.88c0 1.92-1.03 3.69-2.69 4.65-1.66.95-3.71.95-5.37 0l-.63 1.08a6.62 6.62 0 0 0 9.05-2.44c.58-1 .88-2.14.88-3.3h.88L16 7.48Z"/></svg>
                      <span>` + $.lang[LANG]['editor.robots.reset'] + `</span>
                    </button>
                  </div>
                </div>
            </div>
            <div class="robots-preview">
              <div class="robots-divider"></div>
              <span class="robots-preview__title">` + $.lang[LANG]['editor.robots.preview'] + `</span>
              <textarea class="robots-preview__content" readonly></textarea>
            </div>
          </div>

          <div class="tab-content" id="sitemap-content">
            <div class="sitemap-btns">
              <button id="sitemap-btn__upload" class="sitemap-btn" data-html="true" data-placement="bottom" data-toggle="tooltip" data-original-title="` + $.lang[LANG]['editor.sitemap.upload.tooltip'] + `" class="sitemap-tooltip">
                <svg class="robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M13 9v3H3V9H2v4h12V9z"/><path d="m8 3-.71.71-2.83 2.83.71.71L7.5 4.92v5.09h1V4.92l2.33 2.33.71-.71-2.83-2.83z"/></svg>
                <span>` + $.lang[LANG]['editor.sitemap.import'] + `</span>
              </button>
              <input type="file" accept=".xml" style="display:none" />
              <button id="sitemap-btn__reset" class="sitemap-btn">
                <svg class="robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8.83 2.5c-2.46 0-4.62 1.63-5.29 4L2.48 5.09l-.8.6 2.11 2.8.8-.6 2-1.5-.6-.8-1.42 1.06a4.514 4.514 0 0 1 5.65-2.94c2.37.75 3.68 3.28 2.94 5.65a4.514 4.514 0 0 1-5.65 2.94c-.86-.27-1.61-.79-2.17-1.5l-.75.7a5.504 5.504 0 0 0 7.74.76c2.35-1.93 2.68-5.4.76-7.74a5.5 5.5 0 0 0-4.25-2.01"/></svg>
                <span>` + $.lang[LANG]['editor.sitemap.reset'] + `</span>
              </button>
            </div>
            <div class="sitemap-preview">
              <span class="sitemap-preview__title">` + $.lang[LANG]['editor.sitemap.preview'] + `</span>
              <textarea class="sitemap-preview__content" readonly></textarea>
            </div>
          </div>

        </div>
      `);
      requestAnimationFrame(() => {
        setTimeout(() => {
          $('[data-toggle="tooltip"]').tooltip();
        }, 0);
      });
      setTimeout(function (e) {
        if (!isToggle) {
          $('.robots-background').show();
          $('.robots-modal').show();
          $('body').css('overflow', 'hidden');
        }
        // $.robots.updateToggleStatus();
        $.robots.previewText();
        $.sitemap.previewText();
        $.robots.dragAndDrop();
      }, 50);
    },
    renderInitialRobotsRules: function (content) {
      const lines = content.split('\n');
      let currentAgent = null;

      lines.forEach(line => {
        line = line.trim();
        if (!line || line.startsWith('#')) return;

        if (line.toLowerCase().startsWith('user-agent')) {
          const idx = line.indexOf(':');
          currentAgent = $.robots.escapeHtml(line.slice(idx + 1).trim());
          if (!$.robots.robotsRules[currentAgent]) {
            $.robots.robotsRules[currentAgent] = [];
          }
          return;
        }
        if (line.toLowerCase().startsWith('disallow:') || line.toLowerCase().startsWith('allow:')) {
          if (!currentAgent) return;
          const idx = line.indexOf(':');
          let directive = line.slice(0, idx).trim();
          let value = $.robots.escapeHtml(line.slice(idx + 1).trim());
          $.robots.robotsRules[currentAgent].push({
            directive: directive.trim(),
            value: value.trim()
          });
          return;
        }
        if (line.toLowerCase().startsWith('sitemap:')) {
          const sitemapUrl = line.substring(line.indexOf(':') + 1).trim();
          $.robots.siteMaps.add(sitemapUrl);
        }
      });

      for (const userAgent in $.robots.robotsRules) {
        const rules = $.robots.robotsRules[userAgent];
        rules.forEach(rule => {
          const [directive, value] = [rule.directive.toLowerCase(), rule.value];
          $.robots.addItemRow(userAgent, directive, value);
        });
      }
    },
    close: function () {
      $.robots.isOpen = false;
      // 추가된 head 요소 제거
      $('head style[data-robots-style]').remove();
      // $('head script[data-robots-script]').remove();
      $('head link[data-robots-css]').remove();

      $('.robots-modal').remove();
      $('.robots-background').remove();
      $('body').css('overflow', '');  // body 스크롤바 표시
      $.robots.robotsText = '';
      $.robots.robotsRules = {};
      $.robots.itemIndex = 1;
      $.robots.siteMaps = new Set();

      // 초기 상태 초기화
      $.seoConfig.initialState = {
        searchBotSwitch: false,
        aiBotSwitch: false,
        robotsText: '',
        sitemapText: ''
      };
    },
    save: function () {
      $.processON('robots.txt 파일을 저장중입니다...');
      $.ajax({
        url: '/template/save_robots',
        type: 'POST',
        data: {
          'robots_text': $.robots.robotsText,
          'robots_generation': $.robots.generation,
          'user_dir': RPATH,
          'sid': SID,
          'host': HOST,
        },
        success: function (r) {
          $.processOFF();
          const isSearchBotToggleChecked = $(".robots-toggle input[name='searchBot']").prop('checked');
          const isAIBotToggleChecked = $(".robots-toggle input[name='aiBot']").prop('checked');
          $('#site-searchBot-click').prop('checked', isSearchBotToggleChecked);
          $('#site-aiBot-click').prop('checked', isAIBotToggleChecked);

          const searchBotChecked = $('#site-searchBot-click').prop('checked');
          const aiBotchecked = $('#site-aiBot-click').prop('checked');
          var settings = {
            searchBotClick: searchBotChecked,
            aiBotClick: aiBotchecked,
          };

          $.post('/template/settings', { sid: SID, settings: JSON.stringify(settings), el: 'site_settings' }, function (data) {
            checkError(data);
          }, 'json');

          // 변경 사항 확인 후 로그 저장
          const currentState = {
            searchBotSwitch: $('input[name="searchBot"]').prop('checked'),
            aiBotSwitch: $('input[name="aiBot"]').prop('checked'),
            robotsText: $.robots.robotsText || '',
            sitemapText: $.sitemap.sitemapPreviewText || ''
          };

          // 변경된 항목만 changes 객체에 추가
          const changes = {
            anything_changed: false,
            searchBotSwitch_changed: false,
            aiBotSwitch_changed: false,
            robotsText_changed: false,
            sitemapText_changed: false
          };

           // 검색봇 변경 확인
          if ($.seoConfig.initialState.searchBotSwitch !== currentState.searchBotSwitch) {
            changes.anything_changed = true;
            changes.searchBotSwitch_changed = true;
            changes.searchBotSwitch_before = $.seoConfig.initialState.searchBotSwitch ? 'ON' : 'OFF';
            changes.searchBotSwitch_after = currentState.searchBotSwitch ? 'ON' : 'OFF';
          }

          // AI봇 변경 확인
          if ($.seoConfig.initialState.aiBotSwitch !== currentState.aiBotSwitch) {
            changes.anything_changed = true;
            changes.aiBotSwitch_changed = true;
            changes.aiBotSwitch_before = $.seoConfig.initialState.aiBotSwitch ? 'ON' : 'OFF';
            changes.aiBotSwitch_after = currentState.aiBotSwitch ? 'ON' : 'OFF';
          }
          
          // robots.txt 변경 확인
          if ($.seoConfig.initialState.robotsText !== currentState.robotsText) {
            changes.anything_changed = true;
            changes.robotsText_changed = true;
            changes.robotsText_before = $.seoConfig.initialState.robotsText;
            changes.robotsText_after = currentState.robotsText;
          }
          
          // sitemap.xml 변경 확인
          if ($.seoConfig.initialState.sitemapText !== currentState.sitemapText) {
            changes.anything_changed = true;
            changes.sitemapText_changed = true;
            changes.sitemapText_before = btoa(unescape(encodeURIComponent($.robots.escapeHtml($.seoConfig.initialState.sitemapText))));
            changes.sitemapText_after = btoa(unescape(encodeURIComponent($.robots.escapeHtml(currentState.sitemapText))));
          }

          // 로그 남기기
          if(changes.anything_changed) {
            setSiteLogs(
                'config.settings.robots-sitemap',     // action
                'edit',                               // v(val)
                changes,                              // obj
                'config'                              // page
            );
          }

          $.robots.close();
        },
        error: function (xhr, status, error) {
          $.processOFF();
          alert(xhr.status === 409 ? 'robots.txt가 변경되었습니다. 새로고침 후 다시 시도해 주세요.' : error);
        }
      });
    },
    blockSearchBot: function (on) {
      if (on) {
        this.searchBots.forEach(bot => {
          if (!this.robotsRules[bot] || this.robotsRules[bot].length === 0) {
            this.robotsRules[bot] = [{ directive: "Disallow", value: "/" }];
            $.robots.addItemRow(bot, 'disallow', '/');
          }
        });
        // $('input[name="searchBot"]').prop('checked', true);
        
      } else {
        this.searchBots.forEach(bot => {
          delete this.robotsRules[bot];
        });
        $.robots.deleteItemRow(this.searchBots);
        // $('input[name="searchBot"]').prop('checked', false);
      }
      this.previewText();
    },
    blockAIBot: function (on) {
      if (on) {
        this.aiBots.forEach(bot => {
          if (!this.robotsRules[bot] || this.robotsRules[bot].length === 0) {
            this.robotsRules[bot] = [{ directive: "Disallow", value: "/" }];
            $.robots.addItemRow(bot, 'disallow', '/');
          }
        });
        // $('input[name="aiBot"]').prop('checked', true);
      } else {
        this.aiBots.forEach(bot => {
          delete this.robotsRules[bot];
        });
        $.robots.deleteItemRow(this.aiBots);
        // $('input[name="aiBot"]').prop('checked', false);
      }
      this.previewText();
    },
    cancelItem: function (e) {
      const $row = $(e.currentTarget).closest('tr');
      const $isNew = $row.is('[data-type="new"]');

      // 새로운 항목을 취소하는것이면 -> 그대로 삭제하고 종료(return)
      if ($isNew) {
        $.robots.deleteItem(e, true);
        return;
      }

      // 기존 항목을 취소하는것이면 -> 편집 취소(현재 입력값을 무시하고 Confirm UI로 복귀)
      const $userAgent = $row.find('input[name="user-agent"]');
      const $directive = $row.find('select[name="directive"]');
      const $value = $row.find('input[name="value"]');

      // 이전 값 복구 (edit 들어갈 때 data-prev-* 저장해놨다고 가정)
      if ($userAgent.data('prev') !== undefined) $userAgent.val($userAgent.data('prev'));
      if ($directive.data('prev') !== undefined) $directive.val($directive.data('prev'));
      if ($value.data('prev') !== undefined) $value.val($value.data('prev'));

      // 규칙 재추가 없이 UI만 Confirm 상태로
      $.robots.confirmItem(null, $row, $userAgent, $directive, $value, { skipRuleAdd: true });
    },
    confirmItem: function (e, $row, $userAgent, $directive, $value, opts) {
      opts = opts || {};
      const skipRuleAdd = !!opts.skipRuleAdd;

      // e로 호출된 경우 DOM 다시 찾기
      if (!$row) {
        $row = $(e.currentTarget).closest('tr');
        $userAgent = $row.find('input[name="user-agent"]');
        $directive = $row.find('select[name="directive"]');
        $value = $row.find('input[name="value"]');
      }

      // 모두 다 안 채워졌으면 유효성 검사 후 return
      if (!$userAgent.val() || !$directive.val() || !$value.val()) {
        if (!$userAgent.val()) {
          $userAgent[0].reportValidity();
          return;
        }
        if (!$directive.val()) {
          $directive[0].reportValidity();
          return;
        }
        if (!$value.val()) {
          $value[0].reportValidity();
          return;
        }
      }

      // 주석(#)이 있다면 제거
      let userAgentVal = $userAgent.val();
      let valueVal = $value.val();
      userAgentVal = userAgentVal.indexOf('#') === -1 ? userAgentVal : userAgentVal.slice(0, userAgentVal.indexOf('#')).trim();
      valueVal = valueVal.indexOf('#') === -1 ? valueVal : valueVal.slice(0, valueVal.indexOf('#')).trim();
      $userAgent.val(userAgentVal);
      $value.val(valueVal);

      // robotsRules에 아직 없는 규칙인 경우 빈 배열 생성
      if (!$.robots.robotsRules[$userAgent.val()]) {
        $.robots.robotsRules[$userAgent.val()] = [];
      };

      // 이미 규칙이 있다면 알림 띄우고 return
      // 규칙 없다면 robotsRules에 규칙 추가
      if (!skipRuleAdd) {
        const exists = $.robots.robotsRules[$userAgent.val().trim()].some(rule =>
          rule.directive === $directive.val().charAt(0).toUpperCase() + $directive.val().slice(1) && rule.value === $value.val().trim()
        );
        if (exists) {
          alert("해당 규칙이 이미 등록되어 있습니다.");
          return;
        } else {
          $.robots.robotsRules[$userAgent.val()].push({
            directive: `${$directive.val().charAt(0).toUpperCase() + $directive.val().slice(1)}`,
            value: $value.val()
          });
        }
      }

      // 필드 잠그기
      $userAgent.prop('readonly', true);
      $directive.prop('disabled', true);
      $value.prop('readonly', true);
      $.robots.refreshDirectiveSelects($directive);

      // 버튼 영역 아이콘 변경
      const $btnCell = $row.find('td').eq(4);
      $btnCell.find('.robots-form__cancelBtn, .robots-form__confirmBtn').hide();
      $btnCell.find('.robots-form__itemModify, .robots-form__itemDelete')
        .show()
        .css({ 'pointer-events': 'all' });

      // 미리보기 다시 그리기
      $.robots.previewText();

      // data-type="new" 제거
      $row.removeAttr('data-type').removeData('type'); // jQuery 캐시도 제거

      // value input 넓이 98%인거 없애기
      $row.find('td').eq(4).find('input').removeClass('robots-modify__input');
    },
    modifyItem: function (e) {
      const $targetRow = $(e.currentTarget).closest('tr');
      const $userAgent = $targetRow.find('td').eq(2).find('input');
      const $directive = $targetRow.find('td').eq(3).find('select');
      const $value = $targetRow.find('td').eq(4).find('input');

      // CancelItem 메소드 때문에 data-prev에 저장
      $userAgent.data('prev', $userAgent.val());
      $directive.data('prev', $directive.val());
      $value.data('prev', $value.val());

      // 수정, 삭제 버튼 제거
      $(e.currentTarget).hide();
      $(e.currentTarget).closest('td').find('.robots-form__itemDelete').hide();

      // 취소, 확인 버튼 표시
      $(e.currentTarget).closest('td').find('input').addClass('robots-modify__input');
      $(e.currentTarget).closest('td').find('.robots-form__cancelBtn').css('display', 'flex');
      $(e.currentTarget).closest('td').find('.robots-form__confirmBtn').css('display', 'flex');

      // 미리보기 다시 그리기(previewText에서는 Confirmed 된것만 그리기 때문에 수정버튼 누른건 먼저 숨기기)
      $.robots.previewText();

      // 수정안하고 그대로 저장하면 중복값으로 인식하기 때문에
      // 수정버튼 누르는 순간 해당 값을 규칙에서 제외
      const rules = $.robots.robotsRules[$userAgent.val()] || [];
      $.robots.robotsRules[$userAgent.val()] = rules.filter(rule =>
        !(rule.directive === $directive.val().charAt(0).toUpperCase() + $directive.val().slice(1) && rule.value === $value.val())
      );

      // 필드 잠그기
      $userAgent.prop('readonly', false);
      $directive.prop('disabled', false);
      $value.prop('readonly', false);
      $.robots.refreshDirectiveSelects($directive);
    },
    resetItem: function () {
      $.robots.deleteItemRow();
      this.robotsRules = {
        '*': [
          { directive: "Disallow", value: "/_forgot/id" },
          { directive: "Disallow", value: "/_register" },
          { directive: "Disallow", value: "/_login" },
          { directive: "Disallow", value: "/_cart" },
          { directive: "Disallow", value: "/member/login" },
          { directive: "Disallow", value: "/member/join" },
          { directive: "Disallow", value: "/terms" },
          { directive: "Disallow", value: "/notice" },
          { directive: "Disallow", value: "/support" },
          { directive: "Disallow", value: "/lang" },
          { directive: "Disallow", value: "/contact" },
          { directive: "Disallow", value: "/privacy" },
          { directive: "Disallow", value: "/abuse" },
        ]
      }

      const rules = this.robotsRules;
      for (const agent in rules) {
        rules[agent].forEach(rule => $.robots.addItemRow(agent, rule.directive, rule.value));
      }

      this.siteMaps = new Set();
      this.siteMaps.add(`${this.domain}/user-sitemap`);
      this.previewText();
      this.updateToggleStatus();
    },
    /**
     * 1. 삭제 클릭하면
     * 2. 클릭한 svg에서 가장 가까운 tr 삭제
     * 3. itemIndex 하나 감소하고
     * 4. 클릭한 itemIndex + 1 부터 끝까지 숫자 하나 감소해서 다시 그리기
     */
    deleteItem: function (e, skipConfirm = false) {
      let isDelete = true;
      // 삭제 여부 확인
      if (!skipConfirm) {
        isDelete = confirm('삭제하시겠습니까?');
      }
      if (!isDelete) return;

      const $targetRow = $(e.currentTarget).closest('tr');
      const removedIndex = parseInt($targetRow.find('td').eq(1).find('span').text(), 10);
      $targetRow.remove();
      this.itemIndex--;
      $('.robots-form table tbody tr').each(function () {
        const $firstTd = $(this).find('td').eq(1).find('span');
        const currentIndex = parseInt($firstTd.text(), 10);
        if (currentIndex > removedIndex) {
          $firstTd.text(currentIndex - 1);
        }
      })
      this.previewText();
      // this.updateToggleStatus();
    },
    updateToggleStatus: function () {
      const rules = this.robotsRules || {};

      // searchBots 모두 robotsRules에 존재해야 true
      const searchBotOn = this.searchBots.every(bot => rules[bot] && rules[bot].length > 0);

      // aiBots 모두 robotsRules에 존재해야 true
      const aiBotOn = this.aiBots.every(bot => rules[bot] && rules[bot].length > 0);

      $(".robots-toggle input[name='searchBot']").prop('checked', searchBotOn);
      $(".robots-toggle input[name='aiBot']").prop('checked', aiBotOn);
    },
    refreshDirectiveSelects: function ($select) {
      if (!$.fn.selectpicker) return;

      const $target = $select && $select.length ? $select : $('.robots-form select[name="directive"]');
      $target.each(function () {
        const $this = $(this);
        if (!$this.data('selectpicker')) {
					$this.selectpicker({
						width: '85%',
						dropupAuto: false,
						container: '.robots-modal'
					});
        } else {
          $this.selectpicker('refresh');
        }
      });
    },
    addItem: function () {
      $('.robots-form table tbody').append(`
          <tr data-type="new">
            <td>
              ${clSVG('move_handle', 20, 20, true, 'robots-form__dragHandle robots-svg')}
            </td>
            <td>
              <span>${this.itemIndex++}</span>
            </td>
            <td><input required type="text" name="user-agent"></td>
            <td>
              <select class="selectpicker" required name="directive">
                <option value="">` + $.lang[LANG]['editor.robots.select'] + `</option>
                <option value="allow">allow</option>
                <option value="disallow">disallow</option>
              </select>
            </td>
            <td>
              <input class="robots-modify__input" required type="text" name="value" >
              <button class="robots-form__cancelBtn robots-button">
                <svg class="robots-form__itemCancel robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M13.94 5.18 10 9.12 6.06 5.18l-.89.88L9.11 10l-3.94 3.94.89.88L10 10.88l3.94 3.94.88-.88L10.88 10l3.94-3.94-.89-.88Z"/></svg>
              </button>
              <button class="robots-form__confirmBtn robots-button">
                <svg class="robots-form__itemConfirm robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="m15.94 5.25-7.4 7.38-4.47-4.46L3 9.22l5.54 5.53L17 6.31z"/></svg>
              </button>
              <svg class="robots-form__itemModify robots-svg" style="display: none;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g data-name="그룹_6448"><g data-name="그룹_6449"><path d="M18.35 3.56c-.47-.36-1.06-.52-1.64-.44-.68.09-1.3.44-1.72.99L5.45 16.33l-.64 4.58 4.28-1.73 9.54-12.22c.86-1.02.73-2.53-.28-3.39M8.31 18.13l-1.97.79.29-2.1 7.38-9.45 1.67 1.31-7.38 9.45Zm9.34-11.95L16.47 7.7 14.8 6.39l1.18-1.51c.22-.28.53-.47.88-.52.26-.04.52.03.72.19.21.17.34.43.36.7.02.34-.08.67-.29.94"/></g></g></svg>
              <svg class="robots-form__itemDelete robots-svg" style="display: none;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g data-name="그룹_7089"><g data-name="그룹_7090"><path d="M20 7.06h-3.38v-3H7.38v3H4v1.25h2.12v9.62c0 1.1.9 2 2 2h7.75c1.1 0 2-.9 2-2V8.31h2.12V7.06ZM8.62 5.31h6.75v1.75H8.62zm8 12.63c0 .41-.34.75-.75.75H8.12c-.41 0-.75-.34-.75-.75V8.32h9.25zM11 16.31H9.75v-5.62H11zm3.25 0H13v-5.62h1.25z"/></g></g></svg>
            </td>
          </tr>
          `);
      $.robots.refreshDirectiveSelects();
    },
    addItemRow: function (userAgent, directive, value) {
      $('.robots-form table tbody').append(`
        <tr>
          <td>
            ${clSVG('move_handle', 20, 20, true, 'robots-form__dragHandle robots-svg')}
          </td>
          <td>
            <span>${$.robots.itemIndex++}</span>
          </td>
          <td><input required readonly type="text" name="user-agent" value="${userAgent}"></td>
          <td>
            <select class="selectpicker" required disabled name="directive">
              <option value="">선택하세요</option>
              <option value="allow" ${directive.toLowerCase() === 'allow' ? 'selected' : ''}>allow</option>
              <option value="disallow" ${directive.toLowerCase() === 'disallow' ? 'selected' : ''}>disallow</option>
            </select>
          </td>
          <td>
            <input required readonly type="text" name="value" value="${value}">
            <button class="robots-form__cancelBtn robots-button" style="display: none;">
                <svg class="robots-form__itemCancel robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M13.94 5.18 10 9.12 6.06 5.18l-.89.88L9.11 10l-3.94 3.94.89.88L10 10.88l3.94 3.94.88-.88L10.88 10l3.94-3.94-.89-.88Z"/></svg>
            </button>
            <button class="robots-form__confirmBtn robots-button" style="display: none;">
              <svg class="robots-form__itemConfirm robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="m15.94 5.25-7.4 7.38-4.47-4.46L3 9.22l5.54 5.53L17 6.31z"/></svg>
            </button>
            <svg class="robots-form__itemModify robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g data-name="그룹_6448"><g data-name="그룹_6449"><path d="M18.35 3.56c-.47-.36-1.06-.52-1.64-.44-.68.09-1.3.44-1.72.99L5.45 16.33l-.64 4.58 4.28-1.73 9.54-12.22c.86-1.02.73-2.53-.28-3.39M8.31 18.13l-1.97.79.29-2.1 7.38-9.45 1.67 1.31-7.38 9.45Zm9.34-11.95L16.47 7.7 14.8 6.39l1.18-1.51c.22-.28.53-.47.88-.52.26-.04.52.03.72.19.21.17.34.43.36.7.02.34-.08.67-.29.94"/></g></g></svg>
            <svg class="robots-form__itemDelete robots-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><g data-name="그룹_7089"><g data-name="그룹_7090"><path d="M20 7.06h-3.38v-3H7.38v3H4v1.25h2.12v9.62c0 1.1.9 2 2 2h7.75c1.1 0 2-.9 2-2V8.31h2.12V7.06ZM8.62 5.31h6.75v1.75H8.62zm8 12.63c0 .41-.34.75-.75.75H8.12c-.41 0-.75-.34-.75-.75V8.32h9.25zM11 16.31H9.75v-5.62H11zm3.25 0H13v-5.62h1.25z"/></g></g></svg>
          </td>
        </tr>
      `);
      $.robots.refreshDirectiveSelects();
    },
    deleteItemRow: function (bots) {
      const self = this;

      if (!bots || bots.length === 0) {
        $('.robots-form table tbody tr').remove();
      } else {
        bots.forEach(bot => {
          $('.robots-form table tbody tr').each(function () {
            const userAgent = $(this).find('input[name="user-agent"]').val()?.trim();
            if (userAgent === bot) {
              $(this).remove();
            }
          });
        });
      }

      // 인덱스 다시 매기기
      self.itemIndex = 1;
      $('.robots-form table tbody tr').each(function () {
        $(this).find('td').eq(1).find('span').text(self.itemIndex++);
      });
      this.previewText();
    },
    loadFile: function (e) {
      // 파일 선택 후 처리
      const file = e.target.files[0];
      if (!file) return;
      if (file.type !== 'text/plain') {
        $('#robots-loadFile-error').remove();
        const robotsLoadFileDialog = `
          <div id="robots-loadFile-error" title="` + $.lang[LANG]['editor.robots.load.error'] + `">
            <p>` + $.lang[LANG]['editor.robots.load.message'] + `</p>
          </div>`;
        $('body').append(robotsLoadFileDialog);

        // 다이얼로그 실행
        $('#robots-loadFile-error').dialog({
          modal: true,
          buttons: {
            [$.lang[LANG]['editor.robots.ok']]: function () {
              $(this).dialog("close").remove();
            }
          },
          open: function () {
            // z-index 조정
            $('.ui-dialog').css('z-index', 9999);

            // 다이얼로그 타이틀바 스타일
            $('.ui-dialog-titlebar').css({
              background: '#949fab',
              color: '#fff'
            });

            // 버튼 스타일
            $('.ui-dialog-buttonpane button').css({
              background: '#f5f5f5',
              color: '#222428',
              border: '0.5px solid #e6e8ea',
            });

            // 버튼 스타일: 호버
            $('.ui-dialog-buttonpane button').hover(
              function () {
                // 마우스 올라갈 때
                $(this).css({
                  background: '#4789e7',
                  color: '#fff',
                  border: '0.5px solid #e6e8ea',
                });
              },
              function () {
                // 마우스 나갈 때
                $(this).css({
                  background: '#f5f5f5',
                  color: '#222428',
                  border: '0.5px solid #e6e8ea',
                });
              }
            );

            // 닫기 버튼 스타일
            $('.ui-dialog-titlebar-close').css({
              background: 'none',
              border: 'none',
            });

            // 줄 없애기
            $('.ui-dialog-buttonpane.ui-widget-content').css({
              border: 'none',
            })

            // 본문 상단 여백
            $('.ui-dialog .ui-dialog-content').css({
              'margin-top': '10px',
            })
          },
          close: function () {
            $(this).remove();
          }
        });

        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target.result;
        const lines = text.split('\n');

        let rawUserAgent = null;
        let currentUserAgent = null;
        let directive = null;
        let rawValue = null;
        let value = null;

        lines.forEach(line => {
          line = line.trim();
          if (!line || line.startsWith('#')) return;
          
          const idx = line.indexOf(':');
          if (line.toLowerCase().startsWith('user-agent:')) {
            rawUserAgent = line.slice(idx + 1).trim();
            rawUserAgent = rawUserAgent.indexOf('#') === -1 ? rawUserAgent : rawUserAgent.slice(0, rawUserAgent.indexOf('#')).trim(); // User-agent 주석(#) 이후 값 제거
            currentUserAgent = $.robots.escapeHtml(rawUserAgent);
          } else if (currentUserAgent && (line.toLowerCase().startsWith('allow:') || line.toLowerCase().startsWith('disallow:'))) {
            directive = line.slice(0, idx).trim();
            rawValue = line.slice(idx + 1).trim();
            rawValue = rawValue.indexOf('#') === -1 ? rawValue : rawValue.slice(0, rawValue.indexOf('#')).trim();  // value에 주석(#) 이후 값 제거
            value = $.robots.escapeHtml(rawValue);

            // robotsRules에도 저장
            if (!$.robots.robotsRules[rawUserAgent]) {
              $.robots.robotsRules[rawUserAgent] = [];
            }

            // tr 추가(하지만 로드할때 중복값 추가 전에 return)
            const isDuplicate = $.robots.robotsRules[rawUserAgent].some(rule =>
              rule.directive.toLowerCase() ===  directive.toLowerCase() && rule.value ===  rawValue
            );
            if (isDuplicate) return;
            
            $.robots.addItemRow(currentUserAgent, directive, value);
            
            $.robots.robotsRules[rawUserAgent].push({
              directive: directive.charAt(0).toUpperCase() + directive.slice(1),
              value: rawValue
            });
          } else if (line.toLowerCase().startsWith('sitemap:')) {
            const sitemapUrl = line.slice(line.indexOf(':') + 1).trim();
            $.robots.siteMaps.add(sitemapUrl);
          }
        })
        $.robots.previewText();
        e.target.value = '';
      };
      reader.readAsText(file);
    },
    escapeHtml: function (text) {
      return text
      .replace(/&/g, "&amp;")      // &
      .replace(/</g, "&lt;")       // <
      .replace(/>/g, "&gt;")       // >
      .replace(/"/g, "&quot;")     // "
      .replace(/'/g, "&#039;")     // '
      .replace(/\//g, "&#x2F;")    // /
      .replace(/`/g, "&#x60;")     // `
      .replace(/=/g, "&#x3D;");    // =
    },
    unescapeHtml: function (text) {
      return text
        .replace(/&amp;/g, "&")       // &
        .replace(/&lt;/g, "<")        // <
        .replace(/&gt;/g, ">")        // >
        .replace(/&quot;/g, "\"")     // "
        .replace(/&#039;/g, "'")      // '
        .replace(/&#x2F;/g, "/")      // /
        .replace(/&#x60;/g, "`")      // `
        .replace(/&#x3D;/g, "=");     // =
    },
    dragAndDrop: function () {
      // 이미 sortable 적용돼 있으면 먼저 제거
      if ($('.robots-form tbody').data('ui-sortable')) {
        console.log('이미 sortable이라 destroy 실행');
        $('.robots-form tbody').sortable('destroy');
      }

      const fixRowHelper = function (event, $row) {
        const $cells = $row.children();
        const $valueCell = $cells.last();
        const $valueInput = $valueCell.find('input[name="value"]');
        const valueInputWidth = $valueInput.outerWidth();

        $row.css('width', $row.closest('table').outerWidth() + 'px');
        $cells.each(function () {
          const $cell = $(this);
          $cell.css('width', $cell.outerWidth() + 'px');
        });
        $valueCell.css('grid-template-columns', valueInputWidth + 'px 32px 32px');
        $valueInput.css('width', valueInputWidth + 'px');
        return $row;
      };

      $('.robots-form tbody').sortable({
        start: function (event, ui) {
          const $draggingRow = ui.item;
          const $select = $draggingRow.find('select');
          $select.prop('disabled', false);
          const $isConfirmBtnVisible = $draggingRow.find('.robots-form__confirmBtn').is(':visible');
          $isConfirmBtnVisible ? $select.css('color', '') : $select.css('color', '#aeaeae');
          $.robots.refreshDirectiveSelects($select);
        },
        stop: function (event, ui) {
          const $draggingRow = ui.item;
          const $select = $draggingRow.find('select');
          const $isConfirmBtnVisible = $draggingRow.find('.robots-form__confirmBtn').is(':visible');
          if($isConfirmBtnVisible) {
            $select.css('color', '');
          } else {
            $select.css('color', '');
            $select.prop('disabled', true);
          }
          $draggingRow.css('width', '');
          $draggingRow.children().css('width', '');
          $draggingRow.children().last().css('grid-template-columns', '');
          $draggingRow.find('input[name="value"]').css('width', '');
          $.robots.refreshDirectiveSelects($select);
        },
        handle: '.robots-form__dragHandle',
        axis: 'y',
        helper: fixRowHelper,
        forceHelperSize: true,
        forcePlaceholderSize: true,
        cursor: 'move',
        revert: 100,
        placeholder: 'sortable-placeholder',
        update: function (event, ui) {
          $.robots.previewText();
          $.robots.updateItemIndex();
        }
      });
    },
    updateItemIndex: function () {
      let index = 1;
      $('.robots-form table tbody tr').each(function () {
        $(this).find('td').eq(1).find('span').text(index++);
      });
    },
    getDaumWebmaster: function () {
      const self = this;
      $.ajax({
        url: '/template/get_daum_webmaster',
        type: 'POST',
        data: {
          'sid': SID,
        },
        success: function (r) {
          if(!r || !r['settings']) return;

          const settings = JSON.parse(r['settings']);
          if(settings['daum_webmaster']) {
            const daumWebmaster = settings['daum_webmaster']
            self.daumWebmaster = daumWebmaster;
          };
        },
        error: function (xhr, status, error) {
          alert(error);
        }
      });
    },
    previewText: function () {
      let content = '';
      this.robotsRules = {};
      // 각 항목을 순회해서 robotsRules 객체에 넣기
      $('.robots-form table tbody tr').each(function () {
        // Confirm된 것만(즉, 화면에 확인버튼 없는것들만) robotRules에 삽입
        const isConfirmed = $(this).find('td').eq(4).find('.robots-form__confirmBtn').css('display') === 'none';
        if (!isConfirmed) return;
        const userAgent = $(this).find('input[name="user-agent"]').val()?.trim();
        const directive = $(this).find('select[name="directive"]').val();
        const value = $(this).find('input[name="value"]').val()?.trim();

        // 모두 다 안 채워졌으면 유효성 검사 후 return
        if (!userAgent || !directive || !value) {
          if (!userAgent) {
            $(this).find('input[name="user-agent"]')[0].reportValidity();
          }
          if (!directive) {
            $(this).find('select[name="directive"]')[0].reportValidity();
          }
          if (!value) {
            $(this).find('input[name="value"]')[0].reportValidity();
          }
          return;
        }

        // user-agent 키값이 객체에 없다면 새로 생성
        if (!$.robots.robotsRules[userAgent]) {
          $.robots.robotsRules[userAgent] = [];
        }

        // 이미 존재하는지 확인
        const exists = $.robots.robotsRules[userAgent].some(rule =>
          rule.directive === directive.charAt(0).toUpperCase() + directive.slice(1) && rule.value === value
        );

        if (!exists) {
          $.robots.robotsRules[userAgent].push({
            directive: `${directive.charAt(0).toUpperCase() + directive.slice(1)}`,
            value: value
          });
        }
      })

      // 완성된 robotsRules의 값들을 꺼내서 content에 넣기
      for (const userAgent in this.robotsRules) {
        content += `User-agent: ${userAgent}\n`;
        const rules = this.robotsRules[userAgent];
        rules.forEach(rule => {
          content += `${rule.directive}: ${rule.value}\n`;
        });
        content += '\n';
      }

      // 마지막으로 Sitemap 넣기
      this.siteMaps.forEach(siteMap => content += `Sitemap: ${siteMap}\n`);

      // 추가: 다음 웹마스터도구
      if($.robots.daumWebmaster !== ''){
        content += $.robots.daumWebmaster;
      }

      // textarea 태그에 값 넣기
      $('.robots-preview__content').val(content);

      // robotsText 변수에 content 넣기
      $.robots.robotsText = content;
    },
  }

  $.sitemap = {
    sitemapPreviewText: '',
    defaultGeneratedSitemap: '',
    isFileUploaded: false,
    XMLFileContent: '',
    init: function () {
      $.ajax({
        url: '/user_sitemap/get_sitemap',
        type: 'POST',
        data: {
          'sid': SID,
        },
        success: function (r) {
          $.sitemap.sitemapPreviewText = r.message;

          if(r.source === 'generated') {
            $.sitemap.defaultGeneratedSitemap = r.message;
          } else if (r.source === 'uploaded') {
            $.sitemap.loadDefaultSitemap();
          }

          $.sitemap.previewText();
        },
        error: function (xhr, status, error) {
          alert('기존 사이트맵 데이터가 존재하지 않습니다', error);
        }
      });
    },
    previewText: function () {
      $('.sitemap-preview__content').val($.sitemap.sitemapPreviewText);
    },
    loadDefaultSitemap: function () {
      $.ajax({
        url: '/user_sitemap/get_default_sitemap',
        type: 'POST',
        data: {
          'sid': SID,
        },
        success: function (r) {
          $.sitemap.defaultGeneratedSitemap = r.message;
        }
      });
    },
    loadFile: function (e) {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(event) {
        $.sitemap.XMLFileContent = event.target.result;

        // 검증 실패 시 초기화
        if (!$.sitemap.validateAll()) {
          $.sitemap.XMLFileContent = '';
          $.sitemap.isFileUploaded = false;
          $(e.target).val('');
          return;
        }

        // 검증 통과 시 sitemapPreviewText에 저장
        $.sitemap.sitemapPreviewText = $.sitemap.XMLFileContent;

        $.processON();
        $.sitemap.previewText();
        setTimeout(() => {
          $.processOFF();
        }, 1000);
        $.sitemap.isFileUploaded = true;
        alert('파일이 성공적으로 로드되었습니다.\n저장 버튼을 눌러 업로드하세요.');
        $(e.target).val(''); // 파일 로드 후 input 초기화(재업로드 가능하게)
      };
      reader.readAsText(file);
    },
    save: function () {
      // 검증 통과 후 인코딩 및 전송
      const encodedSitemap = btoa(encodeURIComponent($.sitemap.sitemapPreviewText).replace(/%([0-9A-F]{2})/g, function(match, p1) {
        return String.fromCharCode(parseInt(p1, 16));
      }));

      $.ajax({
        url: '/user_sitemap/save',
        type: 'POST',
        contentType: 'application/x-www-form-urlencoded; charset=UTF-8',
        data: {
          'sitemap_text': encodedSitemap,
          'is_encoded': '1',  // 인코딩 여부 표시
          'user_dir': RPATH,
          'sid': SID,
          'host': HOST,
        },
        success: function (r) {
          if(r.success) {
            $.robots.close();
          } else {
            alert(r.error || '저장에 실패했습니다.');
          }
        },
        error: function (xhr, status, error) {
          try {
            const response = JSON.parse(xhr.responseText);
            alert(response.error || '저장 중 오류가 발생했습니다.');
          } catch(e) {
            alert('저장 중 오류가 발생했습니다.\n\n' + xhr.responseText);
          }
        }
      });
    },
    reset: function () {
      $.sitemap.sitemapPreviewText = $.sitemap.defaultGeneratedSitemap;
      $.sitemap.isFileUploaded = false;
      $('#sitemap-content input[type="file"]').val('');
      $.sitemap.previewText();
    },
    validateEmpty: function() {
      if (!$.sitemap.XMLFileContent || $.sitemap.XMLFileContent.trim() === '') {
        alert($.lang[LANG]['editor.sitemap.error.message.empty-content']);
        return false;
      }
      return true;
    },
    validateFileSize: function() {
      const maxSize = 2 * 1024 * 1024; // 2MB
      const textSize = new Blob([$.sitemap.XMLFileContent]).size;
      if (textSize > maxSize) {
        alert($.lang[LANG]['editor.sitemap.error.message.file-size']);
        return false;
      }
      return true;
    },
    validateXMLStructure: function() {
      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString($.sitemap.XMLFileContent, 'text/xml');
        
        // 파싱 에러 체크
        const parseError = xmlDoc.getElementsByTagName('parsererror');
        if (parseError.length > 0) {
          alert($.lang[LANG]['editor.sitemap.error.message.invalid-content'] + '\n\n' + parseError[0].textContent);
          return false;
        }

        return xmlDoc;
      } catch (e) {
        alert('XML 검증 중 오류가 발생했습니다.\n\n' + e.message);
        return false;
      }
    },
    validateUrlsetElement: function(xmlDoc) {
      const urlset = xmlDoc.getElementsByTagName('urlset')[0];
      if (!urlset) {
        alert($.lang[LANG]['editor.sitemap.error.message.url-set']);
        return false;
      }

      // namespace 확인
      const xmlns = urlset.getAttribute('xmlns');
      if (xmlns !== 'http://www.sitemaps.org/schemas/sitemap/0.9') {
        alert($.lang[LANG]['editor.sitemap.error.message.url-namespace'] + '\n\n' + $.lang[LANG]['editor.sitemap.error.message.valid-format'] +':\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
        return false;
      }

      return urlset;
    },
    validateUrlCount: function(xmlDoc) {
      const urls = xmlDoc.getElementsByTagName('url');
      
      if (urls.length === 0) {
        alert($.lang[LANG]['editor.sitemap.error.message.url-required']);
        return false;
      }
      
      if (urls.length > 50000) {
        alert($.lang[LANG]['editor.sitemap.error.message.url-max']);
        return false;
      }

      return urls;
    },
    validateUrlFormat: function(urlText, index) {
      try {
        const urlObj = new URL(urlText);
        return urlObj;
      } catch (e) {
        alert($.lang[LANG]['editor.sitemap.error.message.url-invalid'] + '\n\nURL ' + (index + 1) + ': ' + urlText);
        return false;
      }
    },
    validateDomain: function(urlObj, index, urlText) {
      const hostDomain = new URL(HOST).hostname;
      
      if (urlObj.hostname !== hostDomain) {
        alert('다른 도메인의 URL은 허용되지 않습니다.\n\n현재 도메인: ' + hostDomain + '\n포함된 URL: ' + urlText);
        return false;
      }
      return true;
    },
    validateLastmod: function(url, index) {
      const lastmod = url.getElementsByTagName('lastmod')[0];
      if (lastmod) {
        const lastmodValue = lastmod.textContent.trim();
        if (!/^\d{4}-\d{2}-\d{2}/.test(lastmodValue)) {
          alert($.lang[LANG]['editor.sitemap.error.message.lastmod'] + '\n\nURL ' + (index + 1) + ': ' + lastmodValue);
          return false;
        }
      }
      return true;
    },
    validatePriority: function(url, index) {
      const priority = url.getElementsByTagName('priority')[0];
      if (priority) {
        const priorityValue = parseFloat(priority.textContent);
        if (isNaN(priorityValue) || priorityValue < 0.0 || priorityValue > 1.0) {
          alert($.lang[LANG]['editor.sitemap.error.message.priority'] + '\n\nURL ' + (index + 1) + ': ' + priorityValue);
          return false;
        }
      }
      return true;
    },
    validateChangefreq: function(url, index) {
      const changefreq = url.getElementsByTagName('changefreq')[0];
      if (changefreq) {
        const validFreq = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'];
        const freqValue = changefreq.textContent.trim().toLowerCase();
        if (!validFreq.includes(freqValue)) {
          alert($.lang[LANG]['editor.sitemap.error.message.changefreq'] + '\n\n' + $.lang[LANG]['editor.sitemap.error.message.allowed'] + ': ' + validFreq.join(', ') + '\n' + $.lang[LANG]['editor.sitemap.error.message.input'] + ': ' + freqValue);
          return false;
        }
      }
      return true;
    },
    validateUrls: function(urls) {
      for (let i = 0; i < urls.length; i++) {
        const url = urls[i];
        const loc = url.getElementsByTagName('loc')[0];
        
        // loc 요소 존재 확인
        if (!loc || !loc.textContent.trim()) {
          let msg = $.lang[LANG]['editor.sitemap.error.message.loc'];
          msg = msg.replace('{0}', i + 1);
          alert(msg);
          return false;
        }

        const urlText = loc.textContent.trim();
        
        // URL 형식 검증
        const urlObj = this.validateUrlFormat(urlText, i);
        if (!urlObj) return false;

        // 도메인 검증
        // if (!this.validateDomain(urlObj, i, urlText)) return false;

        // lastmod 검증
        if (!this.validateLastmod(url, i)) return false;

        // priority 검증
        if (!this.validatePriority(url, i)) return false;

        // changefreq 검증
        if (!this.validateChangefreq(url, i)) return false;
      }
      return true;
    },
    validateDangerousPatterns: function() {
      const dangerousPatterns = [
        { pattern: /<!ENTITY/i, message: $.lang[LANG]['editor.sitemap.error.message.entity'] },
        { pattern: /<!DOCTYPE[^>]*\[/i, message: $.lang[LANG]['editor.sitemap.error.message.doctype'] },
        { pattern: /<\?php/i, message: $.lang[LANG]['editor.sitemap.error.message.php'] },
        { pattern: /<script/i, message: $.lang[LANG]['editor.sitemap.error.message.script'] },
        { pattern: /javascript:/i, message: $.lang[LANG]['editor.sitemap.error.message.javascript'] }
      ];

      for (let check of dangerousPatterns) {
        if (check.pattern.test($.sitemap.XMLFileContent)) {
          alert(check.message);
          return false;
        }
      }
      return true;
    },
    validateAll: function() {
      if (!this.validateEmpty()) return false;                // 1. 빈 내용 체크
      if (!this.validateFileSize()) return false;             // 2. 파일 크기 체크
      const xmlDoc = this.validateXMLStructure();             // 3. XML 구조 검증
      if (!xmlDoc) return false;
      if (!this.validateUrlsetElement(xmlDoc)) return false;  // 4. urlset 요소 검증
      const urls = this.validateUrlCount(xmlDoc);             // 5. URL 개수 체크
      if (!urls) return false;
      if (!this.validateUrls(urls)) return false;             // 6. 각 URL 검증
      if (!this.validateDangerousPatterns()) return false;    // 7. 위험한 패턴 체크
      return true;
    },
  }

})(jQuery);
