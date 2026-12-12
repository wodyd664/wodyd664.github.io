/* AI 협의회 5 — app.js
   무료 배포판. PRO_BUILD 를 true 로 바꾸면 광고·게이트·잠금이 모두 해제된 Pro 빌드가 됩니다. */
var PRO_BUILD = false;

(function () {
  'use strict';

  /* ================== 상수 ================== */
  var LS = 'aic5.v1';
  var FREE_PER_DAY = 2;
  var BONUS_PER_GATE = 2;
  var BONUS_CAP = 6;

  var BUY = {
    ko: 'https://www.groble.im/products/U8VUxn',            /* 한국어 Pro — 그로블 */
    en: 'https://wodyddldl.gumroad.com/l/ai-council-5-pro'   /* English Pro — Gumroad */
  };

  var MODELS = {
    gemini: ['gemini-2.0-flash', 'gemini-1.5-flash'],
    openai: ['gpt-4o-mini'],
    anthropic: ['claude-sonnet-4-5', 'claude-3-5-haiku-latest']
  };

  var AGENTS = [
    { id: 'gemini', av: 'Ge', color: '#7FB3FF',
      name: { ko: '제미나이', en: 'Gemini' },
      role: { ko: '리서치 · 구조화', en: 'Research & structure' },
      model: { ko: 'Gemini 2.0 Flash', en: 'Gemini 2.0 Flash' },
      sys: { ko: '너는 리서치와 구조화 담당이다. 질문을 2~3개 축으로 쪼개고, 비교 기준과 사실관계를 먼저 세운다. 감정적 표현 없이 짧은 문장으로. 90단어 이내, 마크다운 제목 금지, 필요하면 "· " 불릿만 쓴다.',
             en: 'You handle research and structure. Split the question into 2-3 axes, establish the comparison criteria and facts first. Short sentences, no emotional language. Under 90 words, no markdown headings, only "· " bullets if needed.' } },
    { id: 'gpt', av: 'Gp', color: '#6FE3B8',
      name: { ko: 'GPT', en: 'GPT' },
      role: { ko: '기획 · 실행', en: 'Planning & execution' },
      model: { ko: 'GPT-4o mini', en: 'GPT-4o mini' },
      sys: { ko: '너는 기획과 실행 담당이다. 바로 할 수 있는 순서, 기간, 비용, 판단 지표를 숫자로 제시한다. 90단어 이내, "1) 2) 3)" 형태의 짧은 단계만 쓴다.',
             en: 'You handle planning and execution. Give an ordered plan with timeline, cost and one decision metric, in numbers. Under 90 words, only short "1) 2) 3)" steps.' } },
    { id: 'claude', av: 'Cl', color: '#FFB27A',
      name: { ko: '클로드', en: 'Claude' },
      role: { ko: '정밀 검증 · 리스크', en: 'Verification & risk' },
      model: { ko: 'Anthropic Claude', en: 'Anthropic Claude' },
      sys: { ko: '너는 검증과 리스크 담당이다. 계획이 깨지는 지점, 숨은 비용, 확인되지 않은 전제를 먼저 지적하고 검증 지표 하나를 제시한다. 반대 의견을 분명히 말한다. 90단어 이내, "· " 불릿만.',
             en: 'You handle verification and risk. Point out where the plan breaks, hidden costs and unverified assumptions first, then give one verification metric. State disagreement plainly. Under 90 words, "· " bullets only.' } },
    { id: 'pickle', av: 'Pi', color: '#C9A7FF',
      name: { ko: '피클', en: 'Pickle' },
      role: { ko: '사용자 맥락 · 일상 적용', en: 'Your context & daily life' },
      model: { ko: 'Pickle', en: 'Pickle' },
      sys: { ko: '너는 사용자의 일상 맥락 담당이다. 오늘 30분 안에 할 수 있는 한 가지, 이번 주에 확인할 사람·자료 한 가지로 좁힌다. 현실적인 시간과 돈을 가정한다. 90단어 이내, "· " 불릿만.',
             en: 'You handle the user\'s daily context. Narrow it to one thing doable in 30 minutes today and one person or source to check this week. Assume realistic time and money. Under 90 words, "· " bullets only.' } },
    { id: 'muse', av: 'Mu', color: '#FFA2D8',
      name: { ko: '뮤즈', en: 'Muse' },
      role: { ko: '크리에이티브 · 아이디어', en: 'Creative & ideas' },
      model: { ko: 'Muse', en: 'Muse' },
      sys: { ko: '너는 크리에이티브 담당이다. 남들이 안 해본 각도 3개를 제목처럼 짧게 던지고, 가장 싼 실험 하나를 고른다. 뻔한 조언 금지. 90단어 이내, "1) 2) 3)" 형태.',
             en: 'You handle creative. Throw three angles nobody else would try, titled like headlines, then pick the cheapest experiment. No obvious advice. Under 90 words, "1) 2) 3)".' } }
  ];
  var AG = {};
  AGENTS.forEach(function (a) { AG[a.id] = a; });

  /* 교차 검증 짝: 검토자 → 대상 */
  var PAIRS = [
    { from: 'gemini', to: 'muse' },
    { from: 'gpt', to: 'gemini' },
    { from: 'claude', to: 'gpt' },
    { from: 'pickle', to: 'claude' },
    { from: 'muse', to: 'pickle' }
  ];

  /* ================== 문구 ================== */
  var T = {
    ko: {
      brandTitle: 'AI 협의회 <em>5</em>',
      brandSub: '다섯 AI가 서로 검증하는 단톡방',
      eyebrow: '1차 답변 → 교차 반박 → 통합 결론',
      heroTitle: '한 번 물으면,<br><em>다섯 AI가 서로 틀린 데를 짚습니다</em>',
      heroLede: '같은 질문에 제미나이·GPT·클로드·피클·뮤즈가 각자 답하고, 서로의 답을 반박·보완한 뒤, 마지막에 하나의 결론과 실행 체크리스트로 합칩니다.',
      qPh: '결정이 필요한 질문을 한 문장으로 적어 주세요',
      qAria: '질문', send: '보내기', rosterAria: '다섯 AI',
      q2Ph: '이어서 물어보기',
      start: '협의 시작',
      demoPill: 'DEMO · 키 없이 체험',
      livePill: 'LIVE · 내 키로 실제 AI',
      fine: '<b>무료</b> · 하루 2회 협의, 20초 광고 보고 +2회 · <b>Pro</b>는 무제한·광고 없음·내보내기.',
      finePro: '<b>👑 Pro</b> · 협의 무제한 · 광고 없음 · Markdown 내보내기 사용 가능.',
      how1: '다섯 관점으로 1차 답변',
      how2: '서로 반박하고 보완',
      how3: '결론 + 체크리스트',
      usage: function (n) { return '오늘 남은 협의 <b>' + n + '회</b>'; },
      usagePro: '<b>Pro</b> · 무제한',
      unlock: '광고 보고 +2회',
      unlockMax: '오늘 해금 한도 도달',
      houseT: '무료 사주·만세력', houseT2: '2027년 총운 보기',
      houseB: '국장 브리핑 3분', houseB2: '직전 거래일 마감과 일정',
      sheetTitle: '설정', sheetSub: '구동 모드 · 내 API 키 · Pro',
      modeLabel: '구동 모드',
      modeDemo: '데모 (키 없이)', modeLive: '실제 API (내 키)',
      modeNoteDemo: '다섯 AI의 응답은 시뮬레이션입니다. 흐름과 결과물 형태를 그대로 보여주되, 실제 모델 호출은 하지 않습니다. 카드마다 DEMO 표시가 붙습니다.',
      modeNoteLive: '내 키가 있는 AI만 실제로 호출합니다. 피클·뮤즈는 공개 API가 없어, 내가 넣은 키 중 하나가 그 역할을 대신 맡습니다(카드에 표시).',
      keysLabel: 'API 키 — 이 브라우저에만 저장',
      keyNote: '키는 서버로 전송되지 않고 이 기기 localStorage에만 저장됩니다. 요청은 브라우저에서 각 회사 API로 직접 갑니다. 무료 키: <a class="lnk" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>',
      proLabel: 'Pro 잠금 해제',
      priceNote: '한 번 결제 · 평생 사용 · 기기 3대',
      priceLabel: '₩9,900', buy: '구매하고 키 받기', buyNote: '결제 후 라이선스 키를 바로 받습니다.',
      perms: [
        '광고를 완전히 제거합니다',
        '협의 횟수 무제한 (하루 제한 없음)',
        '커스텀 시스템 프롬프트로 말투·형식 고정',
        '대화를 Markdown · 텍스트로 내보내기',
        '라이선스 키 1개로 기기 3대까지'
      ],
      licPh: 'AIC-XXXX-XXXX-XX',
      licBtn: '키 확인',
      licNote: '구매 후 받은 라이선스 키를 넣으면 이 기기에서 바로 열립니다. 키는 기기에 저장되며 만료되지 않습니다.',
      licNotePro: '이 기기에서 Pro가 활성화되어 있습니다.',
      licBad: '키 형식이 맞지 않습니다. 다시 확인해 주세요.',
      customLabel: '커스텀 시스템 프롬프트',
      customPh: '예: 모든 답변은 결론부터, 3문장 이내로. 존댓말.',
      save: '저장', reset: '대화·설정 초기화',
      exportLabel: '내보내기',
      expNote: '현재 대화를 파일로 저장하거나 클립보드에 복사합니다.',
      expLocked: '내보내기는 Pro 전용입니다.',
      gateTitle: '광고 보고 2회 더',
      gateBody: '20초만 기다리면 오늘 협의 2회가 더 열립니다.',
      gateWait: '잠시만요…',
      gateDone: '2회 해금됐어요',
      gateSkip: '닫기',
      r1: '1라운드 · 각자 관점', r1sub: '다섯 AI, 같은 질문',
      r2: '2라운드 · 교차 검증', r2sub: '서로의 답을 반박·보완',
      finalLabel: '최종 통합 결론',
      checksLabel: '실행 체크리스트',
      agreed: '한 줄 합의',
      verdictCh: '반박', verdictAd: '보완',
      tNew: '새 질문', tAgain: '다시 돌리기',
      tMd: 'Markdown 저장', tCopy: '텍스트 복사',
      copied: '복사했어요', copying: '복사 중…',
      demoTag: 'DEMO', via: '역할 대리',
      quotaOut: '오늘 무료 협의를 다 썼어요. 20초 광고를 보면 2회가 열립니다.',
      quotaOutPro: '',
      errKey: '이 AI의 키가 없어 데모 답변으로 대신합니다.',
      errNet: '연결에 실패했어요. 키와 네트워크를 확인해 주세요.',
      errModel: '모델 호출이 거부됐어요.',
      errShort: '질문을 조금 더 적어 주세요.',
      thinking: '생각 중',
      stage1: '다섯 AI가 각자 답하는 중', stage2: '서로의 답을 검토하는 중', stage3: '하나로 합치는 중',
      emptyThread: '위에 질문을 적고 협의를 시작하세요.',
      exTitle: '이런 질문으로 시작해 보세요'
    },
    en: {
      brandTitle: 'AI Council <em>5</em>',
      brandSub: 'Five AIs that check each other',
      eyebrow: 'First take → cross-review → one decision',
      heroTitle: 'Ask once.<br><em>Five AIs show where the others are wrong</em>',
      heroLede: 'Gemini, GPT, Claude, Pickle and Muse answer the same question from five different jobs, push back on each other, then merge into one conclusion and a checklist you can run today.',
      qPh: 'One sentence — what do you need to decide?',
      qAria: 'Question', send: 'Send', rosterAria: 'Five AIs',
      q2Ph: 'Ask a follow-up',
      start: 'Convene',
      demoPill: 'DEMO · no key needed',
      livePill: 'LIVE · your own keys',
      fine: '<b>Free</b> · 2 councils a day, +2 after a 20s ad · <b>Pro</b> is unlimited, ad-free, exportable.',
      finePro: '<b>👑 Pro</b> · unlimited councils · no ads · Markdown export on.',
      how1: 'Five first takes',
      how2: 'They push back',
      how3: 'One call + checklist',
      usage: function (n) { return '<b>' + n + '</b> councils left today'; },
      usagePro: '<b>Pro</b> · unlimited',
      unlock: 'Watch ad for +2',
      unlockMax: 'Daily bonus maxed out',
      houseT: 'Free saju chart', houseT2: 'Your 2027 reading',
      houseB: 'Market brief', houseB2: 'Last close in 3 minutes',
      sheetTitle: 'Settings', sheetSub: 'Mode · your keys · Pro',
      modeLabel: 'Engine',
      modeDemo: 'Demo (no key)', modeLive: 'Live API (my keys)',
      modeNoteDemo: 'These answers are simulated. The flow and the shape of the output are real, but no model is called. Every card is marked DEMO.',
      modeNoteLive: 'Only the AIs you have keys for are called for real. Pickle and Muse have no public API, so one of your keys stands in for that role (shown on the card).',
      keysLabel: 'API keys — stored in this browser only',
      keyNote: 'Keys never touch a server; they stay in this device\'s localStorage and requests go straight from your browser to each provider. Free key: <a class="lnk" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>',
      proLabel: 'Unlock Pro',
      priceNote: 'one payment · lifetime · 3 devices',
      priceLabel: '$7.9', buy: 'Buy & get a key', buyNote: 'You receive the license key right after checkout.',
      perms: [
        'Removes every ad',
        'Unlimited councils, no daily cap',
        'Custom system prompt to lock tone and format',
        'Export the whole session as Markdown or text',
        'One license key covers 3 devices'
      ],
      licPh: 'AIC-XXXX-XXXX-XX',
      licBtn: 'Verify key',
      licNote: 'Enter the license key you received and this device unlocks instantly. The key is stored locally and never expires.',
      licNotePro: 'Pro is active on this device.',
      licBad: 'That key format is not valid. Please check again.',
      customLabel: 'Custom system prompt',
      customPh: 'e.g. Lead with the conclusion, max 3 sentences, plain English.',
      save: 'Save', reset: 'Reset chat & settings',
      exportLabel: 'Export',
      expNote: 'Save this session as a file or copy it to the clipboard.',
      expLocked: 'Export is a Pro feature.',
      gateTitle: 'Watch to earn 2 more',
      gateBody: 'Wait 20 seconds and two more councils unlock today.',
      gateWait: 'Just a moment…',
      gateDone: '2 more unlocked',
      gateSkip: 'Close',
      r1: 'Round 1 · First takes', r1sub: 'five AIs, one question',
      r2: 'Round 2 · Cross-review', r2sub: 'they push back and add',
      finalLabel: 'Unified conclusion',
      checksLabel: 'Run this checklist',
      agreed: 'One-line consensus',
      verdictCh: 'pushback', verdictAd: 'adds',
      tNew: 'New question', tAgain: 'Run again',
      tMd: 'Save Markdown', tCopy: 'Copy text',
      copied: 'Copied', copying: 'Copying…',
      demoTag: 'DEMO', via: 'stand-in',
      quotaOut: 'You used today\'s free councils. Watch a 20s ad to open two more.',
      quotaOutPro: '',
      errKey: 'No key for this AI, so a demo answer stands in.',
      errNet: 'Request failed. Check the key and your connection.',
      errModel: 'The model rejected the call.',
      errShort: 'Please write a little more.',
      thinking: 'thinking',
      stage1: 'Five AIs are answering', stage2: 'They are reviewing each other', stage3: 'Merging into one call',
      emptyThread: 'Write a question above and convene.',
      exTitle: 'Start with one of these'
    }
  };

  function t(key) { var d = T[S.lang] || T.ko; return d[key]; }

  /* ================== 상태 ================== */
  var S = {
    lang: 'ko',
    mode: 'demo',
    keys: { gemini: '', openai: '', anthropic: '' },
    pro: PRO_BUILD,
    lic: '',
    custom: '',
    usage: { day: '', count: 0, bonus: 0 },
    thread: null,
    busy: false
  };

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(LS); } catch (e) { }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          S.lang = o.lang === 'en' ? 'en' : 'ko';
          S.mode = o.mode === 'live' ? 'live' : 'demo';
          S.keys = { gemini: (o.keys && o.keys.gemini) || '', openai: (o.keys && o.keys.openai) || '', anthropic: (o.keys && o.keys.anthropic) || '' };
          S.lic = o.lic || '';
          S.custom = o.custom || '';
          S.usage = o.usage && o.usage.day === today() ? o.usage : { day: today(), count: 0, bonus: 0 };
          S.thread = o.thread || null;
          if (o.pro && o.lic) S.pro = true;
        }
      } catch (e) { }
    }
    if (!S.usage || typeof S.usage.count !== 'number') S.usage = { day: today(), count: 0, bonus: 0 };
    if (S.usage.day !== today()) S.usage = { day: today(), count: 0, bonus: 0 };
    try {
      var q = new URLSearchParams(location.search);
      var lq = q.get('lang');
      if (lq === 'en' || lq === 'ko') S.lang = lq;
    } catch (e) { }
    if (PRO_BUILD) S.pro = true;
  }
  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        lang: S.lang, mode: S.mode, keys: S.keys, lic: S.lic, custom: S.custom,
        pro: S.pro, usage: S.usage, thread: S.thread
      }));
    } catch (e) { }
  }
  function remaining() {
    if (S.pro) return 999;
    return Math.max(0, FREE_PER_DAY + S.usage.bonus - S.usage.count);
  }

  /* ================== 데모 엔진 ================== */
  function hasJong(w) {
    var s = String(w).replace(/[\s…,.!?~"')\]}]+$/, '');
    if (!s) return false;
    var c = s.charAt(s.length - 1), code = c.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) !== 0;
    if (/[0-9]/.test(c)) return '013678'.indexOf(c) >= 0;
    if (/[a-zA-Z]/.test(c)) return /[lmnr]/i.test(c);
    return false;
  }
  function el(word, kind) {
    var j = hasJong(word);
    if (kind === '은') return j ? '은' : '는';
    if (kind === '을') return j ? '을' : '를';
    if (kind === '이') return j ? '이' : '가';
    return '';
  }
  function fill(tpl, topic) {
    return String(tpl).replace(/\{T(?::(은|는|을|를|이|가))?\}/g, function (m, p) {
      if (!p) return topic;
      return topic + el(topic, p);
    }).replace(/\{N\}/g, function () { return TOPIC_NUM || ''; });
  }
  var TOPIC_NUM = '';

  var CATS = [
    { id: 'career', re: /(이직|면접|회사|커리어|퇴사|직장|연봉|승진|업무|job|career|interview|resign|quit|company|promotion|work)/i },
    { id: 'build', re: /(앱|웹|개발|서비스|사이트|게임|출시|api|코딩|만들|app|web|build|launch|product|code|service|mvp|startup)/i },
    { id: 'purchase', re: /(살까|구매|사야|제품|가전|노트북|아이폰|중고|비교|buy|purchase|laptop|phone|car|worth it|upgrade)/i },
    { id: 'health', re: /(건강|운동|다이어트|식단|잠|병원|체중|헬스|health|diet|exercise|sleep|weight|gym|run)/i },
    { id: 'travel', re: /(여행|숙소|항공|제주|부산|일본|호텔|trip|travel|hotel|flight|jeju|tokyo|vacation)/i },
    { id: 'study', re: /(공부|시험|자격증|학습|강의|영어|과외|study|exam|certificate|learn|course|test)/i },
    { id: 'media', re: /(마케팅|광고|콘텐츠|sns|인스타|유튜브|블로그|브랜드|구독|마케팅|marketing|ads|content|brand|instagram|youtube|blog|newsletter)/i },
    { id: 'money', re: /(돈|수익|월급|부업|투자|주식|판매|가격|매출|수입|예산|원|만원|달러|광고비|income|money|budget|price|pricing|sell|selling|invest|salary|revenue|cost|\$)/i },
  ];

  var DOM = {
    money: {
      gem: ['돈 문제는 회수 기간으로 갈립니다. 같은 50만원이라도 3개월에 돌아오는지 3년인지가 전혀 다른 결정입니다.', 'Money questions split on payback period. The same $400 is a different decision at 3 months and at 3 years.'],
      gpt: ['수익 경로는 하나만 고르세요. 상품·콘텐츠·서비스 중 두 개를 동시에 하면 둘 다 반쪽이 됩니다.', 'Pick one revenue path only. Product, content or service — running two leaves both half done.'],
      pic: ['오늘 30분엔 이미 돈을 낸 사람 3명이 어디서 샀는지 찾아보세요. 내 아이디어보다 그 경로가 정답에 가깝습니다.', 'Spend 30 minutes finding where three paying customers actually bought. Their path beats your idea.'],
      mus: ['값을 낮추는 대신 묶음을 바꿔 보세요. 9,900원 단품보다 19,000원 세트가 더 잘 팔리는 경우가 많습니다.', 'Change the bundle instead of cutting price — a $29 set often outsells the $9 single.'],
      risk: ['첫 달 매출이 광고비를 못 넘는 구조가 가장 흔한 실패입니다. 광고 0원에서도 팔리는지 먼저 봐야 합니다.', 'The most common failure is month-one revenue not covering ad spend. Check whether it sells at zero ad spend first.'],
      metric: ['광고 0원에서 첫 결제 1건이 나오는지', 'one paid order with zero ad spend'],
      line: ['{T} — 답은 "얼마까지 잃어도 되는지"를 정하는 순간 절반이 나옵니다.', '{T} — half the answer appears the moment you fix how much you can afford to lose.'],
      c1: ['잃어도 되는 금액 상한을 숫자로 적기', 'Write the maximum acceptable loss as a number'],
      c2: ['수익 경로 하나만 남기고 나머지 지우기', 'Keep one revenue path and delete the rest'],
      c3: ['광고 없이 첫 결제 1건 만들어 보기', 'Get one paid order with no ads']
    },
    career: {
      gem: ['이직은 "지금 회사가 싫다"와 "다음 회사가 더 낫다"를 따로 봐야 합니다. 두 개를 붙여 놓으면 판단이 흐려집니다.', 'A job change has two separate questions: is this company bad, and is the next one better. Fused together, neither gets answered.'],
      gpt: ['지원은 3곳으로 제한하고 한 곳당 준비는 2일로 끊으세요. 많이 넣는 것보다 한 곳을 깊게 보는 쪽이 붙습니다.', 'Cap applications at three, two days of prep each. Depth beats volume in hiring.'],
      pic: ['오늘 30분엔 최근 6개월 업무 중 숫자로 말할 수 있는 성과 3개만 뽑아 두세요.', 'Spend 30 minutes pulling the three results from the last six months you can state as numbers.'],
      mus: ['같은 경력을 "무엇을 했나"가 아니라 "무엇을 줄였나"로 쓰면 훨씬 세게 읽힙니다.', 'Write the same career as what you cut, not what you did. It reads far stronger.'],
      risk: ['연봉만 보고 옮기면 6개월 뒤 조직 적합성에서 다시 흔들립니다. 면접에서 물어볼 질문 3개를 미리 정해야 합니다.', 'Moving for salary alone wobbles again at month six on fit. Decide the three questions you will ask them before the interview.'],
      metric: ['면접에서 상대가 5분 이상 내 경험을 캐물었는지', 'whether they grilled you on your experience for five minutes'],
      line: ['{T} — 지금 정할 건 남을지가 아니라, 무엇이면 옮길지 기준입니다.', '{T} — the decision is not stay or go, it is the condition under which you would go.'],
      c1: ['옮길 조건 3개(돈·일·사람)를 미리 적기', 'Write the three conditions to move: money, work, people'],
      c2: ['지원 3곳, 각 준비 2일로 제한', 'Three applications, two days of prep each'],
      c3: ['숫자로 말할 성과 3개 정리', 'List three results you can state in numbers']
    },
    build: {
      gem: ['기능 목록보다 먼저 정할 건 "누가 돈을 내는가"입니다. 그 답이 없으면 기능은 전부 취미가 됩니다.', 'Before the feature list, settle who pays. Without that answer every feature is a hobby.'],
      gpt: ['출시는 2주 단위로 자르세요. 첫 배포는 화면 3개, 결제는 그다음입니다.', 'Cut releases into two-week blocks. First ship is three screens; payments come after.'],
      pic: ['오늘 30분엔 만들기 전에 쓸 사람 3명에게 화면 설명만 해보세요. 말로 설명이 안 되면 화면도 안 됩니다.', 'Before building, spend 30 minutes describing the screens to three users. If it fails in words it fails on screen.'],
      mus: ['기능을 빼는 쪽이 대개 더 큽니다. "이거 없으면 안 되는 사람"을 한 명 정하면 나머지는 지워도 됩니다.', 'Cutting features usually matters more. Name the one person who cannot live without it; the rest can go.'],
      risk: ['로그인·결제를 처음부터 붙이면 출시가 두 달 밀립니다. 그 전에 무료로 쓰게 만드는 게 먼저입니다.', 'Login and payments from day one push launch back two months. Get people using it free first.'],
      metric: ['첫 주에 다시 온 사람 수', 'the number of people who came back in week one'],
      line: ['{T} — 지금 필요한 건 기능이 아니라, 이걸 왜 쓰는지 한 문장입니다.', '{T} — what is missing is not a feature, it is the one sentence on why anyone uses it.'],
      c1: ['한 문장 설명을 먼저 쓰고 기능은 그 뒤에', 'Write the one-sentence pitch before any feature'],
      c2: ['화면 3개로 2주 안에 배포', 'Ship three screens within two weeks'],
      c3: ['첫 주 재방문 수 측정', 'Measure week-one return visits']
    },
    purchase: {
      gem: ['구매 판단은 스펙표가 아니라 "지금 쓰는 것의 불편이 얼마나 큰가"로 갈립니다. 그 불편이 없으면 대부분 안 사도 됩니다.', 'Purchases turn on how bad the current pain is, not on spec sheets. Without that pain you mostly do not need it.'],
      gpt: ['가격 비교는 3곳, 기한은 3일로 정하세요. 그 안에 못 정하면 필요가 아닙니다.', 'Compare three sellers with a three-day deadline. If you cannot decide in three days it is not a need.'],
      pic: ['오늘 30분엔 중고 시세를 먼저 보세요. 사고 3개월 뒤 팔 때 얼마인지가 진짜 가격입니다.', 'Check resale prices today. What it sells for three months later is the real price.'],
      mus: ['같은 돈이면 업그레이드보다 새로운 용도에 쓰는 쪽이 만족이 오래갑니다.', 'Spent on a new use, the same money satisfies longer than an upgrade.'],
      risk: ['리뷰 상위 5개만 보면 광고에 걸립니다. 낮은 별점에 반복되는 단어를 봐야 합니다.', 'The top five reviews are advertising. Read the repeated words in the one-star ones.'],
      metric: ['지난 한 달에 그 물건이 없어 실제로 곤란했던 횟수', 'how many times last month the missing item actually hurt'],
      line: ['{T} — 살지 말지는 취향이 아니라 지난 한 달의 불편 기록으로 정해집니다.', '{T} — decide from last month\'s pain log, not from taste.'],
      c1: ['지난 한 달 불편했던 횟수 세어 보기', 'Count the times it hurt last month'],
      c2: ['3곳 가격, 3일 기한 정하기', 'Three prices, three-day deadline'],
      c3: ['3개월 뒤 중고가 확인', 'Check the three-month resale price']
    },
    health: {
      gem: ['건강은 의지가 아니라 빈도 문제입니다. 주 5회 1시간보다 주 3회 20분이 오래 갑니다.', 'Health is a frequency problem, not a willpower one. Three 20-minute sessions outlast one weekly hour.'],
      gpt: ['2주 동안은 딱 두 가지만: 잠드는 시간 고정, 하루 20분 걷기. 나머지는 그다음입니다.', 'For two weeks, only two things: fixed bedtime and 20 minutes of walking. Everything else waits.'],
      pic: ['오늘 30분엔 내일 아침에 입을 옷과 신발을 문 앞에 두세요. 시작 비용을 없애는 게 전부입니다.', 'Tonight, put tomorrow\'s clothes and shoes by the door. Removing the start cost is the whole game.'],
      mus: ['기록을 예쁘게 남기고 싶어지면 그게 동력이 됩니다. 사진 한 장씩 쌓는 방식이 오래갑니다.', 'Wanting a pretty log becomes the engine. One photo a day stacks up longer than any tracker.'],
      risk: ['의욕이 올라온 첫 주에 강도를 올리면 3주째에 멈춥니다. 통증이 오면 그건 성과가 아닙니다.', 'Ramping up in week one stops you by week three. Pain is not progress.'],
      metric: ['지난 2주 중 실제로 한 날의 수', 'the number of days you actually did it in two weeks'],
      line: ['{T} — 답은 계획이 아니라 이번 주에 실제로 한 날의 수입니다.', '{T} — the answer is not the plan, it is how many days this week you did it.'],
      c1: ['2주 동안 할 두 가지만 정하기', 'Pick just two things for two weeks'],
      c2: ['미리 옷·신발 준비해 두기', 'Stage clothes and shoes the night before'],
      c3: ['한 날을 달력에 표시하기', 'Mark each day you did it']
    },
    travel: {
      gem: ['여행은 이동 시간과 하루 동선으로 만족이 갈립니다. 명소 개수보다 하루에 몇 번 움직이는지가 중요합니다.', 'Trip satisfaction follows transit time and daily routing, not the number of sights.'],
      gpt: ['예산은 숙소 40%, 이동 25%, 식비 25%, 여유 10%로 나누고 하루 일정은 2개까지만 넣으세요.', 'Split budget 40% lodging, 25% transit, 25% food, 10% buffer. Two stops a day, maximum.'],
      pic: ['오늘 30분엔 숙소 3곳만 후보로 두고 예약은 하루 뒤에 하세요. 그 사이 값이 내려가는 경우가 많습니다.', 'Shortlist three places today; book tomorrow. Prices often dip overnight.'],
      mus: ['첫날과 마지막 날은 비워 두세요. 그 두 칸이 여행의 인상을 바꿉니다.', 'Leave day one and the last day empty. Those two slots set the memory.'],
      risk: ['환불 불가 예약을 먼저 하면 일정 변경이 전부 막힙니다. 취소 가능한 것부터 잡아야 합니다.', 'One non-refundable booking locks the whole itinerary. Book cancellable first.'],
      metric: ['하루 이동 횟수 (3회 이하)', 'moves per day (keep it at three or fewer)'],
      line: ['{T} — 예산보다 먼저 정할 건 하루에 몇 번 움직일지입니다.', '{T} — before budget, fix how many times a day you move.'],
      c1: ['숙소 3곳, 취소 가능한 것부터', 'Three lodging options, cancellable first'],
      c2: ['하루 일정 2개로 제한', 'Two stops per day'],
      c3: ['예산 40/25/25/10 맞추기', 'Balance the 40/25/25/10 split']
    },
    study: {
      gem: ['시험은 범위보다 출제 비중으로 갈립니다. 전체의 20%가 80%를 만드는 구간을 먼저 찾아야 합니다.', 'Exams turn on weighted topics. Find the 20% that produces 80% of the marks.'],
      gpt: ['4주 계획으로 자르고 매일 25분 2회로 쪼개세요. 하루 3시간은 3일이면 무너집니다.', 'Cut it into four weeks, two 25-minute blocks a day. Three-hour days collapse by day three.'],
      pic: ['오늘 30분엔 지난 회차 기출 1개만 풀고 틀린 유형만 표시하세요. 그 목록이 교재보다 정확합니다.', 'Do one past paper today and mark only the missed types. That list beats the textbook.'],
      mus: ['남에게 설명하는 방식으로 정리하면 암기량이 절반으로 줄어듭니다. 5분 설명을 녹음해 보세요.', 'Organise by explaining it to someone. A recorded five-minute explanation halves what you memorise.'],
      risk: ['교재를 바꾸는 습관이 가장 큰 손실입니다. 한 권을 세 번 보는 쪽이 이깁니다.', 'Switching textbooks is the biggest loss. One book three times wins.'],
      metric: ['기출 점수의 주간 변화폭', 'week-over-week change in past-paper score'],
      line: ['{T} — 공부량이 아니라 틀린 유형이 줄었는지로 판단해야 합니다.', '{T} — judge by shrinking error types, not by hours.'],
      c1: ['기출 1회 풀고 틀린 유형 목록 만들기', 'One past paper, then list the missed types'],
      c2: ['4주 계획, 하루 25분 두 번', 'Four-week plan, two 25-minute blocks a day'],
      c3: ['교재 한 권만 반복하기', 'Repeat one book only']
    },
    media: {
      gem: ['콘텐츠는 노출보다 저장으로 판단해야 합니다. 저장이 없으면 다음에 다시 뜨지 않습니다.', 'Judge content by saves, not views. No saves means no next round of reach.'],
      gpt: ['한 주에 3개, 같은 형식으로 올리세요. 형식이 달라지면 무엇이 먹힌 건지 알 수 없습니다.', 'Three posts a week in one format. Change formats and you cannot tell what worked.'],
      pic: ['오늘 30분엔 잘 된 계정 3개의 첫 문장만 모아 적어 보세요. 구조가 보입니다.', 'Collect only the first lines of three accounts that work. The structure shows up.'],
      mus: ['첫 문장에서 결론을 말하지 말고 손실을 말해 보세요. 같은 내용도 반응이 달라집니다.', 'Open with the loss, not the conclusion. Same content, different reaction.'],
      risk: ['조회수만 보면 다음 글이 무너집니다. 팔로우 전환과 저장을 같이 봐야 합니다.', 'Watch views alone and the next post collapses. Track follows and saves together.'],
      metric: ['저장 수 ÷ 조회 수', 'saves divided by views'],
      line: ['{T} — 조회수가 아니라 저장으로 판단해야 다음 글이 삽니다.', '{T} — judge by saves, or the next post dies.'],
      c1: ['같은 형식으로 이번 주 3개 올리기', 'Post three times this week in one format'],
      c2: ['첫 문장 3개 벤치마킹해 적기', 'Write down three opening lines from others'],
      c3: ['저장/조회 비율 확인', 'Check the saves-to-views ratio']
    },
    general: {
      gem: ['질문을 조건·선택지·판단 기준으로 나누면 대개 하나로 좁혀집니다. 지금은 조건이 가장 비어 있습니다.', 'Split it into conditions, options and criteria and it narrows. Right now conditions are the empty part.'],
      gpt: ['이번 주에 확인할 것 하나, 3주 안에 끝낼 것 하나로 나누세요. 그 이상은 계획이 아니라 소망입니다.', 'One thing to check this week, one to finish in three. Beyond that it is a wish, not a plan.'],
      pic: ['오늘 30분엔 답을 찾으려 하지 말고, 이 결정에 영향받는 사람 한 명에게 먼저 물어보세요.', 'Do not hunt for the answer today. Ask one person affected by the decision.'],
      mus: ['질문을 반대로 뒤집어 보세요. "어떻게 하면 되는가"보다 "어떻게 하면 확실히 안 되는가"가 빠를 때가 많습니다.', 'Flip the question. How to make it fail is often faster to answer than how to make it work.'],
      risk: ['정보를 더 모은다고 답이 바뀌지 않는 구간이 있습니다. 그 지점을 지나면 결정이 더 비싸집니다.', 'There is a point where more information stops changing the answer. Past it, deciding costs more.'],
      metric: ['3주 뒤 같은 질문에 다른 답을 하는지', 'whether you answer the same question differently in three weeks'],
      line: ['{T} — 더 알아보는 것보다, 무엇이면 결정할지 기준을 먼저 정하는 게 빠릅니다.', '{T} — fixing the criteria beats gathering more.'],
      c1: ['결정 기준 1개를 문장으로 적기', 'Write one decision criterion as a sentence'],
      c2: ['영향받는 사람 1명에게 묻기', 'Ask one person who is affected'],
      c3: ['3주 뒤 재확인 날짜 잡기', 'Set a date to revisit in three weeks']
    }
  };

  function detectCat(q) {
    for (var i = 0; i < CATS.length; i++) { if (CATS[i].re.test(q)) return CATS[i].id; }
    return 'general';
  }
  function shortTopic(q) {
    var s = String(q).replace(/\s+/g, ' ').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
    s = s.replace(/[?!。]+$/, '');
    if (s.length > 42) {
      var cut = s.slice(0, 42);
      var sp = cut.lastIndexOf(' ');
      s = (sp > 20 ? cut.slice(0, sp) : cut) + '…';
    }
    return s;
  }
  function firstNum(q) {
    var s2 = String(q);
    var m = s2.match(/\$\s?[\d,.]+\s?(?:k|m)?/i);
    if (m) return m[0].replace(/\s+/g, '');
    m = s2.match(/[\d,.]+\s*(?:만원|천원|억원|원|달러|불)/);
    if (m) return m[0].trim();
    return '';
  }
  function seedFrom(q) {
    var s = { q: q, topic: shortTopic(q), cat: detectCat(q), num: firstNum(q) };
    TOPIC_NUM = s.num;
    return s;
  }

  function r1Blocks(id, seed, lang) {
    var L = lang === 'en' ? 1 : 0;
    var D = DOM[seed.cat], Tt = seed.topic;
    function f(x) { return fill(x, Tt); }
    if (id === 'gemini') {
      return L ? [
        { k: 'p', t: 'Three axes, then the answer gets obvious.' },
        { k: 'li', n: '1', t: 'The condition — what actually blocks you is money and time. Fix one of the two and the answer halves.' },
        { k: 'li', n: '2', t: D.gem[1] },
        { k: 'li', n: '3', t: 'The options are almost always "small and fast" or "big at once". With thin information the first one wins.' },
        { k: 'p', t: 'What you need right now is not a verdict, it is a comparison table.' }
      ] : [
        { k: 'p', t: '세 축으로 나눠 보겠습니다.' },
        { k: 'li', n: '1', t: f('지금 조건 — ‘{T}’에서 실제로 걸리는 건 돈과 시간입니다. 둘 중 하나만 정해도 답이 절반 줄어듭니다.') },
        { k: 'li', n: '2', t: D.gem[0] },
        { k: 'li', n: '3', t: '선택지는 대개 "빠르게 작게"와 "한 번에 크게" 둘입니다. 정보가 부족할 때는 앞쪽이 이깁니다.' },
        { k: 'p', t: '정리하면, 지금 필요한 건 결론이 아니라 비교표입니다.' }
      ];
    }
    if (id === 'gpt') {
      var money = seed.num
        ? (L ? 'Budget anchor: ' + seed.num + '. First spend stays under 10% of it.' : '예산 기준은 ' + seed.num + ', 첫 지출은 그 10% 이하로.')
        : (L ? 'First spend stays under 10% of whatever ceiling you set.' : '첫 지출은 정해 둔 상한의 10% 이하로.');
      return L ? [
        { k: 'p', t: 'Moving it into a schedule. Decide within three weeks.' },
        { k: 'li', n: '1', t: 'Week 1: one smallest version only. ' + money },
        { k: 'li', n: '2', t: D.gpt[1] },
        { k: 'li', n: '3', t: 'Week 3: keep or stop on one metric. Two metrics blur the call.' },
        { k: 'p', t: 'Put the deadline and the metric in writing before you start.' }
      ] : [
        { k: 'p', t: '실행으로 옮기면 이렇게 됩니다. 판단은 3주 안에 끝냅니다.' },
        { k: 'li', n: '1', t: '1주차: 최소 버전 하나만. ' + money },
        { k: 'li', n: '2', t: D.gpt[0] },
        { k: 'li', n: '3', t: '3주차: 지표 하나로 유지/중단 결정. 두 개 이상 보면 판단이 흐려집니다.' },
        { k: 'p', t: '일정과 지표를 먼저 못 박고 시작하세요.' }
      ];
    }
    if (id === 'claude') {
      return L ? [
        { k: 'p', t: 'Let me argue the other side first.' },
        { k: 'li', n: '1', t: D.risk[1] },
        { k: 'li', n: '2', t: 'An unchecked assumption — that this is needed now, and would still be needed in three months.' },
        { k: 'li', n: '3', t: 'Verify with: ' + D.metric[1] + '.' },
        { k: 'p', t: 'If that number does not show up, the plan should be dropped, not adjusted.' }
      ] : [
        { k: 'p', t: '반대편부터 말하겠습니다.' },
        { k: 'li', n: '1', t: D.risk[0] },
        { k: 'li', n: '2', t: '확인되지 않은 전제 — 지금 필요한지, 그리고 3개월 뒤에도 같은 답인지.' },
        { k: 'li', n: '3', t: '검증 지표: ' + D.metric[0] + '.' },
        { k: 'p', t: '그 숫자가 안 나오면 계획을 고치는 게 아니라 접는 게 맞습니다.' }
      ];
    }
    if (id === 'pickle') {
      return L ? [
        { k: 'p', t: 'Pinned to your actual week.' },
        { k: 'li', n: '1', t: D.pic[1] },
        { k: 'li', n: '2', t: 'This week, ask two people about it before you build anything. Their answer is more accurate than your prep.' },
        { k: 'li', n: '3', t: 'Do not raise the money you already decided to spend.' },
        { k: 'p', t: 'If it does not fit in 30 minutes today, cut the scope in half.' }
      ] : [
        { k: 'p', t: '지금 상황에 붙여 보면요.' },
        { k: 'li', n: '1', t: D.pic[0] },
        { k: 'li', n: '2', t: '이번 주엔 이 문제로 사람 2명에게 먼저 물어보세요. 준비보다 그 답이 정확합니다.' },
        { k: 'li', n: '3', t: '이미 쓰기로 한 돈 밖으로는 늘리지 마세요.' },
        { k: 'p', t: '오늘 30분 안에 안 끝나면 범위를 반으로 줄이면 됩니다.' }
      ];
    }
    return L ? [
      { k: 'p', t: 'Three angles. Try them in order.' },
      { k: 'li', n: '1', t: D.mus[1] },
      { k: 'li', n: '2', t: f('Take "{T}" and rewrite it for a total beginner. It becomes a different product.') },
      { k: 'li', n: '3', t: 'Rename it until one word explains it. Reaction changes before the product does.' },
      { k: 'p', t: 'The cheapest test is a one-page draft tonight, shown to one person.' }
    ] : [
      { k: 'p', t: '각도 세 개만 던집니다. 순서대로 해보세요.' },
      { k: 'li', n: '1', t: D.mus[0] },
      { k: 'li', n: '2', t: f('"{T}" — 이걸 처음 하는 사람 기준으로 다시 쓰면 완전히 다른 상품이 됩니다.') },
      { k: 'li', n: '3', t: '이름을 한 단어로 설명되는 쪽으로 바꾸면 반응이 먼저 달라집니다.' },
      { k: 'p', t: '제일 싼 실험은 오늘 밤 한 장짜리 초안을 한 사람에게 보여주는 것입니다.' }
    ];
  }

  function crossBlocks(pair, seed, lang) {
    var L = lang === 'en' ? 1 : 0;
    var D = DOM[seed.cat], Tt = seed.topic;
    function f(x) { return fill(x, Tt); }
    var from = pair.from, to = pair.to;
    if (from === 'gemini') return {
      v: 'ad',
      t: L
        ? 'Muse\'s second angle does not sell today, but the first one works as the opening line. Keep the ideas, change the order: test the wording before the product.'
        : f('뮤즈 아이디어 중 2번은 "{T}"에서 바로 못 팝니다. 대신 1번을 첫 문장에 쓰면 클릭 실험이 됩니다. 아이디어는 남기고 순서만 바꾸죠.')
    };
    if (from === 'gpt') return {
      v: 'ch',
      t: L
        ? 'A comparison table does not make the decision — a deadline does. Three weeks, then compare with "' + D.metric[1] + '". Criteria first, table second.'
        : f('비교표만 만들면 결정이 안 됩니다. 마감이 필요해요. 3주 뒤 "') + D.metric[0] + '"로 비교하죠. 표보다 마감이 먼저입니다.'
    };
    if (from === 'claude') return {
      v: 'ch',
      t: L
        ? 'There is no stop condition in that schedule. Put a cost ceiling and a kill criterion in numbers before week one, or it is a calendar, not a plan.'
        : '그 일정에 중단 조건이 없습니다. 1주차 전에 비용 상한과 그만둘 기준을 숫자로 넣어야 합니다. 안 그러면 계획이 아니라 달력입니다.'
    };
    if (from === 'pickle') return {
      v: 'ch',
      t: L
        ? 'True, but followed literally nobody moves. Shrink the bar to something checkable today: "' + D.metric[1] + '".'
        : '지적은 맞는데 그대로 따르면 아무것도 못 합니다. 오늘 확인 가능한 것 하나로 줄이면 "' + D.metric[0] + '"면 됩니다.'
    };
    return {
      v: 'ad',
      t: L
        ? 'What is left is the safe version. Add one line you would brag about to today\'s task, and the same 30 minutes leaves something behind.'
        : '안전한 버전만 남았습니다. 오늘 할 일에 "한 줄로 자랑할 수 있는 것"을 하나 넣으면 같은 30분에 흔적이 남습니다.'
    };
  }

  function finalBlocks(seed, lang) {
    var L = lang === 'en' ? 1 : 0;
    var D = DOM[seed.cat], Tt = seed.topic;
    function f(x) { return fill(x, Tt); }
    return {
      line: f(D.line[L]),
      points: L ? [
        'The question is not whether, but "how much, by when" — put a number on both.',
        'Verify with one metric: ' + D.metric[1] + '.',
        'Agree before starting: if the metric misses, stop without a second review.'
      ] : [
        '쟁점은 "할까"가 아니라 "얼마로, 언제까지"입니다. 둘 다 숫자로 적으세요.',
        '검증은 지표 하나 — ' + D.metric[0] + '.',
        '시작 전에 정하기: 지표가 안 나오면 재검토 없이 중단.'
      ],
      checks: L ? [
        D.c1[1], D.c2[1],
        'Keep one metric: ' + D.metric[1],
        'Ask two people who are affected this week',
        'Set a review date three weeks out'
      ] : [
        D.c1[0], D.c2[0],
        '지표 하나 정하기 — ' + D.metric[0],
        '이번 주에 영향받는 사람 2명에게 묻기',
        '3주 뒤 재확인 날짜 잡기'
      ]
    };
  }

  function buildDemo(seed) {
    var out = { cards: {}, cros: [], final: { ko: null, en: null } };
    AGENTS.forEach(function (a) {
      out.cards[a.id] = { ko: r1Blocks(a.id, seed, 'ko'), en: r1Blocks(a.id, seed, 'en') };
    });
    PAIRS.forEach(function (p) {
      out.cros.push({ from: p.from, to: p.to, ko: crossBlocks(p, seed, 'ko'), en: crossBlocks(p, seed, 'en') });
    });
    out.final = { ko: finalBlocks(seed, 'ko'), en: finalBlocks(seed, 'en') };
    return out;
  }

  /* ================== 실제 API (BYOK) ================== */
  function langName() { return S.lang === 'en' ? 'English' : 'Korean'; }

  function apiErr(res, data) {
    var msg = '';
    try {
      msg = (data && data.error && (data.error.message || data.error.status)) || (data && data.message) || '';
    } catch (e) { }
    var err = new Error(msg || ('HTTP ' + res.status));
    err.status = res.status;
    return err;
  }
  function modelMissing(err) {
    var m = String(err && err.message || '').toLowerCase();
    return err && (err.status === 404 || m.indexOf('model') >= 0 && (m.indexOf('not found') >= 0 || m.indexOf('does not exist') >= 0 || m.indexOf('unsupported') >= 0 || m.indexOf('invalid') >= 0));
  }

  function callGemini(model, key, sys, user, maxTok) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.75, maxOutputTokens: maxTok }
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw apiErr(r, d);
        var c = (d.candidates && d.candidates[0]) || {};
       var parts = (c.content && c.content.parts) || [];
        var txt = parts.map(function (p) { return p.text || ''; }).join('').trim();
        if (!txt) throw new Error((d.promptFeedback && d.promptFeedback.blockReason) || 'empty');
        return txt;
      });
    });
  }

  function callOpenAI(model, key, sys, user, maxTok) {
    return fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'system', content: sys }, { role: 'user', content: user }],
        max_tokens: maxTok,
        temperature: 0.75
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw apiErr(r, d);
        var txt = (((d.choices || [])[0] || {}).message || {}).content || '';
        if (!String(txt).trim()) throw new Error('empty');
        return String(txt).trim();
      });
    });
  }

  function callAnthropic(model, key, sys, user, maxTok) {
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: maxTok,
        system: sys,
        messages: [{ role: 'user', content: user }]
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw apiErr(r, d);
        var arr = d.content || [];
        var txt = arr.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('').trim();
        if (!txt) throw new Error('empty');
        return txt;
      });
    });
  }

  function callProvider(p, sys, user, maxTok, i) {
    var list = MODELS[p] || [];
    var key = S.keys[p === 'openai' ? 'openai' : p] || '';
    i = i || 0;
    if (!key) return Promise.reject(new Error('nokey'));
    var model = list[i];
    var fn = p === 'gemini' ? callGemini : (p === 'openai' ? callOpenAI : callAnthropic);
    return fn(model, key, sys, user, maxTok).catch(function (err) {
      if (modelMissing(err) && list[i + 1]) return callProvider(p, sys, user, maxTok, i + 1);
      throw err;
    });
  }

  function routeFor(id) {
    if (id === 'gemini' && S.keys.gemini) return { p: 'gemini' };
    if (id === 'gpt' && S.keys.openai) return { p: 'openai' };
    if (id === 'claude' && S.keys.anthropic) return { p: 'anthropic' };
    if (id === 'pickle') {
      if (S.keys.openai) return { p: 'openai', sub: true };
      if (S.keys.gemini) return { p: 'gemini', sub: true };
      if (S.keys.anthropic) return { p: 'anthropic', sub: true };
    }
    if (id === 'muse') {
      if (S.keys.gemini) return { p: 'gemini', sub: true };
      if (S.keys.openai) return { p: 'openai', sub: true };
      if (S.keys.anthropic) return { p: 'anthropic', sub: true };
    }
    return null;
  }
  function anyKey() { return !!(S.keys.gemini || S.keys.openai || S.keys.anthropic); }

  function sysFor(a) {
    var base = a.sys[S.lang] + ' Reply in ' + langName() + '.';
    if (S.pro && S.custom) base += ' House style (follow strictly): ' + S.custom;
    return base;
  }

  function liveR1(a) {
    var r = routeFor(a.id);
    var th = S.thread;
    if (!r) {
      th.live.cards[a.id] = { err: t('errKey') };
      updateCard(a.id);
      return Promise.resolve();
    }
    var user = 'Question: ' + th.q;
    return callProvider(r.p, sysFor(a), user, 320).then(function (txt) {
      th.live.cards[a.id] = { text: cleanText(txt), lang: S.lang, via: r.sub ? r.p : null };
      updateCard(a.id);
    }).catch(function (err) {
      th.live.cards[a.id] = { err: msgFor(err) };
      updateCard(a.id);
    });
  }

  function liveR2(pair) {
    var a = AG[pair.from], peer = AG[pair.to];
    var r = routeFor(a.id);
    var th = S.thread;
    var peerText = (th.live.cards[pair.to] && th.live.cards[pair.to].text) || '';
    if (!r || !peerText) {
      th.live.cros.push({ from: pair.from, to: pair.to, err: peerText ? t('errKey') : '' , v: 'ad' });
      updateCross();
      return Promise.resolve();
    }
    var user = 'Question: ' + th.q + '\n\n' + peer.name.en + ' (' + peer.role.en + ') answered:\n"""' + peerText.slice(0, 700) + '"""\n\n' +
      'Review it as ' + a.name.en + ' (' + a.role.en + '). Start with the single word PUSHBACK or ADD, then give exactly two short points: where it is wrong or incomplete, and what you would add. Max 55 words.';
    return callProvider(r.p, 'Reply in ' + langName() + '.', user, 220).then(function (txt) {
      var out = cleanText(txt);
      var v = /^\s*(pushback|반박|반대)/i.test(out) ? 'ch' : 'ad';
      out = out.replace(/^\s*(pushback|add|반박|보완|반대)\s*[:.\-—]?\s*/i, '');
      th.live.cros.push({ from: pair.from, to: pair.to, text: out, lang: S.lang, v: v });
      updateCross();
    }).catch(function (err) {
      th.live.cros.push({ from: pair.from, to: pair.to, err: msgFor(err), v: 'ad' });
      updateCross();
    });
  }

  function liveFinal() {
    var th = S.thread;
    var answers = AGENTS.map(function (a) {
      var c = th.live.cards[a.id];
      return '- ' + a.name.en + ' (' + a.role.en + '): ' + ((c && c.text) || c && c.err || 'n/a');
    }).join('\n');
    var reviews = th.live.cros.map(function (c) {
      return '- ' + AG[c.from].name.en + ' → ' + AG[c.to].name.en + ': ' + (c.text || c.err || '');
    }).join('\n');
    var user = 'Question: ' + th.q + '\n\nRound 1 answers:\n' + answers + '\n\nRound 2 cross-reviews:\n' + reviews +
      '\n\nAs the chair, merge this into one decision. Reply ONLY with JSON: {"line":"one sentence consensus","points":["3 key points"],"checks":["5 concrete checklist items"]} in ' + langName() + '. line max 30 words, each point and check under 18 words.';
    var r = routeFor('gpt') || routeFor('gemini') || routeFor('claude');
    if (!r) return Promise.resolve();
    return callProvider(r.p, 'You chair a five-AI council. Output strict JSON only.', user, 700).then(function (txt) {
      var obj = parseJson(txt);
      if (!obj) throw new Error('bad-json');
      th.live.final = {
        lang: S.lang,
        line: String(obj.line || '').trim() || th.q,
        points: (obj.points || []).slice(0, 4).map(String),
        checks: (obj.checks || []).slice(0, 6).map(String)
      };
      th.stage = 3;
      renderFinal();
    }).catch(function () {
      var first = '';
      for (var i = 0; i < AGENTS.length; i++) {
        var c = th.live.cards[AGENTS[i].id];
        if (c && c.text) { first = c.text; break; }
      }
      th.live.final = {
        lang: S.lang,
        line: cleanText(first).split(/[.\n]/)[0].slice(0, 160),
        points: [t('r2sub')],
        checks: S.lang === 'en'
          ? ['Write the decision and its deadline', 'Pick one metric', 'Ask two affected people', 'Set a review date', 'Stop if the metric misses']
          : ['결정과 마감을 한 줄로 적기', '지표 하나 정하기', '영향받는 사람 2명에게 묻기', '재확인 날짜 잡기', '지표가 안 나오면 중단']
      };
      th.stage = 3;
      renderFinal();
    });
  }
  function parseJson(txt) {
    var s = String(txt).replace(/```json/gi, '```');
    s = s.replace(/```/g, '');
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
  }
  function cleanText(txt) {
    return String(txt).replace(/\r/g, '').replace(/^#{1,6}\s*/gm, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/^\s*[-*]\s+/gm, '· ').trim();
  }
  function msgFor(err) {
    var m = String(err && err.message || '');
    if (m === 'nokey') return t('errKey');
    if (m === 'empty') return t('errNet');
    if (/failed to fetch|networkerror|load failed/i.test(m)) return t('errNet');
    return m ? t('errModel') + ' ' + m.slice(0, 120) : t('errNet');
  }

  /* ================== 렌더 ================== */
  function applyI18n() {
    document.documentElement.lang = S.lang;
    document.body.lang = S.lang;
    var d = T[S.lang];
    $('#brandTitle').innerHTML = d.brandTitle;
    $('#brandSub').textContent = d.brandSub;
    $('#eyebrowTxt').textContent = d.eyebrow;
    $('#heroTitle').innerHTML = d.heroTitle;
    $('#heroLede').textContent = d.heroLede;
    $('#q').placeholder = d.qPh;
    var lab = document.querySelector('label[for="q"]');
    if (lab) lab.textContent = d.qAria;
    var sb = document.getElementById('sendBtn');
    if (sb) sb.setAttribute('aria-label', d.send);
    var rs = document.getElementById('roster');
    if (rs) rs.setAttribute('aria-label', d.rosterAria);
    document.title = S.lang === 'en' ? 'AI Council 5 — Gemini · GPT · Claude · Pickle · Muse cross-check room' : 'AI 협의회 5 — 제미나이·GPT·클로드·피클·뮤즈 교차 검증 단톡방';
    $('#q2').placeholder = d.q2Ph;
    $('#startTxt').textContent = d.start;
    $('#finePrint').innerHTML = S.pro ? (d.finePro || d.fine) : d.fine;
    $('#how1').textContent = d.how1;
    $('#how2').textContent = d.how2;
    $('#how3').textContent = d.how3;
    $('#houseT1').textContent = d.houseT;
    $('#houseT2').textContent = d.houseT2;
    $('#houseB1').textContent = d.houseB;
    $('#houseB2').textContent = d.houseB2;
    $('#sheetTitle').textContent = d.sheetTitle;
    $('#sheetSub').textContent = d.sheetSub;
    $('#lMode').textContent = d.modeLabel;
    $('#modeDemo').textContent = d.modeDemo;
    $('#modeLive').textContent = d.modeLive;
    $('#lKeys').textContent = d.keysLabel;
    $('#keyNote').innerHTML = d.keyNote;
    $('#lPro').textContent = d.proLabel;
    $('#priceNote').textContent = d.priceNote;
    $('#priceVal').textContent = d.priceLabel;
    var buyBtn = $('#buyBtn');
    if (buyBtn) {
      var url = (S.lang === 'en' ? BUY.en : BUY.ko);
      buyBtn.textContent = d.buy;
      if (url) { buyBtn.href = url; buyBtn.hidden = false; buyBtn.removeAttribute('aria-disabled'); }
      else { buyBtn.hidden = true; }
    }
    $('#permList').innerHTML = d.perms.map(function (x) { return '<li><u>✓</u><span>' + esc(x) + '</span></li>'; }).join('');
    $('#licInp').placeholder = d.licPh;
    $('#licBtn').textContent = d.licBtn;
    $('#lCustom').innerHTML = esc(d.customLabel) + ' <span class="badge">PRO</span>';
    $('#customTa').placeholder = d.customPh;
    $('#saveCustom').textContent = d.save;
    $('#resetAll').textContent = d.reset;
    $('#lExport').innerHTML = esc(d.exportLabel) + ' <span class="badge">PRO</span>';
    $('#expMd').textContent = d.tMd;
    $('#expTxt').textContent = d.tCopy;
    $('#expNote').textContent = S.pro ? d.expNote : d.expLocked;
    $('#gateTitle').textContent = d.gateTitle;
    $('#gateBody').textContent = d.gateBody;
    $('#gateSkip').textContent = d.gateSkip;
    if (!gateRunning) $('#gateDone').textContent = d.gateDone;
    renderModeNote();
  }

  function renderRoster() {
    $('#roster').innerHTML = AGENTS.map(function (a) {
      return '<span class="who"><u style="background:' + a.color + '">' + a.av + '</u>' + esc(a.name[S.lang]) +
        ' <span style="color:#6f7889">·</span> ' + esc(a.role[S.lang]) + '</span>';
    }).join('');
  }

  function EXAMPLES() {
    return S.lang === 'en' ? [
      'Should I switch jobs or stay? 3 years in, 20% pay gap.',
      'I have $400 a month to start a side business. Where do I start?',
      'Plan a 3-day Jeju trip on a $500 budget.',
      'Validate my app idea: matching dog owners for walks.'
    ] : [
      '이직할까, 남을까? 3년차, 연봉 차이 20%.',
      '월 50만원으로 부업 시작하려는데 뭐부터?',
      '제주 2박 3일, 60만원 예산으로 일정 짜줘.',
      '앱 아이디어 검증: 반려견 산책 매칭 서비스.'
    ];
  }
  function renderChips() {
    $('#chips').innerHTML = EXAMPLES().map(function (q) {
      return '<button type="button" data-ex="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
  }

  function renderModeNote() {
    $('#modeNote').textContent = S.mode === 'live' ? T[S.lang].modeNoteLive : T[S.lang].modeNoteDemo;
    $$('#modeSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === S.mode); });
    var pill = $('#modePill'), txt = $('#modePillTxt');
    if (S.mode === 'live' && anyKey()) {
      pill.classList.add('live'); txt.textContent = T[S.lang].livePill;
    } else {
      pill.classList.remove('live');
      txt.textContent = S.mode === 'live' ? (S.lang === 'en' ? 'LIVE · no key yet' : 'LIVE · 키 없음') : T[S.lang].demoPill;
    }
    ['gemini', 'openai', 'anthropic'].forEach(function (k) {
      var el2 = $('#s' + k.charAt(0).toUpperCase() + k.slice(1));
      if (!el2) return;
      var has = !!S.keys[k];
      el2.textContent = has ? (S.lang === 'en' ? 'saved' : '저장됨') : '—';
      el2.className = 'st ' + (has ? 'ok' : 'no');
    });
  }

  function renderUsage() {
    var d = T[S.lang];
    if (S.pro) {
      $('#usageTxt').innerHTML = d.usagePro;
      $('#unlockBtn').hidden = true;
    } else {
      $('#usageTxt').innerHTML = d.usage(remaining());
      var maxed = S.usage.bonus >= BONUS_CAP;
      $('#unlockBtn').hidden = false;
      $('#unlockBtn').textContent = maxed ? d.unlockMax : d.unlock;
      $('#unlockBtn').disabled = maxed;
      $('#unlockBtn').style.opacity = maxed ? .45 : 1;
    }
    $('#proBtn').classList.toggle('off', !S.pro);
    $('#proBtnTxt').textContent = S.pro ? '👑 Pro' : 'Pro';
    document.body.classList.toggle('pro', !!S.pro);
  }

  function tagHTML(a) {
    if (!S.thread) return '';
    if (S.thread.mode === 'demo') return '<span class="tag demo">' + T[S.lang].demoTag + '</span>';
    var c = S.thread.live && S.thread.live.cards[a.id];
    if (c && c.via) return '<span class="tag">' + esc((MODELS[c.via] || [''])[0]) + ' · ' + T[S.lang].via + '</span>';
    return '<span class="tag">' + esc(a.model[S.lang]) + '</span>';
  }

  function blocksHTML(blocks) {
    if (!blocks) return '';
    return blocks.map(function (b) {
      if (b.k === 'li') return '<div class="li">' + (b.n ? '<u>' + esc(b.n) + '</u>' : '') + '<span>' + esc(b.t) + '</span></div>';
      if (b.k === 'qt') return '<div class="qt">' + esc(b.t) + '</div>';
      return '<p>' + esc(b.t) + '</p>';
    }).join('');
  }

  function cardHTML(a, inner, extraClass) {
    return '<article class="card ' + (extraClass || '') + '" id="card-' + a.id + '" style="--c:' + a.color + '">' +
      '<div class="ch"><div class="av">' + a.av + '</div><div style="min-width:0">' +
      '<div class="nm">' + esc(a.name[S.lang]) + '</div>' +
      '<div class="rl">' + esc(a.role[S.lang]) + '</div></div>' + tagHTML(a) + '</div>' +
      '<div class="cb">' + inner + '</div></article>';
  }
  function typingHTML() {
    return '<div class="typing" aria-label="' + esc(T[S.lang].thinking) + '"><i></i><i></i><i></i></div>';
  }

  function cardBody(id) {
    var th = S.thread;
    if (th.mode === 'demo') {
      var c = th.demo && th.demo.cards[id];
      if (!c) return typingHTML();
      return blocksHTML(c[S.lang] || c.ko);
    }
    var lc = th.live && th.live.cards[id];
    if (!lc) return typingHTML();
    if (lc.err) return '<p style="color:#c9a08a;font-size:12.5px">' + esc(lc.err) + '</p>';
    var note = lc.lang && lc.lang !== S.lang ? '<p style="font-size:10px;color:#6f7889;margin-bottom:6px">' + (lc.lang === 'en' ? 'EN' : 'KO') + (S.lang === 'en' ? ' original' : ' 원문') + '</p>' : '';
    return note + blocksHTML([{ k: 'p', t: lc.text }]);
  }
  function crossBody(c) {
    var th = S.thread;
    var v = c.v || 'ad';
    if (th.mode === 'demo') {
      var d = c[S.lang] || c.ko;
      return '<p>' + esc(d.t) + '</p>';
    }
    if (c.err) return '<p style="color:#c9a08a">' + esc(c.err) + '</p>';
    return (c.lang && c.lang !== S.lang ? '<p style="font-size:10px;color:#6f7889;margin-bottom:4px">' + (c.lang === 'en' ? 'EN' : 'KO') + (S.lang === 'en' ? ' original' : ' 원문') + '</p>' : '') + '<p>' + esc(c.text) + '</p>';
  }

  function renderThread(full) {
    var th = S.thread;
    if (!th) {
      $('#thread').hidden = true;
      $('#thread').innerHTML = '';
      $('#intro').hidden = false;
      $('#composer').hidden = true;
      return;
    }
    $('#intro').hidden = true;
    $('#thread').hidden = false;
    $('#composer').hidden = false;
    var d = T[S.lang];
    var html = '';
    html += '<div class="q"><span class="av">' + (S.lang === 'en' ? 'Me' : '나') + '</span><p>' + esc(th.q) + '</p></div>';
    html += '<div class="rhead"><b>1</b><span>' + esc(d.r1) + '</span><em>' + esc(d.r1sub) + '</em></div>';
    AGENTS.forEach(function (a) { html += cardHTML(a, cardBody(a.id)); });
    html += '<div id="r2zone"></div><div id="finalzone"></div><div id="toolzone"></div>';
    $('#thread').innerHTML = html;
    renderRound2();
    renderFinal();
    renderTools();
  }

  function renderRound2() {
    var zone = $('#r2zone');
    if (!zone || !S.thread) return;
    var th = S.thread;
    var d = T[S.lang];
    if (th.stage < 1) { zone.innerHTML = ''; return; }
    var html = '<div class="rhead"><b>2</b><span>' + esc(d.r2) + '</span><em>' + esc(d.r2sub) + '</em></div><div class="cros" id="cros">';
    var shown = th.mode === 'demo' ? (th.crosShown || 0) : PAIRS.length;
    PAIRS.forEach(function (p, i) {
      if (th.mode === 'demo' && i > shown) return;
      var c = null;
      if (th.mode === 'demo') {
        c = i < shown && th.demo ? th.demo.cros.filter(function (x) { return x.from === p.from; })[0] : null;
      } else {
        c = (th.live.cros || []).filter(function (x) { return x.from === p.from; })[0];
      }
      html += crossHTML(p, c);
    });
    html += '</div>';
    zone.innerHTML = html;
  }
  function crossHTML(p, c) {
    var a = AG[p.from], b = AG[p.to], d = T[S.lang];
    if (!c) {
      return '<article class="x" id="cross-' + p.from + '" style="--c:' + a.color + '"><div class="xh"><u>' + a.av + '</u>' + esc(a.name[S.lang]) +
        '<span class="arw">→</span><span class="tn">' + esc(b.name[S.lang]) + '</span></div>' + typingHTML() + '</article>';
    }
    var v = c.v || (c[S.lang] && c[S.lang].v) || (c.ko && c.ko.v) || 'ad';
    var body = S.thread.mode === 'demo' ? '<p>' + esc((c[S.lang] || c.ko).t) + '</p>' : crossBody(c);
    return '<article class="x" id="cross-' + p.from + '" style="--c:' + a.color + '"><div class="xh"><u>' + a.av + '</u>' + esc(a.name[S.lang]) +
      '<span class="arw">→</span><span class="tn">' + esc(b.name[S.lang]) + '</span>' +
      '<span class="v ' + v + '">' + esc(v === 'ch' ? d.verdictCh : d.verdictAd) + '</span></div>' + body + '</article>';
  }
  function updateCross() {
    if (!S.thread) return;
    PAIRS.forEach(function (p) {
      var node = $('#cross-' + p.from);
      if (!node) return;
      var c = S.thread.mode === 'demo'
        ? (S.thread.demo && S.thread.demo.cros.filter(function (x) { return x.from === p.from; })[0])
        : (S.thread.live.cros || []).filter(function (x) { return x.from === p.from; })[0];
      var tmp = document.createElement('div');
      tmp.innerHTML = crossHTML(p, c);
      node.replaceWith(tmp.firstChild);
    });
  }

  function finalData() {
    var th = S.thread;
    if (!th) return null;
    if (th.mode === 'demo') {
      if (!th.finalReady) return null;
      return th.demo && th.demo.final ? (th.demo.final[S.lang] || th.demo.final.ko) : null;
    }
    if (th.live.final) return th.live.final;
    return null;
  }
  function renderFinal() {
    var zone = $('#finalzone');
    if (!zone || !S.thread) return;
    var th = S.thread, d = T[S.lang];
    if (th.stage < 2) { zone.innerHTML = ''; return; }
    var f = finalData();
    if (!f) {
      zone.innerHTML = '<div class="rhead"><b>3</b><span>' + esc(d.finalLabel) + '</span><em>' + esc(d.stage3) + '…</em></div>' +
        '<div class="final"><div class="fh"><u>✦</u>' + esc(d.finalLabel) + '</div>' + typingHTML() + '</div>';
      return;
    }
    var ticks = th.checks || [];
    var langNote = (S.thread.mode === 'live' && f.lang && f.lang !== S.lang)
      ? '<div style="font-size:10px;color:#6f7889;margin-bottom:6px">' + (f.lang === 'en' ? 'EN' : 'KO') + (S.lang === 'en' ? ' original' : ' 원문') + '</div>' : '';
    zone.innerHTML = '<div class="rhead"><b>3</b><span>' + esc(d.finalLabel) + '</span><em>' + esc(d.agreed) + '</em></div>' +
      '<div class="final">' + langNote +
      '<div class="fh"><u>✦</u>' + esc(d.finalLabel) + '</div>' +
      '<p class="fl">' + esc(f.line) + '</p>' +
      (f.points && f.points.length ? '<ol class="pts">' + f.points.map(function (p, i) {
        return '<li><u>0' + (i + 1) + '</u><span>' + esc(p) + '</span></li>';
      }).join('') + '</ol>' : '') +
      '<div class="cl">' + esc(d.checksLabel) + '</div>' +
      (f.checks || []).map(function (c, i) {
        return '<label class="ck"><input type="checkbox" data-ck="' + i + '"' + (ticks[i] ? ' checked' : '') + '><span>' + esc(c) + '</span></label>';
      }).join('') +
      '<div class="fmeta"><span>' + AGENTS.length + ' AI · 2 rounds</span><span class="sp">' + (S.thread.mode === 'demo' ? T[S.lang].demoTag : 'LIVE') + '</span></div>' +
      '</div>';
  }

  function renderTools() {
    var zone = $('#toolzone');
    if (!zone || !S.thread) return;
    var d = T[S.lang];
    if (S.thread.stage < 2) { zone.innerHTML = ''; return; }
    zone.innerHTML = '<div class="tools">' +
      '<button id="tNew">＋ ' + esc(d.tNew) + '</button>' +
      '<button class="' + (S.pro ? '' : 'lock') + '" id="tMd">' + esc(d.tMd) + '</button>' +
      '<button class="' + (S.pro ? '' : 'lock') + '" id="tCopy">' + esc(d.tCopy) + '</button>' +
      '</div>';
  }

  function updateCard(id) {
    var node = $('#card-' + id);
    if (!node) return;
    var cb = node.querySelector('.cb');
    if (cb) cb.innerHTML = cardBody(id);
    node.classList.add('card');
    if (stickToBottom) scrollToEnd();
  }

  /* ================== 실행 ================== */
  var stickToBottom = true;
  function nearBottom() {
    return (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 260);
  }
  function scrollToEnd() {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  }

  function startThread(q) {
    q = String(q || '').trim();
    if (q.length < 2) { flashNeed(); return; }
    if (S.busy) return;
    if (remaining() <= 0) { openGate(); return; }
    if (!S.pro) { S.usage.count += 1; save(); }

    var live = S.mode === 'live' && anyKey();
    S.thread = {
      q: q, lang: S.lang, mode: live ? 'live' : 'demo', ts: Date.now(),
      seed: seedFrom(q), stage: 0, checks: [],
      demo: null,
      live: live ? { cards: {}, cros: [], final: null } : null,
      note: (S.mode === 'live' && !anyKey()) ? (S.lang === 'en' ? 'No keys yet, running demo.' : '키가 없어 데모로 진행합니다.') : ''
    };
    S.busy = true;
    $('#q').value = '';
    syncStart();
    stickToBottom = true;
    renderThread();
    renderUsage();
    save();
    window.scrollTo({ top: 0, behavior: 'auto' });
    runThread();
  }

  function runThread() {
    var th = S.thread;

    function afterRound1() {
      th.stage = 1;
      th.crosShown = 0;
      renderRound2(); save();
      if (stickToBottom) scrollToEnd();

      if (th.mode === 'demo') {
        var i = 0;
        (function stepCross() {
          if (i >= PAIRS.length) { setTimeout(afterRound2, 320); return; }
          i++;
          th.crosShown = i;
          renderRound2();
          if (stickToBottom) scrollToEnd();
          setTimeout(stepCross, 430);
        })();
      } else {
        Promise.all(PAIRS.map(liveR2)).then(function () { setTimeout(afterRound2, 220); });
      }
    }

    function afterRound2() {
      th.stage = 2;
      if (th.mode === 'demo') th.finalReady = false;
      renderFinal(); renderTools(); save();
      if (stickToBottom) scrollToEnd();
      if (th.mode === 'demo') {
        setTimeout(function () {
          th.finalReady = true;
          th.stage = 3;
          renderFinal(); save();
          S.busy = false; syncStart(); renderUsage();
        }, 780);
      } else {
        liveFinal().then(function () {
          th.stage = 3;
          renderFinal(); save();
          S.busy = false; syncStart(); renderUsage();
        });
      }
    }

    if (th.mode === 'demo') {
      th.demo = buildDemo(th.seed);
      th.crosShown = 0;
      var i = 0;
      (function step() {
        if (i >= AGENTS.length) { setTimeout(afterRound1, 300); return; }
        var a = AGENTS[i++];
        setTimeout(function () {
          updateCard(a.id);
          if (stickToBottom) scrollToEnd();
          step();
        }, i === 1 ? 380 : 520);
      })();
    } else {
      AGENTS.forEach(function (a) { liveR1(a); });
      var poll = setInterval(function () {
        var n = 0;
        AGENTS.forEach(function (a) { if (th.live.cards[a.id]) n++; });
        if (n >= AGENTS.length) { clearInterval(poll); afterRound1(); }
      }, 220);
    }
  }

  function syncStart() {
    var v = $('#q').value.trim();
    $('#startBtn').disabled = !v || S.busy;
    $('#sendBtn').disabled = !$('#q2').value.trim() || S.busy;
    $('#startTxt').textContent = S.busy ? (T[S.lang].thinking + '…') : T[S.lang].start;
  }
  function flashNeed() {
    var q = $('#q');
    q.focus();
    q.style.transition = 'box-shadow .2s';
    q.parentNode.style.boxShadow = '0 0 0 1px rgba(255,178,122,.6)';
    setTimeout(function () { q.parentNode.style.boxShadow = ''; }, 900);
  }

  /* ================== Pro 라이선스 ================== */
  var B32 = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function fnv(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i) & 0xff;
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= h >>> 13;
    h = Math.imul(h, 2246822507) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }
  function b32(n) { return B32[Math.floor(n / 32) % 32] + B32[n % 32]; }
  function licNorm(raw) { return String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
  function licValid(raw) {
    var s = licNorm(raw);
    if (s.length !== 13 || s.slice(0, 3) !== 'AIC') return false;
    var body = s.slice(3, 11), chk = s.slice(11, 13);
    return b32(fnv(body + 'AIC5') % 1024) === chk;
  }
  function fmtLic(raw) {
    var s = licNorm(raw);
    if (s.length !== 13) return raw;
    return s.slice(0, 3) + '-' + s.slice(3, 7) + '-' + s.slice(7, 11) + '-' + s.slice(11, 13);
  }

  /* ================== 내보내기 ================== */
  function buildMd() {
    var th = S.thread;
    if (!th) return '';
    var d = T[S.lang];
    var out = [];
    out.push('# ' + d.brandTitle.replace(/<[^>]+>/g, '') + ' — ' + th.q);
    var dt = new Date(th.ts);
    out.push('_' + dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') + ' ' +
      String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0') + ' · ' + (th.mode === 'demo' ? 'DEMO' : 'LIVE') + '_');
    out.push('');
    out.push('## ' + d.r1);
    AGENTS.forEach(function (a) {
      var body = '';
      if (th.mode === 'demo') {
        var c = th.demo && th.demo.cards[a.id];
        body = c ? (c[S.lang] || c.ko).map(function (b) { return (b.k === 'li' ? '- ' : '') + b.t; }).join('\n') : '';
      } else {
        var lc = th.live.cards[a.id];
        body = lc && (lc.text || lc.err) || '';
      }
      out.push('### ' + a.name[S.lang] + ' · ' + a.role[S.lang]);
      out.push(body);
      out.push('');
    });
    out.push('## ' + d.r2);
    PAIRS.forEach(function (p) {
      var c, txt;
      if (th.mode === 'demo') {
        c = th.demo && th.demo.cros.filter(function (x) { return x.from === p.from; })[0];
        txt = c ? (c[S.lang] || c.ko).t : '';
      } else {
        c = (th.live.cros || []).filter(function (x) { return x.from === p.from; })[0];
        txt = c && (c.text || c.err) || '';
      }
      var vv = c ? (c.v || (c[S.lang] && c[S.lang].v) || (c.ko && c.ko.v)) : 'ad';
      if (txt) out.push('- **' + AG[p.from].name[S.lang] + ' → ' + AG[p.to].name[S.lang] + '** (' + ((vv === 'ch') ? d.verdictCh : d.verdictAd) + '): ' + txt);
    });
    var f = finalData();
    if (f) {
      out.push('');
      out.push('## ' + d.finalLabel);
      out.push('**' + f.line + '**');
      (f.points || []).forEach(function (p, i) { out.push((i + 1) + '. ' + p); });
      out.push('');
      out.push('### ' + d.checksLabel);
      (f.checks || []).forEach(function (c, i) {
        out.push('- [' + ((th.checks || [])[i] ? 'x' : ' ') + '] ' + c);
      });
    }
    out.push('');
    out.push('— wodyd664.github.io/ai-council/');
    return out.join('\n');
  }
  function download(name, text) {
    try {
      var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    } catch (e) { }
  }
  function copyText(text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = T[S.lang].copied;
      setTimeout(function () { btn.textContent = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { }
    ta.remove();
  }

  /* ================== 시트 · 게이트 ================== */
  function openSheet() {
    $('#sheet').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#licNote').textContent = S.pro ? T[S.lang].licNotePro : T[S.lang].licNote;
    if (S.pro) { $('#licInp').value = fmtLic(S.lic); }
    $('#customTa').value = S.custom;
    renderModeNote();
  }
  function closeSheet() {
    $('#sheet').hidden = true;
    document.body.style.overflow = '';
  }

  var gateRunning = false, gateTimer = null;
  function openGate() {
    if (S.pro) return;
    $('#gate').hidden = false;
    document.body.style.overflow = 'hidden';
    startGate();
  }
  function closeGate() {
    $('#gate').hidden = true;
    document.body.style.overflow = '';
    if (gateTimer) { clearInterval(gateTimer); gateTimer = null; }
    gateRunning = false;
  }
  function startGate() {
    var left = 20;
    gateRunning = true;
    var fg = $('#ringFg'), num = $('#gateNum'), btn = $('#gateDone');
    var C = 2 * Math.PI * 40;
    fg.setAttribute('stroke-dasharray', C.toFixed(1));
    fg.setAttribute('stroke-dashoffset', '0');
    num.textContent = left;
    btn.disabled = true;
    btn.textContent = T[S.lang].gateWait;
    if (gateTimer) clearInterval(gateTimer);
    gateTimer = setInterval(function () {
      left -= 1;
      num.textContent = Math.max(0, left);
      fg.setAttribute('stroke-dashoffset', (C * (1 - Math.max(0, left) / 20)).toFixed(1));
      if (left <= 0) {
        clearInterval(gateTimer); gateTimer = null; gateRunning = false;
        num.textContent = '＋2';
        btn.disabled = false;
        btn.textContent = T[S.lang].gateDone;
        grantBonus();
      }
    }, 1000);
  }
  function grantBonus() {
    if (S.pro) return;
    S.usage.bonus = Math.min(BONUS_CAP, S.usage.bonus + BONUS_PER_GATE);
    save(); renderUsage();
    setTimeout(closeGate, 900);
  }

  /* ================== 광고 ================== */
  function initAds() {
    $$('.adbar').forEach(function (bar) {
      var ins = bar.querySelector('ins.adsbygoogle');
      var house = bar.querySelector('.house');
      var slot = ins && ins.getAttribute('data-ad-slot');
      if (!slot) {
        if (ins) ins.remove();
        var box = bar.querySelector('.slot');
        if (box) box.remove();
        if (house) house.hidden = false;
      } else {
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { }
      }
    });
    if (!S.pro) document.body.classList.remove('pro');
  }

  /* ================== 이벤트 ================== */
  function setLang(lang) {
    if (lang === S.lang) return;
    S.lang = lang;
    save();
    try {
      var u = new URL(location.href);
      u.searchParams.set('lang', lang);
      history.replaceState(null, '', u.toString());
    } catch (e) { }
    applyI18n();
    renderRoster(); renderChips(); renderUsage(); renderThread(); syncStart();
    $$('#langSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lang') === lang); });
    syncStart();
  }

  function attach() {
    $$('#langSeg button').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
    $('#q').addEventListener('input', syncStart);
    $('#q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); startThread($('#q').value); }
    });
    $('#startBtn').addEventListener('click', function () { startThread($('#q').value); });
    $('#q2').addEventListener('input', syncStart);
    $('#q2').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); startThread($('#q2').value); $('#q2').value = ''; }
    });
    $('#sendBtn').addEventListener('click', function () { startThread($('#q2').value); $('#q2').value = ''; });
    $('#chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-ex]');
      if (!b) return;
      $('#q').value = b.getAttribute('data-ex');
      syncStart(); $('#q').focus();
    });
    $('#proBtn').addEventListener('click', openSheet);
    $('#sheet').addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) closeSheet();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeSheet(); closeGate(); }
    });
    $$('#modeSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        S.mode = b.getAttribute('data-mode');
        save(); renderModeNote();
        if (S.mode === 'live' && !anyKey()) $('#kGemini').focus();
      });
    });
    [['kGemini', 'gemini'], ['kOpenai', 'openai'], ['kAnthropic', 'anthropic']].forEach(function (p) {
      var inp = $('#' + p[0]);
      inp.addEventListener('input', function () {
        S.keys[p[1]] = inp.value.trim();
        save(); renderModeNote();
      });
    });
    $('#licBtn').addEventListener('click', function () {
      var v = $('#licInp').value;
      if (licValid(v)) {
        S.pro = true; S.lic = licNorm(v); save();
        $('#licInp').value = fmtLic(v);
        $('#licNote').textContent = T[S.lang].licNotePro;
        renderUsage(); applyI18n(); renderTools(); closeSheet();
      } else {
        $('#licNote').textContent = T[S.lang].licBad;
        $('#licNote').style.color = '#e0a48c';
      }
    });
    $('#saveCustom').addEventListener('click', function () {
      if (!S.pro) { $('#licInp').focus(); return; }
      S.custom = $('#customTa').value.trim(); save();
      var b = $('#saveCustom'), o = b.textContent;
      b.textContent = T[S.lang].save + ' ✓';
      setTimeout(function () { b.textContent = o; }, 1200);
    });
    $('#resetAll').addEventListener('click', function () {
      try { localStorage.removeItem(LS); } catch (e) { }
      location.href = location.pathname;
    });
    $('#expMd').addEventListener('click', function () {
      if (!S.pro) { $('#licInp').focus(); return; }
      if (!S.thread) return;
      download('ai-council-' + S.thread.ts + '.md', buildMd());
    });
    $('#expTxt').addEventListener('click', function () {
      if (!S.pro) { $('#licInp').focus(); return; }
      if (!S.thread) return;
      copyText(buildMd(), $('#expTxt'));
    });
    $('#unlockBtn').addEventListener('click', openGate);
    $('#gateSkip').addEventListener('click', closeGate);
    $('#gateDone').addEventListener('click', closeGate);
    $('#gate').addEventListener('click', function (e) { if (e.target.id === 'gate') closeGate(); });

    $('#thread').addEventListener('change', function (e) {
      var ck = e.target.closest('[data-ck]');
      if (!ck || !S.thread) return;
      S.thread.checks = S.thread.checks || [];
      S.thread.checks[Number(ck.getAttribute('data-ck'))] = ck.checked;
      save();
    });
    $('#thread').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'tNew') {
        S.thread = null; S.busy = false; save();
        renderThread(); renderUsage(); syncStart();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(function () { $('#q').focus(); }, 240);
      }
      if (b.id === 'tMd') {
        if (!S.pro) { openSheet(); return; }
        download('ai-council-' + S.thread.ts + '.md', buildMd());
      }
      if (b.id === 'tCopy') {
        if (!S.pro) { openSheet(); return; }
        copyText(buildMd(), b);
      }
    });
    window.addEventListener('scroll', function () { stickToBottom = nearBottom(); }, { passive: true });
  }

  /* ================== 시작 ================== */
  function init() {
    load();
    if (PRO_BUILD) {
      var us = document.getElementById('unlockSect');
      if (us) us.style.display = 'none';
    }
    applyI18n();
    $$('#langSeg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-lang') === S.lang); });
    renderRoster(); renderChips(); renderModeNote(); renderUsage();
    if (S.thread && S.thread.mode === 'demo' && S.thread.stage < 3 && S.thread.seed) {
      S.thread.demo = buildDemo(S.thread.seed);
      S.thread.stage = 3;
    }
    renderThread();
    syncStart();
    attach();
    initAds();
    if ('serviceWorker' in navigator) {
      try { navigator.serviceWorker.register('sw.js'); } catch (e) { }
    }
    if (S.mode === 'live' && !anyKey()) {
      // 조용히 데모로 시작
      S.mode = 'demo';
      renderModeNote();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
