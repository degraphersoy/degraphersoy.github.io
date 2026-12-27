/* =========================================================================
   M.S.V STUDIO – static site configuration
   -------------------------------------------------------------------------
   예약 문의 폼(Reservation 페이지)을 실제로 받으려면 아래 두 값 중 하나만 채우면 됩니다.
   (무료 요금제 기준 · 수신 메일은 msvstudio@naver.com 으로 설정하세요)

   1) Web3Forms  (https://web3forms.com)
      - 이메일 주소만 넣고 무료 access key 를 받으면 끝 (월 250건 무료)
      - web3formsAccessKey: '여기에_access_key'

   2) Formspree  (https://formspree.io)
      - 새 form 을 만들고 수신 이메일을 msvstudio@naver.com 으로 지정
      - formspreeEndpoint: 'https://formspree.io/f/xxxxxxxx'

   둘 다 비어 있으면 폼 제출 시 "온라인 접수 준비 중" 안내와 함께
   카카오톡 / 이메일 / 전화 링크를 보여 줍니다. (데이터 유실 없음)
   ========================================================================= */
window.MSV_SITE_CONFIG = {
  web3formsAccessKey: '',   // 예: 'abc12345-...'
  formspreeEndpoint: '',    // 예: 'https://formspree.io/f/xyzabcde'
  contactEmail: 'msvstudio@naver.com',
  kakaoLink: 'https://open.kakao.com/o/sk2XTpGe',
  phone: '010-2855-7609'
};
