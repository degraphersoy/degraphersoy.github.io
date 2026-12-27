if(typeof LANG == 'undefined') var LANG = (typeof getLanguage != 'undefined') ? getLanguage() : 'ko';

function isModooDuplicateChild(parent, child, settings) {
    return parent && child && settings && settings.modoo && !$.isEmptyObject(settings.modoo)
        && $.trim(String(parent.name || '')) === $.trim(String(child.name || ''))
        && $.trim(String(parent.page || parent.name || '')) === $.trim(String(child.page || child.name || ''))
        && $.trim(String(parent.link || '')) === $.trim(String(child.link || ''));
}

function removeModooDuplicateChildren(menu, settings) {
    var changed = false;
    var referencedUids = {};
    if (!$.isArray(menu)) return false;
    $.each(menu, function(i, parent) {
        if (!parent) return;
        var defaultUid = parent.tabmenu_default_uid || parent.tabmenuDefaultUid;
        if (defaultUid) referencedUids[defaultUid] = true;
        $.each([parent].concat($.isArray(parent.children) ? parent.children : []), function(j, item) {
            if (item && item.link_uid) referencedUids[item.link_uid] = true;
        });
    });
    $.each(menu, function(i, parent) {
        if (!parent || !$.isArray(parent.children)) return;
        var removed = false;
        for (var j = parent.children.length - 1; j >= 0; j--) {
            var child = parent.children[j];
            var legacyParent = null;
            if (!isModooDuplicateChild(parent, child, settings)) {
                $.each(menu, function(k, root) {
                    if (root !== parent && isModooDuplicateChild(root, child, settings) && root.display === child.display) {
                        legacyParent = root;
                        return false;
                    }
                });
                if (!legacyParent) continue;
            }
            if (child.menu_uid && referencedUids[child.menu_uid]) continue;
            parent.children.splice(j, 1);
            changed = true;
            if (!legacyParent) removed = true;
            if (legacyParent && $.isArray(legacyParent.children) && legacyParent.children.length) legacyParent.modooParentEntry = true;
        }
        if (removed && parent.children.length) parent.modooParentEntry = true;
    });
    for (var i = menu.length - 1; i >= 0; i--) {
        var duplicate = menu[i];
        if (!duplicate || ($.isArray(duplicate.children) && duplicate.children.length)) continue;
        if (duplicate.menu_uid && referencedUids[duplicate.menu_uid]) continue;
        for (var j = 0; j < menu.length; j++) {
            if (i === j || !isModooDuplicateChild(menu[j], duplicate, settings)) continue;
            if (menu[j].display !== duplicate.display) continue;
            if (!($.isArray(menu[j].children) && menu[j].children.length) && j > i) continue;
            if ($.isArray(menu[j].children) && menu[j].children.length) menu[j].modooParentEntry = true;
            menu.splice(i, 1);
            changed = true;
            break;
        }
    }
    return changed;
}

