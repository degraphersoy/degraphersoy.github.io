(function (global) {
    if (global.ClInfoProcess) return;
    const CL_INFO_PROCESS_ID = 'info-process';
    let clInfoProcessShownAt = 0;
    let clInfoProcessHideTimer = null;
    let clInfoProcessCleanupTimer = null;
    const clProductDetailFrame = inheritProductDetailStyles();

    function inheritProductDetailStyles() {
        // config.js opens its loader before the iframe's load event fires.
        try {
            const frame = global.frameElement;
            if (!frame || !frame.matches('iframe.detail-iframe')) return false;
            const parentDoc = frame.ownerDocument;
            if (!parentDoc.body?.classList.contains('cl-dashboard-redesign-page')) return false;
            const stylesheet = Array.from(parentDoc.querySelectorAll('link[rel="stylesheet"]')).find(link =>
                /\/dashboard-redesign(?:\.\d+)?\.css(?:[?#]|$)/.test(link.href));
            if (stylesheet && !document.querySelector('link[data-cl-product-redesign]')) {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = stylesheet.href;
                link.setAttribute('data-cl-product-redesign', 'true');
                document.head.appendChild(link);
            }
            return true;
        } catch (error) {
            return false;
        }
    }

    function applyProductDetailContext() {
        if (clProductDetailFrame && document.body) {
            document.body.classList.add('cl-dashboard-redesign-page', 'cl-source-product-detail-frame');
        }
    }

    if (document.body) applyProductDetailContext();
    else document.addEventListener('DOMContentLoaded', applyProductDetailContext, {once: true});

    function ensureClInfoProcess() {
        let processEl = document.getElementById(CL_INFO_PROCESS_ID);
        if (processEl) return processEl;

        processEl = document.createElement('div');
        processEl.id = CL_INFO_PROCESS_ID;
        processEl.className = 'cl-info-process';
        processEl.setAttribute('role', 'status');
        processEl.setAttribute('aria-live', 'polite');
        processEl.innerHTML = `
            <div class="cl-info-process-box">
                <span class="cl-info-process-spinner" aria-hidden="true"></span>
                <p></p>
            </div>
        `;
        document.body.appendChild(processEl);
        return processEl;
    }

    function showClInfoProcess(text = '처리중...') {
        if (!document.body) return;
        const processEl = ensureClInfoProcess();
        const boxEl = processEl.querySelector('.cl-info-process-box');
        const messageEl = processEl.querySelector('p');

        clearTimeout(clInfoProcessHideTimer);
        clearTimeout(clInfoProcessCleanupTimer);
        document.querySelectorAll('.processModal').forEach(el => el.remove());
        processEl.querySelectorAll('.cl-info-process-detail').forEach(el => el.remove());
        processEl.classList.remove('is-complete', 'has-detail');
        boxEl?.querySelectorAll('.cl-info-process-check-icon').forEach(el => el.remove());
        if (boxEl && !boxEl.querySelector('.cl-info-process-spinner')) {
            boxEl.insertAdjacentHTML('afterbegin', '<span class="cl-info-process-spinner" aria-hidden="true"></span>');
        }
        if (messageEl) messageEl.textContent = normalizeClInfoProcessText(text) || '처리중...';
        processEl.classList.add('show');
        clInfoProcessShownAt = Date.now();
    }

    function completeClInfoProcess(text = '저장되었습니다.') {
        if (!document.body) return;
        const processEl = ensureClInfoProcess();
        const boxEl = processEl.querySelector('.cl-info-process-box');
        const messageEl = processEl.querySelector('p');
        const checkIcon = '<svg class="cl-info-process-check-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"></path></svg>';

        clearTimeout(clInfoProcessHideTimer);
        clearTimeout(clInfoProcessCleanupTimer);
        document.querySelectorAll('.processModal').forEach(el => el.remove());
        boxEl?.querySelectorAll('.cl-info-process-spinner, .cl-info-process-check-icon').forEach(el => el.remove());
        boxEl?.insertAdjacentHTML('afterbegin', checkIcon);
        if (messageEl) messageEl.textContent = text || '저장되었습니다.';
        processEl.querySelectorAll('.cl-info-process-detail').forEach(el => el.remove());
        processEl.classList.remove('has-detail');
        processEl.classList.add('is-complete', 'show');
    }

    function hideClInfoProcess() {
        const processEl = document.getElementById(CL_INFO_PROCESS_ID);
        if (!processEl) return;

        clearTimeout(clInfoProcessHideTimer);
        const delay = Math.max(0, 250 - (Date.now() - clInfoProcessShownAt));
        clInfoProcessHideTimer = setTimeout(() => {
            processEl.classList.remove('show');
            clInfoProcessCleanupTimer = setTimeout(() => processEl.classList.remove('is-complete'), 150);
        }, delay);
    }

    function runWithClInfoProcess(callback, text = '') {
        showClInfoProcess(text);
        const run = () => {
            if (typeof callback === 'function') callback();
        };

        if (typeof global.requestAnimationFrame === 'function') {
            global.requestAnimationFrame(run);
        } else {
            setTimeout(run, 0);
        }
    }


    function isClRedesignProcessContext() {
        applyProductDetailContext();
        return !!document.body && document.body.matches('.cl-dashboard-redesign-page, .cl-redesign-scroll-page');
    }

    function normalizeClInfoProcessText(text) {
        if (text == null) return '';
        const template = document.createElement('template');
        template.innerHTML = String(text).replace(/<br\s*\/?>/gi, '\n');
        return template.content.textContent.trim();
    }

    function adoptProgress(selector) {
        const detail = document.querySelector(selector);
        if (!detail) return;
        global.jQuery(detail).stop(true).css('opacity', 1);
        showClInfoProcess();
        const root = ensureClInfoProcess();
        root.classList.add('has-detail');
        detail.classList.add('cl-info-process-detail');
        root.appendChild(detail);
        detail.querySelectorAll('.progress-cancel .btn, .upload-cancel .btn').forEach(button => {
            button.setAttribute('role', 'button');
            button.setAttribute('tabindex', '0');
            button.onkeydown = event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    button.click();
                }
            };
        });
    }

    function bindClInfoProcessJqueryBridge() {
        const $ = global.jQuery;
        if (!$) return;
        [['processON', 'processOFF'], ['modalON', 'modalOFF'], ['loadingOn', 'loadingOFF'],
         ['progressON', 'progressOFF'], ['uploadON', 'uploadOFF']].forEach(([on, off]) => {
            if (typeof $[on] !== 'function' || $[on]._clInfoProcessBridge) return;
            const legacyON = $[on], legacyOFF = $[off];
            let active = false;
            $[on] = function (...args) {
                if (!isClRedesignProcessContext()) return legacyON.apply(this, args);
                active = true;
                if (on === 'progressON' || on === 'uploadON') {
                    const result = legacyON.apply(this, args);
                    adoptProgress(on === 'progressON' ? '.progressModal' : '.uploadModal');
                    return result;
                }
                showClInfoProcess(normalizeClInfoProcessText(args[on === 'loadingOn' ? 1 : 0]) || '처리중...');
            };
            $[on]._clInfoProcessBridge = true;
            $[off] = function (...args) {
                if (!active && !isClRedesignProcessContext()) return legacyOFF.apply(this, args);
                active = false;
                hideClInfoProcess();
                return legacyOFF.apply(this, args);
            };
            $[off]._clInfoProcessBridge = true;
        });
    }

    global.ClInfoProcess = {
        show: showClInfoProcess,
        complete: completeClInfoProcess,
        hide: hideClInfoProcess,
        run: runWithClInfoProcess,
        bind: bindClInfoProcessJqueryBridge
    };
    bindClInfoProcessJqueryBridge();
})(window);
