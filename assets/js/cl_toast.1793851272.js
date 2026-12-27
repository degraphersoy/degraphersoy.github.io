/* 대시보드 공통 토스트: 완료(체크), 준비중(시계), 오류·주의(느낌표). */
(function(global) {
    'use strict';
    if(global.ClToast) return;

    var timer = null;
    var cleanup = function() {};
    function enabled() {
        return !!document.body && (document.body.classList.contains('cl-dashboard-redesign-page') ||
            (document.body.classList.contains('cl-redesign-scroll-page') && document.querySelector('link[href*="dashboard-redesign.css"]')));
    }
    function hide() {
        clearTimeout(timer);
        cleanup();
        cleanup = function() {};
        var toast = document.getElementById('toast');
        if(toast) toast.classList.remove('show');
    }
    function savedMessage() {
        return (global.LANG === 'en' || document.documentElement.lang === 'en') ? 'Saved.' : '저장되었습니다.';
    }
    function saved() {
        if(!enabled()) return false;
        if(global.ClInfoProcess) global.ClInfoProcess.hide();
        return show(savedMessage(), 'success');
    }
    function show(message, type, options) {
        options = options || {};
        message = String(message == null ? '' : message);
        hide();
        var pending = type === 'pending' || type === 'loading' || /준비\s*중|coming\s+soon|under\s+preparation/i.test(message);
        var warning = !pending && /^(warn|warning|danger|error)$/.test(type || '');
        if(enabled() && !pending && !warning && /^(저장완료|저장되었습니다\.?|저장했습니다\.?|Saved\.?)$/i.test(message.trim())) {
            message = savedMessage();
        }
        var icon = pending ? '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' :
            (warning ? '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/>' : '<path d="M20 6L9 17l-5-5"/>');
        var toast = document.getElementById('toast');
        if(!toast) {
            toast = document.createElement('div');
            toast.id = 'toast';
        }
        // 변형/스크롤 컨테이너 밖에 두어 항상 viewport를 기준으로 정렬한다.
        document.body.appendChild(toast);
        toast.removeAttribute('style');
        toast.className = 'cl-dashboard-redesign cl-toast' + (pending ? ' is-pending' : warning ? ' is-warning' : ' is-success');
        toast.setAttribute('role', warning ? 'alert' : 'status');
        toast.setAttribute('aria-live', warning ? 'assertive' : 'polite');
        toast.setAttribute('aria-atomic', 'true');
        toast.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon + '</svg><span class="cl-toast-message"></span>';
        toast.querySelector('.cl-toast-message').textContent = message;
        void toast.offsetWidth;
        toast.classList.add('show');

        if(options.autoClose !== false) {
            var duration = Number(options.duration);
            timer = setTimeout(hide, isFinite(duration) && duration >= 0 ? duration : 1800);
        } else {
            var close = function(e) {
                var inside = toast.contains(e.target);
                if(e.type !== 'click' || (options.outsideClickClose !== false ? !inside : inside)) hide();
            };
            if(options.outsideClickClose === false) toast.classList.add('is-dismissible');
            // 토스트를 연 클릭이 바로 닫기 동작으로 처리되지 않도록 다음 프레임에 바인딩한다.
            var bindTimer = setTimeout(function() {
                document.addEventListener('click', close);
                global.addEventListener('scroll', close);
                global.addEventListener('wheel', close);
            }, 0);
            cleanup = function() {
                clearTimeout(bindTimer);
                document.removeEventListener('click', close);
                global.removeEventListener('scroll', close);
                global.removeEventListener('wheel', close);
            };
        }
        return toast;
    }
    global.ClToast = {show: show, saved: saved, hide: hide, enabled: enabled};
    global.showToast = show;
    global.clToast = function(message) { return show(message, 'pending'); };

    // POST 후 이동하는 설정 화면도 서버의 완료 표식이 있을 때만 한 번 표시한다.
    function consumeSavedNotice() {
        var path = global.CL_DASHBOARD_SAVED_PATH;
        global.CL_DASHBOARD_SAVED_PATH = null;
        if(global.ClDashboardSaveScroll) global.ClDashboardSaveScroll.restore(path);
        if(typeof path === 'string' && path && path.replace(/\/+$/, '') === global.location.pathname.replace(/\/+$/, '')) saved();
    }
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', consumeSavedNotice, {once: true});
    else consumeSavedNotice();

    // 배포용 번들 안의 $.toast 호출도 같은 토스트로 연결한다.
    var $ = global.jQuery;
    if($ && $.toast) {
        var original = $.toast;
        $.toast = function(options) {
            if(!enabled()) return original.apply(this, arguments);
            options = $.extend({}, original.defaults, options);
            var text = document.createElement('div');
            text.innerHTML = String(options.title || '').replace(/<br\s*\/?\s*>/gi, '\n');
            return show(text.textContent, options.type, {
                duration: options.display_duration,
                autoClose: options.autoClose,
                outsideClickClose: options.outsideClickClose
            });
        };
        $.toast.defaults = original.defaults;
    }
})(window);