$(function() {
	updateBreakpoint();

    var _html = document.querySelector('html');
    var _body = document.querySelector('body');

	let _elmenuconfigScrollTimeout = null;

	const normalizeClnavMenuSlug = function(value) {
		value = String(value || '').trim();
		return value
			.replace(/ /g, '-')
			.replace(/\//g, '／')
			.replace(/&/g, '＆')
			.replace(/\./g, '．')
			.replace(/\+/g, '＋')
			.replace(/\(/g, '（')
			.replace(/\)/g, '）');
	};

	const normalizeClnavPageKey = function(value) {
		value = String(value || '').trim();
		try {
			value = decodeURIComponent(value);
		} catch(e) {}
		return normalizeClnavMenuSlug(value);
	};

	const getClnavHrefPageKey = function(href) {
		if(!href || href.indexOf('#') === -1) return '';
		return normalizeClnavPageKey(href.split('#').pop().split('?')[0]);
	};

	const isClnavOnePage = function() {
		const globalOne = (typeof ONE != 'undefined') ? ONE : undefined;
		const propertyOne = (typeof property != 'undefined') ? property?.ONE : undefined;
		return globalOne == 1 || propertyOne == 1 || globalOne === true || propertyOne === true;
	};

	const getClnavOnepagePageBlock = function(pageName) {
		pageName = normalizeClnavPageKey(pageName);
		if(window.clTabmenu && typeof window.clTabmenu.getOnepageNavigationTarget == 'function') {
			const tabmenuTarget = window.clTabmenu.getOnepageNavigationTarget(pageName);
			if(tabmenuTarget) return $(tabmenuTarget);
		}

		const $pageBlock = $('.element[data-pagename]').filter(function() {
			return $(this).attr('data-pagename') === pageName;
		});
		if($pageBlock.length > 0) return $pageBlock;

		const className = 'link-to-' + pageName;
		return $('.element, .elem').filter(function() {
			return String($(this).attr('class') || '').split(/\s+/).indexOf(className) > -1;
		});
	};

	// ✅ 스크롤 이벤트 핸들러
	let handleScrollTicking = false;
	function requestClnavScrollSync() {
		if(!$('header').is('.cl-nav') || handleScrollTicking) return;

		handleScrollTicking = true;
		window.requestAnimationFrame(() => {
			handleScroll();
			handleScrollTicking = false;
		});
	}

    function handleScroll() {
        if (window.getComputedStyle(_html).getPropertyValue('overflow-y') != 'hidden') {

			const checkClnav = $('header').is('.cl-nav');
			const checkSidenav = (checkClnav) ? $('header').is('[data-layout="sidenav"]') : $('header').hasClass('sidebar');

			const before_state = ($('body').hasClass('clnav-state-sticky') && 'sticky') 
								|| ($('body').hasClass('clnav-state-overlap') && 'overlap')
								|| 'default';
			let after_state = ($('body').hasClass('clnav-overlap-ON')) ? 'overlap' : 'default';

			if($('body').hasClass('clnav-sticky-ON')) {
				if($.clnav.checkStickyY() < window.scrollY) after_state = 'sticky';
			}

			if (window.scrollY > 0) {
				$('body').addClass('_scrolling');
			} else {
				$('body').removeClass('_scrolling');
			}

			if(checkClnav) {
				const menuBlock = document.querySelector('.cl-nav');

				if($('.cl-nav').is('[data-layout="meganav"]')) {
					if(	window.scrollY > 0 &&
						$('body').hasClass('_scrolling') && 
						$('body').is(`${$.clnav.checkLayoutVertical(false,false,true,true)}[data-clnav-mega="open"].clnav-sticky-OFF`)
					) {
						$.clnav.setMode('mega-open',false);
					}
				}

				const onepage = isClnavOnePage();
				const $pageBlocks = $('.element[data-pagename]').filter(function() {
					const $pageBlock = $(this);
					const $wrapper = $pageBlock.closest('.elem');
					return $pageBlock.is(':visible') && (!$wrapper.length || $wrapper.is(':visible'));
				});
				if(onepage && 
					(menuBlock?.getAttribute('data-scroll') !== 'gotoelement') && 
					$pageBlocks.length > 0
				) {
					const scrollTop = $(window).scrollTop();
					const offset = checkSidenav ? 0 : cssNumber(getElementRootCss('html','--clnav-toparea-bottom'));

					let currentIdx = 0;

					$pageBlocks.each(function (i) {
						if (scrollTop + offset >= $(this).offset().top) {
							currentIdx = i;
						}
					});

					if (scrollTop + window.innerHeight >= $(document).height() - 2) {
						currentIdx = $pageBlocks.length - 1;
					}

					const currentName = $pageBlocks.eq(currentIdx).attr('data-pagename');
					$.clnav.active(currentName);
				}

				if(before_state !== after_state) {
					if(_elmenuconfigScrollTimeout) clearTimeout(_elmenuconfigScrollTimeout);
					_elmenuconfigScrollTimeout = setTimeout(function() {
						$.clnav.checkNowState(true);
						$.clnav.setRootcss();
					}, 50);
				} else if(elementVisibility($('.element.el_0'))) {
					$.clnav.setRootcss();
				}

			}
			else {
				// old ver menu
				setElementRootCss('html',{'--header-height':`${$('.dsgn-body').hasClass('sidebar') ? 0 : $('header').outerHeight()}px`});
			}

        }
    }

    // ✅ 스크롤 이벤트 추가 함수 (동적 요소 대응)
    function addScrollListener() {
        if (document.querySelector('.dsgn-body')) {
            window.addEventListener('scroll', () => {
				if(!handleScrollTicking) {
					window.requestAnimationFrame(() => {
						handleScroll();
						handleScrollTicking = false;
					});
					handleScrollTicking = true;
				}
			});
			requestClnavScrollSync();
        }
    }
    // ✅ 초기 로드 시 스크롤 이벤트 적용
    addScrollListener();

	const elmenu_resizeObserved = new WeakSet();
	var elmenu_resizeObserver = new ResizeObserver(entries => {
		for (let entry of entries) {
			updateBreakpoint();

			const visible_h = elementVisibility(entry.target, true);
			const prev_visible_h = $.clnav.d?.visible_h ?? 0;

			if(visible_h !== prev_visible_h) {
				requestAnimationFrame(() => {
					if($('body').outerWidth() > 767 && $('html').is('[data-clnav-sidemobile="open"]')) $('html').removeAttr('data-clnav-sidemobile');
					$.clnav.setRootcss();
				});

				$.clnav.d = $.clnav.d || {};
				$.clnav.d.visible_h = visible_h;
			}
		}
	});

	const el_visibleObserved = new WeakSet();
	const syncAOSInview = (el, isInview) => {
		if(!el || !el.matches || !el.matches('[data-aos].aos-init')) return;

		if(isInview) {
			if(!el.classList.contains('aos-animate')) {
				el.classList.add('aos-animate');
			}
		} else if(el.getAttribute('data-aos-once') !== 'true') {
			el.classList.remove('aos-animate');
		}
	};
	const el_visibleObserver = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			const el = entry.target;
			const elem = el.closest('.elem');
			const elTarget = getDsgnBodyChild(el);
			const keepGToolbarVisible = el.dataset.gtoolbarKeepVisible === 'true';

			if (entry.isIntersecting) {
				el.classList.add('_inview');
				syncAOSInview(el, true);
			}
			else {
				el.classList.remove('_inview');
				syncAOSInview(el, false);
			}
			if(!elem) return;

			if (entry.isIntersecting) {
				elem.classList.add('_inview');

				const isGalleryAosGtoolbar = el.matches('[data-type="gallery"]');
				if (!isGalleryAosGtoolbar) return;
				if (keepGToolbarVisible) {
					elem.classList.add('_gtoolbar_visible');
					delete el.dataset.gtoolbarKeepVisible;
					return;
				}
				if (el.dataset.gtoolbarBound === 'true') return;
				el.dataset.gtoolbarBound = 'true';

				let aos_finished = false;

				const cleanup = () => {
					el.removeEventListener('transitionend', aosOnend);
					el.removeEventListener('animationend', aosOnend);

					if (el._gtoolbarTimer) {
						clearTimeout(el._gtoolbarTimer);
						el._gtoolbarTimer = null;
					}

					el._gtoolbarAosOnend = null;
				};

				const aosFinish = () => {
					if (aos_finished) return;
					aos_finished = true;

					if (elem.classList.contains('_inview')) {
						elem.classList.add('_gtoolbar_visible');
					}

					cleanup();
				};

				const aosOnend = (e) => {
					if (e.target !== el) return;
					if (e.type === 'transitionend') {
						if (e.propertyName !== 'transform' && e.propertyName !== 'opacity') return;
					}

					aosFinish();
				};

				el._gtoolbarAosOnend = aosOnend;

				el.addEventListener('transitionend', aosOnend);
				el.addEventListener('animationend', aosOnend);

				const delay = parseInt(el.dataset.aosDelay || '0', 10);
				const duration = parseInt(el.dataset.aosDuration || '400', 10);
				el._gtoolbarTimer = setTimeout(aosFinish, delay + duration);

			} else {
				elem.classList.remove('_inview');
				elem.classList.remove('_gtoolbar_visible');
				
				if (el.dataset.gtoolbarBound === 'true') {
					el.dataset.gtoolbarBound = 'false';
				}

				if (el._gtoolbarTimer) {
					clearTimeout(el._gtoolbarTimer);
					el._gtoolbarTimer = null;
				}

				if (el._gtoolbarAosOnend) {
					el.removeEventListener('transitionend', el._gtoolbarAosOnend);
					el.removeEventListener('animationend', el._gtoolbarAosOnend);
					el._gtoolbarAosOnend = null;
				}
			}
		});
	}, {
		threshold: 0
	});

	const aosReloadPoint_visibleObserved = new WeakSet();
	var aosReloadPoint_visibleObserver = new IntersectionObserver((entries, observer) => {
			entries.forEach(entry => {
				if(entry.isIntersecting) {
					if($('.element[data-aos]').length > 0) {
						scheduleBlockAOSRefresh?.(100);
					}

					observer.unobserve(entry.target);
				}
			});
		}, { 
			threshold: 0
		});


	const comnBody_domObserver = new MutationObserver(function(mutationsList, observer) {
		for (const mutation of mutationsList) {
			for (const node of mutation.addedNodes) {
				if (!(node instanceof HTMLElement)) continue;
				const $node = $(node);

				if($node.is('.element[class*="userEL"]') && !el_visibleObserved.has(node)) {
					el_visibleObserver.observe(node);
					el_visibleObserved.add(node);
				}
				$node.find('.element[class*="userEL"]').each(function () {
					if (!el_visibleObserved.has(this)) {
						el_visibleObserver.observe(this);
						el_visibleObserved.add(this);
					}
				});

				if($node.hasClass('dsgn-body')) {
					addScrollListener();
				}

				if($node.is('.element[data-pagename], .el-menu') || $node.find('.element[data-pagename], .el-menu').length > 0) {
					requestClnavScrollSync();
				}

				if($node.hasClass('el-menu') && !elmenu_resizeObserved.has(node)) {
					elmenu_resizeObserver.observe(node);
				}

				let aosReloadPoint;
				if($node.is('.cl-gtoolbar[data-sticky="ON"]')) aosReloadPoint = $node.closest('.elem, .element')[0];
				else if($node.is('._aosReloadPoint')) aosReloadPoint = $node.closest('.grid')[0];
				if(aosReloadPoint && !aosReloadPoint_visibleObserved.has(aosReloadPoint)) {
					aosReloadPoint_visibleObserver.observe(aosReloadPoint);
					aosReloadPoint_visibleObserved.add(aosReloadPoint);
				}

			}
		}
	});
	comnBody_domObserver.observe(document.body, { childList: true, subtree: true });
	$('.element[class*="userEL"]').each(function () {
		if (!el_visibleObserved.has(this)) {
			el_visibleObserver.observe(this);
			el_visibleObserved.add(this);
		}
	});

	$.clnav = {
		check: function() {
			var isElViewer = (window.parent && window.parent != this && $('.elviewhtml').length > 0) ? true : false;
			var elMenu = (isElViewer) ? $('.elviewwrap') : $('.el-menu');
			return elMenu.find('header').hasClass('cl-nav');
		},
		active: function(currentName) {
			const $nav = $('.cl-nav');
			const $basemobile = $('.clnav-basemobile');
			const $topmobile = $('.clnav-topmobile');
			const $sidemobile = $('.clnav-sidemobile');
			const $sidemap = $('.clnav-sidemap');
			const $navScope = $nav.add($basemobile).add($sidemobile).add($sidemap);
			const currentKey = normalizeClnavPageKey(currentName);
			$navScope.add($topmobile).find('.active').removeClass('active');
			$navScope.add($topmobile).find('.open').removeClass('open');

			if(currentKey === 'INTRO') return;

			$navScope.find('.cl-nav-item, .cl-subnav-item, .cl-mega-row').each(function () {
				const menuname = String(
					$(this).attr('data-menu-page') ||
					$(this).children('a[data-menu-page]').attr('data-menu-page') ||
					$(this).find('.cl-nav-name, .cl-subnav-name').eq(0).text()
				).trim().replace(/^\//g, '').split(',')[0];
				const menuKey = normalizeClnavMenuSlug(menuname);
				const menukey = getClnavHrefPageKey($(this).find('> a').eq(0).attr('href'));

				if (menuKey === currentKey || menukey === currentKey) {
					$(this).addClass('active');

					if ($(this).is('.cl-subnav-item')) {
						$(this).closest('.cl-nav-item').addClass('open');
					}

					if ($(this).is('.cl-mega-row[data-parent]')) {
						$(this).prevAll('.cl-mega-row.has-sub').eq(0).addClass('open');
					}
				}
			});

			$topmobile.find('.clnav-topmobile-item').each(function () {
				const menuname = String(
					$(this).attr('data-menu-page') ||
					$(this).children('a[data-menu-page]').attr('data-menu-page') ||
					$(this).find('.clnav-topmobile-name').eq(0).text()
				).trim().replace(/^\//g, '').split(',')[0];
				const menuKey = normalizeClnavMenuSlug(menuname);
				const menukey = getClnavHrefPageKey($(this).find('> a').eq(0).attr('href'));

				if (menuKey === currentKey || menukey === currentKey) {
					$(this).addClass('active');
				}
			});

			$topmobile.filter('[data-topmobile^="swipe"]').each(function() {
				const $active = $(this).find('.clnav-topmobile-list > .clnav-topmobile-item.active').first();
				if($active.length) {
					$active[0].scrollIntoView({
						inline:'center',
						block:'nearest'
					});
				}
			});
		},
		checkOverlapUsed: function(offTarget) {
			if (typeof isSet == 'undefined') isSet = false;
			if (typeof offTarget == 'boolean') offTarget = null;
			else if (offTarget instanceof jQuery) offTarget = offTarget[0];

			let _property = {
				onoff: (typeof property != 'undefined') ? property.HEADER : HEADER,
				view: (typeof property != 'undefined') ? property.VIEW : VIEW,
				one: isClnavOnePage(),
				page: (typeof property != 'undefined') ? property.PAGE : PAGE,
				settings: (typeof property != 'undefined') ? property.SETTINGS : SETTINGS,
				hide: (typeof property != 'undefined') ? property.SETTINGS?.block_display?.menu_display ?? 'ON' : SETTINGS?.block_display?.menu_display ?? 'ON',
			};

			var onoff = _property.onoff;
			if(onoff) {
				let disabled = false;

				let checkTopnav = false;
				let checkMeganav = false;
				if($.clnav.check()) {
					checkTopnav = $.clnav.checkLayout('topnav');
					checkMeganav = $.clnav.checkLayout('meganav');
				} else {
					checkTopnav = !$('header.navbar').hasClass('sidebar') && $('header.navbar .cl-menu-option[data-moption]').length === 0;
				}

				if((!checkTopnav && !checkMeganav)
					|| _property.view != ''
					|| _property.hide == 'OFF'
				) {
					disabled = true;
				}

				const checkView = (_property.view != '') ? true : false;
				const checkHide = (_property.hide == 'OFF') ? true : false;
				if((!checkTopnav && !checkMeganav) || checkView || checkHide) {
					disabled = true;
				}

				if(disabled) {
					onoff = false;
					if(offTarget) setMenuOverlap(false,false);
				}
			}

			if(offTarget
				&& typeof property == 'undefined'
				&& $.clnav.check() === false
			) {
				if(onoff) {
				} else {
					$('.el_0_ctrl.config-element-section').css('top', '0px');
				}
			}

			return onoff;
		},
		checkStickyY: function() {
			var checkY = 0;
			if($('body').hasClass('clnav-sticky-ON')) {
				checkY = document.querySelector('.dsgn-body').offsetTop;
			}

			return checkY;
		},
		checkStickyUsed: function() {
			var isElViewer = (window.parent && window.parent != this && $('.elviewhtml').length > 0) ? true : false;
			var elMenu = (isElViewer) ? $('.elviewwrap') : $('.el-menu');
			return elMenu.find('header.cl-nav .cl-nav-option').is('[data-sticky="false"]') ? false : true;
		},
		getStateSelector: function(mode) {
			if(typeof mode == 'undefined') mode = 'default';

			var s = {
				default: `.menu-${$.clnav.s.sid}`,
				overlap: `.clnav-state-overlap .menu-${$.clnav.s.sid}`,
				sticky: `.clnav-state-sticky .menu-${$.clnav.s.sid}`,
			};

			if(getOrDefault(s,mode,'') !== '') return getOrDefault(s,mode,'');
			else if(mode == 'all') return Object.values(s);
			else return '';
		},
		checkNowState: function(isSet,mode) {
			// console.log(`$.clnav.checkNowState(${isSet},${mode})`);
			if(typeof isSet !== 'boolean') isSet = false;
			if(typeof mode == 'undefined') mode = '';

			let prevState = $('body').attr('data-clnav-state');
			let state = ($('body').hasClass('clnav-overlap-ON')) ? 'overlap' : 'default';
			if($('body').hasClass('clnav-sticky-ON')) {
				if($.clnav.checkStickyY() < window.scrollY) state = 'sticky';
			}

			if(isSet) {
				$('body').attr('data-clnav-state', state)
					.removeClass(function (index, className) {
						return (className.match(/clnav-state-\S+/g) || []).join(' ');
					})
					.addClass(`clnav-state-${state}`);
			}

			if(mode != '') {
				return (mode === state) ? true : false;
			} else {
				return state;
			}
		},
		checkLayoutHorizontal: function(r,checkTopnav,checkMeganav,checkMeganavToggleH) {
			if(typeof r != 'boolean') r = true;
			let h_selector = [];

			if(checkTopnav) h_selector.push('[data-clnav-layout="topnav]');

			if(checkMeganav && checkMeganavToggleH) h_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle][data-clnav-orientation="horizontal"]');
			else if(checkMeganav) h_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle="overflow"][data-clnav-orientation="horizontal"]');
			else if(checkMeganavToggleH) h_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle="ON"][data-clnav-orientation="horizontal"]');

			if(r) return $('body').is(h_selector.join(','));
			else return h_selector.join(',');
		},
		checkLayoutVertical: function(r,checkSidenav,checkMeganav,checkMeganavOverflowV) {
			if(typeof r != 'boolean') r = true;
			let v_selector = [];

			if(checkSidenav) v_selector.push('[data-clnav-layout="sidenav]');

			if(checkMeganav && checkMeganavOverflowV) v_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle$="ON"][data-clnav-orientation="vertical"]');
			else if(checkMeganav) v_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle="ON"][data-clnav-orientation="vertical"]');
			else if(checkMeganavOverflowV) v_selector.push('[data-clnav-layout="meganav"][data-clnav-toggle="overflowON"][data-clnav-orientation="vertical"]');

			if(r) return $('body').is(v_selector.join(','));
			else return v_selector.join(',');
		},
		checkLayout: function(mode) {
			if(typeof mode == 'undefined' || !mode) mode = '';

			var isElViewer = (window.parent && window.parent != this && $('.elviewhtml').length > 0) ? true : false;
			var elMenu = (isElViewer) ? $('.elviewwrap') : $('.el-menu');

			/*
				상단메뉴 (feature = 'normal')
					└ .cl-nav[data-layout="topnav"][data-behavior="dropdown"]

				좌측메뉴 (feature = 'sidebar')
					├ .cl-nav[data-layout="topnav"][data-behavior="dropdown-right"]
					└ .cl-nav[data-layout="topnav"][data-behavior="dropdown-inline"]

				펼침메뉴 (feature = 'expand')
					└ .cl-nav[data-layout="meganav"][data-behavior="overflow-toggle"]

				토글메뉴 (feature = 'toggle')
					├ 좌측형(menu-toggle1) .cl-nav[data-layout="meganav"][data-behavior="toggle-vertical"]
					└ 펼침형(menu-toggle2) .cl-nav[data-layout="meganav"][data-behavior="toggle-horizontal"]
			*/

			if(mode.split(',').length > 1) {
				return elMenu.find('header').is(`.cl-nav[data-layout="${mode.split(',')[0]}"][data-behavior="${mode.split(',')[1]}"]`);
			} else {
				return elMenu.find('header').is(`.cl-nav[data-layout="${mode}"]`);
			}
		},
		getLayoutPatterns: function(el, k, withSet = false) {
			if(typeof k == 'undefined') k = 'layout';

			var tmp_clnavattr = getElementLiveData(el);
			var behavior = getOrDefault(tmp_clnavattr,'behavior','');
			var l = getOrDefault(tmp_clnavattr,'layout','topnav');
			var lp = getOrDefault(tmp_clnavattr,'layoutPattern','1row/3col/brand_nav--fix');
			var lp_tmp = lp.split('/');
			var lp_row = Number(lp_tmp[0].replace('row',''));
			var lp_col = Number(lp_tmp[1].replace('col',''));
			var lp_table = [];
			var lp_attr = {};

			if(k == 'layout') return l;
			else if(k == 'val') return lp;
			else if(k == 'set') withSet = true;

			for (let i = 2; i < lp_tmp.length; i++) {
				lp_table.push(lp_tmp[i].split('-'));
			}

			if(withSet) el.find('.cl-nav-option').removeAttr('data-layout-pattern-toggle data-layout-pattern-brand data-layout-pattern-nav data-layout-pattern-fix');
			var tmp_position = ['left','center','right'];
			$.each(lp_table, function(i,v) {
				$.each(v, function(i2,v2) {
					var tmp_target = v2.split('_');
					$.each(tmp_target, function(i3,v3) {
						if(v3 != '' && i2 <= 3) {
							lp_attr[`data-layout-pattern-${v3}`] = `${i+1}-${tmp_position[i2]}`;
							if(withSet) el.find('.cl-nav-option').attr(`data-layout-pattern-${v3}`,`${i+1}-${tmp_position[i2]}`);
						}
					});
				});
			});

			var isClnav = {
				top: (l == 'topnav') ? true : false,
				side: (l == 'sidenav') ? true : false,
				mega: (l == 'meganav') ? true : false,
				
				dropdown: (behavior == 'dropdown') ? true : false,
				sideDropdownInline: (behavior == 'dropdown-inline') ? true : false,
				sideDropdownRight: (behavior == 'dropdown-right') ? true : false,
				topOverflow: (l == 'topnav' && behavior == 'overflow-nowrap') ? true : false,
				megaOverflow: (l == 'meganav' && behavior == 'overflow-toggle') ? true : false,
				megaToggle: (l == 'meganav' && $.inArray(behavior, ['toggle-horizontal','toggle-vertical']) > -1) ? true : false,
			};

			// now header
			var used = {
				toggle: $.clnav.checkUsedArea('toggle'),
				brand: $.clnav.checkUsedArea('brand'),
				nav: $.clnav.checkUsedArea('nav'),
				fix: $.clnav.checkUsedArea('fix')
			};

			var usedType = 9; // brand[x] nav[x] fix[x]
			if(used.brand && used.nav && used.fix) usedType = 1; // brand[o] nav[o] fix[o]
			else if(!used.brand && used.nav && used.fix) usedType = 2; // brand[x] nav[o] fix[o]
			else if(used.brand && used.nav && !used.fix) usedType = 3; // brand[o] nav[o] fix[x]
			else if(used.brand && !used.nav && used.fix) usedType = 4; // brand[o] nav[x] fix[o]
			else if(used.brand && !used.nav && !used.fix) usedType = 5; // brand[o] nav[x] fix[x]
			else if(!used.brand && used.nav && !used.fix) usedType = 6; // brand[x] nav[o] fix[x]
			else if(!used.brand && !used.nav && used.fix) usedType = 7; // brand[x] nav[x] fix[o]

			if(k == 'layout_space') usedType = 1;

			var layout_space = {
				case1	: {layout_space: { row:{target:'fix',position:'left',label:'nav-right'}, col:{target:'brand',position:'right',label:'nav-left'} }},
				case1_1	: {layout_space: { row:{target:'fix',position:'left',label:'nav-right'} }},
				case1_2	: {layout_space: { col:{target:'brand',position:'right',label:'nav-left'} }},
				case2	: {layout_space: { row:{target:'brand',position:'bottom',label:'nav-bottom'}, col:{target:'fix',position:'left',label:'nav-right'} }},
				case3	: {layout_space: { row:{target:'fix',position:'bottom',label:'nav-top'}, col:{target:'brand',position:'right',label:'nav-left'} }},
				case3_1	: {layout_space: { row:{target:'fix',position:'bottom',label:'nav-top'} }},
				case4	: {layout_space: { row:{target:'nav',position:'top',label:'nav-top',check:'brand,fix'}}},
				case5	: {layout_space: { row:{target:'brand',position:'bottom',label:'nav-top'}, col:{target:'fix',position:'bottom',label:'nav-bottom'} }},
				case5_1	: {layout_space: { row:{target:'brand',position:'bottom',label:'nav-top'} }},
			};

			/* clnav 메뉴 레이아웃 추가 */
			var lp_template = new Map();

			if(isClnav.top) {
				if($.inArray(usedType, [1,2,3,4]) > -1) lp_template.set('1row/3col/brand_nav--fix',		{code:1, ...layout_space.case1_2});
				if($.inArray(usedType, [1,2,3]) > -1) lp_template.set('1row/3col/brand-nav-fix',		{code:2});
				if($.inArray(usedType, [1,3]) > -1) lp_template.set('1row/3col/brand--nav_fix',			{code:3, ...layout_space.case1_1});
				if($.inArray(usedType, [1,2,4,5,6,7]) > -1) lp_template.set('1row/4col/brand_nav_fix--',		{code:4, ...layout_space.case1});
				if($.inArray(usedType, [1,2,3,4,5,6,7]) > -1) lp_template.set('1row/5col/-brand_nav_fix-',		{code:5, ...layout_space.case1});
				if($.inArray(usedType, [1,3,4,5,6,7]) > -1) lp_template.set('1row/4col/--brand_nav_fix',		{code:6, ...layout_space.case1});

				if($.inArray(usedType, [1]) > -1) lp_template.set('2row/2col/brand--/nav--fix',		{code:7, ...layout_space.case5_1});
				if($.inArray(usedType, [1,3,4]) > -1) lp_template.set('2row/2col/-brand-/nav--fix',	{code:8, ...layout_space.case5_1});

				if($.inArray(usedType, [1,3]) > -1) lp_template.set('2row/4col/-brand-/-nav_fix-',	{code:9, ...layout_space.case2});
				if($.inArray(usedType, [1,3]) > -1) lp_template.set('2row/3col/brand--/nav_fix--',	{code:10, ...layout_space.case2});

				if($.inArray(usedType, [1,2]) > -1) lp_template.set('2row/2col/brand--fix/nav--',	{code:11, ...layout_space.case4});
				if($.inArray(usedType, [1,2,3]) > -1) lp_template.set('2row/2col/brand--fix/-nav-',	{code:12, ...layout_space.case4});
				if($.inArray(usedType, [1,2,3]) > -1) lp_template.set('2row/2col/brand--fix/--nav',	{code:13, ...layout_space.case4});

				if($.inArray(usedType, [1,4]) > -1) lp_template.set('2row/2col/--fix/brand--nav',	{code:14, ...layout_space.case3_1});
				if($.inArray(usedType, [1]) > -1) lp_template.set('2row/2col/--fix/brand_nav--',	{code:15, ...layout_space.case3});

			} else if(isClnav.megaOverflow) {
				lp_template.set('2row/2col/brand--/nav--fix',	{code:7, ...layout_space.case5_1});
				if($.inArray(usedType, [1,3,4,5]) > -1) lp_template.set('2row/2col/-brand-/nav--fix',	{code:8, ...layout_space.case5_1});
				if($.inArray(usedType, [1,4,5]) > -1) lp_template.set('2row/3col/--brand/nav--fix',		{code:16, ...layout_space.case5_1});
				if($.inArray(usedType, [1,2,3,6]) > -1) lp_template.set('2row/4col/-brand-/-nav-fix',	{code:17, ...layout_space.case5_1});
			} else if(isClnav.megaToggle) {
				lp_template.set('1row/3col/toggle-brand-fix',	{code:18});
			} else if(isClnav.side) {
				lp_template.set('row/1col/brand--/fix--/nav--/fixlang--',    {code:19});
				lp_template.set('row/1col/-brand-/-fix-/-nav-/-fixlang-',    {code:20});
				lp_template.set('row/1col/--brand/--fix/--nav/--fixlang',    {code:21});
			}

			switch(k) {
				case 'template_key':
					var order = [...lp_template.values()].map(value => value.code);

					/* sample list sort */
					if(isClnav.top) {
						if(usedType === 1) order = [1,4,2,5,3,6,10,8,7,9,11,14,12,15,13];
						else if(usedType === 2) order = [4,5,1,11,2,12,3,13];
						else if(usedType === 3) order = [1,10,2,5,3,6,13,8,12,9];
						else if(usedType === 4) order = [1,7,4,10,5,9,6,8,14];
						else if($.inArray(usedType,[5,6,7]) > -1) order = [4,5,6];
					}

					var sorted_keys = order.map(code => {
						const entry = [...lp_template.entries()].find(
							([key, value]) => value.code === code
						);
						return entry?.[0];
					}).filter(Boolean);
					return sorted_keys;
					break;

				case 'attr':
					return lp_attr;
					break;

				case 'code':
					return lp_template.get(lp)?.code ?? 0;
					break;

				case 'layout_space':
					return lp_template.get(lp)?.layout_space ?? {};
					break;

				default:
					break;
			}
		},
		getStyle: function(el, k) {
			if (typeof k === 'undefined') k = 'nav';

			if (window.jQuery && el instanceof jQuery) el = el[0];
			if(!el) return;

			var nav = el.matches?.('.cl-nav') ? el : el.querySelector('.cl-nav');
			if (nav) el = nav;

			var tmp_clnavattr = getElementLiveData(el);
			var layout = getOrDefault(tmp_clnavattr,'layout','');
			var behavior = getOrDefault(tmp_clnavattr,'behavior','');
			var nav_style = getOrDefault(tmp_clnavattr,'navStyle','');
			var subnav_style = getOrDefault(tmp_clnavattr,'subnavStyle','');
			var fixnav_set_style = getOrDefault(tmp_clnavattr,'fixnavSetStyle','');
			var fixnav_lang_style = getOrDefault(tmp_clnavattr,'fixnavLangStyle','');

			if(k == 'fix') return {set:fixnav_set_style, lang:fixnav_lang_style};
			else if(k == 'fixset') return fixnav_set_style;
			else if(k == 'fixlang') return fixnav_lang_style;
			else if(k == 'nav') return nav_style;
			else if(/^navstyle_/.test(k)) {
				var style_arr = nav_style.match(/^([a-zA-Z]+)(\d+)$/);
				var style_type = nav_style;
				var style_num = 0;
				if(style_arr) {
					style_type = style_arr[1];
					style_num = style_arr[2];
				}
				if(k == 'navstyle_type') return style_type;
				else if(k == 'navstyle_num') return style_num;

				var isV = ($.clnav.checkLayout('sidenav') || $.clnav.checkLayout('meganav,toggle-vertical')) ? true : false;

				var navstyle_init = {
					none:		{on:true, key:'none', memo:'컬러 9', block:['menu-top1','menu-top7','menu-top10','menu-top12','menu-left2','menu-left6','menu-toggle1','menu-toggle2']},

					bgcolor1:	{on:true, key:'fill', memo:'면 7'},
					bgcolor2:	{on:true, key:'fill', memo:''},

					fill1:		{on:true, key:'fill', memo:'면 4'},
					fill2:		{on:true, key:'fill', memo:'면 5', block:['menu-top5','menu-left5']},
					fill3:		{on:true, key:'fill', memo:'면 6', block:['menu-top17','menu-left8']},

					line1:		{on:true, key:'line', memo:'선 3', block:['menu-top2','menu-top9','menu-top11','menu-top16','menu-top22','menu-left3']},
					line2:		{on:true, key:'line', memo:'블럭 menu-top23', block:['menu-top23']},
					line3:		{on:true, key:'line', memo:'블럭 menu-full1', block:['menu-full1','menu-full2']},
					line4:		{on:true, key:'line', memo:'블럭 menu-top19', block:['menu-top6','menu-top15','menu-top19']},
					line5:		{on:!isV, key:'icon', memo:''},

					dot1:		{on:true, key:'icon', memo:''},
					dot2:		{on:true, key:'icon', memo:'점 1', block:['menu-top28']},
					dot3:		{on:!isV, key:'icon', memo:''},
					dot4:		{on:!isV, key:'icon', memo:'점 2'},

					icon1:		{on:true, key:'icon', memo:'좌측메뉴 17, 21', block:['menu-top14','menu-top27','menu-left1','menu-left9']},
					icon2:		{on:true, key:'icon', memo:'좌측메뉴 19'},
					icon3:		{on:true, key:'icon', memo:''},
					icon4:		{on:true, key:'icon', memo:''},
					icon5:		{on:true, key:'icon', memo:'좌측메뉴 20'},
					icon6:		{on:isV,  key:'icon', memo:'좌측메뉴 18'},
					icon7:		{on:!isV, key:'icon', memo:''},
					icon8:		{on:!isV, key:'icon', memo:''},

					bracket1:	{on:true, key:'etc', memo:'텍스트 14', block:['menu-top21']},
					bracket2:	{on:true, key:'etc', memo:'블럭 menu-left4', block:['menu-left4']},

					chars1:		{on:true, key:'character', memo:'텍스트 16', block:['menu-top4','menu-top20','menu-left25']},
					chars2:		{on:true, key:'character', memo:'텍스트 13', block:['menu-top3','menu-top13','menu-left26']},
					chars3:		{on:true, key:'character', memo:'컬러 10', block:['menu-top18']},

					layered1:	{on:true, key:'character', memo:'텍스트 11, 15', block:['menu-top8','menu-top28','menu-left7']},
				}

				var navstyle_list = [];
				navstyle_list.push('none');
				navstyle_list.push('chars1','chars2','layered1','chars3');
				navstyle_list.push('line1','line2','line3','line4');
				navstyle_list.push('dot1','dot2','dot3','dot4','icon5','line5','icon1','icon2','icon3','icon4','icon6','icon7','icon8');
				navstyle_list.push('bgcolor1','bgcolor2','fill1','fill2','fill3');
				navstyle_list.push('bracket1','bracket2');

				var idx = {};
				var navstyle_template = {};
				$.each(navstyle_list, function (i,k) {
					var tmp_obj = navstyle_init?.[k] || {on:false, key:'undefined'};

					var tmp_key = tmp_obj.key;
					if(typeof idx?.[tmp_key] === 'undefined') idx[tmp_key] = 0;
					idx[tmp_key] ++;

					var tmp_label = (tmp_obj.key == 'none') ? $.lang[LANG]['config.aos.m.no-motion'] : `${tmp_obj.key} ${String(idx[tmp_key]).padStart(2,'0')}`;
					tmp_obj['label'] = tmp_label;
					navstyle_template[k] = tmp_obj;
				});
				if(k == 'navstyle_label') return navstyle_template?.[nav_style]?.label || nav_style;
				if(k == 'navstyle_info') return navstyle_template?.[nav_style] || {};
				else if(k == 'navstyle_template') return navstyle_template;
			}
			else if(k == 'subnav') return subnav_style;
			else if(k == 'subnav_template') {
				var isClnav = {
					top: (layout == 'topnav') ? true : false,
					side: (layout == 'sidenav') ? true : false,
					mega: (layout == 'meganav') ? true : false,

					dropdown: (behavior == 'dropdown') ? true : false,
					sideDropdownInline: (behavior == 'dropdown-inline') ? true : false,
					sideDropdownRight: (behavior == 'dropdown-right') ? true : false,
					topOverflow: (layout == 'topnav' && behavior == 'overflow-nowrap') ? true : false,
					megaOverflow: (layout == 'meganav' && behavior == 'overflow-toggle') ? true : false,
					megaToggle: (layout == 'meganav' && $.inArray(behavior, ['toggle-horizontal','toggle-vertical']) > -1) ? true : false,
				};

				var style_template = [];
				if(isClnav.dropdown || isClnav.sideDropdownInline || isClnav.sideDropdownRight) {
					if(k == 'subnav_template') {
						style_template = Array.from({ length: 12 }, (_, i) => `boxed${i + 1}`).filter(item => item !== 'boxed5');
						if(isClnav.side) style_template.push('inline1');
					}
				} else if(isClnav.mega) {
					if(k == 'subnav_template') {
						style_template = ['minimal1'];
					}
				}

				return style_template;
			}
			else {
				return [];
			}
		},
		checkNavCtrls: function(el, navstyle, k) {
			if (el instanceof jQuery) el = el[0];
			if (!el || !el.attributes) return false;
			const $el = ($(el).find('.cl-nav').length > 0) ? $(el).find('.cl-nav') : $(el);

			if (typeof navstyle !== 'string') navstyle = $el.attr('data-nav-style') || 'default';
			if (typeof k !== 'string') k = '';

			/*
				효과없음 default
				텍스트 컬러 color
				배경 컬러 bgcolor
				면 fill
				선 line
				점 dot 
				마커 marker
				아이콘 icon 
				괄호 bracket
				이름요소 2개추가 layered
				이름요소 글짜 쪼갬 chars
			*/

			const style_type = $.clnav.getStyle($el,'navstyle_type');
			let ctrl_root = [];
			if($.inArray(style_type, ['bgcolor','fill','dot','line','icon','bracket','marker']) > -1) ctrl_root.push('--nav-style-active');

			if(k == '') {
				return ctrl_root;
			} else {
				return ctrl_root.indexOf(k) > -1 ? true : false;
			}			
		},
		checkSubnavCtrls: function(el, k) {
			if (el instanceof jQuery) el = el[0];
			if (!el || !el.attributes) return false;
			if (typeof k !== 'string') return false;

			const checkSidenav = el.querySelector('.cl-nav')?.getAttribute('data-layout') === 'sidenav';
			const checkDropdown = el.querySelector('.cl-nav')?.getAttribute('data-behavior')?.startsWith('dropdown') ?? false;
			const styleKey = el.querySelector('.cl-nav')?.getAttribute('data-subnav-style') || '';
			if(!styleKey) return false;

			const boxed_style = {
				basic: [
					'--subnav-list-padding-row',
					'--subnav-padding-row',
					'--subnav-padding-col',
					'--subnav-list-bgcolor',
					'--subnav-list-line-onoff'
				],
				hybrid: [
					'--subnav-list-padding-row',
					'--subnav-padding-row',
					'--subnav-padding-col',
					'--subnav-list-bgcolor',
					'--subnav-list-line-onoff',
					'--subnav-bgcolor-hover',
					'--subnav-bgcolor-active'
				],
				item: [
					'--subnav-list-padding-row',
					'--subnav-padding-row',
					'--subnav-padding-col',
					'--subnav-bgcolor',
					'--subnav-bgcolor-hover',
					'--subnav-bgcolor-active'
				]
			};

			const styleGroupMap = {
				'minimal1': ['--subnav-padding-row','--subnav-padding-col'],

				'inline1': boxed_style.basic,
				'boxed2': boxed_style.basic,
				'boxed3': boxed_style.basic,

				'boxed4': boxed_style.hybrid,
				'boxed7': boxed_style.hybrid,
				'boxed9': boxed_style.hybrid,
				'boxed10': boxed_style.hybrid,

				'boxed12': boxed_style.item
			};

			let custom_style = [
				...(styleGroupMap[styleKey] || boxed_style.basic)
			];

			if (styleKey.startsWith('boxed')) {
				if (checkDropdown) custom_style.push(`--subnav-position-${checkSidenav ? 'x' : 'y'}`);
				custom_style.push('--subnav-shadow');
			}

			const rootKey = k.trim().startsWith('--') ? k.trim() : `--${k.trim()}`;
			return custom_style.includes(rootKey);
		},
		hasMobileToggleContent: function(thisHeader) {
			const $header = $(thisHeader).first();
			if(!$header.length) return false;

			const hasNav = $header.find('.cl-nav-section.main .cl-nav-list > .cl-nav-item').filter(function() {
				const $item = $(this);
				if($item.hasClass('hide')) return false;
				const label = $.clnav.getMobileNavNameText($item.find('.cl-nav-name').eq(0)).trim();
				return label !== '' && label !== 'INTRO';
			}).length > 0;
			const hasFix = $header.find('.cl-fixnav-item').filter(function() {
				const $item = $(this);
				if($item.hasClass('hide') || $item.hasClass('sidemap')) return false;

				let key = '';
				if($item.hasClass('search')) key = 'search';
				else if($item.hasClass('cart')) key = 'cart';
				else if($item.hasClass('lang')) key = 'lang';
				else if($item.hasClass('loginout')) key = 'um';

				if(key && typeof $.clnav.checkFixnavStatue == 'function') return $.clnav.checkFixnavStatue($header,key,'on');
				return true;
			}).length > 0;

			return hasNav || hasFix;
		},
		checkBasemobileUsed: function(clmenuEL) {
			let basemobileUsed = false;

			clmenuEL.find('.cl-nav[data-basemobile]').each(function() {
				basemobileUsed = $.clnav.isBasemobileHeaderUsed($(this));
				if(basemobileUsed) return false;
			});

			return basemobileUsed;
		},
		isBasemobileHeaderUsed: function(thisHeader) {
			const $nav = $(thisHeader).first();
			if(!$nav.length || !$nav.is('[data-basemobile]')) return false;

			const basemobile = $nav.attr('data-basemobile') || '';
			const parts = basemobile === 'modoo'
				? ['brand','fix','toggle']
				: basemobile.split('-').filter(Boolean).map(function(part) { return part === 'cart' ? 'fix' : part; });
			const mobileFixOff = $.clnav.getMobileOptions($nav,'fixOff') || [];
			const hasPart = function(part) {
				return $.inArray(part, parts) > -1;
			};
			const hasMobileFix = function(className,key) {
				if(!hasPart('fix') || $.inArray(key,mobileFixOff) > -1) return false;

				const $item = $nav.find(`.cl-fixnav-item.${className}:not(.hide)`).not('.sidemap').first();
				if(!$item.length) return false;
				if(typeof $.clnav.checkFixnavStatue == 'function') return $.clnav.checkFixnavStatue($nav,key,'on');
				return true;
			};

			if(hasPart('brand') && !$nav.find('.cl-nav-brand').hasClass('off')) return true;
			if(hasMobileFix('search','search')) return true;
			if(hasMobileFix('loginout','um')) return true;
			if(hasMobileFix('cart','cart')) return true;
			if(hasMobileFix('lang','lang')) return true;
			if(hasPart('toggle') && $.inArray('toggle',mobileFixOff) < 0 && !$nav.is('[data-sidemobile="OFF"]') && $.clnav.hasMobileToggleContent($nav)) return true;

			return false;
		},
		checkUsedArea: function(k) {
			if(typeof k == 'undefined') k = '';
			k = k.split(',');

			var isElViewer = (window.parent && window.parent != this && $('.elviewhtml').length > 0) ? true : false;
			var clmenuEL = (isElViewer) ? $('.elviewwrap') : $('.cl-menu');

			var used = false;
			$.each(k, function(i,key) {
				switch(key) {
					case 'toggle':
						if(clmenuEL.find('.cl-nav-toggle').css('display') != 'none') used = true;
						break;
					case 'brand':
						if(!clmenuEL.find('.cl-nav-brand').hasClass('off')) used = true;
						break;
					case 'nav':
						if(clmenuEL.find('.cl-nav-item').length > 0) used = true;
						break;
					case 'fix':
						if(clmenuEL.find('.cl-fixnav-item:not(.hide)').length > 0) used = true;
						break;
					case 'fixum':
						if(clmenuEL.find('.cl-fixnav-item.loginout:not(.hide)').length > 0) used = true;
						break;
					case 'fixlang':
						if(clmenuEL.find('.cl-fixnav-item.lang:not(.hide)').length > 0) used = true;
						break;
					case 'fixsearch':
						if(clmenuEL.find('.cl-fixnav-item.search:not(.hide)').length > 0) used = true;
						break;
					case 'fixcart':
						if(clmenuEL.find('.cl-fixnav-item.cart:not(.hide)').length > 0) used = true;
						break;

					case 'subnav':
						if(clmenuEL.find('.cl-subnav-item').length > 0) used = true;
						break;

					case 'mobile':
						const checkBasemobile = $.clnav.checkBasemobileUsed(clmenuEL);
						const checkTopmobile = clmenuEL.find('.cl-nav').is('[data-topmobile]');
						const checkSidemobile = clmenuEL.find('.cl-nav').filter(function() {
							return !$(this).is('[data-sidemobile="OFF"]') && $.clnav.hasMobileToggleContent($(this));
						}).length > 0;
						if (checkTopmobile || checkBasemobile || checkSidemobile) used = true;
						break;

					case 'topmobile':
						if(clmenuEL.find('.cl-nav').is('[data-topmobile]')) used = true;
						break;

					case 'sidemobile':
						if(clmenuEL.find('.cl-nav').filter(function() { return !$(this).is('[data-sidemobile="OFF"]') && $.clnav.hasMobileToggleContent($(this)); }).length > 0) used = true;
						break;

					case 'basemobile':
						if($.clnav.checkBasemobileUsed(clmenuEL)) used = true;
						break;

					default:
						break;
				}

				if(used) return false;
			});

			return used;
		},
		setSidemap: function(thisHeader) {
			if(!thisHeader.find('.cl-nav-option').is('[data-sidemap="true"]')) return;

			const $tmp_sidemap_brand = thisHeader.find('.cl-nav-brand').clone();
			const $tmp_sidemap_nav = thisHeader.find('.cl-nav-list').clone();

			$tmp_sidemap_brand.find('.cl-nav-brand-image').remove();
			$tmp_sidemap_nav.find('.clnav-nowrap-btn').remove();
			$tmp_sidemap_nav.find('.dropdown-menu').removeClass('dropdown-menu');
			$tmp_sidemap_nav.find('.dropdown > a > .fa').remove();
			$tmp_sidemap_nav.find('.dropdown > a').append(clSVG('arrow_down',14,14,true,'cl-nav-caret'));

			$('.clnav-sidemap').remove();
			$('.dsgn-body').after(`
				<div class="clnav-sidemap">
					<div class="clnav-sidemap-close">${clSVG('close_l',18,18,true)}</div>
					${$tmp_sidemap_brand.prop('outerHTML')}
					${$tmp_sidemap_nav.prop('outerHTML')}
				</div>
			`);
		},
		getMobileOptions: function($thisHeader,key) {
			const $navopts = $thisHeader.find('.cl-nav-option');
			const $navmopts = $thisHeader.find('.cl-nav-option-m');
			const defaultBasemobile = $.clnav.getDefaultBasemobile($thisHeader);
			const normalizeBasemobile = function(val) {
				if(val === 'modoo') return val;
				const normalized = (val || '').split('-').filter(Boolean).map(function(part) {
					return part === 'cart' ? 'fix' : part;
				}).join('-');
				const legacyMap = {
					'brand-fix-toggle': 'brand-fix-toggle',
					'toggle-brand-fix': 'toggle-brand-fix',
					'toggle-fix-brand': 'toggle-fix-brand',
					'brand-toggle': 'brand-fix-toggle',
					'toggle-brand': 'toggle-brand-fix',
					'brand-fix': 'brand-fix-toggle',
					'fix-brand': 'toggle-fix-brand',
					'brand': 'brand-fix-toggle',
				};
				return legacyMap[normalized] || defaultBasemobile;
			};
			const normalizeBasemobileFixOff = function(val) {
				return (val || '').split(',').map(function(item) {
					return item.trim() === 'loginout' ? 'um' : item.trim();
				}).filter(function(item, idx, arr) {
					return $.inArray(item, ['toggle','search','um','cart','lang']) > -1 && arr.indexOf(item) === idx;
				});
			};
			const getDefaultBasemobileFixOff = function() {
				const defaultOff = ['search','um','cart','lang'];
				if($.clnav.s?.checkSM) defaultOff.splice(defaultOff.indexOf('cart'),1);
				return defaultOff;
			};
			let mopts = {
				base: defaultBasemobile,
				top: {
					val: '',
					prev: 'default',
					view: 'default',
					onoff: false,
					sticky:'OFF',
				},
				fixOff: [],
				side: {
					onoff: true,
					val: 'default',
					prev: 'default',
					view: 'default',
					type: 'default',
					search: 'overlay'
				}
			};

			if($thisHeader.is('[data-basemobile]')) {
				const rawBasemobile = $thisHeader.attr('data-basemobile');
				mopts.base = normalizeBasemobile(rawBasemobile);
				if(rawBasemobile !== mopts.base) $thisHeader.attr('data-basemobile',mopts.base);
			}
			if($navmopts.is('[data-basemobile-fix-off]')) {
				mopts.fixOff = normalizeBasemobileFixOff($navmopts.attr('data-basemobile-fix-off'));
			}
			else {
				mopts.fixOff = getDefaultBasemobileFixOff();
			}
			$navmopts.attr('data-basemobile-fix-off',mopts.fixOff.join(','));
			if(mopts.base === 'modoo') {
				mopts.side.val = 'defaultmodoo';
				mopts.side.prev = 'defaultmodoo';
				mopts.side.view = 'defaultmodoo';
				mopts.side.type = 'defaultmodoo';
			}

			const legacySidemobileVal = $navmopts.attr('data-sidemobile');
			if(typeof legacySidemobileVal !== 'undefined') {
				if(!$thisHeader.is('[data-sidemobile]') && legacySidemobileVal !== 'default') $thisHeader.attr('data-sidemobile', legacySidemobileVal);
				$navmopts.removeAttr('data-sidemobile');
			}

			if($thisHeader.is('[data-topmobile]')) mopts.top.val = $thisHeader.attr('data-topmobile');
			if($navmopts.is('[data-topmobile-prev]')) mopts.top.prev = $navmopts.attr('data-topmobile-prev') || 'default';
			mopts.top.view = mopts.top.val || mopts.top.prev || 'default';
			mopts.top.onoff = mopts.top.val !== '';
			if($navmopts.is('[data-topmobile-sticky="true"]')) mopts.top.sticky = 'ON';

			if(mopts.base === 'modoo') mopts.side.prev = 'defaultmodoo';
			else if($navmopts.is('[data-sidemobile-prev]')) mopts.side.prev = $navmopts.attr('data-sidemobile-prev') || 'default';
			if($thisHeader.is('[data-sidemobile="OFF"]')) {
				mopts.side.onoff = false;
				mopts.side.view = mopts.side.prev || 'default';
			}
			else {
				const sidem_val = (mopts.base === 'modoo') ? 'defaultmodoo' : ($thisHeader.attr('data-sidemobile') || 'default');
				if(typeof $.clnav.getSideMobileLayouts[sidem_val] == 'function') {
					mopts.side.val = sidem_val;
				}
				mopts.side.view = mopts.side.val || mopts.side.prev || 'default';
				mopts.side.type = mopts.side.val.replace(/\d+$/, '');
			}
			if(mopts.side.val === 'drawer2') mopts.side.search = 'inline';

			if(typeof key == 'undefined' || !mopts.hasOwnProperty(key.split('.')[0])) return mopts;

			const keys = key.split('.');
			if(keys.length == 1) return mopts[keys[0]];
			if(keys.length == 2 && typeof mopts[keys[0]] == 'object' && mopts[keys[0]].hasOwnProperty(keys[1])) return mopts[keys[0]][keys[1]];

			return mopts;
		},
		getDefaultBasemobile: function($thisHeader) {
			if($.clnav.s?.checkModoo && $thisHeader.is('[data-by="mda"]')) return 'modoo';
			if($thisHeader.is('[data-layout="meganav"][data-behavior="overflow-toggle"], [data-layout="meganav"][data-behavior="toggle-horizontal"], [data-layout="meganav"][data-behavior="toggle-vertical"]')) {
				return 'toggle-brand-fix';
			}
			return 'brand-fix-toggle';
		},
		getTopMobileMenuDefaultSelection: function($thisHeader) {
			return $.clnav.getTopMobileMenuOptions($thisHeader)
				.filter(function(item) {
					return item.depth === 0 && !item.disabled;
				})
				.slice(0, 9)
				.map(function(item) {
					return item.key;
				});
		},
		getTopMobileMenuOptions: function($thisHeader) {
			const options = [];
			const keys = {};
			const getOptionKey = function($item, label, depth) {
				let key = String(
					$item.attr('data-menu-link-id') ||
					$item.children('a[data-menu-link-id]').attr('data-menu-link-id') ||
					$item.attr('data-menu-page') ||
					$item.children('a[data-menu-page]').attr('data-menu-page') ||
					''
				).trim();
				if(!key) key = `${depth}:${label}`;
				if(!keys[key]) {
					keys[key] = true;
					return key;
				}

				let idx = 2;
				while(keys[`${key}:${idx}`]) idx++;
				key = `${key}:${idx}`;
				keys[key] = true;
				return key;
			};
			const addOption = function($item, depth) {
				const $name = $item.find(depth === 0 ? '.cl-nav-name' : '.cl-subnav-name').eq(0);
				const label = $.clnav.getMobileNavNameText($name).trim();
				if(!label) return;

				const key = getOptionKey($item,label,depth);

				options.push({
					key: key,
					label: label,
					depth: depth,
					topmobile: $item.attr('data-topmobile'),
					disabled: $item.children('a').first().is('[attr-folder="true"]'),
					$item: $item
				});
			};

			$thisHeader.find('.cl-nav-section.main .cl-nav-list > .cl-nav-item').each(function() {
				const $navItem = $(this);
				addOption($navItem,0);
				$navItem.find('.cl-subnav-list > .cl-subnav-item').each(function() {
					addOption($(this),1);
				});
			});

			return options;
		},
		getMobileNavNameText: function($name) {
			$name = $($name).first();
			if(!$name.length) return '';

			if($name.is('[data-style="layered"]')) {
				const orgText = $name.find('.org').first().text();
				if(orgText) return orgText;

				const copyText = $name.find('.copy').first().text();
				if(copyText) return copyText;
			}

			if($name.is('[data-style="chars"]')) {
				const chars = $name.find('.cl-nav-char').map(function() {
					return $(this).attr('data-char') || $(this).text();
				}).get();
				if(chars.length) return chars.join('');
			}

			return $name.text();
		},
		normalizeMobileNavNames: function($nav) {
			$nav.find('.cl-nav-icon').remove();
			$nav.find('.cl-nav-name, .cl-subnav-name').each(function() {
				const $name = $(this);
				const nameText = $.clnav.getMobileNavNameText($name);
				$name.removeAttr('data-style style').text(nameText);
			});

			return $nav;
		},
		buildTopMobileNav: function($thisHeader) {
			const options = $.clnav.getTopMobileMenuOptions($thisHeader);
			const hasTopmobileConfig = options.some(function(item) {
				return typeof item.topmobile != 'undefined';
			});
			let selected = hasTopmobileConfig
				? options.filter(function(item) { return !item.disabled && (item.topmobile === true || item.topmobile === 'true'); }).map(function(item) { return item.key; })
				: $.clnav.getTopMobileMenuDefaultSelection($thisHeader);
			if(selected.length === 0) selected = $.clnav.getTopMobileMenuDefaultSelection($thisHeader);

			const selectedMap = {};
			selected.forEach(function(key) {
				selectedMap[key] = true;
			});

			const $nav = $('<ul class="clnav-topmobile-list clnav-mobile-nav"></ul>');
			options.forEach(function(item) {
				if(item.disabled) return;
				if(!selectedMap[item.key]) return;

				const $item = item.$item.clone();
				$item
					.removeClass('cl-nav-item cl-subnav-item dropdown open hover last-hover')
					.addClass('clnav-topmobile-item');
				$item.find('.clnav-nowrap-btn, .cl-nav-child, .cl-nav-caret, .cl-nav-depth, .cl-subnav-wrap').remove();
				$item.find('.dropdown-menu').removeClass('dropdown-menu');
				$item.find('.cl-subnav-name').removeClass('cl-subnav-name').addClass('cl-nav-name');
				$item.children('a').removeClass('dropdown-toggle').removeAttr('data-toggle aria-expanded data-submenu');
				$.clnav.normalizeMobileNavNames($item);
				$item.find('.cl-nav-name').removeClass('cl-nav-name').addClass('clnav-topmobile-name');
				$nav.append($item);
			});

			return $nav;
		},
		getSideMobileChevronIcon: function(thisHeader,cls) {
			let icon = getElementRootCss(thisHeader,'--sidemobile-chevron-icon','1') || '1';
			let iconSize = getElementRootCss(thisHeader,'--sidemobile-chevron-icon-size','20px') || '20px';
			if(clSVG(`mobile_chevron${icon}`,24,24,false) === '') icon = '1';
			iconSize = normalizeBasemobileIconSize(iconSize);
			return clSVG(`mobile_chevron${icon}_${iconSize}`,24,24,true,cls || 'cl-nav-depth');
		},
		getMobileParts2: function(thisHeader,key) {
			const $brand = thisHeader.find('.cl-nav-brand').clone();
			// $brand.find('.cl-nav-brand-text').remove();

            let depthSvg = $.clnav.getSideMobileChevronIcon(thisHeader,'cl-nav-depth');

            const $nav = thisHeader.find('.cl-nav-list').clone();
            $nav.find('.clnav-nowrap-btn, .cl-nav-child, .cl-nav-caret').remove();
            $nav.find('.dropdown-menu').removeClass('dropdown-menu');
            $nav.find('.cl-nav-item.active.dropdown').addClass('open');
            $nav.find('.cl-nav-item.dropdown.active').has('.cl-subnav-item.active, .cl-fixsubnav-item.active').removeClass('active');
            $nav.find('.cl-nav-item.dropdown > a').append(depthSvg);

            const $loginout = thisHeader.find('.cl-fixnav-list:not(._bottom) .cl-fixnav-item.loginout .cl-fixsubnav-wrap').clone();

            const $search = thisHeader.find('.cl-fixnav-list:not(._bottom) .cl-fixnav-item.search').clone();
            $search.removeClass('search').addClass('m-search');
            $search.find('.cl-fixnav-icon').html(clSVG('fixbtn_search4',28,28));
            $search.find('.cl-fixnav-name').empty();

            const $lang = thisHeader.find('.cl-fixnav-list:not(._bottom) .cl-fixnav-item.lang').clone();
            $lang.removeClass('lang').addClass('m-lang');
            $lang.find('.cl-fixsubnav-wrap').prepend(`<div class="m-lang-close">${clSVG('close_l',16,16,false)}</div>`)
            $lang.find('.cl-fixnav-icon').html(clSVG(`fixbtn_lang5`,28,28,false));
            $lang.find('.cl-fixnav-name').text($lang.attr('data-lang'));
            $lang.find('.cl-fixnav-arrow').empty();

			const parts = {
                brand: $brand,
                nav: $nav,
                loginout: $loginout,
                search: $search,
                lang: $lang,
            };

			if(typeof key == 'undefined') return parts;
			return parts[key];
		},
		getMobileParts: {

			close: function(thisHeader,style) {
				const $closeBtn = $(`<div>${clSVG('close_l',18,18,true)}</div>`);
				switch(style) {
					case 'default':  //sidemobile
						$closeBtn.html(clSVG('mobile_close1_24px',24,24,true,'close-icon'));
						$closeBtn.addClass('clnav-mobile-btn close');
						const sidem_val = $.clnav.getMobileOptions(thisHeader,'side.val');
						$closeBtn.toggleClass('m-l-auto', ($.inArray(sidem_val,['drawer1','drawer2','fullscreen1','fullscreen2']) > -1) ? true : false);
						break;

					default:
						$closeBtn.addClass('btn-close');
						break;
				}
				return $closeBtn;
			},

			search: function(thisHeader,style,opts) {
				opts = opts || {};
				const isSidemobilePart = opts.sidemobile === true || thisHeader.is('.clnav-sidemobile');
				const fixsearch_used = $.clnav.checkUsedArea('fixsearch');
				if(!fixsearch_used) {
					return false;
				}

				const $searchBtn = $(`<div></div>`);
				const $searchInput = $.clnav.buildSideMobileSearch(style || '');
				switch(style) {
					case 'default':  //sidemobile
						var setstyle = getElementRootCss(thisHeader,'--basemobile-set-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');
						const searchsize = isSidemobilePart ? '24px' : normalizeBasemobileIconSize(getElementRootCss(thisHeader,'--basemobile-icon-size','24px'));
						const searchsizeNum = cssNumber(searchsize) || 24;
						const searchtype = isSidemobilePart
							? `mobile_search${setstyle}`
							: getBasemobileIconType('mobile_search',setstyle,searchsize);
						let search_icon = clSVG(searchtype,searchsizeNum,searchsizeNum,true,'search-icon');

						if(!thisHeader.is('.cl-sample')) $('.dsgn-body').after($searchInput);
						$searchBtn.addClass('clnav-mobile-btn search');
						$searchBtn.append(search_icon);
						break;

					case 'inline':
						$searchBtn.addClass('clnav-mobile-btn search');
						$searchBtn.append($searchInput);
						break;

					default:
						$searchBtn.addClass('btn-search');
						break;
				}
				return $searchBtn;
			},

			fix: function(thisHeader,style) {
				const $fixWrap = $('<div class="clnav-mobile-fix"></div>');
				const mobileFixOff = $.clnav.getMobileOptions(thisHeader,'fixOff') || [];
				const isFixOn = function(className,key) {
					if($.inArray(key,mobileFixOff) > -1) return false;
					const $item = thisHeader.find(`.cl-fixnav-item.${className}:not(.hide)`).first();
					if(!$item.length || $item.hasClass('sidemap')) return false;
					if(typeof $.clnav.checkFixnavStatue == 'function') return $.clnav.checkFixnavStatue(thisHeader,key,'on');
					return true;
				};
				const addPart = function(className,key,builder) {
					if(!isFixOn(className,key)) return;
					const $part = builder();
					if($part && $part.length) $fixWrap.append($part);
				};

				addPart('search','search', function() { return $.clnav.getMobileParts.search(thisHeader,'default'); });
				addPart('loginout','um', function() { return $.clnav.getMobileParts.um(thisHeader,'default'); });
				addPart('cart','cart', function() { return $.clnav.getMobileParts.cart(thisHeader,'style'); });
				addPart('lang','lang', function() { return $.clnav.getMobileParts.lang(thisHeader,'default'); });

				return $fixWrap.children().length ? $fixWrap : false;
			},
			cart: function(thisHeader,style,opts) {
				opts = opts || {};
				const isSidemobilePart = opts.sidemobile === true || thisHeader.is('.clnav-sidemobile');
				const fixcart_used = thisHeader.find('.cl-fixnav-item.cart:not(.hide)').length > 0;
				if(!fixcart_used) {
					return false;
				}

				const $cartBtn = $(`<div></div>`);
				let cart_icon = clSVG('mobile_cart2_24px',24,24,true);

				switch(style) {
					case 'default':
						case 'style':
						//basemobile + sidemobile
						const cartstyle = getElementRootCss(thisHeader,'--basemobile-set-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');
						const cartsize = isSidemobilePart ? '24px' : getElementRootCss(thisHeader,'--basemobile-icon-size','24px');
						const cartsizeNum = cssNumber(cartsize) || 24;
						cart_icon = isSidemobilePart
							? clSVG(`mobile_cart${cartstyle}`,24,24,true,'cart-icon')
							: clSVG(getBasemobileIconType('mobile_cart',cartstyle,cartsize),cartsizeNum,cartsizeNum,true,'cart-icon');
						$cartBtn.addClass('clnav-mobile-btn cart').append($(cart_icon).addClass('cart-icon'));
						break;

					case 'badge':
						const $fixcart = thisHeader.find('.cl-fixnav-list:not(._bottom) .cl-fixnav-cart-active');
						const cart_active = $fixcart.attr('data-cart-active');

						$cartBtn.addClass('clnav-mobile-btn cart');
						$cartBtn
							.append($(cart_icon).addClass('cart-icon'))
							.append(`<span class="cart-active" data-cart-active="${cart_active}"></span>`);
						break;

					default:
						$cartBtn.addClass('btn-cart');
						break;
				}

				return $cartBtn;
			},

			brand: function(thisHeader,style) {
				const $fixbrand = thisHeader.find('.cl-nav-brand').clone();
				const $brandBtn = $(`<div></div>`);

				switch(style) {
					case 'default':
						$brandBtn.addClass('clnav-mobile-btn brand').append($fixbrand);
						break;
					case 'text':
						$brandBtn.addClass('clnav-mobile-btn brand').append(
							$fixbrand.find('.cl-nav-brand-text').clone().removeClass('cl-nav-brand-text').addClass('clnav-mobile-brand-text')
						);
						break;
					case 'img':
						$brandBtn.addClass('clnav-mobile-btn brand').append(
							$fixbrand.find('.cl-nav-brand-image').clone().removeClass('cl-nav-brand-image').addClass('clnav-mobile-brand-image')
						);
						break;
					case 'modoo':
						$brandBtn.addClass('clnav-mobile-btn brand').append(
							$fixbrand.find('.cl-nav-brand-image.default').clone().removeClass('cl-nav-brand-image default').addClass('clnav-mobile-brand-image')
						);
						break;

					default:
						break;
				}

				return $brandBtn;
			},

			um: function(thisHeader,style,opts) {
				opts = opts || {};
				const isSidemobilePart = opts.sidemobile === true || thisHeader.is('.clnav-sidemobile');
				let _mem = $.clnav.s.mem || {};
				if($.clnav.s.checkConfig) {
					// _mem = $.parseJSON(UMEMBER);
					_mem = {check_login: true, nick: '홍길동', profile: ''}
				}

				const fixum_used = $.clnav.checkUsedArea('fixum');
				if(!fixum_used) {
					return false;
				}

				const $umBtn = $(`<div></div>`);

				const sidem_val = $.clnav.getMobileOptions(thisHeader,'side.val');

				const $login = $(`<div class="clnav-mobile-btn login"><span class="login-name">${$.lang[LANG]['config.comment.login-modal']}</span></div>`);
				const $logout = $(`<div class="clnav-mobile-btn logout">${$.lang[LANG]['manager.site-um.logout']}</div>`);
				const $mypage = $(`<div class="clnav-mobile-btn logout">${$.lang[LANG]['menu.fixbtn.um']}</div>`);
				const $mypageDropdown = $(`
					<div class="clnav-mobile-btn dropdown mypage" data-style="${style}">
						<a href="javascript:;" draggable="false">
							<span class="mypage-name">${$.lang[LANG]['menu.fixbtn.um']}</span>
						</a>
					</div>
				`);
				const $fixumDropdown = thisHeader.find('.cl-fixnav-list:not(._bottom) .cl-fixnav-item.loginout .cl-fixsubnav-wrap').first().clone().removeClass('dropdown-menu');
				$mypageDropdown.append($fixumDropdown);
				const $user = $(`<div class="clnav-mobile-btn user"></div>`);

				switch(style) {
					case 'default':  //sidemobile
						$mypageDropdown.find('.cl-fixsubnav-wrap').prepend($.clnav.getMobileParts.close(thisHeader));
						if(!isSidemobilePart) {
							const basemobileSetstyle = getElementRootCss(thisHeader,'--basemobile-set-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');
							const basemobileIconSize = normalizeBasemobileIconSize(getElementRootCss(thisHeader,'--basemobile-icon-size','24px'));
							const basemobileIconSizeNum = cssNumber(basemobileIconSize) || 24;
							$login.html(clSVG(getBasemobileIconType('mobile_login',basemobileSetstyle,basemobileIconSize),basemobileIconSizeNum,basemobileIconSizeNum,true,'login-icon'));
							$mypageDropdown.find('.mypage-name').replaceWith(clSVG(getBasemobileIconType('mobile_mypage',basemobileSetstyle,basemobileIconSize),basemobileIconSizeNum,basemobileIconSizeNum,true,'mypage-icon'));
							$umBtn.append($login,$mypageDropdown);
							break;
						}

						switch(sidem_val) {
							case 'drawer3':
							case 'defaultmodoo':
								$login.empty().append(`<span class="login-name">${$.lang[LANG]['manager.site-um.mobile.login']}`,clSVG('arrow_next',16,16,true,'login-icon static-svg'));
								$mypageDropdown.find('.mypage-name').replaceWith(`
									<div class="mypage-profile">
										<img class="mypage-profile-img" src="//storage.googleapis.com/cr-resource/image/ca88a4ffad44d88281a70309eb5a61cd/creatorlinkkang/300/b05cbf919a226276714540b727a34f24.png?_0512" alt="profile image">
										<span class="mypage-profile-name"></span>
									</div>
								`);
								$umBtn
									.append($login)
									.append($.clnav.s.checkModooHeader ? $logout : $mypageDropdown);
								break;

							case 'drawer2':
								$user.append(`<div class="user-name">${$.lang[LANG]['menu.um.user.info']}</div>`);
								$mypageDropdown.find('.mypage-name').before(clSVG('mobile_drawer2_mypage',18,18,true,'mypage-icon static-svg'));
								$umBtn.append($login,$user,$mypageDropdown);
								break;

							case 'default':
							case 'fullscreen1':
							case 'fullscreen2':
								var setstyle = getElementRootCss(thisHeader,'--basemobile-set-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');
								$login.html(clSVG(`mobile_login${setstyle}`,24,24,true,'login-icon'));
								$mypageDropdown.find('.mypage-name').replaceWith(clSVG(`mobile_mypage${setstyle}`,24,24,true,'mypage-icon'));
								$umBtn.append($login,$mypageDropdown);
								break;

							default:
								break;
						}
						break;

					case 'accordion':
						$mypageDropdown.find('.mypage-close').remove();
						$mypageDropdown.children('a').append($.clnav.getSideMobileChevronIcon(thisHeader,'cl-nav-depth m-l-auto'));
						$umBtn.append($login,$mypageDropdown);
						$umBtn.children().attr('data-style','accordion');
						break;

					case 'shopping':
						$login.append(clSVG('caret_right2',12,12,true,'login-icon static-svg'));
						$user.append(`
							<div class="user-name">${$.lang[LANG]['menu.um.user.info2']}</div>
							<div class="user-point user-shopping">${$.lang[LANG]['menu.um.shopping.point']}</div>
							<div class="user-coupon user-shopping">${$.lang[LANG]['menu.um.shopping.coupon']}</div>
						`);
						$umBtn.append($login,$user);
						break;

					case 'login': $umBtn.append($login,); break;
					case 'logout': $umBtn.append($logout); break;
					case 'mypage': $umBtn.append($mypage); break;
					case 'mypagedropdown': $umBtn.append($fixumDropdown); break;
					default:
						break;
				}

				const isLogin = _mem.check_login;
				$umBtn.find('.clnav-mobile-btn.login').toggleClass('hide', isLogin);
				$umBtn.find('.clnav-mobile-btn.logout, .clnav-mobile-btn.mypage, .clnav-mobile-btn.user').toggleClass('hide', !isLogin);
				if(_mem.check_login){
					$umBtn.find(`.clnav-mobile-btn.mypage .mypage-profile-name, .clnav-mobile-btn.user .user-name-val`).text(_mem.nick || 'User');
					$umBtn.find(`.clnav-mobile-btn.user .user-point-val`).text(Number(_mem.point || 0).toLocaleString());
					$umBtn.find(`.clnav-mobile-btn.user .user-coupon-val`).text(Number(_mem.coupon_count || 0).toLocaleString());
					$umBtn.find(`.clnav-mobile-btn.mypage .mypage-profile-img`).attr('src', _mem.profile || '//storage.googleapis.com/i.addblock.net/member/profile_default.jpg');
				}
				else {
					$umBtn.find('.clnav-mobile-btn.mypage .mypage-profile-img').attr('src','//storage.googleapis.com/i.addblock.net/member/profile_default.jpg');
					$umBtn.find('.clnav-mobile-btn.mypage .mypage-profile-name, .clnav-mobile-btn.user span[class$="-val"]').empty();
				}

				return $umBtn.children();
			},

			lang: function(thisHeader,style) {
				const fixlang_used = $.clnav.checkUsedArea('fixlang');
				if(!fixlang_used) {
					return false;
				}

				const _slang = $.clnav.s.slang || {};
				const slangCode = ((_slang.select_code || 'ko').toString().trim() || 'ko').toLowerCase();
				const slangLabel = slangCode.toUpperCase();

				const $langBtn = $(`<div class="clnav-mobile-btn dropdown lang" data-lang="${slangCode}" data-style="${style}"></div>`);
				$langBtn.append(thisHeader.find('.cl-fixnav-list .cl-fixnav-item.lang').first().clone().children().removeClass('dropdown-menu'));
				$langBtn.find('.cl-fixsubnav-wrap').prepend($.clnav.getMobileParts.close(thisHeader));
				const makeBasemobileLangIcon = function(langstyle) {
					langstyle = (langstyle || '1').toString();
					const svgOptions = (typeof getClSVGStyleOptions === 'function') ? getClSVGStyleOptions('mobile_lang') : ['1'];
					if($.inArray(langstyle, svgOptions) > -1) return $(clSVG(`mobile_lang${langstyle}`,24,24,true,'cl-fixnav-icon lang-icon'));
					return $(`<span class="cl-fixnav-icon lang-icon flag-circle circle"><span class="cl-fixnav-icon-img"></span></span>`);
				};
				const applyBasemobileLangIcon = function(langstyle) {
					const $icon = makeBasemobileLangIcon(langstyle);
					const $oldIcon = $langBtn.find('.cl-fixnav-icon').first();
					if($oldIcon.length) $oldIcon.replaceWith($icon);
					else $langBtn.prepend($icon);
				};

				switch(style) {
					case 'default':  //sidemobile
						const sidem_val = $.clnav.getMobileOptions(thisHeader,'side.val');
						switch(sidem_val) {
							case 'defaultmodoo':
								var langstyle = getElementRootCss(thisHeader,'--basemobile-lang-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');
								applyBasemobileLangIcon(langstyle);
								$langBtn.find('.cl-fixnav-name').text(slangLabel);
								$langBtn.find('.cl-fixnav-arrow').empty();
								break;

							default:
								var langstyle = getElementRootCss(thisHeader,'--basemobile-lang-icon','') || getElementRootCss(thisHeader,'--basemobile-cart-icon','1');

								applyBasemobileLangIcon(langstyle);
								$langBtn.find('.cl-fixnav-name, .cl-fixnav-arrow').empty();
								break;
						}
						break;

					default:
						break;
				}
				return $langBtn;
			},

			nav: function(thisHeader,style) {
				const nav_used = $.clnav.checkUsedArea('nav');
				if(!nav_used) {
					return false;
				}

				let $depthsvg = $($.clnav.getSideMobileChevronIcon(thisHeader,'cl-nav-depth'));

				const $nav = thisHeader.find('.cl-nav-list').clone();
				$nav.addClass('clnav-mobile-nav');
				$nav.find('.clnav-nowrap-btn, .cl-nav-child, .cl-nav-caret').remove();
				$nav.find('.dropdown-menu').removeClass('dropdown-menu');
				$nav.find('.cl-nav-item.active.dropdown').addClass('open');
				$nav.find('.cl-nav-item.dropdown.active').has('.cl-subnav-item.active, .cl-fixsubnav-item.active').removeClass('active');
				$.clnav.normalizeMobileNavNames($nav);

				switch(style) {
					case 'default': //sidemobile
						$nav.find('.cl-nav-item.dropdown > a').append($depthsvg);
						break;

					case 'tab':
						$nav.find('.cl-nav-item.dropdown > a').append($depthsvg);

						let _mem = $.clnav.s.mem || {};
						if($.clnav.s.checkConfig) {
							// _mem = $.parseJSON(UMEMBER);
							_mem = {check_login: true, nick: '홍길동', profile: ''}
						}
						const $mypagedropdown = $.clnav.getMobileParts.um(thisHeader,'mypagedropdown');
						if(!_mem.check_login || !$mypagedropdown.length) break;

						const $tabs = $(`
							<div class="clnav-mobile-tabs">
								<button type="button" class="clnav-mobile-tab active" data-tab-target="nav">${$.lang[LANG]['config.label.menu']}</button>
								<button type="button" class="clnav-mobile-tab" data-tab-target="mypage">${$.lang[LANG]['menu.fixbtn.um']}</button>
							</div>
						`);

						$nav.attr('data-tab-panel', 'nav').addClass('active');
						$mypagedropdown.addClass('clnav-mobile-mypage').attr('data-tab-panel', 'mypage');

						return $('<div></div>').append($tabs, $nav, $mypagedropdown).children();

					case 'main':
						$nav.find('.cl-nav-item').filter('.dropdown').removeClass('dropdown').find('.cl-subnav-wrap').remove();
						break;

					case 'top':
						return $.clnav.buildTopMobileNav(thisHeader);
				}

				return $nav;
			}
		},
		buildTopMobileTable: function($topmobile) {
            if(!$topmobile.is('[data-topmobile^="table"]')) return;
			const $topm_items = $topmobile.find('.clnav-topmobile-item');
			$topm_items.removeClass('first-row last-row first-col last-col');
			const topmobile_total = $topm_items.length;
			const topmobile_col = parseInt(getElementRootCss($topmobile,'--topmobile-col',3), 10) || 3;
			const topmobile_lastrowstart =  Math.floor((topmobile_total - 1) / topmobile_col) * topmobile_col;

			$topm_items.each(function(i) {
				if(i < topmobile_col) $(this).addClass('first-row');
				if(i >= topmobile_lastrowstart) $(this).addClass('last-row');

				if(i % topmobile_col === 0) $(this).addClass('first-col');
				if((i + 1) % topmobile_col === 0) $(this).addClass('last-col');
			});
		},
		buildTopMobileSwipeButtons: function($topmobile) {
			$topmobile = $($topmobile).first();
			if(!$topmobile.length) return $();

			$topmobile.children('.clnav-topmobile-move').remove();
			if(!$topmobile.is('[data-topmobile="swipe2"]')) return $();

			const $list = $topmobile.children('.clnav-topmobile-list').first();
			if(!$list.length) return $();
			const moveIcon = '<svg class="clnav-topmobile-move-icon" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><line class="top" x1="3.5" y1="6" x2="8.5" y2="6"></line><line class="bottom" x1="3.5" y1="6" x2="8.5" y2="6"></line></svg>';
			const $prev = $(`<button type="button" class="clnav-topmobile-move prev hide" aria-label="Previous">${moveIcon}</button>`);
			const $next = $(`<button type="button" class="clnav-topmobile-move next hide" aria-label="Next">${moveIcon}</button>`);
			$list.before($prev).after($next);

			return $list;
		},
		buildTopMobileDropdown1: function($topmobile) {
			$topmobile = $($topmobile).first();
			if(!$topmobile.length) return $();

			$topmobile.children('.clnav-topmobile-dropdown-btn, .clnav-topmobile-dropdown-list').remove();
			if(!$topmobile.is('[data-topmobile="dropdown1"]')) return $();

			const $list = $topmobile.children('.clnav-topmobile-list').first();
			if(!$list.length) return $();

			const $button = $(`<button type="button" class="clnav-topmobile-dropdown-btn" aria-label="Open menu" aria-expanded="false">${clSVG('arrow_down',12,12)}</button>`);
			const $dropdown = $('<ul class="clnav-topmobile-dropdown-list clnav-mobile-nav"></ul>');
			const $dropdownItems = $list.children('.clnav-topmobile-item').clone();
			const topmobile_col = parseInt(getElementRootCss($topmobile,'--topmobile-col',3), 10) || 3;
			const topmobile_lastrowstart = Math.floor(($dropdownItems.length - 1) / topmobile_col) * topmobile_col;

			$dropdownItems.removeClass('first-row last-row first-col last-col').each(function(i) {
				if(i < topmobile_col) $(this).addClass('first-row');
				if(i >= topmobile_lastrowstart) $(this).addClass('last-row');
				if(i % topmobile_col === 0) $(this).addClass('first-col');
				if((i + 1) % topmobile_col === 0) $(this).addClass('last-col');
			});

			$dropdown.append($dropdownItems);
			$list.after($button, $dropdown);

			return $list;
		},
		applyTopMobileSwipe: function($topmobile) {
			$.clnav.buildTopMobileSwipeButtons($topmobile);
            if(!$topmobile.is('[data-topmobile^="swipe"], [data-topmobile="dropdown1"]')) return;

			const $scroller = $topmobile.is('[data-topmobile="swipe2"], [data-topmobile="dropdown1"]')
				? $topmobile.children('.clnav-topmobile-list').first()
				: $topmobile;
			const scroller = $scroller[0];
			if(!scroller) return;
			const topmobile = $topmobile[0];
			topmobile._clnavTopmobileSwipeId = topmobile._clnavTopmobileSwipeId || (`${Date.now()}${Math.floor(Math.random() * 100000)}`);
			const resizeEvent = `resize.clnavTopmobileSwipe${topmobile._clnavTopmobileSwipeId}`;

			$topmobile.find('a').attr('draggable', false);

			const setSwipeMoveButton = function($button, isVisible, isOpen) {
				const button = $button[0];
				if(!button) return;

				const state = `${isVisible ? 1 : 0}:${isOpen ? 1 : 0}`;
				if(button._clnavSwipeMoveState === state) return;

				button._clnavSwipeMoveState = state;
				clearTimeout(button._clnavSwipeMoveTimer);

				if(!isVisible) {
					$button.removeClass('is-open').addClass('hide');
					return;
				}

				$button.removeClass('hide');
				if(isOpen) {
					button._clnavSwipeMoveTimer = setTimeout(function() {
						$button.addClass('is-open');
					}, 120);
				} else {
					$button.removeClass('is-open');
				}
			};

			const updateSwipeButtons = function(forceCollapse) {
				if(!$topmobile.is('[data-topmobile="swipe2"]')) return;

				const maxScrollLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
				const hasScroll = maxScrollLeft > 1;
				const shouldCollapse = forceCollapse === true || $topmobile.hasClass('is-dragging');
				const canMovePrev = hasScroll && scroller.scrollLeft > 1;
				const canMoveNext = hasScroll && scroller.scrollLeft < maxScrollLeft - 1;
				setSwipeMoveButton($topmobile.children('.clnav-topmobile-move.prev'), canMovePrev, canMovePrev && !shouldCollapse);
				setSwipeMoveButton($topmobile.children('.clnav-topmobile-move.next'), canMoveNext, canMoveNext && !shouldCollapse);
			};

			const $active = $topmobile.find('.clnav-topmobile-item.active');
			if($active.length) {
				$active[0].scrollIntoView({
					inline:'center',
					block:'nearest'
				});
			}
			updateSwipeButtons();
			requestAnimationFrame(updateSwipeButtons);

			if(scroller._clnavTopmobileSwipe === true) return;
			scroller._clnavTopmobileSwipe = true;

			let isMouseDown = false;
			let isDrag = false;
			let startX = 0;
			let scrollLeft = 0;

			const endDrag = function() {
				if(!isMouseDown) return;

				isMouseDown = false;
				$topmobile.removeClass('is-dragging');
				updateSwipeButtons();

				if(isDrag) {
					setTimeout(function() {
						isDrag = false;
					}, 0);
				}
			};

			scroller.addEventListener('wheel', function(e){
				if(this.scrollWidth > this.clientWidth){
					e.preventDefault();
					$topmobile.addClass('is-dragging');
					updateSwipeButtons(true);
					this.scrollLeft += e.deltaY;
					clearTimeout(this._clnavTopmobileWheelTimer);
					this._clnavTopmobileWheelTimer = setTimeout(() => {
						$topmobile.removeClass('is-dragging');
						updateSwipeButtons();
					}, 160);
				}
			}, { passive: false });

			scroller.addEventListener('mousedown', function(e) {
				if($(e.target).closest('.clnav-topmobile-move').length) return;
				if(e.button !== 0 || this.scrollWidth <= this.clientWidth) return;

				e.preventDefault();
				isMouseDown = true;
				isDrag = false;
				startX = e.pageX;
				scrollLeft = this.scrollLeft;
				$topmobile.addClass('is-dragging');
				updateSwipeButtons(true);

				document.addEventListener('mouseup', endDrag, { once: true });
			});

			scroller.addEventListener('mousemove', function(e) {
				if(!isMouseDown || e.buttons !== 1) return;

				const walk = e.pageX - startX;
				if(Math.abs(walk) > 3) isDrag = true;
				if(!isDrag) return;

				e.preventDefault();
				this.scrollLeft = scrollLeft - walk;
			});

			scroller.addEventListener('click', function(e) {
				if(!isDrag) return;

				e.preventDefault();
				e.stopImmediatePropagation();
				isDrag = false;
			}, true);

			scroller.addEventListener('dragstart', function(e) {
				e.preventDefault();
			});

			scroller.addEventListener('selectstart', function(e) {
				if(isMouseDown) e.preventDefault();
			});

			scroller.addEventListener('scroll', updateSwipeButtons, { passive: true });
			$(window).off(resizeEvent).on(resizeEvent, updateSwipeButtons);
			$topmobile.off('click.clnavTopmobileSwipe', '.clnav-topmobile-move').on('click.clnavTopmobileSwipe', '.clnav-topmobile-move', function(e) {
				e.preventDefault();

				const dir = $(this).is('.prev') ? -1 : 1;
				const topmobileStyle = getComputedStyle(topmobile);
				const moveWidth = parseFloat(topmobileStyle.getPropertyValue('--topmobile-move-w')) || 34;
				const paddingCol = parseFloat(topmobileStyle.getPropertyValue('--topmobile-padding-col')) || 0;
				const moveOffset = Math.max(0, moveWidth - paddingCol);
				const maxScrollLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
				const baseMove = Math.max(scroller.clientWidth * 0.75, 120);
				let targetLeft = scroller.scrollLeft + (dir * baseMove);

				if(dir > 0 && scroller.scrollLeft <= 1) targetLeft += moveOffset;
				if(dir < 0 && targetLeft <= moveOffset) targetLeft = 0;
				targetLeft = Math.max(0, Math.min(maxScrollLeft, targetLeft));

				scroller.scrollTo({
					left: targetLeft,
					behavior: 'smooth'
				});
			});
		},
		applyTopMobileDropdown1: function($topmobile) {
			if(!$topmobile.is('[data-topmobile="dropdown1"]')) return;
			$.clnav.buildTopMobileDropdown1($topmobile);
			$topmobile.off('click.clnavTopmobileDropdown1', '.clnav-topmobile-dropdown-btn').on('click.clnavTopmobileDropdown1', '.clnav-topmobile-dropdown-btn', function(e) {
				e.preventDefault();
				e.stopPropagation();
				const isOpen = !$topmobile.hasClass('open');
				$topmobile.toggleClass('open', isOpen);
				$topmobile.closest('.dropdown-sample').toggleClass('dropdown-open', isOpen);
				$(this).attr('aria-expanded', isOpen ? 'true' : 'false');
			});
		},
		syncTopMobileLine: function($header,$topmobile) {
			const keys = [
				'--topmobile-line-onoff',
				'--topmobile-line-width',
				'--topmobile-line-style',
				'--topmobile-line-color',
				'--topmobile-line-final',
				'--topmobile-line-final-width',
				'--topmobile-tline-onoff',
				'--topmobile-tline-width',
				'--topmobile-tline-style',
				'--topmobile-tline-color',
				'--topmobile-tline-final',
				'--topmobile-tline-final-width'
			];

			$header = $($header).first();
			$topmobile = $($topmobile).first();
			if(!$header.length) return;

			if(!$topmobile.length) {
				$header.removeAttr('data-topmobile-sticky');
				keys.forEach(key => $header[0].style.removeProperty(key));
				return;
			}

			const topmobileStyle = getComputedStyle($topmobile[0]);
			$header.attr('data-topmobile-sticky', $topmobile.attr('data-sticky') || 'OFF');
			keys.forEach(function(key) {
				const val = topmobileStyle.getPropertyValue(key).trim();
				if(val) $header[0].style.setProperty(key,val);
				else $header[0].style.removeProperty(key);
			});
		},
		setTopMobile: function(thisHeader) {
			$('.clnav-topmobile').not('.change-mobile-modal .clnav-topmobile, .change-mobile-design-modal .clnav-topmobile').remove();

			var topm_opts = $.clnav.getMobileOptions(thisHeader,'top');
			if(topm_opts.val === '') {
				$.clnav.syncTopMobileLine(thisHeader,$());
				return false;
			}

			var topm_func = `TopMobile${topm_opts.val.charAt(0).toUpperCase()}${topm_opts.val.slice(1)}`;

			var $topmobile = $(`
				<div class="clnav-topmobile" data-topmobile="${topm_opts.val}" data-sticky="${topm_opts.sticky}">
				</div>
			`);
			$topmobile.append($.clnav.getMobileParts.nav(thisHeader,'top'));

			thisHeader.parent().after($topmobile);

			if(typeof $.clnav[`build${topm_func}`] == 'function') {
				$.clnav[`build${topm_func}`]($topmobile);
			}

			$.clnav.buildTopMobileTable($topmobile);
			$.clnav.applyTopMobileSwipe($topmobile);

			if(typeof $.clnav[`apply${topm_func}`] == 'function') {
				$.clnav[`apply${topm_func}`]($topmobile);
			}

			$.clnav.syncTopMobileLine(thisHeader,$topmobile);
		},
		getSideMobileLayouts: {
			/*
				close
				nav
				search|-inline
				cart
				um|-shopping|-accordion
				lang
			*/
			default: function() {
				return {
					top: ['um','cart','lang','search','close'],
					main: ['nav']
				};
			},
			defaultmodoo: function() {
				return {
					top: [['close'],['brand-modoo']],
					main: ['nav']
				};
			},
			drawer1: function() {
				return {
					top: [['search','cart','lang','close'],['um-shopping']],
					main: ['nav-tab']
				};
			},
			drawer2: function() {
				return {
					top: [['cart','lang','close'],['um'],['search-inline']],
					main: ['nav']
				};
			},
			drawer3: function() {
				return {
					top: ['cart','um','search','close'],
					main: ['nav'],
					bottom: ['lang']
				};
			},
			fullscreen1: function() {
				return {
					top: [['close'],['cart','search','um']],
					main: ['nav'],
					bottom: ['lang']
				};
			},
			fullscreen2: function() {
				return {
					top: [['close'],['cart','search','um']],
					main: ['nav'],
					bottom: ['lang']
				};
			},
		},
		buildSideMobileSearch: function(style) {
			const $psearch = $(`
				<div class="clnav-psearch" data-style="${style}">
					<div class="clnav-psearch-body">
						<div class="clnav-psearch-input-group input-group">
							<input type="text" class="clnav-psearch-input form-control" aria-describedby="clnav-psearch-btn" placeholder="${$.lang[LANG]['psearch.input.placeholder']}" value="" data-prev="">
							<button class="clnav-psearch-btn btn" type="button">${clSVG('fixbtn_search4',55,55)}</button>
						</div>
						<div class="clnav-psearch-error"></div>
					</div>
				</div>
			`);

			switch(style) {
				case 'default':
					$psearch.find('.clnav-psearch-body').wrap('<div class="container full-width"></div>');
					$psearch.find('.container').prepend(`<span class="clnav-psearch-close">${clSVG('close_l',16,16,true)}</span>`);
					break;

				case 'inline':
					break;

				default:
					break;
			}

			return $psearch;
		},
		buildSideMobileBanner: function(thisHeader,showPlaceholder) {
			const $moption = thisHeader.find('.cl-nav-option-m').first();
			if($moption.attr('data-sidemobile-banner') !== 'true') return $();

			const src = $moption.attr('data-sidemobile-banner-img') || '';
			const rawLink = $moption.attr('data-sidemobile-banner-link') || '';
			const href = $moption.attr('data-sidemobile-banner-href') || '';
			const linkId = $moption.attr('data-sidemobile-banner-link-id') || '';
			const linkType = $moption.attr('data-sidemobile-banner-link-type') || '';
			const target = $moption.attr('data-sidemobile-banner-target') === '_blank' ? '_blank' : '';
			const menuTree = (typeof SMENU != 'undefined') ? SMENU : ((typeof property != 'undefined' && property.SMENU) ? property.SMENU : []);
			const linkedTarget = linkType === 'link-menu' && ((typeof getLinkedMenuTarget == 'function' && !!getLinkedMenuTarget(menuTree, linkId, rawLink))
				|| (typeof isRenderLinkedMenuTarget == 'function' && isRenderLinkedMenuTarget(menuTree, linkId, rawLink)));
			const placeholder = $.lang[LANG]['config.label.sidemobile.banner.placeholder'] || '이미지를 적용해주세요';
			const $section = $('<section class="clnav-sidemobile-section banner"></section>');

			if(!src) {
				if(showPlaceholder !== true) return $();
				const $placeholder = $('<span class="clnav-sidemobile-banner-placeholder"></span>');
				String(placeholder).split(/<br\s*\/?>|\r\n?|\n/gi).forEach(function(line,index) {
					if(index > 0) $placeholder.append('<br>');
					$placeholder.append(document.createTextNode(line));
				});
				$section.append($placeholder);
				return $section;
			}

			const $img = $('<img class="clnav-sidemobile-banner-image" alt="">').attr('src',src);
			if(!href) {
				$section.append($img);
				return $section;
			}

			const $link = $('<a class="clnav-sidemobile-banner-link"></a>').attr('href',linkedTarget ? 'javascript:;' : href).append($img);
			switch(linkType) {
				case 'link-menu':
					$link.attr('data-user-link',href);
					if(linkId) $link.attr('data-user-link-id',linkId);
					break;

				case 'link-bookmark':
					$link.attr('attr-bookmark',rawLink.replace(/^\@/,''));
					break;

				case 'link-file':
					$link.attr('attr-flink',rawLink.replace(/^flink\@/i,''));
					break;

				case 'link-popup':
					const popupInfo = rawLink.split('||');
					$link.attr({
						'data-popup': rawLink,
						'data-popup-name': popupInfo[1] || ''
					});
					break;

				default:
					$link.attr('attr-link',rawLink);
					break;
			}

			if(linkType !== 'link-file' && linkType !== 'link-popup' && !linkedTarget && href !== 'javascript:;' && target) $link.attr('target',target);
			return $section.append($link);
		},
		appendSideMobileBanner: function(thisHeader,$sidemobile,showPlaceholder) {
			const $banner = $.clnav.buildSideMobileBanner(thisHeader,showPlaceholder);
			if(!$banner.length) return;

			let $bottom = $sidemobile.find('.clnav-sidemobile-section.bottom').first();
			if(!$bottom.length) {
				$bottom = $('<section class="clnav-sidemobile-section bottom"></section>').appendTo($sidemobile.find('.clnav-sidemobile-body'));
			}
			$bottom.after($banner);
		},

		setSideMobile: function(thisHeader) {
			$('.clnav-psearch, .clnav-sidemobile').not('.change-mobile-modal .clnav-psearch, .change-mobile-modal .clnav-sidemobile, .change-mobile-design-modal .clnav-psearch, .change-mobile-design-modal .clnav-sidemobile').remove();
			$.clnav.el = $.clnav.el || {};
			$.clnav.el.sidemobile = $();
			const ensureDefaultPsearch = function() {
				if(thisHeader.is('.cl-sample') || !$.clnav.checkUsedArea('fixsearch')) return;
				const $defaultPsearch = $('.clnav-psearch[data-style="default"]').filter(function() {
					return $(this).closest('.change-mobile-modal, .change-mobile-design-modal').length === 0;
				});
				if($defaultPsearch.length > 0) return;

				$('.dsgn-body').after($.clnav.buildSideMobileSearch('default'));
			};

			const sidem_opts = $.clnav.getMobileOptions(thisHeader,'side');
			const sidem_onoff = sidem_opts.onoff && $.clnav.hasMobileToggleContent(thisHeader);
			thisHeader.find('.cl-nav-toggle').each(function() {
				$(this).toggleClass('hide', !sidem_onoff);
			});
			if(!sidem_onoff) {
				ensureDefaultPsearch();
				return false;
			}

			const sidem_layout = $.clnav.getSideMobileLayouts[sidem_opts.val]();

			const $sidemobile = $(`
				<div class="clnav-sidemobile" data-sidemobile="${sidem_opts.val}">
					<div class="clnav-sidemobile-body">
					</div>
				</div>
			`);

			$.each(sidem_layout, function(name,parts) {
				const $section = $(`<section class="clnav-sidemobile-section ${name}"></section>`);

				const appendPart = function($target, part) {
					const keys = part.split('-');
					const type = keys[0];
					const style = keys[1] || 'default';

					const part_builder = $.clnav.getMobileParts[type];
					if(typeof part_builder == 'function') {
						let $part = part_builder(thisHeader, style, {sidemobile:true});
						if(!$part.length) return;

						if(part == 'nav-tab') {
							const $tabs = $part.closest('.clnav-mobile-tabs');
							if($tabs.length) {
								$sidemobile.find('.clnav-sidemobile-section.top').append(
									$('<div class="section-row row-tab"></div>').append($tabs.clone())
								);
								$part = $part.not($tabs);
							}
						}

						$target.append($part);
					}
				};

				const is_row_layout = $.inArray(name, ['top','bottom']) > -1 || parts.some(Array.isArray);
				const rows = is_row_layout ? (parts.some(Array.isArray) ? parts : [parts]) : parts;

				$.each(rows, function(idx,part) {
					if(is_row_layout && Array.isArray(part)) {
						const $row = $(`<div class="section-row row-${idx + 1}"></div>`);

						$.each(part, function(row_idx,row_part) {
							appendPart($row, row_part);
						});

						if($row.children().length) {
							$section.append($row);
						}
						return true;
					}

					appendPart($section, part);
				});

				$sidemobile.find('.clnav-sidemobile-body').append($section);
			});

			$.clnav.appendSideMobileBanner(thisHeader,$sidemobile);

			$('body').append($sidemobile);
			$.clnav.el.sidemobile = $('.clnav-sidemobile');
			ensureDefaultPsearch();
		},
		setMobileStyle: function(thisHeader) {
			const $toggle = thisHeader.find('.cl-nav-toggle');
			const toggleRootStyle = getElementRootCss(thisHeader,'--basemobile-toggle-icon','');
			const toggleMobileStyle = toggleRootStyle || $toggle.attr('data-style') || '1';
			if(toggleRootStyle !== '') $toggle.removeAttr('data-style');
            $toggle.html(getClnavToggleIconHtml(thisHeader,toggleMobileStyle));

			const $mainSection = thisHeader.find('.cl-nav-section.main');
			$mainSection.find('.clnav-mobile-fix, .container > .clnav-mobile-btn.cart').remove();
			const $fixPart = $.clnav.getMobileParts.fix(thisHeader,'style');
			if($fixPart && $fixPart.length) $mainSection.find('.cl-nav-toggle').parent().append($fixPart);

			$.clnav.setTopMobile(thisHeader);
			$.clnav.setSideMobile(thisHeader);
			refreshMobileSetIconWhiteState(thisHeader.add($.clnav.el.sidemobile));
			thisHeader.attr('data-basemobile-empty', $.clnav.isBasemobileHeaderUsed(thisHeader) ? 'false' : 'true');
		},
		refreshMobileStyle: function() {
			if(!$.clnav.check()) return;

			const $header = ($.clnav.el?.header?.length) ? $.clnav.el.header.first() : $('.cl-nav').first();
			if(!$header.length) return;

			$.clnav.setMobileStyle($header);
			$.clnav.setMode('overlap,sticky');

			if(!$('html').is('[data-bp="mobile"]')) {
				$('.clnav-topmobile:not(.cl-sample)').not('.change-mobile-modal .clnav-topmobile, .change-mobile-design-modal .clnav-topmobile').remove();
				$.clnav.setMode('sidemobile-open',false);
			}

			$.clnav.setRootcss();
		},
		init: function() {
			// console.log(`[clnav_step_1 /4] ___$.clnav.init()`);
			var sample_tag = {
				default: `
					<header class="cl-nav menu-top1" data-layout="topnav" data-layout-pattern="1row/3col/brand--nav_fix" data-behavior="dropdown" data-nav-style="none" data-subnav-style="boxed1" data-fixnav-set-style="4" data-fixnav-lang-style="6">
						<input type="hidden" class="cl-nav-option" data-layout-pattern-brand="1-left" data-layout-pattern-nav="1-right" data-layout-pattern-fix="1-right">
						<input type="hidden" class="cl-nav-option-m" data-layout-pattern-toggle="1-right" data-layout-pattern-brand="1-left" data-layout-pattern-fixcart="1-right">
						<div class="cl-nav-section main">
							<div class="container">
								<div class="cl-nav-toggle"></div>
								<div class="cl-nav-brand">
									<a href="/config" data-recommend="170 X 70">
										<img class="cl-nav-brand-image default" src="//storage.googleapis.com/i.addblock.net/template/menu_normal_1_logo.png" alt="">
										<span class="cl-nav-brand-text hide">M A R K R O S S O U</span>
									</a>
								</div>
								<ul class="cl-fixnav-list">
									<li class="cl-fixnav-item search"><a href="#"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">SEARCH</span></a></li>
									<li class="cl-fixnav-item loginout">
										<a href="#" class="login"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">LOGIN</span></a>
										<a href="#" class="logout"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">LOGOUT</span></a>
										<a href="#" class="mypage dropdown-toggle" style="display: none;"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">MY PAGE</span></a>
										<div class="cl-fixsubnav-wrap dropdown-menu">
											<ul class="cl-fixsubnav-list">
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">Dashboard</span></a></li>
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">My Account</span></a></li>
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">Logout</span></a></li>
											</ul>
										</div>
									</li>
									<li class="cl-fixnav-item cart">
										<a href="#"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">CART</span><span class="cl-fixnav-cart-active" data-cart-active="5"></span></a>
									</li>
									<li class="cl-fixnav-item slang">
										<a href="#"><span class="cl-fixnav-icon">KO</span><span class="cl-fixnav-name"></span><span class="cl-fixnav-arrow"></span></a>
										<div class="cl-fixsubnav-wrap dropdown-menu">
											<ul class="cl-fixsubnav-list">
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">Korean</span></a></li>
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">English</span></a></li>
												<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">Japanese</span></a></li>
											</ul>
										</div>
									</li>
								</ul>
								<ul class="cl-nav-list">
									<li class="cl-nav-item active"><a href="#"><span class="cl-nav-name">홈</span></a></li>
									<li class="cl-nav-item"><a href="#"><span class="cl-nav-name">포트폴리오</span></a></li>
									<li class="cl-nav-item dropdown">
										<a href="#" class="dropdown-toggle" data-toggle="dropdown"><span class="cl-nav-name">소개</span> <span class="cl-nav-caret" data-style="caret_down"></span></a>
										<div class="cl-subnav-wrap dropdown-menu">
											<ul class="cl-subnav-list">
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">회사소개</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">서비스</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">프로젝트</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">문의</span></a></li>
											</ul>
										</div>
									</li>
									<li class="cl-nav-item"><a href="#"><span class="cl-nav-name">문의</span></a></li>
								</ul>
							</div>
						</div>
					</header>
				`,
				modooat: `
					<header class="cl-nav menu-top27" data-by="mda" data-layout="topnav" data-layout-pattern="1row/3col/brand_nav--fix" data-behavior="overflow-nowrap" data-nav-style="none" data-subnav-style="boxed6" data-fixnav-set-style="3" data-fixnav-lang-style="8">
						<input type="hidden" class="cl-nav-option" data-layout-pattern-brand="1-left" data-layout-pattern-nav="1-left" data-layout-pattern-fix="1-right" data-sidemap="true" data-fixnav-size="large">
						<input type="hidden" class="cl-nav-option-m">
						<div class="cl-nav-section main">
							<div class="container full-width">
								<div class="cl-nav-toggle"></div>
								<div class="cl-nav-brand">
									<a href="/config" data-recommend="170 X 80">
										<img class="cl-nav-brand-image default" src="//storage.googleapis.com/i.addblock.net/template/eunoia_logo.png" alt="">
										<span class="cl-nav-brand-text hide">eunoia</span>
									</a>
								</div>
								<ul class="cl-fixnav-list">
								</ul>
								<ul class="cl-nav-list">
									<li class="cl-nav-item active"><a href="#"><span class="cl-nav-name">홈</span></a></li>
									<li class="cl-nav-item"><a href="#"><span class="cl-nav-name">포트폴리오</span></a></li>
									<li class="cl-nav-item dropdown">
										<a href="#" class="dropdown-toggle" data-toggle="dropdown"><span class="cl-nav-name">소개</span><span class="cl-nav-child">3</span><span class="cl-nav-caret" data-style="caret_down"></span></a>
										<div class="cl-subnav-wrap dropdown-menu">
											<ul class="cl-subnav-list">
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">회사소개</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">서비스</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">프로젝트</span></a></li>
												<li class="cl-subnav-item"><a href="#"><span class="cl-subnav-name">문의</span></a></li>
											</ul>
										</div>
									</li>
									<li class="cl-nav-item"><a href="#"><span class="cl-nav-name">문의</span></a></li>
								</ul>
							</div>
						</div>
						<div class="cl-nav-section sub">
						</div>
					</header>
				`
			};

			$.clnav.s = {
				mode: (PAGE_MODE == 'c') ? MODE : property.MODE,
				sid: (PAGE_MODE == 'c') ? SID : property.SID,
				service: (PAGE_MODE == 'c') ? SERVICE : property.SERVICE,
				plan_is: (PAGE_MODE == 'c') ? VALIDPLAN : property.VALIDPLAN,
				plan_type: (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				slang: (PAGE_MODE == 'c') ? SLANG : property.SLANG,
				scart: (PAGE_MODE == 'c') ? 0 : property.CART,
				um: (PAGE_MODE == 'c') ? SITEUM : property.SITEUM,
				um_lang: (PAGE_MODE == 'c') ? SITEUMLANG : property.SITEUMLANG,
				um_display: (PAGE_MODE == 'c') ? SITEUMDISPLAY : property.SITEUMDISPLAY,
				settings: (PAGE_MODE == 'c') ? SETTINGS : property.SETTINGS,

				mem: (PAGE_MODE == 'c') ? {} : property.UMEMBER,

                view: (PAGE_MODE == 'c') ? VIEW : property.VIEW,
                view_parent: (PAGE_MODE == 'c') ? PARENT : property.PARENT,

				overlap: (PAGE_MODE == 'c') ? HEADER : property?.HEADER ?? false,
				page: (PAGE_MODE == 'c') ? PAGE : property.PAGE,
				menuoption: (PAGE_MODE == 'c') ? MENUOPTION : property.MENUOPTION,
				menulink: (PAGE_MODE == 'c') ? MENULINK : property.MENULINK,
				smenucss: (PAGE_MODE == 'c') ? MCSS : getOrDefault(property.MCSS,'',{}),
				mpage: (PAGE_MODE == 'c') ? MPAGE : property.MPAGE,
				url: {
					page: (PAGE_MODE == 'c') ? '/config/page/' : ((typeof property.PUBLISH != 'undefined' && property.PUBLISH) ? '/' : '/render/page/'),
					home: (PAGE_MODE == 'c') ? '/config/' : ((typeof property.PUBLISH != 'undefined' && property.PUBLISH) ? '/' : '/render'),
				},

				checkDemo: (PAGE_MODE == 'c') ? ((MODE == 'demo') ? true : false) : false,
				checkConfig: (PAGE_MODE == 'c') ? true : false,
				checkRender: (PAGE_MODE == 'r') ? true : false,
				checkSite: (PAGE_MODE == 's') ? true : false,
				checkGabia: false,
				checkFREE: true,
				checkBS: false,
				checkBN: false,
				checkSM: false,
				checkLogin: false,
				checkAdmin: false,
				checkUadmin: false,
				checkGroot: false,
				checkModoo: (PAGE_MODE == 'c') ? !$.isEmptyObject(SETTINGS.modoo || {}) : !$.isEmptyObject(property.SETTINGS.modoo || {}),
				checkCLPage: false,
			};

			if($.clnav.s.checkDemo) $.clnav.s.url.home = `/demo/${$.clnav.s.sid}`;
			if($.clnav.s.view) $.clnav.s.mpage = $.clnav.s.view_parent.page;
			if($.clnav.s.service.indexOf('gabia') > -1) $.clnav.s.checkGabia = true;
			if($.clnav.s.plan_is && $.clnav.s.plan_type != 'PK') {
				$.clnav.s.checkFREE = false;

				if($.clnav.s.plan_type == 'BS') $.clnav.s.checkBS = true;
				if($.clnav.s.plan_type == 'BN') $.clnav.s.checkBN = true;
				if($.clnav.s.plan_type == 'SM') $.clnav.s.checkSM = true;
			}
			if(typeof $.clnav.s.mem != 'undefined' && !$.isEmptyObject($.clnav.s.mem)) {
				$.clnav.s.checkLogin = $.clnav.s.mem.check_login;
				$.clnav.s.checkAdmin = $.clnav.s.mem.check_adm;
				$.clnav.s.checkUadmin = $.clnav.s.mem.check_uadm;
				$.clnav.s.checkGroot = $.clnav.s.mem.check_groot;
			}

			$.clnav.d = {
				isElViewer: false,
				isReload: $('.clnav-sidemobile').length > 0 ? true : false,

				eTraget: '',
				isMouseDown: false,
				isDrag: false,
				isTouch: false,
				startX: 0,
				startY: 0,
				scrollLeft: 0,
				scrollTop: 0,

				name: 'cl-nav',
				wrap: '.el-menu',
				sample: {},
			};

			if(window.parent && window.parent != this && $('.elviewhtml').length > 0) {
				$.clnav.d.isElViewer = true;
				$.clnav.s.name = $('#el-list-image .elgrid.active', window.parent.document).find('.blockname-str').text().trim();
				$.clnav.s.sid = $.clnav.s.name.replace(/^menu\-/,'');
				$.clnav.d.wrap = '.elviewhtml';
			} else {
				$.clnav.d.name = `menu-${$.clnav.s.sid}`;
			}

			// old ver set mobile data asdfasdftest
			$(`${$.clnav.d.wrap} header.cl-nav[data-layout-pattern-m]`).each(function() {
				$(this)
					.removeAttr('data-layout-pattern-m')
					.attr({
						'data-basemobile': $.clnav.getDefaultBasemobile($(this)),  // basemobile pattern
						'data-topmobile': '', // 미사용=빈값 | default | table1 | table2 | swipe1 | swipe2 | dropdown1
					});
				$(this).find('.cl-nav-option-m')
					.removeAttr('data-layout-pattern-toggle')
					.removeAttr('data-layout-pattern-brand')
					.removeAttr('data-layout-pattern-fixcart')
					.removeAttr('data-sidemobile');
			});

			$(`${$.clnav.d.wrap} header.cl-nav:not([data-basemobile])`).each(function() {
				$(this).attr('data-basemobile', $.clnav.getDefaultBasemobile($(this)));
			});

			$.clnav.el = {};
			$.clnav.el.header = $(`${$.clnav.d.wrap} header.cl-nav`);
			$.clnav.el.option = $.clnav.el.header.find('.cl-nav-option');
			$.clnav.el.option_m = $.clnav.el.header.find('.cl-nav-option-m');
			$.clnav.el.brand = $.clnav.el.header.find('.cl-nav-brand');
			$.clnav.el.nav = $.clnav.el.header.find('.cl-nav-list');
			$.clnav.el.fix = $.clnav.el.header.find('.cl-fixnav-list:not(._bottom)');

			$.clnav.el.header.closest('html').addClass(`clroot clroot-menu-${$.clnav.s.sid}`);
			$.clnav.s.checkModooHeader = ($.clnav.s.checkModoo) ? $.clnav.el.header.is('[data-by="mda"]') : false;

			/* ************************************************************************************************ */

			var _s = $.clnav.s;
			var _d = $.clnav.d;
			var _el = $.clnav.el;

			_s.checkCLPage = _s.page.startsWith('_') ||  _s.page === 'INTRO' || _s.page.startsWith('INTRO,');

			if($(`#menu-${_s.sid}`).length == 0) $('.dsgn-body').prepend(`<style id="menu-${_s.sid}">${CSSJSON.toCSS(_s.smenucss)}</style>`);
			else $(`#menu-${_s.sid}`).html(CSSJSON.toCSS(_s.smenucss));

			$('html').addClass('_scroll');
			if(_d.isElViewer) _el.header.closest('html').eq(0).addClass('_elviewer');
			else _el.header.closest('html').removeClass('_elviewer');

			// oldVer _modoo
			if(_s.checkModooHeader && !_el.header.is('[data-layout][data-behavior]')) {
				// ver00 기본값 세팅
				_el.header.attr({
					'data-layout':'topnav', 
					'data-layout-pattern':'1row/3col/brand--nav_fix',
					'data-behavior':'overflow-nowrap',
					'data-nav-style':'none',
					'data-subnav-style':'none'
				});

				if(_el.brand.is('a')) {
					_el.brand.removeClass('cl-nav-brand').wrap('<div class="cl-nav-brand"></div>');
					_el.brand = _el.header.find('.cl-nav-brand');
				}

				_el.option.replaceWith(`
					<input type="hidden" class="cl-nav-option" data-layout-pattern-brand="1-left" data-layout-pattern-nav="1-left" data-layout-pattern-fix="1-right" data-fixnav-size="large" data-sidemap="true">
					<input type="hidden" class="cl-nav-option-m" data-layout-pattern-toggle="1-right" data-layout-pattern-brand="1-left" data-layout-pattern-fixcart="1-right">
				`);
				_el.option = $.clnav.el.header.find('.cl-nav-option');
				_el.option_m = $.clnav.el.header.find('.cl-nav-option-m');
			}

			// oldVer _fixnav search BN off set
			if(_el.header.find('input.cl-timestamps').length === 0) {
				var fixnav_off = (_el.option.attr('data-fixnav-off') || '').split(',').filter(Boolean);
				if($.inArray('search',fixnav_off) === -1) {
					fixnav_off.push('search');
					_el.option.attr('data-fixnav-off',fixnav_off.join(','));
				}
			}

			$('body').attr('data-clnav-layout',_el.header.attr('data-layout') || 'topnav');
			$.clnav.el.header.closest('html').toggleClass('clnav-sidebar', $('body').is('[data-clnav-layout="sidenav"]'));
			if($.clnav.checkLayout('meganav')) {
				$('body').attr({
					'data-clnav-toggle': _el.header.is('[data-behavior^="toggle"]') ? 'ON' : 'overflow',
					'data-clnav-orientation': _el.header.is('[data-behavior$="vertical"]') ? 'vertical' : 'horizontal',
				});
			} else {
				$('body').removeAttr('data-clnav-mega data-clnav-toggle data-clnav-orientation');
			}

			_s.overlap = $.clnav.checkOverlapUsed(false);
			$.clnav.setMode('overlap,sticky');

			_el.brand.find(' > a').attr('href',_s.url.home);
			if(_s.checkModoo) {
				_s.modoo = (_s.checkConfig) ? getOrDefault(SETTINGS,'modoo',{}) : getOrDefault(property.SETTINGS,'modoo',{});

				// modoo.displaytype 위치변경
				// _s.modoo.displaytype = (_s.checkConfig) ? SETTINGS.displaytype : property.SETTINGS.displaytype;
				_s.modoo.sitename = (_s.checkConfig) ? TITLE : property.TITLE;
				$('body').addClass('modoo').attr('data-displaytype',_s.modoo.displaytype);
				if(_s.checkModooHeader) {
					_el.brand.find('.hide').removeClass('hide');
					_el.brand.find('.cl-nav-brand-image').addClass('default').attr('src',_s.modoo.logo);
					_el.brand.find('.cl-nav-brand-text').text(_s.modoo.sitename);
				}
			}

				// smenu set
				_d.sample.nav = _el.nav.clone();
				_el.nav.empty();

				setSiteMenuOption();
				var getClnavMenuUid = function(menu) {
					if(!menu) return '';
					var menuUid = menu.menu_uid || '';
					return $.trim(String(menuUid)).replace(/[^A-Za-z0-9_-]/g, '').substr(0, 64);
				};
				$.each(_s.menuoption, function(nav_i,nav_o) {
					var tmp_nav = {...nav_o, attr: `${nav_o.target} ${nav_o.isbookmark} ${nav_o.isflink} ${nav_o.isfolder}`, child_tag: $('<ul></ul>')};

					if(_s.checkModooHeader) {
						if(typeof nextPage !=='undefined' && typeof nav_o.cid !== 'undefined' && nextPage == nav_o.cid) tmp_nav.active = 'active';
					}

					var hadLegacyDuplicate = false;
					$.each(nav_o.children, function(subnav_i, subnav_o) {
						if(isModooDuplicateChild(nav_o, subnav_o, _s.modoo ? {modoo: _s.modoo} : null)) {
							hadLegacyDuplicate = true;
							return;
						}
						var tmp_subnav = {...subnav_o, attr: `${subnav_o.target} ${subnav_o.isbookmark} ${subnav_o.isflink}`};
						var tmp_subnav_page = tmp_subnav.page || normalizeClnavMenuSlug(tmp_subnav.name);
						var tmp_subnav_menu_uid = getClnavMenuUid(tmp_subnav);
						var tmp_subnav_link_id_attr = tmp_subnav_menu_uid ? `data-menu-link-id="${tmp_subnav_menu_uid}"` : '';
						var tmp_subnav_topmobile_attr = typeof tmp_subnav.topmobile != 'undefined' ? `data-topmobile="${tmp_subnav.topmobile}"` : '';
						tmp_nav.child_tag.append(`
							<li class="cl-subnav-item ${tmp_subnav.active}" ${tmp_subnav_topmobile_attr}><a href="${tmp_subnav.href}" ${tmp_subnav.attr} data-menu-page="${tmp_subnav_page}" ${tmp_subnav_link_id_attr}><span class="cl-subnav-name">${tmp_subnav.name}</span></a></li>
						`);
					});
					if(_s.checkModooHeader && nav_o.children.length && (nav_o.modooParentEntry || hadLegacyDuplicate)) {
						var parentPage = nav_o.page || normalizeClnavMenuSlug(nav_o.name);
						var parentUid = getClnavMenuUid(nav_o);
						var $parentSubnav = $('<li>', {class: 'cl-subnav-item'});
						var $parentLink = $('<a>').attr('href', nav_o.href)
							.attr('data-menu-page', parentPage);
						if(parentUid) $parentLink.attr('data-menu-link-id', parentUid);
						$parentLink.append($('<span>', {class: 'cl-subnav-name'}).text(nav_o.name));
						$parentSubnav.append($parentLink);
						tmp_nav.child_tag.prepend($parentSubnav);
					}
					var tmp_nav_page = tmp_nav.page || normalizeClnavMenuSlug(tmp_nav.name);
					var tmp_nav_menu_uid = getClnavMenuUid(tmp_nav);
					var tmp_nav_link_id_attr = tmp_nav_menu_uid ? `data-menu-link-id="${tmp_nav_menu_uid}"` : '';
					var tmp_nav_topmobile_attr = typeof tmp_nav.topmobile != 'undefined' ? `data-topmobile="${tmp_nav.topmobile}"` : '';

					let $tmp_item = $(`
						<li class="cl-nav-item ${tmp_nav.active} ${!tmp_nav.child_tag.is(':empty') ? 'dropdown' : ''}" ${tmp_nav_topmobile_attr}>
							<a href="${tmp_nav.href}" ${tmp_nav.attr.trim()} data-menu-page="${tmp_nav_page}" ${tmp_nav_link_id_attr}>
								<span class="cl-nav-name">${tmp_nav.name}</span>
							</a>
					</li>
				`);

				if(!tmp_nav.child_tag.is(':empty')) {
					let $tmp_caret = $.clnav.setSubnavCaretStyle(_el.header,true);
					if(_s.checkModooHeader) $tmp_caret = $(`<span class="cl-nav-child">${tmp_nav.child_tag.children().length}</span>`);
					$tmp_item.find('a').append($tmp_caret);

					let $subnavwrap = $('<div>', {class: 'cl-subnav-wrap dropdown-menu'});
					let $subnavlist = $('<ul>', {class: 'cl-subnav-list'}).append(tmp_nav.child_tag.children());
					$tmp_item.append(
						$subnavwrap.append($subnavlist)
					);
				}
				_el.nav.append($tmp_item);
			});

			if(_el.nav.is(':empty')) {
				_el.nav.replaceWith(_d.sample.nav);
				$.clnav.setSubnavCaretStyle(_el.header,false);
			}
			if(_el.nav.find('.cl-nav-item.active, .cl-nav-item.open, .cl-subnav-item.active').length == 0 &&
				(!_s.page || _s.page === 'index') && !_s.view &&
				!_s.checkCLPage &&
				_s.menulink[0] !== 'INTRO'
			) {
				_el.nav.find('.cl-nav-item').eq(0).addClass('active');
			}

			_el.header.find('[class^="clnav-overlay-"]').remove();
			_el.header.prepend($('<div class="clnav-overlay-block"></div>'));
			_el.header.find('.cl-nav-section.main .cl-subnav-wrap').prepend($('<div class="clnav-overlay-subnav"></div>'));

			switch(_el.header.attr('data-behavior')) {
				case 'overflow-nowrap':
					if(_el.header.find('.cl-nav-section.sub').length > 0) {
						if(	_el.header.find('.cl-nav-item.active').is('.dropdown')
							|| _el.header.find('.cl-subnav-item.active').length > 0
						) {
							var $tmp_sub = _el.header.find(`.cl-nav-item.active .cl-subnav-wrap`).clone();
							if(_el.header.find('.cl-subnav-item.active').length > 0) $tmp_sub = _el.header.find('.cl-subnav-item.active').closest('.cl-nav-item').find('.cl-subnav-wrap').clone();
							$tmp_sub.removeClass('dropdown-menu');

							_el.header.find('.cl-nav-section.sub').html($tmp_sub);
						} else {
							_el.header.find('.cl-nav-section.sub').empty();
						}
					}

					if(!_d.isElViewer) {
						if(_el.header.find('.cl-nav-list-nowrap').length == 0) {
							_el.header.find('.cl-nav-list').wrap(`<div class="cl-nav-list-nowrap"></div>`);
						}

						_el.header.find('.clnav-nowrap-btn').remove();
						_el.header.find('.cl-nav-list-nowrap').prepend(`<div class="clnav-nowrap-btn prev" style="display: none;">${clSVG('arrow_right',44,44,true)}</div>`);
						_el.header.find('.cl-nav-list-nowrap').append(`<div class="clnav-nowrap-btn next" style="display: none;">${clSVG('arrow_right',44,44,true)}</div>`);

						if(_s.checkModooHeader && $('.dsgn-body').is('[data-displaytype="B"], [data-displaytype="C"]')) {
							var $tmp_nav = null;
							if($('.dsgn-body').is('[data-displaytype="B"]')) {
								$tmp_nav = _el.header.find('.cl-nav-list-nowrap').clone();
								$tmp_nav.addClass('clnav-nowrap-el0 modoo-b');
							} else if($('.dsgn-body').is('[data-displaytype="C"]')) {
								$tmp_nav = $(`
									<div class="clnav-nowrap-el0 modoo-c">
										<div class="container">
											<div class="col left">
												<div class="sitename">${_s.modoo.sitename}</div>
												<div class="sitedesc">${_s.modoo.desc}</div>
											</div>
											<div class="col right">
												${_el.header.find('.cl-nav-list').clone().prop('outerHTML')}
											</div>
										</div>
									</div>
								`);
							}

							if($tmp_nav != null) {
								$tmp_nav.find('.cl-nav-item').removeClass('dropdown').find('.cl-nav-child, .cl-subnav-wrap').remove();
								$('.element.modoo[data-pos="0"] .clnav-nowrap-el0').remove();
								$('.element.modoo[data-pos="0"]').append($tmp_nav);
							}
						}
					}
					break;

				case 'overflow-toggle':
				case 'toggle-horizontal':
				case 'toggle-vertical':
					_el.header.find('.cl-nav-section.mega, .cl-nav-caret').remove();
					var mega_col = _el.header.find('.cl-nav-item').length;
					var $mega_col = $(`<div class="cl-mega-col"></div>`);
					var $mega_row = $(`<div class="cl-mega-row"></div>`);
					var $mega_section = $(`
						<div class="cl-nav-section mega">
							<div class="container ${_el.header.find('.container').hasClass('full-width') ? 'full-width' : ''}">
								<div class="cl-mega-nav"></div>
								<ul class="cl-mega-fixnav"></ul>
							</div>
						</div>
					`);

					_el.header.find('.cl-nav-item').each(function(index, nav) {
						var $nav_item = $(this).clone();
						var $tmp_col = $mega_col.clone();
						var $tmp_row = $mega_row.clone();

						if($nav_item.hasClass('active')) $tmp_row.addClass('active');
						if($nav_item.hasClass('open')) $tmp_row.addClass('open');
						$tmp_row.html($nav_item.find('> a').clone());
						if($nav_item.find('.cl-subnav-item').length > 0) {
							$tmp_row.addClass('has-sub');
							$nav_item.find('.cl-subnav-item').each(function(index, sub) {
								var $tmp_row2 = $mega_row.clone();
								if($(this).hasClass('active')) $tmp_row2.addClass('active');
								$tmp_row2.attr({'data-parent':2}).html($(this).find('> a').clone());
								$tmp_col.append($tmp_row2);
							});
						}
						$tmp_col.prepend($tmp_row);

						$mega_section.find('.cl-mega-nav').append($tmp_col);
							// .append($nav_item.find('.cl-subnav-item'))
							// .prepend($nav_item.find('> *:not(a)').remove());
					});

					$mega_section.find('.cl-mega-row:last').addClass('last-sub');
					_el.header.find('.cl-nav-section.main').after($mega_section);

					if(_el.header.find('.cl-nav-item.dropdown').length  > 0) _el.header.find('.cl-nav-section.mega').addClass('has-sub');
					else _el.header.find('.cl-nav-section.mega').removeClass('has-sub');

					_el.header.find('.cl-nav-section.main').prepend($('<div class="clnav-overlay-main"></div>'));
					_el.header.find('.cl-nav-section.mega').prepend($('<div class="clnav-overlay-mega"></div>'));
					_el.header.find('.cl-nav-section.mega .container').prepend($('<div class="clnav-overlay-meganav"></div>'));
					break;

				default:
					// console.log(`Undefined behavior :(  ${_el.header.attr('data-behavior')}`);
					break;
			}
			_el.nav = $.clnav.el.header.find('.cl-nav-list'); //override el

			$.clnav.setFixnavStyle(_el.header);
			$.clnav.setSidemap(_el.header);

            /* mobile */
			$.clnav.setMobileStyle(_el.header);

			if(_s.checkModooHeader) {
				$('.clnav-sidemobile').attr('data-style','mda');

				var checkLogin = getOrDefault(_s.mem,'check_login',false);
				_s.modoo.mobile_btns = `
					<li class="login siteUM" ${checkLogin ? 'style="display:none;"' : ''}><a class="login" href="#"><span class="item-icon">${clSVG('login',26,28,false)}</span><span class="item-label">로그인</span></a></li>
					<li class="logout siteUM" ${!checkLogin ? 'style="display:none;"' : ''}><a class="logout" href="#"><span class="item-icon">${clSVG('login',26,28,false)}</span><span class="item-label">로그아웃</span></a></li>
				`;
				_el.floating = $('.floating_item.modoo').eq(0);
				_el.floating.find('li a').each(function(e) {
					if($(this).data('type') == 'top') return true;
					
					var tmp_a = {
						type: $(this).data('type'),
						name: $(this).data('name'),
						data: $(this).data('data'),
						cid: $(this).data('cid'),
						href: $(this).attr('href'),					
						icon: $(this).find('.icon').attr('class').match(/icon(\d+)/)[1],
					};

					// console.log(tmp_a.data);
					if(tmp_a.type == 'defaultPhone') {
						tmp_a.href = `tel:${(!_s.checkConfig && typeof property != 'undefined'  && typeof property.TEL_LINK != 'undefined') ? property.TEL_LINK : tmp_a.data}`;
					} else if(tmp_a.type == 'phone') {
						tmp_a.href = `tel:${tmp_a.data}`;
					} else if(tmp_a.type == 'page_move') {
						tmp_a.href = (tmp_a.href != tmp_a.data) ? (tmp_a.data == '홈') ? `/` : `${tmp_a.href}` : `${_s.url.page}${tmp_a.data}`; 
					} else if(tmp_a.type == 'email') {
						tmp_a.href = `mailto:${tmp_a.data}`;
					} else if(tmp_a.type == 'link') {
						tmp_a.href = tmp_a.data;
						if(tmp_a.href.includes('pf.kakao')) {
							tmp_a.href = (tmp_a.href.includes('http://pf.kakao') || tmp_a.href.includes('https://pf.kakao')) ? tmp_a.href : tmp_a.href = 'https://' + tmp_a.href;
						}
					} else if (tmp_a.type == "reservation"){
						tmp_a.href = tmp_a.data;
					} else if (tmp_a.type=="talkLink"){
						tmp_a.href = '';
					} else if (tmp_a.type=="sms"){
						tmp_a.href = (tmp_a.data) ? 'tel:'+tmp_a.data : '';
					}else if (tmp_a.type=="defaultPhone2"){
						tmp_a.href = (tmp_a.data) ? 'tel:'+tmp_a.data : '';
					}
	  
					if(tmp_a.href == '#') tmp_a.href = 'javascript:;';

					_s.modoo.mobile_btns += `
						<li class="${tmp_a.type}">
							<a href="${tmp_a.href}" data-type="${tmp_a.type}"><span class="item-icon btn_ic${tmp_a.icon}"><i class="ic"></i></span><span class="item-label">${tmp_a.name}</span></a>
						</li>
					`;
				});

				$('.clnav-sidemobile[data-style="mda"] .clnav-sidemobile-section.top').append(`
					<div class="section-row row-3">
						<div class="clnav-mobile-btn siteinfo">
							${(getOrDefault(_s.modoo,'category','') != '') ? `<span class="category">${_s.modoo.category}</span>` : ''}
							<span class="hometitle">${_s.modoo.sitename}</span>
							<span class="description">${_s.modoo.desc}</span>
						</div>
						<ul class="clnav-mobile-btn btns">
							${_s.modoo.mobile_btns}
						</ul>
					</div>
				`);
			}

			$.clnav.setNavStyle(_el.header);

			$.clnav.set();
		},
		set: function() {
			// console.log(`[clnav_step_3 /4] ___$.clnav.set()`);
			var _s = $.clnav.s;
			var _d = $.clnav.d;
			var _el = $.clnav.el;

			if(_s.checkFREE
				|| _s.checkBS
			) {
				_el.fix.find('.cl-fixnav-item.search').remove();
				_el.sidemobile.find('.clnav-mobile-btn.search').remove();
			}

			if(	_s.checkFREE
				|| _s.checkBS
				|| (_s.checkBN && Number(_s.um) < 1)
			) {
				_el.header.find('.cl-fixnav-item.loginout').remove();
				_el.sidemobile.find('.clnav-mobile-btn, .clnav-mobile-btn.btns > li').filter('.login, .logout, .mypage, .user').remove();
			}

			if(!_s.checkSM) {
				_el.fix.find('.cl-fixnav-item.cart').remove();
				_el.sidemobile.find('.clnav-mobile-btn.cart').remove();
			}

			if(	_s.checkFREE
				|| ($.isEmptyObject(_s.slang) && !$.clnav.d.isElViewer)
				|| (!$.isEmptyObject(_s.slang) &&  _s.slang.use_language == 'off')
			) {
				_el.header.find('.cl-fixnav-item.lang').remove();
				_el.sidemobile.find('.clnav-mobile-btn.lang').remove();
			}

			if(_el.header.find('.cl-fixnav-item:not(.hide)').length > 0) _el.header.find('.cl-fixnav-list, .cl-mega-fixnav').removeClass('empty');
			else _el.header.find('.cl-fixnav-list, .cl-mega-fixnav').addClass('empty');

			_el.header.find('a').attr('draggable', false);
			_el.sidemobile.find('a').attr('draggable', false);
			if($('.clnav-sidemap').length > 0) $('.clnav-sidemap a').attr('draggable', false);

			switch(_el.header.attr('data-behavior')) {
				case 'overflow-nowrap':
					// modoo used
					_el.header.addClass('clnav-nowrap');
					_el.header.find('.main .cl-nav-list, .sub .cl-subnav-list').addClass('clnav-nowrap-target');

					if(_s.checkModooHeader) {
						_el.header.find('.cl-fixnav-item').filter('.lang, .search, .cart').remove();
						_el.sidemobile.find('.clnav-mobile-btn').filter('.lang, .search, .cart').remove();
						if($('.dsgn-body').is('[data-displaytype="B"]')) {
							$('.element.modoo[data-pos="0"]').addClass('clnav-nowrap');
							$('.element.modoo[data-pos="0"] .cl-nav-list').addClass('clnav-nowrap-target');
						}
					}

					$('.clnav-nowrap-target').off('scroll').on('scroll', function(e) {
						$.clnav.setNowrapBtn(`.${$(e.target).attr('class').replace(/ /g,'.')}`);
					});

					if(!_d.isReload) {

						$(document)
							// .clnav
							.on('click','.clnav-nowrap-btn.prev',function(e) {
								if(e.target === null) return;
								var tmp_selector = $(this).next('.clnav-nowrap-target').attr('class').replace(/ /g,'.');
								var tmp_target = document.querySelector(`.${tmp_selector}`);
								if(tmp_target) {
									// 기존 - 좌측 첫번째 메뉴로 스크롤 이동
									// tmp_target.scrollLeft = 0;

									const items = [...tmp_target.querySelectorAll('.cl-nav-item')];
									const scrollLeft = tmp_target.scrollLeft;
									const containerW = tmp_target.clientWidth;

									let firstIndex = items.findIndex(item => 
										item.offsetLeft + item.offsetWidth > scrollLeft
									);

									if (firstIndex < 0) return;

									let sum = 0, targetIndex = firstIndex;
									for (let i = firstIndex - 1; i >= 0; i--) {
										sum += items[i].offsetWidth;
										if (sum >= containerW) break;
										targetIndex = i;
									}

									items[targetIndex]?.scrollIntoView({
										behavior: 'smooth',
										inline: 'start',
										block: 'nearest'
									});

									$.clnav.setNowrapBtn(tmp_selector);
								}
							})
							.on('click','.clnav-nowrap-btn.next',function(e) {
								if(e.target === null) return;

								var tmp_selector = $(this).prev('.clnav-nowrap-target').attr('class').replace(/ /g,'.');
								var tmp_target = document.querySelector(`.${tmp_selector}`);
								if(tmp_target) {
									// 기존 - 우측 마지막 메뉴로 스크롤 이동
									// tmp_target.scrollLeft = tmp_target.scrollWidth - tmp_target.clientWidth;

									const items = [...tmp_target.querySelectorAll('.cl-nav-item')];
									const scrollLeft = tmp_target.scrollLeft;
									const containerW = tmp_target.clientWidth;

									let firstHiddenIndex = items.findIndex(item => 
										item.offsetLeft + item.offsetWidth > scrollLeft + containerW
									);

									if (firstHiddenIndex < 0) return;

									let sum = 0, targetIndex = firstHiddenIndex;
									for (let i = firstHiddenIndex; i < items.length; i++) {
										sum += items[i].offsetWidth;
										if (sum >= containerW) break;
										targetIndex = i;
									}

									const targetItem = items[targetIndex];
									if (targetItem) {
										const offset = targetItem.offsetLeft - (containerW - targetItem.offsetWidth);
										tmp_target.scrollTo({
											left: offset,
											behavior: 'smooth'
										});
									}

									$.clnav.setNowrapBtn(tmp_selector);
								}
							})
							.on('mousedown','.clnav-nowrap-target',function(e) {
								if(e.target === null) return;
								_d.isDrag = false;
								_d.isMouseDown = true;
								_d.eTraget = `.${$(this).attr('class').replace(/ /g,'.')}`;
								_d.startX = e.pageX - document.querySelector(_d.eTraget).offsetLeft; // 마우스 시작 위치
								_d.scrollLeft = document.querySelector(_d.eTraget).scrollLeft; // 현재 스크롤 위치
							})
							.on('mousemove','.clnav-nowrap-target',function(e) {
								if (e.target === null || !_d.isMouseDown || e.buttons !== 1) return;

								var scrollTarget = document.querySelector(_d.eTraget);
								if($(this).is(_d.eTraget) && scrollTarget) {	
									_d.isDrag = true;

									var x = e.pageX - scrollTarget.offsetLeft; // 마우스 위치
									var walk = (x - _d.startX) * 1; // 드래그 이동 거리, 속도 조절 (1배로 이동)
									scrollTarget.scrollLeft = _d.scrollLeft - walk; // 스크롤 이동

									if (scrollTarget.scrollLeft < 0) scrollTarget.scrollLeft = 0; // 메뉴가 왼쪽 끝을 넘어가지 않도록

									// 메뉴가 오른쪽 끝을 넘지 않도록
									if (scrollTarget.scrollLeft > scrollTarget.scrollWidth - scrollTarget.clientWidth) {
										scrollTarget.scrollLeft = scrollTarget.scrollWidth - scrollTarget.clientWidth;
									}
			
									$.clnav.setNowrapBtn(_d.eTraget);
								}
							})
							.on('mouseup',function(e) {
								if(e.target === null) return;

								if(_d.isDrag) {
									e.preventDefault();
									e.stopImmediatePropagation();
								}

								_d.eTraget = '';
								_d.isMouseDown = false;
								_d.isTouch = false;
								_d.startX = 0;
								_d.startY = 0;
								_d.scrollLeft = 0;
								_d.scrollTop = 0;
							})
							.on('click','.clnav-nowrap-target a',function(e) {
								if(e.target === null) return;

								if (_d.isDrag) { 
									e.preventDefault();
									e.stopImmediatePropagation();
								}
							})
							// .clnavSidemap
							.on('click','.cl-fixnav-item.sidemap, .clnav-sidemap-close',function(e) {
								if(e.target === null) return;
								e.preventDefault();


								if(PAGE_MODE == 'c') {
									alert('전체보기 기능은 편집모드에서 지원하지 않습니다');
								} else {
								var sidemap_onoff = !$('html').is('[data-clnav-sidemap="open"]');
									$.clnav.setMode('sidemap-open',sidemap_onoff);
								}

								$('.clnav-sidemap .cl-nav-brand').removeAttr('style');
							})
							.on('click','.cl-nav-caret',function(e) {
								if(e.target === null) return;
								e.preventDefault();
								$(e.target).closest(`.cl-nav-item.dropdown`).toggleClass('open');
							})
							// .clnav-sidemobile
							.on('mousedown','.clnav-sidemobile .container',function(e) {
								if(e.target === null) return;
								_d.isDrag = false;
								_d.isMouseDown = true;
								_d.eTraget = '.clnav-sidemobile .container';
								_d.startY = e.pageY - document.querySelector(_d.eTraget).offsetTop; // 마우스 시작 위치
								_d.scrollTop = document.querySelector(_d.eTraget).scrollTop; // 현재 스크롤 위치
							})
							.on('mousemove','.clnav-sidemobile .container',function(e) {
								if (e.target === null || !_d.isMouseDown || e.buttons !== 1) return;

								var scrollTarget = document.querySelector(_d.eTraget);
								if($(this).is(_d.eTraget) && scrollTarget) {	
									_d.isDrag = true;

									var y = e.pageY - scrollTarget.offsetTop; // 마우스 위치
									var walk = (y - _d.startY) * 1; // 드래그 이동 거리, 속도 조절 (1배로 이동)
									scrollTarget.scrollTop = _d.scrollTop - walk; // 스크롤 이동

									if (scrollTarget.scrollTop < 0) scrollTarget.scrollTop = 0; // 메뉴가 왼쪽 끝을 넘어가지 않도록

									// 메뉴가 오른쪽 끝을 넘지 않도록
									if (scrollTarget.scrollTop > scrollTarget.scrollHeight - scrollTarget.clientHeight) {
										scrollTarget.scrollTop = scrollTarget.scrollHeight - scrollTarget.clientHeight;
									}
								}
							})
							.on('click','.clnav-sidemobile a:not(.cl-nav-depth)',function(e) {
								if(e.target === null
									|| $(e.target).closest('.clnav-mobile-btn.btns').length > 0
									|| $(this).is('.clnav-sidemobile-banner-link')
								) {
									return;
								}

								if (!($(e.target).is('.cl-nav-name') || $(e.target).is('.cl-subnav-name'))
								) { 
									e.preventDefault();
									e.stopImmediatePropagation();
								}
							});

						
						// 종화 - 사용자가 마지막 메뉴를 클릭했을 때, 항목이 가려져 있으면 스크롤로 보이게 처리 하는 함수 추가
						// function ensureMenuItemVisible(container, element) {
						// 	const containerRect = container.getBoundingClientRect();
						// 	const elementRect = element.getBoundingClientRect();
						// 	if (elementRect.right > containerRect.right) {
						// 		container.scrollLeft += (elementRect.right - containerRect.right);
						// 		container.scrollLeft += 26;
						// 	}
						// }
					}

					if(_el.header.find('.main .clnav-nowrap-target > .cl-nav-item.active, .main .clnav-nowrap-target > .cl-nav-item.open').length > 0) {
						_el.header.find('.main .clnav-nowrap-target > .cl-nav-item.active, .main .clnav-nowrap-target > .cl-nav-item.open')[0].scrollIntoView({
							behavior: 'smooth',
							block: 'center',
							inline: 'center',
						});
					}
					if(_el.header.find('.sub .clnav-nowrap-target > .cl-subnav-item.active').length > 0) {
						_el.header.find('.sub .clnav-nowrap-target > .cl-subnav-item.active')[0].scrollIntoView({
							behavior: 'smooth',
							block: 'center',
							inline: 'center',
						});
					}

					setTimeout(function() {
						$.clnav.setNowrapBtn('.clnav-nowrap-target');
					});
					setTimeout(function() {
						if(_el.header.find('.main .clnav-nowrap-target > .cl-nav-item:last-child').is('.active, .open')) {
							_el.header.find('.main .clnav-nowrap-target > .cl-nav-item.active, .main .clnav-nowrap-target > .cl-nav-item.open')[0].scrollIntoView({
								behavior: 'smooth',
								block: 'nearest',
								inline: 'nearest',
							});
						}
					},300);
					break;

				case 'overflow-toggle':
					if(!_d.isReload) {
						$(document).on('mouseenter','.cl-nav-item',function(e) {
							if($('html').hasClass('openElMenuConfig') && !$('body').is('[data-bcmodal-preview="clnavsub"]')) return;
							if(!$('body').is('[data-clnav-toggle="overflowON"]')) $.clnav.setMode('mega-open',true);
						});
						$(document).on('mouseleave','.cl-nav-section.mega',function(e) {
							if($('html').hasClass('openElMenuConfig') && !$('body').is('[data-bcmodal-preview="clnavsub"]')) return;
							if(!$('body').is('[data-clnav-toggle="overflowON"]')) $.clnav.setMode('mega-open',false);
						});
					}

					$.clnav.setMegaOverflow(_el.header);
					break;
				case 'toggle-horizontal':
				case 'toggle-vertical':
					break;
				
				default:
					break;
			}

			$.clnav.setLayoutOff(_el.header);

			$('.cl-menu').removeClass('_ready');
			if(!_s.checkConfig) $.clnav.setRootcss();
		},
		setLayoutOff: function(thisHeader) {
			if (thisHeader.length == 0) return;

			let layout_off = [];
			if(thisHeader.find('.cl-nav-brand').hasClass('off')) layout_off.push('brand');
			if(thisHeader.find('.cl-fixnav-list').hasClass('empty')) layout_off.push('fix');
			if(thisHeader.find('.cl-nav-item').length == 0) layout_off.push('nav');

			if(layout_off.length > 0) thisHeader.find('.cl-nav-option').attr('data-layout-off',layout_off.join(','));
			else thisHeader.removeAttr('data-layout-off');
		},
		setNowrapBtn: function(selector) {
			// console.log(`___$.clnav.setNowrapBtn(${selector})`);
			if(typeof selector == 'undefined' || !selector) return;
			var tmpTarget = document.querySelector(selector);
			if(tmpTarget) {
				var maxScrollLeft = tmpTarget.scrollWidth - tmpTarget.clientWidth;

				if($(selector).prev('.clnav-nowrap-btn').is('.prev')) {
					$(selector).prev('.clnav-nowrap-btn').css('display',tmpTarget.scrollLeft <= 0 ? 'none' : 'block');
				}
				if($(selector).next('.clnav-nowrap-btn').is('.next')) {
					$(selector).next('.clnav-nowrap-btn').css('display',tmpTarget.scrollLeft >= maxScrollLeft ? 'none' : 'block');
				}
			}
		},
		setMegaOverflow: function(navEL) {
			// console.log(`___$.clnav.setMegaOverflow(navEL)`);
			if(typeof navEL == 'undefined') navEL = $(`.cl-nav`);
			if(!navEL || !navEL.is('[data-layout="meganav"][data-behavior="overflow-toggle"]')) return;
			var before = $('body').is('[data-clnav-toggle="overflowON"]');
			var after = false;

			$('body').attr({'data-clnav-toggle':'overflow', 'data-clnav-orientation':'horizontal'});
			if(navEL.find('.cl-nav-list')[0].scrollWidth > navEL.find('.cl-nav-list')[0].clientWidth) {
				$('body').attr({'data-clnav-toggle':'overflowON', 'data-clnav-orientation':'vertical'});
				after = true;
			}

			var checkSmodalnavdetailOpen = ($('html').is('.openElConfig') && $('.bc-modal.open#el-menuConfig').length > 0) ? true : false;
			if(before !== after) {
				if(after && checkSmodalnavdetailOpen) {
					$.bcModal.showHideDismissibleModal('meganav_overflowON');
				}
			}
		},
		delStateRootcss: function() {
			// defualt, overlap, sticky
			const del_root = [
				'--brand-color',
				'--nav-color','--nav-color-active','--nav-style-active',
				'--fixnav-color','--fixnav-color-active',
				'--block-bgcolor','--block-bgblur','--block-bgimg','--block-bgimg-','--block-shadow-','--clnav-bline-'
			];
			removeElementRootCss('.cl-nav',del_root);
		},
		setRootcss: function() {
			// console.log('setRootcss');
			if(!$.clnav.check()) return;
			var _s = $.clnav.s;

			var dsgnbodyTarget = document.querySelector('.dsgn-body');
			var dsgnbody_rect = dsgnbodyTarget.getBoundingClientRect();
			var dsgnbody_top = dsgnbody_rect.top;

			if(!$('body').hasClass('_scrolling') && $.clnav.checkLayout('sidenav')) {
				dsgnbody_top = cssNumber(getElementRootCss('body',`--bandBanner-height-${$('html').attr('data-bp')}`,'0px')) + cssNumber(getElementRootCss('html','--cleditor-h'));
			}
			if(dsgnbody_top > cssNumber(getElementRootCss('html','--cleditor-h'))) setElementRootCss('html',{'--dsgnbody-top':`${dsgnbody_top}px`});
			else removeElementRootCss('html','--dsgnbody-top');

			var menuTarget = document.querySelector('.cl-nav');
			var menu_rect = menuTarget.getBoundingClientRect();
			setElementRootCss('html', {
				'--clnav-h': `${menu_rect.height}px`,
				'--clnav-top':`${menu_rect.top}px`,
				'--clnav-bottom':`${menu_rect.bottom}px`
			});

			var clnav_bottom = menu_rect.bottom;
			var check_bottom = cssNumber(getElementRootCss('html','--cleditor-h'));
			if(check_bottom < clnav_bottom) setElementRootCss('html',{'--clnav-visible-bottom':`${clnav_bottom - check_bottom}px`});
			else removeElementRootCss('html','--clnav-visible-bottom');

			var top_rect;
			if($.clnav.checkLayout('topnav')) {
				top_rect = menu_rect;
			}
			else if($.clnav.checkLayout('meganav')) {
				var topTarget = document.querySelector('.cl-nav-section.main');
				var top_rect = topTarget.getBoundingClientRect();
			}
			else if($.clnav.checkLayout('sidenav')) {
				top_rect = menu_rect;
			}
			setElementRootCss('html', {
				'--clnav-toparea-h': `${top_rect.height}px`,
				'--clnav-toparea-top':`${top_rect.top}px`,
				'--clnav-toparea-bottom':`${top_rect.bottom}px`
			});

			const topmobileTarget = Array.from(document.querySelectorAll('.clnav-topmobile:not(.cl-sample):not(.hide)')).find(function(el) { return !el.closest('.change-mobile-modal, .change-mobile-design-modal'); });
			if(topmobileTarget && $('html').is('[data-bp="mobile"]')) {
				const topmobileRect = topmobileTarget.getBoundingClientRect();
				setElementRootCss('html', {'--clnav-topmobile-h': `${topmobileRect.height}px`});
			} else {
				removeElementRootCss('html','--clnav-topmobile-h');
			}
			if($.clnav.s.checkConfig) {

				var checkMenuConfig = ($.bcModal?.id == 'el-menuConfig') ? true : false;
				if(checkMenuConfig) {

					if($('body').is('[data-bcmodal-preview]')) {
					
						removeElementRootCss('html',['--clnav-preview-h', '--clnav-preview-top','--clnav-preview-bottom']);

						var previewTarget = document.querySelector('.cl-nav ._bcmodalPreviewTarget');
						if($(previewTarget).length < 1) previewTarget = document.querySelector('.cl-nav');
							
						if(previewTarget) {
							var preview_rect = previewTarget.getBoundingClientRect();
							if(preview_rect.height > 0) {
								setElementRootCss('html', {
									'--clnav-preview-h': `${preview_rect.height}px`,
									'--clnav-preview-top':`${preview_rect.top}px`,
									'--clnav-preview-bottom':`${preview_rect.bottom}px`
								});
							}
						}

						if($.clnav.checkLayout('meganav')) {
							var scroll_info = false;
							if($.clnav.checkLayout('meganav,toggle-vertical')) {
								var scrollTarget = document.querySelector('.cl-mega-nav');
								if(scrollTarget.scrollHeight > scrollTarget.clientHeight) scroll_info = true;
							} 
							// else {
							// 	if(menuTarget.scrollHeight > menuTarget.clientHeight) scroll_info = true;
							// }

							if(scroll_info) {
								let scrollinfo_rect = {top:'calc(var(--bcmodal-position-top) - 50px)', bottom:'auto', left:'auto', right:'30px'};
								if($.clnav.checkLayoutVertical(true,false,true,false)) {
									var _left = `${$('.cl-nav .cl-nav-toggle').offset().left}px`;
									if($('.cl-nav .cl-nav-section.mega .container').hasClass('full-width')) _left = getElementRootCss('.cl-nav','--fullwidth-space');
									scrollinfo_rect = {top:'auto', bottom:'20px', left:`calc(${_left} + 25px)`, right:'auto'};
								}
								$('#el-menuConfig').prepend(`<p class="scroll_info" style="--scrollinfo-top: ${scrollinfo_rect.top}; --scrollinfo-bottom: ${scrollinfo_rect.bottom}; --scrollinfo-left: ${scrollinfo_rect.left}; --scrollinfo-right: ${scrollinfo_rect.right};"><i></i></p>`);
								// if($.clnav.checkLayoutHorizontal(true,false,true,false)) setElementRootCss('.cl-nav',{'--clnav-overflow-y':'auto'});
							} 
							else {
								$('#el-menuConfig .scroll_info').remove();
								// if($.clnav.checkLayoutHorizontal(true,false,true,false)) removeElementRootCss('.cl-nav','--clnav-overflow-y');
							}
						}
					}

					if(menu_rect.bottom >= Math.floor(document.documentElement.clientHeight * 0.7)) $('#el-menuConfig').attr('data-position','bottom center');
					else $('#el-menuConfig').removeAttr('data-position');
				}
			}
		},
		setNavStyle: function(thisHeader,val) {
			if (thisHeader.length == 0) return;
			if (typeof val == 'undefined') val = thisHeader.attr('data-nav-style') || 'default';

			const style_type = $.clnav.getStyle(thisHeader,'navstyle_type');
			thisHeader.find('.cl-nav-name').each(function() {
				const $thisName = $(this).attr('data-style','plain');
				const thisText = $thisName.text();

				switch(style_type) {
					case 'layered':
						$thisName.replaceWith(
							`<span class="cl-nav-name" data-style="layered"><span class="copy">${thisText}</span><span class="org">${thisText}</span></span>`
						);
						break;

					case 'chars':
						const tmpChars = [...thisText]
							.map((char, i) => {
								if (char === ' ') {
									return `<span class="cl-nav-char" data-char=" " data-idx="${i}" style="--char-i:${i}">&nbsp;</span>`;
								}
								return `<span class="cl-nav-char" data-char="${char}" data-idx="${i}" style="--char-i:${i}">${char}</span>`;
							})
							.join('');

						$thisName.replaceWith(
							$(`<span class="cl-nav-name" data-style="chars" style="--char-count:${$(tmpChars).filter('span').length}"></span>`)
								.append(tmpChars)
						);
						break;

					case 'icon':
						const thisIcon = clSVG(`navstyle_${val}`,0,0,true,'cl-nav-icon');
						$thisName.before(thisIcon);
						break;

					default:
						break;
				}
			});
		},
		showHideNavStyle: function(thisItem,e,type) {
			if ($(thisItem).length < 1) return;
			if (typeof type == 'undefined') type = 'enter';

			const $this = $(thisItem);
			const checkSample = ($this.closest('.navstyle-sample-item').length > 0) ? true : false;

			let $thisNavItem = $this;
			const $thisNav = $thisNavItem.closest('.cl-nav');
			const styleKey = $thisNav.attr('data-nav-style');

			const checkEnter = (type == 'enter') ? true : false;
			const checkLeave = (type == 'leave') ? true : false;
			const checkLeaveEnd = ($.inArray(styleKey, ['fill3','fill4','dot3','dot4','icon7','icon8','line5']) > -1) ? false : true;

			let $thisNavList = $thisNavItem.closest('.cl-nav-list');
			if($thisNavItem.is('.cl-mega-col')
			) {
				if($.clnav.checkLayout('meganav,toggle-horizontal')
					|| $.clnav.checkLayoutVertical(true,false,true,true)
				) {
					$thisNavItem = $this.find('.cl-mega-row').not('[data-parent]');
					$thisNavList = $this.closest('.cl-mega-nav');
				}
				else if($.clnav.checkLayout('meganav,overflow-toggle')) {
					$thisNavItem = $thisNav.find('.cl-nav-list .cl-nav-item').eq($this.index());
					$thisNavList = $thisNavItem.closest('.cl-nav-list');
				}
			}

			const $thisNavName = $thisNavItem.find('.cl-nav-name').eq(0);

			const list = $thisNavList[0];
			const list_rect = list?.getBoundingClientRect();
			const item = $thisNavItem[0];
			const item_rect = item?.getBoundingClientRect();
			let item_offset = { w: item.offsetWidth, h: item.offsetHeight, h_offset: 0, x: item.offsetLeft, y: item.offsetTop};
			if( $.clnav.checkLayoutVertical(true,false,true,true) ||
				($.clnav.checkLayout('sidenav') && $.clnav.getStyle($thisNav,'subnav') === 'inline1' )				
			) {
				item_offset.h = $thisNavItem.find(' > a')[0].offsetHeight;
			}
			const name = $thisNavName[0];
			const name_offset = { w: name.offsetWidth, h: name.offsetHeight, x: name.offsetLeft, y: name.offsetTop };
			const name_rect = name?.getBoundingClientRect();

			const mouseDir = {
				a: getMouseDirection(e, item),
				v: getMouseDirection(e, item, 'vertical'),
				h: getMouseDirection(e, item, 'horizontal'),
			};

			let _x, _y, _w, _h;
			const change_root = {};

			switch(styleKey) {
				case 'fill3':
					if(checkEnter) {
						_x = item_offset.x;
						_y = item_offset.y;
						_w = item_offset.w;
						_h = item_offset.h;
					}
					break;

				case 'dot3':
				case 'dot4':
				case 'icon7':
				case 'icon8':
				case 'line5':
					if(checkEnter) {
						_x = name_offset.x + item_offset.x + (name_offset.w / 2);
						_y = Math.round(list_rect.bottom - name_rect.bottom);
					}
					break;

				case 'icon5':
					if(checkEnter) {
						_x = name_offset.x - 10;

						let _r = cssNumber(getElementRootCss($thisNav, '--nav-style-size'));
						_r = (_r % 2 === 0) ? _r : _r - 1;
						$thisNavItem.find('.cl-nav-icon circle')[0].setAttribute('r', _r);
					} else {
						$thisNavItem.find('.cl-nav-icon circle')[0].setAttribute('r', 0);
					}
					break;
				case 'icon6':
					if(checkEnter) {
						_x = name_offset.x + item_offset.x - 15;
						_y = item_offset.y + (item_offset.h / 2);
					}
					break;

				default:
					break;
			}

			if(typeof _x != 'undefined') setElementRootCss($thisNav, {'--nav-style-x': `${_x}px`});
			if(typeof _y != 'undefined') setElementRootCss($thisNav, {'--nav-style-y': `${_y}px`});
			if(typeof _w != 'undefined') setElementRootCss($thisNav, {'--nav-style-w': `${_w}px`});
			if(typeof _h != 'undefined') setElementRootCss($thisNav, {'--nav-style-h': `${_h}px`});

			// 공통 hover class
			if(checkEnter) {
				$thisNavItem.addClass('hover');
			}
			else {
				$thisNavItem.removeClass('hover').addClass('last-hover');
			}
			
			$thisNavList.find('.cl-nav-item, .cl-mega-row').filter(function() {
				return !$(this).is($thisNavItem);
			}).removeClass('last-hover');

			$thisNav.attr('data-nav-style-focus', type === 'enter');

			if(checkLeave && checkLeaveEnd) {
				$thisNav.removeAttr('data-nav-style-focus');
				$thisNavList.find('.cl-nav-item, .cl-mega-row').removeClass('hover last-hover');
			}
		},
		setSubnavCaretStyle: function(thisHeader,isGet) {
			if (thisHeader.length == 0) return;
			if (typeof isGet == 'undefined') isGet = false;

			const behavior = thisHeader.attr('data-behavior');
			const caret_style = (behavior == 'dropdown-right') ? 'caret_right' : 'caret_down';
			const $caret = $(`<span class="cl-nav-caret" data-style="${caret_style}" data-position="default"></span>`);
			$caret.append(clSVG(caret_style,10,10,false));

			if(isGet) return $caret;
			else {
				thisHeader.find('.cl-nav-caret').each(function() {
					const $tmp_caret = $(this);
					$tmp_caret.replaceWith($caret.clone());
				});
			}
		},
		checkFixnavStatue: function(thisHeader,item,mode) {
			if(typeof mode == 'undefined') mode = '';

			const fix_off = (thisHeader.find('.cl-nav-option').attr('data-fixnav-off') || '').split(',').filter(Boolean);
			const slang = getOrDefault($.clnav.s,'slang',{});
			const slangLists = $.isArray(slang.lists) ? slang.lists : [];
			let fix_status = {
				search: {
					plan: ($.clnav.s.checkSM || $.clnav.s.checkBN), 
					ready: true, 
					off: fix_off.includes('search')
				},
				um: {
					plan: ($.clnav.s.checkSM || $.clnav.s.checkBN), 
					ready: (Number($.clnav.s.um) > 0) ? true : false, 
					off: fix_off.includes('um')
				},
				cart: {
					plan: $.clnav.s.checkSM, 
					ready: true, 
					off: fix_off.includes('cart')
				},
				lang: {
					plan: !$.clnav.s.checkFREE, 
					ready: (!$.isEmptyObject(slang) && getOrDefault(slang,'use_language','') === 'on' && slangLists.length > 0),
					off: fix_off.includes('lang')
				}
			};

			$.each(fix_status, function(k,obj) {
				fix_status[k]['provided'] = obj.plan && obj.ready;
				fix_status[k]['on'] = obj.plan && obj.ready && !obj.off;
			});

			if(item == 'init') return fix_status;
			else if($.inArray(item,['search','um','cart','lang']) > -1 && mode == 'init') return fix_status[item];

			const fix_obj = fix_status[item];
			return ($.inArray(mode, ['plan','ready','off','provided','on']) > -1 ) ? fix_obj[mode] : false;
		},
		setFixnavStyle: function(thisHeader) {
			// console.log(`[clnav_step_2 /4] ___$.clnav.setFixnavStyle(thisHeader)`);
			if(thisHeader.length == 0) return;

			var _slang = (PAGE_MODE == 'c') ? SLANG : getOrDefault(property,'SLANG',{});

			var checkCtrlNavMode = thisHeader.hasClass('cl-sample');
			var sample_fixnav = {
					sidemap: `
						<li class="cl-fixnav-item sidemap"><a href="#"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">ALL</span></a></li>
					`,
					search: `
						<li class="cl-fixnav-item search">
							<a href="#"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">SEARCH</span></a>
						</li>
					`,
					loginout: `
						<li class="cl-fixnav-item loginout">
							<a href="#" class="login"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">LOGIN</span></a>
							<a href="#" class="logout" style="display: none;"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">LOGOUT</span></a>
							<a href="#" class="mypage dropdown-toggle" style="display: none;"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">MY PAGE</span></a>
							<div class="cl-fixsubnav-wrap dropdown-menu">
								<ul class="cl-fixsubnav-list">
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.dashboard']}</span></a></li>
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.mypage']}</span></a></li>
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.logout']}</span></a></li>
								</ul>
							</div>
						</li>
					`,
					cart: `
						<li class="cl-fixnav-item cart">
							<a href="#"><span class="cl-fixnav-icon"></span><span class="cl-fixnav-name">CART</span><span class="cl-fixnav-cart-active" data-cart-active="5"></span></a>
						</li>
					`,
					lang: `
						<li class="cl-fixnav-item lang dropdown">
							<a href="#"><span class="cl-fixnav-icon">KO</span><span class="cl-fixnav-name"></span><span class="cl-fixnav-arrow"></span></a>
							<div class="cl-fixsubnav-wrap dropdown-menu">
								<ul class="cl-fixsubnav-list">
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">한국어</span></a></li>
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">English</span></a></li>
									<li class="cl-fixsubnav-item"><a href="#"><span class="cl-fixsubnav-name">日本語</span></a></li>
								</ul>
							</div>
						</li>
					`,
			};

			var thisOption = thisHeader.find('.cl-nav-option');
			var thisFixnav = thisHeader.find('.cl-fixnav-list:not(._bottom)');
			var fixnav_set_style = thisHeader.attr('data-fixnav-set-style');
			var fixnav_lang_style = thisHeader.attr('data-fixnav-lang-style');

			var fixobj = {
				sidemap: { name:'전체보기', icon:clSVG('toggle_s',13,11) },
				search:	{ name:'search', icon:'' },
				login:	{ name:'login', icon:'' },
				logout:	{ name:'logout', icon:'' },
				mypage:	{ name:'my page', icon:''},
				cart:	{ name:'cart', icon:'' },
				lang:	{ name:'', icon:'', arrow:'', icon_cls:[] },
			};

			if(!thisOption.is('[data-sidemap="true"]')) delete fixobj.sidemap;

			switch(fixnav_set_style) {
				case '2':
					fixobj.cart.name = 'basket';
					break;

				case '3':
					fixobj.search.name = '검색';
					fixobj.login.name = '로그인';
					fixobj.logout.name = '로그아웃';
					fixobj.mypage.name = '마이페이지';
					fixobj.cart.name = '장바구니';
					break;

				case '4':
				case '5':
				case '6':
				case '7':
				case '8':
					var tmp_size = 28;
					fixobj.search.icon = clSVG('fixbtn_search'+fixnav_set_style,tmp_size,tmp_size);
					fixobj.login.icon = clSVG('fixbtn_um_login'+fixnav_set_style,tmp_size,tmp_size);
					fixobj.logout.icon = clSVG('fixbtn_um_mypage'+fixnav_set_style,tmp_size,tmp_size);
					fixobj.mypage.icon = clSVG('fixbtn_um_mypage'+fixnav_set_style,tmp_size,tmp_size);
					fixobj.cart.icon = clSVG('fixbtn_cart'+fixnav_set_style,tmp_size,tmp_size);

					if($.inArray(fixnav_set_style, ['4','5','6','7']) > -1) { // only icon
						fixobj.search.name = '';
						fixobj.login.name = '';
						fixobj.logout.name = '';
						fixobj.mypage.name = '';
						fixobj.cart.name = '';
					}
					break;
				case '9':
					fixobj.search.name = '검색';
					fixobj.login.name = '로그인';
					fixobj.logout.name = '로그아웃';
					fixobj.mypage.name = '마이페이지';
					fixobj.cart.name = '';
					fixobj.cart.icon = clSVG('fixbtn_cart9',28,28);
					break;
				case '10':
					fixobj.search.name = '';
					fixobj.search.icon = clSVG('fixbtn_search10',28,28);
					fixobj.cart.name = '';
					fixobj.cart.icon = clSVG('fixbtn_cart9',28,28);
					break;

				default:
					break;
			}

			if($.clnav.d.isElViewer) {
				_slang = {select:'한국어',select_code:'ko', use_language:'on', lists:[]};
			}

			_slang = _slang || {};
			const slangCode = ((_slang.select_code || 'ko').toString().trim() || 'ko').toLowerCase();
			let slang_name = _slang.select || slangCode.toUpperCase();
			if(slangCode == 'id' && _slang.select) slang_name = _slang.select.split(' ')[1];

			fixobj.lang.name = slangCode.toUpperCase();
			fixobj.lang.arrow = clSVG('fixbtn_arrow',16,16,true);
			if(typeof _slang != 'undefined' && typeof _slang.lists !='undefined') fixobj.lang.list = $.clnav.getFixnavLangList(_slang);

			switch(fixnav_lang_style) {
				case '2':
					fixobj.lang.name = slang_name;
					break;
				case '5':
					fixobj.lang.icon = clSVG(`fixbtn_lang5`,28,28,false);
					fixobj.lang.name = '';
					fixobj.lang.arrow = '';
					break;
				case '6':
					fixobj.lang.icon = clSVG(`fixbtn_lang5`,28,28,false);
					fixobj.lang.arrow = '';
					break;
				case '7':
					fixobj.lang.icon = '<div class="cl-fixnav-icon-img"></div>';
					fixobj.lang.icon_cls.push('circle');
					fixobj.lang.name = slang_name;
					break;
				case '8':
					fixobj.lang.icon = '<div class="cl-fixnav-icon-img"></div>';
					fixobj.lang.name = slang_name;
					break;
				case '9':
					fixobj.lang.icon = '<div class="cl-fixnav-icon-img"></div>';
					fixobj.lang.icon_cls.push('circle');
					fixobj.lang.name = '';
					fixobj.lang.arrow = '';
					break;
				case '10':
					fixobj.lang.arrow = '';
					break;
				case '11':
					fixobj.lang.icon = '<div class="cl-fixnav-icon-img"></div>';
					fixobj.lang.name = '';
					fixobj.lang.arrow = '';
					break;
				default:
					break;
			}

			var checkInit = thisFixnav.children().length == 0 ? true : false;
			$.each(fixobj, function(fixnav_k, fixnav_o) {
				if(	(checkCtrlNavMode && thisHeader.closest(`[data-sample="fixnav-${(fixnav_k == 'lang') ? 'lang' : 'set'}"]`).length == 0)
				) {
					return;
				}

				var list_selector = `.cl-fixnav-list`;
				if(fixnav_k == 'lang' && thisOption.is('[data-layout-pattern-fixlang^="4"]')) {
					list_selector += '._bottom'
					thisHeader.find(list_selector).remove();
					thisHeader.find('.cl-nav-section.main > .container').append(thisFixnav.clone().addClass('_bottom').empty()[0].outerHTML);
				}

				var item_k = ($.inArray(fixnav_k, ['login','logout','mypage']) > -1) ? `loginout` : fixnav_k;
				var item_selector = `${list_selector} .cl-fixnav-item.${item_k}`;
				var item_mselector = `${list_selector} .cl-fixnav-item.m-${item_k}`;
				var target_selector = (item_k !== fixnav_k) ? `${item_selector} .${fixnav_k}` : item_selector;
				if(thisHeader.find(item_selector).length == 0) {
					thisHeader.find(list_selector).append(sample_fixnav[item_k]);
				} else if(item_k == fixnav_k || fixnav_k == 'login') {
					thisHeader.find(item_selector).next(item_mselector).remove();
					thisHeader.find(item_selector).replaceWith(sample_fixnav[item_k]);
				}

				thisHeader.find(`${target_selector} .cl-fixnav-name`).html(fixnav_o.name ?? '');
				thisHeader.find(`${target_selector} .cl-fixnav-icon`).html(fixnav_o.icon ?? '').removeClass('circle');
				if(getOrDefault(fixnav_o,'icon_cls',[]).length > 0) thisHeader.find(`${target_selector} .cl-fixnav-icon`).addClass(fixnav_o.icon_cls.join(' '));

				if(fixnav_k == 'lang') {
					thisHeader.find(item_selector).attr('data-lang',slangCode);
					thisHeader.find(item_selector).find('.cl-fixsubnav-wrap').remove();
					thisHeader.find(`${target_selector} .cl-fixnav-arrow`).html(fixnav_o.arrow ?? '');
				}

				if(getOrDefault(fixnav_o,'list','') != '') {
					thisHeader.find(item_selector).find(`.${$(fixnav_o.list).attr('class').replace(/ /g,'.')}`).remove();
					thisHeader.find(item_selector).append(fixnav_o.list);
				}
			});

			if(thisHeader.find('.cl-nav-section.mega .cl-mega-fixnav').length > 0) {
				thisHeader.find('.cl-nav-section.mega .cl-mega-fixnav').html(thisFixnav.html());
			}

			$.clnav.setFixnavUMlist(thisFixnav.find('.cl-fixnav-item.loginout'));
			$.clnav.setFixnavShopping(thisHeader);
			$.clnav.showHideFixnavItem(thisHeader);
		},
		getFixnavLangList: function(slang) {
			// console.log(`[clnav_step_2_1 /4] ___$.clnav.getFixnavLangList(slang)`);

			let str = '';
			$.each(slang.lists, function(i,o) {
				let slang_name = o.name;
				if(o.code == 'id') slang_name = slang_name.split(' ')[1];
				str += `<li class="cl-fixsubnav-item ${(o.code == slang.select_code) ? 'active' : ''}"><a href="#" data-code="${o.code}"><span class="cl-fixsubnav-name">${slang_name}</span></a></li>`;
			});

			return (str == '') ? '' : `
				<div class="cl-fixsubnav-wrap dropdown-menu">
					<ul class="cl-fixsubnav-list">
						${str}
					</ul>
				</div>
			`;
		},
		setFixnavUMlist: function(thisFixnavUM) {
			// console.log(`[clnav_step_2_2 /4] ___$.clnav.setFixnavUMlist(thisFixnavUM)`);
			var sample_str = `
				<div class="cl-fixsubnav-wrap dropdown-menu">
					<ul class="cl-fixsubnav-list">
						<li class="cl-fixsubnav-item"><a class="dashboard" href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.dashboard']}</span></a></li>
						<li class="cl-fixsubnav-item"><a class="member" href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.manage']}</span></a></li>
						<li class="cl-fixsubnav-item"><a class="logout" href="#"><span class="cl-fixsubnav-name">${$.lang[LANG]['manager.site-um.logout']}</span></a></li>
					</ul>
				</div>
			`;

			var _s = $.clnav.s;
			var check_login = getOrDefault(_s.mem,'check_login',false);

			thisFixnavUM.find('.cl-fixsubnav-wrap').remove();

			if(_s.checkRender 
				|| $.clnav.s.checkSite && !check_login
			) {
				thisFixnavUM.find('.mypage, .logout').hide();
				return;
			} else {
				thisFixnavUM.find('.login').hide();
				thisFixnavUM.find(`.${_s.checkModooHeader ? 'logout' : 'mypage'}`).show();

				if(_s.checkModooHeader) return;
				if(_s.checkConfig) {
					thisFixnavUM.append(sample_str).addClass('dropdown _sample');
					return;
				}
			}

			var check_admin = getOrDefault(_s.mem,'check_adm',false);
			var check_uadmin = getOrDefault(_s.mem,'check_uadm',false);
			var check_groot = getOrDefault(_s.mem,'check_groot',false);
			var check_id_type = getOrDefault(_s.mem,'id_type','');
			var login_id = getOrDefault(_s.mem,'id','');
			var login_nick = getOrDefault(_s.mem,'nick',login_id);
			var login_profile = getOrDefault(_s.mem,'profile','//storage.googleapis.com/i.addblock.net/defaultImg.png');

			var tmp_page = (_s.checkConfig) ? PAGE : property.PAGE;
			var tmp_hostary = window.location.hostname.split('.');
			var isCoKr = tmp_hostary[2] == 'co' && tmp_hostary[3] == 'kr';
			var checkDomain = (tmp_hostary[1] != 'creatorlink' && tmp_hostary[1] != 'addblock') ? true : false;
			var checkPort = (location.port) ? `:${location.port}` : '';
			var host = (!checkDomain) ? (!isCoKr ? `${tmp_hostary[1]}.${tmp_hostary[2]}` : 'creatorlink.co.kr') : 'creatorlink.net';
			var host_url = (_s.checkGabia) ? '//creatorlink-gabia.com' : `//${host+checkPort}`;
			var check_settings = {myorder: false, mywish: false, mycoupon: false, mypoint: false};

			if(_s.checkSite && _s.checkSM && !check_admin) {
				check_settings.myorder = true;
				if(LANG=='ko' && getOrDefault(_s.settings,'product_wishlist_btn','') == 'Y') check_settings.mywish = true;
				if(LANG=='ko' && getOrDefault(property.POINGSETTINGS,'point_use','') == 'Y') check_settings.mypoint = true;
				if(getOrDefault(property.SMSETTINGS,'coupon_use_yn','') == 'Y') check_settings.mycoupon = true;
			}

			var str = '';
			var um_list = {
				dashboard: {
					onoff: (check_admin || check_uadmin) ? true : false,
					label: $.lang[LANG]['manager.site-um.dashboard'],
					url: (check_uadmin) ? '/_admin/dashboard' : ((check_admin && checkDomain) ? 'javascript:;' : host_url + '/dashboard'),
					blank: true,
				},
				manage: {
					onoff: check_admin,
					label: $.lang[LANG]['manager.site-um.manage'],
					url: `${host_url}/manager/member`,
					blank: true,
				},
				mygabia: {
					onoff: (_s.checkGabia && (check_admin || (check_uadmin && check_groot))) ? true : false,
					label: $.lang[LANG]['manager.site-um.mypage.gabia'],
					url: 'https://www.gabia.com/mygabia/service',
					blank: true,
				},
				myorder: {
					active: tmp_page == '_mypage' ? true : false,
					onoff: check_settings.myorder,
					label: $.lang[LANG]['manager.site-um.mypage.orderlist'],
					url: '/_mypage',
				},
				mywish: {
					active: tmp_page == '_wishlist' ? true : false,
					onoff: check_settings.mywish,
					label: $.lang[LANG]['manager.site-um.mypage.wishlistbtn'],
					url: '/_wishlist',
				},
				mycoupon: {
					active: tmp_page == '_coupon' ? true : false,
					onoff: check_settings.mycoupon,
					label: $.lang[LANG]['manager.site-um.mypage.coupon'],
					url: '/_coupon',
				},
				mypoint: {
					active: tmp_page == '_point' ? true : false,
					onoff: check_settings.mypoint,
					label: $.lang[LANG]['manager.site-um.mypage.point'],
					url: '/_point',
				},
				mypost: {
					active: tmp_page == '_mypost' ? true : false,
					onoff: !(check_admin || check_uadmin),
					label: $.lang[LANG]['manager.site-um.mypage.post'],
					url: '/_mypost',
				},
				myinfo: {
					active: tmp_page == '_myinfo' ? true : false,
					onoff: !check_admin,
					label: _s.checkSM && !check_uadmin ? $.lang[LANG]['manager.site-um.mypage.new'] : $.lang[LANG]['manager.site-um.mypage'],
					attr: tmp_page == '_myinfo' ? '' : ` onclick="myinfoChangeBtn(this)" id="myinfo-change-btn" data-sid="${_s.sid}"`,
				},
				logout: {
					onoff: check_login,
					label: $.lang[LANG]['manager.site-um.logout'],
				}
			};

			$.each(um_list, function(k,o) {
				if(o.onoff === false
					|| (login_id == 'naverpaytest' && k.match(/^my/) !== null)
				) return;

				var tmp_attr = getOrDefault(o,'attr','');
				if(getOrDefault(o,'blank',false)) tmp_attr += ' target="_blank"';

				str += `<li class="cl-fixsubnav-item ${getOrDefault(o,'active',false) ? 'active' : ''}">
							<a class="${k}" href="${getOrDefault(o,'url','javascript:;')}" ${tmp_attr}><span class="cl-fixsubnav-name">${o.label || k}</span></a>
						</li>
				`;
			});

			thisFixnavUM.append(`
				<div class="cl-fixsubnav-wrap dropdown-menu">
					<ul class="cl-fixsubnav-list">
						${str}
					</ul>
				</div>
			`).addClass('dropdown');
		},
		setFixnavShopping: function(thisHeader) {
			// console.log(`[clnav_step_2_3 /4] ___$.clnav.setFixnavShopping(thisHeader)`);
			if(thisHeader.length == 0) return;

			$.clnav.s.scart = (PAGE_MODE == 'c') ? 0 : property.CART;

			var _s = $.clnav.s;
			var _d = $.clnav.d;
			var _el = $.clnav.el;

			if(_s.checkSM) {
				var cart_url = (_s.checkSite) ? '/_cart' : 'javascript:;';
				var cart_active = (_s.checkSite && _s.scart) ? _s.scart : 0;
				if(_d.isElViewer) cart_active = 5;
				_el.fix.find('.cl-fixnav-cart-active').attr('data-cart-active',cart_active).closest('a').attr('href',cart_url);
			} else {
				_el.fix.find('.cl-fixnav-item.cart').remove();
			}
		},
		showHideFixnavItem: function(thisHeader) {
			// console.log(`[clnav_step_2_4 /4] ___$.clnav.setFixnavUMlist(thisHeader)`);
			const sidemobile = $('.clnav-sidemobile');

			if(thisHeader.length == 0 || thisHeader.find('.cl-fixnav-item').length == 0) {
				sidemobile.find('.section-area.user > div').addClass('hide');
				return;
			}

			var fix_off = (thisHeader.find('.cl-nav-option').attr('data-fixnav-off') || '').split(',').filter(function(k) {
				return k && k !== 'toggle';
			});
			thisHeader.find('.cl-fixnav-item').removeClass('hide');
			sidemobile.find('.cl-fixnav-item, .clnav-mobile-btn, .section-area.user > div').removeClass('hide');

			$.each(fix_off, function(i,k) {
				if(!k) return;

				switch(k) {
					case 'um':
						thisHeader.find(`.cl-fixnav-item.loginout`).addClass('hide');
						sidemobile.find(`.section-area.user > div`).addClass('hide');
						break;

					default:
						thisHeader.find(`.cl-fixnav-item.${k}, .cl-fixnav-item.m-${k}`).addClass('hide');
						sidemobile.find(`.cl-fixnav-item.${k}, .cl-fixnav-item.m-${k}, .clnav-mobile-btn.${k}`).addClass('hide');
						break;
				}
			});
			if(!$.clnav.checkFixnavStatue(thisHeader,'lang','on')) {
				thisHeader.find('.cl-fixnav-item.lang, .cl-fixnav-item.m-lang').addClass('hide');
				sidemobile.find('.cl-fixnav-item.lang, .cl-fixnav-item.m-lang, .clnav-mobile-btn.lang').addClass('hide');
			}


			thisHeader.find('.cl-fixnav-list').each(function() {
				if($(this).find('.cl-fixnav-item:not(.hide)').length > 0) $(this).removeClass('empty');
				else $(this).addClass('empty');
			});

			thisHeader.find('.cl-mega-fixnav').html(thisHeader.find('.cl-fixnav-list').html());
		},
		setSidenavListPosition: function($dropdownTarget,onoff) {
			// console.log(`___$.clnav.setSidenavListPosition($dropdownTarget,onoff ${onoff})`);
			var dropdown_selector = '.dropdown-menu';
			if($('body').is('[data-bcmodal-preview="clnavsub"]')) {
				onoff = true;
				dropdown_selector = '._bcmodalPreviewTarget';
			}

			var $ddMenu = $dropdownTarget.find(dropdown_selector);
			if(!$ddMenu.length) return;

			var rect = $dropdownTarget[0].getBoundingClientRect();
			requestAnimationFrame(() => {
				if (onoff) {
					$ddMenu[0].style.setProperty('--sidenav-dropdown-t', `${rect.top}px`);
				} else {
					$ddMenu[0].style.removeProperty('--sidenav-dropdown-t');
				}
			});
		},
		setOverlap: function(overlap_onoff) {
			var _s = $.clnav.s;
			var _d = $.clnav.d;
			var _el = $.clnav.el;

			var onoff = (typeof overlap_onoff == 'boolean') ? overlap_onoff : $.clnav.checkOverlapUsed(false);
			// console.log(`[clnav_step_4 /4] ___$.clnav.setOverlap(${overlap_onoff})`,onoff);

			if(_el.header.is('[data-layout="topnav"], [data-layout="meganav"]')) {
				if(_s.checkModooHeader) {
					onoff = _el.header.find('.cl-nav-item').eq(0).hasClass('active');
					if(typeof currentIndex != 'undefined' && currentIndex == 1) onoff = true;
					if(_s.modoo.displaytype == 'E' || _s.checkCLPage || _s.view != '') onoff = false;

					if(_s.checkConfig) HEADER = onoff;
					else property.HEADER = onoff;
				}

				$.clnav.setMode('overlap',onoff);
			}
		},
		setMode: function(mode,val) {
			// html/body/el class/attribute set
			if(typeof val == 'undefined') val = false;
			// console.log(`setMode(${mode},${val})`);
			var setCallback;
			var checkMenuconfigOpen = ($('html').is('.openElConfig') && $('#el-menuConfig').is('.open')) ? true : false;

			switch(mode) {
				case 'mega-open':
					if(val) $('body').attr('data-clnav-mega','open');
					else $('body').removeAttr('data-clnav-mega');

					// const mega = document.querySelector('.cl-nav .cl-nav-section.mega');
					// if(mega) {
					// 	mega.offsetHeight;
					// 	const fullHeight = mega.scrollHeight || window.innerHeight; 
					// 	setElementRootCss('.cl-nav .cl-nav-section.mega',{'--dropdown-maxh':`${fullHeight}px`});
					// }
					break;

				case 'sidemap-open':
				case 'sidemobile-open':
					// body[data-clnav-sidemap="open"]
					// body[data-clnav-sidemobile="open"]
					var attr_key = mode.replace(/-open$/,'');
					if(val) {
						$('html').attr(`data-clnav-${attr_key}`,'open');
					}
					else {
						$('html').removeAttr(`data-clnav-${attr_key}`);
						$('.clnav-sidemobile .clnav-psearch[data-style="inline"] .clnav-psearch-error').empty(0);
					}
					break;

				case 'overlap':
				case 'sticky':
				case 'overlap,sticky':
					var checkInit = (mode == 'overlap,sticky') ? true : false;
					if(/overlap/.test(mode)) {
						var overlap_val = checkInit ? $.clnav.s.overlap : val;

						$('body')
							.toggleClass('clnav-overlap-ON', overlap_val)
							.toggleClass('clnav-overlap-OFF', !overlap_val);
						if($.clnav.s.checkModooHeader) $('.el-menu').toggleClass('home', !overlap_val);

						const $header = $('.cl-nav').first();
						if(!checkInit && $header.length) {
							$.clnav.setTopMobile($header);
						}
					}

					if(/sticky/.test(mode)) {
						var sticky_val = checkInit ? !$('.cl-nav .cl-nav-option').is('[data-sticky="false"]') : val;
						$('body').toggleClass('clnav-sticky-ON', sticky_val).toggleClass('clnav-sticky-OFF', !sticky_val);
						if(sticky_val) $('.cl-nav .cl-nav-option').removeAttr('data-sticky');
						else $('.cl-nav .cl-nav-option').attr('data-sticky','false');
					}

					var nowstate = $.clnav.checkNowState(true);
					refreshMobileSetIconWhiteState($('.cl-nav').first());
					
					if(checkInit ||
						(/sticky/.test(mode) && checkMenuconfigOpen)
					) {
						setCallback = function() {
							setTimeout(function() {
								$.clnav.setRootcss();
							}, 300);
						};
					}
					break;

				default:
					break;
			}

			if(typeof setCallback == 'function') setCallback();
		},
		setPreview: function(ctrlSection,isOpen) {
			// console.log(`setPreview(${ctrlSection},${isOpen})`);
			let preview = {check:false, mode:'', selector:''};
			const $menuCtrlModal = $('#el-menuConfig');
			const $sectionEL = $menuCtrlModal.find(`.section[data-section="${ctrlSection}"]`);

			$menuCtrlModal.find('.scroll_info').remove();

			if(	($('.cl-nav').is('[data-behavior^="dropdown"]') && $.inArray(ctrlSection, ['nav-sub']) > -1) ||
				($('.cl-nav').is('[data-layout="meganav"]') && $.inArray(ctrlSection, ['nav-sub','nav-mega']) > -1) ||
				($('body').is('[data-clnav-layout="meganav"][data-clnav-toggle="overflowON"]') && ctrlSection == 'nav-main')
			) {
				let hasSubDropdown = ($('.cl-nav .cl-nav-item.dropdown').length > 0) ? true : false;
				if($('.cl-nav').is('[data-layout="meganav"][data-behavior^="toggle"]') ||
					($('body').is('[data-clnav-layout="meganav"][data-clnav-toggle="overflowON"]') && ctrlSection == 'nav-main')
				) {
					hasSubDropdown = true;
				}

				if(hasSubDropdown) {
					preview = {check:true, mode:'clnavsub', selector:'.cl-subnav-wrap'};
				}
			}

			if( $.inArray(ctrlSection, ['nav-fix']) > -1
			) {
				let hasFixDropdown = ($('.cl-nav .cl-fixnav-item.dropdown').length > 0) ? true : false;
				if(hasFixDropdown) {
					preview = {check:true, mode:'clnavfix', selector:'.cl-nav-section.main .cl-fixnav-item:not(.hide) .cl-fixsubnav-wrap'};
				}

				$('.cl-nav .cl-fixnav-item.cart .cl-fixnav-cart-active').attr('data-cart-active', isOpen ? 5 : 0);
			}

			var isChange = true;
			if(isOpen && preview.check) {
				$('body').attr('data-bcmodal-preview',preview.mode);
				if($(`.cl-nav ${preview.selector}._bcmodalPreviewTarget`).length === 0) {
					$('.cl-nav ._bcmodalPreviewTarget').removeClass('_bcmodalPreviewTarget');
					$(`.cl-nav ${preview.selector}`).eq(0).addClass('_bcmodalPreviewTarget');
				}
			} else if($('._bcmodalPreviewTarget').length > 0) {
				$('body').removeAttr('data-bcmodal-preview');
				$('.cl-nav ._bcmodalPreviewTarget').removeClass('_bcmodalPreviewTarget');
			} else {
				isChange = false;
			}

			if(isChange) {
				if($.clnav.checkLayout('sidenav')) {
					$.clnav.setSidenavListPosition($('.cl-nav .cl-nav-item.dropdown'),preview.check);
				}

				$.clnav.setRootcss();

				if($sectionEL?.[0]) {
					setTimeout(function() {
						$sectionEL[0].scrollIntoView({
							behavior: 'smooth',
							block: 'nearest'
						});
					}, 300);
				}
			}
		},
		moveScroll: function(mode) {
			let move = false;
			let move_top = 0;
			switch(mode) {
				case 'default':
					if(0 < window.scrollY) move = true;
					break;
				case 'overlap':
					const overlap_onoff = $.clnav.checkOverlapUsed(false);
					if(overlap_onoff) {
						if(0 < window.scrollY) move = true;
					}
					break;
				case 'sticky':
					const sticky_onoff = $.clnav.checkStickyUsed();
					if(sticky_onoff) {
						if($.clnav.checkStickyY() >= window.scrollY) {
							move = true;
							move_top = $.clnav.checkStickyY() + 300;
						}
					}
					break;

				default:
					break;
			}

			if(move) {
				window.scrollTo({
					top: move_top,
					behavior: 'smooth'
				});
			}
		},
		toggleFixnavSearch: function(targetBtn,openclose) {
			if (targetBtn instanceof jQuery) targetBtn = targetBtn[0];
			const searchBtns = $('.cl-fixnav-item.search, .clnav-mobile-search');
			if(openclose) {
				$('html').attr('data-clnav-psearch','open');
				searchBtns.addClass('open');
			} else {
				$('html').removeAttr('data-clnav-psearch');
				searchBtns.removeClass('open');
			}

			const psearchInput = $('.clnav-psearch[data-style="default"] .clnav-psearch-input').first();
			psearchInput.focus();
		},
	}

	const getSidemobileDropdownPanel = function($dropdown) {
		if($dropdown.is('.cl-nav-item')) return $dropdown.children('.cl-subnav-wrap');
		return $();
	};

	const clearSidemobileDropdownPanelStyle = function($panel) {
		$panel.css({
			display: '',
			height: '',
			overflow: '',
			paddingTop: '',
			paddingBottom: '',
			marginTop: '',
			marginBottom: ''
		});
	};

	const setSidemobileDropdownOpen = function($dropdown, open) {
		$dropdown.each(function() {
			const $item = $(this);
			const isStateChanging = open ? !$item.hasClass('open') : $item.is('.open, .closing');
			if(!isStateChanging) return;

			const $panel = getSidemobileDropdownPanel($item);

			if($panel.length === 0) {
				$item.toggleClass('open', open);
				return;
			}

			$panel.stop(true, true);

			if(open) {
				$item.removeClass('open closing');
				$item[0].offsetWidth;
				requestAnimationFrame(function() {
					requestAnimationFrame(function() {
						$item.addClass('open');
					});
				});
				$panel.hide().slideDown(220, function() {
					clearSidemobileDropdownPanelStyle($(this));
				});
			} else {
				$item.addClass('closing');
				$item[0].offsetWidth;
				requestAnimationFrame(function() {
					$item.removeClass('open');
				});
				$panel.slideUp(220, function() {
					$item.removeClass('closing');
					clearSidemobileDropdownPanelStyle($(this));
				});
			}
		});
	};

	$(document).on('click', `
		.clnav-basemobile .cl-nav-item > a,
		.clnav-basemobile .cl-subnav-item > a,
		.clnav-topmobile .clnav-topmobile-item > a,
		.clnav-sidemobile .cl-nav-item > a,
		.clnav-sidemobile .cl-subnav-item > a,
		.clnav-sidemap .cl-nav-item > a,
		.clnav-sidemap .cl-subnav-item > a,
		.cl-nav .cl-nav-item > a,
		.cl-nav .cl-subnav-item > a,
		.cl-nav .cl-mega-row > a
	`, function(e) {
		if( $(this).closest('.cl-nav').hasClass('cl-sample')
			|| $(this).is('[href*=#][attr-link]') /* [Input URL link] Click ==> link-type: link-out*/
			|| $(this).is('[data-user-link]') /* [Menu link] Click ==> link-type: link-menu or link-inner*/
			|| $(this).is('[attr-bookmark]') /* [Block Bookmark link] Click ==> link-type: link-bookmark*/
			|| $(this).is('[attr-flink]') /* [File link] Click ==> link-type: link-file*/
		) {
			return false;
		}

		e.preventDefault();
		e.stopPropagation();

		$.each($.cookie(), function(i,v) {
			if(i.indexOf('gallery-category-') > -1) {
				var gallery_seq = i.replace('gallery-category-','');
				var gcate_home = (typeof $.cookie('gallery-catehome-' + gallery_seq) == 'undefined') ? '' : $.cookie('gallery-catehome-' + gallery_seq);
				$.cookie(i, gcate_home, { path : '/', expires: 12 * 60 * 60 * 1000 });
			}
			if(i.indexOf('gallery-page-') > -1) $.cookie(i, 1, { path : '/', expires: 12 * 60 * 60 * 1000 });
			if(i.indexOf('loadmore-') > -1) $.cookie(i, 1, { path : '/', expires: 0 });
		});
		
		$.removeCookie('gallery', { path: '/' });
		$.removeCookie('gallery-item', { path : '/' });
		$.removeCookie('forum', { path : '/' });
		$.removeCookie('forum-item', { path : '/' });

		var checkSidemobile = ($(this).closest('.clnav-sidemobile').length > 0) ? true : false;
		var checkSidemap = ($(this).closest('.clnav-sidemap').length > 0) ? true : false;
		var checkConfig = $.clnav.s.checkConfig;
		var checkRender = $.clnav.s.checkRender;
		var checkSite = $.clnav.s.checkSite;
		var checkONE = isClnavOnePage();
		var checkClpage = (window.location.pathname.charAt(1) == '_' && window.location.pathname.match(/^\/\_lang\//gi) === null) ? true : false;
		var configBase = '/' + ((typeof CONFIG_URL != 'undefined' && CONFIG_URL) ? CONFIG_URL : '') + 'config';
		var onepageBase = checkConfig ? configBase : (checkRender ? '/render/' : '/');
		var onepageBaseWithoutSlash = checkConfig ? configBase : (checkRender ? '/render' : '/');

		const menulist = (checkConfig) ? MENULINK : property.MENULINK;

		const blank = (['_blank', 'blank'].includes(this.getAttribute('target'))) ? true : false;
		const href = this.getAttribute('href');

		const invalidHrefList = ['javascript:;', 'javascript:void(0)', '#'];
		if (invalidHrefList.includes(href)) return false;
		if (checkSidemap && $(e.target).closest('.cl-nav-caret').length > 0) return false;

		let key = null;
		let scrollTargets = [];

		if (blank) {
			const newWin = window.open('about:blank');
			if (newWin) {
				newWin.location.href = href;
			} else {
				alert('팝업 차단이 되어 새 창을 열 수 없습니다.');
			}
			return false;
		}

		if (/^(mailto:|tel:|sms:|callto:|facetime:|skype:|sip:)/i.test(href)) {
			window.location.href = href;
			return false;
		}
		else if (/^https?:\/\//i.test(href)) {
			window.location.href = href;
			return false;
		}
		else if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\/:?#]|$)/i.test(href)) {
			window.location.href = `https://${href}`;
			return false;
		}
		else if (!checkConfig
			&& typeof window.moveRenderMenuLinkByClick == 'function'
			&& window.moveRenderMenuLinkByClick(this)
		) {
			e.stopImmediatePropagation();
			if(checkSidemobile) $.clnav.setMode('sidemobile-open',false);
			if(checkSidemap) $.clnav.setMode('sidemap-open',false);
			return false;
		}
		else if (/^#.+$/.test(href)) {
			key = href.slice(1);
			const $pageTarget = getClnavOnepagePageBlock(key);
			if($pageTarget.length > 0) {
				scrollTargets.push($pageTarget.first());
				if(checkONE) history.pushState('', '', `${onepageBase}${href}`);
			}
			else {
				if(checkClpage) {
					window.location.href = `${onepageBase}${href}`;
					return false;
				}

				if(checkONE) {
					var historyTitle = checkConfig ? TITLE : property.TITLE;
					_this.history.pushState(null, historyTitle, onepageBaseWithoutSlash);
					history.pushState(null, historyTitle, `${onepageBase}${href}`);
				}
			}
		}
		else if (/^\//.test(href)) {
			var uri = (checkSite) ? href.replace('/render/','') : href;
			var checkHome = (['/render', '/'].includes(uri)) ? true : false;
			if(checkHome) {
				uri = menulist[0];
				$('body,html').animate({scrollTop: 0}, 900,'easeInOutQuart');
			}

			if((href.match(/\@/g) === null && href.match(/\//g) === null)
				|| href.match(/\?clgc\=/g) !== null
			) {
				window.location.href = href;
				return false;
			}

			if(checkConfig) {
				window.location.href = href;
			} else {
				var url = new getLocation(href);
				golink(_this,url);
			}
		}
		// else if (/^@\d+$/.test(href)) {
		// 	key = href.slice(1);
		// 	scroll_selectors.push(`.element[data-id="${key}"]`);
		// }

		for (const target of scrollTargets) {
			if (target && target.length > 0) {
				if(checkConfig && $('html').hasClass('openElMenuConfig')) $.bcModal?.hide();
				goToElement(target);
				break;
			}
		}

		if(checkSidemobile) $.clnav.setMode('sidemobile-open',false);
		if(checkSidemap) $.clnav.setMode('sidemap-open',false);
	});

	$(document).on('click','.cl-nav-brand > a',function(e) {
		const onepage = isClnavOnePage();
		const viewpage = (typeof _this != 'undefined' && _this.b) ? _this.b.VIEW : ((typeof property != 'undefined') ? property?.VIEW ?? '' : VIEW ?? '');
		if(onepage && viewpage === '') {
			e.preventDefault();
			e.stopImmediatePropagation();

			goToElement('.el_0');
		} else {
			$.each($.cookie(), function(name) {
				if(name.indexOf('loadmore-') === 0) $.removeCookie(name, { path: '/' });
			});
			if(typeof clearGalleryReturnTarget == 'function') clearGalleryReturnTarget(true);
		}
	});
	const clickHeaderFixnav = (selector) => {
		const selectors = {
			cart: '.cl-fixnav-item.cart > a',
			login: '.cl-fixnav-item.loginout > .login',
			logout: '.cl-fixnav-item.loginout > .logout',
		};
		const $target = $(`header.cl-nav ${selectors[selector] || selector}`).first();
		if($target.length) {
			$target[0].click();
			return true;
		}
		if(selector === 'cart') {
			window.location.href = '/_cart';
			return true;
		}
		return false;
	};
	$(document).on('click','.cl-nav-toggle',function(e) {
		const $header = $(this).closest('header.cl-nav');
		const checkPc = $('body').outerWidth() > 767;
		const checkPcMegaToggle = checkPc &&
			$header.is('[data-layout="meganav"]') &&
			$header.is('[data-behavior="overflow-toggle"], [data-behavior="toggle-horizontal"], [data-behavior="toggle-vertical"]');

		if(checkPcMegaToggle) {
			if($('#el-menuConfig.open').length > 0 || !$.clnav.checkUsedArea('nav')) return;

			const onoff = !$('body').is('[data-clnav-mega="open"]');
			$.clnav.setMode('sidemobile-open',false);
			$.clnav.setMode('mega-open',onoff);
			return;
		}

		const onoff = !$('html').is('[data-clnav-sidemobile="open"]');
		$.clnav.setMode('mega-open',false);
		$.clnav.setMode('sidemobile-open',onoff);
	});
	$(document).on('click','.cl-nav .cl-nav-section.main .clnav-mobile-btn.dropdown',function(e) {
		if($(this).closest('.clnav-sidemobile').length > 0) return;

		const $clickDropdown = $(this);
		if($(e.target).closest('.cl-fixsubnav-wrap').length > 0) {
			if(e.target === $clickDropdown.children('.cl-fixsubnav-wrap').first()[0] || $(e.target).closest('.clnav-mobile-btn.close').length > 0) {
				e.preventDefault();
				e.stopPropagation();
				$clickDropdown.removeClass('open');
			}
			return;
		}

		e.preventDefault();
		e.stopPropagation();

		const isOpen = $clickDropdown.hasClass('open');
		$('.cl-nav .cl-nav-section.main .clnav-mobile-btn.dropdown.open').not($clickDropdown).removeClass('open');
		$clickDropdown.toggleClass('open', !isOpen);
	});
	$(document).on('click',function(e) {
		if($(e.target).closest('.cl-nav .cl-nav-section.main .clnav-mobile-btn.dropdown').length > 0) return;

		$('.cl-nav .cl-nav-section.main .clnav-mobile-btn.dropdown.open').each(function() {
			const $openDropdown = $(this);
			const $previewSection = $openDropdown.closest('.change-mobile-modal .preview-section');
			if($previewSection.length > 0 && $(e.target).closest($previewSection).length == 0) return;

			$openDropdown.removeClass('open');
		});
	});
	$(document).on('click','.clnav-sidemobile .clnav-mobile-tab', function(e) {
		e.preventDefault();
		e.stopImmediatePropagation();

		const $tab = $(this);
		const target = $tab.attr('data-tab-target');
		if(target === 'login') {
			clickHeaderFixnav('login');
			return;
		}

		const $section = $tab.closest('.clnav-sidemobile-body');

		$section.find('.clnav-mobile-tab').removeClass('active');
		$tab.addClass('active');

		$section.find('[data-tab-panel]').removeClass('active');
		$section.find(`[data-tab-panel="${target}"]`).addClass('active');
	});
	$(document).on('click',`
		.clnav-sidemobile[data-sidemobile="drawer1"] .clnav-mobile-btn.user .user-name-val,
		.clnav-sidemobile[data-sidemobile="drawer2"] .clnav-mobile-btn.user .user-name-val
	`, function(e) {
		e.preventDefault();
		e.stopImmediatePropagation();

		const $sideMobile = $(this).closest('.clnav-sidemobile');
		const sidemobileStyle = $sideMobile.attr('data-sidemobile');

		if(sidemobileStyle === 'drawer1') {
			const $mypageTab = $sideMobile.find('.clnav-mobile-tabs > .clnav-mobile-tab[data-tab-target="mypage"]').first();
			if($mypageTab.length) $mypageTab[0].click();
		}
		else if(sidemobileStyle === 'drawer2') {
			const $mypageLink = $sideMobile.find('.clnav-mobile-btn.mypage > a').first();
			if($mypageLink.length) $mypageLink[0].click();
		}
	});
	$(document).on('click',`.clnav-sidemobile .clnav-mobile-btn.dropdown, .clnav-sidemobile .cl-nav-item.dropdown > a[attr-folder="true"]`, function(e) {
		if($(e.target).closest('.cl-nav-depth').length > 0) return;

		const $clickDropdown = $(e.target).closest('.dropdown');
		const $clickSideMobile = $clickDropdown.closest('.clnav-sidemobile');

		const isOpen = $clickDropdown.hasClass('open');
		const isAccordion = $clickDropdown.is('[data-style="accordion"]');

		if(isAccordion) {
			setSidemobileDropdownOpen($clickSideMobile.find('.dropdown').filter('.cl-nav-item, .clnav-mobile-btn').not($clickDropdown), false);
		}
		setSidemobileDropdownOpen($clickDropdown, !isOpen);
	});
	$(document).on('click','.clnav-sidemobile .cl-nav-item.dropdown .cl-nav-depth', function(e) {
		if(e.target === null) return;

		e.preventDefault();
		e.stopImmediatePropagation();

		const $clickTarget = $(e.target);
		const $clickSideMobile = $clickTarget.closest('.clnav-sidemobile');

		const $clickDropdown = $clickTarget.closest('.cl-nav-item.dropdown');
		const isOpen = $clickDropdown.hasClass('open');
		const $dropdowns = $clickSideMobile.find('.dropdown').filter('.cl-nav-item, .clnav-mobile-btn');

		setSidemobileDropdownOpen($dropdowns.not($clickDropdown).filter('.open, .closing'), false);
		setSidemobileDropdownOpen($clickDropdown, !isOpen);
	});
	$(document).on('click','.clnav-sidemobile',function(e) {
		if(e.target === null) return;

		const $clickTarget = $(e.target);
		const $clickSideMobile = $clickTarget.closest('.clnav-sidemobile');

		let click_fn = '';
			if ($clickTarget.is('.clnav-sidemobile') &&
			!$clickTarget.is('[data-sidemobile^="fullscreen"]')
		) {
			click_fn = 'close';
		}
		else if ($clickTarget.closest('.clnav-mobile-btn').length) {
			const $clickBtn = $clickTarget.closest('.clnav-mobile-btn');
			if ($clickBtn.hasClass('close')) click_fn = 'close';
			else if ($clickBtn.hasClass('search')) click_fn = 'search';
			else if ($clickBtn.hasClass('cart')) click_fn = 'cart';
			else if ($clickBtn.hasClass('login')) click_fn = 'login';
			else if ($clickBtn.hasClass('logout')) click_fn = 'logout';
		}

		switch(click_fn) {
			case 'close':
				$.clnav.setMode('sidemobile-open',false);
				break;

			case 'search':
				break;

			case 'cart':
				if(/^\/_cart/.test(window.location.pathname)) {
					$.clnav.setMode('sidemobile-open',false);
				}
				else {
					clickHeaderFixnav('cart');
				}
				break;

			case 'login':
			case 'logout':
				clickHeaderFixnav(click_fn);
				break;

			default:
				break;
		}
	});

	// $(document).on('click','.clnav-sidemobile-backdrop',function(e) {
	// 	if(e.target === null) return;

	// 	if($.clnav.checkLayout('meganav')
	// 		&& $('body').outerWidth() > 767
	// 	) {
	// 		if($('body').is('[data-clnav-mega="open"]')) $.clnav.setMode('mega-open',false);
	// 	} else {
	// 		if($('html').is('[data-clnav-sidemobile="open"]')) $.clnav.setMode('sidemobile-open',false);
	// 	}
	// });
	/*
	$(document).on('click','.cl-nav-toggle, .clnav-sidemobile-close',function(e) {
		if(e.target === null) return;

		if($('body').outerWidth() > 767
			&& $(this).closest('header.cl-nav').is('[data-layout="meganav"]')
		) {
			// mega open
			if($(this).is('.cl-nav-toggle') 
				&& ($('#el-menuConfig.open').length > 0 || !$.clnav.checkUsedArea('nav')) 
			) {
				return;
			}

			var onoff = ($(this).is('.cl-nav-toggle') && !$('body').is('[data-clnav-mega="open"]')) ? true : false;
			$.clnav.setMode('mega-open',onoff);

		} else {
			// sidemobile open
			var onoff = ($('html').is('[data-clnav-sidemobile="open"]')) ? false : true;
			$.clnav.setMode('sidemobile-open',onoff);
		}
	});

	$(document).on('click','.clnav-sidemobile .section-area.user',function(e) {	
		if(e.target.classList.contains('user-menu')) {
			$(this).find('.profile').removeClass('open');
		}

		if(e.target.classList.contains('user-profile') || e.target.classList.contains('user-nick')) {
			if($(this).find('.profile').hasClass('open')) return;
			$(this).find('.profile').addClass('open');
		}
	});
	$(document).on('click','.clnav-sidemobile .clnav-section.bottom .cl-fixnav-item.dropdown.m-lang',function(e) {
		if(e.target.classList.contains('cl-fixsubnav-wrap') && e.target.classList.contains('dropdown-menu')) {
			$(this).removeClass('open');
		}

		if(this === e.target) {
			if($(this).hasClass('open')) return;
			$(this).addClass('open');
		}
	});
	*/

	$(document).on('mouseenter','.cl-nav .cl-nav-item, .cl-nav .cl-mega-col', function(e) {
		const checkSample = $(this).closest('.navstyle-sample-item').length > 0 ? true : false;
		const $this = $(this);
		const $thisNav = (checkSample) ? $this.find('.navstyle-sample') : $this.closest('.cl-nav');
		if($thisNav.is('[data-layout="meganav"]')) {
			const index = $this.index();
			$thisNav.find('.cl-nav-list').each(function() {
				$(this).find('.cl-nav-item').eq(index).addClass('hover').siblings().removeClass('hover');
			});
		}

		$.clnav.showHideNavStyle(this, e, 'enter');
	});
	$(document).on('mouseleave','.cl-nav .cl-nav-item, .cl-nav .cl-mega-col', function(e) {
		$.clnav.showHideNavStyle(this, e, 'leave');
	});
	$(document).on('mouseleave','.navstyle-sample-item, .cl-nav .cl-nav-list, .cl-nav .cl-mega-nav', function(e) {
		const checkSample = $(this).closest('.navstyle-sample-item').length > 0 ? true : false;
		const $this = $(this);
		const $thisNav = (checkSample) ? $this.find('.navstyle-sample') : $this.closest('.cl-nav');
		$thisNav.removeAttr('data-nav-style-focus');

		$this.find('.cl-nav-item, .cl-mega-row').removeClass('hover last-hover');
	});

	$(document).on('mouseenter','.cl-nav[data-behavior^="dropdown"] .cl-nav-item.dropdown',function(e) {
		if($('body').is('[data-bcmodal-preview="clnavsub"]') 
			&& $(this).closest('.cl-nav').find('.cl-nav-list ._bcmodalPreviewTarget').length > 0
		) {
			$(this).closest('.cl-nav').find('.cl-nav-list ._bcmodalPreviewTarget').removeClass('_bcmodalPreviewTarget');
			$(this).find('.cl-subnav-wrap').addClass('_bcmodalPreviewTarget');
		}
		if($(this).closest('.cl-nav').is('[data-layout="sidenav"][data-behavior="dropdown-right"]')) {
			$.clnav.setSidenavListPosition($(this),true);
		}
	});
	$(document).on('mousemove','.cl-nav[data-behavior^="dropdown"] .cl-nav-item.dropdown',function(e) {
		if($(this).closest('.cl-nav').is('[data-layout="sidenav"][data-behavior="dropdown-right"]')) {
			$.clnav.setSidenavListPosition($(this),true);
		}
	});
	$(document).on('mouseleave','.cl-nav[data-behavior^="dropdown"] .cl-nav-item.dropdown',function(e) {
		if($(this).closest('.cl-nav').is('[data-layout="sidenav"][data-behavior="dropdown-right"]')) {
			$.clnav.setSidenavListPosition($(this),false);
		}
	});
	$(document).on('mouseenter','.cl-nav .cl-fixnav-item.dropdown',function(e) {
		if($('body').is('[data-bcmodal-preview="clnavfix"]') 
			&& $(this).closest('.cl-nav').find('.cl-fixnav-list ._bcmodalPreviewTarget').length > 0
		) {
			$(this).closest('.cl-nav').find('.cl-fixnav-list ._bcmodalPreviewTarget').removeClass('_bcmodalPreviewTarget');
			$(this).find('.cl-fixsubnav-wrap').addClass('_bcmodalPreviewTarget');
		}
	});

	$(document).on('click','.cl-fixnav-item.lang.dropdown .cl-fixsubnav-item a, .clnav-mobile-lang.dropdown .cl-fixsubnav-item a, .clnav-mobile-btn.lang.dropdown .cl-fixsubnav-item a', function(e) {
		if($(this).closest('.cl-sample').length > 0) return false;
		var slang_code = $(this).attr('data-code');
		var tmp_mode = undefined;

		if($.clnav.s.checkConfig) {
			tmp_mode = MODE;
		} else {
			if(LANGLINK) return;
		}

		e.preventDefault();
		changeLanguage(slang_code, tmp_mode);
	});

	$(document).on('click','.cl-fixnav-item.loginout a, .clnav-mobile-btn.login',function(e) {
		if($.clnav.s.checkConfig || $.clnav.s.checkRender) {
			e.preventDefault();
			var msg = $.lang[LANG][`menu.loginout.no-support.${($.clnav.s.checkConfig) ? 'config' : 'render'}`];
			$(this).showModalFlat($.lang[LANG]['config.information'], msg, true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70');
			return false;
		}

		if($(this).is('.clnav-mobile-btn.login') && $(this).closest('.clnav-sidemobile').length === 0) {
			e.preventDefault();
			if(!clickHeaderFixnav('login')) {
				window.location.href = (location.port) ? '/_login' : `https://${location.host}/_login`;
			}
		}
	});

	$(document).on('click','.cl-fixnav-item.cart, .clnav-mobile-btn.cart',function(e) {
		if($(this).closest('.change-mobile-modal .preview-section').length > 0) {
			e.preventDefault();
			e.stopImmediatePropagation();
			return false;
		}

		if($.clnav.s.checkConfig || $.clnav.s.checkRender) {
			e.preventDefault();
			var msg = $.lang[LANG][`menu.cart.no-support.${($.clnav.s.checkConfig) ? 'config' : 'render'}`];
			$(this).showModalFlat($.lang[LANG]['config.information'], msg, true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70');
			return false;
		}

		if($(this).is('.clnav-mobile-btn.cart') && $(this).closest('.clnav-sidemobile').length === 0) {
			clickHeaderFixnav('cart');
		}
	});

	
	var showPsearchNoSupport = function($target, callback) {
		var mode = $.clnav.s.checkConfig ? 'config' : ($.clnav.s.checkRender ? 'render' : '');
		if(!mode) return false;

		var msg = $.lang[LANG][`psearch.no-support.${mode}`];
		$target.showModalFlat($.lang[LANG]['config.information'], msg, true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70', '', '', '', callback);
		return true;
	};

	$(document).on('click','.cl-fixnav-item.search, .clnav-mobile-btn.search',function(e) {
		if($(this).find('.clnav-psearch[data-style="inline"]').length > 0) return;
		if($(this).closest('.change-mobile-modal .preview-section').length > 0) {
			e.preventDefault();
			e.stopImmediatePropagation();
			return false;
		}
		if(showPsearchNoSupport($(this))) {
			e.preventDefault();
			return false;
		}
		$.clnav.toggleFixnavSearch($(this),true);
	});
	$(document).on('click','.clnav-psearch',function(e) {
		if(e.target === null) return;

		if(e.target.classList.contains('clnav-psearch-btn')) {
			const psearchBtn = $(e.target);
			if(psearchBtn.hasClass('clicked')) return;

			psearchBtn.addClass('clicked');
			const psearchInput = $(e.target).closest('.input-group').find('.clnav-psearch-input');
			const psearchError = $(e.target).closest('.clnav-psearch-body').find('.clnav-psearch-error');

			if(showPsearchNoSupport($(this), function() { psearchBtn.removeClass('clicked'); })) {
				e.preventDefault();
				return false;
			} else {
				var psearch_regexp = new RegExp('^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣\\?\\@\\!\\- ]*$');
				var psearch_stx = (psearchInput?.val() ?? '').trim();
				var psearch_error = '';
				if(psearch_stx.length == 0) psearch_error = $.lang[LANG]['psearch.input.empty'];
				else if(!psearch_regexp.test(psearch_stx)) psearch_error = $.lang[LANG]['psearch.input.regexp'];

				psearchBtn.removeClass('clicked');
				if(psearch_error != '') {
					psearchError.html(`<i class="cl-icon alert02"></i> ${psearch_error}`);
					psearchInput.focus();
					return false;
				} else {
					psearchError.empty();

					if($.clnav.s.settings.vpMode_onoff ?? false) {
						var viewportMode = $.clnav.s.settings.viewportMode;
						var vpmode = (typeof $('.mobilepc_ch').attr('data-desktop-option') != 'undefined') ? $('.mobilepc_ch').attr('data-desktop-option') : viewportMode;
						$.cookie('desktop-option',vpmode, { path: '/' });
					}

					var url = $.clnav.s.checkSite ? '' : '/render';
					var href = url + '/psearch/num/1/stx/' + encodeURIComponent(psearch_stx);
					location.href = href;
				}

			}
		} else if(e.target.classList.contains('clnav-psearch-input')) {
			// console.log('input click');
		} else {
			$.clnav.toggleFixnavSearch($('.cl-nav .cl-fixnav-item.search'),false);
		}
	});
	$(document).on('keydown','.clnav-psearch-input', function(e) {
		if(e.keyCode === 13) {
			e.preventDefault();
			$(this).closest('.input-group').find('.clnav-psearch-btn').click();
		}
	});

	$(document).on('click','#element-display .cl-nav a, .preview-element .cl-nav a',function(e) {
		e.preventDefault();
		e.stopImmediatePropagation();
	});




});
