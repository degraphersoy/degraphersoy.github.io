(function(window, document, $) {
    if(window.clTextCount) return;

    var observer = null;
    var domObserver = null;
    var domSyncTimer = null;
    var domSyncRoots = [];
    var localLayoutRefreshTimer = null;
    var localLayoutRefreshBound = false;
    var fallbackBound = false;
    var fallbackTimer = null;
    var repeatOnScroll = false;
    var textCountStyleInjected = false;
    var requestFrame = window.requestAnimationFrame || function(callback) {
        return setTimeout(callback, 16);
    };
    var cancelFrame = window.cancelAnimationFrame || function(frame) {
        clearTimeout(frame);
    };

    function normalizeNumber(value, fallback) {
        value = parseInt(value, 10);
        if(isNaN(value)) return fallback;
        return value;
    }

    function parseNumberText(text, fallback) {
        if(typeof text != 'string') return fallback;

        text = text.replace(/[,.]/g, '').replace(/\s/g, '');
        if(!/^-?\d+$/.test(text)) return fallback;

        return normalizeNumber(text, fallback);
    }

    function getStyle(el, options) {
        var style = options && typeof options.style != 'undefined' ? options.style : el.getAttribute('data-style');

        style = parseInt(style, 10);
        if(isNaN(style) || style < 1 || style > 3) return 1;

        return style;
    }

    function getDuration(el, options) {
        var delay = options && typeof options.delay != 'undefined' ? options.delay : el.getAttribute('data-delay');

        delay = parseFloat(delay);
        if(isNaN(delay)) delay = 1;
        if(delay < 0) delay = 0;
        if(delay > 20) delay = 20;

        return delay * 1000;
    }

    function getRepeatOption(options) {
        if(options && typeof options.repeat != 'undefined') return options.repeat === true;
        return repeatOnScroll;
    }

    function addGroupSeparator(value, separator) {
        value = String(value);
        return value.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
    }

    function addComma(value) {
        return addGroupSeparator(value, ',');
    }

    function formatWithTargetDecimalPoints(value, targetText) {
        var parts = String(targetText || '').replace(/^-/, '').replace(/,/g, '').split('.');
        var formatted = [];
        var decimalPlaces = 0;
        var partLength;
        var i;

        value = String(value);
        for(i = 1; i < parts.length; i++) decimalPlaces += parts[i].length;
        while(value.length <= decimalPlaces) value = '0' + value;

        for(i = parts.length - 1; i > 0; i--) {
            partLength = parts[i].length;
            formatted.unshift(partLength ? value.slice(-partLength) : '');
            if(partLength) value = value.slice(0, -partLength);
        }

        formatted.unshift(targetText.indexOf(',') > -1 ? addComma(value) : value);
        return formatted.join('.');
    }

    function formatWithTargetSeparators(value, targetText) {
        targetText = String(targetText || '').replace(/\s/g, '');

        if(targetText.indexOf('.') > -1) return formatWithTargetDecimalPoints(value, targetText);
        if(targetText.indexOf(',') > -1) return addComma(value);

        return String(value);
    }

    function getDigitLength(text) {
        var digits = String(text || '').replace(/[^\d]/g, '');
        return digits.length;
    }

    function formatValue(value, targetText) {
        var negative = value < 0;
        var text = String(Math.abs(Math.round(value)));
        var targetLength = getDigitLength(targetText);
        var targetDigits = String(targetText || '').replace(/[^\d]/g, '');
        var useLeadingZero = targetDigits.length > 1 && targetDigits.charAt(0) == '0';

        if(useLeadingZero && text.length < targetLength) {
            while(text.length < targetLength) text = '0' + text;
        }

        text = formatWithTargetSeparators(text, targetText);

        return (negative ? '-' : '') + text;
    }

    function restoreOriginalContent(el) {
        if(!el) return;

        if(typeof el._clTextCountOriginalHTML != 'undefined') {
            el.innerHTML = el._clTextCountOriginalHTML;
        } else if(typeof el._clTextCountOriginalText != 'undefined') {
            el.textContent = el._clTextCountOriginalText;
        }
    }

    function getTextCountCountUpLineContainer(el) {
        var target = el;
        var computed;

        while(target && target.nodeType == 1 && target != document.body && target != document.documentElement) {
            computed = window.getComputedStyle ? window.getComputedStyle(target, null) : null;
            if(computed && /^(block|list-item|table-cell|flex|grid)$/.test(computed.display || '')) return target;
            target = target.parentNode;
        }

        return el && el.parentNode && el.parentNode.nodeType == 1 ? el.parentNode : null;
    }

    function findTextCountCountUpWrapPoint(el) {
        var container = getTextCountCountUpLineContainer(el);
        var rects = el && el.getClientRects ? el.getClientRects() : null;
        var previousRect = rects && rects.length ? rects[rects.length - 1] : null;
        var walker;
        var node;
        var range;
        var rect;
        var fragment;
        var textCount;
        var threshold;
        var i;

        if(!container || !previousRect || !document.createTreeWalker) return null;

        walker = document.createTreeWalker(container, window.NodeFilter ? window.NodeFilter.SHOW_TEXT : 4, null, false);
        while((node = walker.nextNode())) {
            if(el.contains(node) || !(el.compareDocumentPosition(node) & 4)) continue;
            if(getTextCountCountUpLineContainer(node.parentNode) != container) continue;

            for(i = 0; i < node.nodeValue.length; i++) {
                if(/[\s\u200B-\u200D\uFEFF]/.test(node.nodeValue.charAt(i))) continue;

                try {
                    range = document.createRange();
                    range.setStart(node, i);
                    range.setEnd(node, i + 1);
                    rects = range.getClientRects();
                    rect = rects && rects.length ? rects[0] : null;
                } catch(e) {
                    rect = null;
                }
                if(!rect) continue;

                threshold = Math.max(3, Math.min(previousRect.height || 0, rect.height || 0) * 0.6);
                if(rect.bottom - previousRect.bottom > threshold) {
                    try {
                        range = document.createRange();
                        range.setStartAfter(el);
                        range.setEnd(node, i);
                        fragment = range.cloneContents();
                        if(fragment.querySelector && fragment.querySelector('br')) return null;
                    } catch(e) {}

                    // A following counter is one inline unit; never insert a break inside it.
                    textCount = closestElement(node.parentNode, '.textCount');
                    return {
                        container: container,
                        node: textCount ? (getTextCountLocalHost(textCount) || textCount) : node,
                        offset: textCount ? 0 : i
                    };
                }

                previousRect = rect;
            }
        }

        return null;
    }

    function restoreTextCountCountUpWrap(el) {
        var state;

        if(!el || !el._clTextCountCountUpWrapState) return;

        state = el._clTextCountCountUpWrapState;
        el._clTextCountCountUpWrapState = null;
        state.users = Math.max(0, (state.users || 1) - 1);
        if(state.users) return;

        if(state.breakNode && state.breakNode.parentNode) state.breakNode.parentNode.removeChild(state.breakNode);
        if(state.leftNode && state.rightNode && state.leftNode.parentNode && state.leftNode.parentNode == state.rightNode.parentNode) {
            state.leftNode.nodeValue += state.rightNode.nodeValue;
            state.rightNode.parentNode.removeChild(state.rightNode);
        }
        if(state.container && state.container._clTextCountCountUpWrapState == state) {
            state.container._clTextCountCountUpWrapState = null;
        }
    }

    function preserveTextCountCountUpWrap(el) {
        var container;
        var point;
        var state;
        var rightNode;
        var breakNode;

        if(!el) return false;

        restoreTextCountCountUpWrap(el);
        container = getTextCountCountUpLineContainer(el);
        if(!container) return false;

        state = container._clTextCountCountUpWrapState;
        if(state) {
            state.users++;
            el._clTextCountCountUpWrapState = state;
            return true;
        }

        point = findTextCountCountUpWrapPoint(el);
        if(!point) return false;

        rightNode = point.offset > 0 ? point.node.splitText(point.offset) : point.node;
        breakNode = document.createElement('br');
        rightNode.parentNode.insertBefore(breakNode, rightNode);

        state = {
            container: point.container,
            breakNode: breakNode,
            leftNode: point.offset > 0 ? point.node : null,
            rightNode: point.offset > 0 ? rightNode : null,
            users: 1
        };
        point.container._clTextCountCountUpWrapState = state;
        el._clTextCountCountUpWrapState = state;
        return true;
    }

    function clearRunning(el, restore) {
        if(!el) return;

        clearTextCountLocalTimer(el);

        if(el._clTextCountDelayTimer) {
            clearTimeout(el._clTextCountDelayTimer);
            el._clTextCountDelayTimer = null;
            el._clTextCountSlideEffectDelayPending = false;
        }

        if(el._clTextCountFrame) {
            cancelFrame(el._clTextCountFrame);
            el._clTextCountFrame = null;
        }

        if(el._clTextCountTimer) {
            clearTimeout(el._clTextCountTimer);
            el._clTextCountTimer = null;
        }

        restoreTextCountCountUpWrap(el);
        if(restore) restoreOriginalContent(el);

        el._clTextCountSegments = null;
    }

    function finish(el) {
        var text;

        if(!el) return;

        clearRunning(el, false);

        if(el._clTextCountLocalHost || (el.parentNode && $(el.parentNode).hasClass('cl-text-count-local-host'))) {
            text = (el.textContent || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
            if(parseNumberText(text, null) !== null) {
                renderTextCountLocal(el, {
                    style: getStyle(el),
                    animate: false
                });
            }
            el._clTextCountOriginalHTML = undefined;
            el._clTextCountOriginalText = undefined;
            return;
        }

        restoreOriginalContent(el);

        el._clTextCountOriginalHTML = undefined;
        el._clTextCountOriginalText = undefined;
    }

    function prepareTextCountCountUpSegments(el) {
        var walker;
        var nodes = [];
        var lengths = [];
        var node;
        var value;

        if(!el || !document.createTreeWalker) return null;

        walker = document.createTreeWalker(el, window.NodeFilter ? window.NodeFilter.SHOW_TEXT : 4, null, false);
        while((node = walker.nextNode())) {
            value = String(node.nodeValue || '').replace(/[\u200B-\u200D\uFEFF]/g, '');
            if(value === '') continue;
            nodes.push(node);
            lengths.push(value.length);
        }

        if(nodes.length < 2) return null;

        return {
            nodes: nodes,
            lengths: lengths
        };
    }

    function setTextCountSegmentText(el, text) {
        var state = el && el._clTextCountSegments;
        var offset = 0;
        var length;
        var i;

        if(!state || !state.nodes || state.nodes.length < 2) return false;

        for(i = 0; i < state.nodes.length; i++) {
            if(!el.contains(state.nodes[i])) return false;
            length = i == state.nodes.length - 1 ? text.length - offset : state.lengths[i];
            state.nodes[i].nodeValue = text.substr(offset, Math.max(0, length));
            offset += Math.max(0, length);
        }

        return true;
    }

    function setText(el, text) {
        var target;

        if(setTextCountSegmentText(el, text)) return;
        target = getTextCountAnimationContentTarget(el);
        (target || el).textContent = text;
    }

    function injectTextCountStyle() {
        var style;
        var head;

        if(textCountStyleInjected || document.getElementById('clTextCountStyle')) return;

        head = document.getElementsByTagName('head')[0];
        if(!head) return;

        style = document.createElement('style');
        style.id = 'clTextCountStyle';
        style.type = 'text/css';
        style.appendChild(document.createTextNode(
            '.cl-text-count-local-host{position:relative;display:inline-block;box-sizing:content-box;white-space:pre;vertical-align:baseline;}' +
            '.cl-text-count-local-host>.cl-text-count-local-source{position:relative;z-index:1;display:inline-block;width:100%;min-width:100%;max-width:100%;box-sizing:border-box;white-space:pre;caret-color:var(--cl-text-count-local-color,currentColor);}' +
            '.cl-text-count-local-host>.cl-text-count-local-source,.cl-text-count-local-host>.cl-text-count-local-source *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;}' +
            '.cl-text-count-local-host>.cl-text-count-local-source::selection,.cl-text-count-local-host>.cl-text-count-local-source *::selection{color:transparent!important;-webkit-text-fill-color:transparent!important;background:rgba(71,137,231,.35)!important;}' +
            '.cl-text-count-local-host>.cl-text-count-local-source::-moz-selection,.cl-text-count-local-host>.cl-text-count-local-source *::-moz-selection{color:transparent!important;background:rgba(71,137,231,.35)!important;}' +
            '.cl-text-count-local-host.cl-text-count-local-editing>.cl-text-count-local-source,.cl-text-count-local-host.cl-text-count-local-editing>.cl-text-count-local-source *{color:var(--cl-text-count-local-color,currentColor)!important;-webkit-text-fill-color:var(--cl-text-count-local-color,currentColor)!important;}' +
            '.cl-text-count-local-host.cl-text-count-local-editing>.cl-text-count-local-source::selection,.cl-text-count-local-host.cl-text-count-local-editing>.cl-text-count-local-source *::selection{color:var(--cl-text-count-local-color,currentColor)!important;-webkit-text-fill-color:var(--cl-text-count-local-color,currentColor)!important;}' +
            '.cl-text-count-local-host.cl-text-count-local-editing>.cl-text-count-local-view{visibility:hidden;}' +
            '.cl-text-count-local-host.cl-text-count-local-selected::before{content:"";position:absolute;z-index:0;inset:0;background:rgba(71,137,231,.35);pointer-events:none;}' +
            '.cl-text-count-local-host.cl-text-count-local-selected>.cl-text-count-local-source::selection{background:transparent!important;}' +
            '.cl-text-count-local-host.cl-text-count-local-selected>.cl-text-count-local-source::-moz-selection{background:transparent!important;}' +
            '.cl-text-count-local-view{position:absolute;z-index:2;left:0;top:0;display:inline-flex;align-items:baseline;width:100%;height:100%;overflow:visible;pointer-events:none;user-select:none;-webkit-user-select:none;white-space:pre;}' +
            '.cl-text-count-local-slot{position:relative;display:inline-block;flex:0 0 auto;height:var(--cl-text-count-local-height,1em);line-height:var(--cl-text-count-local-height,inherit);overflow:hidden;text-align:center;vertical-align:baseline;}' +
            '.cl-text-count-local-track{display:block;transform:translateY(0);will-change:transform;}' +
            '.cl-text-count-local-value{display:block;height:var(--cl-text-count-local-height,1em);line-height:var(--cl-text-count-local-height,inherit);text-align:center;white-space:pre;}'
        ));
        head.appendChild(style);
        textCountStyleInjected = true;
    }

    function isTextCountFormattingElement(el) {
        var tagName = el && el.nodeName ? el.nodeName.toLowerCase() : '';
        var styleText = el && el.getAttribute ? (el.getAttribute('style') || '').toLowerCase() : '';

        return /^(em|i|u|s|strike|strong|b)$/.test(tagName) ||
            (tagName == 'span' && /(font-style\s*:\s*italic|font-weight\s*:\s*(bold|[6-9]00)|text-decoration[^;]*(underline|line-through))/.test(styleText));
    }

    function normalizeTextCountText(text) {
        return String(text || '').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s/g, '');
    }

    function getSingleMeaningfulElementChild(el) {
        var child;
        var target = null;
        var i;

        if(!el || !el.childNodes) return null;

        for(i = 0; i < el.childNodes.length; i++) {
            child = el.childNodes[i];

            if(child.nodeType == 1) {
                if(child.className && String(child.className).indexOf('fr-marker') > -1) continue;
                if(target) return null;
                target = child;
            } else if(child.nodeType == 3) {
                if(normalizeTextCountText(child.nodeValue) !== '') return null;
            } else if(child.nodeType != 8) {
                return null;
            }
        }

        return target;
    }

    function getTextCountAnimationContentTarget(el) {
        var baseText = normalizeTextCountText(el && el.textContent);
        var current = el;
        var target = null;
        var child;

        if(baseText === '' || parseNumberText(baseText, null) === null) return null;

        while(current) {
            child = getSingleMeaningfulElementChild(current);
            if(!isTextCountFormattingElement(child)) break;
            if(normalizeTextCountText(child.textContent) !== baseText) break;

            target = child;
            current = child;
        }

        return target;
    }

    function measureTextCountRollHeight(el, style) {
        var measure;
        var rect;
        var offsetHeight;
        var text;

        if(!el || !document.body) return 0;

        measure = document.createElement('span');
        text = el.textContent || '8';

        measure.textContent = text;
        measure.style.position = 'absolute';
        measure.style.left = '-99999px';
        measure.style.top = '-99999px';
        measure.style.visibility = 'hidden';
        measure.style.whiteSpace = 'pre';
        measure.style.pointerEvents = 'none';
        measure.style.display = 'inline-block';
        measure.style.transform = 'none';
        measure.style.webkitTransform = 'none';

        if(style) {
            measure.style.font = style.font;
            measure.style.fontFamily = style.fontFamily;
            measure.style.fontSize = style.fontSize;
            measure.style.fontStyle = style.fontStyle;
            measure.style.fontWeight = style.fontWeight;
            measure.style.fontStretch = style.fontStretch;
            measure.style.lineHeight = style.lineHeight;
            measure.style.letterSpacing = style.letterSpacing;
            measure.style.wordSpacing = style.wordSpacing;
            measure.style.textTransform = style.textTransform;
        }

        document.body.appendChild(measure);
        rect = measure.getBoundingClientRect ? measure.getBoundingClientRect() : null;
        offsetHeight = measure.offsetHeight;
        document.body.removeChild(measure);

        if(rect && rect.height) return Math.ceil(rect.height);

        return offsetHeight ? Math.ceil(offsetHeight) : 0;
    }

    function getTextCountRollHeight(el) {
        var style = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
        var lineHeight = style ? parseFloat(style.lineHeight) : 0;
        var fontSize = style ? parseFloat(style.fontSize) : 0;
        var measuredHeight;
        var rect;

        measuredHeight = measureTextCountRollHeight(el, style);
        if(measuredHeight) return measuredHeight;

        rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if(rect && rect.height) return Math.ceil(rect.height);

        if(fontSize && !isNaN(fontSize)) return Math.ceil(fontSize);

        if(lineHeight && !isNaN(lineHeight)) return Math.ceil(lineHeight);

        return 16;
    }

    function closestElement(el, selector) {
        while(el && el.nodeType == 1) {
            if(el.matches && el.matches(selector)) return el;
            el = el.parentNode;
        }

        return null;
    }

    function getShowcaseSlideEffectTarget(el, block, slideTarget) {
        var effect = block ? block.getAttribute('data-slide-effect') : '';
        var slideCase = block ? block.getAttribute('data-case') : '';
        var caption;
        var current;
        var zoomTarget;

        if(!slideTarget) return null;

        if(effect == 'up' && (slideCase == 'slideshow72' || slideCase == 'slideshow64')) {
            caption = closestElement(el, '.carousel-caption');
            if(caption && block.contains(caption)) return caption;
        }

        if(effect == 'zoomin' || effect == 'zoomout') {
            zoomTarget = slideTarget.querySelector ? slideTarget.querySelector('.zoomAnimation') : null;
            if(zoomTarget) return zoomTarget;
        }

        current = el;
        while(current && current.parentNode && current.parentNode !== slideTarget) {
            current = current.parentNode;
        }

        if(current && current.parentNode === slideTarget) return current;

        return slideTarget.children && slideTarget.children.length ? slideTarget.children[0] : slideTarget;
    }

    function getRunningAnimationWait(el) {
        var animations;
        var timing;
        var currentTime;
        var remaining;
        var wait = 0;
        var i;

        if(!el || !el.getAnimations) return null;

        animations = el.getAnimations();
        for(i = 0; i < animations.length; i++) {
            if(animations[i].playState == 'finished' || animations[i].playState == 'idle') continue;

            timing = animations[i].effect && animations[i].effect.getComputedTiming ? animations[i].effect.getComputedTiming() : null;
            currentTime = typeof animations[i].currentTime == 'number' ? animations[i].currentTime : 0;
            remaining = timing && typeof timing.endTime == 'number' ? timing.endTime - currentTime : 0;

            if(remaining > wait) wait = remaining;
        }

        return wait;
    }

    function parseCSSTimeList(value) {
        var parts = String(value || '').split(',');
        var max = 0;
        var item;
        var time;
        var i;

        for(i = 0; i < parts.length; i++) {
            item = $.trim(parts[i]);
            if(!item) continue;

            time = parseFloat(item);
            if(isNaN(time)) continue;

            if(item.indexOf('ms') > -1) time = time;
            else time = time * 1000;

            if(time > max) max = time;
        }

        return max;
    }

    function getStyleAnimationWait(el) {
        var style;

        if(!el || !window.getComputedStyle) return 0;

        style = window.getComputedStyle(el, null);
        if(!style || !style.animationName || style.animationName == 'none') return 0;

        return parseCSSTimeList(style.animationDelay) + parseCSSTimeList(style.animationDuration);
    }

    function getShowcaseSlideEffectWait(el, options) {
        var block;
        var slideTarget;
        var animatedTarget;
        var blockWait;
        var targetWait;
        var fallbackWait;
        var wait;

        if(options && (options.preview || options.skipSlideEffectDelay)) return 0;
        if(el._clTextCountSlideEffectDelayDone || el._clTextCountSlideEffectDelayPending) return 0;

        block = closestElement(el, '[data-type="showcase"][data-slide-effect]');
        if(!block || !block.getAttribute('data-slide-effect')) return 0;
        if(block.classList && block.classList.contains('slide-effect-aos-ready')) return 50;

        slideTarget = closestElement(el, '.slide-effect-target');
        if(!slideTarget || !block.contains(slideTarget)) return 0;

        animatedTarget = getShowcaseSlideEffectTarget(el, block, slideTarget);
        targetWait = getRunningAnimationWait(animatedTarget);
        blockWait = getRunningAnimationWait(block);

        if(targetWait !== null || blockWait !== null) {
            wait = Math.max(targetWait || 0, blockWait || 0);
            return wait > 0 ? wait + 80 : 0;
        }

        fallbackWait = Math.max(getStyleAnimationWait(animatedTarget), getStyleAnimationWait(block));

        return fallbackWait > 0 ? fallbackWait + 80 : 0;
    }

    function scheduleTextCountRun(el, options, wait) {
        el._clTextCountSlideEffectDelayPending = true;
        el._clTextCountDelayTimer = setTimeout(function() {
            var block = closestElement(el, '[data-type="showcase"][data-slide-effect]');
            var delayedOptions = $.extend({}, options);

            if(!block || (!block.getAnimations && !block.classList.contains('slide-effect-aos-ready'))) delayedOptions.skipSlideEffectDelay = true;

            el._clTextCountDelayTimer = null;
            el._clTextCountSlideEffectDelayPending = false;

            if(getRepeatOption(options) && !isInView(el)) {
                el._clTextCountInView = false;
                return;
            }

            run(el, delayedOptions);
        }, wait);
    }

    function buildTextCountRollingSequence(start, target, count, direction) {
        var pool = '0123456789';
        var startIndex = pool.indexOf(start);
        var targetIndex = pool.indexOf(target);
        var sequence = [];
        var total;
        var i;

        if(startIndex < 0 || targetIndex < 0) {
            sequence.push(target);
            return sequence;
        }

        if(direction == 'down') {
            total = count * pool.length + ((targetIndex - startIndex + pool.length) % pool.length);
            sequence.push(target);
            for(i = 1; i <= total; i++) {
                sequence.push(pool.charAt(((targetIndex - i) % pool.length + pool.length) % pool.length));
            }
            return sequence;
        }

        total = count * pool.length + ((targetIndex - startIndex + pool.length) % pool.length);
        sequence.push(start);
        for(i = 1; i <= total; i++) {
            sequence.push(pool.charAt((startIndex + i) % pool.length));
        }

        return sequence;
    }

    function buildTextCountOdometerSequence(start, target, index) {
        var pool = '0123456789';
        var startIndex = pool.indexOf(start);
        var targetIndex = pool.indexOf(target);
        var rounds = 2 + (index % 3);
        var sequence = [];
        var total;
        var i;

        if(startIndex < 0 || targetIndex < 0) {
            sequence.push(target);
            return sequence;
        }

        total = rounds * pool.length + ((targetIndex - startIndex + pool.length) % pool.length);
        sequence.push(start);
        for(i = 1; i <= total; i++) {
            sequence.push(pool.charAt((startIndex + i) % pool.length));
        }

        return sequence;
    }

    function easeTextCountProgress(progress) {
        return 1 - Math.pow(1 - progress, 3);
    }

    function getTextCountStepTime(step, totalSteps, duration) {
        var ratio;

        if(step <= 0) return 0;
        if(step >= totalSteps) return duration;

        ratio = step / totalSteps;
        return (1 - Math.pow(1 - ratio, 1 / 3)) * duration;
    }

    function animate(el, start, target, duration, render) {
        var startTime = Date.now();

        if(duration <= 0) {
            finish(el);
            return;
        }

        function tick() {
            var progress = Math.min(1, (Date.now() - startTime) / duration);
            var value = start + ((target - start) * easeTextCountProgress(progress));

            render(progress, value);

            if(progress < 1) {
                el._clTextCountFrame = requestFrame(tick);
            } else {
                finish(el);
            }
        }

        render(0, start);
        el._clTextCountFrame = requestFrame(tick);
    }

    function runCountUp(el, start, target, targetText, duration) {
        var totalSteps = Math.abs(target - start);
        var direction = target >= start ? 1 : -1;
        var startedAt;
        var step = 0;

        if(totalSteps > 0 && totalSteps <= 120 && duration > 0) {
            startedAt = Date.now();
            setText(el, formatValue(start, targetText));

            function next() {
                var wait;

                step++;
                if(step >= totalSteps) {
                    setText(el, targetText);
                    el._clTextCountTimer = setTimeout(function() {
                        finish(el);
                    }, 120);
                    return;
                }

                setText(el, formatValue(start + (direction * step), targetText));
                wait = getTextCountStepTime(step + 1, totalSteps, duration) - (Date.now() - startedAt);
                el._clTextCountTimer = setTimeout(next, Math.max(0, wait));
            }

            el._clTextCountTimer = setTimeout(next, Math.max(0, getTextCountStepTime(1, totalSteps, duration)));
            return;
        }

        animate(el, start, target, duration, function(progress, value) {
            setText(el, progress >= 1 ? targetText : formatValue(value, targetText));
        });
    }

    function clearTextCountLocalTimer(el) {
        if(!el || !el._clTextCountLocalTimer) return;

        clearTimeout(el._clTextCountLocalTimer);
        el._clTextCountLocalTimer = null;
    }

    function getTextCountLocalMetrics(el, text) {
        var wasHidden = $(el).hasClass('cl-text-count-local-source');
        var styleSource;
        var computed;
        var measure;
        var rect;
        var widths = {};
        var widestDigit = 0;
        var totalWidth = 0;
        var itemHeight;
        var props = [
            'font-family',
            'font-size',
            'font-style',
            'font-weight',
            'font-stretch',
            'font-variant',
            'font-kerning',
            'font-feature-settings',
            'font-variation-settings',
            'text-transform',
            'text-decoration',
            'text-decoration-color',
            'text-decoration-line',
            'text-decoration-style',
            'text-decoration-thickness',
            'text-underline-offset',
            'text-shadow',
            'line-height',
            'color'
        ];
        var textStyle = {};
        var chars = '0123456789' + text;
        var ch;
        var i;

        if(!el || !document.body || !window.getComputedStyle) return null;

        if(wasHidden) $(el).removeClass('cl-text-count-local-source');
        styleSource = getTextCountAnimationContentTarget(el) || el;
        computed = window.getComputedStyle(styleSource, null);
        itemHeight = getTextCountRollHeight(styleSource);

        measure = document.createElement('span');
        measure.style.position = 'absolute';
        measure.style.left = '-99999px';
        measure.style.top = '-99999px';
        measure.style.visibility = 'hidden';
        measure.style.pointerEvents = 'none';
        measure.style.whiteSpace = 'pre';
        measure.style.letterSpacing = '0';

        for(i = 0; i < props.length; i++) {
            textStyle[props[i]] = computed.getPropertyValue(props[i]);
            measure.style.setProperty(props[i], textStyle[props[i]]);
        }

        document.body.appendChild(measure);
        for(i = 0; i < chars.length; i++) {
            ch = chars.charAt(i);
            if(typeof widths[ch] != 'undefined') continue;

            measure.textContent = ch;
            rect = measure.getBoundingClientRect();
            widths[ch] = rect && rect.width ? rect.width : 0;
            if(/\d/.test(ch)) widestDigit = Math.max(widestDigit, widths[ch]);
        }
        document.body.removeChild(measure);

        if(wasHidden) $(el).addClass('cl-text-count-local-source');
        if(!widestDigit) return null;

        for(i = 0; i < text.length; i++) {
            ch = text.charAt(i);
            totalWidth += /\d/.test(ch) ? widestDigit : (widths[ch] || 0);
        }

        return {
            digitWidth: widestDigit,
            totalWidth: totalWidth,
            itemHeight: itemHeight,
            widths: widths,
            textStyle: textStyle
        };
    }

    function getTextCountLocalNodeOffset(root, node, offset) {
        var range;

        if(!root || !node || !document.createRange) return null;

        try {
            range = document.createRange();
            range.selectNodeContents(root);
            range.setEnd(node, offset);
            return range.toString().length;
        } catch(e) {
            return null;
        }
    }

    function getTextCountLocalSelectionBookmark(el) {
        var selection = window.getSelection ? window.getSelection() : null;
        var range;
        var start;
        var end;
        var startsInside;
        var endsInside;

        if(!selection || !selection.rangeCount || !el) return null;

        range = selection.getRangeAt(0);
        startsInside = el == range.startContainer || el.contains(range.startContainer);
        endsInside = el == range.endContainer || el.contains(range.endContainer);
        if(!startsInside && !endsInside) return null;

        start = startsInside ? getTextCountLocalNodeOffset(el, range.startContainer, range.startOffset) : null;
        end = endsInside ? getTextCountLocalNodeOffset(el, range.endContainer, range.endOffset) : null;
        if((startsInside && start === null) || (endsInside && end === null)) return null;

        return {
            start: start,
            end: end,
            range: range.cloneRange()
        };
    }

    function getTextCountLocalOffsetPosition(root, offset) {
        var walker;
        var node;
        var length;
        var remaining = Math.max(0, offset);
        var lastText = null;

        if(!root || !document.createTreeWalker) return null;

        walker = document.createTreeWalker(root, window.NodeFilter ? window.NodeFilter.SHOW_TEXT : 4, null, false);
        while((node = walker.nextNode())) {
            length = (node.nodeValue || '').length;
            if(remaining <= length) {
                return {
                    node: node,
                    offset: remaining
                };
            }
            remaining -= length;
            lastText = node;
        }

        if(lastText) {
            return {
                node: lastText,
                offset: (lastText.nodeValue || '').length
            };
        }

        return {
            node: root,
            offset: 0
        };
    }

    function restoreTextCountLocalSelectionBookmark(el, bookmark) {
        var start;
        var end;
        var range;
        var selection;

        if(!el || !bookmark || !document.createRange || !window.getSelection) return false;

        // Keep outside endpoints live while restoring endpoints moved with the source.
        start = bookmark.start !== null ? getTextCountLocalOffsetPosition(el, bookmark.start) : {
            node: bookmark.range.startContainer,
            offset: bookmark.range.startOffset
        };
        end = bookmark.end !== null ? getTextCountLocalOffsetPosition(el, bookmark.end) : {
            node: bookmark.range.endContainer,
            offset: bookmark.range.endOffset
        };
        if(!start || !end) return false;

        try {
            range = document.createRange();
            range.setStart(start.node, start.offset);
            range.setEnd(end.node, end.offset);
            selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
        } catch(e) {
            return false;
        }
    }

    function ensureTextCountLocalHost(el) {
        var host;
        var view;
        var selectionBookmark;

        if(!el || !el.parentNode) return null;

        host = el._clTextCountLocalHost;
        if(host && host.parentNode && host.contains(el)) {
            view = $(host).children('.cl-text-count-local-view').get(0);
        } else if($(el.parentNode).hasClass('cl-text-count-local-host')) {
            host = el.parentNode;
            view = $(host).children('.cl-text-count-local-view').get(0);
        } else {
            selectionBookmark = getTextCountLocalSelectionBookmark(el);
            host = document.createElement('span');
            host.className = 'cl-text-count-local-host';
            el.parentNode.insertBefore(host, el);
            host.appendChild(el);
        }

        if(!view) {
            view = document.createElement('span');
            view.className = 'cl-text-count-local-view';
            view.setAttribute('aria-hidden', 'true');
            view.setAttribute('contenteditable', 'false');
            host.appendChild(view);
        }

        el._clTextCountLocalHost = host;
        el._clTextCountLocalView = view;
        if(selectionBookmark) restoreTextCountLocalSelectionBookmark(el, selectionBookmark);

        return host;
    }

    function applyTextCountLocalViewStyle(view, metrics) {
        var props = metrics && metrics.textStyle ? metrics.textStyle : {};
        var prop;

        if(!view) return;

        for(prop in props) {
            if(!props.hasOwnProperty(prop)) continue;
            view.style.setProperty(prop, props[prop]);
        }
        view.style.letterSpacing = '0';
        view.style.setProperty('--cl-text-count-local-height', metrics.itemHeight + 'px');
    }

    function alignTextCountLocalView(el, host, view) {
        var sourceRect;
        var hostRect;
        var top;
        var height;

        if(!el || !host || !view || !el.getBoundingClientRect || !host.getBoundingClientRect) return;

        if(el.offsetParent === host) {
            top = el.offsetTop;
            height = el.offsetHeight;
        } else {
            sourceRect = el.getBoundingClientRect();
            hostRect = host.getBoundingClientRect();
            top = sourceRect.top - hostRect.top;
            height = sourceRect.height;
        }

        view.style.top = top + 'px';
        view.style.height = height + 'px';
    }

    function applyTextCountLocalValueDecoration(value, textStyle) {
        var line = textStyle && textStyle['text-decoration-line'];
        var color = textStyle && textStyle['text-decoration-color'];

        if(!value || !line || line == 'none') return;

        value.style.setProperty('text-decoration-line', line);
        value.style.setProperty('text-decoration-color', color || 'currentColor');
        value.style.setProperty('text-decoration-style', textStyle['text-decoration-style'] || 'solid');
        value.style.setProperty('text-decoration-thickness', textStyle['text-decoration-thickness'] || 'auto');
        value.style.setProperty('text-underline-offset', textStyle['text-underline-offset'] || 'auto');
    }

    function createTextCountLocalValue(ch, textStyle) {
        var value = document.createElement('span');

        value.className = 'cl-text-count-local-value';
        value.setAttribute('data-char', ch);
        value.textContent = ch;
        applyTextCountLocalValueDecoration(value, textStyle);

        return value;
    }

    function createTextCountLocalSlot(ch, width, textStyle) {
        var slot = document.createElement('span');

        slot.className = 'cl-text-count-local-slot';
        slot.style.width = width + 'px';
        slot.appendChild(createTextCountLocalValue(ch, textStyle));

        return slot;
    }

    function renderTextCountLocalStatic(el, text, metrics) {
        var host = ensureTextCountLocalHost(el);
        var view;
        var ch;
        var i;

        if(!host || !metrics) return false;

        view = el._clTextCountLocalView;
        clearTextCountLocalTimer(el);
        host.style.width = metrics.totalWidth + 'px';
        host.style.minWidth = metrics.totalWidth + 'px';
        host.style.maxWidth = metrics.totalWidth + 'px';
        view.innerHTML = '';
        applyTextCountLocalViewStyle(view, metrics);
        el.style.setProperty('--cl-text-count-local-color', metrics.textStyle.color || 'currentColor');

        for(i = 0; i < text.length; i++) {
            ch = text.charAt(i);
            view.appendChild(createTextCountLocalSlot(ch, /\d/.test(ch) ? metrics.digitWidth : (metrics.widths[ch] || 0), metrics.textStyle));
        }

        $(el).addClass('cl-text-count-local-source');
        alignTextCountLocalView(el, host, view);
        return true;
    }

    function createTextCountLocalAnimatedSlot(ch, width, sequence, duration, delay, direction, itemHeight, textStyle) {
        var slot = document.createElement('span');
        var track = document.createElement('span');
        var travelOffset = (sequence.length - 1) * itemHeight;
        var i;

        slot.className = 'cl-text-count-local-slot';
        slot.style.width = width + 'px';
        track.className = 'cl-text-count-local-track';
        track.style.transition = 'transform ' + duration + 'ms cubic-bezier(0.16, 1, 0.3, 1) ' + delay + 'ms';
        track._clTextCountLocalFinalTransform = direction == 'down' ? 'translateY(0)' : 'translateY(-' + travelOffset + 'px)';
        if(direction == 'down') track.style.transform = 'translateY(-' + travelOffset + 'px)';

        for(i = 0; i < sequence.length; i++) {
            track.appendChild(createTextCountLocalValue(sequence[i], textStyle));
        }

        slot.appendChild(track);
        return track;
    }

    function runTextCountLocal(el, style, targetText, duration) {
        var metrics = getTextCountLocalMetrics(el, targetText);
        var host;
        var view;
        var tracks = [];
        var maxEndTime = 0;
        var sequence;
        var direction;
        var digitIndex = 0;
        var digitDelay;
        var digitDuration;
        var track;
        var ch;
        var i;

        if(!metrics) return false;
        if(duration <= 0) return renderTextCountLocalStatic(el, targetText, metrics);

        host = ensureTextCountLocalHost(el);
        if(!host) return false;

        view = el._clTextCountLocalView;
        clearTextCountLocalTimer(el);
        host.style.width = metrics.totalWidth + 'px';
        host.style.minWidth = metrics.totalWidth + 'px';
        host.style.maxWidth = metrics.totalWidth + 'px';
        view.innerHTML = '';
        applyTextCountLocalViewStyle(view, metrics);
        el.style.setProperty('--cl-text-count-local-color', metrics.textStyle.color || 'currentColor');
        $(el).addClass('cl-text-count-local-source');

        for(i = 0; i < targetText.length; i++) {
            ch = targetText.charAt(i);
            if(!/\d/.test(ch)) {
                view.appendChild(createTextCountLocalSlot(ch, metrics.widths[ch] || 0, metrics.textStyle));
                continue;
            }

            if(style == 2) {
                direction = digitIndex % 2 == 0 ? 'up' : 'down';
                digitDelay = 0;
                digitDuration = Math.max(160, duration);
                sequence = buildTextCountRollingSequence('0', ch, 2 + (digitIndex % 2), direction);
            } else {
                direction = 'up';
                digitDelay = Math.min(digitIndex * 35, Math.floor(duration * 0.15));
                digitDuration = Math.max(160, duration - digitDelay);
                sequence = buildTextCountOdometerSequence('0', ch, digitIndex);
            }

            track = createTextCountLocalAnimatedSlot(ch, metrics.digitWidth, sequence, digitDuration, digitDelay, direction, metrics.itemHeight, metrics.textStyle);
            view.appendChild(track.parentNode);
            tracks.push(track);
            maxEndTime = Math.max(maxEndTime, digitDuration + digitDelay);
            digitIndex++;
        }

        alignTextCountLocalView(el, host, view);

        setTimeout(function() {
            var i;

            for(i = 0; i < tracks.length; i++) {
                tracks[i].style.transform = tracks[i]._clTextCountLocalFinalTransform || 'translateY(0)';
            }
        }, 30);

        el._clTextCountLocalTimer = setTimeout(function() {
            el._clTextCountLocalTimer = null;
            renderTextCountLocalStatic(el, targetText, getTextCountLocalMetrics(el, targetText) || metrics);
        }, maxEndTime + 180);

        return true;
    }

    function destroyTextCountLocal(el) {
        var host;
        var parent;
        var selectionBookmark;

        if(!el) return false;

        clearTextCountLocalTimer(el);
        selectionBookmark = getTextCountLocalSelectionBookmark(el);
        host = el._clTextCountLocalHost;
        if(host && (!host.parentNode || !host.contains(el))) host = null;
        if(!host && el.parentNode && $(el.parentNode).hasClass('cl-text-count-local-host')) host = el.parentNode;
        $(el).removeClass('cl-text-count-local-source');
        if(el.style) {
            el.style.removeProperty('--cl-text-count-local-color');
            if(!$.trim(el.getAttribute('style') || '')) el.removeAttribute('style');
        }

        if(host && host.parentNode) {
            parent = host.parentNode;
            parent.insertBefore(el, host);
            parent.removeChild(host);
        }

        el._clTextCountLocalHost = null;
        el._clTextCountLocalView = null;
        if(selectionBookmark) restoreTextCountLocalSelectionBookmark(el, selectionBookmark);
        return !!host;
    }

    function getTextCountLocalHost(el) {
        var host;

        if(!el) return null;

        host = el._clTextCountLocalHost;
        if(host && host.parentNode && host.contains(el)) return host;
        if(el.parentNode && $(el.parentNode).hasClass('cl-text-count-local-host')) return el.parentNode;

        return null;
    }

    function setTextCountLocalEditing(el, editing) {
        var host = getTextCountLocalHost(el);

        if(!host) return false;

        $(host).toggleClass('cl-text-count-local-editing', !!editing);
        return true;
    }

    function isTextCountLocalEditing(el) {
        var host = getTextCountLocalHost(el);

        return !!(host && $(host).hasClass('cl-text-count-local-editing'));
    }

    function renderTextCountLocal(el, options) {
        var text;
        var style;
        var duration;

        options = options || {};
        if(!el) return false;
        injectTextCountStyle();

        text = (el.textContent || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
        if(parseNumberText(text, null) === null) {
            destroyTextCountLocal(el);
            return false;
        }

        style = getStyle(el, options);
        if(style != 2 && style != 3) {
            destroyTextCountLocal(el);
            return false;
        }

        duration = options.animate === false ? 0 : getDuration(el, options);
        return runTextCountLocal(el, style, text, duration);
    }

    function run(el, options) {
        var targetText;
        var target;
        var duration;
        var style;
        var repeat;
        var slideEffectWait;

        options = options || {};
        if(!el) return false;
        repeat = getRepeatOption(options);
        if(!options.force && !repeat && el._clTextCountPlayed) return false;
        if(el._clTextCountSlideEffectDelayPending && !options.preview && !options.skipSlideEffectDelay) return true;

        slideEffectWait = getShowcaseSlideEffectWait(el, options);
        if(slideEffectWait > 0) {
            scheduleTextCountRun(el, options, slideEffectWait);
            return true;
        }

        clearRunning(el, true);

        targetText = (el.textContent || '').replace(/\u200B/g, '').trim();
        target = parseNumberText(targetText, null);
        if(target === null) return false;

        style = getStyle(el, options);
        duration = options.animate === false ? 0 : getDuration(el, options);

        if(style == 2 || style == 3) {
            el._clTextCountOriginalHTML = undefined;
            el._clTextCountOriginalText = undefined;
            if(!options.preview) {
                el._clTextCountPlayed = true;
                el._clTextCountSlideEffectDelayDone = true;
            }
            return renderTextCountLocal(el, options);
        }

        destroyTextCountLocal(el);

        el._clTextCountOriginalHTML = el.innerHTML;
        el._clTextCountOriginalText = targetText;
        el._clTextCountSegments = prepareTextCountCountUpSegments(el);
        if(!options.preview) {
            el._clTextCountPlayed = true;
            el._clTextCountSlideEffectDelayDone = true;
        }

        preserveTextCountCountUpWrap(el);
        runCountUp(el, 0, target, targetText, duration);

        return true;
    }

    function isInView(el) {
        var rect;
        var height;
        var width;

        if(!el || !el.getBoundingClientRect) return false;

        rect = el.getBoundingClientRect();
        height = window.innerHeight || document.documentElement.clientHeight;
        width = window.innerWidth || document.documentElement.clientWidth;

        return rect.bottom >= 0 && rect.right >= 0 && rect.top <= height && rect.left <= width;
    }

    function collect(context) {
        var root = context || document;
        var targets = [];

        if(root.nodeType == 1 && root.matches && root.matches('.textCount')) {
            targets.push(root);
        }

        if(root.querySelectorAll) {
            targets = targets.concat(Array.prototype.slice.call(root.querySelectorAll('.textCount')));
        }

        return targets;
    }

    function refreshRunningTextCountLocalWidth(el) {
        var text;
        var metrics;
        var host;
        var view;
        var slots;
        var ch;
        var i;

        if(!el || !el._clTextCountLocalTimer) return false;

        text = (el.textContent || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
        if(parseNumberText(text, null) === null) return false;

        metrics = getTextCountLocalMetrics(el, text);
        host = getTextCountLocalHost(el);
        view = el._clTextCountLocalView || (host && $(host).children('.cl-text-count-local-view').get(0));
        slots = view ? $(view).children('.cl-text-count-local-slot').toArray() : [];
        if(!metrics || !host || slots.length != text.length) return false;

        host.style.width = metrics.totalWidth + 'px';
        host.style.minWidth = metrics.totalWidth + 'px';
        host.style.maxWidth = metrics.totalWidth + 'px';

        for(i = 0; i < slots.length; i++) {
            ch = text.charAt(i);
            slots[i].style.width = (/\d/.test(ch) ? metrics.digitWidth : (metrics.widths[ch] || 0)) + 'px';
        }

        alignTextCountLocalView(el, host, view);
        return true;
    }

    function refreshRenderedTextCountLocals() {
        var targets = collect(document);
        var target;
        var style;
        var i;

        for(i = 0; i < targets.length; i++) {
            target = targets[i];
            if(isTextCountActiveEditorTarget(target) || !getTextCountLocalHost(target)) continue;
            if(target._clTextCountLocalTimer) {
                refreshRunningTextCountLocalWidth(target);
                continue;
            }

            style = getStyle(target);
            if(style == 2 || style == 3) {
                renderTextCountLocal(target, {
                    style: style,
                    animate: false
                });
            } else {
                destroyTextCountLocal(target);
            }
        }
    }

    function scheduleTextCountLocalLayoutRefresh(delay) {
        if(localLayoutRefreshTimer) clearTimeout(localLayoutRefreshTimer);

        localLayoutRefreshTimer = setTimeout(function() {
            localLayoutRefreshTimer = null;
            refreshRenderedTextCountLocals();
        }, delay || 0);
    }

    function bindTextCountLocalLayoutRefresh() {
        if(localLayoutRefreshBound) return;

        localLayoutRefreshBound = true;
        $(window).on('resize.clTextCountLocalLayout', function() {
            scheduleTextCountLocalLayoutRefresh(80);
        });

        if(document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function() {
                scheduleTextCountLocalLayoutRefresh(0);
            });
        }
        if(document.fonts && document.fonts.addEventListener) {
            document.fonts.addEventListener('loadingdone', function() {
                scheduleTextCountLocalLayoutRefresh(0);
            });
        }
    }

    function checkFallback() {
        var targets = collect(document);
        var i;
        var inView;

        for(i = 0; i < targets.length; i++) {
            if(isTextCountActiveEditorTarget(targets[i])) continue;

            inView = isInView(targets[i]);

            if(repeatOnScroll) {
                if(inView && !targets[i]._clTextCountInView) {
                    targets[i]._clTextCountInView = true;
                    run(targets[i], {
                        force: true,
                        repeat: true
                    });
                } else if(!inView) {
                    targets[i]._clTextCountInView = false;
                }
            } else if(inView) {
                run(targets[i]);
            }
        }
    }

    function bindFallback(runNow) {
        if(fallbackBound) {
            if(runNow) setTimeout(checkFallback, 0);
            return;
        }

        fallbackBound = true;
        $(window).on('scroll.clTextCount resize.clTextCount', function() {
            clearTimeout(fallbackTimer);
            fallbackTimer = setTimeout(checkFallback, 80);
        });

        if(runNow) setTimeout(checkFallback, 0);
    }

    function observeTarget(el) {
        if(!observer || !el || el._clTextCountObserved || isTextCountActiveEditorTarget(el)) return;

        el._clTextCountObserved = true;
        observer.observe(el);
    }

    function isTextCountActiveEditorTarget(el) {
        var editorRoot;

        if(!el || el.nodeType != 1) return false;
        if(el._clTextCountPopupPreview === true) return true;

        editorRoot = $(el).closest('.fr-element').get(0);
        return !!(editorRoot && editorRoot._clTextCountEditorOwned === true);
    }

    function isTextCountConfigMode(el) {
        if(document.body && $(document.body).hasClass('mode-config')) return true;
        return !!(el && $(el).closest('.dsgn-body.mode-config').length);
    }

    function renderTextCountConfigStatic(el) {
        var style = getStyle(el);

        if(style == 2 || style == 3) {
            return renderTextCountLocal(el, { animate: false });
        }

        destroyTextCountLocal(el);
        return true;
    }

    function queueTextCountDomSync(root) {
        if(!root || domSyncRoots.indexOf(root) != -1) return;

        domSyncRoots.push(root);
        if(domSyncTimer) return;

        domSyncTimer = setTimeout(function() {
            var roots = domSyncRoots.slice();
            var targets;
            var target;
            var host;
            var text;
            var style;
            var i;
            var j;

            domSyncTimer = null;
            domSyncRoots = [];

            for(i = 0; i < roots.length; i++) {
                if(!roots[i] || !document.documentElement.contains(roots[i])) continue;

                targets = collect(roots[i]);
                for(j = 0; j < targets.length; j++) {
                    target = targets[j];
                    if(isTextCountActiveEditorTarget(target)) continue;

                    host = target.parentNode && $(target.parentNode).hasClass('cl-text-count-local-host') ? target.parentNode : null;
                    style = getStyle(target);

                    if(host) {
                        if((style == 2 || style == 3) && !$(host).children('.cl-text-count-local-view').length) {
                            text = (target.textContent || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
                            if(parseNumberText(text, null) !== null) renderTextCountLocal(target, { animate: false });
                        }
                        continue;
                    }

                    if(isTextCountConfigMode(target)) {
                        renderTextCountConfigStatic(target);
                        continue;
                    }

                    if(target._clTextCountPlayed) continue;
                    if(isInView(target)) {
                        run(target, {
                            force: true,
                            repeat: repeatOnScroll
                        });
                    } else if(observer) {
                        observeTarget(target);
                    }
                }
            }
        }, 0);
    }

    function ensureTextCountDomObserver() {
        if(domObserver || !window.MutationObserver || !document.body) return;

        domObserver = new MutationObserver(function(records) {
            var record;
            var mutationTarget;
            var source;
            var i;
            var j;

            for(i = 0; i < records.length; i++) {
                record = records[i];
                mutationTarget = record.target && record.target.nodeType == 3 ? record.target.parentNode : record.target;
                if(mutationTarget && $(mutationTarget).closest('.cl-text-count-local-view').length) continue;

                source = mutationTarget ? $(mutationTarget).closest('.textCount').get(0) : null;
                if(source && getTextCountLocalHost(source) && !isTextCountActiveEditorTarget(source)) {
                    scheduleTextCountLocalLayoutRefresh(0);
                }

                if(record.target && record.target.nodeType == 1 && $(record.target).hasClass('cl-text-count-local-host') && !isTextCountActiveEditorTarget(record.target)) {
                    queueTextCountDomSync(record.target);
                }
                for(j = 0; j < record.addedNodes.length; j++) {
                    if(record.addedNodes[j].nodeType == 1 && !isTextCountActiveEditorTarget(record.addedNodes[j])) {
                        queueTextCountDomSync(record.addedNodes[j]);
                    }
                }
            }
        });
        domObserver.observe(document.body, {
            childList: true,
            characterData: true,
            subtree: true
        });
    }

    function init(context, repeat) {
        var targets;
        var runtimeTargets = [];
        var style;
        var i;

        if(typeof context == 'boolean') {
            repeat = context;
            context = document;
        }

        if(typeof repeat != 'undefined') repeatOnScroll = repeat === true;

        ensureTextCountDomObserver();
        bindTextCountLocalLayoutRefresh();

        targets = collect(context || document);
        for(i = 0; i < targets.length; i++) {
            if(isTextCountActiveEditorTarget(targets[i])) continue;

            if(isTextCountConfigMode(targets[i])) {
                renderTextCountConfigStatic(targets[i]);
            } else {
                style = getStyle(targets[i]);
                if(style == 2 || style == 3) {
                    renderTextCountLocal(targets[i], {
                        style: style,
                        animate: false
                    });
                }
                runtimeTargets.push(targets[i]);
            }
        }
        targets = runtimeTargets;

        if('IntersectionObserver' in window) {
            if(!observer) {
                observer = new IntersectionObserver(function(entries) {
                    var i;
                    var target;

                    for(i = 0; i < entries.length; i++) {
                        target = entries[i].target;

                        if(isTextCountActiveEditorTarget(target)) {
                            observer.unobserve(target);
                            target._clTextCountObserved = false;
                            continue;
                        }

                        if(entries[i].isIntersecting) {
                            if(repeatOnScroll) {
                                if(target._clTextCountInView) continue;

                                target._clTextCountInView = true;
                                run(target, {
                                    force: true,
                                    repeat: true
                                });
                            } else {
                                run(target);
                                observer.unobserve(target);
                                target._clTextCountObserved = false;
                            }
                        } else if(repeatOnScroll) {
                            target._clTextCountInView = false;
                        }
                    }
                }, {
                    threshold: 0.2
                });
            }

            for(i = 0; i < targets.length; i++) {
                if(repeatOnScroll || !targets[i]._clTextCountPlayed) observeTarget(targets[i]);
            }
        } else {
            bindFallback(true);
        }
    }

    function clean(context) {
        var targets;
        var i;

        targets = collect(context || document);

        for(i = 0; i < targets.length; i++) {
            if(!destroyTextCountLocal(targets[i])) finish(targets[i]);
        }
    }

    function cleanForSave(context) {
        var root = context || document;

        clean(root);
        return cleanInvalid(root);
    }

    function stripTextCountAttrs(el) {
        if(!el) return;

        destroyTextCountLocal(el);

        $(el)
            .removeClass('textCount')
            .removeAttr('data-style data-delay');

        if(!$(el).attr('class')) $(el).removeAttr('class');
    }

    function findTextCountNumberSegment(text) {
        var regexp = /-?\d(?:[\d,.]*\d)?/g;
        var match;

        text = String(text || '');
        while((match = regexp.exec(text)) !== null) {
            if(parseNumberText(match[0], null) !== null) {
                return {
                    text: match[0],
                    start: match.index,
                    end: match.index + match[0].length
                };
            }
        }

        return null;
    }

    function copyTextCountAttrs(source, target) {
        var attrs = ['data-style','data-delay'];
        var i;

        if(!source || !target || !target.setAttribute) return;

        $(target).addClass('textCount');
        for(i = 0; i < attrs.length; i++) {
            if(source.hasAttribute && source.hasAttribute(attrs[i])) {
                target.setAttribute(attrs[i], source.getAttribute(attrs[i]));
            }
        }
    }

    function createTextCountSplitNode(textCount, styleChild, text, keepTextCount) {
        var outer;
        var inner;

        if(text === '') return null;

        if(styleChild && styleChild !== textCount) {
            outer = textCount.cloneNode(false);
            if(keepTextCount) {
                copyTextCountAttrs(textCount, outer);
            } else {
                stripTextCountAttrs(outer);
            }

            inner = styleChild.cloneNode(false);
            inner.textContent = text;

            if(!keepTextCount && outer.nodeName == 'SPAN' && !outer.attributes.length) {
                return inner;
            }

            outer.appendChild(inner);
            return outer;
        }

        outer = textCount.cloneNode(false);
        if(keepTextCount) {
            copyTextCountAttrs(textCount, outer);
        } else {
            stripTextCountAttrs(outer);
        }
        outer.textContent = text;

        if(!keepTextCount && outer.nodeName == 'SPAN' && !outer.attributes.length) {
            return document.createTextNode(text);
        }

        return outer;
    }

    function splitMixedTextCount(target) {
        var text;
        var segment;
        var styleChild;
        var parent;
        var fragment;
        var beforeNode;
        var numberNode;
        var afterNode;

        if(!target || !target.parentNode) return false;

        text = target.textContent || '';
        if(normalizeTextCountText(text) === '') return false;
        if(parseNumberText(normalizeTextCountText(text), null) !== null) return false;

        segment = findTextCountNumberSegment(text);
        if(!segment) return false;

        styleChild = getSingleMeaningfulElementChild(target);
        if(!isTextCountFormattingElement(styleChild) || (styleChild.textContent || '') !== text) {
            styleChild = null;
        }

        fragment = document.createDocumentFragment();
        beforeNode = createTextCountSplitNode(target, styleChild, text.slice(0, segment.start), false);
        numberNode = createTextCountSplitNode(target, styleChild, segment.text, true);
        afterNode = createTextCountSplitNode(target, styleChild, text.slice(segment.end), false);

        if(beforeNode) fragment.appendChild(beforeNode);
        if(numberNode) fragment.appendChild(numberNode);
        if(afterNode) fragment.appendChild(afterNode);

        parent = target.parentNode;
        parent.insertBefore(fragment, target);
        parent.removeChild(target);

        return true;
    }

    function unwrapElement(el) {
        var parent;
        var firstNode;
        var lastNode;

        if(!el || !el.parentNode) return null;

        parent = el.parentNode;
        firstNode = el.firstChild;
        lastNode = el.lastChild;
        while(el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);

        return {
            parent: parent,
            firstNode: firstNode,
            lastNode: lastNode
        };
    }

    function isInvalidTextCount(el) {
        var text;

        if(!el || !$(el).hasClass('textCount')) return false;
        text = normalizeTextCountText(el.textContent || '');
        return text === '' || parseNumberText(text, null) === null;
    }

    function cleanInvalid(context) {
        var targets = collect(context || document);
        var changed = false;
        var target;
        var i;

        for(i = targets.length - 1; i >= 0; i--) {
            target = targets[i];
            if(isTextCountLocalEditing(target)) continue;
            if(!isInvalidTextCount(target)) continue;

            destroyTextCountLocal(target);
            clearRunning(target, false);
            if(splitMixedTextCount(target)) {
                changed = true;
                continue;
            }

            stripTextCountAttrs(target);

            if(target.nodeName == 'SPAN' && !target.attributes.length) {
                unwrapElement(target);
            }

            changed = true;
        }

        return changed;
    }

    window.clTextCount = {
        init: init,
        run: run,
        renderLocal: renderTextCountLocal,
        destroyLocal: destroyTextCountLocal,
        setLocalEditing: setTextCountLocalEditing,
        isLocalEditing: isTextCountLocalEditing,
        clean: clean,
        cleanForSave: cleanForSave,
        cleanInvalid: cleanInvalid,
        stripAttrs: stripTextCountAttrs,
        unwrapElement: unwrapElement
    };

    $(function() {
        setTimeout(function() {
            window.clTextCount.init(document, true);
        }, 0);
    });
})(window, document, jQuery);
