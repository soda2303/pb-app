// 개인예산제 앱 도우미: ① [앱으로 설치] 안내 ② 인터넷 끊김 알림. 업무 화면 코드는 건드리지 않습니다.
(function () {
  if (window.__pbApp) return; window.__pbApp = true;

  // 앱 껍데기 저장(서비스 워커). 첫 화면을 거치지 않고 바로 들어와도 설치·끊김 화면이 동작하게 합니다.
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var inApp = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var KEY = 'pbInstallHide';

  var css = document.createElement('style');
  css.textContent =
    '.pb-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:99999;max-width:460px;margin:0 auto;' +
    'background:#0f2b57;color:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.3);' +
    'font:15px/1.5 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;display:flex;gap:12px;align-items:center}' +
    '.pb-bar img{width:40px;height:40px;border-radius:10px;flex:none;background:#fff}' +
    '.pb-bar .t{flex:1;min-width:0}.pb-bar b{display:block;font-size:16px}' +
    '.pb-bar button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 14px;cursor:pointer;flex:none;width:auto;display:inline-block;margin:0;box-shadow:none}' +
    '.pb-bar .go{background:#fff;color:#0f2b57}.pb-bar .x{background:transparent;color:#cbd5e1;padding:8px}' +
    '.pb-off{position:fixed;left:0;right:0;top:0;z-index:100000;background:#b42318;color:#fff;text-align:center;' +
    'padding:calc(10px + env(safe-area-inset-top)) 12px 10px;font:700 15px/1.4 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif}';
  document.head.appendChild(css);

  function ready(f) { if (document.body) f(); else document.addEventListener('DOMContentLoaded', f); }

  // ── ① 설치 안내 ─────────────────────────────
  var bar = null, deferred = null;
  function hidden() { var t = +localStorage.getItem(KEY) || 0; return Date.now() - t < 7 * 864e5; } // 닫으면 7일 동안 안 보임
  function close(remember) { if (bar) { bar.remove(); bar = null; } if (remember) try { localStorage.setItem(KEY, Date.now()); } catch (e) {} }
  function show(title, text, btnText, onGo) {
    if (standalone || hidden() || bar) return;
    ready(function () {
      bar = document.createElement('div');
      bar.className = 'pb-bar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', '앱 설치 안내');
      bar.innerHTML = '<img src="../icons/icon-192.png" alt=""><div class="t"><b></b><span></span></div>' +
        (btnText ? '<button class="go" type="button"></button>' : '') + '<button class="x" type="button" aria-label="닫기">✕</button>';
      bar.querySelector('b').textContent = title;
      bar.querySelector('span').textContent = text;
      if (btnText) { var g = bar.querySelector('.go'); g.textContent = btnText; g.onclick = onGo; }
      bar.querySelector('.x').onclick = function () { close(true); };
      document.body.appendChild(bar);
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {   // 갤럭시(크롬·삼성 인터넷): 버튼 한 번으로 설치
    e.preventDefault(); deferred = e;
    show('개인예산제 앱 설치', '휴대폰 홈 화면에 앱으로 설치해 바로 여세요.', '설치', function () {
      close(false);
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r.outcome !== 'accepted') close(true); deferred = null; });
    });
  });
  window.addEventListener('appinstalled', function () { close(true); });

  if (!standalone) {
    if (inApp) {
      show('다른 브라우저로 열어 주세요', isIOS ? '오른쪽 아래 … 또는 공유 → [Safari로 열기] 후 설치할 수 있어요.'
                                       : '오른쪽 아래 … → [다른 브라우저로 열기] 후 설치할 수 있어요.', '', null);
    } else if (isIOS) {
      show('아이폰에 앱 설치', '아래 공유 버튼(□↑) → [홈 화면에 추가] → [추가]를 누르세요.', '', null);
    } else if (isAndroid) {
      // 버튼 안내가 3초 안에 안 오면(이미 설치했거나 브라우저가 지원 안 함) 메뉴 안내
      setTimeout(function () {
        if (!deferred) show('개인예산제 앱 설치', '오른쪽 위 ⋮ → [앱 설치] 또는 [홈 화면에 추가]를 누르세요.', '', null);
      }, 3000);
    }
  }

  // ── ② 인터넷 끊김 알림 ──────────────────────
  var off = null;
  function net() {
    if (navigator.onLine) { if (off) { off.remove(); off = null; } return; }
    if (off) return;
    ready(function () {
      if (off || navigator.onLine) return;
      off = document.createElement('div'); off.className = 'pb-off'; off.setAttribute('role', 'alert');
      off.textContent = '인터넷 연결이 끊겼습니다. 연결되면 자동으로 사라집니다. 저장·제출은 연결된 뒤 해 주세요.';
      document.body.appendChild(off);
    });
  }
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
})();
