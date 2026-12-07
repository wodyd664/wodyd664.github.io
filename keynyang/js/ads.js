/* 키냥 광고 어댑터
   웹(AdSense)과 앱(AdMob)을 같은 인터페이스로 부른다.
   앱으로 패키징할 때는 KeynyangAds.use(new KeynyangAds.AdMobProvider({...})) 한 줄만 바꾸면 된다.

   광고 단위 ID 넣는 곳:
     keynyang/index.html 에서 이 파일보다 먼저
     <script>window.KN_ADS_SLOTS = { top: '1234567890', bottom: '0987654321' };</script>
   를 두면 상·하단 배너가 실제 AdSense 광고로 채워진다.
   비어 있으면 자리만 조용히 숨긴다(빈 광고 상자로 화면을 어지럽히지 않는다). */
(function (global) {
  'use strict';

  var CONFIG = {
    client: 'ca-pub-4127134330704032',
    slots: global.KN_ADS_SLOTS || { top: '', bottom: '' },
    autoLoadScript: true,
    rewardedSeconds: 20
  };

  var scriptState = 0; // 0 대기, 1 로딩, 2 준비
  var scriptWaiters = [];

  function loadAdSense() {
    if (scriptState === 2) return Promise.resolve(true);
    if (scriptState === 1) return new Promise(function (res) { scriptWaiters.push(res); });
    if (!CONFIG.autoLoadScript || !CONFIG.client) return Promise.resolve(false);
    scriptState = 1;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CONFIG.client;
    s.onload = function () {
      scriptState = 2;
      scriptWaiters.splice(0).forEach(function (r) { r(true); });
    };
    s.onerror = function () {
      scriptState = 0;
      scriptWaiters.splice(0).forEach(function (r) { r(false); });
    };
    document.head.appendChild(s);
    return new Promise(function (res) { scriptWaiters.push(res); });
  }

  /* ── 웹: AdSense 배너 + 리워드(하우스 크리에이티브) ── */
  function WebAdProvider() { this.name = 'web'; }

  WebAdProvider.prototype.mountBanner = function (el, which) {
    if (!el) return;
    var slot = CONFIG.slots[which];
    if (global.KN_ADS_PREVIEW && !slot) {
      el.hidden = false;
      el.innerHTML = '<div class="ad-ph">광고 자리 · AdSense ' + (which === 'top' ? '상단' : '하단') + ' 배너</div>';
      return;
    }
    if (!slot) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + CONFIG.client +
      '" data-ad-slot="' + slot + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
    loadAdSense().then(function (ok) {
      if (!ok) return;
      try { (global.adsbygoogle = global.adsbygoogle || []).push({}); } catch (e) { /* 광고 미승인 시 조용히 */ }
    });
  };

  // 20초 리워드. 실제 광고 네트워크가 붙기 전에는 같은 자리에 안내 카드가 흐른다.
  WebAdProvider.prototype.showRewarded = function (o) {
    var host = o.container;
    var seconds = o.seconds || CONFIG.rewardedSeconds;
    return new Promise(function (resolve) {
      var left = seconds;
      var R = 42;
      var C = 2 * Math.PI * R;
      host.innerHTML =
        '<div class="m-watch">' +
          '<div class="m-ring">' +
            '<svg width="96" height="96" viewBox="0 0 96 96">' +
              '<circle class="bg" cx="48" cy="48" r="' + R + '"></circle>' +
              '<circle class="fg" cx="48" cy="48" r="' + R + '" stroke-dasharray="' + C + '" stroke-dashoffset="0"></circle>' +
            '</svg>' +
            '<b>' + left + '</b>' +
          '</div>' +
          '<p class="m-desc">광고를 끝까지 보면 <b>이 기기에 영구로</b> 열려요.</p>' +
          '<div class="m-house">' +
            '<div class="h-label">광고 자리 · 앱 출시 후 AdMob 리워드</div>' +
            '<p>' + (o.houseText || '창밖이 조용한 날엔 청축, 집중이 필요한 날엔 적축. 소리는 취향대로.') + '</p>' +
          '</div>' +
          '<p class="m-note">광고를 불러오지 못하면 20초 뒤 그냥 열립니다. 지금은 광고 수익 없이 쓰는 중이에요.</p>' +
        '</div>';

      var ring = host.querySelector('.fg');
      var num = host.querySelector('.m-ring b');
      var timer = setInterval(function () {
        left -= 1;
        if (num) num.textContent = left > 0 ? left : '0';
        if (ring) ring.setAttribute('stroke-dashoffset', String(C * (1 - left / seconds)));
        if (left <= 0) {
          clearInterval(timer);
          resolve(true);
        }
      }, 1000);
      host.__knStopReward = function () { clearInterval(timer); resolve(false); };
      if (o.onStart) o.onStart();
    });
  };

  /* ── 앱: AdMob (Capacitor) — 패키징 후 이 클래스로 교체 ──
     const { AdMob, RewardAdPluginEvents } = await import('@capacitor-community/admob');
     await AdMob.initialize();
     AdMob.showBanner({ adId: 'ca-app-pub-4127134330704032/xxxx', position: 'TOP_CENTER', ... })
     AdMob.prepareRewardVideoAd({ adId }); await AdMob.showRewardVideoAd();  */
  function AdMobProvider() { this.name = 'admob'; }
  AdMobProvider.prototype.mountBanner = function (el, which) {
    if (el) el.hidden = true; // 앱에서는 네이티브 배너가 화면 위에 그려진다
    if (this.onBanner) this.onBanner(which);
  };
  AdMobProvider.prototype.showRewarded = function (o) { return this.onRewarded(o); };

  var provider = new WebAdProvider();

  global.KeynyangAds = {
    config: CONFIG,
    WebAdProvider: WebAdProvider,
    AdMobProvider: AdMobProvider,
    use: function (p) { provider = p; },
    current: function () { return provider.name; },
    mountBanner: function (el, which) { return provider.mountBanner(el, which); },
    showRewarded: function (o) { return provider.showRewarded(o); },
    loadAdSense: loadAdSense
  };
})(window);
