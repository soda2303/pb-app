// 개인예산제: 구글 로그인 없이 서버(구글 Apps Script)와 주고받는 연결 코드.
// 화면 코드는 그대로 google.script.run.함수이름(...)을 부르고, 여기서 그 요청을 서버로 보냅니다.
// 구글 쿠키를 보내지 않으므로(credentials: 'omit') 받는 사람의 구글 계정 상태와 상관없이 동작합니다.
(function () {
  // ▼ 서버(구글 웹 앱) 주소. 배포 주소가 바뀌면 여기만 고치세요.
  var EXEC = 'https://script.google.com/macros/s/AKfycbybhRrvckXxW2WtYuNrmL63QjPPGHxxSD0QOS45Uv-ObkiAoWyKMkPts1UIiubhfBKN6A/exec';

  function call(fn, args, ok, fail, uo) {
    var done = function (f, v) { if (f) try { f(v, uo); } catch (e) { setTimeout(function () { throw e; }); } };
    fetch(EXEC, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // 단순 요청: 사전 확인(preflight) 없이 보냄
      body: JSON.stringify({ fn: fn, args: args }),
      credentials: 'omit',
      redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('서버 응답 오류 (' + r.status + ')');
      return r.json();
    }).then(function (d) {
      if (d && d.ok) done(ok, d.result);
      else done(fail, new Error((d && d.error) || '처리하지 못했습니다.'));
    }).catch(function (e) {
      var m = (e && e.message) || '';
      if (/Failed to fetch|NetworkError|Load failed|JSON/i.test(m)) m = '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 해 주세요.';
      done(fail, new Error(m));
    });
  }

  function runner(ok, fail, uo) {
    var api = {
      withSuccessHandler: function (f) { return runner(f, fail, uo); },
      withFailureHandler: function (f) { return runner(ok, f, uo); },
      withUserObject: function (o) { return runner(ok, fail, o); }
    };
    return new Proxy(api, {
      get: function (t, k) {
        if (k in t) return t[k];
        if (typeof k !== 'string') return undefined;
        return function () { call(k, Array.prototype.slice.call(arguments), ok, fail, uo); };
      }
    });
  }

  window.google = {
    script: {
      run: runner(),
      url: {
        getLocation: function (cb) {
          var p = {}, ps = {};
          new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; (ps[k] = ps[k] || []).push(v); });
          cb({ parameter: p, parameters: ps, hash: location.hash.replace(/^#/, '') });
        }
      },
      host: { close: function () {}, setHeight: function () {}, setWidth: function () {} }
    }
  };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(function () {});
})();
