(function(window, document, $) {
    if (window.ITEM_AOS_JS) return;
    window.ITEM_AOS_JS = true;

    let itemAOSPageTransitionSuspended = false;
    let ItemAOSSequence = null;

    /* Settings **************************************************************************************************************/
    const BLOCK_ITEM_AOS_DEFAULTS = Object.freeze({
        t: 0,
        m: 'no-motion',
        d: 700,
        delay: Object.freeze({
            type: 'none',
            step: 0
        })
    });
    const BLOCK_ITEM_AOS_MOTIONS = Object.freeze([
        'no-motion',
        'fade-up',
        'fade-down',
        'fade-right',
        'fade-left',
        'fade-up-right',
        'fade-up-left',
        'fade-down-right',
        'fade-down-left',
        'flip-left',
        'flip-right',
        'flip-up',
        'flip-down',
        'zoom-in',
        'zoom-out',
        'fade-zoom-in'
    ]);

    function getDefaultBlockItemAOS() {
        return {
            t: BLOCK_ITEM_AOS_DEFAULTS.t,
            m: BLOCK_ITEM_AOS_DEFAULTS.m,
            d: BLOCK_ITEM_AOS_DEFAULTS.d,
            delay: {
                type: BLOCK_ITEM_AOS_DEFAULTS.delay.type,
                step: BLOCK_ITEM_AOS_DEFAULTS.delay.step
            }
        };
    }

    function normalizeAosItemNumber(value, min, max, fallback) {
        let number = Number(value);
        if(isNaN(number)) number = fallback;
        if(number < min) number = min;
        if(number > max) number = max;
        return number;
    }
    function getBlockItemAosMotionList() {
        return BLOCK_ITEM_AOS_MOTIONS.slice();
    }
    function normalizeBlockItemAOS(raw) {
        const defaults = getDefaultBlockItemAOS();
        if(!raw || typeof raw != 'object') return defaults;

        let motion = raw.m || defaults.m;
        if(BLOCK_ITEM_AOS_MOTIONS.indexOf(motion) < 0) motion = defaults.m;

        let delay = {...defaults.delay};
        if(raw.delay && typeof raw.delay == 'object') {
            delay.type = (raw.delay.type === 'step') ? 'step' : 'none';
            delay.step = normalizeAosItemNumber(raw.delay.step,0,500,defaults.delay.step);
        } else if(typeof raw.delayStep != 'undefined') {
            delay.type = 'step';
            delay.step = normalizeAosItemNumber(raw.delayStep,0,500,defaults.delay.step);
        }
        if(delay.type !== 'step') delay.step = 0;

        return {
            t: normalizeAosItemNumber(raw.t,0,9999999999999,0),
            m: motion,
            d: normalizeAosItemNumber(raw.d,100,3000,defaults.d),
            delay: delay
        };
    }
    function getBlockItemAOSFromBlockSettings(blockSettings) {
        return normalizeBlockItemAOS(blockSettings && blockSettings.item_aos);
    }
    function getBlockItemAOSFromSiteSettings(siteSettings) {
        return normalizeBlockItemAOS(siteSettings && siteSettings.item_aos && siteSettings.item_aos.all);
    }
    function getEffectiveBlockItemAOSSettings(blockSettings, siteSettings) {
        const siteItemAOS = getBlockItemAOSFromSiteSettings(siteSettings);
        const blockItemAOS = getBlockItemAOSFromBlockSettings(blockSettings);
        if(blockItemAOS.t > siteItemAOS.t && blockItemAOS.t > 0) return blockItemAOS;
        if(siteItemAOS.t > 0) return siteItemAOS;
        return getDefaultBlockItemAOS();
    }

    /* Block capability and effective settings ********************************************************************************/
    function isBlockItemAOSContentsSliderBlock($block, blockSettings) {
        if(!$block || $block.length === 0) return false;

        const blockType = $block.attr('data-type') || '';
        return isContentsSliderListBlock($block.attr('data-id'), blockType, blockSettings);
    }
    function isBlockItemAosExcluded($block, blockSettings) {
        if(!$block || $block.length === 0) return false;

        const blockType = $block.attr('data-type') || '';
        const blockType2 = $block.attr('data-type2') || '';
        if(blockType == 'gallery' && blockType2 == 'premium') return true;
        if(blockType == 'showcase') return isBlockItemAOSShowcaseSliderBlock($block);
        return isBlockItemAOSContentsSliderBlock($block, blockSettings);
    }
    function isBlockItemAOSShowcaseSliderBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'showcase' && ['logo','textSlide'].indexOf($block.attr('data-type2') || '') > -1);
    }
    function isBlockItemAOSShowcaseLogoBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'showcase' && ($block.attr('data-type2') || '') == 'logo');
    }
    function isBlockItemAOSUnsupportedBlock($block) {
        if(!$block || $block.length === 0) return false;

        const blockType = $block.attr('data-type') || '';
        const blockType2 = $block.attr('data-type2') || '';
        if(blockType == 'gallery' && blockType2 == 'premium') return true;
        if(blockType == 'showcase' && !isBlockItemAOSShowcaseSliderBlock($block)) return true;
        return false;
    }
    function hasBlockItemAOSTargets($block, blockSettings) {
        if(!$block || $block.length === 0) return false;
        if(isBlockItemAOSUnsupportedBlock($block)) return false;
        if(isBlockItemAosExcluded($block, blockSettings)) return true;
        return getBlockAOSItems($block, false, blockSettings).length > 0;
    }
    function shouldIgnoreSiteBlockAOSNoMotion($block, blockSettings, siteSettings, siteAos) {
        const siteItemAos = normalizeBlockItemAOS(siteSettings?.item_aos?.all || {});
        const siteItemEnabled = Number(siteItemAos.t || 0) > 0 && siteItemAos.m && siteItemAos.m != 'no-motion';

        return siteItemEnabled
            && siteAos
            && siteAos.m == 'no-motion'
            && Number(siteItemAos.t || 0) >= Number(siteAos.t || 0)
            && !hasBlockItemAOSTargets($block, blockSettings);
    }
    function getBlockItemAOS(target,obj) {
        let $target = $(target);
        const block_id = $target.attr('data-id');

        const opts = {
            site: {},
            block: {},
            ignoreAos: false,
            allowExcluded: false,
            ...(obj ?? {})
        };

        const settings = getBlockAOSSettings(block_id);
        const site_settings = mergeBlockAOSSettings(settings.site, opts.site);
        const block_settings = mergeBlockAOSSettings(settings.block, opts.block);

        if(isBlockItemAOSUnsupportedBlock($target)) {
            return {
                enabled: false,
                source: 'excluded',
                options: normalizeBlockItemAOS(),
                blockSettings: block_settings
            };
        }

        if(!opts.allowExcluded && isBlockItemAosExcluded($target, block_settings)) {
            return {
                enabled: false,
                source: 'excluded',
                options: normalizeBlockItemAOS(),
                blockSettings: block_settings
            };
        }

        const site_item_raw = getBlockItemAOSFromSiteSettings(site_settings);
        const block_item_raw = getBlockItemAOSFromBlockSettings(block_settings);
        const site_time = Number(site_item_raw?.t || 0);
        const block_time = Number(block_item_raw?.t || 0);

        let aos_source = '';
        let aosEnabled = false;
        let aos_opts = getDefaultBlockItemAOS();

        if(!opts.ignoreAos) {
            if(block_time > site_time && block_time > 0) {
                aos_source = 'block';
                aos_opts = block_item_raw;
            } else if(site_time > 0) {
                aos_source = 'site';
                aos_opts = site_item_raw;
            }

            if(aos_source != '') {
                const blockAos = getBlockAOS($target, opts);
                const blockAosTime = Number(blockAos?.options?.t || 0);
                const itemAosTime = Number(aos_opts?.t || 0);
                if(blockAosTime > itemAosTime) {
                    aos_source = 'block_aos';
                    aos_opts = getDefaultBlockItemAOS();
                }
            }

            if(aos_source != '' && aos_opts.m && aos_opts.m != 'no-motion') {
                aosEnabled = true;
            }
        }

        return {
            enabled: aosEnabled,
            source: aos_source,
            options: aos_opts,
            blockSettings: block_settings
        };
    }

    /* Target discovery and cleanup *******************************************************************************************/
    const BLOCK_ITEM_AOS_CLASSES = 'aos-init aos-animate aos-sequence-reset';
    const BLOCK_ITEM_AOS_ATTRS = 'data-aos data-aos-duration data-aos-delay data-aos-once data-aos-owner data-aos-sequence data-aos-sequence-step';
    function clearBlockItemAOSState($items, destroySequence) {
        if(!$items || $items.length === 0) return $items || $();
        if(destroySequence === true && ItemAOSSequence) {
            ItemAOSSequence.destroy(null, $items);
        }
        $items
            .removeClass(BLOCK_ITEM_AOS_CLASSES)
            .removeAttr(BLOCK_ITEM_AOS_ATTRS)
            .each(function() {
                if(this.style && typeof this.style.removeProperty == 'function') {
                    this.style.removeProperty('--aos-delay');
                }
            });
        return $items;
    }
    function flushBlockItemAOSLayout($items) {
        if(!$items || $items.length === 0) return false;
        $items.each(function() {
            if(typeof this.offsetWidth != 'undefined') void this.offsetWidth;
        });
        return true;
    }
    function getBlockItemAOSTargetSelector($block) {
        return getBlockItemAOSPrimarySelector() + ', ' + getBlockItemAOSFallbackSelector($block);
    }
    function getBlockItemAOSPrimarySelector() {
        return '.item, .grid, .form-group, .latest-table-loop .latest-post';
    }
    function getBlockItemAOSFallbackSelector($block) {
        let selector = '[data-edit="true"], .form-submit-wrap, .map-wrap, .map-image, [data-contact-submit], .image-wrap, .img-wrap, .calendar, .quote-box, .gallery-category-wrap, .cl-gcate, .gallery-loadmore, .review-data-loadmore, .tabmenu-content, .tabmenu-list > .tabmenu-btn';
        if(isBlockItemAOSContentsSliderControlBlock($block)) selector += ', ' + getBlockItemAOSContentsSliderControlSelector();
        if(isBlockItemAOSSyncBlock($block)) selector += ', .sync-img-wrap, .slick-wrap, .sync-page-wrap';
        if(isBlockItemAOSContentsInnerBoxBlock($block)) selector += ', .inner-box';
        if(isBlockItemAOSContentsBlock($block)) selector += ', .bg_box.img-wrapper .img-responsive';
        if(isBlockItemAOSOthersBlock($block)) selector += ', [data-dday="true"]';
        if(isBlockItemAOSSnsFeedBlock($block)) selector += ', .post, .data-feed-load-more';
        if(isBlockItemAOSLatestBlock($block)) selector += ', .latest-table-header';
        if(isBlockItemAOSForumBlock($block)) selector += ', .search-box, .tpl-forum-write, .tpl-forum-pagination, .tpl-forum-header-row';
        if(isBlockItemAOSForumGuestbookBlock($block)) selector += ', .list-item, .pagination-box, .default_top, .default_bottom';
        return selector;
    }
    function isBlockItemAOSContentsBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'contents');
    }
    function isBlockItemAOSContentsInnerBoxBlock($block) {
        return ($block && $block.length > 0 && (
            $block.attr('data-case') == 'contents70' ||
            $block.attr('data-case') == 'contents86'
        ));
    }
    function isBlockItemAOSContents139Block($block) {
        return ($block && $block.length > 0 && $block.attr('data-case') == 'contents139');
    }
    function isBlockItemAOSVideoBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'video');
    }
    function isBlockItemAOSVideo16Block(block) {
        return !!(block && block.getAttribute('data-type') === 'video' && block.getAttribute('data-case') === 'video16');
    }
    function getBlockItemAOSContentsSliderControlSelector() {
        return 'div[class*="slider-pagination-"], div[class*="swiper-pagination-"], .slider-nav-btn .slider-nav-aos-target, div[class*="slider-nav-"] .slider-nav-aos-target';
    }
    function isBlockItemAOSContentsSliderControlBlock($block) {
        if(!$block || $block.length === 0) return false;

        const blockType = $block.attr('data-type') || '';
        if($.inArray(blockType, ['contents','image','video','text','sns']) < 0) return false;
        return ($block.find('.swiper').length > 0 && (
            $block.find(getBlockItemAOSContentsSliderControlSelector()).length > 0 ||
            $block.find('.slider-nav-btn > svg, div[class*="slider-nav-"] > svg').length > 0
        ));
    }
    function getBlockItemAOSCaseTargetSelector($block) {
        if(!$block || $block.length === 0) return '';

        let selectors = [];
        if(isBlockItemAOSVideoBlock($block)) selectors = selectors.concat(['.vertical-line', '.link-wrap li']);

        const dataCase = $block.attr('data-case') || '';
        if(dataCase == 'text18') selectors.push('.text-center > img.img-responsive');
        if($.inArray(dataCase, ['text24','text28','text65']) > -1) selectors.push('.text-center');
        if(dataCase == 'text29') selectors = selectors.concat(['.contetns-box', '.contents-box']);
        if(dataCase == 'text69') selectors.push('.row');
        return selectors.join(', ');
    }
    function isBlockItemAOSSyncBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'sync');
    }
    function isBlockItemAOSSnsFeedBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'sns' && $block.attr('data-type2') == 'feed');
    }
    function isBlockItemAOSLatestBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'latest');
    }
    function isBlockItemAOSForumBlock($block) {
        return ($block && $block.length > 0 && (
            $block.attr('data-type') == 'forum' ||
            $block.is('[data-forum-type]') ||
            $block.find('[data-forum-type]').length > 0
        ));
    }
    function isBlockItemAOSForumGuestbookBlock($block) {
        return ($block && $block.length > 0 && (
            ($block.attr('data-type') == 'forum' && $block.attr('data-type2') == 'guestbook') ||
            $block.attr('data-forum-type') == 'guestbook' ||
            $block.find('[data-forum-type="guestbook"], .tpl-forum-guestbook-area').length > 0
        ));
    }
    function isBlockItemAOSTabsBlock($block) {
        return ($block && $block.length > 0 && $block.hasClass('tabs'));
    }
    function isBlockItemAOSGalleryBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'gallery');
    }
	function getBlockTabsInitialItemAOSItems($block) {
		if(!isBlockItemAOSTabsBlock($block)) return $();
		return getBlockTabsCurrentItemAOSItems($block).add(getBlockTabsArrowItemAOSItems($block));
	}
	function getBlockTabsCleanupItemAOSItems($block) {
		if(!isBlockItemAOSTabsBlock($block)) return $();
		return $block.find('.tab-box li.tab[data-order], .tab-editor');
	}
	function getBlockTabsArrowItemAOSItems($block) {
		if(!isBlockItemAOSTabsBlock($block)) return $();
		return $block.find('.arrow-box .arrow');
	}
	function getBlockTabsCurrentItemAOSItems($block, tab) {
		if(!isBlockItemAOSTabsBlock($block)) return $();

		let $items = $block.find('.tab-box li.tab[data-order]');
		if(typeof tab != 'undefined') {
			$items = $items.add(getBlockTabsMatchedEditor($(tab)));
			return $items;
		}

		return $items.add($block.find('.tab-editor.active'));
	}
    function getBlockTabsMatchedEditor($tab) {
        const $block = $tab.closest('.tabs');
        const order = $tab.attr('data-order') || '';
        const name = $.trim($tab.text() || '');
        let $editor = $();

        if(order !== '') {
            $editor = $block.find('.tab-editor.tabs' + order);
        }
        if($editor.length === 0 && name !== '') {
            $editor = $block.find('.tab-editor').filter(function() {
                return ($(this).attr('editor-name') || '') == name;
            });
        }

        const $activeEditor = $editor.filter('.active');
        return ($activeEditor.length > 0) ? $activeEditor : $editor.first();
    }
    function cleanupBlockTabsItemAOS($block) {
        if(!$block || $block.length === 0) return false;

        const $items = getBlockTabsCleanupItemAOSItems($block);
        clearBlockItemAOSState($items, true);

        return true;
    }
    function syncBlockTabsItemAOS($block, itemAos, tab) {
        if(!$block || $block.length === 0) return false;

        cleanupBlockTabsItemAOS($block);

        let $items = getBlockTabsCurrentItemAOSItems($block, tab);
        $items = filterExcludedBlockAOSItems($items);
        if($items.length === 0) {
            return false;
        }

        setBlockItemAOSAttrs($items, itemAos);
        return true;
    }
    function syncBlockTabsItemAOSAfterClick(tab) {
        const $tab = $(tab);
        const $block = $tab.closest('.tabs');
        if($tab.length === 0 || $block.length === 0) {
            return false;
        }

        const itemAos = getBlockItemAOS($block);
        if(!itemAos.enabled) {
            return false;
        }

        const options = normalizeBlockItemAOS(itemAos.options);
        if(!options.m || options.m == 'no-motion') {
            return false;
        }

        const $editor = getBlockTabsMatchedEditor($tab);
        const $oldEditors = $block.find('.tab-editor[data-aos]').not($editor);
        const editorSynced = ($editor.length > 0 && $editor.attr('data-aos') == options.m);
        if(editorSynced && $oldEditors.length === 0) {
            return false;
        }

        return syncBlockTabsItemAOS($block, options, tab);
    }
    function isBlockItemAOSOthersBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'others');
    }
    function isBlockItemAOSDividersBlock($block) {
        return ($block && $block.length > 0 && $block.attr('data-type') == 'dividers');
    }
    function getBlockDividerItemAOSItems($block) {
        const selectors = ['.divider-box', '.inner-box', '.no-padding', '.row'];
        for(let i = 0; i < selectors.length; i++) {
            const $items = filterExcludedBlockAOSItems($block.find(selectors[i]));
            if($items.length > 0) return $items;
        }
        return $();
    }
    function getBlockItemAOSExcludeSelector() {
        return '.swiper-slide-duplicate, .plus-slide, .swiper-slide-invisible-blank, .delete, .slick-cloned';
    }
    function filterExcludedBlockAOSItems($items) {
        if(!$items || $items.length === 0) return $();

        const excludeSelector = getBlockItemAOSExcludeSelector();
        return $items.filter(function() {
            return $(this).closest(excludeSelector).length === 0;
        });
    }
    function filterNestedBlockAOSItems($items, itemSelector) {
        if(!$items || $items.length === 0) return $();

        itemSelector = itemSelector || getBlockItemAOSTargetSelector();
        return $items.filter(function() {
            const $parentTarget = $(this).parent().closest(itemSelector);
            return ($parentTarget.length === 0 || !$items.is($parentTarget));
        });
    }
    function filterLeafBlockAOSItems($items, itemSelector) {
        if(!$items || $items.length === 0) return $();

        itemSelector = itemSelector || getBlockItemAOSTargetSelector();
        return $items.filter(function() {
            const $childTarget = $(this).find(itemSelector).filter(function() {
                return $items.is(this);
            });
            return $childTarget.length === 0;
        });
    }
    function getBlockAOSQuoteBoxTarget($quoteBox) {
        if(!$quoteBox || $quoteBox.length === 0) return $();

        const $parent = $quoteBox.parent();
        if($parent.length > 0) {
            const $quoteParts = $parent.children('.quote-box, .quote-line');
            if($quoteParts.length > 1 && $parent.children().not('.quote-box, .quote-line').length === 0) {
                return $parent;
            }
        }

        return $quoteBox;
    }
    function getBlockAOSQuoteBoxItems($block) {
        if(!$block || $block.length === 0) return $();

        let $items = $();
        filterExcludedBlockAOSItems($block.find('.quote-box')).each(function() {
            $items = $items.add(getBlockAOSQuoteBoxTarget($(this)));
        });

        return filterNestedBlockAOSItems($items, '.quote-box');
    }
    function filterBlockAOSItemsInsideQuoteBox($items, $quoteBoxItems) {
        if(!$items || $items.length === 0 || !$quoteBoxItems || $quoteBoxItems.length === 0) return $items || $();

        return $items.filter(function() {
            const item = this;
            let isInsideQuoteTarget = false;

            $quoteBoxItems.each(function() {
                if(this !== item && $.contains(this, item)) {
                    isInsideQuoteTarget = true;
                    return false;
                }
            });

            return !isInsideQuoteTarget;
        });
    }
    function getBlockAOSGToolbarItems($block) {
        if(!isBlockItemAOSGalleryBlock($block)) return $();

        let $gtoolbar = $block.find('.cl-gtoolbar');
        if($gtoolbar.length === 0) {
            $gtoolbar = $block.closest('.elem').find('.cl-gtoolbar');
        }
        if($gtoolbar.length === 0) return $();

        const $gcateItems = filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($gtoolbar.filter('.cl-gcate').add($gtoolbar.find('.cl-gcate'))),
            '.cl-gcate'
        );
        if($gcateItems.length > 0) return $gcateItems;

        return filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($gtoolbar.filter('.gallery-category-wrap').add($gtoolbar.find('.gallery-category-wrap'))),
            '.gallery-category-wrap'
        );
    }
    function filterBlockAOSItemsInsideGToolbar($items, $gtoolbarItems) {
        if(!$items || $items.length === 0 || !$gtoolbarItems || $gtoolbarItems.length === 0) return $items || $();

        return $items.filter(function() {
            const item = this;
            let isInsideGToolbarTarget = false;

            $gtoolbarItems.each(function() {
                if(this !== item && $.contains(this, item)) {
                    isInsideGToolbarTarget = true;
                    return false;
                }
            });

            return !isInsideGToolbarTarget;
        });
    }
    function getBlockAOSContentsSliderControlItems($block) {
        if(!isBlockItemAOSContentsSliderControlBlock($block)) return $();

        ensureBlockAOSContentsSliderNavTargets($block);
        clearBlockAOSContentsSliderNavWrapperAttrs($block);
        const selector = getBlockItemAOSContentsSliderControlSelector();
        return filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($block.find(selector)).filter(function() {
                const $item = $(this);
                return !$item.is('.swiper-pagination-bullet')
                    && $item.closest('.swiper-slide, .slick-slide, .slick-cloned, .swiper-slide-invisible-blank, .plus-slide, .delete').length === 0;
            }),
            selector
        );
    }
    function ensureBlockAOSContentsSliderNavTargets($block) {
        if(!$block || $block.length === 0) return false;

        $block.find('.slider-nav-btn, div[class*="slider-nav-"]').each(function() {
            const $nav = $(this);
            let $target = $nav.children('.slider-nav-aos-target').first();

            if($target.length === 0) {
                const $svg = $nav.children('svg');
                if($svg.length === 0) return;

                $svg.wrap('<span class="slider-nav-aos-target"></span>');
                $target = $nav.children('.slider-nav-aos-target').first();
            }

            $target.css({
                display: 'block',
                width: '100%',
                height: '100%'
            });
            $target.children('svg').css('display', 'block');
        });
        return true;
    }
    function clearBlockAOSContentsSliderNavWrapperAttrs($block) {
        if(!$block || $block.length === 0) return false;

        clearBlockItemAOSState($block.find('.slider-nav-btn, div[class*="slider-nav-"], .slider-nav-btn svg, div[class*="slider-nav-"] svg'));
        return true;
    }
    function getBlockAOSSyncWrapperItems($block) {
        if(!isBlockItemAOSSyncBlock($block)) return $();

        const selector = '.sync-img-wrap, .slick-wrap, .sync-page-wrap';
        return filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($block.find(selector)),
            selector
        );
    }
    function filterBlockAOSItemsInsideSyncWrappers($items, $syncWrapperItems) {
        if(!$items || $items.length === 0 || !$syncWrapperItems || $syncWrapperItems.length === 0) return $items || $();

        return $items.filter(function() {
            const $item = $(this);
            const $syncWrapper = $item.closest('.sync-img-wrap, .slick-wrap, .sync-page-wrap');
            return ($syncWrapper.length === 0 || $item.is($syncWrapper) || !$syncWrapperItems.is($syncWrapper));
        });
    }
    function getBlockAOSContentsInnerBoxItems($block) {
        if(!isBlockItemAOSContentsInnerBoxBlock($block)) return $();

        return filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($block.find('.inner-box')),
            '.inner-box'
        );
    }
    function getBlockAOSCaseTargetItems($block) {
        const selector = getBlockItemAOSCaseTargetSelector($block);
        if(selector === '') return $();

        return filterNestedBlockAOSItems(
            filterExcludedBlockAOSItems($block.find(selector)),
            selector
        );
    }
    function filterBlockAOSItemsInsideCaseTargets($items, $caseTargetItems) {
        if(!$items || $items.length === 0 || !$caseTargetItems || $caseTargetItems.length === 0) return $items || $();

        return $items.filter(function() {
            const item = this;
            let isInsideCaseTarget = false;

            $caseTargetItems.each(function() {
                if(this !== item && $.contains(this, item)) {
                    isInsideCaseTarget = true;
                    return false;
                }
            });

            return !isInsideCaseTarget;
        });
    }
    function filterBlockAOSItemsInsideContentsInnerBox($items, $innerBoxItems) {
        if(!$items || $items.length === 0 || !$innerBoxItems || $innerBoxItems.length === 0) return $items || $();

        return $items.filter(function() {
            const item = this;
            let isInsideInnerBox = false;

            $innerBoxItems.each(function() {
                if(this !== item && $.contains(this, item)) {
                    isInsideInnerBox = true;
                    return false;
                }
            });

            return !isInsideInnerBox;
        });
    }
    function filterBlockAOSContents139CaptionItems($items, $block) {
        if(!$items || $items.length === 0 || !isBlockItemAOSContents139Block($block)) return $items || $();

        return $items.filter(function() {
            return !$(this).is('.cl_caption');
        });
    }
    function filterBlockAOSSlickVisibleItems($items) {
        if(!$items || $items.length === 0) return $();

        return $items.filter(function() {
            const $item = $(this);
            if($item.closest('[data-type="sync"]').length === 0) return true;

            const $slickSlide = $item.closest('.slick-slide');
            if($slickSlide.length === 0) return true;

            const $slick = $slickSlide.closest('.slick');
            if($slick.length === 0 || !$slick.hasClass('slick-initialized')) return true;

            return $slickSlide.hasClass('slick-active');
        });
    }
    function expandBlockTabContentItemAOSItems($items) {
        if(!$items || $items.length === 0) return $();

        let $expanded = $();
        $items.each(function() {
            const $item = $(this);
            if($item.hasClass('item') && $item.hasClass('tab-content')) {
                const $children = filterExcludedBlockAOSItems($item.children());
                if($children.length > 0) {
                    $expanded = $expanded.add($children);
                    return;
                }
            }
            $expanded = $expanded.add($item);
        });

        return $expanded;
    }
    function clearBlockTabContentItemAOS($block) {
        if(!$block || $block.length === 0) return false;

        const $items = $block.find('.item.tab-content');
        clearBlockItemAOSState($items, true);

        return true;
    }
    function hasBlockAOSDataEditTransformConflict($item) {
        if(!$item || $item.length === 0 || !$item.is('[data-edit="true"], .image-wrap')) return false;

        const transform = $.trim($item.css('transform') || '');
        return (transform !== '' && transform !== 'none');
    }
    function shouldPromoteBlockAOSDataEditByStructure($item) {
        if(!$item || $item.length === 0 || !$item.is('[data-edit="true"]')) return false;
        return ($item.hasClass('cl_caption') && $item.closest('[data-leftright="true"]').length > 0);
    }
    function clearBlockAOSAttrsFromPromotedSource($item) {
        if(!$item || $item.length === 0) return false;

        clearBlockItemAOSState($item);
        return true;
    }
    function getBlockAOSPromotedDataEditTarget($item) {
        const hasTransformConflict = hasBlockAOSDataEditTransformConflict($item);
        const shouldPromoteByStructure = shouldPromoteBlockAOSDataEditByStructure($item);

        if(!hasTransformConflict && !shouldPromoteByStructure) {
            return $item;
        }

        const parentSelector = '.left-wrap, .right-wrap, .txt-column, .text-column, .text-box, .img-box, .img-column, .content-box, [class*="col-"]';
        const stopSelector = '.element, .container, .container-fluid, .row';
        const primarySelector = getBlockItemAOSPrimarySelector();
        let $parent = $item.parent();

        while($parent.length > 0) {
            if($parent.is(stopSelector)) break;
            if($parent.is(parentSelector) && $parent.find(primarySelector).length === 0) {
                clearBlockAOSAttrsFromPromotedSource($item);
                return $parent;
            }
            $parent = $parent.parent();
        }

        return $item;
    }
    function resolveBlockAOSFallbackTargets($items) {
        if(!$items || $items.length === 0) return $();

        let $resolved = $();
        $items.each(function() {
            $resolved = $resolved.add(getBlockAOSPromotedDataEditTarget($(this)));
        });

        return $resolved;
    }
    function filterBlockAOSFallbackItems($items, fallbackSelector, $primaryItems) {
        if(!$items || $items.length === 0) return $();

        const primarySelector = getBlockItemAOSPrimarySelector();
        const useFinalPrimaryItems = (typeof $primaryItems != 'undefined');
        fallbackSelector = fallbackSelector || getBlockItemAOSFallbackSelector();
        return filterNestedBlockAOSItems($items, fallbackSelector).filter(function() {
            const $item = $(this);
            const $parentPrimary = $item.parent().closest(primarySelector);
            const $childPrimary = $item.find(primarySelector).filter(function() {
                return !useFinalPrimaryItems || $primaryItems.is(this);
            });

            if($parentPrimary.length > 0 && (!useFinalPrimaryItems || $primaryItems.is($parentPrimary))) return false;
            if($childPrimary.length > 0) return false;
            return true;
        });
    }
    function filterBlockAOSItemsInsideContainerTargets($items, targets) {
        $items = filterBlockAOSItemsInsideQuoteBox($items, targets.quoteBox);
        $items = filterBlockAOSItemsInsideGToolbar($items, targets.gtoolbar);
        $items = filterBlockAOSItemsInsideContentsInnerBox($items, targets.contentsInnerBox);
        $items = filterBlockAOSItemsInsideCaseTargets($items, targets.caseTarget);
        return filterBlockAOSItemsInsideSyncWrappers($items, targets.syncWrapper);
    }
    function collectBlockItemAOSTargets($block, options) {
        if(!$block || $block.length === 0) return $();

        const opts = {
            includeHiddenSlick: false,
            excludeBlock: null,
            getDividerItems: getBlockDividerItemAOSItems,
            getTabsInitialItems: getBlockTabsInitialItemAOSItems,
            ...(options || {})
        };
        opts.includeHiddenSlick = (opts.includeHiddenSlick === true) ? true : false;

        let $items = $();
        $block.each(function() {
            const $targetBlock = $(this);
            if(typeof opts.excludeBlock == 'function' && opts.excludeBlock($targetBlock)) return;

            if(isBlockItemAOSDividersBlock($targetBlock)) {
                $items = $items.add(opts.getDividerItems($targetBlock));
            } else if(isBlockItemAOSTabsBlock($targetBlock)) {
                $items = $items.add(filterExcludedBlockAOSItems(opts.getTabsInitialItems($targetBlock)));
            } else {
                const $quoteBoxItems = getBlockAOSQuoteBoxItems($targetBlock);
                const $gtoolbarItems = getBlockAOSGToolbarItems($targetBlock);
                const $contentsSliderControlItems = getBlockAOSContentsSliderControlItems($targetBlock);
                const $contentsInnerBoxItems = getBlockAOSContentsInnerBoxItems($targetBlock);
                const $caseTargetItems = getBlockAOSCaseTargetItems($targetBlock);
                const $syncWrapperItems = getBlockAOSSyncWrapperItems($targetBlock);
                const containerTargets = {
                    quoteBox: $quoteBoxItems,
                    gtoolbar: $gtoolbarItems,
                    contentsInnerBox: $contentsInnerBoxItems,
                    caseTarget: $caseTargetItems,
                    syncWrapper: opts.includeHiddenSlick ? $() : $syncWrapperItems
                };
                const $primaryItems = expandBlockTabContentItemAOSItems(
                    filterBlockAOSItemsInsideContainerTargets(
                        filterLeafBlockAOSItems(
                            filterExcludedBlockAOSItems($targetBlock.find(getBlockItemAOSPrimarySelector())),
                            getBlockItemAOSPrimarySelector()
                        ),
                        containerTargets
                    )
                );
                const fallbackSelector = getBlockItemAOSFallbackSelector($targetBlock);
                const $fallbackItems = resolveBlockAOSFallbackTargets(
                    filterBlockAOSItemsInsideContainerTargets(
                        filterBlockAOSFallbackItems(
                            filterBlockAOSContents139CaptionItems(
                                filterExcludedBlockAOSItems($targetBlock.find(fallbackSelector)),
                                $targetBlock
                            ),
                            fallbackSelector,
                            $primaryItems
                        ),
                        containerTargets
                    )
                );
                $items = $items.add($quoteBoxItems).add($gtoolbarItems).add($contentsSliderControlItems).add($contentsInnerBoxItems).add($caseTargetItems).add($syncWrapperItems).add($primaryItems).add($fallbackItems);
            }
        });
        return opts.includeHiddenSlick ? $items : filterBlockAOSSlickVisibleItems($items);
    }
    function getBlockAOSItems($block, includeExcluded, blockSettings) {
        includeExcluded = (includeExcluded === true) ? true : false;

        return collectBlockItemAOSTargets($block, {
            includeHiddenSlick: includeExcluded,
            excludeBlock: function($targetBlock) {
                return (!includeExcluded && isBlockItemAosExcluded($targetBlock, blockSettings));
            }
        });
    }
    // Public target helpers used outside item_aos.js.
    const ItemAOSTargets = {
        getExcludeSelector: getBlockItemAOSExcludeSelector,
        filterExcludedItems: filterExcludedBlockAOSItems,
        getInitialSliderItems: getInitialSliderItemAOSItems,
        clearTabContentItemAttrs: clearBlockTabContentItemAOS,
        sortItemsByVisualPosition: sortBlockAOSItemsByVisualPosition,
        collect: collectBlockItemAOSTargets
    };

    /* AOS library adapter ****************************************************************************************************/
    function getBlockAOSLayoutRect(element) {
        if(!element) return null;

        const width = Number(element.offsetWidth || 0);
        const height = Number(element.offsetHeight || 0);
        if(width === 0 && height === 0) {
            if(typeof element.getBoundingClientRect != 'function') return null;
            return element.getBoundingClientRect();
        }

        let top = 0;
        let left = 0;
        let node = element;
        while(node) {
            top += Number(node.offsetTop || 0);
            left += Number(node.offsetLeft || 0);
            node = node.offsetParent;
        }

        const scrollTop = Math.max(0, Number(window.pageYOffset || document.documentElement.scrollTop || 0));
        const scrollLeft = Math.max(0, Number(window.pageXOffset || document.documentElement.scrollLeft || 0));
        top -= scrollTop;
        left -= scrollLeft;

        return {
            top: top,
            right: left + width,
            bottom: top + height,
            left: left,
            width: width,
            height: height
        };
    }
    (function(window, document) {
        'use strict';

        const ADAPTER_FLAG = '__clItemAOSAdapterInstalled';

        function runWithoutItemAOSTargets(callback, context, args) {
            const originalQuerySelectorAll = document.querySelectorAll;
            const hadOwnQuerySelectorAll = Object.prototype.hasOwnProperty.call(document, 'querySelectorAll');

            // AOS 2.3.1 collects its targets with querySelectorAll('[data-aos]').
            // Exclude item-owned targets from that collection without removing their
            // data-aos attributes: doing so interrupts in-flight CSS transforms.
            document.querySelectorAll = function(selector) {
                const nodes = originalQuerySelectorAll.apply(this, arguments);
                if(this !== document || selector !== '[data-aos]') return nodes;
                return Array.prototype.filter.call(nodes, function(node) {
                    return node.getAttribute('data-aos-owner') !== 'item';
                });
            };
            try {
                return callback.apply(context, args);
            } finally {
                if(hadOwnQuerySelectorAll) document.querySelectorAll = originalQuerySelectorAll;
                else delete document.querySelectorAll;
            }
        }

        function wrapAOSMethod(aos, methodName) {
            const original = aos[methodName];
            if(typeof original != 'function') return;

            aos[methodName] = function() {
                return runWithoutItemAOSTargets(original, this, arguments);
            };
        }

        function installItemAOSAOSAdapter() {
            const aos = window.AOS;
            if(!aos || aos[ADAPTER_FLAG]) return false;

            wrapAOSMethod(aos, 'init');
            wrapAOSMethod(aos, 'refreshHard');
            aos[ADAPTER_FLAG] = true;

            // The editor can initialize AOS before this file is loaded. Rebuild that cache once
            // so an already collected item effect is handed over to the item sequence controller.
            if(window.AOSInited && typeof aos.refreshHard == 'function') aos.refreshHard();
            return true;
        }

        installItemAOSAOSAdapter();
    })(window, document);
    (function(window, document, $) {
        'use strict';

        if(ItemAOSSequence || !$) return;

        const ITEM_SELECTOR = '.element [data-aos-owner="item"][data-aos]';
        const RESET_CLASS = 'aos-sequence-reset';
        const itemStates = new WeakMap();
        const blockSequenceStates = new WeakMap();
        const registeredItems = new Set();
        const registeredBlocks = new Set();
        const pendingBlocks = new Set();
        let batchFrame = null;
        let viewportRefreshTimer = null;
        let lastScrollPosition = Math.max(0, Number(window.pageYOffset || document.documentElement.scrollTop || 0));
        let initialViewportReady = document.readyState === 'complete';
        let initialPaintObserver = null;

        function requestFrame(callback) {
            if(typeof window.requestAnimationFrame == 'function') return window.requestAnimationFrame(callback);
            return window.setTimeout(callback, 16);
        }

        function getState(item) {
            let state = itemStates.get(item);
            if(!state) {
                state = {
                    phase: 'hidden',
                    block: null,
                    startTimer: null,
                    completeTimer: null,
                    token: null,
                    startAt: 0
                };
                itemStates.set(item, state);
            }
            return state;
        }

        function clearStateTimers(state) {
            if(state && state.startTimer) window.clearTimeout(state.startTimer);
            if(state && state.completeTimer) window.clearTimeout(state.completeTimer);
            if(state) {
                state.startTimer = null;
                state.completeTimer = null;
            }
        }

        function getTime() {
            if(window.performance && typeof window.performance.now == 'function') return window.performance.now();
            return Date.now();
        }

        function getRect(item) {
            return getBlockAOSLayoutRect(item);
        }

        function hasLayout(rect) {
            return !!(rect && rect.width > 0 && rect.height > 0);
        }

        function isVisible(rect) {
            if(!hasLayout(rect)) return false;
            const viewportWidth = Math.max(1, Number(window.innerWidth || document.documentElement.clientWidth || 0));
            const viewportHeight = Math.max(1, Number(window.innerHeight || document.documentElement.clientHeight || 0));
            return rect.bottom > 0
                && rect.top < viewportHeight
                && rect.right > 0
                && rect.left < viewportWidth;
        }

        function isManagedItem(item) {
            return !!(item && item.isConnected && item.matches && item.matches(ITEM_SELECTOR));
        }

        function getBlock(item) {
            return item && typeof item.closest == 'function' ? item.closest('.element') : null;
        }

        function getDelayStep(item) {
            return Math.max(0, Number(item.getAttribute('data-aos-sequence-step')) || 0);
        }

        function getDuration(item) {
            return Math.max(0, Number(item.getAttribute('data-aos-duration')) || 400);
        }

        function setDelay(item, delay) {
            if(item && item.style) item.style.setProperty('--aos-delay', Math.max(0, delay) + 'ms');
        }

        function clearScheduledItem(item) {
            const state = getState(item);
            clearStateTimers(state);
            state.token = null;
            state.startAt = 0;
            return state;
        }

        // Keep ownership and cleanup local to each block instead of rescanning every registered item.
        function getBlockSequenceState(block, create) {
            let state = blockSequenceStates.get(block);
            if(!state && create !== false) {
                state = {
                    items: new Set(),
                    planToken: null,
                    planning: false,
                    requestedItems: new Set()
                };
                blockSequenceStates.set(block, state);
                registeredBlocks.add(block);
            }
            return state;
        }

        function clearBlockSequenceState(block, state) {
            state = state || getBlockSequenceState(block, false);
            if(!state || state.items.size > 0) return false;

            state.planToken = null;
            state.planning = false;
            state.requestedItems.clear();
            pendingBlocks.delete(block);
            registeredBlocks.delete(block);
            blockSequenceStates.delete(block);
            return true;
        }

        function setItemBlock(item, state, block) {
            const previousBlock = state.block;
            if(previousBlock === block) {
                if(block) getBlockSequenceState(block).items.add(item);
                return block;
            }

            if(previousBlock) {
                const previousBlockState = getBlockSequenceState(previousBlock, false);
                if(previousBlockState) {
                    previousBlockState.items.delete(item);
                    previousBlockState.requestedItems.delete(item);
                    clearBlockSequenceState(previousBlock, previousBlockState);
                }
            }

            state.block = block || null;
            if(block) getBlockSequenceState(block).items.add(item);
            return state.block;
        }

        function stopTrackingItem(item) {
            if(!item) return null;
            const state = clearScheduledItem(item);
            registeredItems.delete(item);
            setItemBlock(item, state, null);
            return state;
        }

        function resetItem(item) {
            if(!isManagedItem(item)) return false;
            const state = clearScheduledItem(item);
            setDelay(item, 0);
            item.classList.add(RESET_CLASS);
            item.classList.remove('aos-animate');
            state.phase = 'hidden';
            setItemBlock(item, state, getBlock(item));
            return true;
        }

        function showItemImmediately(item) {
            if(!isManagedItem(item)) return false;
            const state = clearScheduledItem(item);
            setDelay(item, 0);
            item.classList.add(RESET_CLASS);
            item.classList.add('aos-animate');
            state.phase = 'shown';
            setItemBlock(item, state, getBlock(item));

            requestFrame(function() {
                if(!isManagedItem(item) || getState(item).phase !== 'shown') return;
                item.classList.remove(RESET_CLASS);
            });
            return true;
        }

        function sortItems(items) {
            if(items.length < 2) return items;
            return sortBlockAOSItemsByVisualPosition($(items)).toArray();
        }

        // Build and commit one visual-order sequence without changing its existing frame timing.
        function getLatestActiveStartAt(blockState) {
            let latestStartAt = 0;
            blockState.items.forEach(function(item) {
                if(!isManagedItem(item)) return;
                const state = getState(item);
                if((state.phase === 'scheduled' || state.phase === 'animating') && state.startAt > latestStartAt) {
                    latestStartAt = state.startAt;
                }
            });
            return latestStartAt;
        }

        function getParallelSequenceIndexes(items) {
            if(!items || items.length < 2) return null;

            const rowTolerance = 4;
            const rows = [];
            items.forEach(function(item) {
                const rect = getRect(item);
                if(!hasLayout(rect)) return;

                let row = rows[rows.length - 1];
                if(!row || Math.abs(rect.top - row.top) > rowTolerance) {
                    row = {top: rect.top, items: []};
                    rows.push(row);
                }
                row.items.push({item: item, left: rect.left});
            });

            if(!rows.some(function(row) { return row.items.length > 1; })) return null;

            const indexes = new Map();
            rows.forEach(function(row) {
                row.items.sort(function(a, b) { return a.left - b.left; });
                row.items.forEach(function(entry, index) {
                    indexes.set(entry.item, index);
                });
            });
            return indexes;
        }

        function scheduleItemState(item, state, token, startAt, delay) {
            const duration = getDuration(item);
            state.startAt = startAt;
            state.phase = delay <= 0 ? 'animating' : 'scheduled';

            if(state.phase === 'scheduled') {
                state.startTimer = window.setTimeout(function() {
                    const currentState = getState(item);
                    if(currentState.token !== token || currentState.phase !== 'scheduled') return;
                    currentState.startTimer = null;
                    currentState.phase = 'animating';
                }, delay);
            }

            state.completeTimer = window.setTimeout(function() {
                const completedState = getState(item);
                if(completedState.token !== token) return;
                completedState.phase = 'shown';
                completedState.token = null;
                completedState.startTimer = null;
                completedState.completeTimer = null;
                completedState.startAt = 0;
                setDelay(item, 0);
            }, delay + duration + 80);
        }

        function runBlockPlan(block, blockState) {
            const sortedItems = sortItems(Array.from(blockState.requestedItems).filter(function(item) {
                const state = getState(item);
                return registeredItems.has(item) && isManagedItem(item) && state.block === block;
            }));
            blockState.requestedItems.clear();
            if(sortedItems.length === 0) return;

            const planToken = {};
            const entries = [];
            blockState.planToken = planToken;
            blockState.planning = true;

            sortedItems.forEach(function(item) {
                const state = clearScheduledItem(item);
                state.phase = 'starting';
                state.block = block;
                state.token = {};
                setDelay(item, 0);
                item.classList.add(RESET_CLASS);
                item.classList.remove('aos-animate');
                entries.push({item: item, token: state.token});
            });

            requestFrame(function() {
                if(blockSequenceStates.get(block) !== blockState || blockState.planToken !== planToken) return;

                const preparedEntries = entries.filter(function(entry) {
                    const state = getState(entry.item);
                    if(!isManagedItem(entry.item) || state.block !== block || state.token !== entry.token || state.phase !== 'starting') return false;
                    entry.item.classList.remove(RESET_CLASS);
                    return true;
                });
                if(preparedEntries.length === 0) {
                    blockState.planning = false;
                    if(blockState.requestedItems.size > 0) runBlockPlan(block, blockState);
                    return;
                }

                requestFrame(function() {
                    if(blockSequenceStates.get(block) !== blockState || blockState.planToken !== planToken) return;

                    const commitTime = getTime();
                    const step = getDelayStep(preparedEntries[0].item);
                    // video16 cards form one sequence even when they wrap onto another row.
                    const parallelIndexes = isBlockItemAOSVideo16Block(block) ? null : getParallelSequenceIndexes(preparedEntries.map(function(entry) {
                        return entry.item;
                    }));
                    const latestStartAt = parallelIndexes ? 0 : getLatestActiveStartAt(blockState);
                    let nextStartAt = latestStartAt > 0
                        ? Math.max(commitTime, latestStartAt + step)
                        : commitTime;

                    preparedEntries.forEach(function(entry) {
                        const item = entry.item;
                        const state = getState(item);
                        if(!isManagedItem(item) || state.block !== block || state.token !== entry.token || state.phase !== 'starting') return;

                        const startAt = parallelIndexes
                            ? commitTime + ((parallelIndexes.get(item) || 0) * getDelayStep(item))
                            : nextStartAt;
                        const delay = Math.max(0, startAt - commitTime);
                        setDelay(item, delay);
                        item.classList.add('aos-animate');
                        scheduleItemState(item, state, entry.token, startAt, delay);
                        if(!parallelIndexes) nextStartAt += getDelayStep(item);
                    });

                    blockState.planning = false;
                    if(blockState.requestedItems.size > 0) {
                        runBlockPlan(block, blockState);
                    }
                });
            });
        }

        function planBlockItems(block, items) {
            if(!items || items.length === 0) return;

            const blockState = getBlockSequenceState(block);
            items.forEach(function(item) {
                const state = getState(item);
                if(state.block !== block || !blockState.items.has(item)) return;
                const phase = state.phase;
                if(phase === 'hidden') blockState.requestedItems.add(item);
            });
            if(blockState.requestedItems.size === 0) return;
            if(blockState.planning) return;
            runBlockPlan(block, blockState);
        }

        // Reconcile detached or moved items only within the affected block.
        function collectBlockItems(block, blockState) {
            const items = [];
            Array.from(blockState.items).forEach(function(item) {
                if(!registeredItems.has(item) || !isManagedItem(item)) {
                    stopTrackingItem(item);
                    return;
                }

                const state = getState(item);
                const currentBlock = getBlock(item);
                if(currentBlock !== block) {
                    setItemBlock(item, state, currentBlock);
                    if(currentBlock) scheduleBatch(currentBlock);
                    return;
                }

                items.push(item);
            });
            clearBlockSequenceState(block, blockState);
            return items;
        }

        function flushBatch() {
            batchFrame = null;
            if(itemAOSPageTransitionSuspended) return;

            const blocks = Array.from(pendingBlocks);
            pendingBlocks.clear();

            blocks.forEach(function(block) {
                const blockState = getBlockSequenceState(block, false);
                if(!blockState) return;

                const blockItems = collectBlockItems(block, blockState);
                if(blockItems.length === 0) return;
                const sortedBlockItems = sortItems(blockItems);
                const groupItems = [];
                // Start ordinary blocks only after the first page paint, while keeping the
                // forum's existing early path for asynchronously populated lists.
                const canStartVisibleItems = !block.classList.contains('preloading') && (initialViewportReady || (
                    document.readyState !== 'loading'
                    && isBlockItemAOSForumBlock($(block))
                ));
                const viewportHeight = Math.max(1, Number(window.innerHeight || document.documentElement.clientHeight || 0));
                sortedBlockItems.forEach(function(item) {
                    const state = getState(item);
                    const rect = getRect(item);
                    if(isVisible(rect)) {
                        if(canStartVisibleItems && state.phase === 'hidden') groupItems.push(item);
                    } else if(hasLayout(rect) && rect.bottom <= 0) {
                        if(state.phase !== 'shown') showItemImmediately(item);
                    } else if(!hasLayout(rect) || rect.top >= viewportHeight) {
                        if(state.phase !== 'hidden') resetItem(item);
                    }
                });

                if(groupItems.length > 0) planBlockItems(block, groupItems);
            });
        }

        function scheduleBatch(block) {
            if(!block || !getBlockSequenceState(block, false)) return;
            pendingBlocks.add(block);
            if(itemAOSPageTransitionSuspended) return;
            if(batchFrame !== null) return;
            batchFrame = requestFrame(flushBatch);
        }

        function scheduleAllBlocks() {
            Array.from(registeredBlocks).forEach(scheduleBatch);
        }

        // Discover newly rendered targets, then hand viewport changes to the block scheduler.
        function registerNewItems() {
            const $items = resolveItems(document).filter(function() {
                return !registeredItems.has(this);
            });
            if($items.length > 0) register(null, $items);
        }

        function refreshViewport() {
            registerNewItems();
            scheduleAllBlocks();

            requestFrame(function() {
                registerNewItems();
                scheduleAllBlocks();
            });

            clearTimeout(viewportRefreshTimer);
            viewportRefreshTimer = setTimeout(function() {
                viewportRefreshTimer = null;
                registerNewItems();
                scheduleAllBlocks();
            }, 120);
        }

        function onScroll() {
            const scrollPosition = Math.max(0, Number(window.pageYOffset || document.documentElement.scrollTop || 0));
            if(scrollPosition === lastScrollPosition) return;
            lastScrollPosition = scrollPosition;
            scheduleAllBlocks();
        }

        function onScrollEnd() {
            scheduleAllBlocks();
        }

        function releaseInitialViewport() {
            if(initialViewportReady) return;
            initialViewportReady = true;
            if(initialPaintObserver) {
                initialPaintObserver.disconnect();
                initialPaintObserver = null;
            }
            scheduleAllBlocks();
        }

        function waitForInitialPaint() {
            if(initialViewportReady) return;

            // DOMContentLoaded may precede the first visible frame by several seconds.
            // Load is both a fallback and a second scan for blocks still preloading at paint.
            window.addEventListener('load', function() {
                if(initialViewportReady) scheduleAllBlocks();
                else requestFrame(releaseInitialViewport);
            }, {once: true});
            if(!window.PerformanceObserver) return;

            try {
                const paintObserver = new window.PerformanceObserver(function(entries) {
                    if(!entries.getEntries().some(function(entry) { return entry.name === 'first-contentful-paint'; })) return;
                    paintObserver.disconnect();
                    initialPaintObserver = null;
                    // Let the hidden item state be painted before starting its transition.
                    requestFrame(releaseInitialViewport);
                });
                initialPaintObserver = paintObserver;
                paintObserver.observe({type: 'paint', buffered: true});
            } catch(error) {
                // The load listener above still releases the initial viewport.
                initialPaintObserver = null;
            }
        }

        function resolveItems(target, items) {
            let $items;
            if(typeof items != 'undefined') {
                $items = $(items).filter('[data-aos-owner="item"][data-aos]');
            } else {
                const $target = $(target || document);
                $items = $target.filter('[data-aos-owner="item"][data-aos]')
                    .add($target.find('[data-aos-owner="item"][data-aos]'));
            }
            return $items;
        }

        function register(target, items) {
            const $items = resolveItems(target, items);
            const affectedBlocks = new Set();

            $items.each(function() {
                const state = clearScheduledItem(this);
                registeredItems.add(this);
                state.phase = 'hidden';
                setItemBlock(this, state, getBlock(this));
                if(state.block) {
                    affectedBlocks.add(state.block);
                    if(itemAOSPageTransitionSuspended) state.block.classList.add('item-aos-page-transition-hidden');
                }
                setDelay(this, 0);
                this.classList.add(RESET_CLASS);
                this.classList.remove('aos-animate');
            });

            affectedBlocks.forEach(scheduleBatch);
            return $items.length;
        }

        function destroy(target, items) {
            const $target = typeof items != 'undefined' ? $(items) : $(target || document);
            const $items = $target.filter('[data-aos-sequence], [data-aos-owner="item"]')
                .add($target.find('[data-aos-sequence], [data-aos-owner="item"]'));
            $items.each(function() {
                const state = stopTrackingItem(this);
                state.phase = 'hidden';
                this.classList.remove(RESET_CLASS);
                if(this.style) this.style.removeProperty('--aos-delay');
            });
            return $items.length;
        }

        function bind() {
            window.addEventListener('scroll', onScroll, {passive: true});
            window.addEventListener('resize', scheduleAllBlocks, {passive: true});
            if('onscrollend' in window) window.addEventListener('scrollend', onScrollEnd, {passive: true});
            waitForInitialPaint();
            register(document);
        }

        function preparePageTransitionResume() {
            register(document);
        }

        function resumePageTransition() {
            document.querySelectorAll('.element.item-aos-page-transition-hidden').forEach(function(block) {
                block.classList.remove('item-aos-page-transition-hidden');
            });
        }

        ItemAOSSequence = {
            register: register,
            append: register,
            preview: register,
            destroy: destroy,
            preparePageTransitionResume: preparePageTransitionResume,
            resumePageTransition: resumePageTransition,
            refreshViewport: refreshViewport
        };

        if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, {once: true});
        else bind();
    })(window, document, window.jQuery);

	/* Tabs and visual ordering ************************************************************************************************/
	$(document).off('click.blockItemAOSTabs').on('click.blockItemAOSTabs', '.tabs .tab-box li.tab[data-order]', function() {
		const tab = this;
		setTimeout(function() {
			syncBlockTabsItemAOSAfterClick(tab);
		}, 0);
	});
    function getBlockAOSClassNumber(className, pattern) {
        const match = String(className || '').match(pattern);
        return match ? Number(match[1] || 0) : 0;
    }
    function getBlockAOSLeftRightSortInfo($item) {
        const viewportWidth = (typeof window != 'undefined' && window.innerWidth) ? window.innerWidth : $(window).width();
        if(viewportWidth < 992) return null;

        const $leftright = $item.closest('[data-leftright="true"]');
        if($leftright.length === 0) return null;

        const $column = $item.parents().filter(function() {
            return this.parentNode === $leftright[0] && /\bcol-md-/.test(this.className || '');
        }).first();
        if($column.length === 0) return null;

        const className = $column.attr('class') || '';
        const push = getBlockAOSClassNumber(className, /(?:^|\s)col-md-push-(\d+)(?:\s|$)/);
        const pull = getBlockAOSClassNumber(className, /(?:^|\s)col-md-pull-(\d+)(?:\s|$)/);
        if(push === 0 && pull === 0) return null;

        return {
            row: $leftright[0],
            order: push - pull
        };
    }
    function sortBlockAOSItemsByVisualPosition($items) {
        if(!$items || $items.length < 2) return $items;

        const excludedSelector = '.tabs, .swiper, .slick-slider, .slick-list';
        let sortable = true;
        const sortableItems = [];

        $items.each(function(idx) {
            const $item = $(this);
            if($item.closest(excludedSelector).length > 0 || typeof this.getBoundingClientRect != 'function') {
                sortable = false;
                return false;
            }

            const rect = getBlockAOSLayoutRect(this);
            const leftRightSort = getBlockAOSLeftRightSortInfo($item);

            sortableItems.push({
                element: this,
                index: idx,
                hidden: (rect.width === 0 && rect.height === 0),
                top: rect.top,
                left: rect.left,
                leftRightRow: leftRightSort ? leftRightSort.row : null,
                leftRightOrder: leftRightSort ? leftRightSort.order : null
            });
        });

        if(!sortable || sortableItems.length !== $items.length) return $items;

        const visibleItems = sortableItems.filter(function(item) {
            return !item.hidden;
        });
        const hiddenItems = sortableItems.filter(function(item) {
            return item.hidden;
        }).sort(function(a, b) {
            return a.index - b.index;
        });

        visibleItems.sort(function(a, b) {
            const topDiff = a.top - b.top;
            if(topDiff !== 0) return topDiff;

            const leftDiff = a.left - b.left;
            if(leftDiff !== 0) return leftDiff;
            return a.index - b.index;
        });

        const rowTolerance = 4;
        const visualRows = [];
        visibleItems.forEach(function(item) {
            let row = visualRows[visualRows.length - 1];
            if(!row || item.top - row.top > rowTolerance) {
                row = {top: item.top, items: []};
                visualRows.push(row);
            }
            row.items.push(item);
        });

        const sortedItems = [];
        visualRows.forEach(function(row) {
            row.items.sort(function(a, b) {
                if(a.leftRightRow && a.leftRightRow === b.leftRightRow && a.leftRightOrder !== null && b.leftRightOrder !== null) {
                    const leftRightDiff = a.leftRightOrder - b.leftRightOrder;
                    if(leftRightDiff !== 0) return leftRightDiff;
                }

                const leftDiff = a.left - b.left;
                if(leftDiff !== 0) return leftDiff;

                const topDiff = a.top - b.top;
                if(topDiff !== 0) return topDiff;
                return a.index - b.index;
            });
            sortedItems.push.apply(sortedItems, row.items);
        });

        return $(sortedItems.concat(hiddenItems).map(function(item) {
            return item.element;
        }));
    }
    /* Block application and appended items ***********************************************************************************/
    function setBlockItemAOSAttrs($items, itemAos, runtimeOptions) {
        if(!$items || $items.length === 0) return 0;

        const runtime = {
            baseDelay: 0,
            allowPendingSlider: false,
            deferSequenceRegistration: false,
            ...(runtimeOptions ?? {})
        };
        if(ItemAOSSequence) ItemAOSSequence.destroy(null, $items);
        const options = normalizeBlockItemAOS(itemAos);
        if(!options.m || options.m == 'no-motion') return 0;
        const delayBase = Number(runtime.baseDelay || 0);
        const delayStep = (options.delay && options.delay.type === 'step')
            ? normalizeAosItemNumber(options.delay.step,0,500,0)
            : 0;
        const useSequenceController = runtime.allowPendingSlider !== true;
        const $pendingBlock = $items.first().closest('.element.item-aos-pending-hidden');
        if($pendingBlock.length > 0 && runtime.allowPendingSlider !== true) {
            clearBlockItemAOSState($items);
            return 0;
        }

        if(options.delay && options.delay.type === 'step') {
            $items = sortBlockAOSItemsByVisualPosition($items);
        }

        let preview_duration = (useSequenceController ? 0 : delayBase) + Number(options.d || 0);
        $items.each(function(idx) {
            const $item = $(this);
            const attrs = {
                'data-aos': options.m,
                'data-aos-duration': options.d
            };
            if(useSequenceController) {
                attrs['data-aos-owner'] = 'item';
                attrs['data-aos-sequence'] = 'true';
                attrs['data-aos-sequence-step'] = delayStep;
            } else if(options.delay && options.delay.type === 'step') {
                attrs['data-aos-delay'] = delayBase + (idx * delayStep);
            } else if(delayBase > 0) {
                attrs['data-aos-delay'] = delayBase;
            }

            $item
                .toggleClass('aos-sequence-reset', runtime.allowPendingSlider === true || runtime.deferSequenceRegistration === true)
                .removeClass('aos-animate')
                .removeAttr('data-aos-delay data-aos-once data-aos-owner data-aos-sequence data-aos-sequence-step')
                .addClass('aos-init')
                .attr(attrs);
            if(!attrs['data-aos-delay']) $item.removeAttr('data-aos-delay');
            if(this.style && typeof this.style.setProperty == 'function') {
                if(attrs['data-aos-delay']) this.style.setProperty('--aos-delay', attrs['data-aos-delay'] + 'ms');
                else this.style.setProperty('--aos-delay', '0ms');
            }
            if(useSequenceController) {
                preview_duration = Math.max(preview_duration, (idx * delayStep) + Number(options.d || 0));
            } else if(attrs['data-aos-delay']) {
                preview_duration = Math.max(preview_duration, Number(attrs['data-aos-delay']) + Number(options.d || 0));
            }
        });

        if(useSequenceController && runtime.deferSequenceRegistration !== true && ItemAOSSequence) {
            const $block = $items.first().closest('.element');
            ItemAOSSequence.register($block, $items);
        }

        return preview_duration;
    }
    function clearAppendedBlockItemAOSAnimationStyles($items) {
        if(!$items || $items.length === 0) return;

        $items.css({
            opacity: '',
            transform: '',
            transition: '',
            transitionProperty: '',
            transitionDuration: '',
            transitionDelay: ''
        }).each(function() {
            if(this.style && typeof this.style.removeProperty == 'function') {
                this.style.removeProperty('--aos-delay');
            }
        });
    }
    function prepareAppendedBlockItemAOS(target, items, obj) {
        const $block = $(target).first();
        if($block.length === 0) return 0;

        const $items = $(items);
        if($items.length === 0) return 0;

        const opts = {...(obj ?? {})};
        const itemAos = getBlockItemAOS($block, opts);
        if(!itemAos.enabled) {
            $block.removeAttr('data-item-aos');
            clearBlockItemAOSState($items, true);
            $items.each(function() {
                if(this.style && typeof this.style.removeProperty == 'function') {
                    this.style.removeProperty('--aos-delay');
                }
            });
            return 0;
        }

        $block.attr('data-item-aos', 'true');
        clearAppendedBlockItemAOSAnimationStyles($items);

        const options = normalizeBlockItemAOS(itemAos.options);
        const duration = setBlockItemAOSAttrs($items, options, {
            deferSequenceRegistration: true
        });
        return duration;
    }
    function setAppendedBlockItemAOS(target, items, obj) {
        const $block = $(target).first();
        if($block.length === 0) return 0;

        const $items = $(items).filter(function() {
            return this === $block[0] || $.contains($block[0], this);
        });
        if($items.length === 0) return 0;

        const opts = {
            skipRefresh: false,
            prepared: false,
            ...(obj ?? {})
        };
        const previewDuration = opts.prepared === true
            ? 0
            : prepareAppendedBlockItemAOS($block, $items, opts);
        const $aosItems = $items.filter('[data-aos-owner="item"][data-aos]');
        if($aosItems.length > 0 && ItemAOSSequence) {
            ItemAOSSequence.register($block, $aosItems);
        }
        if($aosItems.length > 0 && !opts.skipRefresh) {
            scheduleBlockAOSRefresh(PAGE_MODE === 'c' ? 300 : 100);
        }
        return previewDuration;
    }
    function syncBlockGToolbarItemAOS(target, obj) {
        const $block = $(target);
        if(!$block || $block.length === 0) return false;

        const opts = {
            block: {},
            skipRefresh: false,
            ...(obj ?? {})
        };
        const $items = getBlockAOSGToolbarItems($block);
        if($items.length === 0) return false;

        const itemAos = getBlockItemAOS($block, opts);
        if(!itemAos.enabled) return false;

        const duration = setBlockItemAOSAttrs($items, itemAos.options);
        if(duration < 1) return false;

        if(!opts.skipRefresh) scheduleBlockAOSRefresh(100);
        return true;
    }
    function unsetBlockItemAOS($block, blockSettings) {
        clearSliderItemAOSReplay($block);
        if(ItemAOSSequence) ItemAOSSequence.destroy($block);
        if(!$block.hasClass('item-aos-pending-hidden')) clearInitialSliderItemAOSPendingHidden($block);
        if(isBlockItemAosExcluded($block, blockSettings)) {
            clearBlockItemAOSState($block.find('[data-aos], [data-aos-duration], [data-aos-delay], [data-aos-once], .aos-init, .aos-animate'));
            return;
        }

        clearBlockItemAOSState(getBlockAOSItems($block, true, blockSettings));
        clearBlockTabContentItemAOS($block);
    }
    function setBlockItemAOS($block, itemAos, blockSettings) {
        let $items = getBlockAOSItems($block, false, blockSettings);
        if($items.length === 0) return 0;

        const options = normalizeBlockItemAOS(itemAos);
        if(!options.m || options.m == 'no-motion') {
            unsetBlockItemAOS($block, blockSettings);
            return 0;
        }

        clearBlockTabContentItemAOS($block);
        clearBlockItemAOSState(getBlockAOSItems($block, true, blockSettings).not($items));
        return setBlockItemAOSAttrs($items, options);
    }
    /* Initial slider lifecycle ************************************************************************************************/
    function getInitialSliderItemAOSCandidateItems($block, blockSettings) {
        if(isBlockItemAOSShowcaseSliderBlock($block)) {
            const excludeSelector = isBlockItemAOSShowcaseLogoBlock($block)
                ? '.swiper-slide-invisible-blank, .slick-cloned'
                : '.swiper-slide-invisible-blank, .plus-slide, .delete, .slick-cloned';
            const $slideItems = $block.find('.item.swiper-slide').filter(function() {
                return $(this).closest(excludeSelector).length === 0;
            });
            if($slideItems.length > 0) return $slideItems;
        }

        if(isBlockItemAosExcluded($block, blockSettings)) {
            const $sliderItems = getInitialContentsSliderItemAOSCandidateItems($block);
            if($sliderItems.length > 0) return $sliderItems;
        }

        const $items = getBlockAOSItems($block, true, blockSettings);
        const $controlItems = getBlockAOSContentsSliderControlItems($block);
        return ($controlItems.length > 0) ? $items.not($controlItems) : $items;
    }
    function getInitialContentsSliderItemAOSCandidateItems($block) {
        if(!$block || $block.length === 0) return $();

        const excludeSelector = '.swiper-slide-invisible-blank, .plus-slide, .delete, .slick-cloned';
        return $block.find('.item.swiper-slide, .grid.swiper-slide').filter(function() {
            return $(this).closest(excludeSelector).length === 0;
        });
    }
    function getInitialSliderItemAOSCleanupItems($block, blockSettings) {
        return getInitialSliderItemAOSCandidateItems($block, blockSettings)
            .add(getBlockAOSContentsSliderControlItems($block));
    }
    function getInitialSliderActiveRangeItems($items, swiper) {
        if(!$items || $items.length === 0 || !swiper || !swiper.slides || typeof swiper.activeIndex == 'undefined') return $items;

        let visibleCount = 1;
        if(typeof swiper.slidesPerViewDynamic == 'function') {
            visibleCount = Math.max(1, Number(swiper.slidesPerViewDynamic()) || 1);
        }

        let $activeItems = $();
        const slides = Array.prototype.slice.call(swiper.slides);
        const start = Number(swiper.activeIndex || 0);
        const rangeStart = start - 1;
        const rangeLength = Math.min(slides.length, visibleCount + 2);
        for(let i = 0; i < rangeLength; i++) {
            const slideIndex = (rangeStart + i + slides.length) % slides.length;
            const slide = slides[slideIndex];
            if(!slide) continue;

            $activeItems = $activeItems.add($items.filter(function() {
                return (this === slide || $.contains(slide, this));
            }));
        }

        return ($activeItems.length > 0) ? $activeItems : $items;
    }
    function getInitialSliderVisibleItems($items, swiper, $block) {
        if(!$items || $items.length === 0) return $();

        const container = (swiper && swiper.el) ? swiper.el : $block.find('.swiper')[0];
        if(!container || typeof container.getBoundingClientRect != 'function') return $();

        const containerRect = container.getBoundingClientRect();
        return $items.filter(function() {
            if(typeof this.getBoundingClientRect != 'function') return false;

            const rect = this.getBoundingClientRect();
            return rect.width > 0
                && rect.height > 0
                && rect.right > containerRect.left + 1
                && rect.left < containerRect.right - 1
                && rect.bottom > containerRect.top + 1
                && rect.top < containerRect.bottom - 1;
        });
    }
    function syncShowcaseSliderDuplicateItemAOS($block, $items) {
        if(!isBlockItemAOSShowcaseSliderBlock($block) || !$items || $items.length === 0) return $items;
        if(isBlockItemAOSShowcaseLogoBlock($block)) return $items;

        let $synced = $items;
        $items.each(function() {
            const source = this;
            const $source = $(source);
            const slideIndex = $source.attr('data-swiper-slide-index');
            if(typeof slideIndex == 'undefined') return;

            const attrs = {};
            $.each(['data-aos', 'data-aos-duration', 'data-aos-delay', 'data-aos-once'], function(_, attrName) {
                const attrValue = $source.attr(attrName);
                if(typeof attrValue != 'undefined') attrs[attrName] = attrValue;
            });
            if(!attrs['data-aos']) return;

            const $sameIndexItems = $block.find('.item.swiper-slide').filter(function() {
                return this !== source
                    && $(this).attr('data-swiper-slide-index') === slideIndex
                    && $(this).closest('.swiper-slide-invisible-blank, .plus-slide, .delete, .slick-cloned').length === 0;
            });

            $sameIndexItems.each(function() {
                const $item = $(this);
                $item.attr(attrs);
                if(!attrs['data-aos-delay']) $item.removeAttr('data-aos-delay');
                if(this.style && typeof this.style.setProperty == 'function') {
                    if(attrs['data-aos-delay']) this.style.setProperty('--aos-delay', attrs['data-aos-delay'] + 'ms');
                    else this.style.removeProperty('--aos-delay');
                }

                $item.toggleClass('aos-init', $source.hasClass('aos-init'));
                $item.toggleClass('aos-animate', $source.hasClass('aos-animate'));

                if(typeof $source.data('_aosPreviewToken') != 'undefined') {
                    $item.data('_aosPreviewToken', $source.data('_aosPreviewToken'));
                }
                if(typeof $source.data('_aosPreviewTransition') != 'undefined') {
                    $item.data('_aosPreviewTransition', $source.data('_aosPreviewTransition'));
                }
            });

            $synced = $synced.add($sameIndexItems);
        });

        return $synced;
    }
    function getInitialSliderItemAOSItems($block, swiper, blockSettings) {
        const $items = getInitialSliderItemAOSCandidateItems($block, blockSettings);
        if($items.length === 0) return $();
        const $controlItems = getBlockAOSContentsSliderControlItems($block);
        const $activeItems = getInitialSliderActiveRangeItems($items, swiper);
        const $visibleItems = getInitialSliderVisibleItems($items, swiper, $block);

        if(isBlockItemAOSShowcaseSliderBlock($block)) {
            return ($visibleItems.length > 0) ? $visibleItems.add($activeItems) : $activeItems;
        }

        if($visibleItems.length > 0) return $visibleItems.add($activeItems).add($controlItems);
        if($activeItems.length > 0) return $activeItems.add($controlItems);

        return $items.filter(function() {
            return $(this).is('.swiper-slide-active') || $(this).closest('.swiper-slide-active').length > 0;
        }).first().add($controlItems);
    }
    function getInitialSliderAutoplayState(swiper) {
        const state = { enabled: false };
        if(!swiper || !swiper.params || !swiper.params.autoplay || !swiper.autoplay) return state;

        const autoplayParams = swiper.params.autoplay;
        state.enabled = (autoplayParams === true || (typeof autoplayParams == 'object' && autoplayParams.enabled !== false)) ? true : false;

        if(state.enabled && typeof swiper.autoplay.stop == 'function') {
            swiper.autoplay.stop();
            if(typeof swiper.params.autoplay == 'object') swiper.params.autoplay.enabled = false;
        }

        return state;
    }
    function restartInitialSliderAutoplay($block, swiper, state) {
        if(!state || !state.enabled) return;
        if(!swiper || !swiper.params || !swiper.params.autoplay || !swiper.autoplay) return;
        if(($block.attr('data-slider-motion') || '') == 'stop') return;

        if(typeof swiper.params.autoplay == 'object') swiper.params.autoplay.enabled = true;
        if(typeof swiper.autoplay.start == 'function') {
            swiper.autoplay.start();
        }
    }
    function getInitialSliderItemAOSPendingBlocks($block) {
        $block = $($block);
        if($block.length === 0) return $();

        let $targets = $block;
        $block.each(function() {
            const $target = $(this);
            const id = $target.attr('data-id') || '';
            const name = $target.attr('data-name') || '';

            if(id !== '') {
                $targets = $targets.add($('.element[data-id]').filter(function() {
                    return ($(this).attr('data-id') || '') === id;
                }));
            }
            if(name !== '') {
                $targets = $targets.add($('.element[data-name]').filter(function() {
                    return ($(this).attr('data-name') || '') === name;
                }));
            }
        });

        return $targets.filter(function() {
            return this && this.nodeType === 1;
        });
    }
    function hasInitialSliderItemAOSPendingBlock($block) {
        return getInitialSliderItemAOSPendingBlocks($block).filter('.item-aos-pending-hidden').length > 0;
    }
    function clearInitialSliderItemAOSPendingHidden($block) {
        if(hasInitialSliderItemAOSPendingBlock($block)) return false;
        return setInitialSliderItemAOSPendingHidden($block, false);
    }
    function setInitialSliderItemAOSPendingHidden($block, hidden) {
        const $targets = getInitialSliderItemAOSPendingBlocks($block);
        if($targets.length === 0) return false;

        $targets.each(function() {
            const $target = $(this);

            if(hidden === true) {
                if(typeof $target.data('_initialSliderItemAOSPendingStyle') == 'undefined') {
                    $target.data('_initialSliderItemAOSPendingStyle', {
                        opacity: $target[0].style.opacity || '',
                        pointerEvents: $target[0].style.pointerEvents || ''
                    });
                }
                $target.css({
                    opacity: 0,
                    pointerEvents: 'none'
                });
            } else {
                const style = $target.data('_initialSliderItemAOSPendingStyle');
                if(typeof style != 'undefined') {
                    $target.css({
                        opacity: style.opacity,
                        pointerEvents: style.pointerEvents
                    });
                    $target.removeData('_initialSliderItemAOSPendingStyle');
                } else {
                    $target.css({
                        opacity: '',
                        pointerEvents: ''
                    });
                }
            }

            $target.toggleClass('item-aos-pending-hidden', hidden === true);
        });

        return true;
    }
    function prepareInitialSliderItemAOS($block, blockSettings) {
        $block = $($block);
        if(typeof PAGE_MODE != 'undefined' && PAGE_MODE == 'c') {
            return false;
        }
        if($block.length === 0) {
            return false;
        }
        if($block.data('initial-slider-item-aos') === true) {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }
        if($block.hasClass('item-aos-pending-hidden')) {
            return true;
        }

        const itemAos = getBlockItemAOS($block, {
            block: blockSettings || $block.data('block-aos-settings') || {},
            allowExcluded: true
        });
        if(!itemAos.enabled) {
            return false;
        }
        if(!isBlockItemAosExcluded($block, itemAos.blockSettings)) {
            return false;
        }

        setInitialSliderItemAOSPendingHidden($block, true);
        return true;
    }
    function cleanupInitialSliderItemAOS($block, blockSettings) {
        setInitialSliderItemAOSPendingHidden($block, false);
        clearBlockItemAOSState(getInitialSliderItemAOSCleanupItems($block, blockSettings));
        clearBlockTabContentItemAOS($block);
        preparePendingSliderItemAOSReplay($block);
        scheduleBlockAOSRefresh();
    }
    function resetInitialSliderItemAOSAnimation($items, instant) {
        if(!$items || $items.length === 0) return false;

        $items
            .removeClass('aos-animate')
            .addClass('aos-init')
            .toggleClass('aos-sequence-reset', instant === true);
        $items.each(function() {
            if(typeof this.offsetWidth != 'undefined') void this.offsetWidth;
        });
        return true;
    }
    let initialSliderItemAOSRefreshTimer = null;
    function scheduleInitialSliderItemAOSRefresh() {
        clearTimeout(initialSliderItemAOSRefreshTimer);
        initialSliderItemAOSRefreshTimer = setTimeout(function() {
            initialSliderItemAOSRefreshTimer = null;
            if(itemAOSPageTransitionSuspended) return;
            requestAnimationFrame(function() {
                if(itemAOSPageTransitionSuspended) return;
                refreshBlockAOS();
            });
        }, 0);
    }
    function refreshInitialSliderItemAOS($block, $items) {
        resetInitialSliderItemAOSAnimation($items, true);
        requestAnimationFrame(function() {
            // A refresh from an earlier slider may have animated this hidden block already.
            // Reset it once more immediately before revealing all pending sliders together.
            resetInitialSliderItemAOSAnimation($items, true);
            $items.removeClass('aos-sequence-reset');
            $items.each(function() {
                if(typeof this.offsetWidth != 'undefined') void this.offsetWidth;
            });
            setInitialSliderItemAOSPendingHidden($block, false);
            scheduleInitialSliderItemAOSRefresh();
        });
    }
    function waitInitialSliderItemAOSTrigger($block, $items, token, callback, cancelCallback) {
        if(!$items || $items.length === 0) return false;

        let done = false;
        let interval = null;
        const observers = [];
        const namespace = '.initialSliderItemAOS' + Math.floor(Math.random() * 1000000000);

        const cleanupWait = function() {
            if(interval) {
                clearInterval(interval);
                interval = null;
            }
            $(window).off(namespace);
            if(typeof document.removeEventListener == 'function') {
                document.removeEventListener('aos:in', onAosIn);
            }
            $.each(observers, function(_, observer) {
                observer.disconnect();
            });
        };
        const complete = function() {
            if(done) return;
            done = true;
            cleanupWait();
            callback();
        };
        const cancel = function(reason) {
            if(done) return;
            done = true;
            cleanupWait();
            if(typeof cancelCallback == 'function') cancelCallback(reason);
        };
        const getCancelReason = function() {
            const block = $block && $block[0];
            if(!block || !block.isConnected) return 'block-removed';
            if($block.data('initial-slider-item-aos-token') !== token) return 'superseded';

            const hasConnectedItem = $items.toArray().some(function(item) {
                return item && item.isConnected && block.contains(item);
            });
            return hasConnectedItem ? '' : 'items-removed';
        };
        const checkAnimated = function() {
            if(done) return;
            const cancelReason = getCancelReason();
            if(cancelReason) {
                cancel(cancelReason);
                return;
            }
            const $animated = $items.filter('.aos-animate');
            if($animated.length > 0) complete();
        };
        const onAosIn = function(e) {
            if(done || !e || !e.detail) return;
            const cancelReason = getCancelReason();
            if(cancelReason) {
                cancel(cancelReason);
                return;
            }
            if($items.is(e.detail)) complete();
        };

        if(typeof MutationObserver == 'function') {
            $items.each(function() {
                const observer = new MutationObserver(checkAnimated);
                observer.observe(this, {
                    attributes: true,
                    attributeFilter: ['class']
                });
                observers.push(observer);
            });
        }
        if(typeof document.addEventListener == 'function') {
            document.addEventListener('aos:in', onAosIn);
        }

        $(window).on('scroll' + namespace + ' resize' + namespace, function() {
            requestAnimationFrame(checkAnimated);
        });
        interval = setInterval(checkAnimated, 250);
        requestAnimationFrame(checkAnimated);

        return true;
    }
    let initialSliderItemAOSQueue = [];
    let initialSliderItemAOSFlushTimer = null;
    let blockItemAOSViewportRefreshTimers = [];
    const SLIDER_ITEM_AOS_REPLAY_DATA = '_sliderItemAOSReplay';
    const sliderItemAOSReplayBlocks = new Set();
    let sliderItemAOSReplayFrame = null;

    function refreshSliderItemAOSReplayViewport() {
        sliderItemAOSReplayFrame = null;
        sliderItemAOSReplayBlocks.forEach(function(block) {
            if(!block || !isInDOM(block)) {
                sliderItemAOSReplayBlocks.delete(block);
                return;
            }
            const state = $(block).data(SLIDER_ITEM_AOS_REPLAY_DATA);
            if(!state) {
                sliderItemAOSReplayBlocks.delete(block);
                return;
            }
            state.updateViewport(block.getBoundingClientRect());
        });
    }
    function scheduleSliderItemAOSReplayViewport() {
        if(sliderItemAOSReplayBlocks.size === 0 || sliderItemAOSReplayFrame !== null) return;
        const requestFrame = window.requestAnimationFrame || function(callback) {
            return window.setTimeout(callback, 16);
        };
        sliderItemAOSReplayFrame = requestFrame(refreshSliderItemAOSReplayViewport);
    }
    window.addEventListener('scroll', scheduleSliderItemAOSReplayViewport, {passive: true});
    window.addEventListener('resize', scheduleSliderItemAOSReplayViewport, {passive: true});
    if('onscrollend' in window) window.addEventListener('scrollend', scheduleSliderItemAOSReplayViewport, {passive: true});

    function clearSliderItemAOSReplay($block) {
        $block = $($block).first();
        if($block.length === 0) return false;

        const state = $block.data(SLIDER_ITEM_AOS_REPLAY_DATA);
        if(!state) return false;
        if(state.observer) state.observer.disconnect();
        state.stop();
        sliderItemAOSReplayBlocks.delete($block[0]);
        $block.removeData(SLIDER_ITEM_AOS_REPLAY_DATA);
        return true;
    }
    function preparePendingSliderItemAOSReplay($block) {
        $block = $($block).first();
        if($block.length === 0 || itemAOSPageTransitionSuspended) return false;

        const state = $block.data(SLIDER_ITEM_AOS_REPLAY_DATA);
        if(!state || !state.pendingPrepare || !state.belowViewport || state.$items || state.timer) return false;

        state.pendingPrepare = false;
        return state.prepare();
    }
    function bindSliderItemAOSReplay($block, blockSettings, swiper) {
        $block = $($block).first();
        if($block.length === 0 || typeof IntersectionObserver != 'function') return false;
        if(typeof PAGE_MODE != 'undefined' && PAGE_MODE == 'c') return false;

        let state = $block.data(SLIDER_ITEM_AOS_REPLAY_DATA);
        if(state) {
            const shouldPrepare = state.belowViewport;
            if(state.swiper !== swiper || (shouldPrepare && state.$items && !state.timer)) state.stop();
            state.blockSettings = blockSettings || {};
            state.swiper = swiper;
            sliderItemAOSReplayBlocks.add($block[0]);
            if(shouldPrepare && !state.timer) state.prepare();
            return true;
        }

        state = {
            blockSettings: blockSettings || {},
            swiper: swiper,
            belowViewport: false,
            $items: null,
            autoplayState: null,
            duration: 0,
            timer: null,
            pendingPrepare: false
        };
        state.reset = function(restartAutoplay) {
            clearTimeout(state.timer);
            if(state.$items) {
                clearBlockItemAOSState(state.$items);
                flushBlockItemAOSLayout(state.$items);
            }
            if(restartAutoplay !== false) {
                restartInitialSliderAutoplay($block, state.swiper, state.autoplayState);
                state.autoplayState = null;
            }
            state.$items = state.timer = null;
            state.duration = 0;
            state.pendingPrepare = false;
        };
        state.stop = function() {
            state.reset(true);
        };
        state.prepare = function() {
            if(state.$items || itemAOSPageTransitionSuspended || !state.swiper || state.swiper.destroyed === true) return false;

            const itemAos = getBlockItemAOS($block, {
                block: state.blockSettings,
                allowExcluded: true
            });
            if(!itemAos.enabled || !isBlockItemAosExcluded($block, itemAos.blockSettings)) {
                clearSliderItemAOSReplay($block);
                return false;
            }

            if(!state.autoplayState) state.autoplayState = getInitialSliderAutoplayState(state.swiper);
            const $items = getInitialSliderItemAOSItems($block, state.swiper, itemAos.blockSettings);
            if($items.length === 0) {
                restartInitialSliderAutoplay($block, state.swiper, state.autoplayState);
                state.autoplayState = null;
                return false;
            }

            state.duration = setBlockItemAOSAttrs($items, itemAos.options, {allowPendingSlider: true});
            state.$items = syncShowcaseSliderDuplicateItemAOS($block, $items);
            flushBlockItemAOSLayout(state.$items);
            state.pendingPrepare = false;
            return true;
        };
        state.reprepare = function() {
            state.reset(false);
            if(state.prepare()) return true;

            state.stop();
            return false;
        };
        state.play = function() {
            if(state.timer || !state.$items) return false;

            state.$items.addClass('aos-sequence-reset').removeClass('aos-animate');
            flushBlockItemAOSLayout(state.$items);
            state.$items.removeClass('aos-sequence-reset');
            flushBlockItemAOSLayout(state.$items);
            state.$items.addClass('aos-animate');
            state.timer = setTimeout(function() {
                const shouldPrepare = state.belowViewport;
                state.stop();
                if(shouldPrepare) state.prepare();
            }, state.duration + 300);
            return true;
        };
        state.updateViewport = function(rect, isIntersecting) {
            if(!rect) return false;

            const viewportWidth = Math.max(1, Number(window.innerWidth || document.documentElement.clientWidth || 0));
            const viewportHeight = Math.max(1, Number(window.innerHeight || document.documentElement.clientHeight || 0));
            if(typeof isIntersecting == 'undefined') {
                isIntersecting = rect.bottom > 0
                    && rect.top < viewportHeight
                    && rect.right > 0
                    && rect.left < viewportWidth;
            }

            if(!isIntersecting) {
                const isBelowViewport = rect.top >= viewportHeight;
                state.belowViewport = isBelowViewport;
                if(!isBelowViewport) {
                    state.pendingPrepare = false;
                    if(state.$items && !state.timer) state.stop();
                    return true;
                }
                if(state.timer) {
                    state.reprepare();
                    return true;
                }
                if(state.$items) return true;

                const $initialAOSItems = getInitialSliderItemAOSCleanupItems($block, state.blockSettings)
                    .filter('[data-aos-once="true"]');
                if($initialAOSItems.length > 0) {
                    state.pendingPrepare = true;
                    return true;
                }

                state.pendingPrepare = false;
                state.prepare();
                return true;
            }

            state.belowViewport = false;
            state.pendingPrepare = false;
            if(state.timer || !state.$items) return true;

            state.play();
            return true;
        };
        state.observer = new IntersectionObserver(function(entries) {
            const entry = entries[entries.length - 1];
            if(!entry || !$block[0] || !isInDOM($block[0])) return clearSliderItemAOSReplay($block);
            state.updateViewport($block[0].getBoundingClientRect());
        }, {
            threshold: 0
        });
        $block.data(SLIDER_ITEM_AOS_REPLAY_DATA, state);
        sliderItemAOSReplayBlocks.add($block[0]);
        state.observer.observe($block[0]);
        return true;
    }

    function sortInitialSliderItemAOSQueue(queue) {
        return queue.sort(function(a, b) {
            const aEl = a.$block && a.$block[0];
            const bEl = b.$block && b.$block[0];
            if(!aEl || !bEl || typeof aEl.getBoundingClientRect != 'function' || typeof bEl.getBoundingClientRect != 'function') {
                return a.index - b.index;
            }

            const aRect = aEl.getBoundingClientRect();
            const bRect = bEl.getBoundingClientRect();
            const topDiff = aRect.top - bRect.top;
            if(Math.abs(topDiff) > 4) return topDiff;

            const leftDiff = aRect.left - bRect.left;
            if(Math.abs(leftDiff) > 4) return leftDiff;

            return a.index - b.index;
        });
    }

    function flushInitialSliderItemAOSQueue() {
        clearTimeout(initialSliderItemAOSFlushTimer);
        initialSliderItemAOSFlushTimer = null;
        if(itemAOSPageTransitionSuspended) return false;

        const queue = initialSliderItemAOSQueue.splice(0, initialSliderItemAOSQueue.length);
        if(queue.length === 0) return false;

        requestAnimationFrame(function() {
            if(itemAOSPageTransitionSuspended) {
                initialSliderItemAOSQueue = queue.concat(initialSliderItemAOSQueue);
                return;
            }
            $.each(sortInitialSliderItemAOSQueue(queue), function(_, entry) {
                if(!entry || !entry.$block || entry.$block.length === 0 || !isInDOM(entry.$block[0])) {
                    restartInitialSliderAutoplay(entry && entry.$block ? entry.$block : $(), entry ? entry.swiper : null, entry ? entry.autoplayState : null);
                    return;
                }

                runInitialSliderItemAOS(entry.$block, entry.blockSettings, entry.swiper, {
                    autoplayState: entry.autoplayState,
                    preparedItems: entry.preparedItems,
                    sequenceDelay: 0
                });
            });
        });

        return true;
    }

    function scheduleInitialSliderItemAOSFlush() {
        if(itemAOSPageTransitionSuspended) return;

        clearTimeout(initialSliderItemAOSFlushTimer);
        initialSliderItemAOSFlushTimer = setTimeout(function() {
            flushInitialSliderItemAOSQueue();
        }, 0);
    }

    function scheduleInitialSliderItemAOS($block, blockSettings, swiper) {
        if(typeof PAGE_MODE != 'undefined' && PAGE_MODE == 'c') {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }
        if(!$block || $block.length === 0) {
            return false;
        }
        const itemAos = getBlockItemAOS($block, {
            block: blockSettings || {},
            allowExcluded: true
        });
        if(!itemAos.enabled || !isBlockItemAosExcluded($block, itemAos.blockSettings)) {
            clearSliderItemAOSReplay($block);
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }
        bindSliderItemAOSReplay($block, itemAos.blockSettings, swiper);
        if($block.data('initial-slider-item-aos') === true) {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }

        const autoplayState = getInitialSliderAutoplayState(swiper);
        const $items = getInitialSliderItemAOSItems($block, swiper, itemAos.blockSettings);
        if($items.length === 0) {
            setInitialSliderItemAOSPendingHidden($block, false);
            restartInitialSliderAutoplay($block, swiper, autoplayState);
            retryInitialSliderItemAOS($block, blockSettings, swiper, {
                autoplayState: autoplayState
            });
            return false;
        }

        if(!itemAOSPageTransitionSuspended) {
            return runInitialSliderItemAOS($block, blockSettings, swiper, {
                autoplayState: autoplayState,
                preparedItems: $items,
                usePreparedItems: true,
                sequenceDelay: 0
            });
        }

        const blockEl = $block[0];
        const existing = initialSliderItemAOSQueue.filter(function(entry) {
            return entry && entry.$block && entry.$block[0] === blockEl;
        })[0];

        if(existing) {
            existing.$block = $block;
            existing.blockSettings = blockSettings || {};
            existing.swiper = swiper;
            if(autoplayState && autoplayState.enabled) existing.autoplayState = autoplayState;
            existing.preparedItems = $items;
        } else {
            initialSliderItemAOSQueue.push({
                $block: $block,
                blockSettings: blockSettings || {},
                swiper: swiper,
                autoplayState: autoplayState,
                preparedItems: $items,
                index: initialSliderItemAOSQueue.length
            });
        }

        scheduleInitialSliderItemAOSFlush();
        return true;
    }

    function schedulePendingInitialSliderItemAOS() {
        $('.element.item-aos-pending-hidden').each(function() {
            const $block = $(this);
            if($block.data('initial-slider-item-aos') === true) return;

            const sliderElement = (this.swiper ? this : null)
                || $block.filter('.swiper, .swiper-container')[0]
                || $block.find('.swiper, .swiper-container')[0];
            const swiper = sliderElement && sliderElement.swiper ? sliderElement.swiper : null;
            if(!swiper) return;

            scheduleInitialSliderItemAOS($block, $block.data('block-aos-settings') || {}, swiper);
        });
    }

    function refreshBlockItemAOSViewport() {
        if(ItemAOSSequence
            && typeof ItemAOSSequence.refreshViewport == 'function') {
            ItemAOSSequence.refreshViewport();
        }
        scheduleSliderItemAOSReplayViewport();

        schedulePendingInitialSliderItemAOS();
        scheduleInitialSliderItemAOSFlush();

        $.each(blockItemAOSViewportRefreshTimers, function(_, timer) {
            clearTimeout(timer);
        });
        blockItemAOSViewportRefreshTimers = [80, 240].map(function(delay) {
            return setTimeout(function() {
                if(itemAOSPageTransitionSuspended) return;
                schedulePendingInitialSliderItemAOS();
                scheduleInitialSliderItemAOSFlush();
                if(ItemAOSSequence
                    && typeof ItemAOSSequence.refreshViewport == 'function') {
                    ItemAOSSequence.refreshViewport();
                }
            }, delay);
        });
        return true;
    }

    function retryInitialSliderItemAOS($block, blockSettings, swiper, runOptions) {
        if(!$block || $block.length === 0) return false;
        if($block.data('initial-slider-item-aos') === true) {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }

        let retryCount = Number($block.data('_initialSliderItemAOSRetryCount') || 0);
        if(retryCount >= 10) {
            $block.removeData('_initialSliderItemAOSRetryCount');
            setInitialSliderItemAOSPendingHidden($block, false);
            restartInitialSliderAutoplay($block, swiper, runOptions ? runOptions.autoplayState : null);
            return false;
        }

        retryCount++;
        $block.data('_initialSliderItemAOSRetryCount', retryCount);

        setTimeout(function() {
            if($block.data('initial-slider-item-aos') === true) {
                setInitialSliderItemAOSPendingHidden($block, false);
                return;
            }
            runInitialSliderItemAOS($block, blockSettings, swiper, runOptions);
        }, 100);

        return true;
    }
    function runInitialSliderItemAOS($block, blockSettings, swiper, runOptions) {
        const options = runOptions || {};
        if(itemAOSPageTransitionSuspended) {
            scheduleInitialSliderItemAOS($block, blockSettings, swiper);
            return true;
        }
        if(typeof PAGE_MODE != 'undefined' && PAGE_MODE == 'c') {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }
        if(typeof AOS == 'undefined') {
            retryInitialSliderItemAOS($block, blockSettings, swiper, options);
            return false;
        }
        if(!$block || $block.length === 0) {
            return false;
        }
        if($block.data('initial-slider-item-aos') === true) {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }

        const itemAos = getBlockItemAOS($block, {
            block: blockSettings || {},
            allowExcluded: true
        });
        if(!itemAos.enabled || !isBlockItemAosExcluded($block, itemAos.blockSettings)) {
            setInitialSliderItemAOSPendingHidden($block, false);
            return false;
        }

        const autoplayState = options.autoplayState || getInitialSliderAutoplayState(swiper);
        const usePreparedItems = options.usePreparedItems === true || !isBlockItemAOSShowcaseSliderBlock($block);
        const $items = (usePreparedItems && options.preparedItems && options.preparedItems.length > 0)
            ? options.preparedItems
            : getInitialSliderItemAOSItems($block, swiper, itemAos.blockSettings);
        if($items.length === 0) {
            setInitialSliderItemAOSPendingHidden($block, false);
            restartInitialSliderAutoplay($block, swiper, autoplayState);
            retryInitialSliderItemAOS($block, blockSettings, swiper, options);
            return false;
        }

        ensureBlockAOSInitialized();

        $block.data('initial-slider-item-aos', true);
        $block.removeData('_initialSliderItemAOSRetryCount');

        const token = Number($block.data('initial-slider-item-aos-token') || 0) + 1;
        $block.data('initial-slider-item-aos-token', token);

        const previewDuration = setBlockItemAOSAttrs($items, itemAos.options, {
            baseDelay: options.sequenceDelay || 0,
            allowPendingSlider: true
        });
        let $aosItems = $items.attr('data-aos-once','true');
        $aosItems = syncShowcaseSliderDuplicateItemAOS($block, $aosItems);
        waitInitialSliderItemAOSTrigger($block, $aosItems, token, function() {
            setTimeout(function() {
                if(!$block[0]
                    || !$block[0].isConnected
                    || $block.data('initial-slider-item-aos-token') !== token) return;
                cleanupInitialSliderItemAOS($block, itemAos.blockSettings);
                restartInitialSliderAutoplay($block, swiper, autoplayState);
            }, previewDuration + 300);
        }, function(reason) {
            if(reason != 'items-removed'
                || !$block[0]
                || !$block[0].isConnected
                || $block.data('initial-slider-item-aos-token') !== token) return;

            cleanupInitialSliderItemAOS($block, itemAos.blockSettings);
            restartInitialSliderAutoplay($block, swiper, autoplayState);
        });

        refreshInitialSliderItemAOS($block, $aosItems);

        return true;
    }

    /* Page transition lifecycle ***********************************************************************************************/
    function suspendBlockItemAOSPageTransition() {
        itemAOSPageTransitionSuspended = true;
        clearTimeout(initialSliderItemAOSFlushTimer);
        initialSliderItemAOSFlushTimer = null;
        clearTimeout(initialSliderItemAOSRefreshTimer);
        initialSliderItemAOSRefreshTimer = null;
        return true;
    }

    function resumeBlockItemAOSPageTransition() {
        const wasSuspended = itemAOSPageTransitionSuspended;

        if(wasSuspended && ItemAOSSequence
            && typeof ItemAOSSequence.preparePageTransitionResume == 'function') {
            ItemAOSSequence.preparePageTransitionResume();
        }

        itemAOSPageTransitionSuspended = false;

        if(wasSuspended && ItemAOSSequence
            && typeof ItemAOSSequence.resumePageTransition == 'function') {
            ItemAOSSequence.resumePageTransition();
        }
        refreshBlockItemAOSViewport();
        return true;
    }

    /* Public API *************************************************************************************************************/
    const ItemAOSSettings = {
        getDefaults: getDefaultBlockItemAOS,
        getMotionList: getBlockItemAosMotionList,
        normalize: normalizeBlockItemAOS,
        fromBlock: getBlockItemAOSFromBlockSettings,
        fromSite: getBlockItemAOSFromSiteSettings,
        resolveEffective: getEffectiveBlockItemAOSSettings
    };
    const ItemAOSBlock = {
        isExcluded: isBlockItemAosExcluded,
        hasTargets: hasBlockItemAOSTargets,
        shouldIgnoreSiteNoMotion: shouldIgnoreSiteBlockAOSNoMotion,
        get: getBlockItemAOS,
        set: setBlockItemAOS,
        unset: unsetBlockItemAOS,
        clearState: clearBlockItemAOSState,
        syncGalleryToolbar: syncBlockGToolbarItemAOS
    };
    const ItemAOSAppended = {
        prepare: prepareAppendedBlockItemAOS,
        apply: setAppendedBlockItemAOS
    };
    const ItemAOSSlider = {
        getCleanupItems: getInitialSliderItemAOSCleanupItems,
        syncDuplicates: syncShowcaseSliderDuplicateItemAOS,
        clearPendingHidden: clearInitialSliderItemAOSPendingHidden,
        setPendingHidden: setInitialSliderItemAOSPendingHidden,
        clearReplay: clearSliderItemAOSReplay,
        prepare: prepareInitialSliderItemAOS,
        schedule: scheduleInitialSliderItemAOS,
        run: runInitialSliderItemAOS
    };
    const ItemAOSPageTransition = {
        suspend: suspendBlockItemAOSPageTransition,
        resume: resumeBlockItemAOSPageTransition,
        refreshViewport: refreshBlockItemAOSViewport
    };

    window.CL_ITEM_AOS = {
        settings: ItemAOSSettings,
        targets: ItemAOSTargets,
        sequence: ItemAOSSequence,
        block: ItemAOSBlock,
        appended: ItemAOSAppended,
        slider: ItemAOSSlider,
        pageTransition: ItemAOSPageTransition
    };
})(window, document, window.jQuery);
