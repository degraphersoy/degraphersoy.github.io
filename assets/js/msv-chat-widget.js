/* M.S.V STUDIO — floating 1:1 chat widget (PC + mobile, all pages)
 * - Quick questions: 단가·패키지 / 예약 일정·절차 / 포트폴리오 PDF / 스튜디오·출장 / 1:1 상담
 * - Keyword auto replies based on the facts published on mongsangviewstudio.com
 * - 1:1 consult form -> Web3Forms (msvstudio@naver.com) + GA4 (G-5ETD0NT2MQ)
 */
(function () {
  'use strict';
  if (window.__msvChatWidgetLoaded) return;
  window.__msvChatWidgetLoaded = true;

  var ORIGIN = 'https://www.mongsangviewstudio.com/';
  var WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
  var WEB3FORMS_ACCESS_KEY = 'b5dd040f-0283-4c7a-a2fc-fe65d648f27d';
  var GA_ID = 'G-5ETD0NT2MQ';
  var MOBILE = window.matchMedia('(max-width: 768px)');

  var URLS = {
    reservation: ORIGIN + 'Reservation.html',
    price: ORIGIN + 'Price-촬영견적.html',
    faq: ORIGIN + 'FAQ.html',
    cosmetics: ORIGIN + 'Cosmetics.html',
    video: ORIGIN + 'Video.html',
    contact: ORIGIN + '▶-CONTACT-US.html',
    kakao: 'https://open.kakao.com/o/sk2XTpGe',
    pdfBeauty: ORIGIN + 'assets/pdf/Soyoung_Han_Beauty_web.pdf',
    pdfFashion: 'https://drive.google.com/file/d/1r2qkb0yQdI4ILAmp3W5Zb2f8xbm3W2UQ/view?usp=drivesdk',
    pdfFood: 'https://drive.google.com/file/d/1b32-F9ptoTuJxtq13LPeLFUq6PSJHD33/view?usp=drivesdk',
    pdfWellness: 'https://drive.google.com/file/d/1JepuWxFPHNRXlFSdGzNk1plZ0MsC7Cay/view?usp=drivesdk',
    pdfEvent: 'https://drive.google.com/file/d/1KLwPBZF4jV3KeJ6D8XDeN8aAmh0XTRPP/view?usp=drivesdk',
    pdfFilm: 'https://drive.google.com/file/d/1M_gPVCu_r0l81FLfJnnY_BPc9NEULjtc/view?usp=drivesdk'
  };

  function ext(href, label) {
    return '<a href="' + href + '" target="_blank" rel="noopener">' + label + '</a>';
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

  var ANSWER_PRICE =
    '<h4>촬영 단가 · 패키지</h4>' +
    '<ul>' +
    '<li><b>시간제 (Hour / Day)</b><br>' +
    '2시간 700,000원 · 리터칭 4컷 / 원본 전체 제공<br>' +
    'Half day 4시간 1,350,000원 · 리터칭 6컷 / 원본 전체 제공<br>' +
    'Full day 8시간 2,600,000원 · 리터칭 12컷 / 원본 전체 제공</li>' +
    '<li><b>컷당 연출컷</b><br>단품 120,000~250,000원 · 단체 3~4개 200,000~350,000원 · 5~8개 300,000원~ (리터칭 포함)</li>' +
    '<li><b>누끼컷</b><br>일반 60,000원/컷 · 유리·반사·제형 80,000원/컷 (리터칭 포함, PNG 전송)</li>' +
    '<li><b>숏츠 (10초 이내 · 9:16)</b><br>기획 350,000원~ · 촬영 450,000원~ · 편집 300,000원~</li>' +
    '</ul>' +
    '<p>난이도에 따라 견적이 달라지며, 모든 견적은 부가세 별도입니다. 촬영 시안을 메일로 보내주시면 가장 합리적인 견적을 안내드립니다.</p>' +
    '<p>' + ext(URLS.price, '촬영 견적 페이지 전체 보기 →') + '</p>';

  var ANSWER_SCHEDULE =
    '<h4>예약 가능 일정 · 진행 절차</h4>' +
    '<p>예약 페이지의 <b>촬영 스케줄표</b>에서 예약 가능한 날짜를 선택하시면 예약 폼의 <b>희망 촬영일</b>에 자동으로 입력됩니다. 희망 시간대(오전/오후/종일)와 담당자 구분도 함께 선택해 주세요.</p>' +
    '<ol>' +
    '<li><b>문의 · 견적</b> — 제품·레퍼런스 확인 및 영업일 기준 당일 견적 회신</li>' +
    '<li><b>기획 · 시안</b> — 컨셉·소품·스튜디오 및 일정 확정</li>' +
    '<li><b>본 촬영</b> — 현장 디렉팅 및 실시간 컷 확인</li>' +
    '<li><b>셀렉 · 리터칭</b> — A컷 셀렉 후 하이엔드 보정 · 수정</li>' +
    '<li><b>최종 납품</b> — 고해상도 원본/웹용 파일 전달</li>' +
    '</ol>' +
    '<p>스케줄표는 참고용이며 일정은 상담 후 확정됩니다. 예약은 계약금(총액의 20%) 입금 시 확정됩니다.</p>' +
    '<p>' + ext(URLS.reservation, '촬영 스케줄표 · 예약 문의 바로가기 →') + '</p>';

  var ANSWER_PDF =
    '<h4>포트폴리오 PDF</h4>' +
    '<p>카테고리별 포트폴리오를 PDF로 확인해 보세요.</p>' +
    '<ul>' +
    '<li>' + ext(URLS.pdfBeauty, 'Beauty · Cosmetics 뷰티 · 화장품 PDF') + '</li>' +
    '<li>' + ext(URLS.pdfFashion, 'Fashion · Lookbook 패션 · 룩북 PDF') + '</li>' +
    '<li>' + ext(URLS.pdfFood, 'Food · F&amp;B 푸드 · F&amp;B PDF') + '</li>' +
    '<li>' + ext(URLS.pdfWellness, 'Wellness · Health 웰니스 · 건기식 PDF') + '</li>' +
    '<li>' + ext(URLS.pdfEvent, 'Event · Festival 행사 · 페스티벌 PDF') + '</li>' +
    '<li>' + ext(URLS.pdfFilm, 'Film · Video 영상 · 필름 PDF') + '</li>' +
    '</ul>' +
    '<p>' + ext(URLS.price, '촬영 견적 페이지') + ' · ' + ext(URLS.reservation, '예약 페이지') + ' 하단에서도 받아보실 수 있습니다.</p>';

  var ANSWER_STUDIO =
    '<h4>스튜디오 · 출장 안내</h4>' +
    '<ul>' +
    '<li><b>주소</b> 서울특별시 강남구 학동로20길 54 3층<br>(지번: 강남구 논현동 147-2 더원빌딩 3층)</li>' +
    '<li><b>주차</b> 건물 내 1대 무료 주차 (추가 차량은 인근 논현초등학교 유료 주차장 이용)</li>' +
    '<li><b>연락</b> <a href="tel:01028557609">010-2855-7609</a> · <a href="mailto:msvstudio@naver.com">msvstudio@naver.com</a> · ' + ext(URLS.kakao, '카카오톡 1:1 문의') + '</li>' +
    '</ul>' +
    '<p><b>출장 촬영</b>도 가능합니다. 야외, 브랜드 매장, 사무실 등 원하는 장소로 출장이 가능하며, 촬영 장소는 클라이언트 측에서 사전에 확보해 주셔야 합니다. 서울 외 지역은 출장비 150,000~300,000원이 별도로 발생합니다.</p>' +
    '<p>스튜디오 단독 대관(렌탈)도 운영하고 있습니다. (기본 3인 포함 · 부가세 별도)</p>';

  var ANSWER_NUKKI =
    '<h4>누끼 촬영</h4>' +
    '<ul>' +
    '<li>일반 제품 누끼: <b>60,000원/컷</b> (리터칭 포함, PNG 파일 전송)</li>' +
    '<li>유리·반사·제형 누끼: <b>80,000원/컷</b> (리터칭 포함, PNG 파일 전송)</li>' +
    '<li>100컷 이상 대량 패키지 할인 — 별도 상담</li>' +
    '</ul>' +
    '<p>누끼 촬영은 시간제(Day Pay) 견적이 적용되지 않습니다. 단 1개의 제품부터 촬영 가능하며, 제품 종류와 수량을 알려주시면 정확한 견적을 안내드립니다.</p>' +
    '<p>' + ext(URLS.price, '누끼 견적 자세히 보기 →') + '</p>';

  var ANSWER_COSMETICS =
    '<h4>화장품 · 뷰티 촬영</h4>' +
    '<p>M.S.V STUDIO는 화장품 촬영을 주력으로 하는 제품 촬영 스튜디오입니다. 컬러·질감·제형이 가장 정확하고 고급스럽게 보이도록 조명과 컬러를 세팅하며, 상세페이지·광고·SNS 쇼츠까지 하나의 톤앤무드로 설계합니다.</p>' +
    '<ul>' +
    '<li>사진 + 쇼츠 영상 동시 기획 · 촬영 가능</li>' +
    '<li>모델 촬영 · 섭외 연계 가능 (협력 모델 에이전시 보유)</li>' +
    '<li>스타일링 · 소품 · 디렉팅까지 진행</li>' +
    '</ul>' +
    '<p>' + ext(URLS.cosmetics, '화장품 포트폴리오 보기 →') + ' · ' + ext(URLS.faq, '화장품 촬영 FAQ 보기 →') + '</p>';

  var ANSWER_VIDEO =
    '<h4>영상 · 숏츠 촬영</h4>' +
    '<p>기획 · 촬영 · 편집까지 가능하며 숏츠, 바이럴 영상, 인터뷰, 행사 스케치, 광고 촬영을 진행합니다. 사진 촬영과 영상 촬영을 동시에 진행할 수도 있습니다.</p>' +
    '<ul>' +
    '<li><b>숏츠 (10초 이내 · 9:16)</b>: 기획 350,000원~ · 촬영 450,000원~ · 편집 300,000원~</li>' +
    '<li><b>촬영만 진행 (편집 제외)</b>: 2장면 기준 1편당 350,000원 · 약 15~25초</li>' +
    '<li><b>편집</b>: 숏폼 1편당 150,000원~ · 롱폼 광고(1분 이상) 500,000원~</li>' +
    '</ul>' +
    '<p>시안, 러닝타임, 모델 유/무, 촬영 장소를 알려주시면 별도로 견적을 안내드립니다.</p>' +
    '<p>' + ext(URLS.video, '영상 포트폴리오 보기 →') + ' · ' + ext(URLS.price, '촬영 견적 페이지 →') + '</p>';

  var ANSWER_RETOUCH =
    '<h4>리터칭 · 보정</h4>' +
    '<p>A컷 셀렉 후 하이엔드 보정 · 수정으로 진행하며, 사진 리터칭(보정) 기준 <b>2회 무료 수정</b>이 포함됩니다. (색감, 밝기, 먼지 제거, 피부 톤 정리 등)</p>' +
    '<p>시간제 견적에는 리터칭 컷수가 포함됩니다 — 2시간 4컷 / 4시간 6컷 / 8시간 12컷 (원본 전체 제공). 컷당 견적은 리터칭 포함 금액입니다.</p>' +
    '<p>' + ext(URLS.price, '촬영 견적 페이지 보기 →') + '</p>';

  var ANSWER_MODEL =
    '<h4>모델 · 스타일리스트</h4>' +
    '<p>협력 중인 모델 에이전시가 있어, 원하시는 스타일과 예산을 알려주시면 조건에 맞는 모델을 제안해드립니다. 헤어·메이크업, 스타일링까지 연계된 디렉팅이 가능하며, 모델 및 헤어/메이크업 섭외 비용은 촬영비와 별도입니다.</p>' +
    '<p>제품 스타일링이 필요하신 경우에도 전문 스타일리스트 섭외와 연출 디렉팅을 제안드리고 있습니다.</p>';

  var ANSWER_RENTAL =
    '<h4>스튜디오 대관(렌탈)</h4>' +
    '<p>스튜디오 단독 대관(렌탈)을 운영하고 있습니다. 기본 3인 포함이며, 추가 인원 및 소품 렌탈 시 별도 비용이 발생합니다. (부가세 별도)</p>' +
    '<p>정확한 시간당 이용 요금은 1:1 상담으로 문의해 주세요.</p>';

  var ANSWER_PROCESS =
    '<h4>촬영 진행 프로세스</h4>' +
    '<ol>' +
    '<li><b>문의 · 견적</b> — 제품·레퍼런스 확인 및 영업일 기준 당일 견적 회신</li>' +
    '<li><b>기획 · 시안</b> — 컨셉·소품·스튜디오 및 일정 확정</li>' +
    '<li><b>본 촬영</b> — 현장 디렉팅 및 실시간 컷 확인</li>' +
    '<li><b>셀렉 · 리터칭</b> — A컷 셀렉 후 하이엔드 보정 · 수정</li>' +
    '<li><b>최종 납품</b> — 고해상도 원본/웹용 파일 전달</li>' +
    '</ol>';

  var ANSWER_CONTACT =
    '<h4>상담 · 연락처</h4>' +
    '<ul>' +
    '<li>전화 <a href="tel:01028557609">010-2855-7609</a></li>' +
    '<li>이메일 <a href="mailto:msvstudio@naver.com">msvstudio@naver.com</a></li>' +
    '<li>' + ext(URLS.kakao, '카카오톡 오픈채팅 1:1 문의') + '</li>' +
    '</ul>' +
    '<p>아래 <b>1:1 바로 상담 남기기</b>를 눌러 이름 · 연락처 · 문의 내용을 남겨주시면 담당자가 확인 후 연락드립니다.</p>';

  var ANSWER_COPYRIGHT =
    '<h4>저작권 · 초상권</h4>' +
    '<p>촬영 결과물은 클라이언트가 상업적 용도로 자유롭게 사용하실 수 있습니다. 포트폴리오 활용을 원치 않으시면 미리 말씀해 주시면 비공개로 진행합니다.</p>';

  var ANSWER_INVOICE =
    '<h4>세금계산서</h4>' +
    '<p>전자세금계산서 발행이 가능합니다. 사업자등록증을 전달해주시면 결제 후 발행해드립니다.</p>';

  var ANSWER_DEPOSIT =
    '<h4>예약금 · 예약 확정</h4>' +
    '<p>예약은 계약금(총액의 20%) 입금 시 확정됩니다. 상담 후 일정 확정 및 견적서를 안내드립니다.</p>' +
    '<p>' + ext(URLS.reservation, '촬영 스케줄표 · 예약 문의 →') + '</p>';

  var ANSWER_VISIT =
    '<h4>출장 촬영</h4>' +
    '<p>야외, 브랜드 매장, 사무실 등 원하는 장소로 출장 촬영이 가능합니다. 촬영 장소는 클라이언트 측에서 사전에 확보해 주셔야 하며, 서울 외 지역은 출장비 150,000~300,000원이 별도로 발생합니다. 장소 환경과 촬영 조건에 따라 장비 구성과 인원 조정이 필요할 수 있습니다.</p>';

  var ANSWER_FALLBACK =
    '<h4>문의하신 내용을 바로 찾지 못했어요.</h4>' +
    '<p>아래 빠른 질문을 눌러보시거나, <b>1:1 바로 상담 남기기</b>로 내용을 남겨주시면 담당자가 확인 후 영업일 기준으로 답변드립니다.</p>' +
    '<p>전화 <a href="tel:01028557609">010-2855-7609</a> · ' + ext(URLS.kakao, '카카오톡 1:1 문의') + '</p>';

  // Order matters: more specific keywords first.
  var RULES = [
    { key: 'nukki', words: ['누끼', '배경제거', '배경 제거', 'png'], answer: ANSWER_NUKKI },
    { key: 'cosmetics', words: ['화장품', '뷰티', '제형', '스킨', '세럼', '크림', '코스메틱'], answer: ANSWER_COSMETICS },
    { key: 'video', words: ['영상', '숏츠', '쇼츠', '릴스', '유튜브', '편집', '필름', '동영상'], answer: ANSWER_VIDEO },
    { key: 'retouch', words: ['리터칭', '보정', '수정', '리터치'], answer: ANSWER_RETOUCH },
    { key: 'rental', words: ['대관', '렌탈', '공간'], answer: ANSWER_RENTAL },
    { key: 'model', words: ['모델', '섭외', '스타일리스트', '헤어', '메이크업'], answer: ANSWER_MODEL },
    { key: 'visit', words: ['출장', '방문 촬영'], answer: ANSWER_VISIT },
    { key: 'pdf', words: ['포트폴리오', 'pdf', '피디에프', '자료', '카탈로그'], answer: ANSWER_PDF },
    { key: 'deposit', words: ['예약금', '계약금', '입금'], answer: ANSWER_DEPOSIT },
    { key: 'price', words: ['견적', '가격', '단가', '비용', '얼마', '요금', '패키지', '컷당', '시급'], answer: ANSWER_PRICE },
    { key: 'schedule', words: ['일정', '예약', '가능한 날', '가능일', '스케줄', '달력', '날짜'], answer: ANSWER_SCHEDULE },
    { key: 'process', words: ['절차', '프로세스', '진행', '순서', '단계'], answer: ANSWER_PROCESS },
    { key: 'location', words: ['위치', '주소', '주차', '오시는', '오시는길', '찾아', '약도', '스튜디오'], answer: ANSWER_STUDIO },
    { key: 'copyright', words: ['저작권', '초상권', '사용권'], answer: ANSWER_COPYRIGHT },
    { key: 'invoice', words: ['세금계산서', '계산서', '현금영수증'], answer: ANSWER_INVOICE },
    { key: 'contact', words: ['전화', '연락', '카톡', '카카오', '문의', '상담'], answer: ANSWER_CONTACT }
  ];

  function findAnswer(text) {
    var t = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      for (var j = 0; j < r.words.length; j++) {
        if (t.indexOf(r.words[j].toLowerCase()) !== -1) return r;
      }
    }
    return null;
  }

  var QUICK = [
    { q: 'price', label: '① 촬영 단가·패키지 안내', answer: ANSWER_PRICE },
    { q: 'schedule', label: '② 예약 가능 일정·진행 절차', answer: ANSWER_SCHEDULE },
    { q: 'pdf', label: '③ 포트폴리오 PDF 안내', answer: ANSWER_PDF },
    { q: 'studio', label: '④ 스튜디오·출장 안내', answer: ANSWER_STUDIO },
    { q: 'consult', label: '⑤ 1:1 바로 상담 남기기', answer: null }
  ];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function mount() {
    if (document.getElementById('msv-chat')) return;

    var root = el('div', 'msv-chat');
    root.id = 'msv-chat';

    var fab = el('button', 'msv-chat-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', '1:1 채팅 상담 열기');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'msv-chat-panel');
    fab.innerHTML =
      '<svg class="msv-chat-fab-chat-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.9 3 3 6.6 3 11c0 2.3 1.1 4.3 2.8 5.7-.1 1-.5 2.2-1.2 3.1-.2.3.1.7.5.6 1.6-.3 3.1-1 4.2-1.8 .9.2 1.8.4 2.7.4 5.1 0 9-3.6 9-8s-3.9-8-9-8zm-3.4 9.3a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm3.4 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zm3.4 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4z"/></svg>' +
      '<svg class="msv-chat-fab-close-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 1 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4z"/></svg>' +
      '<span>1:1 상담</span>';

    var panel = el('section', 'msv-chat-panel');
    panel.id = 'msv-chat-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-label', 'M.S.V STUDIO 1:1 상담');
    panel.hidden = true;
    panel.innerHTML =
      '<header class="msv-chat-head">' +
      '<div class="msv-chat-head-txt"><p class="msv-chat-eyebrow">M.S.V STUDIO</p><h3 class="msv-chat-title">1:1 상담</h3></div>' +
      '<button type="button" class="msv-chat-close" aria-label="채팅 닫기">×</button>' +
      '</header>' +
      '<div class="msv-chat-body"><div class="msv-chat-msgs" aria-live="polite"></div></div>' +
      '<div class="msv-chat-quick" role="group" aria-label="빠른 질문"></div>' +
      '<form class="msv-chat-ask" novalidate>' +
      '<input type="text" name="ask" autocomplete="off" maxlength="200" placeholder="궁금한 내용을 입력해 주세요 (예: 누끼 견적)" aria-label="질문 입력"/>' +
      '<button type="submit">전송</button>' +
      '</form>';

    root.appendChild(panel);
    root.appendChild(fab);
    document.body.appendChild(root);

    var body = panel.querySelector('.msv-chat-body');
    var msgs = panel.querySelector('.msv-chat-msgs');
    var quick = panel.querySelector('.msv-chat-quick');
    var askForm = panel.querySelector('.msv-chat-ask');
    var askInput = askForm.querySelector('input');
    var closeBtn = panel.querySelector('.msv-chat-close');
    var greeted = false;
    var openedOnce = false;

    QUICK.forEach(function (item) {
      var b = el('button', 'msv-chat-q');
      b.type = 'button';
      b.dataset.q = item.q;
      b.textContent = item.label;
      b.addEventListener('click', function () {
        track('chat_quick_question', { question: item.q });
        addUser(item.label);
        if (item.q === 'consult') {
          openConsultForm();
        } else {
          addBot(item.answer);
        }
      });
      quick.appendChild(b);
    });

    function scrollBottom() {
      body.scrollTop = body.scrollHeight;
    }
    function addBot(html) {
      var n = el('div', 'msv-chat-msg msv-chat-msg-bot', html);
      msgs.appendChild(n);
      scrollBottom();
      return n;
    }
    function addUser(text) {
      var n = el('div', 'msv-chat-msg msv-chat-msg-user');
      n.textContent = text;
      msgs.appendChild(n);
      scrollBottom();
      return n;
    }

    var consultForm = null;
    function openConsultForm() {
      if (consultForm && document.body.contains(consultForm)) {
        consultForm.scrollIntoView({ block: 'nearest' });
        return;
      }
      track('chat_consult_open');
      consultForm = el('form', 'msv-chat-form');
      consultForm.noValidate = true;
      consultForm.innerHTML =
        '<p class="msv-chat-form-title">1:1 바로 상담 남기기</p>' +
        '<label class="msv-chat-field"><span>이름 *</span><input type="text" name="name" autocomplete="name" maxlength="60" placeholder="성함 또는 담당자명"/></label>' +
        '<label class="msv-chat-field"><span>연락처 / 이메일 *</span><input type="text" name="contact" autocomplete="email" maxlength="120" placeholder="010-0000-0000 또는 이메일"/></label>' +
        '<label class="msv-chat-field"><span>문의 내용 *</span><textarea name="message" rows="3" maxlength="2000" placeholder="제품 종류·수량, 원하는 컷, 희망 일정 등을 적어주세요"></textarea></label>' +
        '<button type="submit" class="msv-chat-form-submit">상담 접수하기</button>' +
        '<p class="msv-chat-form-note">접수된 내용은 msvstudio@naver.com으로 전달됩니다.</p>' +
        '<p class="msv-chat-form-status" role="status"></p>';
      msgs.appendChild(consultForm);
      scrollBottom();

      var fName = consultForm.querySelector('input[name="name"]');
      var fContact = consultForm.querySelector('input[name="contact"]');
      var fMessage = consultForm.querySelector('textarea[name="message"]');
      var btn = consultForm.querySelector('.msv-chat-form-submit');
      var status = consultForm.querySelector('.msv-chat-form-status');
      var busy = false;

      consultForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (busy) return;
        var name = fName.value.trim();
        var contact = fContact.value.trim();
        var message = fMessage.value.trim();
        status.dataset.status = '';
        if (!name || !contact || !message) {
          status.textContent = '이름, 연락처/이메일, 문의 내용을 모두 입력해 주세요.';
          (!name ? fName : !contact ? fContact : fMessage).focus();
          return;
        }
        busy = true;
        btn.disabled = true;
        status.textContent = '접수 중입니다...';
        var payload = {
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: '[M.S.V STUDIO 1:1 상담] ' + name,
          from_name: 'M.S.V STUDIO 홈페이지 챗 상담',
          botcheck: false,
          '이름': name,
          '연락처/이메일': contact,
          '문의 내용': message,
          '접수 경로': '홈페이지 우측 하단 1:1 채팅',
          '접수 페이지': location.pathname
        };
        if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) {
          payload.email = contact;
          payload.replyto = contact;
        }
        fetch(WEB3FORMS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (r) {
          return r.json().catch(function () { return null; }).then(function (a) { return { ok: r.ok, status: r.status, body: a }; });
        }).then(function (res) {
          if (!res.ok || !res.body || res.body.success !== true) throw new Error('failed');
          status.dataset.status = 'sent';
          status.textContent = '상담이 접수되었습니다. 담당자가 확인 후 영업일 기준으로 연락드립니다.';
          btn.textContent = '접수 완료';
          fName.value = '';
          fContact.value = '';
          fMessage.value = '';
          track('chat_consult_submit', { method: 'chat_widget' });
          track('generate_lead', { method: 'chat_widget' });
          scrollBottom();
        }).catch(function () {
          busy = false;
          btn.disabled = false;
          status.textContent = '접수하지 못했습니다. 잠시 후 다시 시도하시거나 010-2855-7609 · 카카오톡으로 문의해 주세요.';
          scrollBottom();
        });
      });
    }

    function openPanel() {
      root.classList.add('is-open');
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      fab.setAttribute('aria-label', '1:1 채팅 상담 닫기');
      if (!greeted) {
        greeted = true;
        addBot(
          '<h4>안녕하세요, M.S.V STUDIO입니다.</h4>' +
          '<p>아래 빠른 질문을 누르거나 궁금한 내용을 입력해 주세요.<br>상담을 남겨주시면 담당자가 확인 후 영업일 기준으로 답변드립니다.</p>'
        );
      }
      if (!openedOnce) {
        openedOnce = true;
        track('chat_open', { method: 'floating_button' });
      }
      scrollBottom();
      if (!MOBILE.matches) {
        try { askInput.focus({ preventScroll: true }); } catch (e) { askInput.focus(); }
      }
    }
    function closePanel() {
      root.classList.remove('is-open');
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
      fab.setAttribute('aria-label', '1:1 채팅 상담 열기');
    }

    fab.addEventListener('click', function () {
      if (panel.hidden) openPanel(); else closePanel();
    });
    closeBtn.addEventListener('click', closePanel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) closePanel();
    });

    askForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = askInput.value.trim();
      if (!text) return;
      askInput.value = '';
      addUser(text);
      var hit = findAnswer(text);
      track('chat_keyword_question', { intent: hit ? hit.key : 'fallback' });
      addBot(hit ? hit.answer : ANSWER_FALLBACK);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
