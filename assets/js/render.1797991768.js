var isAosBlock = false;
var isgalleryView = false;
var pageLoad = true;
var menuClickMove = false;

function getRenderCanonicalBase() {
	var canonical = $('head link[rel="canonical"]').first().attr('href');
	if (!canonical) return '';
	var base = canonical.split(/[?#]/)[0].replace(/\/+$/, '');
	var ogUrl = $('head meta[property="og:url"]').first().attr('content');
	var paths = [];
	if (ogUrl) {
		var initialUrl = document.createElement('a');
		initialUrl.href = ogUrl;
		paths.push(initialUrl.pathname);
	}
	paths.push(window.location.pathname);
	// Keep the configured canonical domain/language prefix while replacing only the page path.
	try { base = decodeURIComponent(base); } catch (e) {}
	for (var i = 0; i < paths.length; i++) {
		var path = paths[i] || '/';
		try { path = decodeURIComponent(path); } catch (e) {}
		if (path !== '/' && base.slice(-path.length) === path) return base.slice(0, -path.length);
	}
	return base;
}

function applyRenderPageMeta(data, canonicalBase) {
	var fixedVerification = function(key) {
		return $.inArray(key, ['google-site-verification', 'naver-site-verification', 'daum-webmaster', 'msvalidate.01']) >= 0;
	};
	var setMeta = function(attribute, key, value, removeEmpty) {
		key = key.toLowerCase();
		var $tags = $('head meta').filter(function() {
			if (attribute === 'name' && data.meta_complete && !fixedVerification(key) && !$(this).is('[data-page-meta]')) return false;
			return String($(this).attr(attribute) || '').toLowerCase() === key;
		});
		if (value === null || typeof value === 'undefined' || (removeEmpty && value === '')) {
			$tags.remove();
			return;
		}
		if (typeof value === 'object') return;
		if (!$tags.length) {
			$tags = $('<meta>').attr(attribute, key).appendTo('head');
			if (attribute === 'property') $tags.attr('data-dynamic', 'true');
			else if (data.meta_complete && !fixedVerification(key)) $tags.attr('data-page-meta', 'true');
		}
		$tags.attr('content', decodeSeoMetaText(value));
	};
	if (data.meta != null) {
		if (data.meta_complete) {
			var names = Object.create(null);
			$.each(data.meta, function(key) { names[key.toLowerCase()] = true; });
			$('head meta[data-page-meta]').each(function() {
				var key = String($(this).attr('name') || '').toLowerCase();
				if (!names[key] && !fixedVerification(key)) $(this).remove();
			});
		}
		$.each(data.meta, function(key, value) {
			setMeta('name', key, value, false);
			if (key === 'title') document.title = decodeSeoMetaText(value);
		});
	}
	if (data.og_others != null) {
		if (data.share_complete) {
			var properties = Object.create(null);
			$.each(data.og_others, function(key) { properties[key.replace(/__/g, ':').toLowerCase()] = true; });
			$('head meta[data-dynamic]').each(function() {
				var key = String($(this).attr('property') || '').toLowerCase();
				if (/^(og|twitter|product):/.test(key) && !properties[key]) $(this).remove();
			});
		}
		$.each(data.og_others, function(key, value) {
			setMeta('property', key.replace(/__/g, ':'), value, true);
		});
		var pageUrl = data.og_others['og:url'] || data.og_others.og__url;
		if (pageUrl) {
			var url = document.createElement('a');
			url.href = pageUrl;
			var $canonical = $('head link[rel="canonical"]');
			if (!$canonical.length) $canonical = $('<link>').attr('rel', 'canonical').appendTo('head');
			$canonical.attr('href', canonicalBase ? canonicalBase + (url.pathname || '/') : pageUrl);
		}
	}
}

function parseShoppingGradeSettings(settings) {
	if (!settings) return {};
	if (typeof settings === 'object') return settings;
	if (typeof settings === 'string') {
		try {
			return JSON.parse(settings);
		} catch (e) {
			return {};
		}
	}
	return {};
}

function normalizeShoppingGradeChmod(chmod) {
	if (typeof chmod === 'string') {
		try {
			chmod = JSON.parse(chmod);
		} catch (e) {
			chmod = chmod ? chmod.split(',') : [];
		}
	}
	return $.isArray(chmod) ? $.map(chmod, function(v) { return String(v); }) : [];
}

function isShoppingGradeAdminMember(member) {
	return member && (member.check_adm == 1 || member.check_uadm == 1);
}

function isShoppingGradeBlocked(product, blockSettings, property) {
	var isAdmin = isShoppingGradeAdminMember(property && property.UMEMBER ? property.UMEMBER : null) || isShoppingGradeAdminPreview();
	var isShoppingGradePlan = property && property.VALIDPLAN && property.VALIDTYPE == 'SM';
	var settings = parseShoppingGradeSettings(blockSettings);
	var parentSettings = parseShoppingGradeSettings(product && product.parent_elsettings);
	var blockMemberOnly = settings.member_only == 'ON';
	var parentMemberOnly = parentSettings.member_only == 'ON';
	var chmod = [];
	var userGrades = [];

	if (blockMemberOnly) chmod = chmod.concat(normalizeShoppingGradeChmod(settings.gallery_page_chmod));
	if (parentMemberOnly) chmod = chmod.concat(normalizeShoppingGradeChmod(parentSettings.gallery_page_chmod));
	chmod = $.map(chmod, function(v) { return String(v); });

	if (property && property.UMGRADE) {
		if (typeof property.UMGRADE.seq != 'undefined' && property.UMGRADE.seq !== null) userGrades.push(String(property.UMGRADE.seq));
		if (typeof property.UMGRADE.grade_id != 'undefined' && property.UMGRADE.grade_id !== null) userGrades.push(String(property.UMGRADE.grade_id));
	}

	if (isAdmin) return false;
	if (!isShoppingGradePlan) return false;
	if (product && product.shopping_grade_hidden == 'ON') return true;
	if (!chmod.length) return false;

	for (var i = 0; i < userGrades.length; i++) {
		if ($.inArray(userGrades[i], chmod) > -1) return false;
	}

	return true;
}

function getShoppingGradeBlockedMessage(product) {
	var msg = product && product.shopping_grade_hidden_msg ? product.shopping_grade_hidden_msg : '해당 등급 고객 전용 상품입니다.';
	return normalizeShoppingGradeBlockedMessage(msg);
}

function normalizeShoppingGradeBlockedMessage(msg) {
	if (!msg) return '해당 등급 고객 전용 상품입니다.';
	msg = msg.replace(/,\s*/g, ' ');
	return msg;
}

function isShoppingGradeEditorPreview() {
	return property
		&& property.PUBLISH === false
		&& property.LOAD === 'RENDER'
		&& property.VALIDTYPE === 'SM';
}

function isShoppingGradeAdminPreview() {
	return isShoppingGradeEditorPreview()
		&& property.UMEMBER
		&& isShoppingGradeAdminMember(property.UMEMBER);
}

function hasShoppingGradeDiscount(grade) {
	return grade && String(grade.discount_use) == '1' && Number(grade.discount_value || 0) > 0;
}

function getBestShoppingGradePreviewDiscountGrade(grades) {
	var rateGrade = null,
		rateValue = null,
		fixedGrade = null,
		fixedValue = null;

	$.each(grades || [], function(i, grade) {
		if(!hasShoppingGradeDiscount(grade)) return true;

		var discountValue = Number(grade.discount_value || 0);
		if(String(grade.discount_type) == '0') {
			if(rateValue === null || discountValue > rateValue) {
				rateValue = discountValue;
				rateGrade = grade;
			}
		} else if(fixedValue === null || discountValue > fixedValue) {
			fixedValue = discountValue;
			fixedGrade = grade;
		}
	});

	var selectedGrade = rateGrade || fixedGrade;
	if(!selectedGrade) return null;

	selectedGrade = $.extend({}, selectedGrade);
	selectedGrade.__preview_ignore_min = 'Y';
	return selectedGrade;
}

function getShoppingGradePreviewDiscountGrade(fallbackGrade) {
	if (hasShoppingGradeDiscount(property && property.UMGRADE ? property.UMGRADE : null)) return property.UMGRADE;
	if (!isShoppingGradeAdminPreview()) {
		return (!$.isArray(fallbackGrade) && hasShoppingGradeDiscount(fallbackGrade)) ? fallbackGrade : null;
	}

	if ($.isArray(fallbackGrade)) {
		return getBestShoppingGradePreviewDiscountGrade(fallbackGrade);
	}

	return hasShoppingGradeDiscount(fallbackGrade) ? $.extend({}, fallbackGrade, {__preview_ignore_min:'Y'}) : null;
}

function getShoppingGradeProductGradeOnOff(product) {
	if(!product) return 'OFF';
	if(typeof product.grade_onoff != 'undefined' && product.grade_onoff !== null && product.grade_onoff !== '') {
		return product.grade_onoff == 'ON' ? 'ON' : 'OFF';
	}

	var settings = parseShoppingGradeSettings(product.gsettings);
	return (typeof settings.grade_onoff != 'undefined' && settings.grade_onoff == 'ON') ? 'ON' : 'OFF';
}

function isShoppingGradeProductGradePriceEnabled(product) {
	return getShoppingGradeProductGradeOnOff(product) == 'ON';
}

function calcShoppingGradeDisplayPrice(price, grade) {
	if (!hasShoppingGradeDiscount(grade) || price <= 0) return null;
	if (grade.__preview_ignore_min != 'Y' && price < Number(grade.discount_amount || 0)) return null;

	var discountAmount = 0;
	if (String(grade.discount_type) === '0') {
		discountAmount = Math.floor(price * (Number(grade.discount_value || 0) / 100));
		if (Number(grade.discount_max || 0) > 0 && discountAmount > Number(grade.discount_max || 0)) {
			discountAmount = Number(grade.discount_max || 0);
		}
	} else {
		discountAmount = Number(grade.discount_value || 0);
	}

	var gradePrice = price - discountAmount;
	if (gradePrice < 0) gradePrice = 0;
	return (discountAmount > 0 && gradePrice < price) ? gradePrice : null;
}

function isShoppingGradePriceHidden(item) {
	return item && item.price_hidden == 'ON' && !isShoppingGradeAdminPreview();
}
var getRenderMenuSlug = function(name) {
	return $.trim(String(name || ''))
		.replace(/ /g, '-')
		.replace(/\//g, '／')
		.replace(/&/g, '＆')
		.replace(/\./g, '．')
		.replace(/\+/g, '＋')
		.replace(/\(/g, '（')
		.replace(/\)/g, '）');
};

var normalizeRenderMenuLinkPage = function(value) {
	value = $.trim(String(value || ''));
	try {
		value = decodeURIComponent(value);
	} catch(e) {}
	value = value.replace(/^\/+/g, '');
	if (value.indexOf('#') === 0) value = value.replace(/^#+/g, '');
	else if (value.indexOf('#') > -1 && !/^https?:\/\//i.test(value)) value = value.split('#').pop();
	value = value.split('?')[0].split(',')[0];
	return getRenderMenuSlug(value);
};

var isRenderMenuPageLink = function(value, list) {
	list = list || ((typeof property != 'undefined' && property.MENULIST) ? property.MENULIST : []);
	return $.inArray(normalizeRenderMenuLinkPage(value), list) > -1;
};

var getRenderMenuPage = function(obj) {
	if (!obj) return '';
	return (typeof obj.page != 'undefined' && obj.page) ? obj.page : getRenderMenuSlug(obj.name);
};

var getRenderMenuUid = function(obj) {
	if (!obj) return '';
	return $.trim(String(obj.menu_uid || '')).replace(/[^A-Za-z0-9_-]/g, '').substr(0, 64);
};

var getRenderMenuUidMap = function(menu) {
	var map = {};
	var addMenuLink = function(level) {
		$.each(level || [], function(i, obj) {
			var menuUid = getRenderMenuUid(obj);
			if (menuUid) map[menuUid] = obj;
			if (obj.children && obj.children.length > 0) addMenuLink(obj.children);
		});
	};
	addMenuLink(menu);
	return map;
};

var resolveRenderGalleryMenuLink = function(settings, menu) {
	var uid = /^[A-Za-z0-9_-]{1,64}$/.test(settings.glink_uid || '') ? settings.glink_uid : '';
	if (!uid) return {uid: '', link: settings.glink || ''};
	var target = getRenderMenuUidMap(menu || [])[uid];
	return {uid: uid, link: target ? getRenderMenuPage(target) : ''};
};

var getRenderMenuPageMap = function(menu) {
	var map = {};
	var addMenuLink = function(level) {
		$.each(level || [], function(i, obj) {
			map[normalizeRenderMenuLinkPage(getRenderMenuPage(obj))] = obj;
			if (obj.children && obj.children.length > 0) addMenuLink(obj.children);
		});
	};
	addMenuLink(menu);
	return map;
};

var isRenderLinkedMenuTarget = function(menu, menuUid, page) {
	var target = menuUid
		? getRenderMenuUidMap(menu)[menuUid]
		: getRenderMenuPageMap(menu)[normalizeRenderMenuLinkPage(page)];
	return !!(target && target.link);
};

var getRenderTabmenuEntryPolicy = function(menu, target) {
	if (!target) return null;
	var targetUid = getRenderMenuUid(target);
	var targetPage = normalizeRenderMenuLinkPage(getRenderMenuPage(target));
	var isSameMenu = function(item) {
		var itemUid = getRenderMenuUid(item);
		if (targetUid) return targetUid == itemUid;
		return normalizeRenderMenuLinkPage(getRenderMenuPage(item)) == targetPage;
	};
	var result = null;

	$.each(menu || [], function(index, parent) {
		if (!isSiteMenuTabmenuEnabled(parent)) return true;
		var firstChild = null;
		$.each(parent.children || [], function(childIndex, child) {
			if (!child || child.display === 'off') return true;
			firstChild = child;
			return false;
		});

		if (isSameMenu(parent)) {
			result = {role: 'parent', child: firstChild};
			return false;
		}
		if (firstChild && isSameMenu(firstChild)) {
			result = {role: 'default', child: firstChild};
			return false;
		}
	});

	return result;
};

var decodeRenderMenuLink = function(link) {
	link = String(link || '');
	try {
		if (checkBase64Encode(decodeURIComponent(link))) return Base64.decode(decodeURIComponent(link));
		if (checkBase64Encode(link)) return Base64.decode(link);
	} catch(e) {}
	return link;
};

var normalizeRenderMenuExternalUrl = function(link) {
	link = decodeRenderMenuLink(link);
	if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(link)
		&& /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::[0-9]+)?(?:[\/?#].*)?$/i.test(link)) {
		link = '//' + link;
	}
	return link;
};

var isRenderMenuPolicyEnabled = function() {
	var settings = (typeof property != 'undefined' && property && property.SETTINGS) ? property.SETTINGS : {};
	if (typeof settings == 'string') {
		try { settings = JSON.parse(settings); } catch(e) { settings = {}; }
	}
	return Number(settings.menuPolicy || 0) === 1;
};

var usesRenderResolvedMenuPolicy = function() {
	return isRenderMenuPolicyEnabled();
};

var resolveRenderMenuDestination = function(menu, source, requirePolicy) {
	var uidMap = getRenderMenuUidMap(menu);
	var pageMap = getRenderMenuPageMap(menu);
	var visited = {};
	var resolve = function(obj, depth, checkPolicy) {
		if (!obj || depth > 20) return {type: 'invalid', value: ''};
		var uid = getRenderMenuUid(obj);
		var page = getRenderMenuPage(obj);
		var visitKey = uid || page;
		if (visited[visitKey]) return {type: 'cycle', value: ''};
		visited[visitKey] = true;
		var link = String(obj.link || '');
		var linkedTarget = link && (obj.link_uid ? uidMap[obj.link_uid] : pageMap[normalizeRenderMenuLinkPage(link)]);
		if (linkedTarget && linkedTarget.link) return {type: 'linked-target', value: '', menu: obj};
		var tabmenuEntry = getRenderTabmenuEntryPolicy(menu, obj);
		if (tabmenuEntry) {
			if (tabmenuEntry.role == 'parent' && tabmenuEntry.child) return resolve(tabmenuEntry.child, depth + 1, false);
			return {type: 'page', value: page, menu: obj};
		}

		if (link == 'folder-menu') return {type: 'folder', value: '', menu: obj};
		if (checkPolicy && !usesRenderResolvedMenuPolicy() && !obj.link_uid) return {type: 'page', value: page, menu: obj};
		if (!link) {
			if (isSiteMenuTabmenuEnabled(obj)) {
				var children = $.isArray(obj.children) ? obj.children : [];
				for (var i = 0; i < children.length; i++) {
					if (children[i] && children[i].display !== 'off') return resolve(children[i], depth + 1, false);
				}
			}
			return {type: 'page', value: page, menu: obj};
		}
		if (/^flink\@[0-9]+/i.test(link)) return {type: 'file', value: link.replace(/^flink\@/i, ''), menu: obj};
		if (/^@/.test(link)) return {type: 'bookmark', value: link, menu: obj};

		var target = obj.link_uid ? uidMap[obj.link_uid] : pageMap[normalizeRenderMenuLinkPage(link)];
		if (target) return resolve(target, depth + 1, false);
		var externalLink = normalizeRenderMenuExternalUrl(link);
		if (obj.link_uid || /^[^\/?#.:@]+$/.test(externalLink)) return {type: 'invalid', value: '', menu: obj};
		return {type: 'url', value: externalLink, menu: obj};
	};
	return resolve(source, 0, requirePolicy !== false);
};

var getRenderDefaultMenuHref = function(page, one, view) {
	if (!one) return (property.URL && property.URL != '/' ? String(property.URL).replace(/\/+$/g, '') : '') + '/' + encodeURIComponent(page);
	return (typeof makeLinkUrl == 'function') ? makeLinkUrl(page, one, view) : '/' + page;
};

var applyRenderMenuDestination = function($link, destination, one, view) {
	if (!$link || !$link.length || !destination) return;
	if ($link.data('missing-navigation-link')) return;
	if (destination.type == 'linked-target' || destination.type == 'invalid' || destination.type == 'cycle') return;
	var hasUserLink = typeof $link.attr('data-user-link-id') != 'undefined';
	if (destination.type != 'bookmark') $link.removeData('menu-bookmark-link');
	$link.removeAttr('attr-bookmark attr-flink attr-folder');

	var href = '';
	if (destination.type == 'page') href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
	else if (destination.type == 'url') href = destination.value;
	else if (destination.type == 'bookmark') {
		if (/^@/.test(destination.value)) {
			$link.data('menu-bookmark-link', destination.value);
			$link.attr('href', 'javascript:;').attr('attr-bookmark', destination.value.substring(1));
			resolveMenuBookmark(destination.value, property.SID, property.PUBLISH).done(function(bookmark) {
				if ($link.data('menu-bookmark-link') !== destination.value) return;
				applyRenderMenuDestination($link, {type: 'bookmark', value: bookmark.value}, one, view);
			});
			return;
		}
		href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
		$link.attr('attr-bookmark', String(destination.value).split('@').pop());
	}
	else if (destination.type == 'file') {
		href = 'flink@' + destination.value;
		$link.attr('attr-flink', destination.value);
	} else if (destination.type == 'folder') {
		href = 'javascript:;';
		$link.attr('attr-folder', 'true');
	}
	if (!href) return;

	$link.attr('href', href);
	if (hasUserLink) {
		if (destination.type == 'page') $link.attr('data-user-link', href);
		else $link.removeAttr('data-user-link');
	}
	if (typeof $link.attr('data-href') != 'undefined') $link.attr('data-href', href);
};

// The legacy mobile menu is a separate clone with menu-has-children, not dropdown.
var syncLegacyMobileMenuPageState = function(page, prefix) {
	var $roots = $('#mobile-nav').find('[id="tpl-menu"]');
	if (!$roots.length) return;
	var pageKey = normalizeRenderMenuLinkPage(page);
	var expectedPath = String(prefix || '') + '/' + String(page || '');
	var $current = $roots.find('li > a').filter(function() {
		var ownPage = $(this).attr('data-menu-page');
		if (typeof ownPage != 'undefined') return normalizeRenderMenuLinkPage(ownPage) === pageKey;
		var path = this.pathname || '';
		try { path = decodeURIComponent(path); } catch (e) {}
		return this.host === window.location.host && (path === expectedPath || (pageKey === 'INTRO' && path === (prefix || '') + '/'));
	});
	$roots.data('legacy-menu-page-key', pageKey).removeData('legacy-menu-manual-state');
	var $parents = $roots.find('li.menu-has-children');
	$roots.find('li').removeClass('active open');
	$parents.children('ul.dropdown-menu').stop(true, true).hide();
	$parents.children('i.fa-chevron-up, i.fa-chevron-down').removeClass('fa-chevron-up').addClass('fa-chevron-down');
	$current.parent('li').addClass('active');
	var $open = $current.parent('li').parents('li.menu-has-children');
	$open.addClass('open').children('ul.dropdown-menu').stop(true, true).css('display', 'block');
	$open.children('i.fa-chevron-up, i.fa-chevron-down').removeClass('fa-chevron-down').addClass('fa-chevron-up');
};

var fallbackRenderMissingMenuLink = function($link, navigate) {
	var menuUid = $link.attr('data-menu-link-id') || $link.attr('data-menu-uid') || $link.closest('[data-menu-link-id]').attr('data-menu-link-id');
	var sourceMenu = getRenderMenuUidMap(property.SMENU || [])[menuUid];
	if (!sourceMenu || !isMenuNavigationAnchor($link)) return false;
	var fallbackPage = getRenderMenuPage(sourceMenu);
	if (!fallbackPage) return false;
	handleMissingNavigationLink($link, getRenderDefaultMenuHref(fallbackPage, property.ONE, property.VIEW));
	if (navigate === false) return true;
	if ($.inArray($link.attr('target'), ['_blank', 'blank']) > -1) window.open($link.attr('href'));
	else if (typeof window.moveRenderMenuLinkByClick == 'function') window.moveRenderMenuLinkByClick($link[0]);
	return true;
};

var fallbackRenderUnavailableLink = function($link, navigate) {
	if (fallbackRenderMissingMenuLink($link, navigate)) return true;
	if (fallbackMissingGalleryItem($link, navigate)) return true;
	disableUnavailableLink($link);
	return false;
};

var syncRenderSidemobileBannerDestination = function($option, destination, one, view) {
	var link = '';
	var href = '';
	var linkType = '';
	if (destination.type == 'page') {
		link = destination.value;
		href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
		linkType = 'link-menu';
	} else if (destination.type == 'url') {
		link = destination.value;
		href = destination.value;
		linkType = 'link-out';
	} else if (destination.type == 'bookmark') {
		link = '@' + String(destination.value).split('@').pop();
		href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
		linkType = 'link-bookmark';
	} else if (destination.type == 'file') {
		link = 'flink@' + destination.value;
		href = link;
		linkType = 'link-file';
	}

	$option.attr({
		'data-sidemobile-banner-link': link,
		'data-sidemobile-banner-href': href,
		'data-sidemobile-banner-link-type': linkType
	});
};

var syncRenderShowcaseDestination = function($link, destination, one, view) {
	var href = '';
	var shlink = '';
	$link.removeAttr('attr-link attr-bookmark attr-flink attr-folder');

	if (destination.type == 'page') {
		href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
		shlink = $link.hasClass('showcase-link') ? destination.value : href;
	} else if (destination.type == 'url') {
		href = destination.value;
		shlink = destination.value;
		$link.attr('attr-link', destination.value);
	} else if (destination.type == 'bookmark') {
		href = (typeof makeLinkUrl == 'function') ? makeLinkUrl(destination.value, one, view) : '/' + destination.value;
		shlink = destination.value;
		$link.attr('attr-bookmark', String(destination.value).split('@').pop());
	} else if (destination.type == 'file') {
		href = 'flink@' + destination.value;
		shlink = href;
		$link.attr('attr-flink', destination.value);
	} else if (destination.type == 'folder') {
		$link.attr('attr-folder', 'true');
	}

	if (typeof $link.attr('data-shlink') != 'undefined') $link.attr('data-shlink', shlink);
	if (href && typeof $link.attr('href') != 'undefined') $link.attr('href', href);
};

var syncRenderUserLinksByMenuUid = function(menu, one, view) {
	var linkMap = getRenderMenuUidMap(menu);
	$('[data-user-link-id]').each(function() {
		var $link = $(this);
		var linkId = $link.attr('data-user-link-id');
		if (!linkId) return true;
		if (!linkMap[linkId] || linkMap[linkId].link) return true;
		applyRenderMenuDestination($link, resolveRenderMenuDestination(menu, linkMap[linkId]), one, view);
	});
	// Legacy menus can still carry the same UID on both li and a.
	var syncedMenuLinks = [];
	$('[data-menu-link-id]').each(function() {
		var $link = $(this).is('a') ? $(this) : $(this).children('a').first();
		if (!$link.length || $.inArray($link[0], syncedMenuLinks) > -1) return true;
		syncedMenuLinks.push($link[0]);
		var linkId = $link.attr('data-menu-link-id') || $(this).attr('data-menu-link-id');
		if (!linkId || !linkMap[linkId]) return true;
		if (resolveRenderMenuDestination(menu, linkMap[linkId]).type == 'linked-target') return true;
		if (!usesRenderResolvedMenuPolicy() && !linkMap[linkId].link_uid) return true;
		applyRenderMenuDestination($link, resolveRenderMenuDestination(menu, linkMap[linkId]), one, view);
	});
	$('.cl-tabmenu .tabmenu-btn[data-menu-uid]').each(function() {
		var $link = $(this);
		var linkId = $link.attr('data-menu-uid');
		if (!linkId || !linkMap[linkId]) return true;
		var destination = resolveRenderMenuDestination(menu, linkMap[linkId]);
		applyRenderMenuDestination($link, destination, one, view);
		if (destination.type == 'url' && destination.menu && destination.menu.ltarget == '_blank') $link.attr('target', '_blank');
		else $link.removeAttr('target');
	});
	$('[data-sidemobile-banner-link-id]').each(function() {
		var $option = $(this);
		var linkId = $option.attr('data-sidemobile-banner-link-id');
		if (!linkId || !linkMap[linkId]) return true;
		if (linkMap[linkId].link) {
			return true;
		}
		var destination = resolveRenderMenuDestination(menu, linkMap[linkId]);
		syncRenderSidemobileBannerDestination($option, destination, one, view);
	});
	$('[data-shlink-id]').each(function() {
		var $link = $(this);
		var linkId = $link.attr('data-shlink-id');
		if (!linkId) return true;
		if (!linkMap[linkId] || linkMap[linkId].link) return true;
		var destination = resolveRenderMenuDestination(menu, linkMap[linkId]);
		syncRenderShowcaseDestination($link, destination, one, view);
	});
};

var getRenderOnepagePageBlock = function(pageName, selector) {
	pageName = String(pageName || '');
	selector = selector || '.element[data-pagename]';

	var $pageBlock = $(selector).not('.hide').filter(function() {
		return $(this).attr('data-pagename') === pageName;
	});
	if ($pageBlock.length > 0) return $pageBlock;

	var className = 'link-to-' + pageName;
	return $('.element, .elem').not('.hide').filter(function() {
		return String($(this).attr('class') || '').split(/\s+/).indexOf(className) > -1;
	});
};

var getRenderTabmenuBlocksByPage = function(pageName) {
	pageName = normalizeRenderMenuLinkPage(String(pageName || '').split(',')[0]);
	if (!pageName) return $();

	return $('.dsgn-body .cl-tabmenu, .tabmenu-sticky-rail .cl-tabmenu').filter(function() {
		return $(this).find('.tabmenu-btn[data-page]').filter(function() {
			return normalizeRenderMenuLinkPage($(this).attr('data-page') || '') === pageName;
		}).length > 0;
	});
};

var setRenderTabmenuLockPending = function(pageName, pending) {
	getRenderTabmenuBlocksByPage(pageName).each(function() {
		if (pending) {
			this.style.setProperty('display', 'none', 'important');
			$(this).attr('data-tabmenu-lock-pending', 'true');
		} else if ($(this).attr('data-tabmenu-lock-pending') === 'true') {
			this.style.removeProperty('display');
			$(this).removeAttr('data-tabmenu-lock-pending');
		}
	});
};

var RENDER = {
    init: function (property) {
		var History = window.History; 
		// History.js restores the title passed to pushState before page metadata arrives.
		// Keep the current title during navigation; applyRenderPageMeta owns title updates.
		History.setTitle = function() { return History; };
		var b = property,
			URI = (b.PUBLISH) ? '/' : '/render',
			param = (b.PUBLISH) ? '/publish/true' : '',
			selectEL = '',
			galleryEL = new Object();
		var CERT_USERID = '';
		
			this.b = b;
			var initialHashPage = '';
			if (b.ONE && location.hash) {
				try {
					initialHashPage = normalizeRenderMenuLinkPage(decodeURIComponent(location.hash.replace(/^#/, '')).split('@')[0]);
				} catch(hashError) {}
			}
			var initialLockedTabmenuHashPage = '';
			var hasInitialTabmenuPage = false,
				initialTabmenuPageChanged = false;
			$.each($.isArray(b.SMENU) ? b.SMENU : [], function(_, menu) {
				if(!isSiteMenuTabmenuEnabled(menu)) return true;

				var children = $.isArray(menu.children) ? menu.children : [],
					defaultUid = getSiteMenuTabmenuDefaultUid(menu),
					entryChild = null,
					isCurrentChildPage = false;
				$.each(children, function(_, child) {
					if(!child || child.display === 'off') return true;
					if(entryChild === null) entryChild = child;
					if(String(getRenderMenuPage(child)) === String(b.PAGE || '')) isCurrentChildPage = true;
					if(initialHashPage
						&& normalizeRenderMenuLinkPage(getRenderMenuPage(child)) === initialHashPage
						&& (child.lock || menu.lock)
					) initialLockedTabmenuHashPage = getRenderMenuPage(child);
					if(defaultUid && String(child.menu_uid || '') === defaultUid) {
						entryChild = child;
					}
				});

				var isCurrentParentPage = String(getRenderMenuPage(menu)) === String(b.PAGE || '');
				// 멀티페이지에서는 현재 탭메뉴 그룹일 때만 초기 블럭을 다시 조회한다.
				if(b.ONE || isCurrentParentPage || isCurrentChildPage) hasInitialTabmenuPage = true;
				if(!b.ONE && isCurrentParentPage && entryChild) {
					var entryPage = getRenderMenuPage(entryChild);
					b.PAGE = entryPage;
					b.MPAGE = entryPage;
					initialTabmenuPageChanged = true;
				}
			});
			if (b.ISLOCK == 'true') setRenderTabmenuLockPending(b.PAGE, true);
			if (initialLockedTabmenuHashPage) setRenderTabmenuLockPending(initialLockedTabmenuHashPage, true);
			var refreshInitialTabmenuPage = hasInitialTabmenuPage && !b.VIEW
				&& (initialTabmenuPageChanged || $('.dsgn-body .tabmenu-auto-block, .dsgn-body .element[data-type="tabmenu"]').length === 0);
			this.b.pageContent = {};
			if(!refreshInitialTabmenuPage) this.b.pageContent[b.PAGE] = b.INITPAGE;
			this.b.pageInitContent = {};
			if(!refreshInitialTabmenuPage) this.b.pageInitContent[b.PAGE] = b.INITPAGE;
			this.b.pageConf = {};
			this.b.pageConf[b.PAGE] = b.PAGECONF || {
				islock: b.ISLOCK,
				overlay: b.HEADER,
				pageScript: '',
				meta: null,
				og_others: null
			};
			this.b.pageBlocksType = {};
			this.b.URL = URI;
			this.b.param = param;
			this.history = window.History;
			this.b.MENULIST = [];
			this.galleryEL = galleryEL;
			this.b.certOpenChk = false;
			_this = this;
			var pageCanonicalBase = getRenderCanonicalBase();

			var applyPageConf = function(data) {
				if(!data) return true;
				if(typeof data.url != 'undefined' && data.url) {
					location.href = data.url;
					return false;
				}

				if(typeof data.islock != 'undefined') b.ISLOCK = data.islock;
				if(typeof data.overlay != 'undefined') b.HEADER = (data.overlay) ? true : false;

				var isSidebar = $('.el-menu > header').hasClass('sidebar');
				var isHeaderOldVer = !$.clnav.check();
				if(isHeaderOldVer) {
					if(b.HEADER && !b.VIEW && !isSidebar) {
						$('.header-empty').css('height',0);
						$('.header.el-menu').removeClass('fixed');
						$('header.navbar').addClass('transparent');
					} else {
						$('header.navbar').removeClass('transparent');
					}
				} else {
					$.clnav.s.overlap = $.clnav.checkOverlapUsed(false);
					$.clnav.setMode('overlap', $.clnav.s.overlap);
				}

				if(typeof data.pageScript != 'undefined') {
					$('#pageScript').remove();
					if(data.pageScript) $('body').append(data.pageScript);
				}
				applyRenderPageMeta(data, pageCanonicalBase);
				b.TITLE = document.title;

				return true;
			};

			var getPageContentsUrl = function(page) {
				var contentsParam = param;
				contentsParam = (page == 'index,template' && contentsParam.indexOf('/org/') == -1) ? contentsParam + '/org/' + page : contentsParam;
				contentsParam = (b.PUBLISH) ? contentsParam : contentsParam + '/render/true';
				return '/template/contents/sid/' + b.SID + '/page/' + encodeURIComponent(page) + contentsParam;
			};

			var isRenderFormSubmitAllowed = function() {
				if(window.location.pathname.match(/^\/render(\/|$)/) === null) return true;
				return (b.PREVIEW_FORM_SUBMIT === true || b.PREVIEW_FORM_SUBMIT === 'true');
			};

			var cachePageContentsResult = function(page, data) {
				if(!data) return;
				if(data.conf) b.pageConf[page] = data.conf;
				if(typeof data.blocks_type != 'undefined') b.pageBlocksType[page] = data.blocks_type;
				if(typeof data.contents != 'undefined' && page != 'index,template') b.pageContent[page] = data.contents;
				if(data.initContent !== undefined) b.pageInitContent[page] = JSON.parse(data.initContent);
			};

			var pageContentsRequests = {};
			var tabmenuPrefetchTimers = {};
			var pendingPageClickMove = '';
			var pendingPageClickMoveTimer = null;
			var pageContentLoader = null;
			var pageMoveAOSPending = false;
			var pageMoveItemAOSPending = false;
			var pageMoveAOSDrawReady = false;
			var pageMoveAOSScrollTriggered = false;
			var pageMoveAOSFinishing = false;
			var pageMoveAOSVersion = 0;
			var pageMoveDrawVersion = 0;
			var pageMoveAOSDrawFinishTimer = null;
			var restorePageMoveAOS = function() {
				$('[data-aos-dummy]').each(function() {
					$(this).attr('data-aos', $(this).attr('data-aos-dummy')).removeAttr('data-aos-dummy');
				});
			};
			var hasPageMoveAOSPending = function() {
				return pageMoveAOSPending || pageMoveItemAOSPending;
			};
			var abortPageMoveAOS = function() {
				var itemAOS = window.CL_ITEM_AOS;
				pageMoveAOSVersion++;
				clearTimeout(pageMoveAOSDrawFinishTimer);
				pageMoveAOSDrawFinishTimer = null;

				restorePageMoveAOS();
				$('.element.render-aos').removeClass('render-aos');
				pageMoveAOSPending = false;

				var resumeItemAOS = pageMoveItemAOSPending;
				pageMoveItemAOSPending = false;
				if(resumeItemAOS && itemAOS) {
					itemAOS.pageTransition.resume();
				}
				pageMoveAOSDrawReady = false;
				pageMoveAOSScrollTriggered = false;
				pageMoveAOSFinishing = false;
			};
			var finishPageMoveAOS = function() {
				if(!hasPageMoveAOSPending() || !pageMoveAOSDrawReady || !pageMoveAOSScrollTriggered || pageMoveAOSFinishing) return;
				pageMoveAOSFinishing = true;
				var version = pageMoveAOSVersion;
				setTimeout(function() {
					$('html, body').promise('fx').done(function() {
						if(version != pageMoveAOSVersion) return;
						var $pendingAOS = $();
						if(pageMoveAOSPending) {
							$pendingAOS = $('.element[data-aos-dummy]')
								.removeClass('aos-animate')
								.addClass('aos-init render-aos');
							restorePageMoveAOS();
							$pendingAOS.each(function() { this.offsetHeight; });
						}
						pageMoveAOSPending = false;
						if(pageMoveItemAOSPending) {
							pageMoveItemAOSPending = false;
							if(window.CL_ITEM_AOS) window.CL_ITEM_AOS.pageTransition.resume();
						}
						requestAnimationFrame(function() {
							if(version != pageMoveAOSVersion) return;
							$pendingAOS.removeClass('render-aos');
							if($('.element[data-aos], .element [data-aos]').length > 0) {
								if(typeof refreshBlockAOSNow == 'function') refreshBlockAOSNow();
								else scheduleBlockAOSRefresh(0);
							}
							pageMoveAOSFinishing = false;
						});
					});
				}, 0);
			};
			var markPageMoveAOSDrawReady = function() {
				if(!hasPageMoveAOSPending()) return;

				pageMoveAOSDrawReady = true;
				finishPageMoveAOS();
				clearTimeout(pageMoveAOSDrawFinishTimer);
				var drawFinishAOSVersion = pageMoveAOSVersion;
				pageMoveAOSDrawFinishTimer = setTimeout(function() {
					pageMoveAOSDrawFinishTimer = null;
					if(drawFinishAOSVersion != pageMoveAOSVersion || !hasPageMoveAOSPending()) return;
					pageMoveAOSScrollTriggered = true;
					finishPageMoveAOS();
				}, 360);
			};
			window.CL_RENDER_AOS_TRANSITION = {
				isPending: hasPageMoveAOSPending
			};
			var markPageClickMove = function(page) {
				pendingPageClickMove = normalizeRenderMenuLinkPage(page);
				if (pendingPageClickMoveTimer) clearTimeout(pendingPageClickMoveTimer);
				pendingPageClickMoveTimer = setTimeout(function() {
					pendingPageClickMove = '';
					pendingPageClickMoveTimer = null;
				}, 2000);
			};
			var consumePageClickMove = function(page) {
				var matched = pendingPageClickMove
					&& pendingPageClickMove == normalizeRenderMenuLinkPage(page);
				pendingPageClickMove = '';
				if (pendingPageClickMoveTimer) clearTimeout(pendingPageClickMoveTimer);
				pendingPageClickMoveTimer = null;
				return !!matched;
			};
			var getDirectDsgnBodyUnit = function(element, dsgnBody) {
				var unit = element;
				while (unit && unit.parentNode && unit.parentNode !== dsgnBody) unit = unit.parentNode;
				return unit && unit.parentNode === dsgnBody ? unit : null;
			};
			var hidePageContentLoading = function() {
				if (pageContentLoader && pageContentLoader.parentNode) pageContentLoader.parentNode.removeChild(pageContentLoader);
				pageContentLoader = null;
			};
			var showPageContentLoading = function(preserveTabmenuPage) {
				hidePageContentLoading();
				var dsgnBody = document.querySelector('.dsgn-body');
				if (!dsgnBody) return false;

				var unit = null;
				if (preserveTabmenuPage) {
					var preservedRoot = dsgnBody.querySelector('[data-tabmenu-page-preserve]');
					unit = getDirectDsgnBodyUnit(preservedRoot, dsgnBody);
				} else {
					var firstElement = dsgnBody.querySelector('.element[class*="el_"]:not(.el-footer)');
					unit = getDirectDsgnBodyUnit(firstElement, dsgnBody);
				}

				var contentHeight = 0;
				var sibling = preserveTabmenuPage && unit ? unit.nextElementSibling : unit;
				while (sibling) {
					if (sibling.classList && (sibling.classList.contains('el-footer') || sibling.classList.contains('fnav'))) break;
					if (sibling.getBoundingClientRect) contentHeight += sibling.getBoundingClientRect().height;
					sibling = sibling.nextElementSibling;
				}

				var loader = document.createElement('div');
				loader.className = 'render-page-loading';
				loader.setAttribute('role', 'status');
				loader.setAttribute('aria-label', 'Loading');
				loader.style.minHeight = Math.max(180, Math.min(contentHeight, window.innerHeight || 720)) + 'px';
				loader.innerHTML = '<span class="render-page-loading-spinner" aria-hidden="true"></span>';
				var insertionPoint = preserveTabmenuPage && unit ? unit.nextSibling : unit;
				if (!insertionPoint) insertionPoint = dsgnBody.querySelector('.fnav, .el-footer');
				dsgnBody.insertBefore(loader, insertionPoint || null);
				pageContentLoader = loader;
				return true;
			};

			var loadPageMoveConf = function(page, isForumView) {
				var deferred = $.Deferred();
				if(b.pageConf.hasOwnProperty(page)
					&& (isForumView || b.pageContent.hasOwnProperty(page))
				) {
					deferred.resolve(b.pageConf[page]);
					return deferred.promise();
				}
				if(!isForumView && pageContentsRequests[page]) return pageContentsRequests[page];

				if(!isForumView) {
					pageContentsRequests[page] = deferred.promise();
					$.ajax({
						url: getPageContentsUrl(page),
						data: { siteum: b.SITEUM },
						dataType: 'json',
						type: 'GET',
						async: true,
						cache: false,
						success: function(data) {
							delete pageContentsRequests[page];
							if(typeof data.url != 'undefined' && data.url) {
								deferred.resolve(data);
								return false;
							}
							if(typeof data.error != 'undefined' && data.error) {
								deferred.resolve({});
								return false;
							}

							cachePageContentsResult(page, data);
							deferred.resolve(data.conf || {});
						},
						error: function() {
							delete pageContentsRequests[page];
							deferred.reject();
						}
					});
				} else {
					$.ajax({
						url: '/template/conf',
						data: { sid : b.SID, page : page, publish : b.PUBLISH, siteum : b.SITEUM },
						dataType: 'json',
						type: 'POST',
						async: true,
						cache: false,
						success: function(data) {
							if(!(typeof data.url != 'undefined' && data.url)) b.pageConf[page] = data;
							deferred.resolve(data);
						},
						error: function() {
							deferred.reject();
						}
					});
				}

				return deferred.promise();
			};

			var getTabmenuGroupByPage = function(page) {
				var normalizedPage = normalizeRenderMenuLinkPage(page);
				var matchedGroup = null;
				$.each($.isArray(b.SMENU) ? b.SMENU : [], function(_, menu) {
					if(!isSiteMenuTabmenuEnabled(menu)) return true;
					$.each($.isArray(menu.children) ? menu.children : [], function(_, child) {
						if(!child || child.display === 'off') return true;
						if(normalizeRenderMenuLinkPage(getRenderMenuPage(child)) != normalizedPage) return true;
						matchedGroup = menu;
						return false;
					});
					return matchedGroup === null;
				});
				return matchedGroup;
			};

			var getTabmenuPrefetchPages = function(page) {
				var group = getTabmenuGroupByPage(page);
				if(!group || group.lock) return [];

				var currentPage = normalizeRenderMenuLinkPage(page);
				var pages = [];
				$.each($.isArray(group.children) ? group.children : [], function(_, child) {
					if(!child || child.display === 'off' || child.lock) return true;
					var childPage = getRenderMenuPage(child);
					var normalizedChildPage = normalizeRenderMenuLinkPage(childPage);
					if(!childPage || normalizedChildPage == currentPage) return true;

					var destination = resolveRenderMenuDestination(b.SMENU || [], child);
					if(!destination || destination.type != 'page'
						|| normalizeRenderMenuLinkPage(destination.value) != normalizedChildPage
					) return true;
					if($.inArray(childPage, pages) == -1) pages.push(childPage);
				});
				return pages;
			};

			var scheduleTabmenuGroupPrefetch = function(page) {
				// 원페이지 사이트는 최초 응답에 페이지 블럭이 모두 포함되므로 별도 요청하지 않는다.
				if(b.ONE || b.VIEW || !page) return;
				var pages = getTabmenuPrefetchPages(page);
				$.each(pages, function(index, siblingPage) {
					if((b.pageContent.hasOwnProperty(siblingPage) && b.pageConf.hasOwnProperty(siblingPage))
						|| pageContentsRequests[siblingPage]
						|| tabmenuPrefetchTimers[siblingPage]
					) return true;

					tabmenuPrefetchTimers[siblingPage] = setTimeout(function() {
						delete tabmenuPrefetchTimers[siblingPage];
						loadPageMoveConf(siblingPage, false);
					}, 100 + (index * 100));
				});
			};
			setTimeout(function() {
				scheduleTabmenuGroupPrefetch(b.PAGE);
			}, 500);
    	$(window).ready(function() {
    		if(b.VALIDPLAN && $.inArray(b.VALIDTYPE, ['BN','SM']) > -1 && (b.CERT_USE == 'Y' || b.CERT_USE == 'A')) {
    			if(b.CERT_USE == 'Y') {
    				if(b.UMEMBER.check_login == true) isUserCertified(history);
    			} else {
    				isUserCertified(history);
    			}
    		}	

    		if(!b.VALIDPLAN && b.CERT_USE == 'A') {
    			isUserCertified(history);
    		}

			var checkIOS = ((navigator.userAgent.indexOf('iPhone') != -1) || (navigator.userAgent.indexOf('iPod') != -1) || (navigator.userAgent.indexOf('iPad') != -1)) ? true : false;
			if(checkIOS) $('body').addClass('ios-bg-attachment-scroll');
    	
	        (function(window){
	            var History = window.History;
	            if ( !History.enabled ) {
	                return false;
	            }

				var renderedHistoryUrl = window.location.pathname + window.location.search;
				var renderHistoryPage = function(pageUrl) {
					$('.error_404.new_design').remove();

	                var cUrl = new getLocation(pageUrl),
	                	loc = cUrl.pathname,
	                	uri = (b.PUBLISH) ? loc.replace(/^\//,'').replace(/\/$/,'') : loc.replace(/\/*(render)\/*/,''),
	                	uri = uri.replace('/view/',','),
	                	s = uri.split(','),							
	                	bookmark = '';
					renderedHistoryUrl = cUrl.pathname + cUrl.search;
						
						if (b && b.MODOO === true) {
								const inSubmenu = Array.isArray(b.SMENU) &&
									b.SMENU.some(menu =>
										Array.isArray(menu.children) &&
										menu.children.some(child =>
										getRenderMenuPage(child) === decodeURI(uri)
										)
									);
								if (inSubmenu) {
									//console.log('현재 페이지 서브메뉴 존재');
									$('.cl-nav-section.sub').show();
								} else {
									//console.log('현재 페이지 서브메뉴 없음');
									$('.cl-nav-section.sub').hide();
								}
						}

					if(uri.match(/^(psearch|\_checkout|\_forgot|\_mypayment|\_lang)\//gi) !== null) {
	                	location.href = '/'+uri;
	                	return false;
	                }

					if(uri.match(/^_product\//gi) !== null) {
						uri = (b.PUBLISH) ? uri : 'render/' + uri;
						location.href = '/'+uri;
						return false;
					}
					// naverLogCallback(function() {
					// 	if("naver_log" in b.SETTINGS) {
					// 		if (!wcs_add) var wcs_add={};
					// 		wcs_add["wa"] = b.SETTINGS.naver_log;
					// 		if (!_nasa) var _nasa={};
					// 		wcs_do(_nasa);
					// 	}
					// });
	                if($('.cl-flat-modal').length > 0) $('.cl-flat-modal .modal').modal('hide');

	                if(uri == b.URL || uri == '') {
	                	uri = (b.ONE) ? 'index' : b.MENULINK[0];
	                }

	                (typeof s[1] != 'undefined') ? b.VIEW = s[1] : b.VIEW = '';
	                b.PAGE = decodeURI(uri);
	                if(b.PAGE.indexOf('@')>-1) {
	                	var tmp = b.PAGE.split('@');
	                	b.PAGE = tmp[0];
	                	bookmark = tmp[1];
	                }

	                if((b.PAGE).indexOf(',')>-1) {
	                	var tmp = b.PAGE.split(',');
	                	b.VIEW = tmp[1];
	                }
					// Onepage menu URLs are anchors into the index content, not separate pages.
					if(b.ONE && !b.VIEW && s[0] != 'forum' && s[0] != 'psearch') {
						b.PAGE = 'index';
					}
					
			    	getParent(s[0],b.VIEW,b.PAGE);
					var pageMove = true;
						
			    	if(b.VIEW && s[0] != 'forum' && s[0] != 'psearch' && b.COUNT == 0 && !b.PUBLISH) {
			    		$(this).showModalFlat('INFORMATION','Page not found',true,false,'','ok');
			    		History.back();
			    		pageMove = false;
			    	}
					if(pageMove) {
						var currentPageMoveDrawVersion = ++pageMoveDrawVersion;
						var requestedPage = b.PAGE;
						pageMoveAOSVersion++;
						pageMoveAOSPending = true;
						pageMoveItemAOSPending = window.CL_ITEM_AOS ? true : false;
						if(pageMoveItemAOSPending) window.CL_ITEM_AOS.pageTransition.suspend();
						pageMoveAOSDrawReady = false;
						pageMoveAOSScrollTriggered = false;
						pageMoveAOSFinishing = false;
						clearTimeout(pageMoveAOSDrawFinishTimer);
						pageMoveAOSDrawFinishTimer = null;
						loadedTabmenuSectionPage = '';
						var clickedPageMove = consumePageClickMove(b.PAGE);
						var preserveTabmenuPage = false;
						if(window.clTabmenu && typeof window.clTabmenu.preparePageChange == 'function') {
							preserveTabmenuPage = window.clTabmenu.preparePageChange(b.PAGE, {
								onepage: b.ONE == 1 || b.ONE === true,
								view: !!b.VIEW
							});
						}
						var cachedTabmenuPage = preserveTabmenuPage
							&& b.pageContent.hasOwnProperty(b.PAGE)
							&& b.pageConf.hasOwnProperty(b.PAGE);
						$('.el-footer').css('visibility', 'hidden');
						if(!cachedTabmenuPage) {
							var localPageLoading = (preserveTabmenuPage || clickedPageMove)
								&& showPageContentLoading(preserveTabmenuPage);
							if(!localPageLoading) $.processON();
						}
						clearDsgnbody();
			    		pageLoad = true;
			    		var is_templates = checkTemplateSite(b.SID),
							menuVer06 = ($('.el-menu .cl-menu-option').length > 0) ? true : false;

			    		var menu_name = (b.VIEW) ? b.PAGE.split(',') : [b.PAGE],
			    			tmp_url = (is_templates || b.PUBLISH === false) ? '/render' : '',
							tmp_href = 'a[href="'+tmp_url+'/' + menu_name[0]+'"]',
			    			pagemenu_link = '#tpl-menu.nav li '+tmp_href;

						// A parent may already be active because its previous child was selected.
						// Recalculate on every page change so returning to the parent clears that child.
						$('#tpl-menu li').removeClass('active').removeClass('open');
						$(pagemenu_link).parent().addClass('active');
						if($(pagemenu_link).closest('.dropdown-menu').length>0) {
							if($('body').width() > 768) {
								$(pagemenu_link).closest('.dropdown').addClass('active');
							} else {
								$(pagemenu_link).closest('.dropdown').addClass('open');
							}
						} else {
							if($('.el-menu > header').hasClass('navbar-fheader')) $('#mobile-nav li.menu-has-children ul.dropdown-menu').hide();
							else if($('body').width() <= 768) $('#tpl-menu li.dropdown ul.dropdown-menu').hide();
						}

						if(menuVer06) {
							$('.el-menu .cl-moption-row').removeClass('active');
							$('.el-menu .cl-moption-row '+tmp_href).closest('.cl-moption-row').addClass('active');
							if($('.el-menu .cl-moption-row '+tmp_href).closest('.cl-moption-row[data-parent]').length > 0) $('.el-menu .cl-moption-row '+tmp_href).closest('.cl-moption-col').find('.cl-moption-row:not([data-parent])').addClass('active');

							if (b.ONE) {
								$('#mobile-nav li.menu-has-children').removeClass('open');
								$('#mobile-nav li.menu-has-children ul.dropdown-menu').hide();
								$('#mobile-nav '+tmp_href).closest('li.menu-has-children').addClass('open');
								$('#mobile-nav '+tmp_href).closest(' ul.dropdown-menu').show();
							}
						}

						if (!b.ONE) syncLegacyMobileMenuPageState(menu_name[0], tmp_url);

			            if($('.shopping-more-wrap').length > 0) $('.shopping-more-wrap').remove();
			            // console.log('pageMove', $.cookie('prev-forum-view'));
			            if(s[0] != 'forum' && $.cookie('prev-forum-view') === undefined) {
			            	// console.log('forum cookie');
			            	$.each(document.cookie.split(';'), function(index, cookie) {
								var name = cookie.split('=')[0].trim();
								if (name.indexOf('forum_') === 0) {
					                $.removeCookie(name, {path:'/'})
									// document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
								}
							});
				            }
				            $.removeCookie('prev-forum-view', {path:'/'});
							var continuePageDraw = function() {
									$('body').find('.galProjectCss').remove();
									if($('.popup').length) $('.popup').remove(); //clear Popup;
									if(b.SETTINGS.noError404 === true && !(b.MENULIST.indexOf(b.PAGE) > -1) && !b.ONE && !b.VIEW) { // page move
									window.location.href = '/';
									return false;
								}
								showPageCallback(showPage, function() {
									syncRenderUserLinksByMenuUid(b.SMENU, b.ONE, b.VIEW);
									var pgmove_vMode = (typeof $('.mobilepc_ch').attr('data-desktop-option')!='undefined') ? $('.mobilepc_ch').attr('data-desktop-option') : '';
									pgmove_vMode = $.mpcWeb.mpcGetVpmode(pgmove_vMode,b.SETTINGS);
									if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
										if(typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) $.mpcWeb.mpcWebhtml(pgmove_vMode,b.pageContent[b.PAGE],b.SETTINGS.zoom,'pagemove');
									}

									setTimeout(function() {
										if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
											if(b.ONE && !b.VIEW || (b.PAGE == b.MENULINK[0]) && !b.VIEW) setSitePopup();
											$.siteBanner.init(true,true);
										}

										if(b.VALIDPLAN && (b.VALIDTYPE == 'BN' || b.VALIDTYPE == 'SM')) {
											if(typeof b.SETTINGS.fnav != 'undefined' && !$.isEmptyObject(b.SETTINGS.fnav) && (typeof b.SETTINGS.qm_onoff == 'undefined')) {
												$.fnav.draw(b.SETTINGS.fnav);
											}
											if(typeof b.SETTINGS.qm_onoff != 'undefined' && b.SETTINGS.qm_onoff==true) {
												var quick_type = ($('body').width() > 768) ? 'pc' : 'mobile';
												if(!(b.PARENT.page != null && (quick_type=='mobile'))) {
													$.quickmenu.init(b.SID, b.PUBLISH,quick_type);
													mobileWebQuickmenuPosition(b,quick_type);
												} else {
													$(`.quick-menu-${b.SID}`).remove();
												}
											}
										}
										if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
											if(typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
												mobileWebfnavCheck(pgmove_vMode);
											}
										}
										
										// 원페이지, 갤러리 상세페이지에서 메뉴 클릭 시 페이지 이동 후 해당 메뉴로 이동하지 않고 상단 고정 Issue Fix (https://flow.team/l/1x7rX)
										if(typeof b.SID != 'undefined' && b.SID && b.SID == 'ronixinc') {
											if(location.hash) {
												var hash = decodeURIComponent(location.hash.substring(1));  
												console.log('해시 감지:', hash);
												
												setTimeout(function() {
													var $block = getRenderOnepagePageBlock(hash);
													
													if($block.length > 0) {
														var blockTop = $block.offset().top;
														var currentScroll = $(window).scrollTop();
														var threshold = 100;
														
														if(Math.abs(blockTop - currentScroll) > threshold) {
															console.log('스크롤 필요:', {current: currentScroll, target: blockTop});
															moveLinkPage(hash);
														} else {
															console.log('이미 근처에 있음, 스크롤 생략');
														}
													} else {
														console.error('블록 없음:', hash);
													}
												}, 500);
											}
										}

									}, 500);
								});

								if(typeof $.cookie('gallery-return-page') != 'undefined' && b.VIEW == '') {
									setTimeout(function() {
										restoreGalleryReturnTarget();
									}, 100);
								} else if(typeof $.cookie('gallery-item') != 'undefined' && b.VIEW == '') {
									setTimeout(function() {
										moveGallery($.cookie('gallery-item'));
									},500);
								} else if(typeof $.cookie('gallery') != 'undefined' && b.VIEW == '') {
									setTimeout(function() {
										moveGallery($.cookie('gallery'));
									},500);
								} else if(typeof $.cookie('forum-item') != 'undefined' && b.VIEW == '') {
									// console.log('fm_view', $.cookie('forum_content_view'));
									setTimeout(function() {
										if(typeof $.cookie('forum_content_view') != 'undefined'){
											var fm_view = $.cookie('forum_content_view');
											var fv = (fm_view !== undefined && fm_view)? fm_view.split('&'):array();
											var pid = (fv)? fv[0]:'';
											var row_id = (fv)? fv[1]:'';

											scrollToBlock('.element[data-id="' + $.cookie('forum-item') + '"] .tpl-forum-list-title[data-id="'+row_id+'"]', 1000);
											$.removeCookie('forum-item', { path: '/' });
											
											$('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="'+row_id+'"]').click();
											// $.removeCookie('forum_content_view', { path: '/', expires: 12 * 60 * 60 * 1000 });
										} else {
											scrollToBlock('.element[data-id="' + $.cookie('forum-item') + '"]', 1000);
											$.removeCookie('forum-item', { path: '/' });
										}
									}, 500);
								} else {
									var url = window.location;
									var pageMoveAOSScrollVersion = pageMoveAOSVersion;
									setTimeout(function() {
										moveScroll(0,url.href);
										if(hasPageMoveAOSPending() && pageMoveAOSScrollVersion == pageMoveAOSVersion) {
											pageMoveAOSScrollTriggered = true;
											finishPageMoveAOS();
										}
									},300);
								}
								if(hasPageMoveAOSPending()) {
									var fallbackMoveAOSVersion = pageMoveAOSVersion;
									setTimeout(function() {
										if(fallbackMoveAOSVersion != pageMoveAOSVersion || !hasPageMoveAOSPending()) return;
										pageMoveAOSScrollTriggered = true;
										finishPageMoveAOS();
									}, 1200);
								}
								if(typeof b.SETTINGS.google != 'undefined' && b.SETTINGS.google.length > 0) {
									var https_check = (location.protocol=='https:') ? 'https:' : 'http:',
										host_url = b.URL +  b.PAGE;

									host_url = (b.PARENT && b.PARENT.mode=='project') ? (host_url.replace(/,/g,"/view/")) : host_url;  

									if(b.SETTINGS.google.indexOf('UA-') > -1) ga('send', 'pageview', location.pathname);
									else if(b.SETTINGS.google.indexOf('G-') > -1) {
										gtag('config', b.SETTINGS.google, {
											page_title: b.TITLE,
											page_location: https_check + '//'+ b.HOST + host_url,
											page_path: host_url
										});
									}
									//else gtag('config', b.SETTINGS.google , {page_path : location.pathname});
									//console.log(https_check + '//'+ b.HOST + host_url);
									// console.log('google analytics send, pageview');
								}
								if(typeof b.SETTINGS.npay_setting != 'undefined' && b.SETTINGS.npay_setting.onoff == true && b.SETTINGS.npay_setting.naver_log.length > 0) {
									wcs_do();
									// console.log('naverpay log');
								} else {
									if(typeof b.SETTINGS.naver_log != 'undefined' && b.SETTINGS.naver_log.length > 0) {
										wcs.inflow();
										wcs_do(_nasa);
										// console.log('naver analytics send, pageview');
									}
								}
								if(typeof b.SETTINGS.gtag_event != 'undefined' && typeof b.SETTINGS.gtag_event.page != 'undefined' && b.SETTINGS.gtag_event.page.length > 0) {
									if(typeof b.SETTINGS.gtag_event.type != 'undefined' && b.SETTINGS.gtag_event.type == 'event' && b.SETTINGS.gtag_event.page == b.PAGE) {
										// console.log(b.SETTINGS.gtag_event);
										var v0 = b.SETTINGS.gtag_event.val[0],
											v1 = b.SETTINGS.gtag_event.val[1],
											v2 = b.SETTINGS.gtag_event.val[2];

										gtag(b.SETTINGS.gtag_event.type,v0,{v1:v2});
										// gtag(b.SETTINGS.gtag_event.type, b.SETTINGS.gtag_event.val[0], { b.SETTINGS.gtag_event.val[1] : b.SETTINGS.gtag_event.val[2] });
									}
								
								}

								// menu ver3 : fheader
								setTimeout(function() {
									if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();
								},400);


								// favicon refresh
								var favicon = b.RESOURCE + '/' + b.SID + '/' + b.SID + '-favicon.ico?_' + new Date().getTime();
								changeFavicon(favicon);

									if(typeof pageMoveCallback == 'function') pageMoveCallback();
									formTranslate(LANG);

								};

							var pageMoveConfVersion = pageMoveAOSVersion;
							loadPageMoveConf(requestedPage, (s[0] == 'forum' && b.VIEW)).done(function(data) {
								// Ignore stale responses after a newer draw or an aborted AOS transition.
								if(currentPageMoveDrawVersion !== pageMoveDrawVersion || pageMoveConfVersion !== pageMoveAOSVersion || requestedPage !== b.PAGE) return;
								if(applyPageConf(data) === false) {
									hidePageContentLoading();
									if(window.clTabmenu && typeof window.clTabmenu.finishPageChange == 'function') window.clTabmenu.finishPageChange();
									return false;
								}
								if(b.pageInitContent.hasOwnProperty(requestedPage)) property.INITPAGE = b.pageInitContent[requestedPage];
								scheduleTabmenuGroupPrefetch(requestedPage);
								continuePageDraw();
							}).fail(function() {
								if(currentPageMoveDrawVersion !== pageMoveDrawVersion || pageMoveConfVersion !== pageMoveAOSVersion || requestedPage !== b.PAGE) return;
								abortPageMoveAOS();
								hidePageContentLoading();
								if(window.clTabmenu && typeof window.clTabmenu.finishPageChange == 'function') window.clTabmenu.finishPageChange();
								$.processOFF();
							});
							}
				};
				History.Adapter.bind(window, 'statechange', function() {
					renderHistoryPage(b.ONE ? History.getState().url : window.location.href);
				});

				History.Adapter.bind(window, 'popstate', function() { // history.js suggests statechange but it has a bug with urls with hashes not firing statechange
					if(!b.ONE) {
						if(renderedHistoryUrl !== window.location.pathname + window.location.search) {
							renderHistoryPage(window.location.href);
						}
						return;
					}
	                var State = History.getState(),
	                	cUrl = new getLocation(State.url),
	                	bUrl = new getLocation(window.location.href);

	                if(b.ONE) {
	                	if(cUrl.href!=window.location.href) {
	                		if(b.PAGE!='index') {
	                			var link = (!b.PUBLISH) ? '/render/index' : bUrl.pathname;
								var url = new getLocation(link);
					        	golink(_this,url);
								history.pushState('', '', link + bUrl.hash);
	                		} else {
	                			// if(bUrl.hash) {
	                			// 	var go = (bUrl.hash).replace('#','');
	                			// 	moveLinkPage(go);
	                			// }
	                		}
	                	}
	                }
				});

	        })(window);

		    $('.dsgn-body').addClass('mode-render');
	    	//$.modalON();

			if(typeof b.SETTINGS == 'undefined') return;
			// if(typeof b.SETTINGS.rightClick == 'undefined' || b.SETTINGS.rightClick === false) return;
			if(!b.VALIDTYPE || b.VALIDTYPE == 'PK' || typeof b.SETTINGS.rightClick == 'undefined' || b.SETTINGS.rightClick === false) {
				b.SETTINGS.rightClick = false;
				return;
			}
		    $('body').on('contextmenu', function(event){ return false; });
			$('body').on('selectstart', '.element, .forum-view, .comment-list', function(event){ return false; });
	    	$('body').on('dragstart', '.element, .forum-view, .comment-list',  function(event){ return false; });

			// Route DOM changes through the shared AOS refresh scheduler.
			const observerCallback = function(mutationsList) {
				for (const mutation of mutationsList) {
					if (mutation.type === 'childList') {
						if(typeof scheduleBlockAOSRefresh == 'function') scheduleBlockAOSRefresh();
						break;
					}
				}
			};
			// MutationObserver 인스턴스 생성
			const observer = new MutationObserver(observerCallback);
			// 관찰할 옵션 정의
			const config = { 
			  	childList: true, 
			  	subtree: true
			};
			// 감지할 요소 선택
			const targetNode = document.querySelector('.dsgn-body');
			if (targetNode) {
			  	observer.observe(targetNode, config);
			}
	    });

		Pace.on('done', function() {
			/*shopping more create*/
			if($('.shopping-wrap').length && $('.shopping-wrap').height() >= 800 && $('.shopping-more').length == 0) {
				var more_txt = (LANG == 'ko') ? '상품정보 더보기' : 'MORE';
				var review_chk = ($('.cl-s-product-review').length > 0) ? true : false,
					qna_chk = ($('.cl-s-product-qna').length > 0) ? true : false;
				var colorSet = shopping_more_color,
					sm_font = (!colorSet) ? '' : colorSet.color,
					sm_bgColor = (!colorSet) ? '' : colorSet.background_color,
					sm_border = (!colorSet) ? '' : colorSet.border_color;
				$('.shopping-wrap').css('max-height','800px')
								   .css('overflow','hidden')
								   .after('<div class="shopping-more-wrap"><div class="shopping-more">'+more_txt+'</div></div>');
				$('.shopping-wrap').removeClass('open');
				if(sm_font) $('.shopping-more').css('color',sm_font);
				if(sm_bgColor) $('.shopping-more').css('background-color',sm_bgColor);
				if(sm_border) $('.shopping-more').css('border-color',sm_border);
				if(!review_chk && !qna_chk) $('.shopping-more-wrap').css('padding-bottom','100px');
			}
			
			var header_h = $('header').outerHeight();
			var menu_logo = $('.menu-logo-top');
			var menu_logo_h = (menu_logo.length > 0) ? menu_logo.outerHeight() : 0;
			$('.dsgn-body')[0].style.setProperty('--menu-logo-height', menu_logo_h+'px');
			$('.dsgn-body')[0].style.setProperty('--header-height', header_h+'px');

			setTimeout(function() { 
				$('body').removeClass('pace-disable'); 
			},500);
			if(typeof $.cookie('gallery-return-page') != 'undefined' && b.VIEW == '') {
				restoreGalleryReturnTarget();
			} else if(typeof $.cookie('gallery-item') != 'undefined' && b.VIEW == '') {
				moveGallery($.cookie('gallery-item'));
			}
			$.modalOFF();
			if(!property.ONE) {
				moveScroll(0);
			} else {
				// onepage index movescroll
				if(b.PAGE=='index' && b.MODE == 'publish' && !menuClickMove) {
					var bUrl = new getLocation(window.location.href),
						moveId = (bUrl.pathname).replace('/','');
					if(moveId != 'index') moveLinkPage(moveId);
				}
			}

			$.each($('.element'), function(k,v) {
				var checkNotSupported = false,
					not_supported_mode = '',
					check_video_version = true,
					bg_vid_gfyposter = (typeof $(this).find('.bgvid source.display').attr('src') != 'undefined') ? $(this).find('.bgvid source.display').attr('src') : '',
					vid_regex = /gfycat\.com/gi;
			
				if($(this).attr('data-type') == 'video' && typeof $(this).attr('data-playtype') == 'undefined' && (vid_regex.test(bg_vid_gfyposter))) {
					check_video_version = false;
					checkNotSupported = true;
					not_supported_mode = $(this).attr('data-type'),
					el_seq = $(this).attr('data-id');
				
					if(checkNotSupported) {
						var upgrade_check = (!check_video_version) ? false : true;
						$.notSupported.set(property.SID, el_seq, not_supported_mode, upgrade_check);
					}
				}
			});

		});

		// naverLogCallback(function() {
		// 	if("naver_log" in b.SETTINGS) {
		// 		if (!wcs_add) var wcs_add={};
		// 		wcs_add["wa"] = b.SETTINGS.naver_log;
		// 		if (!_nasa) var _nasa={};
		// 		wcs_do(_nasa);
		// 	}
		// });
		
		if(typeof pageMoveCallback == 'function') pageMoveCallback();
		formTranslate(LANG);

	    $('.dsgn-body').addClass('mode-render');

		var is_templates = (typeof property.SID != 'undefined') ? checkTemplateSite(property.SID) : false;

		//갤러리 블럭에서 카테고리가 비었습니다 문구가 영문 템플릿에서 한글로 나오는 이슈로 아래 코드 추가, 문제 시 삭제 or 위치변경
		if(is_templates && property.SID.indexOf('_en') > -1) LANG = 'en';

	    if(property.VALIDPLAN || is_templates) {
			$('body,.dsgn-body').removeClass('with-creatorlink');
	    } else {
	    	$('body,.dsgn-body').addClass('with-creatorlink');
	    }
	    // $('button.navbar-toggle').addClass('hide');
    	// (b.WRAP) ? $('.dsgn-body').addClass('tiny') : $('.dsgn-body').removeClass('tiny');

		var $tag = $('header');

		// 중복된 .header.el-menu 래퍼가 이미 존재하는지 확인
		var $parent = $tag.parent();
		if ($parent.is('.header.el-menu')) {
			// 이미 header를 감싸고 있는데 또 .header.el-menu가 감싸고 있다면, 외부 .header.el-menu 제거
			if ($parent.parent().is('.header.el-menu')) {
				$parent.unwrap();
			}
		} else {
			// 감싸는 div가 없을 경우만 새로 감쌈
			var _ready = (!$.isEmptyObject(property.SETTINGS.modoo || {})) ? '_ready' : '';
			var _elmenu = $('<div>', {
				'class': 'header el-menu ' + _ready,
				'data-el': 'el-menu',
				'data-id': 'menu',
				'data-name': 'menu'
			});
			$tag.wrap(_elmenu);
		}

		if($tag.is('.cl-nav')) $('.dsgn-body').before($('.header.el-menu'));

		changeBrokenImages($tag);

		$tag.removeClass('tpl-menu');
		if(b.ONE){
			if(b.VIEW) $tag.find('#site-home').attr('href',URI).removeClass('mini-home');
			else $tag.find('#site-home').attr('href','javascript:;').addClass('mini-home');
		} else $tag.find('#site-home').attr('href',URI).removeClass('mini-home');


		var isHeaderOldVer = !$.clnav.check();
		var isSidebar = $tag.hasClass('sidebar');
		var isSiteLock = b.SITELOCK;
		if(isHeaderOldVer) {
			if(isSidebar) {
				$('.dsgn-body').addClass('sidebar');
				$('.header.el-menu').addClass('sidebar');		
			} else if(b.HEADER) {
				$('header.navbar').addClass('transparent');
			}

			header_fixed = $('header.navbar').height();
			if($('header.navbar').css('background-color')=='rgba(0, 0, 0, 0)'
				&& $('header.navbar').css('background-image')=='none'
			) {
				$('header.navbar').css('background-color',$('dsgn-body').css('background-color'));
			}
		}


		if(isSidebar) {
			if($tag.hasClass('hide') && $('.dsgn-body').hasClass('sidebar'))
				$('.dsgn-body').removeClass('sidebar');

			// console.log(isSiteLock);
			if(isSiteLock == 'true') {
				$('.dsgn-body').addClass('site_lock');
			} else {
				$('.dsgn-body').removeClass('site_lock');
			}
		}
		
		// footer
		$('.footer-' + b.SID).addClass('el-footer').addClass('element').attr('data-type','footer');

	    $(window).on('scroll',function() {
	    	if($('.dsgn-body').hasClass('mobile-nav-active')) return false;

			if($(this).scrollTop() > 200) {
				$('#goto-top').addClass('show');
			} else {
				$('#goto-top').removeClass('show');
			}

	        if($('.dsgn-body').hasClass('sidebar')==false) {
	            fixedMenu();
	        }

	        if($(this).scrollTop() == 0 && $('header').hasClass('navbar-fheader')) {
				setTimeout(function() { $.fheader.position(); }, 200);
			}
	        scrollspy();
			
	        //parallax();

	    });

		function hasActiveGalleryVideo() {
			var gallery = $('.blueimp-gallery-display').data('gallery');
			return gallery && $(gallery.slides[gallery.getIndex()]).find('.video-content').length > 0;
		}

		$(window).on('orientationchange',function(){
			if($('.blueimp-gallery-display').length && !hasActiveGalleryVideo()) {
				var $slide = $('.blueimp-gallery .slides .slide'),
					play = $('.blueimp-gallery-playing').length,
					idx = 0;
				$.each($slide, function(i,v) {
		        	var trans = $(this).attr('style');
		        	if(trans.indexOf('translate(0px, 0px)') > 0) {
		        		idx = $(this).attr('data-index');
		        	}
				});

				var gallery = $('.blueimp-gallery-display').attr('id');

				$('#' + gallery + ' .close').click();
				$.processON();
				setTimeout(function() { 
					$.processOFF() ; 
					$('.gallery-item[data-index="' + idx + '"] a[data-gallery="#' + gallery + '"]').click(); 
					$('.layout-grid').eq(idx).find('a[data-gallery="#' + gallery + '"]').click(); 
					if(play) $('#' + gallery + ' .play-pause').click();
				}, 1000);
			}
		});

		var currentWindowWidth = $(window).width();
		$(window).resize(function () {
			$('.config-image-view').hide();
			if($('body').width() <= 768 && $('.dsgn-body').hasClass('sidebar')) {
				if($('header.navbar').hasClass('sidebar')) {
					cssSidebar('off');
				}
				//$('.dsgn-body').removeClass('sidebar').addClass('removed-sidebar');
			} else if ($('body').width() > 768 /*&& $('.dsgn-body').hasClass('removed-sidebar')*/) {
				if($('header.navbar').hasClass('sidebar')) {
					cssSidebar('on');
				}
				//$('.dsgn-body').removeClass('removed-sidebar').addClass('sidebar');
				var top = ($('.creatorlink-header').length == 1) ? '55px' : '0px';
				$('.el_0').css('margin-top',top);
				if($('.header-empty').length > 0) $('.header-empty').remove();
			}

            if( $('.header-empty').length > 0 && $('.header-empty').height() != $('.el-menu').height() ) {
            	$('.header-empty').css('height',$('.el-menu').height()+'px');
            }

			// menu ver3 : fheader
			if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();
			
	        if($('body').width() <= 768) {
	            if($('#tpl-menu li.active.dropdown').length > 0) $('#tpl-menu li.active.dropdown').removeClass('active');
	        } else {
	            if($('#tpl-menu li.active').closest('ul').hasClass('dropdown-menu')) $('#tpl-menu li.active').closest('li.dropdown').addClass('active');
	            $('#tpl-menu ul.dropdown-menu').not('#mobile-nav .dropdown-menu').removeAttr('style');
	        }

			if($('.element[data-type="video"] .lyoption[data-lyh]').length > 0) setLayoutHeight();

	        var vpmode_opt = $('.mobilepc_ch').attr('data-desktop-option'),
     	 	   	vpmode = vpmode_opt ? vpmode_opt : b.SETTINGS.viewportMode,
         	    vpModeOnoff = (property.SETTINGS.vpMode_onoff === true) ? true : false,
         	    checkFnav = ($('.fnav').length > 0 && vpmode=='mobile_web') ? true : false,
         	    WebType = $.mpcWeb.mpcCheckWebType();

	        if($('.fnav').length > 0) {
	            if($('body').width() <= 480) {
	            	if($('#cl-music-player-icon').length > 0) $('#goto-top,#cl-music-player-icon').addClass('movedOne');
	            } 
	        }

	        if(vpModeOnoff && WebType == 'MOBILE') {
				$.mpcWeb.mpcMusicandGoTop(checkFnav,vpmode);
				var device_type = ($('body').width() > 768) ? 'pc' : 'mobile';
				if(typeof $.quickmenu['quickmenu'] != 'undefined' && $.quickmenu['quickmenu']['img_type'][device_type.toLowerCase()]!='bottom_default') {
					var mpc_height = $('.mobilepc_ch').innerHeight(),
						add_height = ($('#cl-music-player-icon').length > 0) ? 45 : 30;
					$(`.quick-menu-${b.sid}.quickmenu`).css('bottom', mpc_height + add_height);	
				}
			}

	        fixedMenu();
	        scrollspy();
			$('.element[data-type="video"], .element[data-type="others"]').each(function() {
				resizeVideoIframe($(this));
			});

			//premium gallery setFixedscroll
			if($('.element[data-feature*=fixedscroll]').length > 0) gjs01SetFixedscroll($('.element[data-feature*=fixedscroll]').eq(0));
	        
	        if($('.fr-view').length) {
	            setForumWrap();
	        }

	        if($('.blueimp-gallery-display').length && !hasActiveGalleryVideo()) {
	            if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement) {
	                return; 
	            }

		        var $slide = $('.blueimp-gallery .slides .slide'),
		            play = $('.blueimp-gallery-playing').length,
		            idx = 0;
		        $.each($slide, function(i,v) {
		            var trans = $(this).attr('style');
		            if(trans.indexOf('translate(0px, 0px)') > 0) {
		                idx = $(this).attr('data-index');
		            }
		        });

		        var gallery = $('.blueimp-gallery-display').attr('id');

		        $('#' + gallery + ' .close').click();
		        $.processON();
		        setTimeout(function() { 
		            $.processOFF() ; 
		            $('.gallery-item[data-index="' + idx + '"] a[data-gallery="#' + gallery + '"]').click(); 
		            $('.layout-grid').eq(idx).find('a[data-gallery="#' + gallery + '"]').click(); 
		            if(play) $('#' + gallery + ' .play-pause').click();
		        }, 1000);
		    }
	        sitePopupResize();

	        if($('.element[data-type="contact"][data-type2="franchise map"]').length > 0) {
	        	let newWidth = $(window).width();
	        	if (currentWindowWidth !== newWidth) {
			        $('.element[data-type="contact"][data-type2="franchise map"]').each(function(idx, v){
		        		var el = $(v);
		        		fmapMobilePaging(el);
		        	});
			    }
			    
			    currentWindowWidth = newWidth;
	        }

			// if(typeof b.SETTINGS.qm_onoff != 'undefined' && b.SETTINGS.qm_onoff==true) {
			// 	var device_type = ($('body').width() > 768) ? 'pc' : 'mobile';
			// 	alert('resize')
			// 	$.quickmenu.setHTML($.quickmenu['quickmenu'], device_type);
			// }

			var header_h = $('header').outerHeight();
			$('.dsgn-body')[0].style.setProperty('--header-height', header_h+'px');

	        var checkFixTypeMenu = (typeof $('header.navbar-fheader').attr('data-fixtype') != 'undefined' && $('header.navbar-fheader').attr('data-fixtype')) ? true : false;
			if(b.VALIDPLAN && checkFixTypeMenu) {
	            if(window.innerWidth < 769) {
		            $('header.navbar[data-fixtype]').find('.navbar-brand').css('line-height','');
		            return false;
		        }
				setTimeout(function(){
					setFixedMenuCss(false);
				},80);
	        }
			if($('.element[data-aos], .element [data-aos]').length > 0) scheduleBlockAOSRefresh();
	    });
	    this.liveUpdate(b.SMENU);

	    var checkToggleShow = (!b.MENUCHECK.main && window.innerWidth > 768) ? false : true,
			loc_pathname = window.location.pathname,
	    	is_render = (loc_pathname.match(/^\/render/g)) ? true : false,
	    	is_templates = (typeof b.SID != 'undefined') ? checkTemplateSite(b.SID) : false;
	    // if(is_render && !is_templates) {
		// 	if(window.parent && window.parent != this && $('#previewmain', window.parent.document).length > 0) {
		// 		if($('#previewmain', window.parent.document).find('.preview-hand .active').is('#desktop, #tablet') && !b.MENUCHECK.main) checkToggleShow = false;
		// 	}
	    // }
	    // if(checkToggleShow) $('button.navbar-toggle').css('visibility','visible');

		//cross-origin 오류수정
		if (is_render && !is_templates) {
			try {
				if (window.parent && window.parent !== window && $('#previewmain', window.parent.document).length > 0) {
					if ($('#previewmain', window.parent.document).find('.preview-hand .active').is('#desktop, #tablet') && !b.MENUCHECK.main) {
						checkToggleShow = false;
					}
				}
			} catch (e) {
				console.warn('parent document 접근 불가(cross-origin)', e);
			}
		}

		if (checkToggleShow) {
			$('button.navbar-toggle').css('visibility', 'visible');
		}


		if(b.PAGE == 'psearch') $.psearch.view();

		$('[data-imglink="true"][attr-link]').live('click',function(e){
	    	if($(this).is('[attr-link=""]')) return false;
			if (isRenderLinkedMenuTarget(property.SMENU || [], $(this).attr('data-shlink-id'), $(this).attr('data-shlink'))) {
				e.preventDefault();
				e.stopImmediatePropagation();
				fallbackRenderUnavailableLink($(this));
				return false;
			}

		    var imgtarget = $(this).attr('data-target'),
		        imgshlink = $(this).attr('data-shlink'),
		        imgblank = $(this).attr('data-blank');

		    if(imgblank == '_blank') {
		        var openNewWindow = window.open('about:blank');
		            openNewWindow.location.href=imgshlink; 
		    } else {
		        location.href=imgshlink;
		    }
		});

		$('.menu-inner').on('scroll', function() {
	        $(this).next('.fh-line').show();
	        if($(this).scrollTop()==0) $(this).next('.fh-line').hide();
	    });

	    $("#mobile-nav #tpl-menu").on('scroll', function() {
	       	$(this).next('.fh-line').show();
	       	if($(this).scrollTop()==0) $(this).next('.fh-line').hide();
	    });

		$('.sitePopupTodayHide, .sitePopupClose').live({
			click: function() {
				if($(this).hasClass('sitePopupTodayHide')) $(this).find('input').click();
				var selectedPopup = $(this).closest('.modal-popup').attr('id');
				$('#' + selectedPopup).find('.popup-close').click();
			}
		});

		$('.popup-close').live({
		    click: function() {
		        var selectedPopup = $(this).closest('.modal-popup').attr('id'),
		            idx = $(this).closest('.modal-popup').attr('data-idx'),
		            ptime = $(this).closest('.modal-popup').attr('data-time'),
		            isTodayHide = $(this).closest('.modal-popup').find('.sitePopupTodayHide input').prop('checked'),
		            date = new Date();
		            
		        var ptime_val = {
					'always'    : 0,
					'onlyone'   : 365 * 24 * 60 * 60 * 1000,
					'week'      : 7 * 24 * 60 * 60 * 1000, 
					'day'       : 24 * 60 * 60 * 1000, 
					'12hour'    : 12 * 60 * 60 * 1000, 
					'6hour'     : 6 * 60 * 60 * 1000, 
					'2hour'     : 2 * 60 * 60 * 1000, 
					'1hour'     : 60 * 60 * 1000, 
					'30min'     : 30 * 60 * 1000, 
					'10min'     : 10 * 60 * 1000
		        };

		        if(isTodayHide) {
		        	date.setTime(date.getTime() + ptime_val['day']);
		        } else { 
		        	date.setTime(date.getTime() + ptime_val[ptime]);
		        }
		        $('#' + selectedPopup).fadeOut();
		        if(isTodayHide || (typeof ptime !='undefined' && ptime != 'always' && ptime != '')) { $.cookie(selectedPopup, true, { path: '/', expires: date}); }
		        else { $.removeCookie(selectedPopup, { path: '/' }); }
		    }
		});

		var decodeMoveScrollUrl = function(value) {
            if(typeof value == 'undefined' || !value) return '';

            var url = String(value);

            try {
                var decoded = decodeURIComponent(url);
                if(decoded !== url) return decoded;
            } catch(e) {}

            try {
                var escaped = escape(url);
                if(escaped.indexOf('%u') === -1) return decodeURIComponent(escaped);
            } catch(e) {}

            return url;
        };

		var loadedTabmenuSectionPage = '';
		var applyOnepageDirectMenuDestination = function(interval) {
			if(!b.ONE || !location.hash) return false;

			var hash = '';
			try {
				hash = decodeURIComponent(location.hash.replace(/^#/, ''));
			} catch(e) {
				hash = location.hash.replace(/^#/, '');
			}
			var sourcePage = String(hash || '').split('@')[0];
			var source = getRenderMenuPageMap(b.SMENU || [])[normalizeRenderMenuLinkPage(sourcePage)];
			if(!source || (!usesRenderResolvedMenuPolicy() && !source.link_uid)) return false;

			var destination = resolveRenderMenuDestination(b.SMENU || [], source);
			if(!destination || destination.type == 'invalid' || destination.type == 'cycle') return false;
			if(destination.type == 'page' && normalizeRenderMenuLinkPage(destination.value) == normalizeRenderMenuLinkPage(sourcePage)) return false;

			if(destination.type == 'page' || destination.type == 'bookmark') {
				var nextHash = destination.value;
				var nextUrl = location.pathname + location.search + '#' + nextHash;
				history.replaceState('', '', nextUrl);
				moveLinkPage(nextHash, interval, destination.type == 'bookmark');
			} else if(destination.type == 'url') {
				location.href = destination.value;
			} else if(destination.type == 'file') {
				var $fileLink = $('<a href="javascript:;" attr-flink="' + destination.value + '" style="display:none;"></a>').appendTo('body');
				$fileLink.trigger('click');
				setTimeout(function() { $fileLink.remove(); }, 0);
			} else if(destination.type == 'folder') {
				history.replaceState('', '', location.pathname + location.search);
				$(window).scrollTop(0);
			}
			return true;
		};

		var moveToLoadedTabmenuSection = function(page, interval) {
			page = String(page || '').split(',')[0];
			if(b.ONE || b.VIEW || !page) return false;
			if(loadedTabmenuSectionPage == page) return true;

			var $sectionTabmenu = getSiteTabmenuSectionByPage(page);
			var $sectionTarget = getRenderOnepagePageBlock(page);
			if(!$sectionTabmenu.length || !$sectionTarget.length) return false;
			loadedTabmenuSectionPage = page;

			var parentMenuUid = $sectionTabmenu.attr('data-parent-menu-uid') || '';
			if(window.clTabmenu && typeof window.clTabmenu.activateSectionPage == 'function') {
				window.clTabmenu.activateSectionPage(page, parentMenuUid);
			}
			$('html, body').stop(true, false);
			moveLinkPage(page, interval);
			return true;
		};

		var moveScroll = function(interval, loc) {
			if(b.VIEW && /^#comment-\d+$/.test(window.location.hash)) {
				if($.comment && typeof $.comment.focusNotification == 'function') $.comment.focusNotification();
				return;
			}
			if(typeof $.cookie('forum_content_view') != 'undefined') {
		    	if(window.location.href.indexOf('/forum/view/') == -1) $.removeCookie('forum_content_view', { path: '/', expires: 12 * 60 * 60 * 1000 });
		    	return false;
		    }
			// 상세페이지에서 돌아온 경우 메뉴 fragment 이동이 갤러리 복귀 위치를 덮어쓰지 않도록 한다.
			if (b.ONE && !b.VIEW && (typeof $.cookie('gallery-return-page') != 'undefined' || galleryReturnRestoreUrl == location.href)) return;
			if(applyOnepageDirectMenuDestination(interval)) return;
			var currentPage = String(b.PAGE || '').split(',')[0];
			if(moveToLoadedTabmenuSection(currentPage, interval)) return;
			var this_url = (typeof loc == 'undefined') ? document.URL : loc;
			var url = decodeMoveScrollUrl(this_url);
		    link = url.split('#').pop();

		    if($.inArray(link,b.MENULINK) > -1 && b.ONE && !b.VIEW) {
		        moveLinkPage(link,interval);
		        $.removeCookie('gallery', { path: '/' });
		        $.removeCookie('gallery-item', { path : '/' });
		    } else if (url.match(/\@/g)) {
		        link = url.split('\@').pop();
		        var bookmark_link = url.substr(url.lastIndexOf('/')+1);
		        if(link) moveLinkPage(bookmark_link,800,true);
		    } else {
		    	$(window).scrollTop(0);
				if(typeof syncBlockParallaxToCurrentScroll == 'function') {
					syncBlockParallaxToCurrentScroll();
				}
		    	setTimeout(function() {
					if(location.hash) {
						var hashArr = location.hash.split('#');
						var hash = hashArr[1];
						var hashseq = hashArr[2];
						if(hash && $('.element[data-name="' + hash + '"]').length) {
							var header_check = $("header").attr("data-fh-type");
							if (header_check != "sidebar") { var header_height = $("header").outerHeight(true); }	
							else {var header_height = 0;}														
							// $(window).scrollTop($('.element[data-name="' + hash + '"]').offset().top - header_height);

							if($('.tpl-forum-list-cont[data-id="' + hashseq + '"]').length == 0) {
								var offset_top = $('.element[data-name="' + hash + '"]').find('.list-item').offset().top;
								var win = $(window);
								var winHeight = win.height();
								win.scrollTop(offset_top - (winHeight / 2) + (header_height / 2));
							} else {
								var offset_top = $('.tpl-forum-list-cont[data-id="' + hashseq + '"]').closest('.list-item').offset().top - header_height;
								var screen_half = ($(window).height() - header_height) / 2;
								// $(window).scrollTop(offset_top)
								$(window).scrollTop(offset_top - screen_half)
							}	

							// console.log($('.tpl-forum-list-cont[data-id="72334"]').length);
						}
					}
				});
		    }
		}

		var moveBookmark = function(page, bookmark, interval, target) {
			var page_arr = (typeof page == 'undefined') ? new Array() : page.split('\,');
			var view = (page_arr.length > 1) ? page_arr[1] : '';

			interval = (typeof interval == 'undefined') ? 1200 : interval;
			target = (typeof target == 'undefined') ? '' : target;

			if( (view != '' && view == b.VIEW && !target) || (view == '' && !b.VIEW && page_arr[0] == b.PAGE && !target) ) {
				moveLinkPage(page_arr[0]+bookmark,interval,true);
			} else {
				var linkUrl = '';
				if(b.ONE) {
					linkUrl = (view.length>0) ? '/index/view/' + view : '/index';
					linkUrl = (!b.PUBLISH) ? '/render' + linkUrl + bookmark : linkUrl + bookmark;
				} else {
					var url_str = (view.length>0) ? page_arr[0] + '/view/' + view : page;
					linkUrl = (URI=='/') ? '/' + url_str + bookmark : URI + '/' + url_str + bookmark;  
				}

				if(target) {
					var openLinkPage = window.open('about:blank');
					openLinkPage.location.href=linkUrl;
				} else {
					var url = new getLocation(linkUrl);		        	
					golink(_this,url);
					// location.replace(linkUrl);
				}

			}
		}

		var requestMenuPageAccess = function(sourcePage, menuUid, callback) {
			var menuMap = getRenderMenuUidMap(property.SMENU || []);
			var sourceMenu = menuUid ? menuMap[menuUid] : null;
			if (!sourceMenu) sourceMenu = getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(sourcePage)] || null;
			var parentMenu = getTabmenuGroupByPage(sourcePage);
			var hasMenuLock = !!((sourceMenu && sourceMenu.lock) || (parentMenu && parentMenu.lock));
			if (!hasMenuLock) {
				setRenderTabmenuLockPending(sourcePage, false);
				callback();
				return;
			}

			var getLockMessage = function(data) {
				var lockType = data.lock_type || '';
				var errorType = (data.error_data && data.error_data.type) ? '.' + data.error_data.type : '';
				var text = $.lang[LANG]['render.menu-lock.' + lockType + '.text'] || $.lang[LANG]['render.menu-lock.denied'];
				if (data.menuLockMsg) text = data.menuLockMsg;
				if (lockType == 'umlevel' || lockType == 'grade') {
					text = $.lang[LANG]['render.menu-lock.' + lockType + '.text' + errorType]
						|| (lockType == 'grade' ? $.lang[LANG]['render.menu-lock.umlevel.text' + errorType] : '')
						|| text;
					if (errorType == '.lowerlevel') {
						var requiredValue = lockType == 'grade' ? data.error_data.grade : data.error_data.umlevel;
						text = text.replace(/\#/gi, $('<div>').text(String(requiredValue || '')).html());
					}
				}
				return text;
			};
			var getLockMenuPath = function() {
				var names = [];
				if (parentMenu && sourceMenu && parentMenu !== sourceMenu) {
					names.push(parentMenu.name || getRenderMenuPage(parentMenu));
				}
				if (sourceMenu) names.push(sourceMenu.name || getRenderMenuPage(sourceMenu));
				if (!names.length) names.push(sourcePage);

				var path = $.map(names, function(name) {
					return '<span class="menu-lock-menu-name">' + $('<div>').text(String(name || '')).html() + '</span>';
				}).join('<span class="menu-lock-menu-separator"> &gt; </span><wbr>');
				return '<strong class="menu-lock-menu-path">' + path + '</strong>';
			};
			var applyLockNoticeButtonColor = function(modal) {
				var settings = (property.SETTINGS && typeof property.SETTINGS == 'object') ? property.SETTINGS : {};
				var buttonColor = settings.menuLockPopupButtonColor || '#4789e7';
				modal.addClass('menu-lock-notice-modal');
				if (modal[0]) modal[0].style.setProperty('--menu-lock-popup-button-color', buttonColor);
				modal.find('.ok-button-dialog').each(function() {
					this.style.setProperty('border-color', buttonColor, 'important');
					this.style.setProperty('background-color', buttonColor, 'important');
				});
				return modal;
			};

			var showAccessDenied = function(data) {
				var modal = $(document.body).showModalFlat(
					$.lang[LANG]['config.information'],
					getLockMessage(data),
					true,
					false,
					'',
					'ok',
					'',
					'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0'
				);
				applyLockNoticeButtonColor(modal).addClass('menu-lock-denied-modal');
			};

			var showPasswordModal = function() {
				var passwordMessage = $.lang[LANG]['render.menu-lock.password.named-text'] || $.lang[LANG]['render.menu-lock.password.text'];
				passwordMessage = passwordMessage.replace('{{menu}}', getLockMenuPath());
				var modalContent = '<div class="menu-lock-password">'
					+ '<div class="menu-lock-password-content">' + passwordMessage + '</div>'
					+ '<div class="form-group">'
					+ '<input type="password" class="form-control" data-menu-lock-password placeholder="password">'
					+ '<button type="button" class="menu-lock-password-toggle" data-menu-lock-password-toggle aria-pressed="false" aria-label="' + $.lang[LANG]['render.menu-lock.password.show'] + '">'
					+ '<svg class="password-show-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 3C4.42 3 1.37 5.07 0 8c1.37 2.93 4.42 5 8 5s6.63-2.07 8-5c-1.37-2.93-4.42-5-8-5m0 8.25A3.25 3.25 0 1 1 8 4.75a3.25 3.25 0 0 1 0 6.5m0-5.2A1.95 1.95 0 1 0 8 9.95a1.95 1.95 0 0 0 0-3.9"/></svg>'
					+ '<svg class="password-hide-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m13.83 4.82-.88.88c.69.66 1.26 1.44 1.68 2.3a7.34 7.34 0 0 1-6.64 4.25c-.49 0-.98-.04-1.46-.14l-1.02 1.02q1.215.36 2.49.36a8.75 8.75 0 0 0 8-5.5c-.5-1.2-1.24-2.28-2.17-3.18m-5.38 5.4-1.21 1.21a3.482 3.482 0 0 0 4.17-4.17L10.2 8.46c-.18.88-.87 1.57-1.75 1.76m5.99-7.78-.88-.88-1.8 1.8A8.3 8.3 0 0 0 8 2.5 8.75 8.75 0 0 0 0 8a9.4 9.4 0 0 0 3.13 3.98l-1.57 1.58.88.89zm-8.4 6.64c-.19-.33-.29-.7-.29-1.07 0-1.24 1.01-2.25 2.25-2.25.38 0 .75.1 1.08.29L6.04 9.09ZM1.36 8A7.34 7.34 0 0 1 8 3.75c.96 0 1.92.19 2.81.56l-.83.83a3.43 3.43 0 0 0-1.97-.64c-1.93 0-3.5 1.57-3.5 3.5 0 .71.23 1.4.64 1.97l-1.1 1.1A8.2 8.2 0 0 1 1.37 8"/></svg>'
					+ '</button></div>'
					+ '<p class="error-text"></p>'
					+ '</div>';
				var submitting = false;
				var modal = $(document.body).showModalFlat(
					$.lang[LANG]['config.information'],
					modalContent,
					true,
					true,
					function() {
						if (submitting) return;
						var $input = modal.find('[data-menu-lock-password]');
						var password = $.trim($input.val());
						if (!password) {
							$input.focus();
							modal.find('.error-text').text('! ' + $.lang[LANG]['config.enter-password']);
							return;
						}
						submitting = true;
						$.post('/template/menuLockController/type/pw_check', {
							s: property.SMENU,
							sid: property.SID,
							page: sourcePage,
							pw: password,
							publish: property.PUBLISH
						}, function(result) {
							submitting = false;
							if (result && result.result) {
								$input.blur();
								modal.modal('hide');
								setRenderTabmenuLockPending(sourcePage, false);
								callback();
								return;
							}
							$input.focus();
							modal.find('.error-text').text('! ' + $.lang[LANG]['siteum.regexp.pw.invalid']);
						}, 'json').fail(function() {
							submitting = false;
							modal.find('.error-text').text('! ' + $.lang[LANG]['render.menu-lock.denied']);
						});
					},
					'cancel',
					'ok',
					'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0',
					true,
					function() {
						modal.find('[data-menu-lock-password]').blur();
					},
					function() {
						modal.find('[data-menu-lock-password]').focus().on('keydown', function(event) {
							if (event.keyCode == 13) {
								event.preventDefault();
								modal.find('.ok-button-dialog').trigger('click');
							}
						});
					}
				);
				applyLockNoticeButtonColor(modal).addClass('menu-lock-password-modal');
				modal.on('click', '[data-menu-lock-password-toggle]', function() {
					var $toggle = $(this);
					var $input = modal.find('[data-menu-lock-password]');
					var isVisible = $input.attr('type') == 'text';
					$input.attr('type', isVisible ? 'password' : 'text').focus();
					$toggle
						.toggleClass('is-visible', !isVisible)
						.attr('aria-pressed', !isVisible ? 'true' : 'false')
						.attr('aria-label', $.lang[LANG][isVisible ? 'render.menu-lock.password.show' : 'render.menu-lock.password.hide']);
				});
			};

			$.post('/template/menuLockController/type/lock_check', {
				s: property.SMENU,
				sid: property.SID,
				page: sourcePage,
				publish: property.PUBLISH
			}, function(data) {
				if (!data || data.error) {
					showAccessDenied(data || {});
					return;
				}
				if (data.result || !data.lock_type) {
					setRenderTabmenuLockPending(sourcePage, false);
					callback();
					return;
				}
				if (data.lock_type == 'password') {
					showPasswordModal();
					return;
				}

				var errorType = (data.error_data && data.error_data.type) ? data.error_data.type : '';
				var needsLogin = (data.lock_type == 'umlevel'
					&& $.inArray(errorType, ['', 'creatorlink', 'unlikesite']) > -1)
					|| (data.lock_type == 'grade'
					&& $.inArray(errorType, ['', 'nonmember', 'creatorlink', 'unlikesite']) > -1);
				if (!needsLogin) {
					showAccessDenied(data);
					return;
				}

				var returnUrl = location.pathname + location.search;
				if (property.ONE) returnUrl += '#' + sourcePage;
				else returnUrl += location.hash;
				var targetUrl = (property.PUBLISH ? '/' : '/render/') + sourcePage;
				if (property.ONE) {
					targetUrl = b.VIEW
						? (property.PUBLISH ? '/#' : '/render/index#') + sourcePage
						: location.pathname + location.search + '#' + sourcePage;
				}
				var loginMessage = $.lang[LANG]['render.menu-lock.login'];
				loginMessage = loginMessage.replace('{{menu}}', getLockMenuPath());
				var modal = $(document.body).showModalFlat(
					$.lang[LANG]['config.information'],
					loginMessage,
					true,
					true,
					function() {
						try {
							sessionStorage.setItem('cl_menu_lock_pending', JSON.stringify({
								page: sourcePage,
								menu_uid: menuUid,
								source_url: location.pathname + location.search + location.hash,
								target_url: targetUrl,
								publish: property.PUBLISH,
								created_at: new Date().getTime()
							}));
						} catch(storageError) {}
						location.href = '/_login?refer=' + encodeURIComponent(returnUrl);
					},
					'cancel',
					'ok',
					'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0',
					true
				);
				applyLockNoticeButtonColor(modal).addClass('menu-lock-login-modal');
			}, 'json').fail(function() {
				showAccessDenied({});
			});
		};

		var getRenderLinkPage = function($link) {
			if (!$link || !$link.length) return {page: '', menuUid: '', isMenu: false, destination: null};
			var menuMap = getRenderMenuUidMap(property.SMENU || []);
			var pageMap = getRenderMenuPageMap(property.SMENU || []);
			var menuUid = $link.attr('data-menu-link-id')
				|| $link.attr('data-menu-uid')
				|| $link.closest('[data-menu-link-id]').attr('data-menu-link-id')
				|| $link.attr('data-user-link-id')
				|| '';
			var sourceMenu = menuUid ? menuMap[menuUid] : null;
			var destination = sourceMenu ? resolveRenderMenuDestination(property.SMENU || [], sourceMenu) : null;
			if (sourceMenu && $link.data('missing-navigation-link')) {
				var defaultPage = getRenderMenuPage(sourceMenu);
				return {page: defaultPage, menuUid: menuUid, isMenu: true, destination: {type: 'page', value: defaultPage, menu: sourceMenu}};
			}
			if (destination && destination.type == 'linked-target') {
				return {page: '', menuUid: menuUid, isMenu: true, destination: destination};
			}
			if (destination && (destination.type == 'invalid' || destination.type == 'cycle')) {
				var fallbackPage = getRenderMenuPage(sourceMenu);
				if (fallbackPage) {
					handleMissingNavigationLink($link, getRenderDefaultMenuHref(fallbackPage, property.ONE, property.VIEW));
					return {page: fallbackPage, menuUid: menuUid, isMenu: true, destination: {type: 'page', value: fallbackPage, menu: sourceMenu}};
				}
			}
			if (destination) {
				return {
					page: destination.type == 'page' ? destination.value : '',
					menuUid: getRenderMenuUid(destination.menu) || menuUid,
					isMenu: true,
					destination: destination
				};
			}
			if (menuUid) return {page: '', menuUid: menuUid, isMenu: true, destination: null};

			var rawLink = $link.attr('data-user-link') || $link.attr('data-page') || $link.attr('href') || '';
			if (!rawLink || /^(?:javascript:|mailto:|tel:|sms:|callto:|facetime:|skype:|sip:)/i.test(rawLink)) {
				return {page: '', menuUid: '', isMenu: false, destination: null};
			}
			if (/^(?:https?:)?\/\//i.test(rawLink)) return {page: '', menuUid: '', isMenu: false, destination: null};

			var page = rawLink;
			if (page.indexOf('#') > -1) page = page.split('#').pop();
			else {
				page = page.split('?')[0].replace(/^\/render\/?/i, '');
				var renderBase = String(property.URL || '').replace(/^\/+|\/+$/g, '');
				if (renderBase && page.replace(/^\/+/, '').indexOf(renderBase + '/') === 0) {
					page = page.replace(/^\/+/, '').substr(renderBase.length + 1);
				}
			}
			page = normalizeRenderMenuLinkPage(page);
			var targetMenu = pageMap[page] || null;
			if (targetMenu) {
				var targetDestination = resolveRenderMenuDestination(property.SMENU || [], targetMenu);
				if (targetDestination && targetDestination.type == 'page') {
					return {
						page: targetDestination.value,
						menuUid: getRenderMenuUid(targetDestination.menu) || getRenderMenuUid(targetMenu),
						isMenu: true,
						destination: targetDestination
					};
				}
			}
			return {
				page: targetMenu ? getRenderMenuPage(targetMenu) : page,
				menuUid: getRenderMenuUid(targetMenu),
				isMenu: !!targetMenu,
				destination: null
			};
		};

		var moveRenderMenuLinkByClick = function(linkElement) {
			var $link = $(linkElement);
			if (!$link.length) return false;
			if (isRenderLinkedMenuTarget(property.SMENU || [], $link.attr('data-user-link-id'), $link.attr('data-user-link'))
				|| isRenderLinkedMenuTarget(property.SMENU || [], $link.attr('data-shlink-id'), $link.attr('data-shlink'))) {
				fallbackRenderUnavailableLink($link);
				return true;
			}
			var blank = $.inArray($link.attr('target'), ['_blank', 'blank']) > -1;

			var linked = getRenderLinkPage($link);
			if (linked.destination && linked.destination.type == 'linked-target') {
				fallbackRenderUnavailableLink($link);
				return true;
			}
			if (linked.destination && linked.destination.type != 'page') {
				if (linked.destination.type == 'url') {
					if (blank) window.open(linked.destination.value);
					else location.href = linked.destination.value;
				} else if (linked.destination.type == 'bookmark') {
					resolveMenuBookmark(linked.destination.value, property.SID, property.PUBLISH).done(function(bookmark) {
						var ownerPage = String(bookmark.page).split(',')[0];
						var owner = getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(ownerPage)];
						requestMenuPageAccess(ownerPage, getRenderMenuUid(owner), function() {
							menuClickMove = true;
							if (blank) {
								window.open(makeLinkUrl(bookmark.value, property.ONE, property.VIEW));
							} else if (property.ONE) {
								moveLinkPage(bookmark.value, 1200, true, true);
							} else {
								if (normalizeRenderMenuLinkPage(ownerPage) != normalizeRenderMenuLinkPage(property.PAGE)) markPageClickMove(ownerPage);
								moveBookmark(bookmark.page, '@' + String(bookmark.value).split('@').pop(), 1200);
							}
						});
					}).fail(function() { fallbackRenderMissingMenuLink($link); });
				} else if (linked.destination.type == 'file') {
					$.getJSON('/down/flink/get/id/' + linked.destination.value, {}, function(data) {
						if (!data || typeof data.data != 'object' || $.isEmptyObject(data.data)) {
							fallbackRenderMissingMenuLink($link);
							return;
						}
						var $fileLink = $('<a href="javascript:;" attr-flink="' + linked.destination.value + '" style="display:none;"></a>').appendTo('body');
						$fileLink.trigger('click');
						setTimeout(function() { $fileLink.remove(); }, 0);
					}, 'json').fail(function() { fallbackRenderMissingMenuLink($link); });
				}
				return true;
			}
			var page = linked.page;
			var parentMenu = getTabmenuGroupByPage(page);
			if (!page || !linked.isMenu) {
				if (blank && $link.attr('href')) window.open($link.attr('href'));
				return false;
			}
			if (blank) {
				window.open((property.PUBLISH ? '/' : '/render/') + encodeURIComponent(page));
				return true;
			}

			var parentMenuUid = getRenderMenuUid(parentMenu);
			var $tabmenu = $link.closest('.cl-tabmenu');
			if (!$tabmenu.length) $tabmenu = getRenderTabmenuBlocksByPage(page).filter(':not([data-tabmenu-sticky-clone])').first();
			var tabMode = $tabmenu.attr('data-tabmenu-mode') || 'page';
			var movePage = function() {
				if ($link.is('.clnav-sidemobile .clnav-sidemobile-banner-link')) {
					$.clnav.setMode('sidemobile-open', false);
				}

				if (parentMenu && tabMode == 'section' && getRenderOnepagePageBlock(page).length > 0) {
					if (window.clTabmenu && typeof window.clTabmenu.activateSectionPage == 'function') {
						window.clTabmenu.activateSectionPage(page, parentMenuUid);
					}
					menuClickMove = true;
					moveLinkPage(page, undefined, undefined, true);
					return;
				}

				var isOnepage = property.ONE == 1 || property.ONE === true;
				if (!isOnepage) {
					var href = property.PUBLISH
						? '/' + encodeURIComponent(page)
						: '/render/' + encodeURIComponent(page);
					markPageClickMove(page);
					golink(_this, new getLocation(href));
					return;
				}

				var currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
				var isOnepageHome = property.PUBLISH
					? currentPath == '/' || currentPath == '/index'
					: currentPath == '/render' || currentPath == '/render/index';
				if (property.VIEW || !isOnepageHome) {
					window.location.href = (property.PUBLISH ? '/#' : '/render/index#')
						+ encodeURIComponent(page);
					return;
				}

				if (parentMenu && window.clTabmenu
					&& typeof window.clTabmenu.activateOnepagePage == 'function'
					&& window.clTabmenu.activateOnepagePage(page, parentMenuUid)
				) {
					menuClickMove = true;
					moveLinkPage(page, undefined, undefined, true);
					return;
				}

				if (getRenderOnepagePageBlock(page).length > 0) {
					menuClickMove = true;
					moveLinkPage(page, undefined, undefined, true);
				}
			};

			requestMenuPageAccess(page, linked.menuUid, movePage);
			return true;
		};
		window.moveRenderMenuLinkByClick = moveRenderMenuLinkByClick;

		var moveLinkPage = function(link, interval, isblock, lockChecked) {
			if (/^@/.test(link)) {
				resolveMenuBookmark(link, property.SID, property.PUBLISH).done(function(bookmark) {
					var ownerPage = bookmark.page.split(',')[0];
					var owner = getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(ownerPage)];
					requestMenuPageAccess(ownerPage, getRenderMenuUid(owner), function() {
						var anchor = '@' + String(link).split('@').pop();
						if ($('.element[data-bookmark="' + anchor.substring(1) + '"]').length) {
							moveLinkPage(bookmark.value, interval, true, true);
						} else {
							markPageClickMove(bookmark.page);
							moveBookmark(bookmark.page, anchor, interval);
						}
					});
				});
				return;
			}
		    link = decodeURIComponent(link);
			if(typeof interval == 'undefined') interval = 1200;
			if(typeof isblock == 'undefined') isblock = '';

			var isBookmark = false;
			var bookmark_arr = new Array();
			if(link.match(/\@/g)) {
				isBookmark = true;
				bookmark_arr = link.split('\@');

				var check_link = true;
				var is_visible_menu = false;
				$.each(b.SMENU, function (idx, obj) {
					if(is_o_page == obj.name.replace(/ /g,'-')) {
						if(!obj.link) check_link = false;
						if(obj.display == 'on') is_visible_menu = false;
					}
					if(obj.children) {
						$.each(obj.children, function (i, v){
							if(is_o_page == v.name.replace(/ /g,'-')) {
								if(!v.link) check_link = false;
								if(v.display == 'on') is_visible_menu = false;
							}
						});
					}
				});

				var is_here = ($('.element[data-bookmark="' + bookmark_arr[1] + '"]').length > 0 ) ? true : false;
				var is_page = (b.PAGE.toLowerCase() == bookmark_arr[0].toLowerCase() || b.VIEW && b.VIEW == bookmark_arr[0]) ? true : false;
				var is_o_page = (bookmark_arr[0].indexOf(',') > -1 && !b.VIEW) ? bookmark_arr[0].substring(0, bookmark_arr[0].indexOf(',')) : (b.VIEW) ? 'index' : bookmark_arr[0];
				// var is_visible_menu = ($.inArray(is_o_page,b.MENULINK)>-1) ? true : false;
				// var check_link = ( $('#tpl-menu li a[href*="'+is_o_page+'"]').length > 0 && $('#tpl-menu li a[href*="'+is_o_page+'"]').text().trim().replace(/ /gi,'-') == is_o_page ) ? false : true;
				var is_link = (check_link && is_visible_menu && is_o_page != 'INTRO') ? true : false;
				var is_visible = (check_link && is_visible_menu && is_o_page != 'INTRO') ? true : false;

				if( ( !is_visible_menu && is_o_page!='index' ) ||
					( /*!is_page &&*/ ( is_link || is_visible ) ) ||
					( is_page && !is_here )
				)  {
					if(is_visible_menu == false) ;
					else return false;
				}
				link = 'element[data-bookmark="' + bookmark_arr[1] + '"]';

			}

			var pageName = isBookmark ? '' : link.replace(/^link-to-/, '');
			var navigationPage = isBookmark ? String(bookmark_arr[0] || '').split(',')[0] : pageName;
			var pageMenu = !isBookmark
				? getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(pageName)] || null
				: null;
			if (!isBookmark && !lockChecked && pageMenu) {
				requestMenuPageAccess(pageName, getRenderMenuUid(pageMenu), function() {
					moveLinkPage(link, interval, isblock, true);
				});
				return;
			}
			var tabmenuMoveTarget = null;
			if (navigationPage && window.clTabmenu) {
				if (typeof window.clTabmenu.activateOnepageNavigationPage == 'function') {
					window.clTabmenu.activateOnepageNavigationPage(navigationPage);
				} else if (typeof window.clTabmenu.activateOnepagePage == 'function') {
					window.clTabmenu.activateOnepagePage(navigationPage);
				}
				if (typeof window.clTabmenu.getOnepageNavigationTarget == 'function') {
					tabmenuMoveTarget = window.clTabmenu.getOnepageNavigationTarget(pageName);
				}
			}
			var moveTarget = isBookmark
				? $('.' + link)
				: (tabmenuMoveTarget ? $(tabmenuMoveTarget) : getRenderOnepagePageBlock(pageName));
			if(moveTarget.length == 0) return;

			if($.clnav.check()) {
				goToElement(moveTarget.first());
			} else {
				// oldver
				var header_fixed = ($('.dsgn-body').width() < 769) ? $('.el-menu .navbar-header').height() - 1 : $('#tpl-menu').height();
				if ($('header').hasClass('navbar-fheader')) header_fixed = $('header.navbar').outerHeight() - 1;

				var offset = ($('.dsgn-body').hasClass('sidebar')) ? 0 : -header_fixed;
				if ($('header.navbar').hasClass('disableOffset') && !moveTarget.first().hasClass('el_0')) offset = 0;
				offset = (window.innerWidth > 768) ? offset : -header_fixed;

				var sTop = moveTarget.offset().top + offset;
				if(moveTarget.is('[data-aos]') && !moveTarget.hasClass('aos-animate')) {
					const tr = moveTarget.css('transform');
					let moveY = 0;
					if (tr && tr !== "none") {
						const vals = tr.match(/-?\d+\.?\d*/g);
						moveY = parseFloat(vals[13] || vals[5] || 0); // 이미 음수/양수 포함됨

						sTop -= moveY;
					}
				}
				sTop = (isAosBlock && moveTarget.hasClass('el_0') == false && $('.menu-logo-top').length > 0 && $('.menu-logo-top').css('display')=='block') ? sTop + $('.menu-logo-top').outerHeight() : sTop;

				var duration = (typeof $('#tpl-menu').attr('data-duration') != 'undefined') ? parseInt($('#tpl-menu').attr('data-duration')) : ((isBookmark) ? 500 : 1000);
				if(clCheckBrowser('safari') && clCheckBrowser('mobile') || moveTarget.hasClass('el_0')) duration = 0;
				$('html, body').stop(true, false).animate({
					scrollTop: sTop
				}, duration, 'easeInOutQuart', function() {
					if(isAosBlock) {
						$.each($('.element'), function() {
							var aos = $(this).attr('data-aos-ch');
							$(this).attr('data-aos',aos);
							$(this).removeAttr('data-aos-ch');
						});
					}
				});

				var menuStr = (!isBookmark) ? pageName : bookmark_arr[0];
				setTimeout(function() {
					$('header #tpl-menu li a[href="#' + menuStr + '"]').closest('li').addClass('active').siblings().removeClass('active');
					if($('#mobile-nav #tpl-menu li').length) $('#mobile-nav #tpl-menu li a[href="#' + menuStr + '"]').closest('li').addClass('active').siblings().removeClass('active');
				},1100);
			}
		}

		$('.dsgn-body .cl-tabmenu .tabmenu-btn[data-page], .tabmenu-sticky-rail .cl-tabmenu .tabmenu-btn[data-page]').live('click', function(e) {
			if (property.VIEW) return;

			e.preventDefault();
			e.stopImmediatePropagation();
			moveRenderMenuLinkByClick(this);
			return false;
		});

		var resumeMenuLockPending = function(attempt) {
			var pending = null;
			try {
				pending = JSON.parse(sessionStorage.getItem('cl_menu_lock_pending') || 'null');
			} catch(storageError) {}
			if (!pending || !pending.page || new Date().getTime() - Number(pending.created_at || 0) > 600000) {
				try { sessionStorage.removeItem('cl_menu_lock_pending'); } catch(storageError) {}
				return;
			}
			if (!property.UMEMBER || property.UMEMBER.check_login !== true) return;

			var $pendingLink = $('[data-menu-link-id], [data-user-link-id], .tabmenu-btn[data-menu-uid][data-page]').filter(function() {
				if (pending.menu_uid && ($(this).attr('data-menu-link-id') == pending.menu_uid
					|| $(this).attr('data-user-link-id') == pending.menu_uid
					|| $(this).attr('data-menu-uid') == pending.menu_uid)
				) return true;
				return $(this).attr('data-page') == pending.page;
			}).first();
			var onepageTargetReady = !property.ONE || getRenderOnepagePageBlock(pending.page).length > 0;
			if ((!$pendingLink.length || !onepageTargetReady) && attempt < 20) {
				setTimeout(function() { resumeMenuLockPending(attempt + 1); }, 250);
				return;
			}
			try { sessionStorage.removeItem('cl_menu_lock_pending'); } catch(storageError) {}
			if (!$pendingLink.length) {
				$pendingLink = $('<a>')
					.attr('data-menu-uid', pending.menu_uid || '')
					.attr('data-page', pending.page);
			}
			moveRenderMenuLinkByClick($pendingLink[0]);
		};
		setTimeout(function() { resumeMenuLockPending(0); }, 300);

			var getParent = function(parent,id,page) {
		    if(id) {
		    	parent = (parent == 'forum') ? parent : 'project';
				$.ajax({
					url:'/template/get/parent/' + parent + '/id/' + id + '/sid/' + _this.b.SID + '/page/' + encodeURIComponent(page) + _this.b.param,
					type:'get',
					async:false,
                	cache: false,
					dataType:'json',
					success:function(data) {
						property.PRODINFO = (data.prod_onoff == "on") ? data.PRODINFO : '';
						_this.b.PARENT = data.PARENT;
						_this.b.COUNT = data.COUNT;
					}
				});
		    } else {
				property.PRODINFO = "";
				_this.b.PARENT = {};
				_this.b.COUNT = 0;
		    }
		}

		var showPageCallback = function(func,callback) {
		    func(b.MCSS, b.MSTYLE, b.MTAG, true);
		    if(typeof callback=='function') {
		    	callback();
		    }
		}

		var showPage = function (css, style, tag, prop) {
			if($('.fmcss').length > 0) $('.fmcss').remove();
		    $.each(style.children,function(k,v) {
		        if(k!='.dsgn-body') {
		            delete style.children[k];
		        }
		    });
    		elFooter();

			var isSidebar = $('.el-menu > header').hasClass('sidebar');
			var isHeaderOldVer = !$.clnav.check();
			if(isHeaderOldVer) {
				if(b.HEADER && b.PARENT.mode == 'shopping') b.HEADER = false;
				if(b.HEADER && !isSidebar) $('header.navbar').addClass('transparent');
	
				header_fixed = $('header.navbar').height();
				if($('header.navbar').css('background-color')=='rgba(0, 0, 0, 0)'
					&& $('header.navbar').css('background-image')=='none'
				) {
					$('header.navbar').css('background-color',$('dsgn-body').css('background-color'));
				}
			}

		    if(b.SETTINGS.sitePermit === 3) {
		    	var checkSiteLock = isSitePasswordLock();
		    } 

		    var is_lock_block = 'active';
			isMenuLock(function() {
				if(b.ISLOCK != 'true') elPush(prop);
				else {
					hidePageContentLoading();
					$('.el-footer').css('visibility', 'visible');
					$.processOFF();
				}
			});

			// menu active
			/* 190710 -  menu or sub-menu 일부 같을때 첫번째 메뉴에 active error 생겨서 주석 처리. */
			// if(b.PARENT.page) {
			// 	$('#tpl-menu li').find('a:contains("' + b.PARENT.page + '")').parent().addClass('active');
			// } else {
			// 	if(b.ONE) {
			// 		if(b.SMENU[0].display == 'off') $('#tpl-menu li').first().addClass('active');
			// 	} else if(b.PAGE) {
			// 		$('#tpl-menu li').find('a:contains("' + b.PAGE + '")').parent().addClass('active');
			// 	}
			// };

		    RENDER.setLoginout(b.LOGINOUT, b.SID, b.PUBLISH, b.PROFILEIMG);
		    $('body,html').animate({scrollTop: 0}, 300,'easeInOutQuart');
		}

		var loadPush = function(data) {
			// console.log(' page draw 02:: loadPush');
			window._blockMasonryResizeTargets = [];
			$('body').removeAttr('data-gjs');
			$('.dsgn-body .tabmenu-auto-block, .dsgn-body .element[data-type="tabmenu"]').not('[data-tabmenu-page-preserve]').each(function() {
				var $tabmenu = $(this);
				var $wrapper = $tabmenu.closest('.elem');
				if($wrapper.is('[data-tabmenu-page-preserve]')) return true;
				if($wrapper.length) $wrapper.remove();
				else $tabmenu.remove();
			});

			var deferred = $.Deferred();
			var pageID = b.PAGE.split(','),
				chgBG = false,
				tmpTag = '',
				currentPAGE = b.PAGE,
				default_t_css = '', default_m_css = '';

			var is_templates = checkTemplateSite(b.SID);
			
			var checkGalleryView = (b.VIEW && b.PAGE.match(/^forum,/g) === null) ? true : false,
				checkShoppingView = (b.VIEW && b.PARENT.mode == 'shopping') ? true : false,
				page_pos = 0,
				site_settings = (typeof b.SETTINGS != 'undefined' && b.SETTINGS) ? b.SETTINGS : {};

			if($('body').hasClass('openPopupBanner') && b.MENULINK[0] != currentPAGE) {
				$.siteBanner.init(false,true);
			}
			if(typeof $.clnav.s != 'undefined') $.clnav.init();

	        $('#el-empty').empty();
	        $('.gallery-popup, .psearch-block').remove();
	        b.COUNT = data.length;

			var check_modoo = $('.dsgn-body').hasClass('modoo') ? true : false,
				fl_data = {};
				
			if(check_modoo) {
				fl_data = draw_floating();
			}

			function drawData(idx, val) {
				// console.log(`drawData(${idx}, ${val})`);
				page_pos += 1;
				var tabmenuSectionPage = val.tabmenu_section_page || '';
				var elementPage = tabmenuSectionPage || currentPAGE;
				var tag = htmlspecialchars_decode(val.eltag,'ENT_QUOTES');
				var settings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {};
				var block_lang = (typeof settings.blocklang != 'undefined' && settings.blocklang) ? settings.blocklang : LANG;
				var checkGalleryListSample = false;
				var checkGalleryListEmpty = true;
				var fontload = [];

				if(val.type == 'project' && val.eltag.charAt(0) == '\<') tag = val.eltag;

				if(typeof val.fonts != 'undefined') {
					$.each(val.fonts, function(i,v) {
						if(b.ELFONTS.indexOf(i) < 0 && v) {
							b.ELFONTS.push(i);
							$('#loadfonts').append(v);
						}
					});
				}
				if(typeof val.webfonts != 'undefined' && val.webfonts) {
					$.each(val.webfonts, function(i2,v2) {
						if(b.ELFONTS.indexOf(i2) < 0 && v2) {
							b.ELFONTS.push(i2);
							WebFont.load({ google : { families : [ v2 ], display:'swap' }});
						}
					})
				}

				if($.inArray(val.type, ['gallery','shopping']) > -1) {
					if($('#el-empty').length === 0) $('body').append('<div id="el-empty" class="opacity: 0;"></div>');
					$('#el-empty').append($(tag));
					$('#el-empty').find('[data-loop="true"]').html('');

					var nodes = $(tag).find('[data-loop="true"]').children('.grid'),
						p = $('#el-empty').children(),
						g = p.clone().removeClass().addClass('galleryPL'+val.seq).addClass('gallery-popup'),
						i = [],
						view = $(tag).find('[data-loop="true"]').data('view'),
						g_number = $(tag).find("[data-loop='true']").data('gallery-no'),
						total = 0;

					var checkLoadmoreInLoop = ($(tag).find('[data-loop="true"] .loadmore-wrap').length) ? true : false;
					var glm = $(tag).find('.loadmore-wrap');

					$('#el-empty').after(g);
					$(g).after('<div class="gallery-empty"></div>');

					galleryEL[val.seq] = {
						'seq' : val.seq,
						'elname' : val.elname,
						'eltag' : tag,
						'folder' : val.folder,
						'mode' : val.mode,
						'elsettings' : val.elsettings,
						'feature' : val.feature,
						'type' : val.type,
						'type2' : val.type2,
						'searches' : val.searches
					};

					if(typeof view == 'undefined') view = 10;
					var cookie_page = 1,
						cookie_view = view,
						cookie_gallery_category = '',
						is_gc_cookie = (typeof $.cookie('gallery-category-'+val.seq) != 'undefined' && $.cookie('gallery-category-'+val.seq).length > 0) ? true : false;
            		var cookie_gallery_orderby = 'recent';

					var category_onoff = (typeof settings.category_display != 'undefined' && settings.category_display) ? settings.category_display : 'OFF';
					var gallery_sort = (typeof settings.gallery_sort != 'undefined' && settings.gallery_sort) ? settings.gallery_sort : 'default';
					if(val.mode != 'shopping' && gallery_sort == 'product') gallery_sort = 'default';
					// var adultonly_onoff = (typeof settings.adult_only != 'undefined' && settings.adult_only) ? settings.adult_only : 'OFF';
					
					if(typeof $.cookie('loadmore-' + val.seq) != 'undefined' && $.cookie('loadmore-' + val.seq).length > 0) {
						cookie_page = $.cookie('loadmore-'+val.seq);
						cookie_gallery_category = (typeof $.cookie('gallery-category-'+val.seq) != 'undefined') ? $.cookie('gallery-category-'+val.seq) : '';
	                    cookie_gallery_orderby = (typeof $.cookie('gallery-orderby-' + val.seq) != 'undefined') ? $.cookie('gallery-orderby-' + val.seq) : '';
						cookie_view = cookie_page * view;
					} else { 
						var checkCateHomeHide = (category_onoff == 'ON' &&
												typeof settings.category != 'undefined' && settings.category && 
												typeof settings.category_home_hide != 'undefined' && settings.category_home_hide) ? true : false;
						if(checkCateHomeHide) {
							var gc = settings.category.replace(/\|/g,'').split(',');
							cookie_gallery_category = gc[0];
							is_gc_cookie = true;

							$.cookie('gallery-catehome-' + val.seq, cookie_gallery_category, { path : '/', expires: 12 * 60 * 60 * 1000 });
						}
					}
					
					if(val.seq == 'all_products') {
					// 	cookie_page = (typeof $.cookie('gallery-page-all_products') !== 'undefined' && $.cookie('gallery-page-all_products') != '')? $.cookie('gallery-page-all_products') : 1;
						cookie_gallery_category = getAllProductsSortVal(settings);
					// 	cookie_view = cookie_page * view;
					} else {
						if(!property.VIEW) $.removeCookie('gallery-page-all_products', { path: '/' });
					}
					
					$.cookie('gallery-page-' + val.seq, cookie_page, { path : '/', expires: 12 * 60 * 60 * 1000 });
					$.cookie('gallery-category-' + val.seq, cookie_gallery_category, { path : '/', expires: 12 * 60 * 60 * 1000 });
	                $.cookie('gallery-orderby-' + val.seq, cookie_gallery_orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
					$.removeCookie('loadmore-' + val.seq, { path : '/' });  

					var checkGallerySVG = ($(tag).find('.gimg-svg-wrap').length > 0) ? true : false,
						checkGFrameTitleOFF = (val.mode == 'gallery' && (typeof settings.gframe_title_visible != 'undefined' && settings.gframe_title_visible == 'OFF')) ? true : false;

					var checkUseComment = checkUseCommentFunc(val.mode, val.eltag);
					var checkUseLike = checkUseLikeFunc(val.mode, val.eltag);

					var uri = getSearchURL();
					if (isObjectEmpty(uri) && _this.b.LUX && val.mode == 'shopping') {
						uri = val.searches.uri;
					}
					// if(uri.category_no == '') {
					// 	uri.category_no = (typeof settings.lux_category_no != 'undefined') ? settings.lux_category_no : '';
					// }
					
					var res;
					
					$.ajax({
						url: '/template/gallery/list/pid/' + val.seq + '/sid/' + b.SID + '/spage/' + elementPage + '/view/' + cookie_view + param,
						data: { g_mode: val.mode,  visible: true, sfl: 'category', stx: cookie_gallery_category, uri : uri, only : val.only_category, orderby: cookie_gallery_orderby},
						dataType: 'json',
						type: 'POST',
						async: false,
						cache: false,
						success: function (data) {
							var check_only_cate = (typeof data.only_category != 'undefined' && data.only_category === true) ? true : false;
							if(check_only_cate) {
								localStorage.setItem('searches',JSON.stringify(new Array(val.searches.uri[0])));
							}
	
							res = data;
							$.each(data.list, function (idx, v) {
								i.push(v);
							});
							total = (typeof data.total.list_total == 'undefined') ?  data.total : data.total.list_total;
							cookie_view = ( cookie_view > total ) ? total : cookie_view;
							// cookie_view = (cookie_view < total) ? cookie_view : total;

							if( total > 0 ) checkGalleryListEmpty = false;
							if( i.length>0 || (i.length==0 && is_gc_cookie) ) {
								var loop_count = nodes.length, item_index = 0;
								var elem = [];
								$.each(data.list,function(index,v) {
									loop_pos = index%loop_count;
									c = nodes[loop_pos];
                                	var isTitle = (v.title.length > 0) ? true:false;

									$(c).find('.non_text').removeClass('non_text');
									if(val.mode != 'shopping') {
										if(v.title.length==0) $(c).find('.figure.title').removeClass('non_text').addClass('non_text');
										if(v.caption.length==0) $(c).find('.figure.caption').removeClass('non_text').addClass('non_text');
									}

									v.title = (v.title.length>0) ? v.title : $.lang[block_lang]['editor.block.gallery.sample.title'];
									v.caption = (v.caption.length>0) ? v.caption : $.lang[block_lang]['editor.block.gallery.sample.caption'];

									$(c).addClass('gallery-item').attr('data-index',index).attr('data-seq',v.seq);
									$(c).attr('data-gallery-product-url', val.seq == 'all_products' ? (v.product_url || '') : '');
									
									var vgsettings = (typeof v.gsettings != 'undefined' && v.gsettings) ? $.parseJSON(v.gsettings) : {},
										img_path = (typeof vgsettings['storage'] != 'undefined') ? vgsettings['storage'] : _this.b.RESOURCE + '/' + _this.b.SID + '/',
										img_original = (typeof vgsettings['storage'] != 'undefined') ? img_path + '1920/' : img_path;

									var folder = (val.folder == 0) ? '' : val.folder + '/',
										src = getServeImage(v.image,val.folder,img_path),
										src_s0 = getServeImage(v.image,'0',img_path);
									$(c).attr('data-default-gallery-href', val.mode == 'gallery' ? src_s0 + '?gpos=' + v.pos : '');
									if($(c).find('img').length > 0) $(c).find('img').attr('src',src);
									if(val.mode == 'shopping') {
										if($(c).find('img').length > 0) $(c).find('img').attr('alt',v.title);
									} else {										
 									    alt_replace	= v.alt.replace(/\s+|\n+/g, '-');  
		    	          				alt_replace.replace(/-+/g, '-')	
										if($(c).find('img').length > 0) $(c).find('img').attr('alt',alt_replace);										
									}
									ensureGalleryResponsiveImageClass($(c), v.image_fallback);
									if($(c).find('.g-img').length > 0) $(c).find('.g-img').css('background-image', 'url('+src+')');

									if(checkGallerySVG) {
										var gimgSVG = $(c).find('.gimg-svg-wrap svg');
										gimgSVG.find('pattern').attr('id','gimgSvg_'+val.elname+'_'+index);
										gimgSVG.find('image').attr('xlink:href', src);
										gimgSVG.find('polygon, path').attr('fill', 'url(#gimgSvg_'+val.elname+'_'+index+')');
									}

									var gallery_menu_link = resolveRenderGalleryMenuLink(vgsettings, _this.b.SMENU),
										glink = gallery_menu_link.link,
										glink_target = (typeof vgsettings['glink_target'] != 'undefined' && vgsettings['glink_target']) ? vgsettings['glink_target'] : '',
										glink_uid = gallery_menu_link.uid;

									if(glink) {
										if(glink.match(/^\@/g) !== null) {															// link-type: link-bookmark ==> a[attr-bookmark]
										} else if(glink.match(/^flink\@[0-9]/gi) !== null) {										// link-type: link-file     ==> a[attr-flink]
											glink_target = '';
										} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {	// link-type: link-menu     ==> a[data-user-link]
										} else {																					// link-type: link-out      ==> a[attr-link]
											if(checkBase64Encode(glink)) glink = Base64.decode(glink);
										}
									}

									var entry =	(property && property.CONTENTS && property.CONTENTS['el' + v.pid]) || (property && property.CONTENTS && property.CONTENTS[String(v.pid)]) || null;
									var elsettingsRaw = entry && entry.element ? entry.element.elsettings : null;
									var elsettingsObj = elsettingsRaw;

									if (typeof elsettingsRaw === 'string') {
										try { elsettingsObj = JSON.parse(elsettingsRaw); }
										catch (e) { console.error('[ERR] elsettings JSON 파싱 실패:', e, elsettingsRaw); elsettingsObj = {}; }
									}

									var gallery_page_chmod = elsettingsObj && elsettingsObj.gallery_page_chmod || null;
									var umgrade = property && property.UMGRADE ? (property.UMGRADE.seq || property.UMGRADE.grade_id || null) : null;
									if (typeof gallery_page_chmod === 'string') {
										try { gallery_page_chmod = JSON.parse(gallery_page_chmod); }
										catch (e) { gallery_page_chmod = gallery_page_chmod ? gallery_page_chmod.split(',') : []; }
									}
									gallery_page_chmod = $.isArray(gallery_page_chmod) ? $.map(gallery_page_chmod, function(v) { return String(v); }) : [];
									umgrade = (umgrade !== null && typeof umgrade != 'undefined') ? String(umgrade) : null;

									// console.log({ gallery_page_chmod, umgrade });

									$(c).find('a').removeAttr('data-gallery').removeAttr('data-user-link').removeAttr('data-user-link-id').removeAttr('attr-bookmark').removeAttr('attr-link').removeAttr('attr-flink');
									$(c).removeClass('noneShoppingGrade').removeAttr('data-shopping-grade-msg');
									if (isShoppingGradePriceHidden(v) && property['SITEUM'] >= 1) {
										$(c).addClass('gallery-item').addClass('nonePrice');
										$(c).find('a').attr('href', '#');
									} else {
										if(isShoppingGradeBlocked(v, val.seq == 'all_products' ? settings : elsettingsObj, property)) { //쇼핑등급
											$(c).addClass('gallery-item').addClass('noneShoppingGrade');
											$(c).attr('data-shopping-grade-msg', getShoppingGradeBlockedMessage(v));
											$(c).find('a').attr('href', '#');
										} else {
											if(glink) {
												var glink_val = makeLinkUrl(glink, b.ONE, b.VIEW);
												$(c).find('a').attr('href',glink_val);

												if(glink.match(/^\@/g)) {
													$(c).find('a').attr('attr-bookmark',glink.replace(/^\@/g,''));
												} else if(glink.match(/^flink\@[0-9]/g) !== null) {
													$(c).find('a').attr('attr-flink',glink.replace(/^flink\@/g,''));
												// IE ERROR_includes__H.20210603
												// } else if(_this.b.MENULIST.includes(glink.replace(/ /g,'-'))) {
												} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {
													$(c).find('a').attr('data-user-link',glink_val);
													if(glink_uid) $(c).find('a').attr('data-user-link-id',glink_uid);
												} else {
													$(c).find('a').attr('attr-link',glink);
												}
											} else {
												if (val.mode == 'gallery') {
													src_s0 = src_s0 + '?gpos='+v.pos;

													$(c).find('a').attr('href', src_s0);
													$(c).find('a').attr('data-gallery', '#gframe-' + val.seq);
												} else {
													if(val.seq == 'all_products') {
														$(c).find('a').attr('href', v.product_url);
													} else {
														if(_this.b.LUX) $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/_product/' + v.seq);
														else $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/' + elementPage + '/view/' + v.seq);
							
														// $(c).find('a').attr('href', ((URI=='/') ? '' : URI) + '/' + b.PAGE + '/view/' + v.seq);
													}		
												}
											}
										}
									}

									if(glink_target == '_blank') $(c).find('a').attr('target','_blank');
									else $(c).find('a').removeAttr('target');

									if(checkGFrameTitleOFF || !isTitle) $(c).find('a').attr('data-title', '');
									else $(c).find('a').attr('data-title', v.title);

									// if(adultonly_onoff == 'ON') $(c).addClass('adultonly');

									// caption
									var ftitle = $(c).find('h5.figure'),
										fcaption = $(c).find('p.figure').not('.comment'),
										fdatetime = $(c).find('.figure.datetime'),
										fhashtag = $(c).find('.figure.hashtag'),
										fbrand = $(c).find('.figure.brand'),
										fprice = $(c).find('.figure.price'),
										freview = $(c).find('.figure.review'),
										fcomment = $(c).find('.figure.comment'),
										flike = $(c).find('.figure.like'),
										fbasket = $(c).find('.figure.basket');

									$(c).find('figcaption').removeClass('hide');
									if (v.title || v.caption) {					
										var gallery_caption = v.caption;
										gallery_caption = gallery_caption.replace(/\n/g,'<br />');

										ftitle.html(v.title);
										fcaption.html(gallery_caption);
										if(fdatetime.length > 0) fdatetime.text(v.datetime);
										if(fhashtag.length > 0) fhashtag.text(v.hashtag);
									}

			                        if(g_number) {
			                            var g_index = String(index + 1),
			                                g_num = g_index.padStart(g_number, '0');
			                            $(c).find('.figure.number').text(g_num);
			                        }

									if(fbrand.length > 0) {
										var fbrand_name = (typeof v.brand_name != 'undefined' && v.brand_name) ? v.brand_name : '';
										fbrand.html(v.brand_name);
									}

									if(val.mode == 'shopping' || val.seq == 'all_products') {
										fcomment.addClass('hide');
										flike.addClass('hide');
										v.price = typeof v.price != 'undefined' ? parseFloat(v.price) : 0;
										v.sale = typeof v.sale != 'undefined' ? parseFloat(v.sale) : 0;
										var productGradeOnOff = getShoppingGradeProductGradeOnOff(v);
										$(c).attr('data-editor-grade-price-enabled', productGradeOnOff).attr('data-config-grade-price-enabled', productGradeOnOff);
										var checkPriceHidden = isShoppingGradePriceHidden(v),
											base_gallery_price = (v.price && !checkPriceHidden) ? v.price : 0,
											base_gallery_sale_price = (typeof v.sale != 'undefined' && v.sale > 0 && v.sale > v.price && !checkPriceHidden) ? v.sale : 0,
											gallery_price = base_gallery_price,
											gallery_sale_price = base_gallery_sale_price,
											gallery_sale_per = (typeof v.sale_per != 'undefined' && v.sale_per && !checkPriceHidden) ? v.sale_per+'%' : '',
											grade_price_display = settings.grade_price_display == 'ON',
											grade_discount_grade = getShoppingGradePreviewDiscountGrade(data.grade),
											grade_discount_applied = false,
											grade_gallery_price = 0,
											product_soldout = '품절',
											product_no_sale = (typeof settings.sh_soldout == 'string') ? settings.sh_soldout : '구매불가',
											product_status = '';
										if (
											!checkPriceHidden &&
											isShoppingGradeProductGradePriceEnabled(v)
										) {
											grade_gallery_price = calcShoppingGradeDisplayPrice(base_gallery_price, grade_discount_grade);
											grade_discount_applied = grade_gallery_price !== null;
										}
										if(v.status == 'off' && !checkPriceHidden) {
											product_status = '<span class="cl-sh-soldout">' + product_no_sale + '</span>';
										} else if(v.quantity_on == 'on' && v.quantity < 1 && !checkPriceHidden) {
											product_status = '<span class="cl-sh-soldout">' + product_soldout + '</span>';
										}

										$(c).find('.cl-sh-soldout').remove();
										if(product_status != '') $(c).attr('data-soldout',true);
										else $(c).removeAttr('data-soldout');

										$(c).find('.product-badge').remove();
										product_status += drawBadgeList(v.use_badge, data.badge_settings);

										$(c).find('.cl-sh-limit').remove();
										if(v.status == 'lim') {
		                                    if(v.sale_now == false) {
		                                        var product_limit = '<p class="cl-sh-limit">상품 구매 가능 기간이 아닙니다.</p>';
					                            if(freview.length > 0) {
					                                freview.after(product_limit);
					                            } else {
					                                $(c).find('figcaption:not(.top) .figure:last-child').after(product_limit);
					                            }
		                                    }
		                                }

										if($(c).find('ul.figure.price').length > 0) {
											// var price_off = (v.sale_price > 0 && v.sale_price > v.price) ? 100 - Math.floor((v.price / v.sale_price) * 100) : 0,
											// 	off_str = (price_off > 0) ? price_off + '% ' : ''
											var off_str = (v.sale_rate > 0) ? v.sale_rate + '% ' : '';
											if(!_this.b.LUX) off_str = gallery_sale_per;
											if(!off_str && gallery_sale_price > 0 && gallery_price > 0 && gallery_price < gallery_sale_price) {
												var price_off = Math.round(((gallery_sale_price - gallery_price) / gallery_sale_price) * 100);
												off_str = (price_off > 0) ? price_off + '% ' : '';
											}
											//Ver2
											if(!checkPriceHidden) {
												var $priceWrap = $(c).find('ul.figure.price'),
													$priceVal = $priceWrap.find('.price-val'),
													$priceSale = $priceWrap.find('.price-sale'),
													$priceSalePer = $priceWrap.find('.price-sale-per');
												$priceWrap.find('.sp-price, .grade-discount-price').remove();
												if($priceSale.length > 0 && $priceSalePer.length == 0) {
													$priceSale.after('<li class="price-sale-per hide"></li>');
													$priceSalePer = $priceWrap.find('.price-sale-per');
												}
												$priceWrap.css({display:'', flexDirection:'', alignItems:''});
												$priceVal.css({order:'', display:''});
												$priceSale.css({order:'', display:'', marginRight:''});
												$priceSalePer.css({order:'', display:'', marginLeft:'', marginTop:''});
													$priceVal.html('￦' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
												$priceVal.removeClass('hide');

												if(gallery_sale_price > 0 && gallery_price < gallery_sale_price) {
													$priceSale.html('￦' + gallery_sale_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
														$priceSalePer.html(off_str);
													$priceSale.removeClass('hide');
														$priceSalePer.removeClass('hide');
													if(!grade_discount_applied && _this.b.LUX && (v.hashtag).indexOf('특가세일') > -1 && $(c).find('ul.figure.price .sp-price').length == 0) {
														$(c).find('ul.figure.price .price-sale').after('<li class="sp-price">특가세일</li>');
													}
												} else {
													$priceSale.addClass('hide').html('');
													$priceSalePer.addClass('hide').html('');

												}
												
												if(grade_price_display && grade_discount_applied) {
													$priceWrap.append('<li class="grade-discount-price"><span class="grade-discount-price-value">￦' + grade_gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + '</span><span class="grade-discount-price-label">나의 할인가</span></li>');
												}

												$(c).find('ul.figure.price .price-unit-pricing').remove();
												if(v.product_unit_str) {
													$(c).find('ul.figure.price').append(`<li class="price-unit-pricing">${v.product_unit_str}</li>`); // 단위당 가격
												}
											} else {
												$(c).find('ul.figure.price .price-val').html('￦0');
												$(c).find('ul.figure.price .price-val').addClass('hide');
											}
											if(val.seq == 'all_products' && checkPriceHidden) $(c).find('ul.figure.price').html('');
											if(product_status) $(c).find('ul.figure.price').append('<li>'+product_status+'</li>');

											var badge_size = getBadgeSize(data.badge_settings);
											$(c).find('.cl-sh-soldout').removeClass('badge-small badge-medium badge-large');
											$(c).find('.cl-sh-limit').removeClass('badge-small badge-medium badge-large');
											if(badge_size) {
												$(c).find('.cl-sh-soldout').addClass(badge_size);
												$(c).find('.cl-sh-limit').addClass(badge_size);
											}
										} else {
											//Ver1
											if(fprice.length == 0) fprice = fcaption;
											
											if(checkPriceHidden) fprice.html('');
											else fprice.html('<span class="figure-krw">￦</span>' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + product_status);
										}

										if($(c).find('ul.figure.review').length > 0) {
											var gallery_review = (v.review_onoff && v.review_cnt) ? v.review_cnt : 0;
											if(gallery_review > 0) {
												$(c).find('ul.figure.review, ul.figure.review li').removeClass('hide');
												$(c).find('ul.figure.review .figure-review-cnt').html(gallery_review);
												$(c).find('ul.figure.review .figure-review-score').html(v.review_score);
											} else {
												$(c).find('ul.figure.review, ul.figure.review li').addClass('hide');
												$(c).find('ul.figure.review .figure-review-cnt, ul.figure.review .figure-review-score').html('');
											}
										}

										if(fbasket.length > 0) {
											var checkOldBlock = ($(c).find('.figure.basket[data-oldver="true"]').length > 0) ? true : false,
												checkOldverBasket = (typeof settings.field_oldver != 'undefined' && settings.field_oldver && settings.field_oldver.indexOf('basket') > -1) ? true : false,
												checkDisabledBasket = (typeof settings.field_disable != 'undefined' && settings.field_disable && settings.field_disable.indexOf('basket') > -1) ? true : false;
											if(v.basket_off || v.shopping_grade_hidden == 'ON') fbasket.addClass('cannotby hide');
											else if(val.seq == 'all_products') fbasket.removeClass('hide');
											else if(checkDisabledBasket || (!checkDisabledBasket && checkOldBlock && !checkOldverBasket)) fbasket.addClass('hide');
											else if(property.VALIDTYPE != 'SM') fbasket.addClass('hide');
											else fbasket.removeClass('hide');
										}

									} else {
										fbrand.addClass('hide');
										fprice.addClass('hide');
										freview.addClass('hide');
										fbasket.addClass('hide');

										if ( checkUseComment 
											&& settings.comment_display == 'ON'
											&& !(settings.field_disable !== undefined && settings.field_disable.indexOf('comment') > -1)
											&& fcomment.length > 0
											&& (typeof v.comment_cnt != 'undefined' && v.comment_cnt > 0)
										) {
											fcomment.removeClass('hide');
											fcomment.find('.figure-comment-cnt').html(v.comment_cnt);
										} else {
											fcomment.addClass('hide');
											fcomment.find('.figure-comment-cnt').empty();
										}
			
										if ( checkUseLike 
											&& (settings.like_display !== undefined && settings.like_display != 'N')
											&& !(settings.field_disable !== undefined && settings.field_disable.indexOf('like') > -1)
											&& flike.length > 0
										) {
											flike.removeClass('hide').find('.figure-like-cnt').html(0);
											if(v.like !== undefined) {
												flike.find('.figure-like-cnt').html(v.like.cnt);
												if (v.like.own && v.like.cnt > 0) flike.attr('data-like', v.seq).addClass('active');
											}
										} else {
											flike.addClass('hide');
										}
									}
									
									if(val.mode == 'gallery') {
										if(index < cookie_view) {
											$(p).find('[data-loop="true"]').append($(c)[0].outerHTML);
										} else {
											$(c).find('figure').remove();
											$(g).find('[data-loop="true"]').append($(c)[0].outerHTML);
										}
										if (total == 2) {
											$(c).find('figure').remove();
											$('.gallery-empty').append($(c)[0].outerHTML);
										}
									} else {
										$(p).find('[data-loop="true"]').append($(c)[0].outerHTML);
									}

								});
								
							} else {
								checkGalleryListSample = true;
								if(val.mode=='project' && b.TEMPLATE == false) {
									nodes.addClass('gallery-item');
									nodes.find('a').attr('href', ((URI=='/') ? '' : URI) + '/' + elementPage + '/view/template').removeAttr('data-gallery').find('img').attr('data-index',0);
								}

								if(b.TEMPLATE !== false) {
									if ( checkUseComment 
										&& settings.comment_display == 'ON'
										&& !(settings.field_disable !== undefined && settings.field_disable.indexOf('comment') > -1)
									) {
										nodes.find('.figure.comment').removeClass('hide');
									} else {
										nodes.find('.figure.comment').addClass('hide');
									}
		
									if ( checkUseLike 
										&& (settings.like_display !== undefined && settings.like_display != 'N')
										&& !(settings.field_disable !== undefined && settings.field_disable.indexOf('like') > -1)
									) {
										nodes.find('.figure.like').removeClass('hide');
									} else {
										nodes.find('.figure.like').addClass('hide');
									}
								}

								$(p).find('[data-loop="true"]').append(nodes);
							}
							if(checkLoadmoreInLoop) $(p).find('[data-loop="true"]').append(glm);

							tag = $(p)[0].outerHTML;

							var $twoItemGalleryClones = $('.gallery-empty').find('.gallery-item').has('[data-gallery]');
							if (val.mode == 'gallery' && total == 2 && $twoItemGalleryClones.length == 2) {
								$.each($twoItemGalleryClones, function(i,v) {
									$(g).find('[data-loop="true"]').append(v);
								});
							}
							$('#el-empty').empty();
							$('.gallery-empty').remove();
						}
					});
				} else {
					if(typeof pageID[1] != 'undefined' && idx==0 && pageID[1] != 'template' && b.COUNT==0) {
						d = document.createElement('div');
						$(d).addClass('temp-element').html(tag);
						var pTitle = (b.PARENT.title) ? b.PARENT.title : $.lang[block_lang]['editor.block.gallery.sample.title'];
							pCaption = (b.PARENT.caption) ? b.PARENT.caption : $.lang[block_lang]['editor.block.gallery.sample.caption'];
						pCaption = pCaption.replace(/\n/g, '<br />');

						$(d).find('.data-date').text(b.PARENT.datetime);
						$(d).find('.data-category').text(b.PARENT.category);
						$(d).find('h5.figure').text(pTitle);
						$(d).find('p.figure').not('.comment').html(pCaption);

						tag = $(d).html();
						$(d).remove();
						tmpTag = tag;
					}
				}

				//add style
				var $style_tag = $('<style type="text/css"></style>');
				$style_tag.attr('id','el_'+idx+'css');
				if(typeof val.elcss != 'undefined') {
					$style_tag.html(htmlspecialchars_decode(val.elcss));
					$('.header').before($style_tag);
				}

				//change carousel id
				var $tag = $(tag);
				if(tabmenuSectionPage) $tag.attr('data-tabmenu-page', tabmenuSectionPage);
				if(val.type == 'tabmenu'
					&& window.clTabmenu
					&& typeof window.clTabmenu.reusePreservedPageBlock == 'function'
					&& window.clTabmenu.reusePreservedPageBlock($tag[0], currentPAGE)
				) {
					return Promise.resolve();
				}
				$tag.find('video').attr({'playsinline': '','webkit-playsinline': ''});
				$.each($tag.find('[data-edit="true"]'), function(i,v) {
					var source = $(this).outerHTML();
					source = source.replace(/&lt;&nbsp;/g,'&lt;').replace(/&nbsp;&gt;/g,'&gt;').replace(/data-attr-bookmark/g,'attr-bookmark');
					$(this).replaceWith(source);
				});
				
				if(typeof total == 'undefined') total = 0;

				msny = (val.feature=='masonry') ? true : false;
				var blocklang = '';

				if(val.type == 'video') {
					if($tag.find('.video-gallery-url').length > 0) val.mode = 'zoom';
					else val.mode = 'thumb';
					resizeVideoIframe($tag);
				}

	            if (val.type == 'video' || val.type == 'others') {
	                var checkFullscreen = (typeof settings.fullscreen != 'undefined' && settings.fullscreen == 'ON') ? true : false;
	                if(checkFullscreen) {
	                    $tag.find('.video-wrap').addClass('video-fullscreen');
	                }
	            }

				slideEffectClassAdd($tag);

				let $last_el = ($('.fnav').length) ? $('.fnav') : $('.el-footer');
				$last_el.before(`<template class="elementAddPoint" data-id="${val.seq}"></template>`);

				//페이지 이동
				$tag.addClass('el_' + idx)
					.attr('data-id', val.seq)
					.attr('data-el','el_' + idx)
					.attr('data-pos', idx+1)
					.attr('data-name', val.elname)
					.attr('data-msny', msny)
					.attr('data-type', val.type)
					.attr('data-type2', val.type2)
					.attr('data-feature', val.feature)
					.attr('data-mode', val.mode)
					.attr('data-width', val.folder)
					.attr('data-overlap',val.overlap)
					.attr('data-case', settings?.blockorg || val.name);
				if(val.type == 'form' && typeof val.form_done != 'undefined') $tag.attr('data-form-done', val.form_done);

				setBlockAOS($tag,{block:settings, skipRefresh:true});

				if($tag.hasClass('modoo')) {
					if(window.innerWidth <= 768 && $tag.find('._spotHomesite').hasClass('is_bottom')) {
						$tag.find('._spotHomesite').removeClass('is_bottom');
					}

					if($tag.find('._sectionSpot').hasClass('type_full') && window.innerWidth > 768) {
						var A = $tag.find('._areaLogin').length ? true : false,
							C = window.innerHeight;
	
						if (A) {
							C -= 50;
						}
						
						$tag.find("._sectionSpot .swiper-wrapper").css("height", C);
						$tag.find("._sectionSpot .swiper-slide").css("height", C);
						$tag.find("._sectionSpot ._imgCover").css("height", C).each(function(F, G) {
							var D = $(G);
							var E = D.attr("data-lazy-background-img-src");
							D.css({
								backgroundImage: "url(" + E + ")",
								filter: 'progid:DXImageTransform.Microsoft.AlphaImageLoader(src="' + E + '}", sizingMethod="scale")'
							});
						});
						if (!$tag.find("._spotHomesite").hasClass("is_bottom")) {
							$tag.find("._spotHomesite").css("height", C);
						}
					}

					if($tag.find('.page-container-mobile').length > 0) {
						if(window.innerWidth <= 768) $tag.find('[data-role="page-container"]._content').hide();
						else $tag.find('[data-role="page-container"]._content').show();
					} 

					if($tag.parents('body').is('.clnav-overlap-OFF') && $tag.is('[data-el="el_0"]')) {
						$tag.find('._spotHomesite .site_info').append(fl_data.el_html);
					}
				}
				
				var checkNotSupported = (!is_templates) ? $.notSupported.check(val.type,val.type2,val.feature) : false;
				if(checkNotSupported) {
					$tag.html('').attr('class',`hide element ${val.elname} el_${idx}`);
					$last_el = ($('.fnav').length) ? $('.fnav').before($tag) : $('.el-footer').before($tag);
					$(`#el_${idx}css, #js_${idx}`).remove();
					return Promise.resolve();
				}

				if(typeof settings.blocklang != 'undefined') {
					blocklang = settings.blocklang;
					$tag.attr('data-blocklang',blocklang);
				}

				if(val.type == 'contact') {
					setContactSubmitSecurity($tag, val.seq, settings, block_lang);
				}

				if (val.type == 'sync') {
					showHideSyncField($tag, settings);

					var sync_list_total = (typeof val.sync !='undefined' && typeof val.sync.list != 'undefined' && (val.sync.list).length > 0) ? (val.sync.list).length : 0;
					if($tag.find('.slick-page-label').length > 0) {
						var page_label = sync_list_total;
						if(val.type2 == 'imgpitem' && sync_list_total == 0) page_label = $tag.find('.slick .item').length;

	                    $tag.find('.slick-page-label .slick-page-now').text(1);
	                    $tag.find('.slick-page-label .slick-page-total').text(page_label);
					}

					if($tag.find('.sync-option').length > 0) {
						var sync_css = CSSJSON.toJSON(htmlspecialchars_decode(val.elcss)),
							sync_s = style.get(sync_css,val.elname);
						if(typeof sync_s.__display_count != 'undefined') {
							var display_cnt = Number(sync_s.__display_count) || 10;
							$tag.find(`.sync-item:gt(${display_cnt-1})`).addClass('hide');

							if($tag.find('.sync-page-label').length > 0) {
								var sync_p_cnt = $tag.find('.sync-row .sync-item').length,
									sync_p_total = Math.ceil(sync_p_cnt / display_cnt);
								$tag.find('.sync-page .sync-page-now').text(1);
								$tag.find('.sync-page .sync-page-total').text(sync_p_total);
									
								if(sync_p_total == 1) $tag.find('.sync-page-wrap').hide();
								else $tag.find('.sync-page-wrap').show();
							}
						}
					}

					var sync_loadmore_lang = block_lang;
					if(typeof settings.loadmore_lang != 'undefined' && settings.loadmore_lang && $.inArray(settings.loadmore_lang.toLowerCase(), ['ko','en']) > -1) sync_loadmore_lang = settings.loadmore_lang.toLowerCase();
					$tag.find('.sync-page-more-str').text($.lang[sync_loadmore_lang]['config.loadmore']);
				}
								
				if(checkGalleryView) {
					if(val.page == 'fixedblock_'+b.PARENT.pid) $tag.addClass('el-fixedblock');
					else $tag.removeClass('el-fixedblock');

					$tag.attr('data-pos', page_pos);
					// if(b.LUX && (val.orgpos == '1' || $tag.is('.lux-product-block'))) $tag.attr('data-ppos', (val.pos*1) + 1);
					// else $tag.attr('data-ppos', val.pos);
					$tag.attr('data-ppos', val.pos);
					$tag.attr('data-posby', val.elnew);
				}

				if(val.type == 'contact' && val.page == 'fixedcontact') {
					$.fixedContact.init($tag);
	            }

				if(val.type=='forum' || val.type=='latest') $tag.addClass('preloading');

				var tabmenuSectionStart = val.tabmenu_section_start || '';
				var checkPageblock = (val.seq === 'all_products' || (val.orgpos == 1 && val.orgpage)) ? true : false;
				if(tabmenuSectionStart) {
					$tag.attr('data-pagename', tabmenuSectionStart);
					$tag.addClass('link-to-'+JSON.parse('"'+tabmenuSectionStart.replace(/ /g,'-')+'"'));
				}
				if(b.ONE && checkPageblock) {
					$tag.attr('data-pagename', val.orgpage);
					$tag.addClass('link-to-'+JSON.parse('"'+val.orgpage.replace(/ /g,'-')+'"'));
				}

				$tag.addClass('element');
				$last_el = ($('.fnav').length) ? $('.fnav') : $('.el-footer');

				if($tag.hasClass('error_404')==false) {
					if($tag.hasClass('el-footer')==false) {
						if($tag.hasClass('cl-s-product-detail')==false) {
							if(typeof setBlockAOS == 'function') setBlockAOS($tag,{block:settings, skipRefresh:true});
							else aosAddblock(site_settings,settings,$tag);
						}
					}
				}

				var data_aos_attr = '';
				if($tag.is('[data-aos]')) {
					data_aos_attr = $tag.attr('data-aos');
					$tag.removeAttr('data-aos');
					$tag.attr('data-aos-dummy', data_aos_attr);
					$tag.removeClass('aos-animate').addClass('aos-init')
				}

				var $elementAddPoint = $(`template.elementAddPoint[data-id="${val.seq}"]`).first();
				if($elementAddPoint.length > 0) $elementAddPoint.replaceWith($tag);
				else $last_el.before($tag);
				setOldVerBlockView($tag,val);

				if(val.type == 'tabmenu' && window.clTabmenu && typeof window.clTabmenu.refresh == 'function') {
					window.clTabmenu.refresh($tag[0], {skipParallax: true});
				}
				if(typeof setBlockParallax == 'function') {
					setBlockParallax($tag, {deferRefresh: true});
				}

				if(val.type == 'calendar'){
					var currentDate = new Date(),
						getYear = currentDate.getFullYear(),
						getMonth = String(currentDate.getMonth() + 1).padStart(2, "0"),
						yearMonth = getYear + '-' + getMonth;
					$.cl_calendar.init(val.sid, val.seq, yearMonth, val);
				}

				if(val.type == 'sns' && typeof val.type2 != 'undefined' && val.type2 == 'feed') {
					$tag.find('.data-feed-load-more').attr('data-feed-el',val.elname);
					$tag.find('.data-feed-load-more').removeAttr('style');
					$tag.find('.show-posts').removeClass('show-posts');

					if(val.mode == 'site') {
						if(!$.isEmptyObject(b.SOCIAL)) {
							var load_sns = {};
							if(!$.isEmptyObject(b.SOCIAL.instagram) && typeof settings.sns_instagram != 'undefined' && settings.sns_instagram == 'ON') load_sns['instagram'] = b.SOCIAL.instagram;
							if(!$.isEmptyObject(b.SOCIAL.twitter) && typeof settings.sns_twitter != 'undefined' && settings.sns_twitter == 'ON') load_sns['twitter'] = b.SOCIAL.twitter;
							
							if(!$.isEmptyObject(load_sns)) {
								loadingElement(val.elname,'loading posts...');
								updateFeed(val.elname, load_sns, settings, function() {
									$('.'+val.elname+' .listprogress').remove();
								});
							}
						}
					} else {
						// SNS FEED:: before version
						if(typeof settings.sns != 'undefined' &&  settings.sns.twitter) {
							loadingElement(val.elname,'loading posts...');
							updateFeed(val.elname,settings.sns);
						}
					}
				}

				if(val.type == 'others' && typeof val.type2 != 'undefined' && val.type2 == 'countdown') {
					var el_dday = $tag.find('[data-dday="true"]'),
						cd_date = (el_dday.attr('data-countdown')) ? el_dday.attr('data-countdown') : new Date(),
						dateformat  = { days : '%D', hours: '%H', minutes: '%M', seconds: '%S' },
						dateendformat  = { days : '00', hours: '00', minutes: '00', seconds: '00' };
					
					if( typeof settings.countdown != 'undefined' && settings.countdown ) {  //set - block setting date 
						cd_date = settings.countdown;
					}
					if( !el_dday.attr('data-countdown') && typeof countdown == 'object' ) { //set - example date
						cd_date.setTime(cd_date.getTime() + (35*24*60*60*1000));
					}
					cd_date = moment(cd_date).format('YYYY/MM/DD HH:mm:ss');

					el_dday.countdown(cd_date, function(event) {
						$(this).find('.date-item[data-datetype]').each(function(i) {
							var dd_type = $(this).attr('data-datetype'),
								dd_format = $(this).attr('data-format'),
								dd_endformat = $(this).attr('data-finish');

							if(typeof dd_format == 'undefined' || !dd_format) dd_format = dateformat[dd_type];
							if(typeof dd_endformat == 'undefined' || !dd_endformat) dd_endformat = dateendformat[dd_type];

							if(event.elapsed) $(this).text(dd_endformat);
							else $(this).text(event.strftime(dd_format));
						});
					});

                	if($tag.find('[data-bg-video="true"]').length > 0) resizeVideoIframe($tag);
				}

				if(typeof settings.bookmark != 'undefined' && settings.bookmark) {
					$tag.attr('data-bookmark',val.seq);
				}

				if(val.type == 'gallery') {
					// 등록 항목이 없는 샘플도 확대 링크가 있으면 갤러리 화면을 초기화한다.
					if($(tag).find('[data-gallery]').length) tag = appendGalleryFrame($(tag), val.seq, val.type, val.elsettings);
					
					(checkGalleryListEmpty) ? $tag.addClass('emptyGallery') : $tag.removeClass('emptyGallery');

					$tag.attr('data-category',category_onoff);
					$tag.attr('data-gallery-sort',gallery_sort);

					if(category_onoff == 'ON'|| gallery_sort == 'product') {
						initGToolbar($tag, {id:val.seq, settings:settings});
					}

					var img_onoff = (typeof settings.img_original_display != 'undefined' && settings.img_original_display) ? settings.img_original_display : 'ON',
						title_onoff = (typeof settings.gframe_title_visible != 'undefined' && settings.gframe_title_visible == 'OFF') ? 'OFF' : 'ON';
        				like = (typeof settings.like_display != 'undefined' && settings.like_display) ? settings.like_display : 'N';

					$tag.find('[data-gallery]').attr({'data-img-original':img_onoff, 'data-gallery-title':title_onoff, 'data-gallery-like':like});
					if(!title_onoff) $tag.find('[data-gallery]').attr('data-title','');

					if(isShoppingGradePriceHidden(val)) {
						$tag.find('.figure.price').html('');
					}

					showHideGalleryField($tag,settings);
					reloadBlockMasonry('init', $tag);

					var $glmBtnWrap = $tag.find('.loadmore-wrap'),
						$glmBtn = $tag.find('.loadmore-wrap .gallery-loadmore'),
						checkLoadmore = (total > view && total > cookie_view && !checkGalleryListEmpty) ? true : false,
						glm_lang = LANG;

					if(typeof settings.loadmore_lang != 'undefined' && settings.loadmore_lang && $.inArray(settings.loadmore_lang.toLowerCase(), ['ko','en']) > -1) glm_lang = settings.loadmore_lang.toLowerCase();
					else if(typeof block_lang != 'undefined' && $.inArray(block_lang, ['ko','en']) > -1) glm_lang = block_lang;
					var glm_txt = $.lang[glm_lang]['config.loadmore'];

					if($glmBtnWrap.length == 0) {
						// gallery loadmore btn - default (ver1)
						if(checkLoadmore) {
							var glm_class = (val.feature=='masonry') ? 'gallery-loadmore masonry-layout' : 'gallery-loadmore',
								glm_btn = '<div class="' + glm_class + '" data-loadmore="true" data-selector=".gallery-loadmore" data-total="' + total + '" data-id="' + val.seq + '" data-page="' + (Number(cookie_page)+1) + '" data-view="' + view + '" data-folder="' + val.folder + '" data-mode="' + val.mode + '">' + glm_txt +' &nbsp;(<span class="display">' + cookie_view + '</span> / ' + number_format(total) + ')</div>';

							if($tag.find('.gallery-loadmore[data-id="'+val.seq+'"]').length > 0) $('.gallery-loadmore[data-id="'+val.seq+'"]').replaceWith(glm_btn);
							else $tag.append(glm_btn);
						} else $tag.find('.gallery-loadmore').remove();

					} else {
						// gallery loadmore btn - custom (ver2)
						if(checkLoadmore) {
							if(val.feature=='masonry') $glmBtn.addClass('masonry-layout');
							else $glmBtn.removeClass('masonry-layout');
							$glmBtn.attr('data-loadmore','true').attr('data-id',val.seq).attr('data-total',total).attr('data-page',Number(cookie_page)+1).attr('data-view',view).attr('data-folder',val.folder).attr('data-mode',val.mode);
							$glmBtn.find('.label').text(glm_txt);
							$glmBtn.find('.display .view').text(cookie_view);
							$glmBtn.find('.display .total').text(total);
							$glmBtnWrap.removeClass('hide').fadeIn();
						} else {
							$glmBtnWrap.fadeOut().addClass('hide');
							$glmBtn.removeAttr('data-loadmore').removeAttr('data-id').removeAttr('data-total').removeAttr('data-page').removeAttr('data-view').removeAttr('data-folder').removeAttr('data-mode').removeClass('masonry-layout');
							$glmBtn.find('.label').text(glm_txt);
							$glmBtn.find('.display .view').text('0');
							$glmBtn.find('.display .total').text('0');
						}
					}

					//갤러리블럭 모바일 가로 갯수 설정 시 클래스추가
					var gal_css = CSSJSON.toJSON(htmlspecialchars_decode(val.elcss)),
						gal_s = style.get(gal_css,val.elname),
						gal_case = $tag.attr('data-case'),
						gal_id = $tag.attr('data-id'),
						gal_name = $tag.attr('data-name');
					if(gal_s.__layout_m_on == 1 && gal_case != 'gallery61') {
						$tag.addClass('el-col-m'+gal_s.__layout_col_mc);
					} else if(gal_s.__layout_m_on == 1 && gal_case == 'gallery61') {
						$tag.addClass('el-col-m'+gal_s.__swiper_view_mc);
						setTimeout(function() {
							elGalleryJS[gal_id].gjs_load(document.querySelector('.'+gal_name));
						});
					}
				}

				applyRenderBgVideoLayer($tag, settings);

				if(val.type == 'sync') {
					var sync_source = _this.syncUpdate($tag, val);
					$tag.html(sync_source);

					if($tag.find('[data-sync-loop="true"]').length > 0) {
						if(val.type2 == 'tab') $tag.find('[data-sync-loop="true"] > li[data-list-no="1"]').attr('data-list-no','');
						if(val.type2 == 'imgpitem' && sync_list_total > 0) $tag.find('[data-sync-loop="true"] > li:not([data-idx])').remove();
						$tag.find('[data-sync-loop="true"] > li').eq(0).addClass('active').siblings().removeClass('active');
					}
				}

				// tab block 우선순위 check
				if(val.type == 'tabs') {
					var $tabs = $tag.find(".tab-box .tab:not(.hover)"),
						$initial_tab = ($tabs.filter('.checked').length > 0) ? $tabs.filter('.checked').first() : $tabs.filter('.active').first();
					if($initial_tab.length == 0) $initial_tab = $tabs.eq(0);
					if($tabs.filter('.checked').length > 0) {
						$tabs.removeClass('active');
						$initial_tab.addClass('active');
						$tag.find('.tab-editor').removeClass('active');
						$tag.find('.tab-editor.tabs' + $initial_tab.attr('data-order')).addClass('active');
					}
					var el = $tag.attr('data-name'),
						len = $tabs.length,
						motion_style = $tag.attr("tab-motion-style"),
						tab_counted = $tag.attr("tab-count"),
						mobile_tab_count = $tag.attr("mobile-tab-count"),
						tab_count = ($(window).width() < 991) ? ((typeof mobile_tab_count != 'undefined' && mobile_tab_count) ? mobile_tab_count : ((tab_counted > 4) ? 4 : tab_counted)) : tab_counted,
						mobile_tab_line = $tag.attr("mobile-tab-line"),
						tab_case = $tag.attr("data-case"),
						motion = $tag.attr("tab-motion"),
						priority = Number($initial_tab.attr('data-order')) || 1,
						navigation_use = $tag.attr("navigation-use");
					tabArrow(el);
					if(navigation_use == '1' || ($(window).width() < 991 && mobile_tab_line == '1' && len > Number(tab_count))) {
						if(motion_style == 1) {
							var motion = (((priority + 1) - Number(tab_count)) >= 0) ? priority - Number(tab_count) : 0;
						} else {
							var motion = Math.ceil(Number(priority) / Number(tab_count)) - 1;
						}
						$tag.attr('tab-motion', motion);
						tabMotion(el, motion, "", len, motion_style, tab_count, tab_case);
					}
				}

				if(val.seq == 'all_products') {
	                if (b.ONE) $tag.addClass('link-to-전체상품');
					setGToolbarAllProducts($tag, settings, val.total.list_total);
				}

				if($tag.has('input.gjs').length) {
					var gjs_status = (typeof elGalleryJS[val.seq] != 'undefined') ? 'reload-block' : 'load-block';
					setGalleryJS(gjs_status,$tag);
				}
				if(val.type == 'gallery') setBlockAOS($tag,{block:settings, skipRefresh:true});

	            if(val.type == 'forum') {
	            	var view = $tag.find('[data-loop="true"]').attr('data-view');
	                if(typeof view == 'undefined') view = 10;
	                if(typeof $.cookie('forum_' + val.seq) != 'undefined' && $.cookie('forum_' + val.seq)) {
	                	$.forum.init(val.seq,b.PAGE,view,$.cookie('forum_' + val.seq),$.cookie('forum_'+ val.seq +'_sfl'),$.cookie('forum_'+ val.seq +'_stx'),$.cookie('forum_'+ val.seq +'_scate'));	          
	                } else {
	                	$.forum.init(val.seq,b.PAGE,view);
					}
	                	
	                $.removeCookie('forum', { path : '/' });
	                $.removeCookie('forum_'+val.seq, { path : '/' });
	                $.removeCookie('forum_'+val.seq+'_sfl', { path : '/' });
	                $.removeCookie('forum_'+val.seq+'_stx', { path : '/' });
	                $.removeCookie('forum_'+val.seq+'_scate', { path : '/' });

					if(val.type2 == 'guestbook') {						
	                    if(settings.input_updown == 'U') {                    	
	                        $tag.find('.default_top').removeClass('flex-value-order2').addClass('flex-value-order1');
	                        $tag.find('.default_bottom').removeClass('flex-value-order1').addClass('flex-value-order2');	                    
	                    } 
	                    else {
	                    	if (typeof settings.input_updown == 'undefined') {//블럭 추가 당시 세팅값 없을 때
                        	$tag.find('.default_top').removeClass('flex-value-order2').addClass('flex-value-order1');
                        	$tag.find('.default_bottom').removeClass('flex-value-order1').addClass('flex-value-order2');                            
                        	} else {
	                        $tag.find('.default_top').removeClass('flex-value-order1').addClass('flex-value-order2');
	                        $tag.find('.default_bottom').removeClass('flex-value-order2').addClass('flex-value-order1');
	                    	}
	                	}
	                }
				}

				if(b.LUX && typeof res != 'undefined') {
					shopHeaderDisplay($tag.find('.shop-filter-header'),res);
				}

				if(val.type == 'latest') {
					var latest_data = (typeof settings.latest_data != 'undefined' && settings.latest_data) ? settings.latest_data : {};
					$.latest.init(val.seq, latest_data);
					$tag.removeClass('preloading');
				}

				if(val.type == 'review') {
					galleryEL[val.seq] = {
						'seq' : val.seq,
						'elname' : val.elname,
						'eltag' : tag,
						'folder' : val.folder,
						'mode' : val.mode,
						'elsettings' : val.elsettings,
						'feature' : val.feature,
						'type' : val.type,
						'type2' : val.type2,
						'searches' : val.searches
					};
					var gallery_data = (typeof settings.gallery_data != 'undefined' && settings.gallery_data) ? settings.gallery_data : {};
					$.reviewContents.init(val.seq, gallery_data);
				}

				if(b.VIEW) {
					var img_onoff = (typeof settings.img_original_display != 'undefined' && settings.img_original_display) ? settings.img_original_display : 'OFF';
					$tag.find('img[data-attach="true"]').attr('data-img-original',img_onoff);

					setGalleryReturnItemCookie(b.PARENT);
					var c_g_p = (typeof $.cookie('gallery-page-' + b.PARENT.pid) != 'undefined') ? $.cookie('gallery-page-' + b.PARENT.pid) : 1;
					$.cookie('gallery',b.PARENT.pid, { path: '/', expires: 12 * 60 * 60 * 1000 });
					$.cookie('loadmore-' + b.PARENT.pid, c_g_p, { path: '/', expires: 12 * 60 * 60 * 1000 });
					if(typeof $.cookie('gallery-page-all_products') !== 'undefined' && $.cookie('gallery-page-all_products')) {
						c_g_p = (typeof $.cookie('gallery-page-all_products') != 'undefined') ? $.cookie('gallery-page-all_products') : 1;
						$.cookie('gallery','all_products', { path: '/', expires: 12 * 60 * 60 * 1000 });
						$.cookie('loadmore-all_products', c_g_p, { path: '/', expires: 12 * 60 * 60 * 1000 });
					}
				}

				$tag.find('[data-fixed-width]').each(function() {
					var $fixed_target = $(this);

					if($fixed_target.is('[data-resource-type="icon"]')) {
						if(typeof window.cleanupConfigIconFixedImageAttrs == 'function') {
							window.cleanupConfigIconFixedImageAttrs($fixed_target);
						} else {
							if(this && typeof this.removeAttribute == 'function') {
								this.removeAttribute('data-fixed-width');
								this.removeAttribute('data-fixedsize');
								this.removeAttribute('width');
								this.removeAttribute('height');
							}
							$fixed_target.css({
								'width': '',
								'height': ''
							});
						}
						return true;
					}

					$fixed_target.css('width',$fixed_target.attr('data-fixed-width')+'px');
				});


				$tag.find('[data-map="true"]:not(iframe)').each(function() {
					var map_url = $(this).attr('data-url');
					if(typeof map_url != 'undefined' && map_url) {
						var map_iframe = getMapURL(map_url,'html');
						$(this).replaceWith(map_iframe);
						if(map_iframe.indexOf('google-map disabled') === -1) $(this).next('.map-undefined').remove();
					}
				});

				if(val.type == 'contact' && val.type2 == 'franchise map') {
					$.each($tag.find('[data-fmap-loop="true"] .item .item-name'), function(i, v) {
                        let itemName = $(v).html();
                        itemName = itemName.replace(/&lt;&nbsp;/g, '&lt;').replace(/&nbsp;&gt;/g, '&gt;');
                        $(v).html(itemName);
                    });

                    var $mapItem = $tag.find('[data-fmap-loop="true"] > .item.selected');
                    drawMap($mapItem, $tag);
                    fmapMobilePaging($tag);
                } else {
                	if($tag.find('[data-map_kind="kakao"]').length && (typeof kakao == 'undefined' || typeof kakao.maps == 'undefined' || kakao.maps == null || property.VALIDPLAN == '')) {
						$tag.find('[data-map_kind="kakao"]').html('지도연결해제됨. Javascript키 확인');
						$tag.find('[data-map_kind="kakao"]').html('<iframe class="google-map" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3165.5659473821083!2d127.0282496015659!3d37.494568!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x357ca1598c361b2b%3A0xdbf9af292beff3c!2z6rCV64Ko!5e0!3m2!1sko!2skr!4v1637303748377!5m2!1sko!2skr" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>');
					} else {
						$tag.find('[data-map_kind="kakao"]').each(function() {
							var container = this;
	                        var lat = $(this).data("lat");
	                        var lng = $(this).data("lng");
	                        var zoomInOut = $(this).data("zoominout");
	                        var mapTitle = $(this).data("maptitle");
	                        var mapContent = $(this).data("mapcontent");
	                        var useTitle = $(this).data("usetitle");
	                        var useContent = $(this).data("usecontent");

	                        if (typeof zoomInOut == 'undefined' || !zoomInOut) zoomInOut = false;
	                        if (typeof mapTitle == 'undefined' || !mapTitle) mapTitle = '';
	                        if (typeof mapContent == 'undefined' || !mapContent) mapContent = '';
	                        if (typeof useTitle == 'undefined' || !useTitle) useTitle = false;
	                        if (typeof useContent == 'undefined' || !useContent) useContent = false;
	                        
	                        var options = { center: new kakao.maps.LatLng(lat, lng), level: 3 };
	                        var c_map = new kakao.maps.Map(container, options);
	                        var marker = new kakao.maps.Marker({ position: new kakao.maps.LatLng(lat, lng), map: c_map });
	                        
							if(zoomInOut == true) {
								// var mapTypeControl = new kakao.maps.MapTypeControl();
								// c_map.addControl(mapTypeControl, kakao.maps.ControlPosition.TOPRIGHT);
								// var zoomControl = new kakao.maps.ZoomControl();
								// c_map.addControl(zoomControl, kakao.maps.ControlPosition.RIGHT);
								var zoomControlHtml = '';
								zoomControlHtml += '\
									<div class="zoom-control" style="margin-top: 8px; margin-right: 8px; right: 0; width: 30px; position: absolute; background-color: #fff; z-index: 1; border-radius: 3px; box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);">\
										<div class="btn-zoom-control" data-inout="I" style="cursor: pointer; width: 30px; height: 30px;">\
											<svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 11h-4V7c0-.55-.45-1-1-1s-1 .45-1 1v4H7c-.55 0-1 .45-1 1s.45 1 1 1h4v4c0 .55.45 1 1 1s1-.45 1-1v-4h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
										</div>\
										<div class="slider-wrap-container" style="height: 130px;">\
											<div class="slider-wrap small" style="text-align: center; height: 100%;">\
												<div style="max-height: 100%;" class="zoom-control-slider"></div>\
											</div>\
										</div>\
										<div class="btn-zoom-control" data-inout="O" style="cursor: pointer; width: 30px; height: 30px;">\
											<svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 13H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"/></svg>\
										</div>\
									</div>\
								';
								var $zoomController = $(zoomControlHtml);
								$(container).append($zoomController);
								var zoom_slider = $zoomController.find('.zoom-control-slider').slider({
									'orientation': 'vertical',
									'min' : 1,
									'max' : 14,
									'step' : 1,
									'value' : 3,
									'handle' : '<div>dfafasdfas</div>',
									// 'reversed' : true,
									'tooltip' : 'hide',
								}).on('slide', function(data) {
									c_map.setLevel(data.value);
									c_map.setCenter(marker.getPosition());
								}).on('slideStop', function(data) {
									c_map.setLevel(data.value);
									c_map.setCenter(marker.getPosition());
								});

								$zoomController.find('.btn-zoom-control').on('click', function() {
									if($(this).data('inout') == 'I') {
										c_map.setLevel(c_map.getLevel() - 1);
										zoom_slider.slider('setValue', c_map.getLevel());
									} else if($(this).data('inout' == 'O')) {
										c_map.setLevel(c_map.getLevel() + 1);
										zoom_slider.slider('setValue', c_map.getLevel());
									}
								});

								kakao.maps.event.addListener(c_map, 'zoom_changed', function() {
									zoom_slider.slider('setValue', c_map.getLevel());
								});
							}

							if((useTitle == true || useContent == true) && (mapTitle || mapContent)) {
								var iwContent = '';
								if(useTitle == true && mapTitle) {
									iwContent = '<div class="title">' + mapTitle + '</div>';
								}
								if(useContent == true && mapContent) {
									iwContent += '<div class="content">' + mapContent + '</div>';
								}
								// var infowindow = new kakao.maps.InfoWindow({
								//     position: marker.getPosition(),
								//     content : iwContent
								// });
								// infowindow.open(c_map, marker);
								if(iwContent) {
									iwContent = '<div class="contact-map-info-window"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8 0C4.69 0 2 2.69 2 6s1 4 6 10c5-6 6-6.69 6-10s-2.69-6-6-6zm0 8.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z"></path></svg>' + iwContent + '</div>';
									var infoWindow = $(iwContent);
									$(container).append(infoWindow);
									// infoWindow.css('bottom', 'calc(-100% + ' + (infoWindow.outerHeight() + 36) + 'px)');  
								}
							}
							$(window).on("resize", function() {
								c_map.setCenter(marker.getPosition());
							});
						});
					}

					if($tag.find('[data-map_kind="naver"]').length && (typeof naver == 'undefined' || typeof naver.maps == 'undefined' || naver.maps == null || property.VALIDPLAN == '')) {
						$tag.find('[data-map_kind="naver"]').html('지도연결해제됨. Client ID 확인');
						$tag.find('[data-map_kind="naver"]').html('<iframe class="google-map" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3165.5659473821083!2d127.0282496015659!3d37.494568!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x357ca1598c361b2b%3A0xdbf9af292beff3c!2z6rCV64Ko!5e0!3m2!1sko!2skr!4v1637303748377!5m2!1sko!2skr" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>');
					} else {
						$tag.find('[data-map_kind="naver"]').each(function() {
							var container = this;
							var lat = $(this).data("lat");
							var lng = $(this).data("lng");
							var options = { center: new naver.maps.LatLng(lat, lng), zoom: 17};
							var c_map = new naver.maps.Map(container, options);
							var marker = new naver.maps.Marker({ position: new naver.maps.LatLng(lat, lng), map: c_map});
							var zoomInOut = $(this).data("zoominout");
							var mapTitle = $(this).data("maptitle");
							var mapContent = $(this).data("mapcontent");
							var useTitle = $(this).data("usetitle");
							var useContent = $(this).data("usecontent");
							if(typeof zoomInOut == 'undefined' || !zoomInOut) zoomInOut = false;
							if(typeof mapTitle == 'undefined' || !mapTitle) mapTitle = '';
							if(typeof mapContent == 'undefined' || !mapContent) mapContent = '';
							if(typeof useTitle == 'undefined' || !useTitle) useTitle = false;
							if(typeof useContent == 'undefined' || !useContent) useContent = false;
							if(zoomInOut == true) {
								// options.zoomControl = true;
								var zoomControlHtml = '';
								zoomControlHtml += '\
									<div class="zoom-control" style="margin-top: 8px; margin-right: 8px; right: 0; width: 30px; position: absolute; background-color: #fff; z-index: 1; border-radius: 3px; box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);">\
										<div class="btn-zoom-control" data-inout="I" style="cursor: pointer; width: 30px; height: 30px;">\
											<svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 11h-4V7c0-.55-.45-1-1-1s-1 .45-1 1v4H7c-.55 0-1 .45-1 1s.45 1 1 1h4v4c0 .55.45 1 1 1s1-.45 1-1v-4h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
										</div>\
										<div class="slider-wrap-container" style="height: 130px;">\
											<div class="slider-wrap small" style="text-align: center; height: 100%;">\
												<div style="max-height: 100%;" class="zoom-control-slider"></div>\
											</div>\
										</div>\
										<div class="btn-zoom-control" data-inout="O" style="cursor: pointer; width: 30px; height: 30px;">\
											<svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 13H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"/></svg>\
										</div>\
									</div>\
								';
								var $zoomController = $(zoomControlHtml);
								$(container).append($zoomController);
								var zoom_slider = $zoomController.find('.zoom-control-slider').slider({
									'orientation': 'vertical',
									'min' : 6,
									'max' : 21,
									'step' : 1,
									'value' : 17,
									'handle' : '<div>dfafasdfas</div>',
									'reversed' : true,
									'tooltip' : 'hide',
								}).on('slide', function(data) {
									c_map.setZoom(data.value);
									c_map.setCenter(marker.getPosition());
								}).on('slideStop', function(data) {
									c_map.setZoom(data.value);
									c_map.setCenter(marker.getPosition());
								});
								$zoomController.find('.btn-zoom-control').on('click', function() {
									if($(this).data('inout') == 'I') {
										c_map.setZoom(c_map.getZoom() + 1);
										zoom_slider.slider('setValue', c_map.getZoom());
									} else if($(this).data('inout' == 'O')) {
										c_map.setZoom(c_map.getZoom() - 1);
										zoom_slider.slider('setValue', c_map.getZoom());
									}
								});

								naver.maps.Event.addListener(c_map, 'zoom_changed', function(zoom) {
									zoom_slider.slider('setValue', c_map.getZoom());
								});
							}

							if((useTitle == true || useContent == true) && (mapTitle || mapContent)) {
								var iwContent = '';
								if(useTitle == true && mapTitle) {
									iwContent = '<div class="title">' + mapTitle + '</div>';
								}
								if(useContent == true && mapContent) {
									iwContent += '<div class="content">' + mapContent + '</div>';
								}

								if(iwContent) {
									iwContent = '<div class="contact-map-info-window"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8 0C4.69 0 2 2.69 2 6s1 4 6 10c5-6 6-6.69 6-10s-2.69-6-6-6zm0 8.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z"></path></svg>' + iwContent + '</div>';
									var infoWindow = $(iwContent);
									$(container).append(infoWindow);
									// infoWindow.css('bottom', 'calc(-100% + ' + (infoWindow.outerHeight() + 36) + 'px)');  
								}
								// var infowindow = new naver.maps.InfoWindow({
								//     content : iwContent
								// });
								// infowindow.open(c_map, marker);
							}
							$(window).on("resize", function() {
								c_map.setCenter(marker.getPosition());
							});
						});
					}
                }

				if(val.type == 'form' || (val.type == 'contact' && val.type2 == 'franchise bar')) {
					$.forms.init(val.seq);
				}

				if(val.type == 'showcase') {
					if($tag.hasClass('carousel') && $tag.find('.item').length > 1 && $tag.find('.control-box .carousel-control').hasClass('hide')) {
						$tag.find('.control-box .carousel-control').removeClass('hide');
					}
				}

				//video block ::: gallery
				if(val.type == 'video') {
					if($tag.find('.video-gallery-url').length>0) { //재생방식 : 확대보기 
						$.each($tag.find('.item'),function(i,v){
							if(val.mode=='zoom') appendGalleryFrame($(this).parents('.element'),val.seq,val.type);
						});

	                    // let lsw = document.querySelector('.element[data-id="' + val.seq + '"] .swiper');
		                // if(lsw && lsw.swiper) {
	                    //     let slider_motion = $('.element[data-id="' + val.seq + '"]').attr('data-slider-motion');

		                // 	$('#gframe-' + val.seq).on('opened', function(event, slide){
				        //     	console.log('gallery opend', slider_motion);
	                    //         if(slider_motion != 'stop') {
	                    //             lsw.swiper.autoplay.stop();
	                    //         }
		                //     }).on('closed', function (event){
				        //     	console.log('gallery closed');
	                    //         if(slider_motion != 'stop') {
	                    //             lsw.swiper.autoplay.start();
		                //         }
		                //     });
						// }
					}

					resizeVideoIframe($tag);
				}

				//add script
				if(val.eljs){
					var js_string = val.eljs;
					var $script_tag = $('<script type="text/javascript" id="js_' + idx + '"></script>');
					$script_tag.html(js_string);
					$('.dsgn-body').append($script_tag);
				}

				if($tag.find('.slick').length > 0) {
					if (val.type == 'sync' && typeof syncSlickFn == 'function') syncSlickFn('.' + val.elname);
					else if($tag.is('[data-clslick]') && typeof clSlickFn == 'function') clSlickFn('.' + val.elname);
				}

				// log 
				if(typeof settings['google_track'] != 'undefined') {
					$('.dsgn-body').append("<script type='text/javascript' src='//www.googleadservices.com/pagead/conversion_async.js'></script>");
				}

				//add style
				var jcss = CSSJSON.toJSON(val.elcss);

				var element_mh = jcss?.children[`.${val.elname}`]?.attributes['min-height'] ?? '';
				if (element_mh && /%$/.test(element_mh)) {
					const converted_mh = element_mh.replace('%', '');
					$tag.css('min-height',`${converted_mh}vh`);
				}

				var elpd = style.getPadding(jcss,val.elname);
				var pt = parseInt(elpd.top);
				var pb = parseInt(elpd.bottom);
					
				if(pt>0||pb>0){
					default_t_css = default_t_css + '\n 	.'+val.elname + '{';
					if(Math.ceil(pt*0.8)>0)
					default_t_css = default_t_css + 'padding-top: '+Math.ceil(pt*0.8) + 'px!important;';
					if(Math.ceil(pb*0.8)>0)
					default_t_css = default_t_css + 'padding-bottom: '+Math.ceil(pb*0.8) + 'px!important;';
					default_t_css = default_t_css + '}';

					default_m_css = default_m_css + '\n 	.'+val.elname + '{';
					if(Math.ceil(pt*0.5)>0)
					default_m_css = default_m_css + 'padding-top: '+Math.ceil(pt*0.5) + 'px!important;';
					if(Math.ceil(pb*0.5)>0)
					default_m_css = default_m_css + 'padding-bottom: '+Math.ceil(pb*0.5) + 'px!important;';
					default_m_css = default_m_css + '}';
				}
				if(idx == data.length-1){
					var css = '@media only screen and (max-width:767px) {' + default_t_css + '\n}\n';
					css = css + '@media only screen and (max-width:480px) {' + default_m_css + '\n}';

					if($('#el-paddingcss').length == 0) $('.dsgn-body').find('#el_'+(data.length-1)+'css').after('<style id="el-paddingcss">'+css+'</style>');
					else $('#el-paddingcss').append(css);
				}
				
				if(val.type == 'product') {
					if(val.is_wishlist == true) {
						$('.product-detail-btn .btn-myfav .btn-myfav-icon').addClass('on');
					} else {
						$('.product-detail-btn .btn-myfav .btn-myfav-icon').removeClass('on');
					}
				}

					// Static SNS blocks also need to be restored as sliders after page navigation.
					if($.inArray(val.type, ['contents', 'text', 'image', 'video', 'sns']) > -1) {
						let ecs = enableContentsSlider(val.seq, val.type, settings);
						if(typeof settings.list_type != 'undefined' && settings.list_type == 's' && ecs) {
		                    $.contentsSlider.ready(val.seq).then(() => {
								$.contentsSlider.init(val.seq, settings);
								setBlockAOS($tag,{block:settings, skipRefresh:true});
							});
	                }
				}

				return new Promise(function(resolve) { setTimeout(resolve) });
			}

			if(check_modoo) {
				m_floating(fl_data);
			}
			var dataloop = async function(data) {
				var promises = data.map(async function(val, idx) {
					return await drawData(idx, val)
				});
				return await Promise.all(promises);
			}

			if(checkGalleryView) setViewPageStyle();
			dataloop(data).then(function() {
				if(window.clTabmenu && typeof window.clTabmenu.refresh == 'function') {
					window.clTabmenu.refresh(document, { skipParallax: true });
				}
				hidePageContentLoading();
				if(window.clTabmenu && typeof window.clTabmenu.finishPageChange == 'function') window.clTabmenu.finishPageChange();
				$('.el-footer').css('visibility', 'visible');
				$.processOFF();

				document.querySelectorAll('.element video').forEach(function(video) {
					if(video.readyState > 0) video.classList.add('loaded');
					video.addEventListener('loadeddata', function() {
						this.classList.add('loaded');
					});
				});

				$('.dsgn-body').fitVids();
				if(window.clTextCount && window.clTextCount.init) {
					window.clTextCount.init($('.dsgn-body').get(0) || document, true);
				}

				$('.carousel').carousel({
					pause: 'none'
				});
				
				if(!pageMoveAOSPending) {
					restorePageMoveAOS();
					setTimeout(function() {
						$('.element[data-aos]').removeClass('render-aos').addClass('aos-animate');
						if(typeof ensureBlockAOSInitialized == 'function') ensureBlockAOSInitialized();
					});
				}
				changeBrokenImages('.element');
				
				$('.element').each(function(i,v){
					var $tag = $(v);
					var elFonts = $tag.css('font-family');
					elFonts = elFonts + ",'Nanum Gothic'";
					elFonts = elFonts.replace(/"/g, '\'');
					$tag.css('font-family', ($tag.css('font-family') + ",'Nanum Gothic'").replace(/"/g, '\''));
				});
				$('html').toggleClass('gtoolbar-sticky-ON', $('.cl-gtoolbar[data-sticky="ON"]').length > 0 ? true : false);

				if(b.VIEW) {
					// prev next
					$('.data-page-prev').addClass('active');
					$('.data-page-next').addClass('active');

					if(b.PARENT.prev === null) $('.data-page-prev').removeClass('active');
					if(b.PARENT.next === null) $('.data-page-next').removeClass('active');

					if(b.PARENT.mode == 'shopping') {
						$('.data-page-prev, .data-page-next').removeClass('active');
						if(b.PARENT.prev) $('.data-page-prev').addClass('active');
						if(b.PARENT.next) $('.data-page-next').addClass('active');

						if(typeof property.PRODINFO === 'object') $.products.display_info();
						if($('#review-onoff').val() == 'true') $.products.review(b.VIEW,b.PAGE);
						if($('#qna-onoff').val() == 'true') $.products.qna(b.VIEW,b.PAGE);
					} else {
						if($(`.page-comments[data-id="${b.VIEW}"]`).length == 0) _this.displayComment();

						// initViewPageToolbar().then(function(pageToolbar){
						// 	setViewPageToolbar();
		                // });
						initViewPageBottom();
					}
				}

				var isPage = false;
				$.each(b.MENULIST, function(i,k) {
					isPage = (k.toUpperCase() == b.PAGE.toUpperCase()) ? true : isPage;
				});
			
				// if(!b.ONE && !b.VIEW && !isPage) location.replace(URL);
				
				// menu ver3 : fheader
				if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();

				// shopping wrap remove
				if($('.shopping-wrap').length || $('.shopping-more-wrap').length) {
					$('.shopping-wrap').remove();
					$('.shopping-more-wrap').remove();
				}

				// shopping wrap create
				if(!$('.dsgn-body').hasClass('mode-config') && $('.cl-s-product-detail').length > 0 && $('div[data-el*="el_"]').length > 1) {
					if(shopping_more == 'ON') {
						var prod_content = $('div[data-el*="el_"]').not('.cl-s-product-detail').addClass('hide');
						$('.product.cl-s-product-detail').after('<div class="shopping-wrap open"></div>');
						$('.shopping-wrap').html(prod_content);
						$('div[data-el*="el_"]').each(function(idx, v) {
							$(this).removeClass('hide');
							if($('.shopping-wrap').height() > 800) return false;
						});
					}
				}
				/*shopping more create*/
				if($('.shopping-wrap').length && $('.shopping-wrap').height() >= 800 && $('.shopping-more').length == 0) {
					var more_txt = (LANG == 'ko') ? '상품정보 더보기' : 'MORE';
					var colorSet = shopping_more_color,
						sm_font = (!colorSet) ? '' : colorSet.color,
						sm_bgColor = (!colorSet) ? '' : colorSet.background_color,
						sm_border = (!colorSet) ? '' : colorSet.border_color;
					var review_chk = ($('.cl-s-product-review').length > 0) ? true : false,
						qna_chk = ($('.cl-s-product-qna').length > 0) ? true : false;

					$('.shopping-wrap').css('max-height','800px')
									   .css('overflow','hidden')
									   .after('<div class="shopping-more-wrap"><div class="shopping-more">'+more_txt+'</div></div>');
					$('.shopping-wrap').removeClass('open');
					if(sm_font) $('.shopping-more').css('color',sm_font);
					if(sm_bgColor) $('.shopping-more').css('background-color',sm_bgColor);
					if(sm_border) $('.shopping-more').css('border-color',sm_border);
					if(!review_chk && !qna_chk) $('.shopping-more-wrap').css('padding-bottom','100px');
				}

				$('.el-footer').show();                

				if($('.element a[data-popup][data-popup-name], .element .fr-fic[data-popup][data-popup-name]').length > 0 && (!b.VALIDPLAN || b.VALIDTYPE == 'PK')) {
					$('.element a[data-popup][data-popup-name], .element .fr-fic[data-popup][data-popup-name]').addClass('disabled');
				}

				if($('.element[data-layout]').length > 0) {
					setLayoutHeight();
				}
				if(typeof refreshBlockParallaxNow == 'function') refreshBlockParallaxNow();
				else if(typeof setBlockParallax == 'function') setBlockParallax($('.element'));
				else if(typeof ScrollTrigger != 'undefined') ScrollTrigger.refresh();
				if(!pageMoveAOSPending && $('.element[data-aos], .element [data-aos]').length > 0) {
					if(typeof refreshBlockAOSNow == 'function') {
						refreshBlockAOSNow();
						scheduleBlockAOSRefresh(250);
					} else scheduleBlockAOSRefresh(0);
				}
				moveToLoadedTabmenuSection(currentPAGE, 0);
				markPageMoveAOSDrawReady();
				
				if(typeof fbq == 'function' && b.VALIDTYPE == 'SM') {
					if(b.VIEW) {
						var checkProduct = (b.PAGE.match(/^forum,/g) === null && typeof b.PARENT != 'undefined' && typeof b.PARENT.mode != 'undefined' && b.PARENT.mode == 'shopping') ? true : false,
							mn = (b.ONE) ? b.PARENT.opage : b.PARENT.ppage;
						if(checkProduct && typeof callbackEvtViewContent == 'function') callbackEvtViewContent(mn,b.PARENT.seq,b.PARENT.title,$('.total-price').text().replace(/[^0-9]/g,''));
					} else {
						var checkProductList = ($('.element[data-type="gallery"][data-mode="shopping"]').length > 0) ? true : false;
						if(checkProductList && typeof callbackEvtLead == 'function') callbackEvtLead(b.PAGE);
					}
				}

				deferred.resolve();
			});

			return deferred.promise();
		}

		var elPush = function (prop) {
		    /* prop - reorder list hide */
		    var pageID = b.PAGE.split(','),
		        chgBG = false,
		        tmpTag = '',
		        currentPAGE = '',
		        default_t_css = '', default_m_css = '';
		    var checkGalleryView = (b.VIEW && b.PAGE.match(/^forum,/g) === null) ? true : false;
		    var block_display = (typeof b.SETTINGS.block_display != 'undefined' && b.SETTINGS.block_display) ? b.SETTINGS.block_display : {},
		    	footer_display = (typeof block_display.footer_display != 'undefined' && block_display.footer_display) ? block_display.footer_display : 'ON',
		    	checkFooterDisplay = (footer_display != 'OFF') ? true : false;

				currentPAGE = b.PAGE;
				var contentsParam = (currentPAGE=='index,template' && param.indexOf('/org/') == -1) ? param + '/org/' + b.PAGE : param;

			if(b.VALIDPLAN && $.inArray(b.VALIDTYPE, ['BN','SM']) > -1 && b.CERT_USE == 'Y') {
    			if(b.CERT_USE == 'Y') {
    				if(b.UMEMBER.check_login == true) isUserCertified(history);
    			}
    		}
	        if(pageID[0] == 'forum' && b.VIEW) {
		    	clearDsgnbody();

				var preloading = loadingScript({'forum':true});
				preloading.done(function() {
					var ps_fmview = $.forum.view(b.VIEW);
					ps_fmview.done(function(data) {
						_this.displayComment(data);
						if(b.VIEW) setViewPageToolbar();
						$('.el-footer').show().css('visibility', 'visible');
						$.processOFF();
						$('.dsgn-body').animate({scrollTop: 0}, 0,'easeInOutQuart'); 
					}).fail(function(error_msg) {
						// console.log(error_msg);
						$.processOFF();
					});
				});
				return false;
	        }

				if(b.pageContent.hasOwnProperty(currentPAGE)) {
					if(b.pageInitContent.hasOwnProperty(currentPAGE)) property.INITPAGE = b.pageInitContent[currentPAGE];
					var loadCachedContents = function() {
						var loadingContents = loadPush(b.pageContent[currentPAGE]);
						loadingContents.then(function() {
							$('.el-footer').css('visibility', 'visible');
							$.processOFF();
						});
					};
					if(b.pageBlocksType.hasOwnProperty(currentPAGE)) {
						var preloading = loadingScript(b.pageBlocksType[currentPAGE]);
						preloading.then(loadCachedContents);
					} else {
						loadCachedContents();
					}
		        } else {
					contentsParam = (b.PUBLISH) ? contentsParam : contentsParam + '/render/true';
					if(checkGalleryView) $('.el-footer').addClass('hide');
					$.ajax({
						url: '/template/contents/sid/' + b.SID + '/page/' + encodeURIComponent(currentPAGE) + contentsParam,
						data: { siteum: b.SITEUM },
						dataType: 'json',
						type: 'GET',
						async: true,
						success: function(data) {
							if(currentPAGE !== b.PAGE) return;
							if(data && typeof data.url != 'undefined' && data.url) {
								location.href = data.url;
								return;
							}
							if(!data || (typeof data.error != 'undefined' && data.error)) {
								if(currentPAGE!='index,template') {
									alert($.lang[LANG]['page.not.found']);
									location.replace('/');
								}
								return;
							}
							if(currentPAGE!='index,template') b.pageContent[currentPAGE] = data.contents;
							if(data.conf) b.pageConf[currentPAGE] = data.conf;
							if(typeof data.blocks_type != 'undefined') b.pageBlocksType[currentPAGE] = data.blocks_type;
							if(data.initContent !== undefined) {
								property.INITPAGE = JSON.parse(data.initContent);
								b.pageInitContent[currentPAGE] = property.INITPAGE;
							}

							var drawLoadedContents = function() {
								var preloading = loadingScript(data.blocks_type);
								preloading.then(function() {
									var loadingContents = loadPush(data.contents);
									loadingContents.then(function() {
										$('.el-footer').css('visibility', 'visible');
										if(checkFooterDisplay && $('.el-footer').hasClass('hide')) $('.el-footer').removeClass('hide');
										$.processOFF();
									});
								});
							};

							if(data.conf && applyPageConf(data.conf) === false) return;
							if(b.ISLOCK == 'true') {
								isMenuLock(function() {
									if(b.ISLOCK != 'true') drawLoadedContents();
									else {
										$('.el-footer').css('visibility', 'visible');
										$.processOFF();
									}
								});
							} else {
								drawLoadedContents();
							}
						}
					});
	        }
		}

		var scrollspy = function() {
		    if(!b.ONE) return false;
		    var top = 0,
		        active = '';

		    // top = ($('.dsgn-body').hasClass('sidebar')) ? 0 : $('.el-menu header').outerHeight();

		    $.each(b.MENULINK,function(i,v) {

		        var $el = ($.inArray(v,property.MENULIST) > -1) ? getRenderOnepagePageBlock(v) : '';
		        if($el.length>0) {
		            var offset = $el.offset();
		           top = ($('.dsgn-body').hasClass('sidebar')) ? 0 : $('.el-menu header').outerHeight();
		            if((Math.floor(offset.top) - $(document).scrollTop())<= top) {		            	
		            	active = v;
		            }
		        }

		    });

		    
			if(!$('#tpl-menu li a[href="#'+active+'"]').parent().hasClass('active')) {
				
				$('#tpl-menu li').removeClass('active').removeClass('open');
				
				$('#tpl-menu li a[href="#'+active+'"]').parent().addClass('active');
				if( $('#tpl-menu li a[href="#'+active+'"]').closest('.dropdown-menu').length>0 ) {
					if($('body').width() > 768) $('#tpl-menu li a[href="#'+active+'"]').closest('.dropdown').addClass('active');
					else {
						//원페이지일 때 769~783 해상도에서 갤러리 위에 마우스 올리면 하위메뉴 열리는 현상 있어서 모바일에서만 open 클래스 추가 되도록 #mobile-nav 코드 추가.
						$('#mobile-nav #tpl-menu li a[href="#'+active+'"]').closest('.dropdown').addClass('open');
					}
				}
			}

		    if($(document).scrollTop() + $('body').height() == $('body').prop('scrollHeight')) {

		        var last = b.MENULINK[b.MENULINK.length-1],
		            $el = ($.inArray(last,property.MENULIST) > -1) ? getRenderOnepagePageBlock(last) : '';

		        if($el.length>0) {
		            if($el.offset().top>top) {
		                $('#tpl-menu li').removeClass('active').removeClass('open');
		                
		                if($(document).scrollTop()!=0) 
		                	$('#tpl-menu li a[href="#'+last+'"]').parent().addClass('active');

						if($('#tpl-menu li a[href="#'+last+'"]').closest('.dropdown-menu').length>0) {
							if($('body').width() > 768) $('#tpl-menu li a[href="#'+last+'"]').closest('.dropdown').addClass('active');
							else $('#tpl-menu li a[href="#'+last+'"]').closest('.dropdown').addClass('open');
						}
		            }
		        }
		    }

		}

		var fixedMenu = function() {
			if($.clnav.check()) return;

			if($('header.navbar').hasClass('navbar-fheader')) { // menu ver3 : fheader 
				if($('body').is('[data-gjs^="fixedscroll"]')) {
					return false;
				}

				var isSidebar = $('.el-menu > header').hasClass('sidebar');
				if($(document).scrollTop() > $('header.navbar').height()) {
					if(window.innerWidth > 768) {
						$('.menu-logo-top').hide();
						$('.el-menu').addClass('fixed-fheader');
					}
					if(b.HEADER && !isSidebar)  $('header.navbar').removeClass('transparent');
				} else if($(document).scrollTop() <= $('header.navbar').height()) {
					$('.el-menu').removeClass('fixed-fheader');
					$('.menu-logo-top').show();
					
					if(b.HEADER && !isSidebar) {
						$('header.navbar').addClass('transparent');
						$('.dsgn-body').css('padding-top','0px');
					}
				}

				return false;
			}

		    header_fixed = $('.header.el-menu').height();
		    var user_menu = $('.el-menu');
			var menu_color = $('header.navbar').css('background-color');
			var menu_bg_img = (typeof $('header.navbar').css('background-image') != 'undefined') ? $('header.navbar').css('background-image') : 'none';
			var menu_bg_position = (typeof $('header.navbar').css('background-position') != 'undefined') ? $('header.navbar').css('background-position') : 'center center';
			var menu_bg_repeat = (typeof $('header.navbar').css('background-repeat') != 'undefined') ? $('header.navbar').css('background-repeat') : 'no-repeat';
			var menu_bg_size = (typeof $('header.navbar').css('background-size') != 'undefined') ? $('header.navbar').css('background-size') : 'cover';

		    if($(document).scrollTop() > header_fixed && user_menu.hasClass('fixed')==false && !$('.dsgn-body').hasClass('sidebar')) {
		        user_menu.fadeOut('fast', function() {
		            $(this).addClass('fixed').fadeIn('fast');
		            $('.fixed').addClass('fixed-position');
		            if(!b.HEADER || $('header.navbar').hasClass('sidebar') ) {
	                	var topval = ($('.creatorlink-header').length==1) ? '55px' : '0';
		            	$('.el_0').css('margin-top',topval);
		                var $header_empty = $('<div class="header-empty"></div>');
		                if($(".header-empty").length==0) {
		                	var topval = ($('.creatorlink-header').length==1) ? '55px' : '0';
			                $header_empty.css({
			                    'background-color' : $('header.navbar').css('background-color'),
								'background-image' : menu_bg_img,
								'background-position' : menu_bg_position,
								'background-repeat' : menu_bg_repeat,
								'background-size' : menu_bg_size,
			                    //'position' : 'relative',
			                    'width' : '100%',
			                    'height' : header_fixed+'px',
			                    'top' : topval,
			                    'z-index' : '1'
			                });
			                $('.dsgn-body').prepend($header_empty);
			            }
       		        	$('.header-empty').css('position','relative');
		            } else {
		            	$('header.navbar').removeClass('transparent');
		            }
		            if(window.innerWidth > 768) $('.menu-logo-top').hide();
		        });        
		    } else if($(document).scrollTop() < header_fixed && user_menu.hasClass('fixed') && !$('.dsgn-body').hasClass('sidebar')){
		        user_menu.fadeOut('fast', function(){
			        $('.header-empty').css('position','absolute');
		            $('.fixed').addClass('fixed-position');
		            user_menu.removeClass('fixed').fadeIn('fast');
		            if(!b.HEADER  || $('header.navbar').hasClass('sidebar') ) {
		            	$('.el_0').css('top','0');
		            } else {
		            	$('header.navbar').addClass('transparent');
		            	if($('.creatorlink-header').length == 1) $('div.header.fixed-position').addClass('top-zero');
		            }
		            $('.menu-logo-top').show();
		        });
		    }
		}

		var elFooter = function() {
			if(typeof b.pageContent[b.PAGE] == 'undefined' && $('.error_404.new_design').length > 0) $('.error_404.new_design').remove();
			if($('.el-footer').length > 0) {
				setTimeout(function() { 
					if($('.element:not(.el-footer)').length < 1 && !(b.MENULIST.indexOf(b.PAGE) > -1) && !b.ONE && !b.VIEW) {
						if($('.error_404.new_design').length == 0) {
							$('style#el-footercss').after(error_style);
							$('.element.el-footer').before(error_html); //404 error
						}
					}
					$('.el-footer').show(); 
				}, 300);
				return false;
			}
			
			if(b.FTAG == '') b.FTAG = '<div class="footer-' + b.SID + '"></div>';
		    $footer = $(b.FTAG);
		    $footer.find('.link-site-home').prop('href',URI); 
		    $footer.addClass('element')
		           .addClass('el-footer')
		           .addClass('hide')
		           .attr('data-type','footer')
		           .attr('data-el','el-footer')
		           .attr('data-id','footer')
		           .attr('data-name','footer-' + b.SID);

		    $footer.appendTo($('.dsgn-body'));
		    $('.dsgn-body').prepend('<style id="el-footercss">' + b.FCSS + '</style>');

			/*180822 add*/
			// before v1 creatorlink-box remove
			if($('.el-footer').find('.creatorlink-box').length > 0 ) {
				if($('.el-footer').find('.creatorlink-box').prev().hasClass('col-md-10')) $('.el-footer').find('.creatorlink-box').prev().removeClass('col-md-10').addClass('col-md-12');
				$('.el-footer').find('.creatorlink-box').remove();
			}
			// before v2 creatorlink-footer remove
			if( $('.el-footer').find('.creatorlink-footer').length > 0) {
				$('.el-footer').find('.creatorlink-footer').remove();
			}

			// made it with Creatorlink
			if(!b.VALIDPLAN || b.VALIDTYPE == 'PK') {
				var is_templates = checkTemplateSite(b.SID);
				if(!is_templates) {
					$('.goto-top').addClass('moved');
					setMadeWithCreatorlink();
				}	
			}

			setCLEscrowFooter(b.SID, b.VALIDTYPE, b.SETTINGS.sm_escrow);

		 	var isfooterAttach = typeof $footer.attr('data-flogo') == 'undefined' ? false : $footer.attr('data-flogo'),
	 		   	checkFixTypeMenu = (typeof $('header.navbar-fheader').attr('data-fixtype') != 'undefined' && $('header.navbar-fheader').attr('data-fixtype')) ? true : false;

	    	if(isfooterAttach) {
				if(b.ONE){
					if(b.VIEW) $footer.find('#site-home-footer').attr('href',URI).removeClass('mini-home');
					else $footer.find('#site-home-footer').attr('href','javascript:;').addClass('mini-home');
				} else $footer.find('#site-home-footer').attr('href',URI).removeClass('mini-home');
			}

	    	/*var block_display = (typeof b.SETTINGS.block_display != 'undefined' && b.SETTINGS.block_display) ? b.SETTINGS.block_display : {},
        		footer_display = (typeof block_display.footer_display != 'undefined' && block_display.footer_display) ? block_display.footer_display : 'ON';

			if(footer_display=='OFF') $('.footer-'+b.SID+'.el-footer').hide();*/

			/*180822  delete - powered by Creatorlink
			// before creatorlink-box remove
			if($('.el-footer').find('.creatorlink-box').length > 0 ) { 
				if($('.el-footer').find('.creatorlink-box').prev().hasClass('col-md-10')) $('.el-footer').find('.creatorlink-box').prev().removeClass('col-md-10').addClass('col-md-12');
				$('.el-footer').find('.creatorlink-box').remove();
			}

			if($('.el-footer').find('*[data-edit="true"]').first().closest('.row').children('div').length == 1 &&
				$('.el-footer').find('*[data-edit="true"]').first().closest('.row').children('div').hasClass('col-md-10') ) {
				$('.el-footer').find('*[data-edit="true"]').first().closest('.row').children('div').removeClass('col-md-10').addClass('col-md-12');
			}

			if(typeof b.VALIDPLAN != 'undefined' && b.VALIDPLAN && b.VALIDTYPE != 'PK') {
				if( $('.el-footer').find('.creatorlink-footer').length > 0 ) $('.el-footer').find('.creatorlink-footer').remove();
			} else {
				var el_f_style = $('.el-footer').attr('style');
				if(typeof el_f_style != 'undefined' && 
					(el_f_style.indexOf('display') > -1 || el_f_style.indexOf('opacity') > -1 || el_f_style.indexOf('z-index') > -1) ) $('.el-footer').removeAttr('style');
				if($('.el-footer').css('display') == 'none') $('.el-footer').css('display','block');
				if($('.el-footer').css('opacity') < 1) $('.el-footer').css('opacity',1);
				if($('.el-footer').css('z-index') != 'auto') $('.el-footer').css('opacity','auto');

				if( $('.el-footer').find('.creatorlink-footer').length == 0) setFooterCretorlinkBox();
				setFooterLink();
			}
			*/
			if($('.element:not(.el-footer)').length < 1 && !(b.MENULIST.indexOf(b.PAGE) > -1) && !b.ONE && !b.VIEW && b.PAGE != 'psearch') {
				show404();
			}

			changeBrokenImages($footer);

		    if(!b.FTAG || b.FOOTER) {
		        // $footer.hide();
		    } else {
		    	if(b.VIEW && b.PARENT.mode == 'shopping' && $(document).width() < 768) {
		    		$('.el-footer').css('margin-bottom','55px');
		    	}

		    	var block_display = (typeof b.SETTINGS.block_display != 'undefined' && b.SETTINGS.block_display) ? b.SETTINGS.block_display : {},
		        	footer_display = (typeof block_display.footer_display != 'undefined' && block_display.footer_display) ? block_display.footer_display : 'ON';

	        	if(footer_display!='OFF') {
			    	setTimeout(function() {
			    		$footer.removeClass('hide');
			    	},300);
			    }

			    setTimeout(function(){
					if(checkFixTypeMenu) {
						if(b.VALIDPLAN) setFixedMenuCss(false);
						else {
							$('.el-menu header.navbar[data-fixtype]').find('#tpl-menu').css({
								'width': '100%'
							});
						}
					} 
			    },80);
		    }
		}

		function setDefaultValue(value) {
			return (typeof value == 'undefined') ? '' : value;
		}

		function setDefaultValueEtc(type, el) {
			type = (typeof el.attr('data-contact-etc-type') != 'undefined' && el.attr('data-contact-etc-type') ) ? el.attr('data-contact-etc-type') : type;
            
            var input_type = ['text','email','number','tel','url'];
            if($.inArray(type,input_type) > -1) {
				return (typeof el.val() == 'undefined') ? '' : el.val();
			} else if(type == 'checkbox') {
				return ( el.prop('checked') ) ? 'O' : 'X';
			} else if(type == "radio") {
				return el.find('input:radio:checked').val();
			} else if(type == 'selectbox') {
				var result = (el.find('option').length > 0 ) ? el.find('option:checked').val() : el.find('.active').find('.opval').text();
				return result;
			} else {
				return 'etc article';
			}
		}

		$(document).off('contactSubmitSecurityUpdate.render').on('contactSubmitSecurityUpdate.render', function(e, $contactEL, pid, settings, blocklang) {
			setContactSubmitSecurity($contactEL, pid, settings, blocklang);
		});

		function setDefaultForm(el) {
			var ch_lang = getLang($(el + ' [form-idx]'), b.SID);
    		var type2 = $(el).attr('data-type2');
			
			$(el + ' [form-idx]').val('');
			$(el + ' [form-idx]').find('.form-date').val('');
			$(el + ' [form-idx]').find('.form-date').removeAttr('style')
			$(el).find('input:checkbox').removeAttr('checked');
			$(el).find('input:radio').removeAttr('checked');
			$(el).find('.checkbox-inline').removeClass('checked');
    		$(el).find('.radio-inline').removeClass('checked');
			$(el + ' [form-type="file.upload"]').find('label .file-uploaded-number').text('(0/10)');
			$(el + ' [form-type="file.upload"]').find('input[type="file"]').val('');
            $(el + ' [form-type="file.upload"]').find('input[type="text"]').val('');
            $(el + ' [form-type="file.upload"]').find('.file-title').text($.lang[ch_lang]['form.file.nofile']);

            if($(el + ' [form-type="file.upload"]').find('.file-row').length > 0) {
            	$(el + ' [form-type="file.upload"]').find('.file-row').remove();
            	$(el + ' [form-type="file.upload"]').find('.file-uploaded-number').text('(0/10)');
		    	$(el + ' [form-type="file.upload"]').find('.file-title').removeClass('hide');
            }

            if(type2 == 'form' && $(el).attr('data-captcha') != 'false' && $(el).find('input.input-captcha').length > 0) {
            	$(el).find('input.input-captcha').val('');
            	load_form_kcaptcha($(el), $(el).attr('data-id'));
            }

            if($(el).attr('data-type2') == 'franchise bar') {
		        $(el).find('.view-privacy').removeClass('active');
		        $(el).find('.franchise-form-select').each(function() {
		            var defaultText = $(this).attr('form-name') || $(this).find('select.franchise-form-select-native option:first').text();
		            $(this).find('select.franchise-form-select-native').val('');
		            $(this).find('.franchise-form-select-label').text(defaultText).removeClass('selected');
		            $(this).find('.dropdown-menu li').removeClass('active');
		        });
		        // $(el).find('.form-privacy textarea').hide();
		    }
		}

		function setDefaultContactForm(el) {
			$(el + ' [data-contact-firstname]').val('');
			$(el + ' [data-contact-lastname]').val('');
			$(el + ' [data-contact-email]').val('');
			$(el + ' [data-contact-website]').val('');
			$(el + ' [data-contact-phone]').val('');
			$(el + ' [data-contact-subject]').val('');
			$(el + ' [data-contact-message]').val('');
			$(el).find('input:checkbox').removeAttr('checked');
			$(el).find('input:radio').removeAttr('checked');
			$(el + ' [form-type="file.upload"]').find('input[type="file"]').val('');
            $(el + ' [form-type="file.upload"]').find('input[type="text"]').val('');
            $(el + ' [form-type="file.upload"]').find('.file-title').text("첨부된 파일이 없습니다.");

			if($(el).attr('data-captcha') == 'true' && $(el).find('input.input-captcha').length > 0) {
				$(el).find('input.input-captcha').val('');
				$(el).find('.form-captcha .error').remove();
				load_form_kcaptcha($(el), $(el).attr('data-id'));
			}
		}

		function setDefaultContactFormEtc(el) {
			$(el).find('[data-contact-etc]').each(function(i) {
				var type = (typeof $(this).attr('data-contact-etc-type') != 'undefined' && $(this).attr('data-contact-etc-type') ) ? $(this).attr('data-contact-etc-type') : $(this).attr('type');
				
				var input_type = ['text','email','number','tel','url'];
				if($.inArray(type,input_type)) {
					$(this).val('');
				} else if(type == "checkbox") {
					$(this).removeAttr('checked');
				} else if(type == "radio") {
					$(this).find('input:radio').first().click();
				} else if(type == "selectbox") {
					if($(this).find('option').length > 0) {
						$(this).find('option:first').attr('selected','selected');
					} else {
						$(this).find('.active').removeClass('active');
						$(this).find('li').first().addClass('active');
					}
				}
			});
		}

		var ieLineClamp = function() {
		    if(isIE()) {
		        $('[data-ie-clamp]').each(function(index, element) {
		            var clamp = $(this).attr('data-ie-clamp').split(','),
		                line = new Array();

		            $.each(clamp,function(k,v) {
		                line.push(v);
		            });

		            for(i=line.length; i<3; i++) line[i] = 0;
		            var idx = getScreenIndex();
		            var apply = line[idx];

		            // console.log($(element).text());
		            //safeClamp(element, apply);
		            $clamp(element, {clamp:apply, useNativeClamp:false });
		        });
		    }
		}

		var safeClamp = function (selector, lines) {
			lines = lines || 3; // a default
			$(selector).each( function() {
				if($(this).text()) {
					$clamp( this, { clamp: lines, useNativeClamp:false  });
				}
			});
		}

		$('.data-page-back, .toolbar-btn.back').live({
		    click : function() {
				var pPage = (b.ONE && b.PARENT.opage) ? b.PARENT.opage : b.PARENT.page;
				var page = b.PAGE.split(',');
				var inMenu = ($.inArray(pPage,b.MENULIST) == -1 && page[0] != '_product') ? false : true;

				if(!inMenu) {
					$(this).showModalFlat('INFORMATION','이동할 수 없습니다',true,false,'','ok');
					return false;
				} else {
					setGalleryReturnItemCookie(b.PARENT);
					if($.cookie('gallery') !== undefined && $.cookie('gallery') == 'all_products') {
						var c_g_p = (typeof $.cookie('gallery-page-all_products') != 'undefined') ? $.cookie('gallery-page-all_products') : 1;
				    	$.cookie('gallery', 'all_products', { path: '/', expires: 12 * 60 * 60 * 1000 });
				    	$.cookie('loadmore-all_products', c_g_p, { path: '/', expires: 12 * 60 * 60 * 1000 });
				    	
				    	var url_replace = (b.URL == '/') ? '' : b.URL;
				    	if(b.ONE) {
				    		_this.history.pushState(null,b.TITLE,url_replace + '/index#전체상품');
				    	} else {
				    		_this.history.pushState(null,b.TITLE,url_replace + '/전체상품');
				    	}
					} else {
						var c_g_p = (typeof $.cookie('gallery-page-' + b.PARENT.pid) != 'undefined') ? $.cookie('gallery-page-' + b.PARENT.pid) : 1;
				    	$.cookie('gallery',b.PARENT.pid, { path: '/', expires: 12 * 60 * 60 * 1000 });
				    	$.cookie('loadmore-' + b.PARENT.pid, c_g_p, { path: '/', expires: 12 * 60 * 60 * 1000 });
				    	
				    	var url_replace = (b.URL == '/') ? '' : b.URL;
				    	if(b.ONE) {
						_this.history.pushState(null,b.TITLE,url_replace + '/index#' + pPage);
				    	} else {
				    		var page = b.PAGE.split(',');
				    		if(page[1]=='template') {
					    		_this.history.pushState(null,b.TITLE,url_replace + '/' + page[0]);
				    		} else {
					    		_this.history.pushState(null,b.TITLE,url_replace + '/' + b.PARENT.page);
				    		}		    		
				    	}
					}
					
			    }
		    }
		});

	    $('#config-mode-view').click(function() {
	    	location.href = '//' + b.HOST + b.REFERER;
	    });

		$('body')
			.on('click','.mini-home, #goto-top, #quick-menu-top', function(event) { 
				event.preventDefault(); 
				$('body,html').animate({scrollTop: 0}, 900,'easeInOutQuart'); 
			})
			.on('click','#quick-menu-bottom', function(event) { 
				event.preventDefault(); 
				$('body,html').animate({scrollTop: document.body.scrollHeight}, 900,'easeInOutQuart'); 
			});

		var moveGallerySibling = function(seq, gallerySettings, page) {
			var settings = {};
			if(gallerySettings) {
				try {
					settings = (typeof gallerySettings == 'string') ? $.parseJSON(gallerySettings) : gallerySettings;
				} catch(e) {
					settings = {};
				}
			}

			var gallery_menu_link = resolveRenderGalleryMenuLink(settings || {}, b.SMENU),
				glink = gallery_menu_link.link,
				glink_uid = gallery_menu_link.uid;
			if(!glink || b.PARENT.mode != 'project') {
				var url_replace = (b.URL == '/') ? '' : b.URL;
				_this.history.pushState(null,b.TITLE,url_replace + '/' + page + '/view/' + seq);
				return;
			}

			try {
				if(checkBase64Encode(decodeURIComponent(glink))) glink = Base64.decode(decodeURIComponent(glink));
				else if(checkBase64Encode(glink)) glink = Base64.decode(glink);
			} catch(e) {
				if(checkBase64Encode(glink)) glink = Base64.decode(glink);
			}

			var target = (settings.glink_target == '_blank') ? '_blank' : '';
			var linkModal = $(this).showModalFlat(
				$.lang[LANG]['config.information'],
				$.lang[LANG]['gallery.sibling.link.confirm'],
				true,
				true,
				function() {
					var linkUrl = makeLinkUrl(glink, b.ONE, b.VIEW);
					var $link = $('<a></a>').attr('href', linkUrl).css('display', 'none');

					if(glink.match(/^\@/g) !== null) {
						$link.attr('attr-bookmark', glink.replace(/^\@/g, ''));
					} else if(glink.match(/^flink\@[0-9]/gi) !== null) {
						$link.attr('attr-flink', glink.replace(/^flink\@/gi, ''));
					} else if($.inArray(normalizeRenderMenuLinkPage(glink), b.MENULIST) > -1) {
						$link.attr('data-user-link', linkUrl);
						if(glink_uid) $link.attr('data-user-link-id', glink_uid);
					} else {
						$link.attr('attr-link', glink);
					}

					if(target) $link.attr('target', target);
					$('body').append($link);
					$link[0].click();
					setTimeout(function() { $link.remove(); }, 0);
					linkModal.modal('hide');
				},
				'cancel',
				'ok'
			);
		};

		$('.data-page-prev').live({
		    click : function(e) {
		        var page = b.PAGE.split(',');
		    	if(!$(this).hasClass('active') || b.PARENT.prev === null) return false;
		    	if(typeof b.PARENT.page == 'string' && $.inArray(b.PARENT.page,b.MENULIST) == -1 && page[0] != '_product') return false;
		    	if(b.PARENT.prev)
					moveGallerySibling(b.PARENT.prev, b.PARENT.prev_gsettings, page[0]);
		    }
		});

		$('.data-page-next').live({
		    click : function() {
		        var page = b.PAGE.split(',');
		    	if(!$(this).hasClass('active') || b.PARENT.next === null) return false;
		    	if(typeof b.PARENT.page == 'string' && $.inArray(b.PARENT.page,b.MENULIST) == -1 && page[0] != '_product') return false;
		    	if(b.PARENT.next)
					moveGallerySibling(b.PARENT.next, b.PARENT.next_gsettings, page[0]);
		    }
		});

		// [oldver Menu nav link] Click
		$(`#tpl-menu.nav > li:not(.siteUM,.siteLANG) a:not([href="javascript:;"]):not([href*="flink@"]),
			.cl-moption > .cl-moption-col > .cl-moption-row > a:not([href="javascript:;"]):not([href*="flink@"]),
			.el-menu header.navbar a#site-home
		`).live({
		    click : function(e) {
		    	e.preventDefault();
				if(typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple')) { 
					return false; 
				}
				if(typeof $(this).attr('data-toggle') != 'undefined') { return false; }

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

				var isClickMoption = ($(this).closest('.cl-moption-col').length > 0) ? true : false;
				var isClickSiteHome = (typeof $(this).attr('id') != 'undefined' && $(this).attr('id') == 'site-home') ? true : false;
				if(isClickSiteHome && !(b.ONE && !b.VIEW)) {
					$('.dsgn-body .element[data-type="gallery"]').each(function() {
						var $gallery = $(this), $scope = $gallery.closest('.elem'),
							$items = ($scope.length ? $scope : $gallery).find('.cl-gcate-list > .cl-gcate-item'),
							category = $.cookie('gallery-category-' + $gallery.attr('data-id')) || '';
						var $active = $items.filter(function() { return $(this).children('a').text().trim() === category; }).not('.hide').first();
						$items.removeClass('active');
						($active.length ? $active : $items.not('.hide').first()).addClass('active');
						$gallery.data('galleryCategoryRequestId', ($gallery.data('galleryCategoryRequestId') || 0) + 1);
					});
					clearGalleryReturnTarget(true);
				}

				var menuVer06 = ($('.el-menu .cl-menu-option').length > 0) ? true : false;
				var menuVer03 = ($('.el-menu > header').hasClass('navbar-fheader')) ? true : false;
				var menuVer02 = (!menuVer03 && $('.el-menu > header').hasClass('navbar-simple')) ? true : false;
				var menuVer01 = (!menuVer03 && !menuVer02) ? true : false;

				if($('body').width() < 769)  {
					var clickNavbarToggle = ( (menuVer03 && $('.navbar-toggle').css('visibility') == 'hidden') && !isClickSiteHome ||
											  (menuVer02 && !isClickSiteHome) ||
											  menuVer01
											) ? true : false;
					if(clickNavbarToggle) $('.navbar-toggle').click();
				}

				if(isClickMoption && !property.ONE) $(this).closest('header').find('.cl-menu-option').removeClass('open');
				if(!isClickSiteHome) {
					if($(this).hasClass('loginout')) {
						if(b.URL == '/render') {
							$(this).showModalFlat('INFORMATION','미리보기에서는 제공되지 않습니다.',true,false,'','ok');
							return false;
						}
						$('#loginModal').modal('show');
						$('#loginModal').css('z-index',1042);
						$('.modal-backdrop.fade.in').css('z-index', 1041);
					} else {
						$('#tpl-menu li').removeClass('active').removeClass('open');
						$(this).parent().addClass('active');

						if($(this).closest('.dropdown-menu').length>0) {
							if($('body').width() > 768) {
								$(this).closest('.dropdown').addClass('active').siblings().removeClass('active');
							} else {
								if(menuVer03) {
									$(this).closest('.menu-has-children').addClass('open').siblings().removeClass('open');
									$('#tpl-menu .menu-has-children:not(.open) ul.dropdown-menu').hide();
								} else {
									$(this).closest('.dropdown').addClass('open').siblings().removeClass('open');
									$('#tpl-menu .dropdown:not(.open) ul.dropdown-menu').hide();
								}
							}
						} else {
							if(menuVer03) $('#mobile-nav li.menu-has-children ul.dropdown-menu').hide();
							else {
								if($('body').width() < 768) $('#tpl-menu li.dropdown ul.dropdown-menu').hide();
							}
						}

						if(menuVer06) {
							$('.el-menu .cl-moption-row').removeClass('active');
							if($(this).is(':not([attr-bookmark])')) {
								$(this).closest('.cl-moption-row').addClass('active');
								if($(this).closest('.cl-moption-row[data-parent]').length > 0) $(this).closest('.cl-moption-col').find('.cl-moption-row:not([data-parent])').addClass('active');
							}
						}
					}
				}

				var loc = $(this).attr('href');
				var uri = (b.PUBLISH) ? loc : loc.replace('/render/','');
				var bookmark = $(this).attr('attr-bookmark');
				if(typeof bookmark !='undefined' && bookmark) return false;

				var blank = $(this).attr('target');
				if(typeof blank != 'undefined' && (blank == '_blank' || blank == 'blank')) {
					window.open(loc);
					e.stopPropagation();
					return false;
				}

				if(loc.match('^(mailto:|tel:|sms:|callto:|facetime:|skype:|sip:)')) {
					window.location.href = loc;
					return false;
				}
				if (moveRenderMenuLinkByClick(this)) {
					e.stopImmediatePropagation();
					return false;
				}

				if(b.ONE!='1') {
					if(loc == 'javascript:;') return false;

					if(uri == '/render' || uri == '/') {
						uri = b.MENULINK[0];
						$('body,html').animate({scrollTop: 0}, 900,'easeInOutQuart'); 
					}

					if(loc.match(/\@/g) === null && loc.match(/\//g) === null || loc.match(/\?clgc\=/g) !== null) {
						window.location.href = loc;
						return false;
					}
					var url = new getLocation(loc);
					golink(_this,url);
					// _this.history.pushState(null,b.TITLE,(b.PUBLISH) ? "/" + uri : "/render/" + uri);
				} else {
					if(loc == 'javascript:;') loc = '#';

					var hash = '';
					if(_this.b.PUBLISH) {
						if(loc.indexOf('/index/view/') > -1 && b.ONE) ;
						else loc = loc.replace('/index','');
					} else {
						if(loc.indexOf('/index/view/') > -1 && b.ONE) ;
						else loc = loc.replace('/render/index','');
					}
					hash = loc;

					var fstr = loc.charAt(0);
					var pathname = window.location.pathname;
					switch(fstr) {
						case '#':
							if(_this.b.PAGE == 'index') {
								if(pathname.charAt(1) == '_' && pathname.match(/^\/\_lang\//gi) === null) {
									loc = (_this.b.PUBLISH) ? '/'+loc : '/render/'+loc;	
									window.location.href = loc;
								} else {
									if($(this).hasClass('mini-home')) {
										$('body,html').animate({scrollTop: 0}, 900,'easeInOutQuart'); 
										history.pushState('', '', hash);
										return false;
									}
									var urlType = (b.PUBLISH) ? '/index' : '/render';
									_this.history.pushState(null,b.TITLE,urlType + hash);
								}
							} else {
								loc = (_this.b.PUBLISH) ? '/index' : '/render/index';
								_this.history.pushState(null,b.TITLE,loc);
								history.pushState('', '', loc + hash);
							}
							break;
						case '@':

							break;
						case '/':
							if(loc == '/render' || loc == '/') {
								loc = (_this.b.PUBLISH) ? '/index' : '/render/index';	
								$('body,html').animate({scrollTop: 0}, 900,'easeInOutQuart'); 
							}
							
							var url = new getLocation(loc);
							golink(_this,url);
							break;
						default:
							// var url = new getLocation(loc);
							// golink(_this,url);
							window.location.href = loc;
							break;
					}
	
					// window.location.href = loc;
				}
			}
		});

		// [oldver Menu nav link] Click (onepage)
		$(`.nav li a[href*=#]:not([href="javascript:;"]), 
			.cl-moption > .cl-moption-col > .cl-moption-row > a[href*=#]:not([href="javascript:;"])
		`).live({
		    click : function(e) {
				if(typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple')) {
					e.preventDefault();
					return false;
				}
		        menuClickMove = true;

		        var link = $(this).attr('href').replace('#','');
		        if(link.substring(0,1) == '/') link = link.substring(1,link.length);
		        if(b.MENULINK.indexOf(link) > -1) moveLinkPage(link);
		    }
		});

		$('.navbar-simple .nav li a .fa').live('click', function(e) {
			if($(this).closest('header').hasClass('navbar-simple')) {
				$(this).closest('a').next('ul.dropdown-menu').slideToggle(200).closest('li').toggleClass('open').siblings().removeClass('open').find('ul.dropdown-menu').slideUp(200);
				e.preventDefault();
				return false;
			} 
		});

		$('.navbar-simple .nav li a.dropdown-toggle[href="javascript:;"]').live('click', function(e) {
			e.preventDefault();
			if($('body').width() < 768) $(this).find('.fa').click();
			return false;
		});

		$('body').on('click', '.micon', function(e) { $('#goto-top').removeClass('show'); });

		$('body').on('touchstart.dropdown.data-api, click','header .siteUM-dmenu-wrap, header .siteLANG-dmenu-wrap', function(e) {
			if(e.target.className.indexOf('siteUM-dmenu-wrap') > -1 || e.target.className.indexOf('siteLANG-dmenu-wrap') > -1) {
				if($(this).hasClass('open')) {
					$(this).removeClass('open');
					$('#goto-top').addClass('show');
				}
			} 
		});

		$('body').on('touchstart.dropdown.data-api, click', 'header.navbar-simple .navbar-collapse.in', function(e) {
			if(e.target.className.indexOf('navbar-collapse') > -1) {
				$('.navbar-toggle').click();
			}
		});


		$('.fr-custom-button[data-external-link]:not([data-external-link=""]), .fr-fic[data-external-link]:not([data-external-link=""])').live({
			click: function() {
				var link = $(this).attr('data-external-link');
				if($(this).attr('target') != '_blank') {
					location.href = link;
				} else {
					window.open(link);
				}
			}
		});

		$('[data-type="gallery"] [data-loop="true"] > .grid').live({
			touchstart: function() {
				galleryStartHover();
			},
			touchend: function() {
				galleryCloseHover();
			},
			click: function() {
				galleryMovelink();
			}
		});

		$(document).on('click','.cl-gtoolbar .cl-gcate-item > a, .cl-gtoolbar .cl-gsort-item > a', function(e) {
			e.preventDefault();
			var $clickTarget = $(this);
			var $clickItem = $clickTarget.closest('.cl-gcate-item, .cl-gsort-item');
			var $clickList = $clickTarget.closest('.cl-gcate-list, .cl-gsort-list');
			var $clickNav = $clickTarget.closest('.cl-gcate, .cl-gsort');
			var $clickGToolbar = $clickTarget.closest('.cl-gtoolbar');
			var $clickBlock = ($clickGToolbar.closest('.elem').length > 0) ? $clickGToolbar.closest('.elem').find('.element[data-type="gallery"]') : $clickGToolbar.closest('.element[data-type="gallery"]');

			var isCategory = $clickNav.is('.cl-gcate');
			var isSort = $clickNav.is('.cl-gsort');

			if ($clickItem.hasClass('active')) return;

			if(isCategory) {
				if($clickNav.hasClass('empty')) {
					$clickTarget.blur();
					return false;
				}

				if($clickItem.hasClass('total')) {
					return false;
				}
			}

			$clickItem.addClass('active').siblings().removeClass('active');
			if(isSort) {
				var click_label = $clickTarget.text().trim();
				$clickGToolbar.find('.cl-gsort-active').html(click_label);
				$clickNav.removeClass('open');
			}

			var pid = $clickBlock.attr('data-id');
			var idx = $clickTarget.attr('data-idx');
			var orderby = $clickGToolbar.find('.cl-gsort-item.active > a').attr('data-orderby') || 'recent';
			var sfl = 'category';
			var stx = $clickGToolbar.find('.cl-gcate-item.active > a').not('[data-idx="0"]').text() || '';

			if (pid == 'all_products') {
				sfl = 'orderby';
				stx = $(this).attr('data-orderby');
				orderby = stx;
			}

			var requestId = ($clickBlock.data('galleryCategoryRequestId') || 0) + 1;
			$clickBlock.data('galleryCategoryRequestId', requestId);
			var keepGToolbarVisible = $clickGToolbar.is('[data-mode="gallery"][data-sticky="ON"]')
				&& $clickGToolbar.closest('.elem.elem-visible').hasClass('_gtoolbar_visible');
			var $galleryEmpty = $('<div></div>');

			var val = _this.galleryEL[pid];
			var tag = htmlspecialchars_decode(val.eltag,'ENT_QUOTES');
			var elsettings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {};
			var categoryAutoScroll = !isCategory || ($clickBlock.attr('data-category-autoscroll') || elsettings.category_autoscroll) !== 'OFF';
			if(categoryAutoScroll) {
				setTimeout(function() {
					goToElement($clickBlock);
				}, 0);
			}
			var block_lang = ($(tag).attr('data-blocklang')) ? $(tag).attr('data-blocklang') : LANG;
			var checkGalleryListSample = false;
			var checkGalleryListEmpty = true;

			// 비동기 요청마다 독립된 템플릿으로 목록을 만든다.
			var p = $(tag).clone();
			p.find('[data-loop="true"]').empty();

			var nodes = $(tag).find('[data-loop="true"]').children('.grid');
			initGalleryField(nodes);
	
			var g_number = $(tag).find("[data-loop='true']").data('gallery-no');
			var view = $(tag).find('[data-loop="true"]').data('view');
			var i = [];
			var total = 0;
			var display = 0;

			var checkLoadmoreInLoop = ($(tag).find('[data-loop="true"] .loadmore-wrap').length) ? true : false;
			var glm = $(tag).find('.loadmore-wrap');

			if(typeof view == 'undefined') view = 10;
			var cookie_page = 1;
			var cookie_view = view;
			var cookie_gallery_category = (typeof stx != 'undefined') ? stx : '';
			var is_gc_cookie = cookie_gallery_category !== ''; // 이전 쿠키가 아닌 현재 선택 기준
			var cookie_gallery_orderby = (typeof orderby != 'undefined')? orderby : 'recent';

			// $.cookie('gallery',val.seq, { path: '/', expires: 12 * 60 * 60 * 1000 });
			// $.cookie('loadmore-' + val.seq, cookie_page, { path: '/', expires: 12 * 60 * 60 * 1000 });
			$.cookie('gallery-page-' + val.seq, cookie_page, { path : '/', expires: 12 * 60 * 60 * 1000 });
			$.cookie('gallery-category-' + val.seq, cookie_gallery_category, { path : '/', expires: 12 * 60 * 60 * 1000 });
			$.cookie('gallery-orderby-' + val.seq, cookie_gallery_orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
			$.removeCookie('loadmore-' + val.seq, { path : '/' });
			$.removeCookie('gallery', { path : '/' });

			var checkGallerySVG = ($(tag).find('.gimg-svg-wrap').length > 0) ? true : false;
			var checkGFrameTitleOFF = (val.mode == 'gallery' && (typeof elsettings.gframe_title_visible != 'undefined' && elsettings.gframe_title_visible == 'OFF')) ? true : false;

			var checkUseComment = checkUseCommentFunc(val.mode, val.eltag);
			var checkUseLike = checkUseLikeFunc(val.mode, val.eltag);

			$.ajax({
				url: '/template/gallery/list/pid/' + val.seq + '/sid/' + b.SID + '/spage/' + b.PAGE + '/view/' + cookie_view + '/publish/' + b.PUBLISH + param,
				data: { g_mode: val.mode, visible: true, sfl: sfl, stx: stx, orderby: cookie_gallery_orderby },
				dataType: 'json',
				type: 'POST',
				async: true,
				cache: false,
				success: function (data) {
					if ($clickBlock.data('galleryCategoryRequestId') !== requestId) return;
					$('.galleryPL'+val.seq).find('[data-loop="true"]').empty();
					$.each(data.list, function (idx, value) {
						i.push(value);
					});

					total = (typeof data.total.list_total != 'undefined') ? data.total.list_total : data.total;
					display = data.list.length;

					if( total > 0 ) checkGalleryListEmpty = false;
					if( i.length>0 || (i.length==0 && is_gc_cookie) ) {
						var loop_count = nodes.length, item_index = 0;
						var elem = [];
						$.each(data.list,function(index,v) {
							var loop_pos = index%loop_count;
							var c = nodes[loop_pos];
							var isTitle = (v.title.length > 0) ? true:false;

							$(c).find('.non_text').removeClass('non_text');
							if(val.mode != 'shopping') {
								if(v.title.length==0) $(c).find('.figure.title').removeClass('non_text').addClass('non_text');
								if(v.caption.length==0) $(c).find('.figure.caption').removeClass('non_text').addClass('non_text');
							}

							v.title = (v.title.length>0) ? v.title : $.lang[block_lang]['editor.block.gallery.sample.title'];
							v.caption = (v.caption.length>0) ? v.caption : $.lang[block_lang]['editor.block.gallery.sample.caption'];

							$(c).addClass('gallery-item').attr('data-index',index).attr('data-seq',v.seq);
							$(c).attr('data-gallery-product-url', val.seq == 'all_products' ? (v.product_url || '') : '');

							var vgsettings = (typeof v.gsettings != 'undefined' && v.gsettings) ? $.parseJSON(v.gsettings) : {},
								img_path = (typeof vgsettings['storage'] != 'undefined') ? vgsettings['storage'] : _this.b.RESOURCE + '/' + _this.b.SID + '/',
								img_original = (typeof vgsettings['storage'] != 'undefined') ? img_path + '1920/' : img_path;

							var folder = (val.folder == 0) ? '' : val.folder + '/',
								src = getServeImage(v.image,val.folder,img_path),
								src_s0 = getServeImage(v.image,'0',img_path);
							$(c).attr('data-default-gallery-href', val.mode == 'gallery' ? src_s0 + '?gpos=' + v.pos : '');
							if($(c).find('img').length > 0) $(c).find('img').attr('src',src);
							ensureGalleryResponsiveImageClass($(c), v.image_fallback);
							if($(c).find('.g-img').length > 0) $(c).find('.g-img').css('background-image', 'url('+src+')');
							if(checkGallerySVG) {
								var gimgSVG = $(c).find('.gimg-svg-wrap svg');
								gimgSVG.find('pattern').attr('id','gimgSvg_'+val.elname+'_'+index);
								gimgSVG.find('image').attr('xlink:href', src);
								gimgSVG.find('polygon, path').attr('fill', 'url(#gimgSvg_'+val.elname+'_'+index+')');
							}
							
							var gallery_menu_link = resolveRenderGalleryMenuLink(vgsettings, _this.b.SMENU),
								glink = gallery_menu_link.link,
								glink_uid = gallery_menu_link.uid,
								glink_target = (typeof vgsettings['glink_target'] != 'undefined' && vgsettings['glink_target']) ? vgsettings['glink_target'] : '';

							if(glink) {
								if(glink.match(/^\@/g) !== null) {															// link-type: link-bookmark ==> a[attr-bookmark]
								} else if(glink.match(/^flink\@[0-9]/gi) !== null) {										// link-type: link-file     ==> a[attr-flink]
									glink_target = '';
									} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {	// link-type: link-menu     ==> a[data-user-link]
								} else {																					// link-type: link-out      ==> a[attr-link]
									if(checkBase64Encode(glink)) glink = Base64.decode(glink);
								}
							}

							$(c).find('a').removeAttr('data-gallery').removeAttr('data-user-link').removeAttr('data-user-link-id').removeAttr('attr-bookmark').removeAttr('attr-link').removeAttr('attr-flink');
							var gallery_page_chmod = elsettings && elsettings.gallery_page_chmod || null;
							var umgrade = property && property.UMGRADE ? (property.UMGRADE.seq || property.UMGRADE.grade_id || null) : null;
							if (typeof gallery_page_chmod === 'string') {
								try { gallery_page_chmod = JSON.parse(gallery_page_chmod); }
								catch (e) { gallery_page_chmod = gallery_page_chmod ? gallery_page_chmod.split(',') : []; }
							}
							gallery_page_chmod = $.isArray(gallery_page_chmod) ? $.map(gallery_page_chmod, function(v) { return String(v); }) : [];
							umgrade = (umgrade !== null && typeof umgrade != 'undefined') ? String(umgrade) : null;
							$(c).removeClass('noneShoppingGrade').removeAttr('data-shopping-grade-msg');
							if (isShoppingGradePriceHidden(v) && property['SITEUM'] >= 1) {
								$(c).addClass('gallery-item').addClass('nonePrice');
								$(c).find('a').attr('href', '#');
							} else {
								if(isShoppingGradeBlocked(v, elsettings, property)) {
									$(c).addClass('gallery-item').addClass('noneShoppingGrade');
									$(c).attr('data-shopping-grade-msg', getShoppingGradeBlockedMessage(v));
									$(c).find('a').attr('href', '#');
								} else if(glink) {
									var glink_val = makeLinkUrl(glink, b.ONE, b.VIEW);
									$(c).find('a').attr('href',glink_val);

									if(glink.match(/^\@/g)) {
										$(c).find('a').attr('attr-bookmark',glink.replace(/^\@/g,''));
									} else if(glink.match(/^flink\@[0-9]/g) !== null) {
										$(c).find('a').attr('attr-flink',glink.replace(/^flink\@/g,''));
									// IE ERROR_includes__H.20210603
									// } else if(_this.b.MENULIST.includes(glink.replace(/ /g,'-'))) {
										} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {
										$(c).find('a').attr('data-user-link',glink_val);
										if(glink_uid) $(c).find('a').attr('data-user-link-id',glink_uid);
									} else {
										$(c).find('a').attr('attr-link',glink);
									}
								} else {
									if (val.mode == 'gallery') {
										src_s0 = src_s0 + '?gpos='+v.pos;

										$(c).find('a').attr('href', src_s0);
										$(c).find('a').attr('data-gallery', '#gframe-' + val.seq);
									} else {
										if(val.seq == 'all_products') {
											$(c).find('a').attr('href', v.product_url);
										} else {
											if(_this.b.LUX) $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/_product/' + v.seq);
											else $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/' + _this.b.PAGE + '/view/' + v.seq);
			
											// $(c).find('a').attr('href', ((URI=='/') ? '' : URI) + '/' + b.PAGE + '/view/' + v.seq);
										}
									}
								}
							}

							if(glink_target == '_blank') $(c).find('a').attr('target','_blank');
							else $(c).find('a').removeAttr('target');

							if(checkGFrameTitleOFF || !isTitle) $(c).find('a').attr('data-title', '');
							else $(c).find('a').attr('data-title', v.title);

							// caption
							var ftitle = $(c).find('h5.figure'),
								fcaption = $(c).find('p.figure').not('.comment'),
								fdatetime = $(c).find('.figure.datetime'),
								fhashtag = $(c).find('.figure.hashtag'),
								fbrand = $(c).find('.figure.brand'),
								fprice = $(c).find('.figure.price'),
								freview = $(c).find('.figure.review'),
								fcomment = $(c).find('.figure.comment'),
								flike = $(c).find('.figure.like'),
								fbasket = $(c).find('.figure.basket');

							$(c).find('figcaption').removeClass('hide');
							if (v.title || v.caption) {
								var gallery_caption = v.caption;
								gallery_caption = gallery_caption.replace(/\n/g,'<br />');

								ftitle.html(v.title);
								fcaption.html(gallery_caption);
								if(fdatetime.length > 0) fdatetime.text(v.datetime);
								if(fhashtag.length > 0) fhashtag.text(v.hashtag);
							}

							if(g_number) {
								var g_index = String(index + 1),
									g_num = g_index.padStart(g_number, '0');
								$(c).find('.figure.number').text(g_num);
							}

							if(fbrand.length > 0) {
								var fbrand_name = (typeof v.brand_name != 'undefined' && v.brand_name) ? v.brand_name : '';
								fbrand.html(v.brand_name);
							}

							if(val.mode == 'shopping' || val.seq == 'all_products') {
								fcomment.addClass('hide');
								flike.addClass('hide');
								v.price = typeof v.price != 'undefined' ? parseFloat(v.price) : 0;
								v.sale = typeof v.sale != 'undefined' ? parseFloat(v.sale) : 0;
								var productGradeOnOff = getShoppingGradeProductGradeOnOff(v);
								$(c).attr('data-editor-grade-price-enabled', productGradeOnOff).attr('data-config-grade-price-enabled', productGradeOnOff);
								var checkPriceHidden = isShoppingGradePriceHidden(v),
									base_gallery_price = (v.price && !checkPriceHidden) ? v.price : 0,
									base_gallery_sale_price = (typeof v.sale != 'undefined' && v.sale > 0 && v.sale > v.price && !checkPriceHidden) ? v.sale : 0,
									gallery_price = base_gallery_price,
									gallery_sale_price = base_gallery_sale_price,
									gallery_sale_per = (typeof v.sale_per != 'undefined' && v.sale_per && !checkPriceHidden) ? v.sale_per+'%' : '',
									grade_price_display = elsettings.grade_price_display == 'ON',
									grade_discount_grade = getShoppingGradePreviewDiscountGrade(data.grade),
									grade_discount_applied = false,
									grade_gallery_price = 0,
									product_soldout = '품절',
									product_no_sale = (typeof elsettings.sh_soldout == 'string') ? elsettings.sh_soldout : '구매불가',
									product_status = '';
								if (
									!checkPriceHidden &&
									isShoppingGradeProductGradePriceEnabled(v)
								) {
									grade_gallery_price = calcShoppingGradeDisplayPrice(base_gallery_price, grade_discount_grade);
									grade_discount_applied = grade_gallery_price !== null;
								}
								if(v.status == 'off' && !checkPriceHidden) {
									product_status = '<span class="cl-sh-soldout">' + product_no_sale + '</span>';
								} else if(v.quantity_on == 'on' && v.quantity < 1 && !checkPriceHidden) {
									product_status = '<span class="cl-sh-soldout">' + product_soldout + '</span>';
								}
								$(c).find('.cl-sh-soldout').remove();
								if(product_status != '') $(c).attr('data-soldout',true);
								else $(c).removeAttr('data-soldout');

								$(c).find('.product-badge').remove();
								product_status += drawBadgeList(v.use_badge, data.badge_settings);

								$(c).find('.cl-sh-limit').remove();
								if(v.status == 'lim') {
									if(v.sale_now == false) {
										var product_limit = '<p class="cl-sh-limit">상품 구매 가능 기간이 아닙니다.</p>';
										if(freview.length > 0) {
											freview.after(product_limit);
										} else {
											$(c).find('figcaption:not(.top) .figure:last-child').after(product_limit);
										}
									}
								}

								// $(c).find('a').removeAttr('data-gallery').removeAttr('data-user-link').removeAttr('attr-bookmark').removeAttr('attr-link').removeAttr('attr-flink');
								// if (typeof v.price_hidden != 'undefined' && v.price_hidden == 'ON' && property['SITEUM'] >= 1) {
								// 	console.log(222);
								// 	$(c).addClass('gallery-item').addClass('nonePrice');
								// 	$(c).find('a').attr('href', '#');
								// } else {
								// 	console.log(22222);
								// 	if(glink) {
								// 		var glink_val = makeLinkUrl(glink, b.ONE, b.VIEW);
								// 		$(c).find('a').attr('href',glink_val);

								if($(c).find('ul.figure.price').length > 0) {
									// var price_off = (v.sale_price > 0 && v.sale_price > v.price) ? 100 - Math.floor((v.price / v.sale_price) * 100) : 0,
									// 	off_str = (price_off > 0) ? price_off + '% ' : ''
									var off_str = (v.sale_rate > 0) ? v.sale_rate + '% ' : '';
									if(!_this.b.LUX) off_str = gallery_sale_per;
									if(!off_str && gallery_sale_price > 0 && gallery_price > 0 && gallery_price < gallery_sale_price) {
										var price_off = Math.round(((gallery_sale_price - gallery_price) / gallery_sale_price) * 100);
										off_str = (price_off > 0) ? price_off + '% ' : '';
									}
									//Ver2
									if(!checkPriceHidden) {
										var $priceWrap = $(c).find('ul.figure.price'),
											$priceVal = $priceWrap.find('.price-val'),
											$priceSale = $priceWrap.find('.price-sale'),
											$priceSalePer = $priceWrap.find('.price-sale-per');
										$priceWrap.find('.sp-price, .grade-discount-price').remove();
										if($priceSale.length > 0 && $priceSalePer.length == 0) {
											$priceSale.after('<li class="price-sale-per hide"></li>');
											$priceSalePer = $priceWrap.find('.price-sale-per');
										}
										$priceWrap.css({display:'', flexDirection:'', alignItems:''});
										$priceVal.css({order:'', display:''});
										$priceSale.css({order:'', display:'', marginRight:''});
										$priceSalePer.css({order:'', display:'', marginLeft:'', marginTop:''});
											$priceVal.html('￦' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
										$priceVal.removeClass('hide');

										if(gallery_sale_price > 0 && gallery_price  < gallery_sale_price) {
											$priceSale.html('￦' + gallery_sale_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
												$priceSalePer.html(off_str);
											$priceSale.removeClass('hide');
												$priceSalePer.removeClass('hide');
											if(!grade_discount_applied && _this.b.LUX && (v.hashtag).indexOf('특가세일') > -1 && $(c).find('ul.figure.price .sp-price').length == 0) {
												$(c).find('ul.figure.price .price-sale').after('<li class="sp-price">특가세일</li>');
											}
										} else {
											$priceSale.addClass('hide').html('');
											$priceSalePer.addClass('hide').html('');

										}

										if(grade_price_display && grade_discount_applied) {
											$priceWrap.append('<li class="grade-discount-price"><span class="grade-discount-price-value">￦' + grade_gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + '</span><span class="grade-discount-price-label">나의 할인가</span></li>');
										}

										$(c).find('ul.figure.price .price-unit-pricing').remove();
										if(v.product_unit_str) {
											$(c).find('ul.figure.price').append(`<li class="price-unit-pricing">${v.product_unit_str}</li>`); // 단위당 가격
										}
									} else {
										$(c).find('ul.figure.price .price-val').html('￦0');
										$(c).find('ul.figure.price .price-val').addClass('hide');
									}
									if(val.seq == 'all_products' && checkPriceHidden) $(c).find('ul.figure.price').html('');
									if(product_status) $(c).find('ul.figure.price').append('<li>'+product_status+'</li>');

									var badge_size = getBadgeSize(data.badge_settings);
									$(c).find('.cl-sh-soldout').removeClass('badge-small badge-medium badge-large');
									$(c).find('.cl-sh-limit').removeClass('badge-small badge-medium badge-large');
									if(badge_size) {
										$(c).find('.cl-sh-soldout').addClass(badge_size);
										$(c).find('.cl-sh-limit').addClass(badge_size);
									}
								} else {
									//Ver1
									if(fprice.length == 0) fprice = fcaption;
									
									if(checkPriceHidden) fprice.html('');
									else fprice.html('<span class="figure-krw">￦</span>' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + product_status);
								}

								if($(c).find('ul.figure.review').length > 0) {
									var gallery_review = (v.review_onoff && v.review_cnt) ? v.review_cnt : 0;
									if(gallery_review > 0) {
										$(c).find('ul.figure.review, ul.figure.review li').removeClass('hide');
										$(c).find('ul.figure.review .figure-review-cnt').html(gallery_review);
										$(c).find('ul.figure.review .figure-review-score').html(v.review_score);
									} else {
										$(c).find('ul.figure.review, ul.figure.review li').addClass('hide');
										$(c).find('ul.figure.review .figure-review-cnt, ul.figure.review .figure-review-score').html('');
									}
								}

								if(fbasket.length > 0) {
									var checkOldBlock = ($(c).find('.figure.basket[data-oldver="true"]').length > 0) ? true : false,
										checkOldverBasket = (typeof elsettings.field_oldver != 'undefined' && elsettings.field_oldver && elsettings.field_oldver.indexOf('basket') > -1) ? true : false,
										checkDisabledBasket = (typeof elsettings.field_disable != 'undefined' && elsettings.field_disable && elsettings.field_disable.indexOf('basket') > -1) ? true : false;
									if(v.basket_off || v.shopping_grade_hidden == 'ON') fbasket.addClass('cannotby hide');
									else if(val.seq == 'all_products') fbasket.removeClass('hide');
									else if(checkDisabledBasket || (!checkDisabledBasket && checkOldBlock && !checkOldverBasket)) fbasket.addClass('hide');
									else if(property.VALIDTYPE != 'SM') fbasket.addClass('hide');
									else fbasket.removeClass('hide');
								}

							} else {
								fbrand.addClass('hide');
								fprice.addClass('hide');
								freview.addClass('hide');
								fbasket.addClass('hide');

								if ( checkUseComment 
									&& elsettings.comment_display == 'ON'
									&& !(elsettings.field_disable !== undefined && elsettings.field_disable.indexOf('comment') > -1)
									&& fcomment.length > 0
									&& (typeof v.comment_cnt != 'undefined' && v.comment_cnt > 0)
								) {
									fcomment.removeClass('hide');
									fcomment.find('.figure-comment-cnt').html(v.comment_cnt);
								} else {
									fcomment.addClass('hide');
									fcomment.find('.figure-comment-cnt').empty();
								}
	
								if ( checkUseLike 
									&& (elsettings.like_display !== undefined && elsettings.like_display != 'N')
									&& !(elsettings.field_disable !== undefined && elsettings.field_disable.indexOf('like') > -1)
									&& flike.length > 0
								) {
									flike.removeClass('hide').find('.figure-like-cnt').html(0);
									if(v.like !== undefined) {
										flike.find('.figure-like-cnt').html(v.like.cnt);
										if (v.like.own && v.like.cnt > 0) flike.attr('data-like', v.seq).addClass('active');
									}
								} else {
									flike.addClass('hide');
								}
							}
							
							if(checkUseLike == false) flike.html('');

							if(val.mode == 'gallery') {
								if(index < cookie_view) {
									$(p).find('[data-loop="true"]').append($(c)[0].outerHTML);
								} else {
									$(c).find('figure').remove();
									$('.galleryPL'+val.seq).find('[data-loop="true"]').append($(c)[0].outerHTML);
								}
								if (total == 2) {
									$(c).find('figure').remove();
									$galleryEmpty.append($(c)[0].outerHTML);
								}
							} else {
								$(p).find('[data-loop="true"]').append($(c)[0].outerHTML);
							}
						});
					} else {
						// All에서 등록 항목이 없으면 최초 표시와 같은 샘플 이미지를 복원한다.
						if(cookie_gallery_category === '') {
							checkGalleryListSample = true;
							$(p).find('[data-loop="true"]').append(nodes);
						}
					}
					if(checkLoadmoreInLoop) $(p).find('[data-loop="true"]').append(glm);
					tag = $(p)[0].outerHTML;

                    var $twoItemGalleryClones = $galleryEmpty.find('.gallery-item').has('[data-gallery]');
                    if (val.mode == 'gallery' && total == 2 && $twoItemGalleryClones.length == 2) {
                        $.each($twoItemGalleryClones, function(i,v) {
							var gallerySeq = $(v).attr('data-seq');
							if($('.galleryPL'+val.seq).find('.gallery-item[data-seq='+gallerySeq+']').length == 0) $('.galleryPL'+val.seq).find('[data-loop="true"]').append($(v).attr('data-index', i+2));
						});
					}
			
					if ($(tag).find('[data-gallery]').length) tag = appendGalleryFrame($(tag), val.seq, val.type, val.elsettings);
					updateGalleryCategoryView();
				}
			});

            function updateGalleryCategoryView() {
                var $tag = $(tag);
                var $galleryEL = $('.element[data-id="' + val.seq + '"]');
                var g_settings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {};

                applyRenderBgVideoLayer($galleryEL, g_settings);

                changeBrokenImages($tag);
                $.each($tag.find('[data-edit="true"]'), function() {
                    var source = $(this).html();
                    source = source.replace(/&lt;&nbsp;/g,'&lt;').replace(/&nbsp;&gt;/g,'&gt;');
                    $(this).html(source);
                });


				if(total > 0 || checkGalleryListSample) $galleryEL.find('[data-loop="true"]').replaceWith($tag.find('[data-loop="true"]'));
				else $galleryEL.find('[data-loop="true"]').empty();
				showHideGalleryField($galleryEL, g_settings);
				reloadBlockMasonry('init',$galleryEL);

				var $glmBtnWrap = $galleryEL.find('.loadmore-wrap');
				var $glmBtn = $galleryEL.find('.loadmore-wrap .gallery-loadmore');
				var checkLoadmore = (total > view && total > cookie_view && !checkGalleryListEmpty) ? true : false;
				var glm_lang = LANG;
				if(typeof g_settings.loadmore_lang != 'undefined' && g_settings.loadmore_lang && $.inArray(g_settings.loadmore_lang.toLowerCase(), ['ko','en']) > -1) glm_lang = g_settings.loadmore_lang.toLowerCase();
				else if(typeof block_lang != 'undefined' && $.inArray(block_lang, ['ko','en']) > -1) glm_lang = block_lang;
				var glm_txt = $.lang[glm_lang]['config.loadmore'];

				if($glmBtnWrap.length == 0) {
					// gallery loadmore btn - default (ver1)
					if(checkLoadmore) {
						var glm_class = (val.feature=='masonry') ? 'gallery-loadmore masonry-layout' : 'gallery-loadmore',
							glm_btn = '<div class="' + glm_class + '" data-loadmore="true" data-selector=".gallery-loadmore" data-total="' + total + '" data-id="' + val.seq + '" data-page="2" data-view="' + view + '" data-folder="' + val.folder + '" data-mode="' + val.mode + '">' + glm_txt +' &nbsp;(<span class="display">' + cookie_view + '</span> / ' + number_format(total) + ')</div>';

						if($galleryEL.find('.gallery-loadmore').length > 0) $galleryEL.find('.gallery-loadmore').replaceWith(glm_btn);
						else $galleryEL.append(glm_btn);
					} else $galleryEL.find('.gallery-loadmore').remove();

				} else {
					// gallery loadmore btn - custom (ver2)
					if(checkLoadmore) {
						if(val.feature=='masonry') $glmBtn.addClass('masonry-layout');
						else $glmBtn.removeClass('masonry-layout');
						$glmBtn.attr('data-loadmore','true').attr('data-id',val.seq).attr('data-total',total).attr('data-page',2).attr('data-view',view).attr('data-folder',val.folder).attr('data-mode',val.mode);
						$glmBtn.find('.label').text(glm_txt);
						$glmBtn.find('.display .view').text(cookie_view);
						$glmBtn.find('.display .total').text(total);
						$glmBtnWrap.removeClass('hide').fadeIn();
					} else {
						$glmBtnWrap.fadeOut().addClass('hide');
						$glmBtn.removeAttr('data-loadmore').removeAttr('data-id').removeAttr('data-total').removeAttr('data-page').removeAttr('data-view').removeAttr('data-folder').removeAttr('data-mode').removeClass('masonry-layout');
						$glmBtn.find('.label').text(glm_txt);
						$glmBtn.find('.display .view').text('0');
						$glmBtn.find('.display .total').text('0');
					}
				}

				if($galleryEL.has('input.gjs').length) setGalleryJS('change-loop',$galleryEL);
				setBlockAOS($galleryEL,{block:g_settings});
				if(keepGToolbarVisible) {
					const $visibleElem = $galleryEL.closest('.elem.elem-visible');
					if($visibleElem.length > 0) {
						$galleryEL.attr('data-gtoolbar-keep-visible','true');
						$visibleElem.addClass('_gtoolbar_visible');
					}
				}

				if($galleryEL.find('*[data-direffect="true"]').length > 0 ) {
					setTimeout(function() {
						$galleryEL.find('.grid').each(function() {
							$(this).hoverdir();
						});
					}, 400);
				}

				if(categoryAutoScroll) {
					setTimeout(function() {
						goToElement(`.${$galleryEL.attr('data-el')}`);
					}, 0);
				}
			}
		});

		$(':not(.review-sample-block) .review-sort-nav .toggle-dropdown').live({
		    click: function(e) {
		        $(this).closest('.review-sort-nav').toggleClass('open');
		    }
		});

		$(':not(.review-sample-block) .review-sort-nav li a').live({
		    click: function() {
	        	if ($(this).closest('li').hasClass('active')) return;

	        	var review_block_id = $(this).closest('.element').attr('data-id');
	        	var idx = $(this).attr('data-idx'),
		            orderby = $(this).attr('data-orderby');
	            $('.element[data-id="'+review_block_id+'"] .review-sort-nav li').removeClass('active');
	            $('.element[data-id="'+review_block_id+'"] .review-sort-nav li').eq(idx).addClass('active');
	            $('.element[data-id="'+review_block_id+'"] .review-sort-nav .active-sort').text($(this).text().trim());
	            $(this).closest('.review-sort-nav').removeClass('open');

	        	var val = _this.galleryEL[review_block_id];
            	var settings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {};
            	var gallery_data = (typeof settings.gallery_data != 'undefined' && settings.gallery_data) ? settings.gallery_data : {};
            	var cookie_review_orderby = (typeof orderby != 'undefined')? orderby : 'recent';

            	$.cookie('review-orderby-' + review_block_id, cookie_review_orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
            	$.reviewContents.init(review_block_id, gallery_data);
		    }
		});

		$(':not(.review-sample-block) .review-data-loadmore').live({
		    click: function() {
		    	var review_block_id = $(this).attr('data-id'),
					page_num = (typeof $(this).attr('data-page') != 'undefined') ? Number($(this).attr('data-page')) : 1,
					view = (typeof $(this).attr('data-view') != 'undefined') ? Number($(this).attr('data-view')) : 6,
					$review_elLoadmore = $(this),
					$review_el = $('.element[data-id="' + review_block_id + '"]'),
					$rContainer = $review_el.find('.container'),
					$rLoop = $review_el.find('[data-loop="true"]'),
		            $ro = $review_el.find('.review-sort-nav li.active a'),
		            orderby = ($ro.length > 0) ? $ro.attr('data-orderby') : 'recent';

		        var val = _this.galleryEL[review_block_id];
            	var settings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {};
            	var gallery_data = (typeof settings.gallery_data != 'undefined' && settings.gallery_data) ? settings.gallery_data : {};
            	// var cookie_review_orderby = (typeof orderby != 'undefined')? orderby : 'recent';

            	$.cookie('review-orderby-' + review_block_id, orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
            	$.reviewContents.update(review_block_id, gallery_data, orderby, page_num);
		    }
		});

		// menu ver3 : fheader - #mobile-nav show/hide function
		$(document).on('click', 'ul li.siteSEARCH > a.psearch-btn, ul li.siteSEARCH .psearch-overlay.open, ul li.siteSEARCH .psearch-input', function(e) {
			e.preventDefault();
			if($(this).is('a.psearch-btn') && PAGE_MODE == 'r') {
				$(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['psearch.no-support.render'], true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70');
				return false;
			}

			var taret_nav = $('.el-menu header');
			if(window.innerWidth <= 768) taret_nav = $('#mobile-nav');
			var check_psearch_area = (taret_nav.find('.psearch-wrap').is(e.target) || taret_nav.find('.psearch-wrap').has(e.target).length > 0) ? true : false;
	
			if(!check_psearch_area) {
				taret_nav.find('.psearch-overlay').toggleClass('open');
				setTimeout(function() {
					$.psearch.showSiteProjectSEARCH(false);
					taret_nav.find('.psearch-overlay').find('input.psearch-input').focus();
				},300);
			}
			return false;
		});
		$(document).on('click', '#fixed-menu li.siteCART > a[href="javascript:;"], #fixed-menu-sub li.siteCART > a[href="javascript:;"]', function(e) {
			e.preventDefault();
			$(this).showModalFlat('INFORMATION',$.lang[LANG]['menu.cart.no-support.render'],true,false,'','ok');
			return false;
		});
		$(document).on('click', '.siteLANG ul a, .siteLANG-dmenu-wrap ul li a', function(e) {
			if(LANGLINK) return;
			e.preventDefault();
			var sid = (typeof SID != 'undefined' && SID) ? SID : property.SID;
			var slang_code = $(this).attr('data-code');
			var slang_str = $(this).text().trim();

			changeLanguage(slang_code);
		});
		$(document).on('click', '#mobile-nav .login-content:not(.siteUM)', function(e) {
			e.preventDefault();
			$('#mobile-nav #fixed-menu .siteUM a i').click();
			return false;
		});
		$(document).on('click', '#mobile-nav .nav li.menu-has-children > a[href="javascript:;"]', function(e) {
			e.preventDefault();
			$(this).prev('.fa').click();
			return false;
		});
		$(document).on('click', '#mobile-nav ul li.menu-has-children i', function(e) {
			$(this).closest('[id="tpl-menu"]').data('legacy-menu-manual-state', true);
			if($(this).closest('li.menu-has-children').hasClass('open')) {
				$(this).closest('li.menu-has-children').removeClass('open');
				$(this).nextAll('ul').eq(0).slideToggle(200);
				// $(this).next().removeClass('menu-item-active');
				$(this).toggleClass('fa-chevron-down fa-chevron-up');
			} else {
				$(this).closest('li.menu-has-children').addClass('open').siblings('li.open').find('i').click();
				$(this).nextAll('ul').eq(0).slideToggle(200);
				// $(this).next().toggleClass('menu-item-active');
				$(this).toggleClass('fa-chevron-down fa-chevron-up');
			}
		});
		var mobileNavScrollTop = 0;
		$(document).on('click', 'header.navbar-fheader .navbar-toggle', function(e) {
			if( window.innerWidth > 768 &&
				$(this).closest('header').find('.cl-menu-option').length > 0 && 
				$(this).closest('header').find('.cl-menu-option').is('[data-moption="ntoggle"],.nfullDrop')
			) {
				e.preventDefault();
				return false;
			}

			if($('.dsgn-body').hasClass('mobile-nav-active')) {
				//close mobile menu
				$('header.navbar-fheader .navbar-toggle').css({'visibility':'visible'});
				$('.dsgn-body').removeClass('mobile-nav-active');
				$('#mobile-body-overly').removeClass('in');
				$('#mobile-nav .siteLANG.cl-fixbtn').hide();
				window.requestAnimationFrame(function() {
					window.scrollTo(0, mobileNavScrollTop);
				});
			} else {
				// Restore against the current page when reopening, after any late menu reset/rebuild.
				// Keep explicit arrow choices until the next page navigation.
				var $mobileMenu = $('#mobile-nav').find('[id="tpl-menu"]');
				if (!b.ONE && (!$mobileMenu.data('legacy-menu-manual-state')
					|| $mobileMenu.data('legacy-menu-page-key') !== normalizeRenderMenuLinkPage(b.PAGE))) {
					syncLegacyMobileMenuPageState(b.PAGE, (checkTemplateSite(b.SID) || b.PUBLISH === false) ? '/render' : '');
				}
				//show mobile menu
				mobileNavScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
				$('header.navbar-fheader .navbar-toggle').css({'visibility':'hidden'});
				$('.dsgn-body').addClass('mobile-nav-active');
				$('#mobile-body-overly').addClass('in');
				$('#mobile-nav .siteLANG.cl-fixbtn').show();
			}
		});
		$(document).on('click', '#mobile-nav-toggle', function(e) {
			$('header.navbar-fheader .navbar-toggle').click();
		});

		$('header.navbar-simple .navbar-toggle').live('click',function(e) {
			var check = $(this).hasClass('collapsed') ? false : true;
			if(check) {
				var p_t = $('.el-menu header').height() + 'px';

				$('.element').each(function(){ $(this).addClass('blur-filter'); });
				$('.el-menu').addClass('blur-filter');

				if($('body').height() > ($('.el-menu').find('#tpl-menu').height() + 80)) $('.el-menu').find('#tpl-menu').addClass('center-position');
				else $('.el-menu').find('#tpl-menu').removeClass('center-position');
				
				$('.dsgn-body').bind('touchmove');
				$('#goto-top').removeClass('show');
			} else {
				$('.element').each(function(){ $(this).removeClass('blur-filter'); });
				$('.el-menu').removeClass('blur-filter');
		        $('.dsgn-body').unbind('touchmove');
				$('#goto-top').addClass('show');
			}
		});

		$('.element[data-type="gallery"]').live({
			mouseenter : function() {
				$(this).find('[data-direffect="true"] .grid').each(function() {
					$(this).hoverdir();
				});
			}
		});	

		$('.creatorlink-header .data-user > ul > li').live({
			click : function() {
				$(this).closest('.pull-right').toggleClass('open');
				if($(this).closest('.pull-right').hasClass('open')) {
					$('.popover').show();
				} else {
					$('.popover').hide();
				}
			}
		});

		/* [Input URL link] Click ==> link-type: link-out*/
		$('a[href*=#][attr-link]').live({
			click : function(e) {
				if($(this).is('[attr-link=""]') 
					|| $(this).is('[data-imglink="true"]')
					|| (typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple'))
				) {
					e.preventDefault();
					return false;
				} 

				$.removeCookie('gallery', { path: '/' });
				$.removeCookie('gallery-item', { path : '/' });
				$.removeCookie('forum', { path : '/' });
				$.removeCookie('forum-item', { path : '/' });
				
				if($(this).attr('target') != '_blank') {
					var link = $(this).attr('href').replace('#','');
					if(link.length > 0 && link != '/') {
						var regex = /^(((http(s?))\:\/\/)?)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/;
						var regex2 = /^((http(s?))\:\/\/)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/;
						var ismenulink = (b.MENULINK.indexOf(link) > -1) ? true : false;
						var isoutlink = (regex2.test(link) || regex.test(link)) ? true : false;
						if (ismenulink) {
							if ($('.dsgn-body').width() < 769) {
								setTimeout(function() {
									moveLinkPage(link);
								}, 250);
							} else {
								moveLinkPage(link);
							}
						} else if(!isoutlink && $('.' + link).length) {
							moveLinkPage(link, 1200, true);
						}


						if(b.MENULINK.indexOf(link) > -1) {
							if($('.dsgn-body').width() < 769) {
								setTimeout(function() {
									moveLinkPage(link);
								},250);
							} else {
								moveLinkPage(link);
							}
						} else if($('.' + link).length) {
							moveLinkPage(link,1200,true);
						}
					}
				}
		    }
		    
		});

		/* [Menu link] Click ==> link-type: link-menu or link-inner*/
		$('*[data-user-link]').live('click',function(e) {
			if(	$.clnav.check()
				&& $(this).parent().hasClass('cl-nav-item')
				&& ($(this).closest('.clnav-nowrap-target').length > 0 || $(this).closest('.clnav-sidemobile').length > 0)
			) {
				/* .cl-nav[data-behavior="overflow-nowrap"] */
				if ($.clnav.d.isDrag) {
					e.preventDefault();
					e.stopImmediatePropagation();
					return false;
				}
			}

			if(	$(this).is('[data-user-link=""]') 
				|| (typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple'))
			) {
				e.preventDefault();
				return false;
			}
			var rawMenuLink = $(this).attr('data-user-link') || '';
			var currentMenuLinkId = $(this).attr('data-user-link-id') || '';
			if (isRenderLinkedMenuTarget(property.SMENU || [], currentMenuLinkId, rawMenuLink)) {
				e.preventDefault();
				e.stopImmediatePropagation();
				fallbackRenderUnavailableLink($(this));
				return false;
			}
			if (!currentMenuLinkId && (/^[\/#]?[^\/?#.:@]+$/.test(rawMenuLink)
				&& normalizeRenderMenuLinkPage(rawMenuLink) != 'index' && !isRenderMenuPageLink(rawMenuLink, b.MENULIST))) {
				e.preventDefault();
				fallbackRenderUnavailableLink($(this));
				return false;
			}

			if (currentMenuLinkId) {
				var currentMenuMap = getRenderMenuUidMap(property.SMENU || []);
				var currentMenuSource = currentMenuMap[currentMenuLinkId];
				if (!currentMenuSource) {
					e.preventDefault();
					fallbackRenderUnavailableLink($(this));
					return false;
				}
				var currentDestination = currentMenuSource ? resolveRenderMenuDestination(property.SMENU || [], currentMenuSource) : null;
				if (currentDestination) {
					if (currentDestination.type == 'linked-target') {
						e.preventDefault();
						e.stopImmediatePropagation();
						fallbackRenderUnavailableLink($(this));
						return false;
					}
					if (currentDestination.type == 'invalid' || currentDestination.type == 'cycle') {
						e.preventDefault();
						fallbackRenderUnavailableLink($(this));
						return false;
					}
					applyRenderMenuDestination($(this), currentDestination, property.ONE, property.VIEW);
					if (currentDestination.type != 'page') {
						e.preventDefault();
						e.stopImmediatePropagation();
						if (currentDestination.type == 'url') {
							if ($(this).attr('target') == '_blank') window.open(currentDestination.value);
							else location.href = currentDestination.value;
						} else if (currentDestination.type == 'bookmark') {
							var $bookmarkLink = $(this);
							resolveMenuBookmark(currentDestination.value, property.SID, property.PUBLISH).done(function(bookmark) {
								moveLinkPage(bookmark.value, 1200, true);
							}).fail(function() {
								fallbackRenderUnavailableLink($bookmarkLink);
							});
						} else if (currentDestination.type == 'file') {
							var $fileTarget = $(this);
							$.getJSON('/down/flink/get/id/' + currentDestination.value, {}, function(data) {
								if (!data || typeof data.data != 'object' || $.isEmptyObject(data.data)) {
									fallbackRenderUnavailableLink($fileTarget);
									return;
								}
								var $fileLink = $('<a href="javascript:;" attr-flink="' + currentDestination.value + '" style="display:none;"></a>').appendTo('body');
								$fileLink.trigger('click');
								setTimeout(function() { $fileLink.remove(); }, 0);
							}, 'json').fail(function() {
								fallbackRenderUnavailableLink($fileTarget);
							});
						}
						return false;
					}
				}
			}

			var $targetEle = $(this).closest('.element[data-el]');
			var datatype = $targetEle.attr('data-type') ?? '';
			var isimglink = $targetEle && $targetEle.length && $targetEle.hasClass('imglink');
			var hasalink = $(this).hasClass('sha_link');
			var isshlink = $(this).is('[data-shlink]');

			var userLink = ((datatype == 'showcase') && isimglink && isshlink) ? $(this).attr('data-shlink') : $(this).attr('href');
			if (typeof userLink == 'undefined') return false;

			var target = '';
			if ((typeof $(this).attr('target') != 'undefined') 
				|| (typeof $(this).attr('data-blank') != 'undefined')
			) {
				if ((datatype == 'showcase') && isimglink && isshlink) {
					target = $(this).attr('data-blank');
				} else {
					target = $(this).attr('target');
				}
			}

			e.preventDefault();
			$.removeCookie('gallery', { path: '/' });
			$.removeCookie('gallery-item', { path: '/' });
			$.removeCookie('forum', { path: '/' });
			$.removeCookie('forum-item', { path: '/' });
			if (moveRenderMenuLinkByClick(this)) {
				e.stopImmediatePropagation();
				return false;
			}

			//latest block - table header click, set click table
			if(typeof $(this).attr('data-lt-header') != 'undefined') {
				var type = $(this).closest('.latest-table').attr('data-type');
				var pid = $(this).closest('.latest-table').attr('data-pid');
				var clickEL = (type == 'gallery') ? $('.gallery-item[data-seq="'+pid+'"]') : $('.element[data-id="' + pid + '"]');
				var checkThisPage = (b.ONE && clickEL.length > 0) ? true : false;

				if(checkThisPage) {
					if(type == 'forum') {
						scrollToBlock('.element[data-id="' + pid + '"]', 1000);
						return false;
					} else if(type == 'gallery') {
						moveGallery(pid);
						return false;
					}
				} else {
					$.cookie(type+'-item',pid, { path: '/' });
				}
			} else {
				if (typeof $(this).attr('data-forum-type') !== 'undefined' && $(this).attr('data-forum-type') == 'qna') {
					var type = $(this).closest('.latest-table').attr('data-type');
					var pid = $(this).closest('.latest-table').attr('data-pid');
					var clickEL = $('.element[data-id="' + pid + '"]');
					var checkThisPage = (b.ONE && clickEL.length > 0) ? true : false;
					var page_num = $(this).attr('data-page');
					var row_id = $(this).closest('.latest-post-list-title').attr('data-id');
					if (checkThisPage) {
						scrollToBlock('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="' + row_id + '"]', 1000);
						$('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="' + row_id + '"]').click();
						// $.removeCookie('forum_content_view', { path: '/', expires: 12 * 60 * 60 * 1000 });
						return false;
					} else {
						$.cookie(type + '-item', pid, { path: '/' });
						$.cookie('forum_content_view', pid + '&' + row_id, { path: '/', expires: 12 * 60 * 60 * 1000 });
						$.forum.setForumCookie(pid, page_num, '', '', '');
					};
				}
			}

			//psearch - project item(pitem) click, set click parent
			if($(this).closest('.psearch-view').length > 0) {
				if(typeof $(this).attr('data-psearch-seq') != 'undefined') {
					$.cookie('gallery-item',$(this).attr('data-psearch-seq'), { path: '/' });
				} else {
					$.cookie('gallery',$(this).attr('data-psearch-pid'), { path: '/' });
				}

				if(b.ONE && typeof $(this).attr('data-user-link') != 'undefined' &&  $(this).attr('data-user-link') == 'index') {
					location.replace('/');
					return false;
				}
			}

			if (b.ONE) {
				if (userLink.charAt(0) == '/') {
					var linkRegExp = /\/view\//gi;
					var linkMatch = userLink.match(linkRegExp);
					if (linkMatch && linkMatch[0]) {
						var url = ((b.URL == '/') ? '' : b.URL) + userLink;
						if (target == '_blank') {
							var openNewWindow = window.open('about:blank');
							openNewWindow.location.href = url;
						} else {
							location.href = url;
						}
						return false;
					}

					userLink = userLink.charAt(0).replace('/', '') + userLink.slice(1);
					if (b.VIEW || target == '_blank') {
						var url = ((b.URL == '/') ? '' : b.URL) + '#' + userLink;
						if (b.VIEW && target != '_blank') {
							// location.href = url;
							url = new getLocation(url);
							golink(_this,url);
						} else {
							var openNewWindow = window.open('about:blank');
							openNewWindow.location.href = url;
						}
					} else {
						// if (b.ONE && b.MENULINK.indexOf(userLink) === -1) {
						// 	var modal = $(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['editor.link.menu.invalid'], true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70');
						// 	return false;
						// }
						moveLinkPage(userLink);
					}
				} else {
					alert('Invalid URL');
					return false;
				}
			} else {
				var url = ((b.URL == '/') ? '' : b.URL) + userLink;
				if (target == '_blank' || target == 'blank') {
					var openNewWindow = window.open('about:blank');
					openNewWindow.location.href = url;
				} else {
					// location.href = url;
					url = new getLocation(url);
					golink(_this,url);
				}
			}
		});
		
		/* [Block Bookmark link] Click ==> link-type: link-bookmark*/
		$('a[attr-bookmark],*[data-imglink="true"][attr-bookmark],.fr-custom-button[attr-bookmark],.fr-fic[attr-bookmark],[data-type="showcase"] .item[attr-bookmark]').live({
			click : function(e) {
				e.preventDefault();

				var checkSidemobile = ($(this).closest('.clnav-sidemobile').length > 0) ? true : false;
				if(checkSidemobile) $.clnav.setMode('sidemobile-open',false);

				if($.clnav.check()
					&& ($(this).closest('.clnav-nowrap-target').length > 0 || $(this).closest('.clnav-sidemobile').length > 0)
				) {
					/* .cl-nav[data-behavior="overflow-nowrap"] */
					if ($.clnav.d.isDrag) {
						e.stopImmediatePropagation();
						return false;
					}
				}

				if(	$(this).is('[attr-bookmark=""]') 
					|| (typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple'))
				) {
					return false;
				}

				var $aEle = $(this);
				var $targetEle = $(this).closest('.element[data-el]');
				var datatype = $targetEle.attr('data-type') ?? '';
				var isimglink = $targetEle && $targetEle.length && $targetEle.hasClass('imglink');
				var hasalink = $(this).hasClass('sha_link');
				var isshlink = $(this).is('[data-shlink]');

				var link = ((datatype == 'showcase') && isimglink && isshlink) ? $(this).attr('data-shlink').replace(/^\@/g, '') : $(this).attr('href').replace(/^\@/g, '');
				if(typeof link == 'undefined') return false;

				var target = '';
				if ((typeof $(this).attr('target') != 'undefined') 
					|| (typeof $(this).attr('data-blank') != 'undefined')
				) {
					if ((datatype == 'showcase') && isimglink && isshlink) {
						target = $(this).attr('data-blank');
					} else {
						target = $(this).attr('target');
					}
				}

				$.removeCookie('gallery', { path: '/' });
				$.removeCookie('gallery-item', { path : '/' });
				$.removeCookie('forum', { path : '/' });
				$.removeCookie('forum-item', { path : '/' });

				var blockBookmarkList = (typeof b.SETTINGS.blockBookmarkList != 'undefined' && b.SETTINGS.blockBookmarkList) ? b.SETTINGS.blockBookmarkList : {};
				var hideArray = blockBookmarkList?.hide || [];
				if (typeof $(this).attr('attr-bookmark') != 'undefined') link = $(this).attr('attr-bookmark');
				if (!blockBookmarkList['bookmark' + link] || (hideArray.length > 0 && hideArray.includes(link))) {
					fallbackRenderUnavailableLink($(this));
					return false;
				}

				if (isUnavailableBookmarkPage(b.PAGE) && $('.element[data-bookmark="' + link + '"]').length > 0) {
					fallbackRenderUnavailableLink($aEle);
					return false;
				}
				if($('.element[data-bookmark="' + link + '"]').length > 0 && target != '_blank') {
					var $bookmarkTarget = $('.element[data-bookmark="' + link + '"]').first();
					var bookmarkPage = $bookmarkTarget.attr('data-pagename') || b.PAGE;
					var moveCurrentBookmark = function() {
						var bookmarkGroup = getTabmenuGroupByPage(bookmarkPage);
						if (bookmarkGroup && window.clTabmenu && typeof window.clTabmenu.activateSectionPage == 'function') {
							window.clTabmenu.activateSectionPage(bookmarkPage, getRenderMenuUid(bookmarkGroup));
						}
						moveLinkPage(b.PAGE + '\@' + link, 1200, true, true);
					};
					var currentBookmarkMenu = getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(bookmarkPage)] || null;
					requestMenuPageAccess(bookmarkPage, getRenderMenuUid(currentBookmarkMenu), moveCurrentBookmark);
				} else {
					if (typeof b.SETTINGS.blockBookmarkList == 'undefined' || !b.SETTINGS.blockBookmarkList || typeof b.SETTINGS.blockBookmarkList['bookmark' + link] == 'undefined') {
						fallbackRenderUnavailableLink($aEle);
						return false;
					}

					$.post('/template/bookmarkBlock', {sid: b.SID, seq: link, publish : b.PUBLISH}, function(data) {
						if(!$.isArray(data) || !data[0] || typeof data[0].page != 'string' || !data[0].page
							|| isUnavailableBookmarkPage(/^index(?:,|$)/.test(data[0].page) && data[0].orgpage ? data[0].orgpage : data[0].page)) {
							fallbackRenderUnavailableLink($aEle);
							return false;
						}

						var d = data[0];
						if(typeof d.orgpage != 'string' || d.orgpage.length == 0) d.orgpage = d.page;

						var	org_title = d.orgpage.replace(/-/g,' ');
						var bb_o_page = (d.page.match(/^index/g) !== null ) ? org_title : d.page;
						var bb_page = (bb_o_page.match(/\,/g) !== null) ? bb_o_page.substring(0,d.page.indexOf('\,')) : bb_o_page;

						var check_link = true;
						var is_visible_menu = false;
						$.each(b.SMENU, function (idx, obj) {
							if(bb_page == obj.name.replace(/ /g,'-')) {
								if(!obj.link) check_link = false;
								if(obj.display == 'on') is_visible_menu = false;
							}
							if(obj.children) {
								$.each(obj.children, function (i, v){
									if(bb_page == v.name.replace(/ /g,'-')) {
										if(!v.link) check_link = false;
										if(v.display == 'on') is_visible_menu = false;
									}
								});
							}
						});

						var is_here = ($('.element[data-bookmark="' + link + '"]').length > 0 ) ? true : false;
						var is_page = (b.PAGE.toLowerCase()==d.page.toLowerCase()) ? true : false;
						// var is_visible_menu = ($.inArray(bb_page,b.MENULINK)>-1) ? true : false;
						// var check_link = ( $('#tpl-menu li a[href*="'+bb_page+'"]').length > 0 && $('#tpl-menu li a[href*="'+bb_page+'"]').text().trim().replace(/ /gi,'-') == bb_page ) ? false : true;
						var is_link = ( check_link && is_visible_menu && org_title != 'INTRO' ) ? true : false;
						var is_visible = (check_link && is_visible_menu && org_title != 'INTRO') ? true : false;
						var clearBookmarkGalleryCategory = function() {
							if(typeof d.gpid == 'undefined' || !d.gpid) return;

							$.cookie('gallery-category-' + d.gpid, '', { path : '/', expires: 12 * 60 * 60 * 1000 });
						};
						var moveBookmarkPage = function() {
							if (!property.ONE && normalizeRenderMenuLinkPage(d.page) != normalizeRenderMenuLinkPage(property.PAGE)) {
								markPageClickMove(d.page);
							}
							moveBookmark(d.page, '\@' + link, 1200, target);
						};
						var moveBookmarkPageWithAccess = function() {
							var bookmarkMenu = getRenderMenuPageMap(property.SMENU || [])[normalizeRenderMenuLinkPage(bb_page)] || null;
							requestMenuPageAccess(bb_page, getRenderMenuUid(bookmarkMenu), moveBookmarkPage);
						};

						if( ( !is_visible_menu && bb_page!='index' ) || 
							( typeof d.glivisible!='undefined' && d.glivisible ) ||
							( /*( (is_here && target=='_blank') || !is_page ) &&*/ ( is_link || is_visible ) ) ||
							( !is_here && is_page )
						)  {
								if(is_visible_menu == false) {
									if(b.SID == 'chansolpf') clearBookmarkGalleryCategory();
									moveBookmarkPageWithAccess();
								} else {
									$aEle.find('img[data-attach="true"]').unwrap();
									return false;
								}
						} else {
							if(b.SID == 'chansolpf') clearBookmarkGalleryCategory();
							moveBookmarkPageWithAccess();
						}

					}, 'json');
				}

			}
		});

		$('[data-type="showcase"] .item[attr-link]').live('click',function(e) {
			var link = $(this).attr('href');
			var target = $(this).attr('target');
			var $targetEle = $(this).closest('.element[data-el]');
			var datatype = $targetEle.attr('data-type') ?? '';

			if ((datatype == 'showcase') && $(e.target).closest('button, a').length > 0) {
				return;
			}

			if (link) {
				if (target === '_blank') {
					window.open(link);
				} else {
					location.href = link;
				}
			}
		});

		/* [File link] Click ==> link-type: link-file*/
		$('a[attr-flink], .fr-custom-button[attr-flink], .fr-fic[attr-flink]').live({
			click : function(e) {
				e.preventDefault();

				if($.clnav.check()
					&& ($(this).closest('.clnav-nowrap-target').length > 0 || $(this).closest('.clnav-sidemobile').length > 0)
				) {
					/* .cl-nav[data-behavior="overflow-nowrap"] */
					if ($.clnav.d.isDrag) {
						e.stopImmediatePropagation();
						return false;
					}
				}

				if(	$(this).is('[attr-flink=""]')
					|| (typeof e.target.className == 'string' && e.target.className.indexOf('fa') > -1 && $(this).closest('header').hasClass('navbar-simple'))
					|| (!property.VALIDPLAN || property.VALIDTYPE == 'PK')
				) {
					return false;
				}

				var id = $(this).attr('attr-flink');
				var $fileAnchor = $(this);
				if(typeof id == 'undefined' || !id) { 
					return false;
				} else {
					// direct download
					// var flink_url = location.protocol + '//' + location.host +'/down/flink/' + id;
					// window.open(flink_url);

					// modal open
					$.getJSON('/down/flink/get/id/' + id , {}, function (data) {
						if(data && typeof data.data == 'object' && !$.isEmptyObject(data.data)) {
							var flink_link = data.data;
							var flinkDownModal = $(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['editor.link.file.download.check'], true, true, function() {
								var flink_url = location.protocol + '//' + location.host +'/down/flink/' + id + '/sid/' + flink_link.sid + '/s/' + encodeURIComponent(flink_link.file) + '/name/' + encodeURIComponent(flink_link.name);
								window.open(flink_url);
								flinkDownModal.modal('hide');
							}, 'cancel', 'ok');
						} else {
							fallbackRenderUnavailableLink($fileAnchor);
							return false;
						}
					}, 'json').fail(function() {
						fallbackRenderUnavailableLink($fileAnchor);
					});
				}

			}
		});

		$('.element img[data-attach="true"][data-img-original="ON"]').live({
			click: function(e) {
				$(this).mouseenter();
			},
			mouseenter : function(e) {
				if(!selectEL || typeof selectEL == 'undefined') {
					selectEL = $(this).closest('.element').attr('data-el');
				}
				if(typeof selectEL == 'undefined') return false;

				var offset = $(this).offset(),
			        left = $(this).width() + offset.left-25,
					top = offset.top;
				var index = $('.' + selectEL + ' img[data-attach="true"]').index(this);

				if(b.VIEW) {
					var src = $(this).prop('src').split('/'),
						file = src[src.length-1];
		            if(src.indexOf('googleusercontent') > -1) {
		            	file = src;
		            }
					$('.config-image-view').css({ top : top + 'px', left : left + 'px' }).attr('data-src',$(this).prop('src')).attr('data-index',index).show();
				}
			},
			mouseleave : function(e) {
				$('.config-image-view').hide();
			}
		});

		$('.config-image-view').live({
			mousemove : function(e) { $('.config-image-view').show(); },
			mouseout : function(e) { $('.config-image-view').show(); }
		});

	    $('.config-image-view').on({
			click: function (e) {
				$('.config-image-view').hide();

				var src = $(this).attr('data-src').split('/'),
					file = src[src.length-1],
	                free = (src[4]=='free') ? true : false;

	            var img_src = $(this).attr('data-src')
	            if(img_src.indexOf('googleusercontent') > -1) {
	            	file = img_src;
	            }
	            file = Base64.encode(file);
				if(b.SID && file) {
					$('.tooltip.in').removeClass('in');
			  		$(this).attr("href","/image/original/sid/" + b.SID + "/file/" + file + '/free/' + free);
				} else {
					// console.log('None:: sid or src');
					return false;
				}
	        }
	    });

		$('[data-lock-password]').live({
			'keydown.autocomplete': function(e) {
			    if (e.keyCode == 13) {
			    	$('[data-lock-submit]').click();
				}
			},
			'keyup': function() {
				if ($(this).val()) {
					$('[data-lock-submit]').addClass('btn-primary');
				} else {
					$('[data-lock-submit]').removeClass('btn-primary');
				}
			}
		});

		$('.form-control[type="number"]').live('keydown', function(e) {
			if (e.keyCode == 109 || e.keyCode == 189) {
				return false;
			}
		});

		var getSubmitCaptchaLang = function($parent) {
			var blocklang = $parent.attr('data-blocklang') || $parent.data('blocklang') || LANG;
			if(typeof $.lang == 'undefined' || typeof $.lang[blocklang] == 'undefined') blocklang = LANG;
			return blocklang;
		}

		var getSubmitCaptchaText = function(blocklang, key, fallback) {
			if(typeof $.lang != 'undefined' && typeof $.lang[blocklang] != 'undefined' && typeof $.lang[blocklang][key] != 'undefined') return $.lang[blocklang][key];
			if(typeof $.lang != 'undefined' && typeof $.lang[LANG] != 'undefined' && typeof $.lang[LANG][key] != 'undefined') return $.lang[LANG][key];
			return fallback;
		}

		var isSubmitCaptchaRequired = function($parent) {
			if(isSubmitCaptchaUserLoggedIn()) return false;
			if($parent.attr('data-type') == 'form') return false;
			return ($parent.attr('data-captcha') == 'true');
		}

		var getInlineFormCaptcha = function($parent) {
			if($parent.attr('data-type') != 'form') return '';
			if(isSubmitCaptchaUserLoggedIn()) return '';
			return $.trim($parent.find('.form-captcha .input-captcha').val());
		}

		var getSubmitCaptchaHTML = function(blocklang) {
			var captchaTip = getSubmitCaptchaText(blocklang, 'form.item.captcha-tip', '');

			return '\
				<div class="form-group form-captcha">\
					<div class="kcaptcha-wrap display-flex">\
						<div class="kcaptcha-box">\
							<img src="//storage.googleapis.com/i.addblock.net/forum/captcha_sample_Img.jpg" class="kcaptcha-img" alt="' + captchaTip + '" title="' + captchaTip + '">\
						</div>\
						<div class="text-left kcaptcha-key-wrap">\
							<input type="text" name="wr_key" class="col-xs-12 col-sm-12 col-md-12 ed input-bg-opacity input-captcha" placeholder="' + getSubmitCaptchaText(blocklang, 'form.item.captcha.placeholder', 'CAPTCHA') + '" autocomplete="off">\
							<a href="#" class="kcaptcha-change hand small fsize12"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 12C4.33 12 2.92 11.42 1.75 10.25C0.58 9.08 0 7.67 0 6C0 4.33 0.58 2.92 1.75 1.75C2.92 0.58 4.33 0 6 0C6.9 0 7.74 0.19 8.51 0.56C9.28 0.93 9.94 1.44 10.5 2.06V0H12V5H7V3.5H9.73C9.33 2.89 8.8 2.4 8.15 2.04C7.5 1.68 6.78 1.5 6 1.5C4.75 1.5 3.69 1.94 2.81 2.81C1.93 3.68 1.5 4.75 1.5 6C1.5 7.25 1.94 8.31 2.81 9.19C3.68 10.07 4.75 10.5 6 10.5C7.17 10.5 8.17 10.11 9 9.34C9.83 8.57 10.31 7.62 10.44 6.5H11.98C11.85 8.06 11.22 9.36 10.08 10.42C8.94 11.48 7.58 12 6 12Z" fill="#8E9095"/></svg>' + getSubmitCaptchaText(blocklang, 'form.item.captcha-change', 'Refresh') + '</a>\
						</div>\
					</div>\
				</div>\
			';
		}

		var showSubmitCaptchaError = function($modal, blocklang, errorKey) {
			if(!$modal || $modal.length == 0) return;

			var message = getSubmitCaptchaText(blocklang, errorKey, '');
			if(!message) message = getSubmitCaptchaText(blocklang, 'form.item.captcha.wrong', 'Invalid CAPTCHA code.');

			$modal.find('.form-captcha .error').remove();
			$modal.find('.form-captcha').append('<div class="error">' + message + '</div>').addClass('required');
			$modal.find('.input-captcha').focus();
		}

		var reloadSubmitCaptcha = function($modal, pid) {
			if(!$modal || $modal.length == 0) return;
			$modal.find('.input-captcha').val('');
			$modal.find('.form-captcha .error').remove();
			$modal.find('.form-captcha').removeClass('required');
			load_form_kcaptcha($modal, pid);
		}

		var hideSubmitCaptchaModal = function($modal) {
			if(!$modal || $modal.length == 0) return;
			$modal.find('input:focus, textarea:focus, select:focus').blur();
			$modal.modal('hide');
		}

		var showSubmitCaptchaModal = function($parent, pid, callback) {
			var blocklang = getSubmitCaptchaLang($parent);
			var modal = $(document.body).showModalFlat(
				getSubmitCaptchaText(blocklang, 'form.item.captcha.title', '보안 확인'),
				getSubmitCaptchaHTML(blocklang),
				true,
				true,
				function() {
					var captcha = $.trim(modal.find('.input-captcha').val());
					if(captcha == '') {
						showSubmitCaptchaError(modal, blocklang, 'config.wrong-captcha');
						return false;
					}

					if(typeof callback == 'function') callback(captcha, modal, blocklang);
				},
				'cancel',
				'ok',
				'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0 form-captcha-submit-modal',
				true
			);

			reloadSubmitCaptcha(modal, pid);
			modal.find('.kcaptcha-change').off('click.submitCaptcha').on('click.submitCaptcha', function(e) {
				e.preventDefault();
				reloadSubmitCaptcha(modal, pid);
			});
			modal.find('.input-captcha').off('keydown.submitCaptcha').on('keydown.submitCaptcha', function(e) {
				if(e.keyCode == 13) {
					modal.find('.ok-button-dialog').click();
					return false;
				}
			}).focus();

			return modal;
		}

		$('[data-form-submit]').live('click', function() {
			var is_templates = checkTemplateSite(b.SID),
				is_render = (window.location.pathname.match(/^\/render(\/|$)/) !== null);
			if(is_render && !isRenderFormSubmitAllowed()) return false;
			if($('#flat-modal').length || is_templates) return false;
			if($('#flat-modal').length) return;
			var $parent = $(this).closest('.element'),
				$items = $parent.find('[form-idx]'),
				values = {},
				pid = $parent.attr('data-id'),
				submit = true,
				el = '.' + $(this).parents('.element').attr('data-name');

			if($parent.data('formSubmitting')) return false;

			if($parent.find('.required').length > 0) {
				$parent.find('.form-inline').removeClass('required required-mr required-privacy');
				$parent.find('.form-group').removeClass('required');
			}

			$parent.find('.error').remove();
			$.each($items, function(i,v) {
				var idx = $(this).attr('form-idx'),
					name = $(this).attr('form-name'),
					type = $(this).attr('form-type'),
					require = $(this).attr('form-require'),
					seq = $(this).attr('form-seq');

				switch(type) {
					case "radio":
					case "check":
					case "radio.image":
					case "check.image":
						if(type == 'radio' || type == 'radio.image') {
							var val = $(this).find(':radio[name]:checked').val();
							values[seq] = (typeof val == 'undefined') ? '' : val;
						} else {
							values[seq] = $(this).find(':checkbox[name]:checked').map(function() { return this.value; } ).get().join();
						}

						if(typeof require != 'undefined' && require) {
							if(!values[seq]) {
								formRequireDisplay($(this),i+1);
								submit = false;
							}
						}
						break;
					case "date":
						var date = $(this).find('input').map(function() { return this.value.replace(/-/g, ''); } ).get(),
							valid = true;

						$.each(date, function(k,d) {
							if(d=='') valid = false;
						});

						if(typeof require != 'undefined' && require) {
							if(valid == false) {
								formRequireDisplay($(this),i+1);
								submit = false;
							}
						}
						values[seq] = date.join('');
						break;	
					case "date2":
						var date = $(v).find('input').val();
						if($(v).find('input').length > 1 && $(v).find('.date-yyyy').length > 0) { //old
							var ymd = $(v).find('.date-yyyy').val() + '-' + $(v).find('.date-mm').val() + '-' + $(v).find('.date-dd').val();
							var time = $(v).find('.date-hh').val() + ':' + $(v).find('.date-ii').val();
							date = ymd + ' ' + time;
						}
						values[seq] = date;
						if(typeof require != 'undefined' && require) {
							if(!values[seq]) {
								formRequireDisplay($(this),i+1);
								submit = false;
							}
						}
						
						break;
					case "file.upload":
						var fileArr = new Array();
						$(this).find('input[type="hidden"]').each(function(idx, v) {
							var f = '#FILE#||' + $(v).val();
							fileArr.push(f);
						});

						var val = fileArr.join(',');
                        values[seq] = (typeof val == 'undefined') ? '' : val;

                        if(typeof require != 'undefined' && require) {
                            if(!values[seq].replace('#FILE#||', '')) {
                                formRequireDisplay($(this),i+1);
                                submit = false;
                            }
                        }
						break;
					default :
						var itemValue = $(this).hasClass('franchise-form-select') ? $(this).find('select.franchise-form-select-native').val() : $(this).val();
						values[seq] = (typeof itemValue == 'undefined' || itemValue === null) ? '' : itemValue.toString().trim();
						if(values[seq] && checkEmojis(values[seq])) {
							formRequireDisplay($(this),i+1,'emoji');
							submit = false;
						} else if(typeof require != 'undefined' && require) {
							if(!values[seq]) {
								formRequireDisplay($(this),i+1);
								submit = false;
							}
						}
						break;
				}
			});

			var $privacy = $parent.find('.form-privacy'),
				check,
				privacyAgree = '0',
				marketingAgree = '0';

			var $marketingAgree = $parent.find('.form-marketing-agree .check-marketing-agree, .form-privacy .check-marketing-agree').first();
			if($marketingAgree.closest('.form-group').css('display') == 'none') $marketingAgree = $();
			marketingAgree = ($marketingAgree.prop('checked')) ? '1' : '0';

			if($privacy.css('display')!='none') {
				check = $privacy.find('.check-privacy').prop('checked');
				privacyAgree = (check === true) ? '1' : '0';
				if(check === false) {
					formRequireDisplay($privacy.find('.check-privacy'),'privacy');
					submit = false;
				}
			}

			if($parent.attr('data-type') == 'form') {
				var $captcha = $parent.find('.form-captcha');
				var formCaptcha = '';

				if($captcha.length > 0) {
					formCaptcha = $captcha.find('.input-captcha').val();
					if(formCaptcha == '') {
						formRequireDisplay($captcha.find('.input-captcha'),'captcha');
						submit = false;
					}
				}
			} else {
				var captcha_display = isSubmitCaptchaRequired($parent);
				$parent.find('.form-captcha').remove();
			}

			if(!$parent.hasClass('el-fixedcontact') && $('.form-inline .error').length > 0) {
				var $error = $parent.find('.error');
				var header_height = $('.navbar-fheader').height();
				$.each($error, function(i,v) {
					if(i==0) {
						var $form_group = $(v).parent().find('[form-type]');
						var type = $form_group.attr('form-type');
						var privacy = $(v).parent().hasClass('form-privacy');
						if($.inArray(type, ['radio', 'check', 'radio.image', 'check.image']) > -1 || privacy) {
							var form_offset = $(v).parents('.form-group').offset();
							$("html, body").animate({scrollTop: ($parent.attr('data-type') == 'form')? form_offset.top-header_height : $parent.offset().top-header_height});
						} else {
							$(v).parent().find('.form-control').first().focus();
						}
					}
				});
			}

			if(submit) {
					var completeSubmitForm = function(doneText) {
						var message = doneText;
						if(!message) message = $parent.attr('data-form-done');
						if(!message && typeof $.lang != 'undefined' && typeof LANG != 'undefined' && $.lang[LANG]) {
							message = $.lang[LANG]['forms.submit.done'];
						}
						if(!message) message = (typeof LANG != 'undefined' && LANG == 'ko') ? '신청 완료되었습니다.' : 'Your submission has been received';

						$(this).showModalFlat('INFORMATION', message, true, false, '', 'ok', '', 'cl-modal cl-none-title cl-cmmodal cl-p130 cl-s-btn w560','','',function(){
							if(typeof formCallback == 'function') formCallback(pid);
						});

						setDefaultForm(el);
					};
					var submitForm = function(formCaptcha, captchaModal, captchaBlocklang) {
						if($parent.data('formSubmitting')) return false;
						var $submitButtons = $parent.find('[data-form-submit]');
						if(captchaModal && captchaModal.length > 0) {
							$submitButtons = $submitButtons.add(captchaModal.find('.ok-button-dialog'));
						}
						$submitButtons = $submitButtons.not(':disabled, .disabled, [aria-disabled="true"]');
						$parent.data('formSubmitting', true);
						$submitButtons.prop('disabled', true).addClass('disabled').attr('aria-disabled', 'true');
						$.processON();
						$.ajax({
							url: '/template/forms/submit',
							data: { sid : b.SID, pid : pid, values : values, privacy_agree: privacyAgree, captcha : formCaptcha, block_type: 'form', marketing_agree: marketingAgree },
							dataType: 'json',
							type: 'POST',
							async: true,
							cache: false,
							success: function (data) {
								checkError(data);

								if(typeof data.error != 'undefined' && data.error != '') {
								// $(this).showModalFlat('', data.error,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-none-title cl-close-btn','','',function() {
								// 	$(document).on('keydown', function(e) {
								// 		if(e.keyCode == 27) modal.modal('hide');
								// 	});
								// });
								return false;
							}

								if(typeof data.captcha_error != 'undefined' && data.captcha_error != '') {
									if(captchaModal && captchaModal.length > 0) {
										reloadSubmitCaptcha(captchaModal, pid);
										showSubmitCaptchaError(captchaModal, captchaBlocklang, data.captcha_error);
									} else if($parent.attr('data-type') == 'form' && $parent.find('.form-captcha').length > 0) {
										reloadSubmitCaptcha($parent, pid);
										showSubmitCaptchaError($parent, getSubmitCaptchaLang($parent), data.captcha_error);
									} else {
										alert($.lang[LANG][data.captcha_error]);
									}
									return false;
								}

								if(captchaModal && captchaModal.length > 0) hideSubmitCaptchaModal(captchaModal);
								completeSubmitForm.call(this, data.done);
							},
							error: function(xhr) {
								// DB 저장 후 알림 발송 지연으로 502가 반환되는 경우 제출 완료 상태로 처리한다.
								if(xhr && xhr.status == 502) {
									if(captchaModal && captchaModal.length > 0) hideSubmitCaptchaModal(captchaModal);
									completeSubmitForm.call(this);
								}
							},
							complete: function() {
								$parent.removeData('formSubmitting');
								$submitButtons.prop('disabled', false).removeClass('disabled').removeAttr('aria-disabled');
								$.processOFF();
							}
						},'json');
					};

					if(captcha_display) {
						showSubmitCaptchaModal($parent, pid, function(captcha, captchaModal, captchaBlocklang) {
							submitForm(captcha, captchaModal, captchaBlocklang);
						});
					} else {
						submitForm(getInlineFormCaptcha($parent), null, getSubmitCaptchaLang($parent));
					}
				}
			});

		var formRequireDisplay = function($obj,idx,error_type) {
			if(typeof error_type == 'undefined') error_type = '';

			var isModoo = $obj.parents('.element').hasClass('modoo');

			var blang = $obj.parents('.element').attr('data-lang'),
				sdefault = '';

			var $el = $obj.parents('.element');

			if(typeof property.SLANG.select != 'undefined') {
				var _lang = property.SLANG.select;
				if(_lang.indexOf('한국어') > -1) {
					sdefault = '필수 입력 사항';
				} else if(_lang.indexOf('English') > -1) {
					sdefault = 'Required';
				} else if(_lang.indexOf('日本語') > -1) {
					sdefault = '必須';
				} else {
					sdefault = 'Required';
				}
			} else sdefault = '필수 입력 사항';


			if(error_type == 'emoji') {
				sdefault = $.lang[LANG]['config.unable.emoji'];
			}
			
			var $parent = (isModoo) ? $obj.parents('.box') : $obj.parents('.form-group'),
				$html = $('<div class="error">' + sdefault + '</div>');
			$parent.append($html);
			if($obj.parents('.form-inline').find('.error').length==1) {
				if(isNumber(idx)) $('body').scrollTo($('[form-idx="' + idx + '"]'), 0, { offset : -150 } );
				else  $('body').scrollTo($parent, 0, { offset : -150 } );
			}
			if($el.attr('data-type') == 'contact' && $el.attr('data-type2') == 'franchise bar') {
				$parent.addClass('required');
				$el.find('.form-inline').addClass('required');

				if($parent.hasClass('form-privacy')) {
					$el.find('.form-inline').addClass('required-privacy');
				} else {
					if(idx > 2) {
						$el.find('.form-inline').addClass('required-mr');
					}
				}
			}
		}

		$('.date-yyyy').live('keyup', function(e) {
			var val = $(this).val();
			if(val.length>=4) {
				if((e.target.selectionStart).length) ;
				else {
					if(isNaN(parseInt(val))) {
						$(this).val('1900');
					}
					$(this).parents('.form-group').find('.date-mm').focus();
				}
			}				
		}).live('blur', function(e) {
			var val = $(this).val();
			if(isNaN(parseInt(val))) {
				$(this).val('1900');
			} else {
				if(parseInt(val)<1900) {
					$(this).val('1900');
				}
			}
		});

		$('.date-mm, .date-dd, .date-hh, .date-ii').live('keyup', function(e) {
			var val = $(this).val();
			if(val.length>=2) {
				if((e.target.selectionStart).length) ;
				else {
					if(isNaN(parseInt(val))) {
						$(this).val('00');
					}
					if($(this).hasClass('date-mm')) {
						$(this).parents('.form-group').find('.date-dd').focus();
					} else if($(this).hasClass('date-dd')) {
						$(this).parents('.form-group').find('.date-hh').focus();
					} else if($(this).hasClass('date-hh')) {
						$(this).parents('.form-group').find('.date-ii').focus();
					} else if($(this).hasClass('date-ii')) {
						// $(this).parents('.form-group').next().find('input').focus();
					}
				}
			}				
		}).live('blur', function(e) {
			var val = $(this).val();
			if(isNaN(parseInt(val))) {
				$(this).val('01');
			} else {
				if(val.length==1) {
					$(this).val('0' + val);
				} else {
					if($(this).hasClass('date-mm') && parseInt(val)>12) {
						$(this).val('12');
					} else if($(this).hasClass('date-dd') && parseInt(val)>31) {
						$(this).val('31');
					} else if($(this).hasClass('date-hh') && parseInt(val)>23) {
						$(this).val('00');
					} else if($(this).hasClass('date-ii') && parseInt(val)>59) {
						$(this).val('00');
					}
				}
			}
		});

		$('[data-lock-submit]').live('click', function() { 
			var el = $(this).closest('.form-inline');
			var pw = el.find('[data-lock-password]').val().trim();
			if(pw.length == 0 ) {
				el.find('[data-lock-password]').focus();
				el.find('.error-text').text('! ' + $.lang[LANG]['config.enter-password']);
				return false;
			}

			$.modalON();
			let lockType = $(this).attr('data-lock');
			var url = (lockType == 'site')? '/template/siteLockController/type/pw_check':'/template/menuLockController/type/pw_check';
			$.post(url, {s: b.SMENU, sid: b.SID, page: b.PAGE, pw: pw, publish : b.PUBLISH}, function(data) {
				checkError(data);
				$.modalOFF();
				if(data.result) {
					if(lockType == 'site' && data.ss_site_lock) {
						localStorage.setItem('ss_' + b.SID + '_site_lock', data.ss_site_lock);
						localStorage.setItem('last_activity', data.last_activity);
					}
					window.location.reload(true);
				} else {
					el.find('[data-lock-password]').focus();
					el.find('.error-text').text('! ' + $.lang[LANG]['siteum.regexp.pw.invalid']);
				}
			}, 'json');
		});

		$('[data-contact-submit]').live('click',function(e) {
			var is_templates = checkTemplateSite(b.SID),
				is_render = (window.location.pathname.match(/^\/render(\/|$)/) !== null);
			if(is_render && !isRenderFormSubmitAllowed()) return false;
			// if($('#flat-modal').length || window.location != window.parent.location) return;

			//템플릿 추가 화면에서만 버튼 동작 안 되게끔 처리
			if($('#flat-modal').length || is_templates) return;
			
			$.modalON();

		    var el = '.' + $(this).parents('.element').attr('data-name'),
		    	el_id = $(this).parents('.element').attr('data-id'),
		    	google_track = $(this).attr('data-google-track'),
		    	google_track_run = false,
		    	daum_track = $(this).attr('data-daum-track'),
		    	daum_track_run = false,
		    	naver_track = $(this).attr('data-naver-track'),
		    	naver_track_run = false;

			var hasEmoji = false;
			$(el+' .form-group .form-control:not([readonly])').each(function() {
				if(checkEmojis($(this).val().trim())) {
					hasEmoji = true;
					return false;
				}
			});

			if(hasEmoji) {
				e.preventDefault();
				$.modalOFF();
				errorEmojisModal();
				return false;
			}

			google_track_run = (typeof google_track != 'undefined') ? true : false;
			daum_track_run = (typeof daum_track != 'undefined') ? true : false;
			naver_track_run = (typeof naver_track != 'undefined') ? true : false;

		    if($(el).length==0 || $(el).length>1) {
		        alert('Invalid form data');
		        return false;
		    }


		    var firstname = ($(el + ' [data-contact-firstname]').length >0 ) ? setDefaultValue($(el + ' [data-contact-firstname]').val().trim()) : '',
		    	lastname = 	($(el + ' [data-contact-lastname]').length > 0) ? setDefaultValue($(el + ' [data-contact-lastname]').val().trim()) : '',
		    	email = 	($(el + ' [data-contact-email]').length > 0) ? setDefaultValue($(el + ' [data-contact-email]').val().trim()) : '',
		    	web = 		($(el + ' [data-contact-website]').length > 0) ? setDefaultValue($(el + ' [data-contact-website]').val().trim()) : '',
		    	phone = 	($(el + ' [data-contact-phone]').length > 0) ? setDefaultValue($(el + ' [data-contact-phone]').val().trim()) : '' ,
		    	subject = 	($(el + ' [data-contact-subject]').length > 0) ? setDefaultValue($(el + ' [data-contact-subject]').val().trim()) : '',
		    	message = 	($(el + ' [data-contact-message]').length > 0) ? setDefaultValue($(el + ' [data-contact-message]').val().trim()) : '',
		    	etc = {};
    		$(el + ' [data-contact-etc]').each(function(i) {
				var key = $(this).attr('data-contact-etc');
				etc[key] = setDefaultValueEtc($(this).attr('type'),$(this));
			});

		    var require_firstname 	= $(el + ' [data-contact-firstname]').attr('data-required'),
		    	require_lastname 	= $(el + ' [data-contact-lastname]').attr('data-required'),
		    	require_email		= $(el + ' [data-contact-email]').attr('data-required'),
		    	require_web			= $(el + ' [data-contact-website]').attr('data-required'),
		    	require_phone		= $(el + ' [data-contact-phone]').attr('data-required'),
		    	require_subject 	= $(el + ' [data-contact-subject]').attr('data-required');

		    /*default:: required[email,message] | optional[firstname,lastname,web,phone,subject]  // data-optional='true'->optional, 'false'->required */
		    var optional_firstname  = $(el + ' [data-contact-firstname]').attr('data-optional'),
		    	optional_lastname   = $(el + ' [data-contact-lastname]').attr('data-optional'),
		    	optional_email		= $(el + ' [data-contact-email]').attr('data-optional'),
		    	optional_web		= $(el + ' [data-contact-web]').attr('data-optional'),
		    	optional_phone		= $(el + ' [data-contact-phone]').attr('data-optional'),
		    	optional_subject	= $(el + ' [data-contact-subject]').attr('data-optional'),
		    	optional_message	= $(el + ' [data-contact-message]').attr('data-optional');
		    var optional_etc		= {};

    		$(el + ' [data-contact-etc]').each(function(i) {
				var key = $(this).attr('data-contact-etc');
				optional_etc[key] = $(this).attr('data-optional');
			});

				var $parent = $(this).parents('.element'),
					el = '.' + $(this).parents('.element').attr('data-name'),
					$privacy_area = $parent.find('.form-group.contact-privacy-area').first(),
					contprivacy_display = ($privacy_area.length > 0 && $privacy_area.css('display') != 'none'),
					privacy_check = $privacy_area.find('.contact-checkbox-text').first(),
					privacy_chk = privacy_check.is(":checked"),
					$marketing_check = $parent.find('.contact-marketing-agree-area .contact-marketing-agree-checkbox').first(),
					marketing_chk = $marketing_check.is(":checked"),
					captcha_display = isSubmitCaptchaRequired($parent),
					check = true,
					check_option = [];

				$parent.find('.form-captcha').remove();

				if(!firstname) {
					var name_text = ($(el + ' [data-contact-lastname]').length > 0) ? 'first name' : 'name';
		    	if(typeof optional_firstname != 'undefined' && optional_firstname == 'false') check = true;
		    	else if ($(el + ' [data-contact-firstname]').length == 0) check = true;
		    	else check = false;

		    	var str = ($(el + ' [data-contact-firstname]').length > 0 && $(el + ' [data-contact-firstname]').attr('data-contact-firstname').length > 0) ? $(el + ' [data-contact-firstname]').attr('data-contact-firstname') : name_text;
		    	if(!check) check_option.push(str);
		    }

		    if($(el + ' [data-contact-lastname]').length > 0 && !lastname) {
		    	if(typeof optional_lastname != 'undefined' && optional_lastname == 'false') check = true;
		    	else if ($(el + ' [data-contact-lastname]').length == 0) check = true;
		    	else check = false;
		    	
		    	var str = ($(el + ' [data-contact-lastname]').attr('data-contact-lastname').length > 0) ? $(el + ' [data-contact-lastname]').attr('data-contact-lastname') : 'last name';
		    	if(!check) check_option.push(str);
		    }

		    /*if((!firstname && typeof optional_firstname != 'undefined' && optional_firstname == "false") || (!lastname && typeof optional_lastname != 'undefined' && optional_lastname == "false")) {
		    	var str = ($(el + ' [data-contact-firstname]').attr('data-contact-firstname').length > 0) ? $(el + ' [data-contact-firstname]').attr('data-contact-firstname') : 'name';
		    	check_option.push(str);
		    }*/
		    
		    if(!web && typeof optional_web != 'undefined' && optional_web == 'false') {
		    	var str = ($(el + ' [data-contact-web]').attr('data-contact-web').length > 0) ? $(el + ' [data-contact-web]').attr('data-contact-web') : 'web';
		    	check_option.push(str);
		    }

		    if(!phone && typeof optional_phone != 'undefined' && optional_phone == 'false') {
		    	var str = ($(el + ' [data-contact-phone]').attr('data-contact-phone').length > 0) ? $(el + ' [data-contact-phone]').attr('data-contact-phone') : 'phone';
		    	check_option.push(str);
		    }

		    if(!subject && typeof optional_subject != 'undefined' && optional_subject == 'false') {
		    	var str = ($(el + ' [data-contact-subject]').attr('data-contact-subject').length > 0) ? $(el + ' [data-contact-subject]').attr('data-contact-subject') : 'subject';
		    	check_option.push(str);
		    }

		    if(!email) {
		    	if(typeof optional_email != 'undefined' && optional_email == 'true') check = true;
		    	else if ($(el + ' [data-contact-email]').length == 0) check = true;
		    	else check = false;
		    	
		    	var str = ($(el + ' [data-contact-email]').attr('data-contact-email').length > 0) ? $(el + ' [data-contact-email]').attr('data-contact-email') : 'email';
		    	if(!check) check_option.push(str);
		    }
		    if(!message) {
		    	if(typeof optional_message != 'undefined' && optional_message == 'true') check = true;
		    	else check = false;

		    	var str = ($(el + ' [data-contact-message]').attr('data-contact-message').length > 0) ? $(el + ' [data-contact-message]').attr('data-contact-message') : 'message';
		    	if(!check) check_option.push(str);
		    }

		   	$.each(etc,function(k,v){
		   		if(!etc[k] && typeof optional_etc[k] != 'undefined' & optional_etc[k] == 'false') {
		   			check_option.push(k);
		   		}
		   	});

		   	check = ((check_option.length == 0) && ((contprivacy_display == false) || (privacy_chk == true))) ? true : false;

		    if(require_firstname == 'true' && !firstname) {
		    	$(this).showModalFlat('INFORMATION',$(el + ' [data-contact-firstname]').attr('placeholder') + $.lang[LANG]['check.required'], true, false, '', 'ok');
		    	return false;
		    }

		    if(require_lastname == 'true' && !lastname) {
		    	$(this).showModalFlat('INFORMATION',$(el + ' [data-contact-lastname]').attr('placeholder') + $.lang[LANG]['message.check.required'], true, false, '', 'ok');
		    	return false;
		    }

		    if(require_web == 'true' && !web) {
		    	$(this).showModalFlat('INFORMATION',$(el + ' [data-contact-website]').attr('placeholder') + $.lang[LANG]['message.check.required'], true, false, '', 'ok');
		    	return false;
		    }

		    if(require_phone == 'true' && !phone) {
		    	$(this).showModalFlat('INFORMATION',$(el + ' [data-contact-phone]').attr('placeholder') + $.lang[LANG]['message.check.required'], true, false, '', 'ok');
		    	return false;
		    }

		    if(require_subject == 'true' && !subject) {
		    	$(this).showModalFlat('INFORMATION',$(el + ' [data-contact-subject]').attr('placeholder') + $.lang[LANG]['message.check.required'], true, false, '', 'ok');
		    	return false;
		    }

		    if(check) {
			var submitContact = function(contactCaptcha, captchaModal, captchaBlocklang) {
				$.modalON();
				$.post('/template/update/type/contact',{
					id : b.SID,
					seq : el_id,
					s : 'message',
					firstname : firstname,
					lastname : lastname,
					email : email,
					web : web,
					phone : phone,
					subject : subject,
					message : message,
					etc : JSON.stringify(etc),
					privacy_agree : privacy_chk ? '1' : '0',
					marketing_agree : marketing_chk ? '1' : '0',
						captcha : contactCaptcha,
						block_type: 'contact',
				}, function(data) {
					checkError(data);
						if(typeof data.captcha_error != 'undefined' && data.captcha_error != '') {
							$.modalOFF();
							if(captchaModal && captchaModal.length > 0) {
								reloadSubmitCaptcha(captchaModal, el_id);
								showSubmitCaptchaError(captchaModal, captchaBlocklang, data.captcha_error);
							} else {
								alert($.lang[LANG][data.captcha_error]);
							}
							return false;
						}

					if(typeof data.error == 'undefined' || data.error == '') {
						var ch_lang = getLang($(el), b.SID),
							submit_txt = (typeof data.submitStr != 'undefined' && data.submitStr) ? data.submitStr : $.lang[ch_lang]['message.sent'];

						if(captchaModal && captchaModal.length > 0) hideSubmitCaptchaModal(captchaModal);
						$(document.body).showModalFlat('INFORMATION',submit_txt,true,false, '', 'ok', '', 'cl-modal cl-none-title cl-cmmodal cl-p130 cl-s-btn w560');
						setDefaultContactForm(el);
						setDefaultContactFormEtc(el);
						if(typeof contactCallback == 'function')
							contactCallback(el_id);
					}
				},'json');
				    setTimeout(function() {
					    $.modalOFF();
				    },1000);
			};

			if(captcha_display) {
				$.modalOFF();
				showSubmitCaptchaModal($parent, el_id, function(captcha, captchaModal, captchaBlocklang) {
					submitContact(captcha, captchaModal, captchaBlocklang);
				});
			} else {
				submitContact('', null, getSubmitCaptchaLang($parent));
			}
		    } else {
		    	$.modalOFF();
		    	var check_str = '';
		    	$.each(check_option,function(k,v) {
		    		check_str = (check_str) ? check_str + ' / ': '';
		    		check_str = check_str + v;
	            });
	            
		    	if(check_str) {
		    		var modal = $(this).showModalFlat('INFORMATION',check_str+ $.lang[LANG]['message.check.required'],true,false, '', 'ok', '', 'cl-modal cl-none-title cl-cmmodal cl-p130 cl-s-btn w560');
		    	} else {
		    		var modal = $(this).showModalFlat('INFORMATION',$.lang[LANG]['message.privacy.check.required'],true,false, '', 'ok');
		    	}
		    	
		    }					    
		});	
	
		$('.contact-privacy-text').live('click',function() {
			var contactEL = $(this).parents('.element'),
				contactPriavcy = $(contactEL).find('.form-inline .contact-privacy-area .contact-privacy-box'),
				checkType = (typeof $(contactEL).attr('data-type') != 'undefined' && $(contactEL).attr('data-type') == 'contact') ? true : false;

			if(checkType && contactPriavcy.length > 0) {
				if(contactPriavcy.css('display') == 'none') contactPriavcy.show();
				else contactPriavcy.hide();
			}
		});
		
		$('.element .gallery-loadmore').live({
		    click: function(e) {
				if(typeof $(this).data('id') == 'undefined' || typeof $(this).data('page') == 'undefined') {
					e.preventDefault();
					return false;
				}

				var id = $(this).attr('data-id'),
					gpage = (typeof $(this).attr('data-page') != 'undefined') ? Number($(this).attr('data-page')) : 1,
					view = (typeof $(this).attr('data-view') != 'undefined') ? Number($(this).attr('data-view')) : 6,
					mode = $(this).attr('data-mode'),
					$galleryELLoadmore = $(this),
					$galleryEL = $('.element[data-id="' + id + '"]'),
					$gContainer = $galleryEL.find('.container'),
					$gLoop = $galleryEL.find('[data-loop="true"]'),
					$gtoolbar = getGToolbar($galleryEL),
					$gc =  $gtoolbar.find('.cl-gcate-list .cl-gcate-item.active'),
		            $go = $gtoolbar.find('.cl-gsort-list .cl-gsort-item.active a'),
					sfl = ($gc.index() > 0) ? 'category' : '',
					stx = (sfl) ? $gc.text().trim() : '',
		            orderby = ($go.length > 0) ? $go.attr('data-orderby') : 'recent';

		        var val = galleryEL[id],
		        	tag = htmlspecialchars_decode(val.eltag,'ENT_QUOTES'),
		        	g_settings = (typeof val.elsettings != 'undefined' && val.elsettings) ? $.parseJSON(val.elsettings) : {},
		        	folder = (typeof val.folder != 'undefined' && val.folder > 0) ? val.folder : '',
		        	isMasonry = $galleryELLoadmore.hasClass('masonry-layout'),
		        	block_lang = (typeof g_settings.blocklang != 'undefined') ? g_settings.blocklang : LANG;

				var nodes = $gLoop.clone().children('.grid');
				initGalleryField(nodes);

				var g_number = $gLoop.data('gallery-no'),
					total = 0,
					items = 0,
					gallery_item = '',
					initial_gallery_item_count = $gLoop.children('.grid').length;

				var checkLoadmoreInLoop = ($(tag).find('[data-loop="true"] .loadmore-wrap').length) ? true : false;
				var glm = $(tag).find('.loadmore-wrap');

				var checkGallerySVG = ($(tag).find('.gimg-svg-wrap').length > 0) ? true : false,
					checkGFrameTitleOFF = (val.mode == 'gallery' && (typeof g_settings.gframe_title_visible != 'undefined' && g_settings.gframe_title_visible == 'OFF')) ? true : false;

				if(id == 'all_products') {
		       		sfl = 'orderby';
		       		stx = (typeof $gc.find('a').attr('data-orderby') != 'undefined') ? $gc.find('a').attr('data-orderby') : $('.allProducts-sort-list>li:first-child').find('a').attr('data-orderby');
		       	}				

		       	var checkUseComment = checkUseCommentFunc(val.mode, val.eltag);
				   var checkUseLike = checkUseLikeFunc(val.mode, val.eltag);
				var uri = getSearchURL();
				// if(uri.category_no == '') {
				// 	uri.category_no = (typeof g_settings.lux_category_no != 'undefined') ? g_settings.lux_category_no : '';
				// }
				if (isObjectEmpty(uri) && _this.b.LUX) {
					uri = val.searches.uri;
				}
	
		        $.ajax({
		            url: '/template/gallery/list/pid/' + id + '/sid/' + property.SID + '/spage/' + property.PAGE + '/page/' + gpage + '/view/' + view + '/publish/' + property.PUBLISH,
					data: { g_mode: mode, visible: true, sfl: sfl, stx: stx, orderby: orderby, total: true, uri : uri },
					dataType: 'json',
					type: 'POST',
		            async: false,
		            cache: false,
		            success: function (data) {
		            	$.cookie('gallery-page-' + id, gpage, { path: '/', expires: 12 * 60 * 60 * 1000 });
		                $.cookie('gallery-category-' + id, stx, { path: '/', expires: 12 * 60 * 60 * 1000 });
	                    $.cookie('gallery-orderby-' + id, orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
						if($galleryEL.is('[data-gjs]') && gpage > 1) setLoadmoreGalleryJS($galleryEL.attr('data-gjs'),id,true);

		                var loop_count = nodes.length;

                        total = (typeof data.total.list_total != 'undefined') ? data.total.list_total : data.total;
		                items = data.list.length;

		                var g_popup_remove = $('.galleryPL'+id+'.gallery-popup').find('.gallery-item');
		                $.each(g_popup_remove,function(i,v) {
		                	if(items > i) $(this).remove();
		                });

		                $.each(data.list,function(i,v) {
		                    loop_pos = i%loop_count;
		                    c = nodes[loop_pos];
		                    item_index = ((gpage-1)*view) + i;
                            var isTitle = (v.title.length > 0) ? true:false,
                                isCaption = (v.caption.length > 0) ? true:false;

							$(c).addClass('gallery-item').attr('data-index',item_index).attr('data-gpos',v.pos).attr('data-seq',v.seq);
							$(c).attr('data-gallery-product-url', val.seq == 'all_products' ? (v.product_url || '') : '');
							
                            var vgsettings = (typeof v.gsettings != 'undefined' && v.gsettings) ? $.parseJSON(v.gsettings) : {},
						        img_path = (typeof vgsettings['storage'] != 'undefined') ? vgsettings['storage'] : _this.b.RESOURCE + '/' + _this.b.SID + '/',
						        img_original = (typeof vgsettings['storage'] != 'undefined') ? img_path + '1920/' : img_path;

							var src = getServeImage(v.image,val.folder,img_path),
								src_s0 = getServeImage(v.image,'0',img_path);
							$(c).attr('data-default-gallery-href', val.mode == 'gallery' ? src_s0 + '?gpos=' + v.pos : '');
							if($(c).find('img').length > 0) $(c).find('img').attr('src',src);
							ensureGalleryResponsiveImageClass($(c), v.image_fallback);
							if($(c).find('.g-img').length > 0) $(c).find('.g-img').css('background-image', 'url('+src+')');
							if(checkGallerySVG) {
								var gimgSVG = $(c).find('.gimg-svg-wrap svg');
								gimgSVG.find('pattern').attr('id','gimgSvg_'+val.elname+'_'+item_index);
								gimgSVG.find('image').attr('xlink:href', src);
								gimgSVG.find('polygon, path').attr('fill', 'url(#gimgSvg_'+val.elname+'_'+item_index+')');
							}
							
							var gallery_menu_link = resolveRenderGalleryMenuLink(vgsettings, _this.b.SMENU),
								glink = gallery_menu_link.link,
								glink_uid = gallery_menu_link.uid,
								glink_target = (typeof vgsettings['glink_target'] != 'undefined' && vgsettings['glink_target']) ? vgsettings['glink_target'] : '';

							if(glink) {
								if(glink.match(/^\@/g) !== null) {															// link-type: link-bookmark ==> a[attr-bookmark]
								} else if(glink.match(/^flink\@[0-9]/gi) !== null) {										// link-type: link-file     ==> a[attr-flink]
									glink_target = '';
									} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {	// link-type: link-menu     ==> a[data-user-link]
								} else {																					// link-type: link-out      ==> a[attr-link]
									if(checkBase64Encode(glink)) glink = Base64.decode(glink);
								}
							}

							$(c).find('a').removeAttr('data-gallery').removeAttr('data-user-link').removeAttr('data-user-link-id').removeAttr('attr-bookmark').removeAttr('attr-link').removeAttr('attr-flink');
							var gallery_page_chmod = g_settings && g_settings.gallery_page_chmod || null;
							var umgrade = property && property.UMGRADE ? (property.UMGRADE.seq || property.UMGRADE.grade_id || null) : null;
							if (typeof gallery_page_chmod === 'string') {
								try { gallery_page_chmod = JSON.parse(gallery_page_chmod); }
								catch (e) { gallery_page_chmod = gallery_page_chmod ? gallery_page_chmod.split(',') : []; }
							}
							gallery_page_chmod = $.isArray(gallery_page_chmod) ? $.map(gallery_page_chmod, function(v) { return String(v); }) : [];
							umgrade = (umgrade !== null && typeof umgrade != 'undefined') ? String(umgrade) : null;
							$(c).removeClass('noneShoppingGrade').removeAttr('data-shopping-grade-msg');
							if (isShoppingGradePriceHidden(v) && property['SITEUM'] >= 1) {
								$(c).addClass('gallery-item').addClass('nonePrice');
								$(c).find('a').attr('href', '#');
							} else {
								if(isShoppingGradeBlocked(v, g_settings, property)) {
									$(c).addClass('gallery-item').addClass('noneShoppingGrade');
									$(c).attr('data-shopping-grade-msg', getShoppingGradeBlockedMessage(v));
									$(c).find('a').attr('href', '#');
								} else if(glink) {
									var glink_val = makeLinkUrl(glink, b.ONE, b.VIEW);
									$(c).find('a').attr('href',glink_val);

									if(glink.match(/^\@/g)) {
										$(c).find('a').attr('attr-bookmark',glink.replace(/^\@/g,''));
									} else if(glink.match(/^flink\@[0-9]/g)) {
										$(c).find('a').attr('attr-flink',glink.replace(/^flink\@/g,''));
									// IE ERROR_includes__H.20210603
									// } else if(_this.b.MENULIST.includes(glink.replace(/ /g,'-'))) {
										} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {
										$(c).find('a').attr('data-user-link',glink_val);
										if(glink_uid) $(c).find('a').attr('data-user-link-id',glink_uid);
									} else {
										$(c).find('a').attr('attr-link',glink);
									}
                                } else {
									if (val.mode == 'gallery') {
										src_s0 = src_s0 + '?gpos='+v.pos;

										$(c).find('a').attr('href', src_s0);
										$(c).find('a').attr('data-gallery', '#gframe-' + val.seq);
									} else {
										if(val.seq == 'all_products') {
											$(c).find('a').attr('href', v.product_url);
											$(c).removeClass('nonePrice');
										} else {
											if(_this.b.LUX) $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/_product/' + v.seq);
											else $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/' + _this.b.PAGE + '/view/' + v.seq);
			
											// $(c).find('a').attr('href', ((b.URL=='/') ? '' : b.URL) + '/' + b.PAGE + '/view/' + v.seq);
										}
									}
	                            }
	                        }

		                    if(glink_target == '_blank') $(c).find('a').attr('target','_blank');
		                    else $(c).find('a').removeAttr('target');

							$(c).find('.non_text').removeClass('non_text');
							
							if(mode != 'shopping') {
								if(v.title.length==0) $(c).find('.figure.title').removeClass('non_text').addClass('non_text');
								if(v.caption.length==0) $(c).find('.figure.caption').removeClass('non_text').addClass('non_text');
							}

							if(v.title.length==0) v.title = $.lang[block_lang]['editor.block.gallery.sample.title'];
							if(v.caption.length==0) v.caption = $.lang[block_lang]['editor.block.gallery.sample.caption'];

							if(checkGFrameTitleOFF || !isTitle) $(c).find('a').attr('data-title', '');
							else $(c).find('a').attr('data-title', v.title);

							if(mode != 'shopping' && isCaption && $(c).find('p.figure.caption').length == 0) {
								var $captionParent = ($(c).find('.fig_price').length > 0) ? $(c).find('.fig_price').first() : $(c).find('figcaption').first(),
									captionClass = 'figure caption';
								if($captionParent.length > 0) $captionParent.prepend('<p class="' + captionClass + '"></p>');
							}

		                    // caption
		                    var ftitle = $(c).find('h5.figure'),
		                        fcaption = $(c).find('p.figure').not('.comment'),
		                        fdatetime = $(c).find('.figure.datetime'),
		                        fhashtag = $(c).find('.figure.hashtag'),
		                        fbrand = $(c).find('.figure.brand'),
		                        fprice = $(c).find('.figure.price'),
								freview = $(c).find('.figure.review'),
								fcomment = $(c).find('.figure.comment'),
								flike = $(c).find('.figure.like'),
								fbasket = $(c).find('.figure.basket');

		                    $(c).find('figcaption').removeClass('hide');
							if(v.title || v.caption) {
								var gallery_caption = v.caption;
								gallery_caption = gallery_caption.replace(/\n/g,'<br />');

								ftitle.html(v.title);
								fcaption.html(gallery_caption);
								if(mode != 'shopping' && !isCaption) $(c).find('p.figure.caption').remove();
								if(fdatetime.length > 0) fdatetime.text(v.datetime);
								if(fhashtag.length > 0) fhashtag.text(v.hashtag);
							}
							
	                        if(g_number) {
	                            var g_index = String(item_index + 1),
	                                g_num = g_index.padStart(g_number, '0');
	                            $(c).find('.figure.number').text(g_num);
	                        }

							if(fbrand.length > 0) {
								var fbrand_name = (typeof v.brand_name != 'undefined' && v.brand_name) ? v.brand_name : '';
								fbrand.html(v.brand_name);
							}

							if(mode == 'shopping' || id == 'all_products') {
								fcomment.addClass('hide');
								flike.addClass('hide');
								
								v.price = parseFloat(v.price);
								v.sale = parseFloat(v.sale);
								var productGradeOnOff = getShoppingGradeProductGradeOnOff(v);
								$(c).attr('data-editor-grade-price-enabled', productGradeOnOff).attr('data-config-grade-price-enabled', productGradeOnOff);
								var checkPriceHidden = isShoppingGradePriceHidden(v),
									base_gallery_price = (v.price && !checkPriceHidden) ? v.price : 0,
									base_gallery_sale_price = (typeof v.sale != 'undefined' && v.sale > 0 && v.sale > v.price && !checkPriceHidden) ? v.sale : 0,
									gallery_price = base_gallery_price,
									gallery_sale_price = base_gallery_sale_price,
									gallery_sale_per = (typeof v.sale_per != 'undefined' && v.sale_per && !checkPriceHidden) ? v.sale_per+'%' : '',
									grade_price_display = g_settings.grade_price_display == 'ON',
									grade_discount_grade = getShoppingGradePreviewDiscountGrade(data.grade),
									grade_discount_applied = false,
									grade_gallery_price = 0,
									product_soldout = '품절',
									product_no_sale = (typeof g_settings.sh_soldout == 'string') ? g_settings.sh_soldout : '구매불가',
									product_status = '';
								if (
									!checkPriceHidden &&
									isShoppingGradeProductGradePriceEnabled(v)
								) {
									grade_gallery_price = calcShoppingGradeDisplayPrice(base_gallery_price, grade_discount_grade);
									grade_discount_applied = grade_gallery_price !== null;
								}
								if(v.status == 'off' && !checkPriceHidden) {
									product_status = '<span class="cl-sh-soldout">' + product_no_sale + '</span>';
								} else if(v.quantity_on == 'on' && v.quantity < 1 && !checkPriceHidden) {
									product_status = '<span class="cl-sh-soldout">' + product_soldout + '</span>';
								}

								$(c).find('.cl-sh-soldout').remove();
								if(product_status != '') $(c).attr('data-soldout',true);
								else $(c).removeAttr('data-soldout');

								$(c).find('.product-badge').remove();
								product_status += drawBadgeList(v.use_badge, data.badge_settings);

								$(c).find('.cl-sh-limit').remove();
								if(v.status == 'lim') {
                                    if(v.sale_now == false) {
                                        var product_limit = '<p class="cl-sh-limit">상품 구매 가능 기간이 아닙니다.</p>';
			                            if(freview.length > 0) {
			                                freview.after(product_limit);
			                            } else {
			                                $(c).find('figcaption:not(.top) .figure:last-child').after(product_limit);
			                            }
                                    }
                                }

								if($(c).find('ul.figure.price').length > 0) {
									// var price_off = (v.sale_price > 0 && v.sale_price > v.price) ? 100 - Math.floor((v.price / v.sale_price) * 100) : 0,
	                                //     off_str = (price_off > 0) ? price_off + '% ' : ''
									var off_str = (v.sale_rate > 0) ? v.sale_rate + '% ' : '';
									if(!_this.b.LUX) off_str = gallery_sale_per;
									if(!off_str && gallery_sale_price > 0 && gallery_price > 0 && gallery_price < gallery_sale_price) {
										var price_off = Math.round(((gallery_sale_price - gallery_price) / gallery_sale_price) * 100);
										off_str = (price_off > 0) ? price_off + '% ' : '';
									}
									//Ver02
									if(!checkPriceHidden) {
										var $priceWrap = $(c).find('ul.figure.price'),
											$priceVal = $priceWrap.find('.price-val'),
											$priceSale = $priceWrap.find('.price-sale'),
											$priceSalePer = $priceWrap.find('.price-sale-per');
										$priceWrap.find('.sp-price, .grade-discount-price').remove();
										if($priceSale.length > 0 && $priceSalePer.length == 0) {
											$priceSale.after('<li class="price-sale-per hide"></li>');
											$priceSalePer = $priceWrap.find('.price-sale-per');
										}
										$priceWrap.css({display:'', flexDirection:'', alignItems:''});
										$priceVal.css({order:'', display:''});
										$priceSale.css({order:'', display:'', marginRight:''});
										$priceSalePer.css({order:'', display:'', marginLeft:'', marginTop:''});
											$priceVal.html('￦' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
										$priceVal.removeClass('hide');

										if(gallery_sale_price > 0 && gallery_price  < gallery_sale_price) {
											$priceSale.html('￦' + gallery_sale_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
												$priceSalePer.html(off_str);
											$priceSale.removeClass('hide');
												$priceSalePer.removeClass('hide');
											if(!grade_discount_applied && _this.b.LUX && (v.hashtag).indexOf('특가세일') > -1 && $(c).find('ul.figure.price .sp-price').length == 0) {
												$(c).find('ul.figure.price .price-sale').after('<li class="sp-price">특가세일</li>');
											}
										} else {
											$priceSale.addClass('hide').html('');
											$priceSalePer.addClass('hide').html('');

										}
										
                                        if(grade_price_display && grade_discount_applied) {
                                            $priceWrap.append('<li class="grade-discount-price"><span class="grade-discount-price-value">￦' + grade_gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + '</span><span class="grade-discount-price-label">나의 할인가</span></li>');
                                        }

                                        $(c).find('ul.figure.price .price-unit-pricing').remove();
                                        if(v.product_unit_str) {
                                            $(c).find('ul.figure.price').append(`<li class="price-unit-pricing">${v.product_unit_str}</li>`); // 단위당 가격
                                        }
									} else {
                                        $(c).find('ul.figure.price .price-val').html('￦0');
                                        $(c).find('ul.figure.price .price-val').addClass('hide');
									}
									if(id == 'all_products' && checkPriceHidden) $(c).find('ul.figure.price').html('');
									if(product_status) $(c).find('ul.figure.price').append('<li>'+product_status+'</li>');

									var badge_size = getBadgeSize(data.badge_settings);
									$(c).find('.cl-sh-soldout').removeClass('badge-small badge-medium badge-large');
									$(c).find('.cl-sh-limit').removeClass('badge-small badge-medium badge-large');
									if(badge_size) {
										$(c).find('.cl-sh-soldout').addClass(badge_size);
										$(c).find('.cl-sh-limit').addClass(badge_size);
									}
								} else {
									//Ver01
									if(fprice.length == 0) fprice = fcaption;

									if(checkPriceHidden) fprice.html('');
									else fprice.html('<span class="figure-krw">￦</span>' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + product_status);
								}

								if($(c).find('ul.figure.review').length > 0) {
									var gallery_review = (v.review_onoff && v.review_cnt) ? v.review_cnt : 0;
									if(gallery_review > 0) {
										$(c).find('ul.figure.review, ul.figure.review li').removeClass('hide');
										$(c).find('ul.figure.review .figure-review-cnt').html(gallery_review);
										$(c).find('ul.figure.review .figure-review-score').html(v.review_score);
									} else {
										$(c).find('ul.figure.review, ul.figure.review li').addClass('hide');
										$(c).find('ul.figure.review .figure-review-cnt, ul.figure.review .figure-review-score').html('');
									}
								}

								if(fbasket.length > 0) {
									var checkOldBlock = ($(c).find('.figure.basket[data-oldver="true"]').length > 0) ? true : false,
										checkOldverBasket = (typeof g_settings.field_oldver != 'undefined' && g_settings.field_oldver && g_settings.field_oldver.indexOf('basket') > -1) ? true : false,
										checkDisabledBasket = (typeof g_settings.field_disable != 'undefined' && g_settings.field_disable && g_settings.field_disable.indexOf('basket') > -1) ? true : false;
									if(v.basket_off || v.shopping_grade_hidden == 'ON') fbasket.addClass('cannotby hide');
									else if(id == 'all_products') fbasket.removeClass('hide');
									else if(checkDisabledBasket || (!checkDisabledBasket && checkOldBlock && !checkOldverBasket)) fbasket.addClass('hide');
									else if(property.VALIDTYPE != 'SM') fbasket.addClass('hide');
									else fbasket.removeClass('hide');
								}


							} else {
								fbrand.addClass('hide');
								fprice.addClass('hide');
								freview.addClass('hide')
								fbasket.addClass('hide');

								if ( checkUseComment 
									&& g_settings.comment_display == 'ON'
									&& !(g_settings.field_disable !== undefined && g_settings.field_disable.indexOf('comment') > -1)
									&& fcomment.length > 0
									&& (typeof v.comment_cnt != 'undefined' && v.comment_cnt > 0)
								) {
									fcomment.removeClass('hide');
									fcomment.find('.figure-comment-cnt').html(v.comment_cnt);
								} else {
									fcomment.addClass('hide');
									fcomment.find('.figure-comment-cnt').empty();
								}
	
								if ( checkUseLike 
									&& (g_settings.like_display !== undefined && g_settings.like_display != 'N')
									&& !(g_settings.field_disable !== undefined && g_settings.field_disable.indexOf('like') > -1)
									&& flike.length > 0
								) {
									flike.removeClass('hide').find('.figure-like-cnt').html(0);
									if(v.like !== undefined) {
										flike.find('.figure-like-cnt').html(v.like.cnt);
										if (v.like.own && v.like.cnt > 0) flike.attr('data-like', v.seq).addClass('active');
									}
								} else {
									flike.addClass('hide');
								}
							}

                            if(checkUseLike == false) flike.html('');

							if(isMasonry) {
								gallery_item = gallery_item + $(c)[0].outerHTML;
							} else {
								if(checkLoadmoreInLoop) $gLoop.find('.loadmore-wrap').before($(c)[0].outerHTML);
								else $gLoop.append($(c)[0].outerHTML);
							}
		                });
		            }
		        });
				var $appendedGalleryItems = isMasonry
					? $(gallery_item)
					: $gLoop.children('.grid').slice(initial_gallery_item_count);
				var appendedItemAOS = window.CL_ITEM_AOS && window.CL_ITEM_AOS.appended;
				if(appendedItemAOS) appendedItemAOS.prepare($galleryEL,$appendedGalleryItems,{
					block:g_settings
				});
				var activateAppendedGalleryItemAOS = function($items) {
					if(!appendedItemAOS) return;
					requestAnimationFrame(function() {
						requestAnimationFrame(function() {
							appendedItemAOS.apply($galleryEL,$items,{
								block:g_settings,
								prepared:true
							});
						});
					});
				};
				changeBrokenImages($galleryEL);

				if(isMasonry) {
					$('.gallery-loadmore[data-id="' + id + '"]').before('<div class="gallery-loading-status"><div class="loading-dots"></div></div>');
					showHideGalleryField($galleryEL,g_settings);
					reloadBlockMasonry('add',$galleryEL,$appendedGalleryItems,function($laidOutItems) {
						activateAppendedGalleryItemAOS($laidOutItems);
					});
				} else {
					showHideGalleryField($galleryEL,g_settings);
				}

				var cookie_page = gpage,
					new_view = (view > total) ? total : view,
					cookie_view = ( (cookie_page*new_view) > total ) ? total : cookie_page*new_view;

				$galleryEL.find('.display').text(cookie_view);

				var $glmBtnWrap = $galleryELLoadmore.closest('.loadmore-wrap'),
					$glmBtn = $galleryEL.find('.loadmore-wrap .gallery-loadmore'),
					checkLoadmore = (total > view && total > cookie_view) ? true : false;
				
				if($glmBtnWrap.length == 0) {
					// gallery loadmore btn - default (ver1)
					if(checkLoadmore) $galleryELLoadmore.attr('data-page', cookie_page + 1);
					else $galleryELLoadmore.remove();
				} else {
					// gallery loadmore btn - custom (ver2)
					if(checkLoadmore) {
						$glmBtn.attr('data-page', cookie_page + 1);
						$glmBtnWrap.removeClass('hide').fadeIn();
					} else {
						$glmBtnWrap.fadeOut().addClass('hide');
						$glmBtn.removeAttr('data-loadmore').removeAttr('data-id').removeAttr('data-total').removeAttr('data-page').removeAttr('data-view').removeAttr('data-folder').removeAttr('data-mode').removeClass('masonry-layout');
						$glmBtn.find('.display .view').text('0');
						$glmBtn.find('.display .total').text('0');
					}
				}

				if($galleryEL.has('input.gjs').length) setGalleryJS('add-loop',$galleryEL);
				if(!isMasonry) {
					if(typeof $appendedGalleryItems.imagesLoaded == 'function') {
						$appendedGalleryItems.imagesLoaded(function() {
							activateAppendedGalleryItemAOS($appendedGalleryItems);
						});
					} else {
						activateAppendedGalleryItemAOS($appendedGalleryItems);
					}
				}

				if($galleryEL.find('*[data-direffect="true"]').length > 0 ) {
					setTimeout(function() {
						$galleryEL.find('.grid').each(function() {
							$(this).hoverdir();
						});
					}, 400);
				}
			}
		});

		$('.gallery-loadmore, .data-feed-load-more').live('touchstart', function (e) {
			var g_color = $(this).css('color'),
				g_bgcolor = $(this).css('background-color'),
				g_bdcolor = $(this).css('border-color');

			if(isMobile()) {
				$(this).css('color', g_color);
				$(this).css('background-color', g_bgcolor);
				$(this).css('border-color', g_bdcolor);
			}
		});
		
		$('.gallery-item a[title]').live('mouseenter', function () {
		    $(this).tooltip('destroy');
		});

		$('.gallery-item a:not([attr-flink])').live({
			click : function(e) {
		    	e.preventDefault();
				if($(e.target).is('.figure.basket') || $(e.target).is('.basket-btn')) return false;

				var loc = $(this).attr('href'),
					mode = $(this).attr('data-gallery'),
					menu_link = $(this).attr('data-user-link'),
					bookmark = $(this).attr('attr-bookmark'),
					blank = $(this).attr('target'),
					user_link = $(this).attr('attr-link');

				if( (typeof mode!='undefined' && mode.length>0) ||
					(typeof menu_link!='undefined' && menu_link.length>0) ||
					// (typeof user_link!='undefined' && user_link.length>0) ||
					(typeof bookmark!='undefined' && bookmark.length>0) 
				) return;

				if(typeof blank!='undefined' && blank.length) {
					var url = (typeof user_link != 'undefined' && user_link.match('^(tel:|mailto:|sms:)') === null) ? makeLinkUrl(user_link, b.ONE, b.VIEW) : loc;
					var openNewWindow = window.open(url);
				} else {
					if(typeof user_link != 'undefined' && user_link) {
						location.href=loc;
					} else {
						var url = new getLocation(loc);
						golink(_this,url);
					}
		    	}

		    	// 	uri = (b.PUBLISH) ? loc : loc.replace('/render/',''),
		    	// 	attr = $(this).attr('attr-link');

		    	// if(typeof attr!='undefined' && attr) return;
	    		// _this.history.pushState(null,b.TITLE,(b.PUBLISH) ? '/' : '/render/' + uri);
			}
		});
		$('.gallery-item .figure.like').live('click', function(e){
			e.preventDefault();
			return false;
		});
		$('.gallery-item .figure.basket, .pitem .basket-box').live('click', function(e) {
			e.preventDefault();
			var checkPsearch = ($(this).closest('.pitem').length > 0) ? true : false;
			if(b.PUBLISH) {
				if(!checkPsearch && $(this).closest('.gallery-item').hasClass('nonePrice')) {
					$(this).closest('.nonePrice').click();
					return false;
				}

				var tmp_pid = (checkPsearch) ? $(this).closest('.pitem').attr('data-pid') : $(this).closest('.element').attr('data-id'),
					tmp_seq = (checkPsearch) ? $(this).closest('.pitem').attr('data-gid') : $(this).closest('.gallery-item').attr('data-seq');
				$.quickbasket.init(b.SID,tmp_pid,tmp_seq);
			} else {
				$(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['manager.check.no-support.render-mode'], true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0');
				return false;
			}
		});

		// tab-box left-right button event
		$(document).on('click', '.left-arrow .arrow:not(.hide) .before', function(e){ 
			var horizontal = $(this).closest('.tabs').attr('tab-horizontal'),
				motion = Number($(this).closest('.tabs').attr('tab-motion')),
				len = $(this).closest('.container').find('.tab-box .tab:not(.hover)').length,
				motion_style = $(this).closest('.tabs').attr('tab-motion-style'),
				tab_counted = $(this).closest('.tabs').attr('tab-count'),
				mobile_tab_count = $(this).closest('.tabs').attr('mobile-tab-count'),
				tab_interval_w = ($(window).width() < 768 && Number($(this).closest('.tabs').attr('tab-interval-w')) > 8) ? Number($(this).closest('.tabs').attr('tab-interval-w')) * 0.8 : $(this).closest('.tabs').attr('tab-interval-w'),
				w = $(window).width(),
				tab_count = (w < 991) ? ((typeof mobile_tab_count != 'undefined' && mobile_tab_count) ? mobile_tab_count : ((tab_counted > 4) ? 4 : tab_counted)) : $(this).closest('.tabs').attr('tab-count'),
				tab_case = $(this).closest('.tabs').attr('data-case');
			
			if(!$(this).closest('.tabs').attr('tab-motion') || $(this).closest('.tabs').attr('tab-motion') == 'undefined') return false;
	
			if(horizontal == 1) { // 가로형
				var	tab_each = Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth()) + Number(tab_interval_w),
					max_width = Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth(true)) * len,
					tab_width = (Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth()) + Number(tab_interval_w)) * tab_count,
					length = max_width / tab_width,
					mo = Number(len) - tab_count;
				// console.log('motion:' + motion + ', len: ' + len + ', tab_count: ' + tab_count + ', tab_each: ' + tab_each + ', max_width: ' + max_width + ', tab_width: ' + tab_width + ',length: ' + length + ',mo: ' + mo);
			} 
	
			if(motion_style == 1) { // 한칸씩 이동
				motion = motion - 1;
				if(motion < 0) motion = 0;
				$('.'+$(this).closest('.tabs').attr('data-name')).attr('tab-motion', motion);
	
				tabMotion($(this).closest('.tabs').attr('data-name'), motion, tab_each, len, motion_style, tab_count, tab_case, tab_counted);
	
			} else { // 한페이지씩 이동
				motion = motion - 1;
				if(motion < 0) motion = 0;
				$('.'+$(this).closest('.tabs').attr('data-name')).attr('tab-motion', motion);
	
				tabMotion($(this).closest('.tabs').attr('data-name'), motion, tab_width, length, motion_style, tab_count, tab_case, tab_counted);
			}
			
		});
		$(document).on('click', '.right-arrow .arrow:not(.hide) .after', function(e){ 
			var horizontal = $(this).closest('.tabs').attr('tab-horizontal'),
				motion = Number($(this).closest('.tabs').attr('tab-motion')),
				len = $(this).closest('.container').find('.tab-box .tab:not(.hover)').length,
				motion_style = $(this).closest('.tabs').attr('tab-motion-style'),
				tab_counted = $(this).closest('.tabs').attr('tab-count'),
				mobile_tab_count = $(this).closest('.tabs').attr('mobile-tab-count'),
				tab_interval_w = ($(window).width() < 768 && Number($(this).closest('.tabs').attr('tab-interval-w')) > 8) ? Number($(this).closest('.tabs').attr('tab-interval-w')) * 0.8 : $(this).closest('.tabs').attr('tab-interval-w'),
				w = $(window).width(),
				tab_count = (w < 991) ? ((typeof mobile_tab_count != 'undefined' && mobile_tab_count) ? mobile_tab_count : ((tab_counted > 4) ? 4 : tab_counted)) : $(this).closest('.tabs').attr('tab-count'),
				tab_case = $(this).closest('.tabs').attr('data-case');
			
			if(!$(this).closest('.tabs').attr('tab-motion') || $(this).closest('.tabs').attr('tab-motion') == 'undefined') return false;
	
			if(horizontal == 1) { // 가로형
				var	tab_each = Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth()) + Number(tab_interval_w),
					max_width = Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth(true)) * len,
					tab_width = (Number($(this).closest('.container').find('.tab-box .tab:not(.hover)').outerWidth()) + Number(tab_interval_w)) * tab_count,
					length = max_width / tab_width,
					mo = Number(len) - tab_count;
				// console.log('motion:' + motion + ', len: ' + len + ', tab_count: ' + tab_count + ', tab_each: ' + tab_each + ', max_width: ' + max_width + ', tab_width: ' + tab_width + ',length: ' + length + ',mo: ' + mo);
			} 
	
			if(motion_style == 1) { // 한칸씩 이동
				motion = motion + 1;
				if(motion > mo) motion = mo;
				$('.'+$(this).closest('.tabs').attr('data-name')).attr('tab-motion', motion);
	
				tabMotion($(this).closest('.tabs').attr('data-name'), motion, tab_each, len, motion_style, tab_count, tab_case, tab_counted);
	
			} else { // 한페이지씩 이동
				motion = motion + 1;
				if(motion >= length) motion = Math.ceil(length) - 1;
				$('.'+$(this).closest('.tabs').attr('data-name')).attr('tab-motion', motion);
	
				tabMotion($(this).closest('.tabs').attr('data-name'), motion, tab_width, length, motion_style, tab_count, tab_case, tab_counted);
			}
		});
		$(document).on('click', '.tab-box .tab', function(){
				var w = $(document).outerWidth(),
					horizontal = $(this).closest('.tabs').attr('tab-horizontal');
				if(w < 767 && $(this).find('.tab-editor').hasClass('active')) {
					$(this).find('.tab-editor').removeClass('active');
			} else {
				var editor = $(this).index() + 1,
					order = $(this).attr('data-order');
					// num = $('.tab-editor.active.t'+order).outerHeight();
	
				$(this).siblings().removeClass('active');
				$(this).addClass('active');
	
				if(horizontal == 0) { // 세로형
					$(this).closest('.tab-box').find('.tab .tab-editor').removeClass('active');
					$(this).closest('.tab-box').find('.tab .tab-editor.tabs'+order).addClass('active');
				} else { // 가로형
					$(this).closest('.tab-width').siblings('.editor-box').children('.tab-editor').removeClass('active');
					$(this).closest('.tab-width').siblings('.editor-box').children('.tab-editor.tabs'+order).addClass('active');
				}
			}
		});

		$('.tab-wrapper .tab-box .tab').live({
			click: function() {
				$(this).removeClass('hover');
			},
			mouseover: function() {
				$('.tab-wrapper .tab-box .tab:not(.hide)').removeClass('hover');
				if(!$(this).hasClass('active'))	$(this).addClass('hover');
			},
			mouseout: function() {
				$('.tab-wrapper .tab-box .tab:not(.hide)').removeClass('hover');
			}
		});

		$('.userELallProducts .cl-gsort-list li').live({
			mouseover: function() {
				$(this).addClass('hover');
				$(this).siblings().removeClass('hover');
			},
			mouseout: function() {
				$('.userELallProducts .cl-gsort-list li').removeClass('hover');
			}
		});

		//calendar 블럭
		let currentDate = new Date();
		let currentEvent = null;
		let lastEventsList = null;
		let lastEventsWeekday = null;
		let calendarElsettings = new Map();
		let googleColor = new Map();
		const monthCache = new Map();
		const inflight    = new Map();

		//calendar textarea//
		const SEL = '.calendar-modal-body .modal-field.content textarea';
		function getMax() {
			const w = window.innerWidth || document.documentElement.clientWidth;
			if (w >= 1200) return 500;   // 1200px 이상
			if (w >= 768)  return 400;   // 1199~768px
			return 320;                  // 767px 이하
		}
		function fit($ta) {
			const el = $ta[0];
			const min = parseFloat(getComputedStyle(el).minHeight) || 120;
			const MAX = getMax();

			$ta.css('height', 'auto');

			const sh = el.scrollHeight; 
			const h  = Math.max(min, Math.min(sh, MAX));

			$ta.css({
				height: h + 'px',
				overflowY: sh > MAX ? 'auto' : 'hidden'
			});
		}
		function refitAll() {
			$(SEL).filter(':visible').each(function () {
				fit($(this));
			});
		}
		function debounce(fn, wait = 120) {
			let t; 
			return function () {
				clearTimeout(t);
				t = setTimeout(() => fn.apply(this, arguments), wait);
			};
		}
		let lastMax = getMax();
		$(window).on('resize.autogrow orientationchange.autogrow', debounce(function () {
			const curMax = getMax();
			if (curMax !== lastMax) {
				lastMax = curMax;
				refitAll();
			}
		}));
		$(document).on('input change', SEL, function () {
			fit($(this));
		});
		////////////////////////////////////////////////////////////////////////////////////

		$.cl_calendar = {
			active : '',
			events : [],
			instances : {},
			// currentDate : new Date(),
			init : function(sid, pid, yearMonth, c) { 
				if(typeof sid == 'undefined' || typeof pid == 'undefined') {
					alert('Undefined SID,PID');
					return false;
				}

				$(`[data-type="calendar"][data-id="${pid}"]`).removeClass('_calendar'); //_calendar가 html붙어버릴경우

				// pid 별로 관리되는 인스턴스 생성
				if(!$.cl_calendar.instances[pid]) {
					$.cl_calendar.instances[pid] = {
						currentDate: new Date(),
						events: []
					};
				}
				$.cl_calendar.instances[pid].config = c;

				var instance = $.cl_calendar.instances[pid];

				if(typeof yearMonth !== 'undefined' && yearMonth != '') {
					var parts = yearMonth.split('-');
					instance.currentDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
				}
				var data_type = ($('.userEL'+pid).attr('data-modoo-type')) ? $('.userEL'+pid).attr('data-modoo-type') : '';
				var y = instance.currentDate.getFullYear();
				var m = String(instance.currentDate.getMonth() + 1).padStart(2, '0');
				var ym = (yearMonth && yearMonth !== '') ? yearMonth : (y + '-' + m);

				if(data_type != '') {
					$.ajax({
						url: '/template/get_calendar',
						data: { sid: sid, pid: pid, yearMonth: ym, data_type: data_type },
						type: 'POST',
						dataType: 'json',
						success: function (data) {
							checkError(data);
							var inst = $.cl_calendar.instances[pid];

							var dataArr = Array.isArray(data) ? data : [];

							inst.events = dataArr;
							$.cl_calendar.draw(pid, data_type, c);

							// --- 모바일 이벤트 렌더링 (선택 월 기준) ---
							var $root = $('.element[data-id="' + pid + '"]');
							if ($root.find('.mobile-events').length === 0) {
								$root.find('.notice').before('<div class="mobile-events"></div>');
							}
							var $mobile = $root.find('.mobile-events').empty();

							var currentYear = inst.currentDate.getFullYear();
							var currentMonth = inst.currentDate.getMonth() + 1;

							var countThisMonth = 0;
							var eventMap = {};

							$.each(dataArr, function (i, v) {
								var d = new Date(v.s_date);
								var year = d.getFullYear();
								var month = d.getMonth() + 1;

								if (year === currentYear && month === currentMonth) {
									countThisMonth++;
									var dateKey = v.s_date; // 'YYYY-MM-DD'
									var time = (v.fulltime === 'Y') ? '종일' : (v.s_time + ' ~ ' + v.e_time);
									if (!eventMap[dateKey]) eventMap[dateKey] = [];
									eventMap[dateKey].push(
										'<div class="event-memo"><span class="event-time">' + time + '</span>' + (v.memo || '') + '</div>'
									);
								}
							});

							var html = '';
							if (countThisMonth === 0) {
								html += ''
								+ '<div class="event-date"></div>'
								+ '<div class="event-memo"><span class="event-time noschedule">이번달 일정이 없습니다.</span></div><br>';
							} else {
								var sortedDates = Object.keys(eventMap).sort();
								$.each(sortedDates, function (i, date) {
									html += '<div class="event-date">' + date_string(date) + '</div>';
									$.each(eventMap[date], function (j, memoHtml) { html += memoHtml; });
									html += '<br>';
								});
							}

							$mobile.append(html);
						}
					});
				} else {
					var elsettings = JSON.parse(c.elsettings);
					instance.readChmod = elsettings.read_chmod;
					// instance.canShowAll = calendarShow(elsettings);
					calendarElsettings.set(pid, calendarShow(elsettings));
					fetchMonth(pid, ym, data_type)
						.then(function(evts) {
							$.cl_calendar.instances[pid].events = evts || [];
							monthCache.set(ym, evts || []);
							$.cl_calendar.draw(pid, data_type, c);
						}).catch(function() {
							$.cl_calendar.draw(pid, data_type, c);
						});
				}

				
				
			},
			draw: function(pid, type, c) {
				if(type) {
					if (!$.cl_calendar.instances[pid]) {
						// console.error(`draw called but instance for pid=${pid} is not initialized yet`);
						return;
					}
					var instance = $.cl_calendar.instances[pid];
					const year = instance.currentDate.getFullYear();
					const month = instance.currentDate.getMonth();

					const firstDay = new Date(year, month, 1);
					const lastDay = new Date(year, month + 1, 0);
					const firstDayOfWeek = firstDay.getDay();
					const prevLastDay = new Date(year, month, 0).getDate();
					$('.userEL'+pid+' .days').empty();

					for (let i = firstDayOfWeek - 1; i >= 0; i--) {
						const day = prevLastDay - i;
						const curDate = new Date(year, month - 1, day);
						const dateString = formatDate(curDate);
						const dayElement = createDayElement(curDate, dateString, true, pid);
						$('.userEL'+pid+' .days').append(dayElement);
					}

					for (let i = 1; i <= lastDay.getDate(); i++) {
						const curDate = new Date(year, month, i);
						const dateString = formatDate(curDate);
						const dayElement = createDayElement(curDate, dateString, false, pid);
						$('.userEL'+pid+' .days').append(dayElement);
					}

					const totalCellsNeeded = Math.ceil((firstDayOfWeek + lastDay.getDate()) / 7) * 7;
					const nextMonthschedule = totalCellsNeeded - (firstDayOfWeek + lastDay.getDate());
					
					for (let i = 1; i <= nextMonthschedule; i++) {
						const curDate = new Date(year, month + 1, i);
						const dateString = formatDate(curDate);
						const dayElement = createDayElement(curDate, dateString, true, pid);
						$('.userEL'+pid+' .days').append(dayElement);
					}

					var data_case = $('.userEL'+pid).attr('data-case'); //calendar1 check
					if(data_case == 'calendar1') {
						$('.userEL'+pid+' .date_wrap').siblings('.date_bullet').remove();
						$('.userEL'+pid+' .date_wrap').remove();
						$('.userEL'+pid+' .controls').append('<div class="date_wrap"><a href="javascript:void(0)" class="date _selectedCalendar" data-type="yearMonth" data-val="'+(year+'.'+(month + 1))+'">'+(year+'.'+String(month + 1).padStart(2, "0"))+'</a></div>');
					}
				} else {
					initCalendar(pid, c);
				}
			},
			write: function(dateAttr, el) {
				selectedDate = dateAttr;
				openEventModal(dateAttr, el);
			},
			modify: function(dateAttr, el, pid) {
				if (!$.cl_calendar.instances[pid]) {
					// console.error(`Calendar instance for pid=${pid} is not initialized yet`);
					return;
				}
				selectedDate = dateAttr;
				openEventList(dateAttr, $.cl_calendar.instances[pid].events, el);
			},
			save: function(pid, el) {
				el = '.'+el+' ';
				const eventId = $(el+'#eventId').val();
				const eventSeq = $(el+'#eventSeq').val();
				const eventSid = $(el+'#eventSid').val();
				const eventFulltime = ($(el+'#eventFulltime').val() != '' && $(el+'#eventFulltime').val() == 'Y') ? 'Y' : 'N';
				const eventStartDate = $(el+'#eventStartDate').val();
				const eventStartTime = ($(el+'#eventFulltime').val() != '' && $(el+'#eventFulltime').val() == 'Y') ? '' : $(el+'#eventStartTime').val();
				const eventEndDate = $(el+'#eventEndDate').val();
				const eventEndTime = ($(el+'#eventFulltime').val() != '' && $(el+'#eventFulltime').val() == 'Y') ? '' : $(el+'#eventEndTime').val();
				const eventMemo = $(el+'#eventMemo').val();
				
				// 유효성 검사
				if (!eventStartDate || (eventFulltime != 'Y' && !eventStartTime) || !eventEndDate || (eventFulltime != 'Y' && !eventEndTime) || !eventMemo) {
					alert('필수 항목을 모두 입력해주세요.');
					return;
				}
				
				// 종료일시가 시작일시보다 늦은지 확인
				const startDateTime = new Date(`${eventStartDate}T${eventStartTime}`);
				const endDateTime = new Date(`${eventEndDate}T${eventEndTime}`);
				
				if (endDateTime <= startDateTime) {
					alert('종료 일시는 시작 일시보다 나중이어야 합니다.');
					return;
				}
				
				// 이벤트 객체 생성
				const eventData = {
					sid: b.SID,
					seq: (eventSeq) ? eventSeq : '',
					pid: pid,
					month: eventStartDate.substring(0, 7),
					sdate: eventStartDate,
					stime: eventStartTime,
					edate: eventEndDate,
					etime: eventEndTime,
					fulltime: eventFulltime,
					notice: '',
					memo: eventMemo,
					check: 1
				};

				if(eventData['sid'] == '' || eventData['sid'] == undefined) return false;
				
				var url = '/template/calendar';
				// if(eventSeq) {
				// 	url = '/template/modify_calendar';
				// } else {
				// 	url = '/template/calendar';
				// }

				var data_type = ($('.userEL'+pid).attr('data-modoo-type')) ? $('.userEL'+pid).attr('data-modoo-type') : '';
				$.ajax({
					url: url,
					data: { data: eventData },
					type: 'POST',
					dataType: 'json',
					success: function(data) {
						checkError(data);
						$.cl_calendar.instances[pid].events = data || [];
						$.cl_calendar.draw(pid, data_type);
					},
					error: function (xhr, status, error) {
						
					}
				});
				
				// 폼 초기화
				$(el+'#eventForm')[0].reset();
				$(el+'#eventId').val('');
				$(el+'.modal-schedule').fadeOut(300);
			}
		}

		// 날짜 셀 클릭 이벤트 (동적으로 생성된 요소에 대한 이벤트 처리)
		$(document).on('click', '.calendar .day_wrap', function() {
			// console.log(1212);
			var dateAttr = $(this).data('date'),
				isEvent = $(this).find('.event').length,
				el = '.' + $(this).closest('.calendar').attr('data-name'),
				pid = $(this).closest('.calendar').attr('data-id');

			var getYear = currentDate.getFullYear(),
				getMonth = String(currentDate.getMonth() + 1).padStart(2, "0"), // getMonth는 0~11이므로 +1
				yearMonth = getYear + '-' + getMonth;

			if(isEvent > 0) {
				var parts = dateAttr.split('-');
				var yearMonth = parts[0] + '-' + parts[1];
				$.cl_calendar.init(b.SID, pid, yearMonth);
				$.cl_calendar.modify(dateAttr, el, pid);
			}
		});

		$(document).on('click', '.calendar ._prev_month_btn', function () {
			var pid = $(this).closest('.calendar').attr('data-id');

			// 여기!
			var instance = $.cl_calendar.instances[pid];
			instance.currentDate.setMonth(instance.currentDate.getMonth() - 1);

			var getYear = instance.currentDate.getFullYear(),
				getMonth = String(instance.currentDate.getMonth() + 1).padStart(2, "0"),
				yearMonth = getYear + '-' + getMonth,
				ym = getYear + '.' + getMonth;

			$(this).siblings('.date_bullet').remove();
    		$(this).siblings('.date_wrap').remove();
    		$(this).parent('.controls').append('<div class="date_wrap"><a href="javascript:void(0)" class="date _selectedCalendar" data-type="yearMonth" data-val="'+ym+'">'+ym+'</a></div>');

			$.cl_calendar.init(b.SID, pid, yearMonth);
		});

		$(document).on('click', '.calendar ._next_month_btn', function () {
			var pid = $(this).closest('.calendar').attr('data-id');

			var instance = $.cl_calendar.instances[pid];
			instance.currentDate.setMonth(instance.currentDate.getMonth() + 1);

			var getYear = instance.currentDate.getFullYear(),
				getMonth = String(instance.currentDate.getMonth() + 1).padStart(2, "0"),
				yearMonth = getYear + '-' + getMonth,
				ym = getYear + '.' + getMonth;

			$(this).siblings('.date_bullet').remove();
    		$(this).siblings('.date_wrap').remove();
    		$(this).parent('.controls').append('<div class="date_wrap"><a href="javascript:void(0)" class="date _selectedCalendar" data-type="yearMonth" data-val="'+ym+'">'+ym+'</a></div>');

			$.cl_calendar.init(b.SID, pid, yearMonth);
		});

		$(document).on('click', '.calendar ._today_btn', function() {
			var pid = $(this).closest('.calendar').attr('data-id');
			var instance = $.cl_calendar.instances[pid];
			instance.currentDate = new Date();

			var ym = instance.currentDate.getFullYear() + '.' + String(instance.currentDate.getMonth() + 1).padStart(2, "0");
			$(this).parent('.calendar_btn_area').siblings('.date_bullet').remove();
			$(this).parent('.calendar_btn_area').siblings('.date_wrap').remove();
			$(this).closest('.controls').append('<div class="date_wrap"><a href="javascript:void(0)" class="date _selectedCalendar" data-type="yearMonth" data-val="'+ym+'">'+ym+'</a></div>');
			
			var yearMonth = instance.currentDate.getFullYear() + '-' + String(instance.currentDate.getMonth() + 1).padStart(2, "0");
			$.cl_calendar.init(b.SID, pid, yearMonth);
		});

		// 모달 닫기 버튼 클릭 이벤트
		$(document).on('click','.calendar #cancelBtn, .calendar .modal-close', function() {
			closeEventModal();
		});

		// 모달 외부 클릭 시 닫기
		$(document).on('click', '.calendar .modal-schedule', function(e) {
			if ($(e.target).hasClass('modal-schedule')) {
				closeEventModal();
			}
		});

		$(document).on('click','.calendar .date._selectedCalendar',function(){
			var el = '.userEL' + $(this).closest('.calendar').attr('data-id');

			// 현재 선택된 년월 추출
			var currentYM = $(this).attr('data-val');
			var parts = currentYM.split('.');
			var selectedYear = parts[0];
			var selectedMonth = parts[1].padStart(2, '0');

			// 이미 열려있다면 제거
			if($('.date_list_area._yearMonthList').length > 0){
				$('.date_list_area._yearMonthList').remove();
				return;
			}

			// 왼쪽 연도 리스트
			let currentYear = currentDate.getFullYear();
			let startYear = currentYear - 8;
			let endYear = currentYear + 8;

			let years = '';
			for(let year = startYear; year <= endYear; year++) {
				let isSelected = (year == selectedYear) ? ' selected' : '';
				years += `<div class="year_item${isSelected}" data-year="${year}">${year}</div>`;
			}

			let months = '';
			for(let month=1; month<=12; month++){
				let mm = month.toString().padStart(2, '0');
				let isSelected = (mm == selectedMonth) ? ' selected' : '';
				months += `<a href="#" class="month_item${isSelected}" data-month="${mm}" data-year="${selectedYear}">${mm}</a>`;
			}

			// HTML 동적 삽입
			let html = `
			<div class="mobile_back"><button class="mobile_close">✕</button></div>
			<div class="date_list_area _calendarList _yearMonthList">
				<div class="year_month_wrap">
					<div class="year_list">${years}</div>
					<div class="month_list">${months}</div>
				</div>
				<div class="calendar_confirm_area">
					<button type="button" class="btn_cancel">취소</button>
					<button type="button" class="btn_confirm">확인</button>
				</div>
			</div>`;

			$(this).after(html);

			// 연도 리스트 스크롤 중앙
			var selectedYearEl = $(el+' .year_item.selected')[0];
			if(selectedYearEl) {
				selectedYearEl.scrollIntoView({block: "center", behavior: "smooth"});
			}

			// 월 리스트 스크롤 중앙
			var selectedMonthEl = $(el+' .month_item.selected')[0];
			if(selectedMonthEl) {
				selectedMonthEl.scrollIntoView({block: "center", behavior: "smooth"});
			}

			// 연도 클릭하면 월 리스트 갱신
			$(el+' .year_item').on('click', function(){
				let selectedYear = $(this).data('year');
				$(el+' .year_item').removeClass('selected');
				$(this).addClass('selected');

				let monthsHtml = '';
				for(let month=1; month<=12; month++){
					let mm = month.toString().padStart(2, '0');
					monthsHtml += `<a href="#" class="month_item" data-month="${mm}" data-year="${selectedYear}">${mm}</a>`;
				}
				$(el+' .month_list').html(monthsHtml);

				// 월 클릭 다시 바인딩
				bindMonthClick();
			});

			function bindMonthClick(){
				$(el+' .month_item').on('click', function(e){
					e.preventDefault();
					$(el+' .month_item').removeClass('selected');
					$(this).addClass('selected');
					$(el+' .date._selectedCalendar').data('tempYear', $(this).data('year'));
					$(el+' .date._selectedCalendar').data('tempMonth', $(this).data('month'));
				});
			}
			bindMonthClick();

			// 취소
			$(el+' .btn_cancel, '+el+' .mobile_close').on('click', function(){
				$(el+' .mobile_back').remove();
				$(el+' .date_list_area._yearMonthList').remove();
			});

			// 확인
			$(el+' .btn_confirm').on('click', function(){
				let year = $(el+' .date._selectedCalendar').data('tempYear');
				let month = $(el+' .date._selectedCalendar').data('tempMonth');
				var pid = $(this).closest('.calendar').attr('data-id'),
					yearMonth = year + '-' + month;
				
				if(year && month){
					$(el+' .date._selectedCalendar').text(`${year}.${month}`).attr('data-val', `${year}-${month}`);
				}
				$(el+' .date_list_area._yearMonthList').remove();

				$.cl_calendar.init(b.SID, pid, yearMonth);
			});
		});

		// 날짜/시간선택 ampm
		$(document).off('click.clockToggle').on('click.clockToggle', '.calendar .calendarModal .timeselector .select:not(.ampm) .selector', function(e){
			e.preventDefault();
			e.stopPropagation();
			const $sel   = $(this).closest('.select');
			const $field = $sel.closest('.modal-field');

			// ★ 드롭 닫힘을 잠시 무력화하는 락
			$field.data('dropOpenLock', true);
			setTimeout(()=>{ $field.removeData('dropOpenLock'); }, 150);

			$sel.find('.drop').toggle();
			$sel.siblings('.select').children('.drop').hide();
		});
		$(document).on('click.clockCloseOnPick', '.calendar .calendarModal .timeselector .select .drop li', function (e) {
			e.stopPropagation();
			const $sel = $(this).closest('.select');
			setTimeout(() => { $sel.find('.drop').hide(); }, 0);
		});
		$(document).on('click.clockWidgetArea', '.calendar .bootstrap-datetimepicker-widget', function (e) {
			if ($(e.target).closest('.custom-clock .select').length === 0) {
				$(this).find('.custom-clock .select .drop').hide();
			}
		});
		$(document).on('click', '.calendar .calendarModal .timeselector .select.ampm .selector', function () {
			const $sel   = $(this);
			const $field = $sel.closest('.modal-field');
			const $input = $field.find('input.daytime');
			const dp     = getDp($field, $input);
			if (!dp) return;

			const m = dp.date() ? dp.date().clone() : moment();
			const curType  = ($sel.attr('data-value') || $sel.attr('data-type') || (m.hour() >= 12 ? 'pm' : 'am')).toLowerCase();
			const nextType = (curType === 'am') ? 'pm' : 'am';

			let H = m.hour();
			if (nextType === 'am') { if (H >= 12) H -= 12; } else { if (H < 12) H += 12; }
			m.hour(H).second(0);
			dp.date(m);

			$sel.text(($.lang?.[$field.closest('.calendar').hasClass('en')?'en':'ko']?.['sc.banner.'+nextType]) || nextType.toUpperCase())
				.attr({'data-value': nextType, 'data-type': nextType});

			$sel.closest('.custom-clock').find('.select .drop').hide();
		});
		$(document).on('click', '.calendar .calendarModal .timeselector .select.hour .drop li', function () {
			const $li    = $(this);
			const $field = $li.closest('.modal-field');
			const $input = $field.find('input.daytime');
			const dp     = getDp($field, $input);
			if (!dp) return;

			const m = dp.date() ? dp.date().clone() : moment();

			const $ampmSel = $li.closest('.timeselector').find('.select.ampm .selector');
			const ampm = ($ampmSel.attr('data-value') || $ampmSel.attr('data-type') || (m.hour() >= 12 ? 'pm' : 'am')).toLowerCase();

			const hourStr = $li.attr('data-value') || $li.text().trim();
			const h12     = parseInt(hourStr, 10) || 12;
			const h24     = (ampm === 'pm') ? (h12 % 12) + 12 : (h12 % 12);

			m.hour(h24).second(0);
			dp.date(m);

			const pad = (n)=> (n<10 ? '0'+n : ''+n);
			$li.closest('.select.hour').children('.selector').text(pad((h24 % 12) || 12))
				.attr('data-type', hourStr);

			$li.closest('.custom-clock').find('.select .drop').hide();
		});
		$(document).on('click', '.calendar .calendarModal .timeselector .select.minute .drop li', function () {
			const $li    = $(this);
			const $field = $li.closest('.modal-field');
			const $input = $field.find('input.daytime');
			const dp     = getDp($field, $input);
			if (!dp) return;

			const minStr = $li.attr('data-value') || $li.text().trim();
			let mm = parseInt(minStr, 10); if (isNaN(mm)) mm = 0;

			const m = dp.date() ? dp.date().clone() : moment();
			m.minute(Math.max(0, Math.min(59, mm))).second(0);
			dp.date(m);

			const pad = (n)=> (n<10 ? '0'+n : ''+n);
			$li.closest('.select.minute').children('.selector').text(pad(mm)).attr('data-type', pad(mm));

			// $li.closest('.custom-clock').find('.select .select .drop').hide();
			$li.closest('.custom-clock').find('.select .drop').hide();
		});


		/////// calendar2//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
		function calendarOverlayIn(pid) {
			$('.userEL'+pid).addClass('modal-open');
		}
		function calendarOverlayOut(pid) {
			$('.userEL'+pid).removeClass('modal-open');
		}
		function nowTime(){ return new Date(); }
		
		function readMomentFromField($field){
			const $input = $field.find('input.daytime');
			const dp = getDp($field, $input);
			if (dp && dp.date && dp.date()) return dp.date().clone();
			const raw = $input.attr('data-raw') || $input.val();
			return raw ? moment(parseToDate(raw)) : null;
		}

		/** End 필드의 커스텀 clock에서 Start보다 이전 시간들을 disabled 처리 */
		function applyEndTimeDisables($endField){
			const $overlay = $endField.closest('.calendar-modal-overlay');
			const $sField  = $overlay.find('.modal-field.sdate');
			const start    = readMomentFromField($sField);
			if (!start) return;                           // 시작이 없으면 제한 없음

			const $endInput = $endField.find('input.daytime');
			const dpEnd     = getDp($endField, $endInput);
			const end       = dpEnd && dpEnd.date ? dpEnd.date().clone() : null;

			// 1) minDate는 '날짜 단위'로, '변경될 때만' 세팅 (불필요한 리렌더 방지)
			if (dpEnd && typeof dpEnd.minDate === 'function') {
				const wantMin = start.clone().startOf('day');
				let curMin = null;
				try { curMin = dpEnd.minDate && dpEnd.minDate(); } catch(e){}
				if (!curMin || !moment.isMoment(curMin) || !curMin.isSame(wantMin, 'day')) {
				dpEnd.minDate(wantMin);
				}
			}

			const $clock = $endField.find('.custom-clock');
			if (!$clock.length) return;

			const ampmSel = ($clock.find('.select.ampm .selector').attr('data-type') || ((end && end.hour()>=12) ? 'pm' : 'am')).toLowerCase();
			const h12Sel  = parseInt($clock.find('.select.hour .selector').text(), 10) || 12;
			const mSel    = parseInt($clock.find('.select.minute .selector').text(), 10) || 0;
			const sameDay = end ? end.isSame(start, 'day') : true;
			const toH24   = (h12, ap) => (ap==='pm' ? (h12%12)+12 : (h12%12));

			// 2) equal-case 강제 리페인트는 '시간/분 드롭이 열려 있을 때만'
			//    (= 날짜(day) 셀 클릭 중엔 절대 실행하지 않음)
			const timeDropOpen = $endField.find('.custom-clock .select .drop:visible').length > 0;
			if (dpEnd && end && start && end.isSame(start) && timeDropOpen) {
				$endField.data('suppressDropAutoHide', true);
				if (typeof dpEnd.viewDate === 'function') dpEnd.viewDate(end.clone());
				dpEnd.date(end.clone().add(1,'ms'));
				dpEnd.date(end.clone());
				setTimeout(() => { $endField.removeData('suppressDropAutoHide'); }, 80);
			}

			// 1) AM/PM 드롭 항목
			$clock.find('.select.ampm .drop li').each(function(){
				const v = ($(this).attr('data-value')||'am').toLowerCase();
				const h24 = toH24(h12Sel, v);
				const cand = (end ? end.clone() : start.clone()).hour(h24).minute(mSel).second(0);
				const dis = sameDay && cand.isBefore(start);
				$(this).toggleClass('disabled', dis).attr('aria-disabled', dis ? 'true' : null);
			});

			// 2) 시간 드롭 항목
			$clock.find('.select.hour .drop li').each(function(){
				const h12 = parseInt($(this).attr('data-value') || $(this).text(), 10) || 12;
				const h24 = toH24(h12, ampmSel);
				const cand = (end ? end.clone() : start.clone()).hour(h24).minute(mSel).second(0);
				const dis = sameDay && cand.isBefore(start);
				$(this).toggleClass('disabled', dis).attr('aria-disabled', dis ? 'true' : null);
			});

			// 3) 분 드롭 항목
			$clock.find('.select.minute .drop li').each(function(){
				const mm  = parseInt($(this).attr('data-value') || $(this).text(), 10) || 0;
				const h24 = toH24(h12Sel, ampmSel);
				const cand = (end ? end.clone() : start.clone()).hour(h24).minute(mm).second(0);
				const dis = sameDay && cand.isBefore(start);
				$(this).toggleClass('disabled', dis).attr('aria-disabled', dis ? 'true' : null);
			});
		}

		function isAllDayByField($hostField){
			const $overlay = $hostField.closest('.calendar-modal-overlay');
			return $overlay.find('.all .all-day').is(':checked');
		}

		function ensureCustomClock($hostField, locale) {
			const $overlay = $hostField.closest('.calendar-modal-overlay');
			if (!$overlay.length || !$overlay.is(':visible')) return;

			const dp = getDp($hostField, $hostField.find('input.daytime'));

			let $widget = null;
			if (dp) {
				try {
				const w = (typeof dp.widget === 'function') ? dp.widget() : dp.widget;
				if (w) $widget = (w.jquery ? w : $(w));
				} catch (e) { /* no-op */ }
			}
			if (!$widget || !$widget.length) {
				$widget = $hostField.find('.bootstrap-datetimepicker-widget:visible').last();
				if (!$widget.length) $widget = $('.bootstrap-datetimepicker-widget:visible').last();
			}
			if (!$widget || !$widget.length || !$widget.is(':visible')) return;

			let $list = $widget.find('ul.list-unstyled').first();
			let $timeArea = $widget.find('li.timepicker, .timepicker').last();
			if (!$list.length && $timeArea.length) $list = $timeArea.closest('ul.list-unstyled');
			if (!$list.length) $list = $widget;

			// 이미 생성되어 있으면 종료
			if ($list.find('.custom-clock-li, .custom-clock').length) return;

			const allDay = isAllDayByField($hostField);

			// 위젯의 기본 timepicker DOM은 all-day면 숨겨둡니다
			if ($timeArea.length) $timeArea.remove();

			const cur = (dp && dp.date) ? dp.date() : moment();
			const H = cur.hour(), M = cur.minute();
			const LANG = locale;
			const amLabel  = ($.lang?.[LANG]?.['sc.banner.am']) || 'AM';
			const pmLabel  = ($.lang?.[LANG]?.['sc.banner.pm']) || 'PM';
			const ampmType = (H >= 12) ? 'pm' : 'am';
			const h12 = ((H % 12) || 12);
			const pad = (n)=> (n<10 ? '0'+n : ''+n);

			// 공통: 취소/저장 버튼 블럭 (시계 유무 상관없이 필요)
			const buttonsHtml = `
				<tr>
				<td class="btnbox">
					<div class="calendar-period-btn">
					<span class="calendar-period-close">${($.lang?.[LANG]?.['config.cancel']) || 'Cancel'}</span>
					</div>
					<div class="calendar-period-btn">
					<span class="calendar-period-save">${($.lang?.[LANG]?.['config.save']) || 'Save'}</span>
					</div>
				</td>
				</tr>`;

			let bodyHtml = '';
			if (!allDay) {
				// ── 시계 + 버튼 (기존과 동일)
				let lisHour = ''; for (let i=1;i<=12;i++) lisHour += `<li data-value="${pad(i)}">${pad(i)}</li>`;
				let lisMin  = ''; for (let j=0;j<=59;j++) lisMin  += `<li data-value="${pad(j)}">${pad(j)}</li>`;
				bodyHtml = `
				<tr class="timeselector">
					<td class="btnbox">
					<div>
						<ul class="select ampm">
						<li class="selector" data-type="${ampmType}">${ampmType==='pm'?pmLabel:amLabel}</li>
						<ul class="drop"><li data-value="am">${amLabel}</li><li data-value="pm">${pmLabel}</li></ul>
						</ul>
						<ul class="select hour">
						<li class="selector">${pad(h12)}</li>
						<ul class="drop">${lisHour}</ul>
						</ul>
						<ul class="separator"> : </ul>
						<ul class="select minute">
						<li class="selector">${pad(M)}</li>
						<ul class="drop">${lisMin}</ul>
						</ul>
					</div>
					</td>
				</tr>
				${buttonsHtml}`;
			} else {
				// ── 버튼만 (달력 + 버튼)
				bodyHtml = buttonsHtml;
			}

			const clockLi = $(`
				<li class="custom-clock-li">
				<div class="custom-clock ${allDay ? 'clock-compact' : 'clock-full'}">
					<table class="table-condensed">
					${bodyHtml}
					</table>
				</div>
				</li>`);

			const $timeLi = $list.find('li.timepicker, .timepicker').last();
			if ($timeLi.length) $timeLi.after(clockLi); else $list.append(clockLi);

			const $clock = clockLi.find('.custom-clock');

			// 버튼 동작
			$clock.off('click.clockBtns')
			.on('click.clockBtns', '.calendar-period-save', function () {
				const $hostField = $(this).closest('.modal-field');
				const $input     = $hostField.find('input.daytime');
				const $overlay   = $hostField.closest('.calendar-modal-overlay');
				const locale     = $overlay.closest('.calendar').hasClass('en') ? 'en' : 'ko';
				const dpStart    = getDp($hostField, $input);
				const isAllDay   = isAllDayByField($hostField);

				if (dpStart && dpStart.date()) {
				$hostField.data('commitFlag', true);

				// 저장 시 표시/데이터 형식 분기
				let m = dpStart.date().clone();
				if (isAllDay) m = m.startOf('day'); // 날짜만 의미

				// start 저장 로직 유지 + end 보정
				if ($hostField.hasClass('sdate')) {
					const $endField = $overlay.find('.modal-field.edate');
					const $endInput = $endField.find('input.daytime');
					const dpEnd     = getDp($endField, $endInput);

					// end 값 읽기
					let end = dpEnd && dpEnd.date() ? dpEnd.date().clone() : null;
					if (!end) {
						const rawEnd = $endInput.attr('data-raw') || $endInput.val();
						if (rawEnd) end = moment(parseToDate(rawEnd));
					}

					// start > end이면 end 자동 보정 (all-day면 같은 날짜, 시간은 의미 없음)
					if (!end || m.isAfter(end)) {
						// const newEnd = isAllDay ? m.clone() : m.clone().add(1, 'hours');
						const newEnd = isAllDay ? m.clone() : m.clone();
						if (dpEnd && typeof dpEnd.date === 'function') dpEnd.date(newEnd.clone());

						const rawStrEnd   = isAllDay ? newEnd.format('YYYY-MM-DD') : newEnd.format('YYYY-MM-DD HH:mm');
						const dispEndHTML = formatDateLocalized(rawStrEnd, locale, 1);
						const dispEndTEXT = formatDateLocalized(rawStrEnd, locale);

						$endInput.attr('data-raw', rawStrEnd).val(dispEndTEXT).removeClass('empty');

						const $endView = $endField.find('.daytime-html');
						if ($endView.length) {
							$endView.attr('data-raw', rawStrEnd).html(dispEndHTML);
						}

						$endField.data('commitFlag', true);
					}
				} else if ($hostField.hasClass('edate')) {
					const $startField = $overlay.find('.modal-field.sdate');
					const $startInput = $startField.find('input.daytime');
					const dpStartInstance = getDp($startField, $startInput);   // sdate
					const $endField = $overlay.find('.modal-field.edate');
					const $endInput = $endField.find('input.daytime');
					const dpEnd = dpStart; // hostField=edate

					// 1) 시작(moment) 읽기
					let start = dpStartInstance && dpStartInstance.date() ? dpStartInstance.date().clone() : null;
					if (!start) {
						const rawStart = $startInput.attr('data-raw') || $startInput.val();
						if (rawStart) start = moment(parseToDate(rawStart));
					}

					// 2) end 후보를 "커스텀 시계 선택값"으로 직접 조립
					const isAllDay = isAllDayByField($hostField);
					const gran = isAllDay ? 'day' : 'minute';
					const norm = d => d ? d.clone().seconds(0).milliseconds(0) : null;

					let endCandidate;
					if (isAllDay) {
						// 종일은 날짜만 비교하면 되므로, dp의 날짜(또는 start)로 조립
						endCandidate = (dpEnd && dpEnd.date ? dpEnd.date().clone() : (start || moment())).startOf('day');
					} else {
						// 커스텀 시계에서 AM/PM, 시, 분 읽기
						const $clock   = $hostField.find('.custom-clock');
						const ap       = ($clock.find('.select.ampm .selector').attr('data-type') || 'am').toLowerCase();
						const h12Str   = $clock.find('.select.hour .selector').text().trim() || '12';
						const minStr   = $clock.find('.select.minute .selector').text().trim() || '00';
						const toH24    = (h12, ap) => ap==='pm' ? (h12%12)+12 : (h12%12);
						const h24      = toH24(parseInt(h12Str,10)||12, ap);
						const mm       = Math.max(0, Math.min(59, parseInt(minStr,10)||0));

						// 같은 "날짜" 위에 시간만 덮어쓰기 (dpEnd가 있으면 그 날짜 사용, 없으면 start 날짜 사용)
						const base = (dpEnd && dpEnd.date ? dpEnd.date().clone() : (start || moment()));
						endCandidate = base.clone().hours(h24).minutes(mm).seconds(0).milliseconds(0);
					}

					const startNorm    = norm(start);
					const endNorm      = norm(endCandidate);

					// 3) 저장 시점 보정: end < start면 end = start
					const correctedEnd = (startNorm && endNorm && endNorm.isBefore(startNorm, gran))
						? startNorm.clone()
						: endNorm.clone();

					// 4) 위젯/뷰 갱신은 correctedEnd 기준
					if (dpEnd && typeof dpEnd.date === 'function') {
						$hostField.data('suppressHide', true);
						if (typeof dpEnd.minDate === 'function') dpEnd.minDate(startNorm ? startNorm.clone().startOf('day') : false);
						if (typeof dpEnd.viewDate === 'function') dpEnd.viewDate(correctedEnd.clone());
						dpEnd.date(correctedEnd.clone()); // (필요시 1ms 흔들기 추가 가능)
						setTimeout(() => { $hostField.removeData('suppressHide'); }, 0);
					}

					// 5) 표기/저장도 correctedEnd만 사용
					const rawStrEnd   = isAllDay ? correctedEnd.format('YYYY-MM-DD')
												: correctedEnd.format('YYYY-MM-DD HH:mm');
					const dispEndHTML = formatDateLocalized(rawStrEnd, locale, 1);
					const dispEndTEXT = formatDateLocalized(rawStrEnd, locale);

					$endInput.attr('data-raw', rawStrEnd).val(dispEndTEXT).removeClass('empty');
					const $endView = $hostField.find('.daytime-html');
					if ($endView.length) $endView.attr('data-raw', rawStrEnd).html(dispEndHTML);

					try { applyEndTimeDisables($hostField); } catch(e){}
					try { if (typeof paintActiveDay === 'function') paintActiveDay($hostField, correctedEnd.clone()); } catch(e){}

					$hostField.data('commitFlag', true);
				}

				// 현재 열려있는 이 피커 닫기
				if (dpStart && dpStart.hide) dpStart.hide();
				}
			})
			.on('click.clockBtns', '.calendar-period-close', function () {
				const $hostField = $(this).closest('.modal-field');
				$hostField.data('commitFlag', false);
				const dp = getDp($hostField, $hostField.find('input.daytime'));
				dp && dp.hide && dp.hide();
			});
		}

		function closeOtherPickers($overlay, $currentField){
			$overlay.find('.modal-field').each(function(){
				if (this === $currentField[0]) return;
				const dp = $(this).data('DateTimePicker');
				if (dp && typeof dp.hide === 'function') dp.hide();
			});
			$overlay.find('.custom-clock .select .drop').hide();
		}

		function getDp($field, $input){
			return $field.data('DateTimePicker') || $input.data('DateTimePicker');
		}

		$(document).on('click', '.calendar .modal-field .daytime', function(e) {
			e.stopPropagation();
			const $input   = $(this);
			const $field   = $input.closest('.modal-field');
			const $overlay = $input.closest('.calendar-modal-overlay');
			const $cal     = $input.closest('.calendar');
			const locale   = $cal.hasClass('en') ? 'en' : 'ko';
			const lang     = locale;

			closeOtherPickers($overlay, $field);

			var allDay = $field.siblings('.all').find('.all-day').is(':checked');
			const periodOptions = {
				format: allDay ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm',
				dayViewHeaderFormat: 'YYYY. MM',
				minDate: false,
				disabledDates: false,
				useCurrent: false,
				focusOnShow: false,
				keepOpen: true,
				debug: true,
				allowInputToggle: true,
				sideBySide: false,
				locale: lang,
				ignoreReadonly: true,
				widgetParent: $field,
				widgetPositioning: { horizontal: 'auto', vertical: 'bottom' }
			};

			let dp = $field.data('DateTimePicker');
			if (dp) {
				if (typeof dp.show === 'function') dp.show();
				else { try { $field.datetimepicker('show'); } catch(e){} }
				ensureCustomClock($field, locale);
				return;
			}

			if (typeof $field.datetimepicker !== 'function') {
				console.error('bootstrap-datetimepicker가 로드되지 않았습니다.');
				return;
			}

			$field.datetimepicker(periodOptions)
				.on('dp.show', function(){
					if (!$('.calendar-dp-overlay').length) {
						$('<div class="calendar-dp-overlay"></div>').appendTo('.calendar-modal-body');
					}

					closeOtherPickers($overlay, $field);

					const dp   = $field.data('DateTimePicker');
					const raw  = $input.attr('data-raw');
					const origDisplay = $input.val();
					const origRaw     = raw || '';
					const base        = raw ? moment(parseToDate(raw)) : (dp && dp.date() ? dp.date().clone() : moment(nowTime()));

					$field.data('origDisplay', origDisplay);
					$field.data('origRaw',     origRaw);
					$field.data('origDate',    base.clone());
					$field.data('commitFlag',  false);

					if (dp && (!dp.date() || !dp.date().isSame(base))) dp.date(base.clone());

					setTimeout(() => {
						ensureCustomClock($field, locale);
						if ($field.hasClass('edate')) applyEndTimeDisables($field); 
					}, 0);
				})

				.on('dp.change', function(){
					const $field = $(this);
					const locale = $field.closest('.calendar').hasClass('en') ? 'en' : 'ko';

					setTimeout(() => {
						ensureCustomClock($field, locale);
						if ($field.hasClass('edate')) applyEndTimeDisables($field);

						// ★ 프로그램적 변경(equals 리페인트) or 드롭 방금 열림 → 닫기 스킵
						if ($field.data('suppressDropAutoHide') || $field.data('dropOpenLock')) return;

						// 평소에는 닫기
						$field.find('.custom-clock .select .drop').hide();
					}, 0);
				})

				.on('dp.hide', function(){
					const $field    = $(this);
					const $input    = $field.find('input.daytime');
					const $view     = $field.find('.daytime-html'); // 표시용 span
					const dp        = $field.data('DateTimePicker');
					const committed = !!$field.data('commitFlag');
					const origDate  = $field.data('origDate');
					const origDisp  = $field.data('origDisplay');
					const origRaw   = $field.data('origRaw');

					const localeCur = $field.closest('.calendar').hasClass('en') ? 'en' : 'ko';

					$('.calendar-dp-overlay').remove();

					if (!committed) {
						if (dp && origDate) dp.date(origDate.clone());

						const isAllDayNow = isAllDayByField($field);
						const rollbackIso = origRaw || (origDate ? (isAllDayNow ? origDate.format('YYYY-MM-DD') : origDate.format('YYYY-MM-DD HH:mm')) : null);

						if (rollbackIso) {
							// ⬇⬇ 여기: HTML/텍스트를 함수의 3번째 인자로 직접 분기
							const dispHTML = formatDateLocalized(rollbackIso, localeCur, 1);   // span용(HTML)
							const dispTEXT = formatDateLocalized(rollbackIso, localeCur);  // input용(텍스트)

							$input.attr('data-raw', rollbackIso).val(dispTEXT).removeClass('empty');
							if ($view.length) $view.attr('data-raw', rollbackIso).html(dispHTML);

						} else {
							if (typeof origDisp !== 'undefined') $input.val(origDisp);
							if (typeof origRaw  !== 'undefined') $input.attr('data-raw', origRaw);

							if ($view.length) {
								if (typeof origRaw !== 'undefined') {
									// ⬇⬇ 여기: 표시용은 HTML로
									const dispHTML0 = formatDateLocalized(origRaw, localeCur, 1);
									$view.attr('data-raw', origRaw).html(dispHTML0);
								} else if (typeof origDisp !== 'undefined') {
									$view.text(origDisp);
								} else {
									$view.text('');
								}
							}
						}
					} else {
						const m = dp && dp.date() ? dp.date().clone() : null;
						if (m) {
							const isAllDayNow = isAllDayByField($field);
							const iso      = isAllDayNow ? m.format('YYYY-MM-DD') : m.format('YYYY-MM-DD HH:mm');
							const dispHTML = formatDateLocalized(iso, localeCur, 1);   // span용(HTML)
							const dispTEXT = formatDateLocalized(iso, localeCur);  // input용(텍스트)

							$input.attr('data-raw', iso).val(dispTEXT).removeClass('empty');
							if ($view.length) $view.attr('data-raw', iso).html(dispHTML);
						}
					}

					$field.removeData('origDisplay')
							.removeData('origRaw')
							.removeData('origDate')
							.removeData('commitFlag');

					$field.find('.custom-clock .select .drop').hide();
			});

			const inst = $field.data('DateTimePicker');
			if (inst && typeof inst.show === 'function') inst.show();
			else { try { $field.datetimepicker('show'); } catch(e){} }
		});

		$(document).on('click', '.calendar .col-box', function(e) {
			var isOpen = $(this).closest('.cfull-box').hasClass('open');
			if(isOpen) {
				$(this).closest('.cfull-box').removeClass('open');
			} else {
				$(this).closest('.cfull-box').addClass('open');
			}
		});

		$(document).on('click', '.calendar .scheduleColor', function() {
			var colorpick = $(this).attr('data-color');
			$(this).closest('.ccol-box').siblings('.col-box').find('.scheduleColorPicker').css('background-color', colorpick).attr('data-color', colorpick);
			$(this).closest('.cfull-box').removeClass('open');
		});

		$(document).on('click', function(e) {
			if (!$(e.target).closest('.col-box').length) {
				$('.cfull-box').removeClass('open');
			}
		});

		// 닫기 버튼
		$(document).on('click', '.calendar .modal-close', function(){
			var pid = $(this).closest('.calendar').attr('data-id');
			$(this).closest(".calendar-modal-overlay").fadeOut(200, function(){
				$(this).remove();
			});
			calendarOverlayOut(pid);
		});

		$(document).on('click', '.calendar .all-day', function(e) {
			e.stopPropagation();
			var checked = ($(this).is(':checked')) ? true : false,
				$overlay = $(this).closest('.calendar-modal-overlay'),
				locale = ($(this).closest('.calendar').hasClass('en')) ? 'en' : 'ko',
				sdate1 = $overlay.find('.sdate .start').val(),
				sdate2 = $overlay.find('.sdate .start').attr('data-raw'),
				edate1 = $overlay.find('.edate .end').val(),
				edate2 = $overlay.find('.edate .end').attr('data-raw'),
				sdate1_only = sdate1 ? (sdate1.split(' ')[0] + ' ' + sdate1.split(' ')[1]) : '',
				sdate2_only = sdate2 ? sdate2.split(' ')[0] : '',
				edate1_only = edate1 ? (edate1.split(' ')[0] + ' ' + edate1.split(' ')[1]) : '',
				edate2_only = edate2 ? edate2.split(' ')[0] : '',
				time_lang_start = (locale == 'en') ? ' 12:00 PM' : ' 오후 12:00';
				time_lang_end = (locale == 'en') ? ' 1:00 PM' : ' 오후 1:00';

			// 1) 표시 문자열/원시값 동기화 (기존 로직 유지)
			if(checked) {
				$overlay.find('.sdate .start').val(sdate1_only);
				$overlay.find('.sdate .start').attr('data-raw', sdate2_only);
				$overlay.find('.edate .end').val(edate1_only);
				$overlay.find('.edate .end').attr('data-raw', edate2_only);
				$overlay.find('.stimepicker .tt').remove();
        		$overlay.find('.etimepicker .tt').remove();
			} else {
				$overlay.find('.sdate .start').val(sdate1_only + time_lang_start);
				$overlay.find('.sdate .start').attr('data-raw', sdate2_only + ' 12:00');
				$overlay.find('.edate .end').val(edate1_only + time_lang_end);
				$overlay.find('.edate .end').attr('data-raw', edate2_only + ' 13:00');
				$overlay.find('.stimepicker').append('<span class="tt">' + time_lang_start + '</span>');
				$overlay.find('.etimepicker').append('<span class="tt">' + time_lang_end + '</span>');
			}

			$overlay.find('.modal-field.sdate, .modal-field.edate').each(function(){
				const $field = $(this);
				const $input = $field.find('input.daytime');
				const dp     = getDp($field, $input);

				if (!dp) return;

				// 위젯 얻기
				let $widget = null;
				try {
				const w = (typeof dp.widget === 'function') ? dp.widget() : dp.widget;
				if (w) $widget = (w.jquery ? w : $(w));
				} catch (err) {}

				// 현재 위젯이 화면에 떠 있을 때만 ensureCustomClock으로 시간영역 표시/숨김 반영
				if ($widget && $widget.length && $widget.is(':visible')) {
					ensureCustomClock($field, locale);
				}
			});
		});

		$(document).on('click', '.calendar .schedule_list .del, .calendar .modal-delete', function() {
			var mode = $(this).hasClass('modal-delete'),
        		locale = ($(this).closest('.calendar').hasClass('en')) ? 'en' : 'ko';
				
			if (confirm($.lang[locale]['config.calendar.delete'])) {
				if(mode) {
					var sid = b.SID,
						pid = $(this).closest('.calendar').attr('data-id'),
						seq = $(this).closest('.calendar-modal-container').find('.calendar-modal-body').find('.seq').val(),
						yearMonth = $(this).closest('.calendar-modal-overlay').find('.calendar-modal-container.view .calendar-modal-body .sdate .start').attr('data-raw').substring(0, 7);
				} else {
					var sid = $(this).siblings('.sid').val(),
						seq = $(this).siblings('.seq').val(),
						pid = $(this).siblings('.pid').val(),
						yearMonth = $('.schedule_list .sdate').val().substring(0, 7);
				}
				var data_type = ($('.userEL'+pid).attr('data-modoo-type')) ? $('.userEL'+pid).attr('data-modoo-type') : '';

				$.ajax({
					url: '/template/delete_calendar',
					data: { sid: sid, pid: pid, seq: seq, yearMonth: yearMonth },
					type: 'POST',
					dataType: 'json',
					success: function(data) {
						checkError(data);
						const instance = $.cl_calendar.instances[pid];
						// instance.events = data || [];
						if (mode) {
							$(".calendar-modal-overlay").fadeOut(300);
						} else {
							$('.modal-overlay-modify').fadeOut(300);
						}

						if (data_type !== '') {
							$.cl_calendar.init(b.SID, pid, yearMonth);
						} else {
							// ✅ 핵심: 수정 영향권(전/당/다음달)만 캐시 무효화
							invalidateAround(pid, yearMonth);

							//서버가 돌려준 최신 data(3개월치)를 즉시 캐시에 병합
							upsertMonthCacheFromServer(pid, data);

							// ✅ 동적 events 소스를 유지한 채로 최신 데이터 다시 요청
							if (instance && instance.calendar) {
								const v = instance.calendar.view;
								const needKeys = monthsInRange(v.currentStart, v.currentEnd);
								const pidMap = monthCache.get(pid) || new Map();
								const missing = needKeys.filter(k => !pidMap.has(k));
								const dt = ($('.userEL'+pid).attr('data-modoo-type')) || '';
								const after = () => instance.calendar.refetchEvents();

								if (missing.length) {
									Promise.all(missing.map(k => fetchMonth(pid, k, dt))).finally(after);
								} else {
									after();
								}
							} else {
								initCalendar(pid);
							}
						}
						calendarOverlayOut(pid);
					}
				});
			}
		});

		$(document).on('click', '.calendar .go-modify', function() {
			var pid = $(this).closest('.calendar-modal-container').find('.pid').val();
			if(currentEvent) showCalendarModalEdit(pid, 1, currentDate, currentEvent);
			else console.log('선택된 이벤트 없음');
		});

		// 저장 버튼
		let isSaving = false;
		$(document).on('click', '.calendar .modal-save, .calendar .modal-modify', function(e) {
			e.preventDefault();
			e.stopImmediatePropagation();

			if (isSaving) return false;

			const locale = ($(this).closest('.calendar').hasClass('en')) ? 'en' : 'ko';
			const $btn = $(this);
			const $overlay = $btn.closest('.calendar-modal-overlay');

			if ($overlay.data('saving') === true) return false;

			$overlay.data('saving', true);
			const $buttons = $overlay.find('.modal-save, .modal-modify').prop('disabled', true).addClass('is-disabled');

			var mode = $btn.hasClass('modal-modify'),
				pid = $btn.closest('.calendar').attr('data-id'),
				data_type = ($('.userEL'+pid).attr('data-modoo-type')) ? $('.userEL'+pid).attr('data-modoo-type') : '';

			var title = $btn.closest('.calendar-modal-container').find('.modal-title .ctitle').val(),
                color = $btn.closest('.calendar-modal-container').find('.scheduleColorPicker').attr('data-color'),
				seq = $btn.parent().siblings('.calendar-modal-body').find('.seq').val(),
				sdate = $btn.parent().siblings('.calendar-modal-body').find('.sdate .start').attr('data-raw'),
        		edate = $btn.parent().siblings('.calendar-modal-body').find('.edate .end').attr('data-raw'),
				fulltime = ($btn.parent().siblings('.calendar-modal-body').find('.all .all-day').prop('checked')) ? 'Y' : 'N',
				content = $btn.parent().siblings('.calendar-modal-body').find('.content textarea').val(),
				pass = $btn.parent().siblings('.calendar-modal-body').find('.pass').val();

			if (!title) {
				alert($.lang[locale]['config.calendar.enter-title']);
				$overlay.data('saving', false);
        		$buttons.prop('disabled', false).removeClass('is-disabled');
				return false;
			}
			if (pass == 'N') {
				alert($.lang[locale]['config.calendar.enter-date']);
				$overlay.data('saving', false);
        		$buttons.prop('disabled', false).removeClass('is-disabled');
				return false;
			}

			var timeRegex = /\s\d{1,2}:\d{2}$/; 
			if (fulltime === 'N' && (!timeRegex.test(sdate) || !timeRegex.test(edate))) {
				alert($.lang[locale]['config.calendar.enter-time']);
				$overlay.data('saving', false);
        		$buttons.prop('disabled', false).removeClass('is-disabled');
				return false;
			}

			isSaving = true;
			$buttons.prop('disabled', true).addClass('is-disabled');

			$(".calendar-modal-overlay").fadeOut(200, function() { $(this).remove(); });
			calendarOverlayOut(pid);

			const eventData = {
				sid: b.SID,
				seq: seq,
				pid: pid,
				month: sdate.substring(0, 7),
				sdate: sdate,
				stime: (sdate.split(' ')[1]) ? sdate.split(' ')[1] : '00:00',
				edate: edate,
				etime: (edate.split(' ')[1]) ? edate.split(' ')[1] : '00:00',
				fulltime: fulltime,
				memo: content,
				title: title,
				color: color,
				check: 2
			};

			$.ajax({
				url: '/template/calendar',
				data: { data: eventData, mode: mode, yearMonth: eventData['month'], data_type : data_type },
				type: 'POST',
				dataType: 'json',
				success: function(data) {
					checkError(data);
					const instance = $.cl_calendar.instances[pid];
					instance.events = data || [];

					if (data_type != '') {
						$.cl_calendar.init(b.SID, pid, sdate.substring(0, 7));
					} else {
						// ✅ 핵심: 수정 영향권(전/당/다음달)만 캐시 무효화
						invalidateAround(pid, sdate.substring(0, 7));

						// 서버가 돌려준 최신 data(3개월치)를 즉시 캐시에 병합
						upsertMonthCacheFromServer(pid, data);

						// ✅ 동적 events 소스를 유지한 채로 최신 데이터 다시 요청
						if (instance && instance.calendar) {
							const v = instance.calendar.view;
							const needKeys = monthsInRange(v.currentStart, v.currentEnd);
							const pidMap = monthCache.get(pid) || new Map();
							const missing = needKeys.filter(k => !pidMap.has(k));
							const dt = ($('.userEL'+pid).attr('data-modoo-type')) || '';
							if (missing.length) {
								Promise.all(missing.map(k => fetchMonth(pid, k, dt)))
								.finally(() => instance.calendar.refetchEvents());
							} else {
								instance.calendar.refetchEvents();
							}
						} else {
							initCalendar(pid);
						}
						isSaving = false;
						$buttons.prop('disabled', false).removeClass('is-disabled');
					}

					$(".calendar-modal-overlay").fadeOut(200, function() { $(this).remove(); });
					calendarOverlayOut(pid);
				},
				error: function(xhr, status, error) {
					console.error("이벤트 저장 실패:", error);
				}
			});
		});

		function openEventModal(dateString) {
			selectedDate = dateString;
			
			// 폼 초기화
			$('#eventForm')[0].reset();
			$('#eventId').val('');
			$('#eventStartDate').val(dateString);
			$('#eventEndDate').val(dateString);
			
			// 종료일은 시작일 이후만 선택 가능하도록 설정
			$('#eventEndDate').attr('min', dateString);
			
			// 모달 표시
			$('#eventModal').fadeIn(300);
		}

		function htmlEscape(str) {
			return String(str)
				.replace(/&/g, "&amp;")
				.replace(/</g, "&lt;")
				.replace(/>/g, "&gt;")
				.replace(/"/g, "&quot;")
				.replace(/'/g, "&#39;");
		}

		// 모달 열기(값이 있을때)
		function openEventList(dateString, eventData, el) {
			var dayOfWeek = getDayOfWeek(dateString);

			var match = [];
			for(var i=0; i < eventData.length; i++) {
				if(dateString == eventData[i].s_date) {
					match.push(eventData[i]);
				}
			}
			
			var html = '',
			itemCount = 0;
			html += '\
				<div class="modal-container">\
					<div class="modal-header">\
						<div class="modal-title">'+ dateString +'&nbsp;&nbsp;&nbsp;'+ dayOfWeek +'</div>\
						<button class="modal-close">&times;</button>\
					</div>\
					<hr>\
					<div class="modal-body">\
						<ul class="scd_list">\
					';
			if(match.length == 1) {
				var stime = match[0].s_time.substring(0,5),
					etime = match[0].e_time.substring(0,5),
					fulltime = (match[0].fulltime == 'N') ? stime +' ~ '+ etime : '';
				html += '<li data-index="" data-seq="" data-pid="" class="schedule_list _schedule_list">\
							<div class="info">\
								<span class="datetime">'+ dateString +'('+ dayOfWeek +') '+ fulltime +'</span>\
								<input type="hidden" name="sid" class="sid" value="'+ match[0].sid +'">\
								<input type="hidden" name="seq" class="seq" value="'+ match[0].seq +'">\
								<input type="hidden" name="pid" class="pid" value="'+ match[0].pid +'">\
								<input type="hidden" name="sdate" class="sdate" value="'+ match[0].s_date +'">\
								<input type="hidden" name="stime" class="stime" value="'+ match[0].s_time +'">\
								<input type="hidden" name="edate" class="edate" value="'+ match[0].e_date +'">\
								<input type="hidden" name="etime" class="etime" value="'+ match[0].e_time +'">\
								<input type="hidden" name="memo" class="memo" value="'+ htmlEscape(match[0].memo) +'">\
								<input type="hidden" name="fulltime" class="fulltime" value="'+ match[0].fulltime +'">\
							</div>\
							<p class="txt">'+ htmlEscape(match[0].memo) +'</p>\
						</li>';
				itemCount = 1;
			} else if(match.length > 1) {
				for(var j=0; j < match.length; j++) {
					var stime = match[j].s_time.substring(0,5),
						etime = match[j].e_time.substring(0,5),
						fulltime = (match[j].fulltime == 'N') ? stime +' ~ '+ etime : '';
					html += '<li data-index="" data-seq="" data-pid="" class="schedule_list _schedule_list">\
							<div class="info">\
								<span class="datetime">'+ dateString +'('+ dayOfWeek +') '+ fulltime +'</span>\
								<input type="hidden" name="sid" class="sid" value="'+ match[j].sid +'">\
								<input type="hidden" name="seq" class="seq" value="'+ match[j].seq +'">\
								<input type="hidden" name="pid" class="pid" value="'+ match[j].pid +'">\
								<input type="hidden" name="sdate" class="sdate" value="'+ match[j].s_date +'">\
								<input type="hidden" name="stime" class="stime" value="'+ match[j].s_time +'">\
								<input type="hidden" name="edate" class="edate" value="'+ match[j].e_date +'">\
								<input type="hidden" name="etime" class="etime" value="'+ match[j].e_time +'">\
								<input type="hidden" name="memo" class="memo" value="'+ htmlEscape(match[j].memo) +'">\
								<input type="hidden" name="fulltime" class="fulltime" value="'+ match[j].fulltime +'">\
							</div>\
							<p class="txt">'+ htmlEscape(match[j].memo) +'</p>\
						</li>';
					itemCount++;
				}
			}
			html += '</ul></div>\
				</div>\
			';
			if (itemCount <= 1) {
				$(el + ' #eventModalModify').addClass('few-items');
			} else if (itemCount <= 3) {
				$(el + ' #eventModalModify').addClass('mid-items');
			} else {
				$(el + ' #eventModalModify').addClass('many-items');
			}
			$(el+' #eventModalModify').empty();
			$(el+' #eventModalModify').html(html);
			$(el+' #eventModalModify').fadeIn(300);
		}

		// 모달 닫기 함수
		function closeEventModal() {
			$('.modal-schedule').fadeOut(300);
			selectedDate = null;
			currentEventId = null;
		}

		function formatDate(date) {
			const year = date.getFullYear();
			const month = String(date.getMonth() + 1).padStart(2, '0');
			const day = String(date.getDate()).padStart(2, '0');
			return `${year}-${month}-${day}`;
		}

		function getDayOfWeek(dateString) {
			const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
			const date = new Date(dateString);  // 문자열을 Date 객체로 변환
			return days[date.getDay()]; // 0(일) ~ 6(토)에 해당하는 요일 반환
		}

		function createDayElement(date, dateString, isOtherMonth, pid) {
			if (!$.cl_calendar.instances[pid]) {
				// console.error(`draw called but instance for pid=${pid} is not initialized yet`);
				return;
			}
			var mode = $('.userEL'+pid).attr('data-type2');
			const day = date.getDate();
			const dayOfWeek = date.getDay();
			const isToday = date.toDateString() === new Date().toDateString(); // 예제에서는 3월 18일이 오늘
			let className = 'day_wrap _day_wrap';
			if (dayOfWeek === 0) className += ' sunday';
			if (dayOfWeek === 6) className += ' saturday';
			if (isOtherMonth) className += ' other-month';
			if (isToday) className += ' today';
			
			const today_class = (isToday) ? 'today' : '';
			const today_themebg = (isToday && mode != 'mwd') ? 'theme_background' : '';
			const today_themebd = (isToday) ? 'theme_border' : '';

			const dayElement = $('<div>', { 
				class: className,
				'data-date': dateString
			});
			
			// 일자 표시
			const dayNumber = $('<span>', { 
				class: `num _dateNum  ${today_themebg}`, 
				text: day 
			});

			// 오늘 표시
			if (isToday) {
				if(mode == 'mwd') dayNumber.html(`${day}`);
        		else dayNumber.html(`<div class="today-indicator">${day}</div>`);
			}
			// console.log(today_class);
			dayElement.append(dayNumber);
			dayElement.find('._dateNum').wrap(`<a class="day_num ${today_class} ${today_themebd}"></a>`);
			// dayElement.find('.day_num').append('<span class="theme_border"></span>');

			var count = 0;
			const events = $.cl_calendar.instances[pid].events;
			for (var i = 0; i < events.length; i ++) {
				if(dateString == events[i].s_date) {
					var time = '',
						settings = JSON.parse(events[i].settings || '{}');
					if(events[i].fulltime == 'Y') time = '종일일정';
					else time = events[i].s_time.substring(0, 5) + '-' + events[i].e_time.substring(0, 5);
					if(mode == 'mwd') {
						dayElement.find('.day_num').append('<div class="event-item" data-seq="'+ events[i].seq +'" style="background-color:'+ settings.color+';">'+ settings.title +'</div>');
					} else {
						dayElement.find('.day_num').append('<div class="event">'+ time +'</div>');
						dayElement.find('.day_num').append('<div class="event_memo">'+ events[i].memo +'</div>');
					}
					count++;
				}
			}
			if(mode != 'mwd') {

				if(count == 1) {
					dayElement.find('.day_num').append('<div class="event_mobile">'+ count +'</div>');
				} else if(count > 1) {
					dayElement.find('.day_num .event').remove();
					dayElement.find('.day_num .event_memo').remove();
					dayElement.find('.day_num').append('<div class="event more">일정'+ count +'</div>');
					dayElement.find('.day_num').append('<div class="event_mobile">' + count +'</div>');
				}
			}
			
			return dayElement;
		}

		function showCalendarModalView(pid, data, fromList) {
			var locale = ($('.userEL'+pid).hasClass('en')) ? 'en' : 'ko';
			$(".calendar-modal-overlay").remove();

			var isGoogle = !!(data.extendedProps && data.extendedProps.isGoogle);
			let fulltime = data.extendedProps.fulltime;
			if (isGoogle && (fulltime === undefined || fulltime === '' || fulltime === null)) {
				// extendedProps에 없으면 event 객체의 allDay로 다시 보정
				fulltime = data.allDay ? 'Y' : 'N';
			}

			let timeShow = '', startShow = '', endShow = '', rawStart = '', rawEnd = '';
			if (data.allDay) {
				if (data.extendedProps.fulltime === 'Y') { // 종일 범위
					rawStart = data.extendedProps.start_date;          // "YYYY-MM-DD"
                    rawEnd   = data.extendedProps.end_date;            // "YYYY-MM-DD"
					timeShow  = formatRangeLocalized(rawStart, rawEnd, locale, { allDay: true });
					startShow = formatDateLocalized(rawStart, locale);
					endShow   = formatDateLocalized(rawEnd,   locale);
				} else { // 연속 일정(시간 포함)
					rawStart = `${data.extendedProps.start_date} ${data.extendedProps.s_time}`;
					rawEnd   = `${data.extendedProps.end_date} ${data.extendedProps.e_time}`;
					timeShow  = formatRangeLocalized(rawStart, rawEnd, locale);
					startShow = formatDateLocalized(rawStart, locale);
					endShow   = formatDateLocalized(rawEnd,   locale);
				}
			} else { // 하루 일정(시간 지정)
				rawStart = `${data.extendedProps.start_date} ${data.extendedProps.s_time}`;
				rawEnd   = `${data.extendedProps.end_date} ${data.extendedProps.e_time}`;
				timeShow  = formatRangeLocalized(rawStart, rawEnd, locale);
				startShow = formatDateLocalized(rawStart, locale);
				endShow   = formatDateLocalized(rawEnd,   locale);
			}

			const displayStartText = formatDateLocalized(rawStart, locale, 1);
    		const displayEndText   = formatDateLocalized(rawEnd, locale, 1);

			let backButtonHtml = fromList ? `<button class="back-button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M14.35 17.29 7.06 10l7.29-7.29-.7-.71-8 8 .7.71 7.3 7.29.7-.71z"/></svg></button>` : ``; 
			let modalHeaderClass = fromList ? '' : 'no-back';
			var footerButtonsHtml = '',
				textTitle = '';
			if (!isGoogle) {
				footerButtonsHtml = `
					<button class="modal-delete">${$.lang[locale]['config.delete']}</button>
					<button class="go-modify">${$.lang[locale]['config.modify']}</button>
				`;
				textTitle = data._def.title;
			} else {
				textTitle = (data._def.title == 'undefined') ? (locale == 'ko') ? '(제목 없음)' : '(No title)' : data._def.title;
			}

			let modalHtml = `
				<div class="calendar-modal-overlay" style="display:none;">
					<div class="calendar-modal-container view">
						<div class="calendar-modal-header">
							${backButtonHtml}
							<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M17.85 17.15 10.7 10l7.15-7.15c.2-.19.2-.51.01-.71-.19-.2-.51-.2-.71-.01l-.01.01-7.15 7.15-7.14-7.14a.504.504 0 0 0-.71.01c-.19.19-.19.5 0 .69L9.29 10l-7.15 7.15c-.2.19-.2.51-.01.71.19.2.51.2.71.01l.01-.01L10 10.71l7.15 7.15c.19.2.51.2.71.01.2-.19.2-.51.01-.71l-.01-.01Z"/></svg></button>
						</div>
						<div class="calendar-modal-body">
							<input type="hidden" class="pid" value="${pid}">
							<input type="hidden" class="seq" value="${data.extendedProps.seq}">
							<input type="hidden" id='sale-start-datetime' value="">
							<div class="col-box">
								<input type="text" class="scheduleColorPicker" data-color="${data.backgroundColor}" style="background-color: ${data.backgroundColor}" readonly>
								<span class="modal-title">${textTitle}</span>
							</div>
							<div class="date-box">
								<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M14 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5Z" style="fill:#cool-grey ;"/><path d="M10 2c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Zm0 15c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7c0 3.86-3.14 7-7 7Z" style="fill:#cool-grey ;"/></svg></label>
								<div class="modal-field sdate">
									<span class="daytime daytime-html start stimepicker" data-raw="${rawStart}" readonly>${displayStartText}</span>
								</div>
								<span class="middle"> ~ </span>
								<div class="modal-field edate">
									<span class="daytime daytime-html end etimepicker" data-raw="${rawEnd}" readonly>${displayEndText}</span>
								</div>
							</div>
							<div class="modal-field content">
								<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M2 5h16v1H2z"/><path d="M2 9h16v1H2z"/><path d="M2 13h8v1H2z"/><path d="M50 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5"/><path d="M46 3c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.14-7-7 3.14-7 7-7m0-1c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Z"/></svg></label>
								<span>${nl2br(data.extendedProps.memo) || '&nbsp;'}</span>
							</div>
						</div>`;
				if(property.UMEMBER.check_adm || property.UMEMBER.check_uadm) {
					modalHtml += `
						<div class="calendar-modal-footer">
							${footerButtonsHtml}
						</div>`;
					}
				modalHtml += `
					</div>
					<div class="calendar-modal-container mobile">
						<div class="calendar-modal-header ${modalHeaderClass}">
							${fromList ? `<button class="back-button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="m17.35 2.71-.7-.71-9.3 9.29-.7.71 10 10 .7-.71L8.06 12l9.29-9.29z"/></svg></button>` : ``}
							<div class="text-right">`;
			if(property.UMEMBER.check_adm || property.UMEMBER.check_uadm) {
				if(!isGoogle) {
					modalHtml += `<button class="mod go-modify"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="m21.27 2.95-.21-.21c-.47-.47-1.1-.73-1.77-.73-.66 0-1.3.26-1.77.73L3.25 17 2 22l5-1.25L21.27 6.48c.98-.98.98-2.56 0-3.53ZM6.43 19.75l-2.91.73.73-2.91L15.56 6.26l2.18 2.18-11.3 11.3ZM20.48 5.7l-2.04 2.04-2.18-2.18 2.04-2.04c.26-.26.61-.41.98-.41s.72.15.98.41l.21.21c.54.54.54 1.42 0 1.96Z"/></svg></button>
									<button class="del modal-delete"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M16.17 4.5V2H7.83v2.5h-5v1.25H4.5v12.92C4.5 20.51 5.99 22 7.83 22h8.33c1.84 0 3.33-1.49 3.33-3.33V5.75h1.67V4.5h-5ZM9.08 3.25h5.83V4.5H9.08V3.25Zm9.17 15.42c0 1.15-.93 2.08-2.08 2.08H7.83c-1.15 0-2.08-.93-2.08-2.08V5.75h12.5v12.92Z" class="st0"/><path d="M9.08 8.67h1.25v9.17H9.08zM13.67 8.67h1.25v9.17h-1.25z"/></svg></button>
								`;
				}
			}
			modalHtml += `<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M21 3.71 20.29 3 12 11.29 3.71 3 3 3.71 11.29 12 3 20.29l.71.71L12 12.71 20.29 21l.71-.71L12.71 12 21 3.71z"/></svg></button>
							</div>
						</div>
						<div class="calendar-modal-body">
							<input type="hidden" class="pid" value="${pid}">
							<input type="hidden" class="seq" value="${data.extendedProps.seq}">
							<div class="title">
								<div class="title-left ${(property.UMEMBER.check_adm || property.UMEMBER.check_uadm) ? '' : 'notadm'}">
									<input type="text" class="scheduleColorPicker" data-color="${data.backgroundColor}" style="background-color: ${data.backgroundColor}" readonly>
									<span class="modal-title">${textTitle}</span>
								</div>
							</div>
							<div class="modal-field mdate">
								<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M14 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5Z" style="fill:#cool-grey ;"/><path d="M10 2c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Zm0 15c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7c0 3.86-3.14 7-7 7Z" style="fill:#cool-grey ;"/></svg></label>
								<div class="date-box">
									<div class="modal-field sdate">
										<span class="daytime daytime-html start stimepicker" data-raw="${rawStart}" readonly>${displayStartText}</span>
									</div>
									<span class="middle"> ~ </span>
									<div class="modal-field edate">
										<span class="daytime daytime-html end etimepicker" data-raw="${rawEnd}" readonly>${displayEndText}</span>
									</div>
								</div>
							</div>
							<div class="modal-field mcontent">
								<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M2 5h16v1H2z"/><path d="M2 9h16v1H2z"/><path d="M2 13h8v1H2z"/><path d="M50 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5"/><path d="M46 3c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.14-7-7 3.14-7 7-7m0-1c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Z"/></svg></label>
								<span>${nl2br(data.extendedProps.memo) || '&nbsp;'}</span>
							</div>
						</div>
					</div>
				</div>`;

			const $modalWrapper = $('.userEL' + pid).find(".calendarModal");
			$modalWrapper.append(modalHtml);
			calendarOverlayIn(pid);
			$modalWrapper.find(".calendar-modal-overlay").fadeIn(200);

			if (fromList) {
				$modalWrapper.off('click', '.back-button').on('click', '.back-button', function () {
					$(".calendar-modal-overlay").remove();
					if (lastEventsList) {
						openMoreEventsModal(pid, lastEventsList, lastEventsWeekday);
					}
				});
			}
		}

		function parseToDate(str) {
			if (!str) return new Date();
			if (str.includes('T')) return new Date(str);
			const [d, t] = str.trim().split(' ');
			const [yy, mm, dd] = d.split('-').map(Number);
			if (!t) return new Date(yy, mm - 1, dd, 0, 0);
			const [HH, MM] = t.split(':').map(Number);
			return new Date(yy, mm - 1, dd, HH, MM);
		}

		function formatDateLocalized(rawStr, locale, isInput) {
			isInput = (isInput == undefined || isInput == '') ? false : true;
			const dt = parseToDate(rawStr);
			const year = dt.getFullYear();
			const month = String(dt.getMonth() + 1).padStart(2, '0');
			const day = String(dt.getDate()).padStart(2, '0');
			const koDays = ['일','월','화','수','목','금','토'];
			const enDays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
			const weekday = (locale === 'en') ? enDays[dt.getDay()] : koDays[dt.getDay()];
			const hasTime = String(rawStr).includes(':') || String(rawStr).includes('T');

			const dateStr = (locale === 'en') 
				? `${month}.${day}.${year}` 
				: `${year}.${month}.${day}`;

			if (!hasTime) return `${dateStr} (${weekday})`;

			let H = dt.getHours();
			const mm = String(dt.getMinutes()).padStart(2, '0');
			let h12 = H % 12; if (h12 === 0) h12 = 12;

			if (locale === 'en') {
				const ampm = (H < 12) ? 'AM' : 'PM';
				if(isInput) return `${weekday} ${dateStr} <span class='tt'>${h12}:${mm} ${ampm}</span>`;
        		else return `${weekday} ${dateStr} ${h12}:${mm} ${ampm}`;
			} else {
				const ampm = (H < 12) ? '오전' : '오후';
				if(isInput) return `${dateStr} (${weekday}) <span class='tt'>${ampm} ${h12}:${mm}</span>`;
        		else return `${dateStr} (${weekday}) ${ampm} ${h12}:${mm}`;
			}
		}

		function formatTimeOnly(rawStr, locale) {
			const dt = parseToDate(rawStr);
			let H = dt.getHours();
			const mm = String(dt.getMinutes()).padStart(2, '0');
			let h12 = H % 12; if (h12 === 0) h12 = 12;

			if (locale === 'en') {
				const ampm = (H < 12) ? 'AM' : 'PM';
				return `${h12}:${mm} ${ampm}`;
			} else {
				const ampm = (H < 12) ? '오전' : '오후';
				return `${ampm} ${h12}:${mm}`;
			}
		}

		// 범위 포맷: 같은 날이면 "왼쪽=전체, 오른쪽=시간만", 다른 날이면 양쪽 모두 전체
		function formatRangeLocalized(startRaw, endRaw, locale, {allDay=false} = {}) {
			const s = parseToDate(startRaw);
			const e = parseToDate(endRaw);

			const sameDay = (s.getFullYear() === e.getFullYear() &&
							s.getMonth() === e.getMonth() &&
							s.getDate() === e.getDate());

			if (allDay) {
				// 종일 범위: 날짜만
				const left  = formatDateLocalized(startRaw.split(' ')[0], locale);
				const right = formatDateLocalized(endRaw.split(' ')[0], locale);
				return `${left} ~ ${right}`;
			}

			if (sameDay) {
				const left  = formatDateLocalized(startRaw, locale);
				const right = formatTimeOnly(endRaw, locale);
				return `${left} ~ ${right}`;
			} else {
				const left  = formatDateLocalized(startRaw, locale);
				const right = formatDateLocalized(endRaw,   locale);
				return `${left} ~ ${right}`;
			}
		}

		function swallowNextTapOnce(ttl = 400){
			const stop = (e) => {
				e.preventDefault();
				e.stopPropagation();
				e.stopImmediatePropagation && e.stopImmediatePropagation();
				cleanup();
			};
			const cleanup = () => {
				document.removeEventListener('click', stop, true);
				document.removeEventListener('pointerup', stop, true);
				document.removeEventListener('touchend', stop, true);
			};
			document.addEventListener('click', stop, true);
			document.addEventListener('pointerup', stop, true);
			document.addEventListener('touchend', stop, true);
			setTimeout(cleanup, ttl);
		}

		function showCalendarModalEdit(pid, mode, date, data) {
			// console.log('edit');
			swallowNextTapOnce();
			var locale = ($('.userEL'+pid).hasClass('en')) ? 'en' : 'ko';
			var data = (typeof data != 'undefined') ? data : '';

			$(".calendar-modal-overlay").remove();

			if(mode == 0) {
				// console.log(date);
				var startDate = '',
					endDate = '',
					checked = '';
				startDate = date[0];
				endDate = date[1];
				checked = (date[2] == 1) ? 'checked' : '';

				const displayStart = formatDateLocalized(startDate, locale);
        		const displayEnd   = formatDateLocalized(endDate, locale);
				const displayStartText = formatDateLocalized(startDate, locale, 1);
        		const displayEndText   = formatDateLocalized(endDate, locale, 1);
        
				var modalHtml = `
					<div class="calendar-modal-overlay" style="display:none;">
						<div class="calendar-modal-container">
							<div class="calendar-modal-header">
								<div class="cfull-box">
									<div class="col-box"><input type="text" class="scheduleColorPicker" data-color="#fcbf54" style="background-color: #fcbf54;" readonly></div>
									<div class="ccol-box">
										<input type="text" data-color="#ff6f61" class="scheduleColor sc1" readonly>
										<input type="text" data-color="#f63824" class="scheduleColor sc2" readonly>
										<input type="text" data-color="#ee6c3b" class="scheduleColor sc3" readonly>
										<input type="text" data-color="#fcbf54" class="scheduleColor sc4" readonly>
										<input type="text" data-color="#14c285" class="scheduleColor sc5" readonly>
										<input type="text" data-color="#1d9f54" class="scheduleColor sc6" readonly><br>
										<input type="text" data-color="#3498db" class="scheduleColor sc7" readonly>
										<input type="text" data-color="#022b79" class="scheduleColor sc8" readonly>
										<input type="text" data-color="#9b59b6" class="scheduleColor sc9" readonly>
										<input type="text" data-color="#e91e63" class="scheduleColor sc10" readonly>
										<input type="text" data-color="#566573" class="scheduleColor sc11" readonly>
										<input type="text" data-color="#95a5a6" class="scheduleColor sc12" readonly>
									</div>
								</div>
								<span class="modal-title"><input type="text" class="ctitle" value="" placeholder="${$.lang[locale]['config.calendar.title.placeholder']}" maxlength="200"></span>
								<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M21 3.71 20.29 3 12 11.29 3.71 3 3 3.71 11.29 12 3 20.29l.71.71L12 12.71 20.29 21l.71-.71L12.71 12 21 3.71z"/></svg></button>
							</div>
							<div class="calendar-modal-body">
								<input type="hidden" class="pass" value="Y">
								<input type="hidden" id='sale-start-datetime' value="">
								<div class="modal-field all">
									<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M14 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5Z" style="fill:#cool-grey ;"/><path d="M10 2c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Zm0 15c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7c0 3.86-3.14 7-7 7Z" style="fill:#cool-grey ;"/></svg></label>
									<label for="all-day">${$.lang[locale]['config.calendar.fulltime']}</label>
									<span class="bc-tp-btn switch-wrap">
										<label class="switch prop-wrap">
											<input type="checkbox" class="switch-input all-day" id="all-day" data-el="${selectEL}" ${checked}>
											<span class="switch-label" data-on="On" data-off="Off"></span>
											<span class="switch-handle"></span>
										</label>
									</span>
								</div>
								<div class="date-box">
									<div class="modal-field sdate">
										<label>&nbsp;</label>
										<input class="daytime start" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" value="${displayStart}" data-raw="${startDate}" readonly>
										<span class="daytime daytime-html start stimepicker" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" data-raw="${startDate}" readonly>${displayStartText}</span>
									</div>
									<span class="middle"> ~ </span>
									<div class="modal-field edate">
										<input class="daytime end" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" value="${displayEnd}" data-raw="${endDate}" readonly>
										<span class="daytime daytime-html end etimepicker" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" data-raw="${endDate}" readonly>${displayEndText}</span>
									</div>
								</div>
								<div class="modal-field content">
									<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M2 5h16v1H2z"/><path d="M2 9h16v1H2z"/><path d="M2 13h8v1H2z"/><path d="M50 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5"/><path d="M46 3c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.14-7-7 3.14-7 7-7m0-1c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Z"/></svg></label>
									<textarea placeholder="${$.lang[locale]['config.calendar.content.placeholder']}"></textarea>
								</div>
							</div>
							<div class="calendar-modal-footer">
								<button class="modal-save">${$.lang[locale]['config.save']}</button>
							</div>
						</div>
					</div>`;

			} else {
				var startDate, endDate;
				if(data.extendedProps.fulltime == 'Y') {
					startDate = data.extendedProps.start_date;
					endDate = data.extendedProps.end_date;
				} else {
					startDate = data.extendedProps.start_date + ' ' + data.extendedProps.s_time,
            		endDate = data.extendedProps.end_date + ' ' + data.extendedProps.e_time;
				}

				const displayStart = formatDateLocalized(startDate, locale);
        		const displayEnd   = formatDateLocalized(endDate, locale);
				const displayStartText = formatDateLocalized(startDate, locale, 1);
        		const displayEndText   = formatDateLocalized(endDate, locale, 1);

				var modalHtml = `
					<div class="calendar-modal-overlay" style="display:none;">
						<div class="calendar-modal-container">
							<div class="calendar-modal-header">
								<button class="back-button"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="m17.35 2.71-.7-.71-9.3 9.29-.7.71 10 10 .7-.71L8.06 12l9.29-9.29z"/></svg></button>
								<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M21 3.71 20.29 3 12 11.29 3.71 3 3 3.71 11.29 12 3 20.29l.71.71L12 12.71 20.29 21l.71-.71L12.71 12 21 3.71z"/></svg></button>
							</div>
							<div class="calendar-modal-body">
								<input type="hidden" class="pass" value="Y">
								<input type="hidden" class="seq" value="${data.extendedProps.seq}">
								<input type="hidden" id='sale-start-datetime' value="">
								<div class="title-modify">
									<div class="cfull-box">
										<div class="col-box"><input type="text" class="scheduleColorPicker" data-color="${data.backgroundColor}" style="background-color:${data.backgroundColor};" readonly></div>
										<div class="ccol-box">
											<input type="text" data-color="#ff6f61" class="scheduleColor sc1" readonly>
											<input type="text" data-color="#f63824" class="scheduleColor sc2" readonly>
											<input type="text" data-color="#ee6c3b" class="scheduleColor sc3" readonly>
											<input type="text" data-color="#fcbf54" class="scheduleColor sc4" readonly>
											<input type="text" data-color="#14c285" class="scheduleColor sc5" readonly>
											<input type="text" data-color="#1d9f54" class="scheduleColor sc6" readonly><br>
											<input type="text" data-color="#3498db" class="scheduleColor sc7" readonly>
											<input type="text" data-color="#022b79" class="scheduleColor sc8" readonly>
											<input type="text" data-color="#9b59b6" class="scheduleColor sc9" readonly>
											<input type="text" data-color="#e91e63" class="scheduleColor sc10" readonly>
											<input type="text" data-color="#566573" class="scheduleColor sc11" readonly>
											<input type="text" data-color="#95a5a6" class="scheduleColor sc12" readonly>
										</div>
									</div>
									<span class="modal-title"><input type="text" class="ctitle" value="${data._def.title}" placeholder="${$.lang[locale]['config.calendar.title.placeholder']}" maxlength="200"></span>
								</div>
								<div class="modal-field all">
									<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M14 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5Z" style="fill:#cool-grey ;"/><path d="M10 2c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Zm0 15c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7c0 3.86-3.14 7-7 7Z" style="fill:#cool-grey ;"/></svg></label>
									<label for="all-day">${$.lang[locale]['config.calendar.fulltime']}</label>
									<span class="bc-tp-btn switch-wrap">
										<label class="switch prop-wrap">
											<input type="checkbox" class="switch-input all-day" id="all-day" data-el="${selectEL}" ${(data.extendedProps.fulltime == 'Y') ? 'checked' : ''}>
											<span class="switch-label" data-on="On" data-off="Off"></span>
											<span class="switch-handle"></span>
										</label>
									</span>
								</div>
								<div class="date-box">
									<div class="modal-field sdate">
										<label>&nbsp;</label>
										<input class="daytime start" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" value="${displayStart}" data-raw="${startDate}" readonly>
										<span class="daytime daytime-html start stimepicker" placeholder="${$.lang[locale]['config.calendar.datetime']}" data-raw="${startDate}" readonly>${displayStartText}</span>
									</div>
									<span class="middle"> ~ </span>
									<div class="modal-field edate">
										<input class="daytime end" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" value="${displayEnd}" data-raw="${endDate}" readonly>
										<span class="daytime daytime-html end etimepicker" type="text" placeholder="${$.lang[locale]['config.calendar.datetime']}" data-raw="${endDate}" readonly>${displayEndText}</span>
									</div>
								</div>
								<div class="modal-field content">
									<label><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M2 5h16v1H2z"/><path d="M2 9h16v1H2z"/><path d="M2 13h8v1H2z"/><path d="M50 9.5h-3.5V5c0-.28-.22-.5-.5-.5s-.5.22-.5.5v5c0 .28.22.5.5.5h4c.28 0 .5-.22.5-.5s-.22-.5-.5-.5"/><path d="M46 3c3.86 0 7 3.14 7 7s-3.14 7-7 7-7-3.14-7-7 3.14-7 7-7m0-1c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8Z"/></svg></label>
                            		<textarea placeholder="${$.lang[locale]['config.calendar.content.placeholder']}">${data.extendedProps.memo}</textarea>
								</div>
							</div>
							<div class="calendar-modal-footer">
								<button class="modal-modify">${$.lang[locale]['config.save']}</button>
							</div>
						</div>
					</div>`;
			}

			$('.userEL'+pid).find(".calendarModal").append(modalHtml);
			calendarOverlayIn(pid);
			$('.userEL'+pid).find(".calendar-modal-overlay").fadeIn(200);
			$('.userEL'+pid).find('.ctitle').focus();
			refitAll();
		}

		function formatTime(time, locale) {
			let [hour, minute] = time.split(':').map(Number);

			let period = hour < 12 ? $.lang[locale]['config.calendar.am'] : $.lang[locale]['config.calendar.pm'];
			let hour12 = hour % 12 || 12;
			let minuteText = minute.toString().padStart(2, '0');

			return `${period} ${hour12}:${minuteText}`;
		}

		function toDateStr(d) {
			if (!d) return '';
			const y = d.getFullYear();
			const m = String(d.getMonth() + 1).padStart(2, '0');
			const day = String(d.getDate()).padStart(2, '0');
			return `${y}-${m}-${day}`;
		}

		function fmtHMFromDate(d, locale) {
			if (!d) return '';
			const hour = d.getHours();
			const minute = String(d.getMinutes()).padStart(2,'0');
			if (locale === 'ko') {
				const period = hour < 12 ? $.lang[locale]['config.calendar.am'] : $.lang[locale]['config.calendar.pm'];
				const hour12 = hour % 12 || 12;
				return `${period} ${hour12}:${minute}`;
			}
			return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(d);
		}

		function openMoreEventsModal(pid, events, weekday) {
			var locale = ($('.userEL'+pid).hasClass('en')) ? 'en' : 'ko';
			if (!Array.isArray(events)) {
				events = [events];
			}

			lastEventsList = events;
			lastEventsWeekday = weekday;
			const dayNum = weekday[0].getDate();

			const filteredEvents = events.filter(ev => !(ev.classNames && ev.classNames.includes('holiday-event')));

			const sorted = filteredEvents.slice().sort((a, b) => {
				const isMulti = (ev) => {
					const sd = ev.extendedProps?.start_date;
					const ed = ev.extendedProps?.end_date;
					if (sd && ed && sd !== ed) return true; 
					if (ev.allDay && ev.start && ev.end) return (ev.end - ev.start) >= 86400000;
					return false;
				};

				const am = isMulti(a), bm = isMulti(b);
				if (am !== bm) return am ? -1 : 1;   

				const as = a.start ? a.start.getTime() : 0;
				const bs = b.start ? b.start.getTime() : 0;
				if (as !== bs) return as - bs;

				const ae = a.end ? a.end.getTime() : Number.POSITIVE_INFINITY;
				const be = b.end ? b.end.getTime() : Number.POSITIVE_INFINITY;
				if (ae !== be) return ae - be;

				return (a.title || '').localeCompare(b.title || '');
			});

			const googleColorRaw = (googleColor && googleColor.get(pid)) || '';
    		const googleColorHex = googleColorRaw ? (googleColorRaw.startsWith('#') ? googleColorRaw : ('#' + googleColorRaw)) : ''; 

			$(".calendar-modal-overlay").remove();
			let modalHtml = `
				<div class="calendar-modal-overlay" style="display:none;">
					<div class="calendar-modal-container">
						<div class="calendar-modal-header">
							<h4>${dayNum} <span>${weekday[1]}</span></h4>
							<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M17.85 17.15 10.7 10l7.15-7.15c.2-.19.2-.51.01-.71-.19-.2-.51-.2-.71-.01l-.01.01-7.15 7.15-7.14-7.14a.504.504 0 0 0-.71.01c-.19.19-.19.5 0 .69L9.29 10l-7.15 7.15c-.2.19-.2.51-.01.71.19.2.51.2.71.01l.01-.01L10 10.71l7.15 7.15c.19.2.51.2.71.01.2-.19.2-.51.01-.71l-.01-.01Z"/></svg></button>
						</div>
						<div class="calendar-modal-body">
							<input type="hidden" id='sale-start-datetime' value="">
							<div class="schedule-list">
								<ul>
			`;

			for (let i = 0; i < sorted.length; i++) {
				var ev = sorted[i];
				const locale = ($('.userEL'+pid).hasClass('en')) ? 'en' : 'ko';

				let sdate = ev.extendedProps?.start_date || '';
				let edate = ev.extendedProps?.end_date || '';
				let fulltimeFlag = ev.extendedProps?.fulltime; // 'Y' 또는 'N' 기대

				const isAllDay = (fulltimeFlag === 'Y') || (!!ev.allDay);

				if (!sdate && ev.start) sdate = toDateStr(ev.start);

				if (!edate) {
					if (ev.end) {
						if (isAllDay) {
							const d = new Date(ev.end);
							d.setDate(d.getDate() - 1);
							edate = toDateStr(d);
						} else {
							edate = toDateStr(ev.end);
						}
					} else {
						edate = sdate; // 끝이 없으면 시작과 동일
					}
				}

				let	schedule_time = '';
				if (sdate !== edate) {
					if (isAllDay) {
						schedule_time = `${sdate.slice(5)} ~ ${edate.slice(5)}`;
					} else {
						schedule_time = `${sdate.slice(5)} ${fmtHMFromDate(ev.start, locale)} ~ ${edate.slice(5)} ${fmtHMFromDate(ev.end, locale)}`;
					}
				} else {
					schedule_time = isAllDay ? '' : `${fmtHMFromDate(ev.start, locale)} ~ ${fmtHMFromDate(ev.end, locale)}`;
				}

				const isFullLabel = isAllDay ? $.lang[locale]['config.calendar.fulltime'] : fmtHMFromDate(ev.start, locale);
				const isGoogle = !!ev.extendedProps?.isGoogle;
				const noTitleText = (locale === 'ko') ? '(제목 없음)' : '(No title)';
				const rawTitle = (typeof ev.title === 'string' && ev.title) || (ev._def && typeof ev._def.title === 'string' && ev._def.title) || (ev.extendedProps && typeof ev.extendedProps.summary === 'string' && ev.extendedProps.summary) || '';
				const titleSafe = rawTitle.trim() !== 'undefined' ? rawTitle : noTitleText;
				const bgColor = (() => {
					const own = ev.backgroundColor || ev.borderColor || '';
					if (isGoogle) {
						return own || googleColorHex || '#4789e7';
					}
					return own || '#4789e7';
				})();

				modalHtml += `
					<li class="schedule-view" data-index="${i}">
					<div class="left-wrap">
						<input type="text" class="scheduleColorPicker color2"
						data-color="${bgColor}"
						style="background-color:${bgColor}" readonly>
						<span>${isFullLabel}</span>
					</div>
					<div class="right-wrap">
						<div class="schedule-title">${titleSafe} ${isGoogle ? '' : ''}</div>
						<div class="schedule-time">${schedule_time}</div>
					</div>
					</li>
				`;
			}

			modalHtml += `
								</ul>
							</div>
						</div>`;
			if (property.UMEMBER.check_adm || property.UMEMBER.check_uadm) {
				modalHtml += `<div class="schedule-plus-box">
								<button class="schedule-plus pc">${$.lang[locale]['config.calendar.schedule-plus']}</button>
                    			<button class="schedule-plus mobile"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M18 9h-7V2H9v7H2v2h7v7h2v-7h7V9z"/></svg></button>
							</div>`;
			}
			modalHtml += `</div></div>`;

			const $modalWrapper = $('.userEL' + pid).find(".calendarModal");
			$modalWrapper.append(modalHtml);
			calendarOverlayIn(pid);
			$modalWrapper.find(".calendar-modal-overlay").fadeIn(200);

			$modalWrapper.off('click', '.schedule-view').on('click', '.schedule-view', function () {
				const index = $(this).data('index');
				const eventData = sorted[index];
				currentEvent = eventData;

				showCalendarModalView(pid, eventData, true); 
			});

			$modalWrapper.off('click', '.schedule-plus').on('click', '.schedule-plus', function () {
				const year = weekday[0].getFullYear();
				const month = String(weekday[0].getMonth() + 1).padStart(2, '0');
				const day = String(weekday[0].getDate()).padStart(2, '0');
				var startDate = `${year}-${month}-${day} 12:00`;
				var endDate = `${year}-${month}-${day} 13:00`;
				var date = [startDate, endDate];
				showCalendarModalEdit(pid, 0, date);
			});
		}

		// function openMoreEventsModal(pid, events, weekday) {
		// 	var locale = ($('.userEL'+pid).hasClass('en')) ? 'en' : 'ko';
		// 	if (!Array.isArray(events)) {
		// 		events = [events];
		// 	}

		// 	lastEventsList = events;
		// 	lastEventsWeekday = weekday;
		// 	const dayNum = weekday[0].getDate();

		// 	const filteredEvents = events.filter(ev => !(ev.classNames && ev.classNames.includes('holiday-event')));

		// 	const sorted = filteredEvents.slice().sort((a, b) => {
		// 		const isMulti = (ev) => {
		// 			const sd = ev.extendedProps?.start_date;
		// 			const ed = ev.extendedProps?.end_date;
		// 			if (sd && ed && sd !== ed) return true; 
		// 			if (ev.allDay && ev.start && ev.end) return (ev.end - ev.start) >= 86400000;
		// 			return false;
		// 		};

		// 		const am = isMulti(a), bm = isMulti(b);
		// 		if (am !== bm) return am ? -1 : 1;   

		// 		const as = a.start ? a.start.getTime() : 0;
		// 		const bs = b.start ? b.start.getTime() : 0;
		// 		if (as !== bs) return as - bs;

		// 		const ae = a.end ? a.end.getTime() : Number.POSITIVE_INFINITY;
		// 		const be = b.end ? b.end.getTime() : Number.POSITIVE_INFINITY;
		// 		if (ae !== be) return ae - be;

		// 		return (a.title || '').localeCompare(b.title || '');
		// 	});

		// 	$(".calendar-modal-overlay").remove();
		// 	let modalHtml = `
		// 		<div class="calendar-modal-overlay" style="display:none;">
		// 			<div class="calendar-modal-container">
		// 				<div class="calendar-modal-header">
		// 					<h4>${dayNum} <span>${weekday[1]}</span></h4>
		// 					<button class="modal-close"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M17.85 17.15 10.7 10l7.15-7.15c.2-.19.2-.51.01-.71-.19-.2-.51-.2-.71-.01l-.01.01-7.15 7.15-7.14-7.14a.504.504 0 0 0-.71.01c-.19.19-.19.5 0 .69L9.29 10l-7.15 7.15c-.2.19-.2.51-.01.71.19.2.51.2.71.01l.01-.01L10 10.71l7.15 7.15c.19.2.51.2.71.01.2-.19.2-.51.01-.71l-.01-.01Z"/></svg></button>
		// 				</div>
		// 				<div class="calendar-modal-body">
		// 					<input type="hidden" id='sale-start-datetime' value="">
		// 					<div class="schedule-list">
		// 						<ul>
		// 	`;

		// 	for (let i = 0; i < sorted.length; i++) {
		// 		var ev = sorted[i],
		// 			sdate = ev.extendedProps.start_date,
		// 			edate = ev.extendedProps.end_date,
		// 			schedule_time = '';
		// 		if(sdate != edate) {
		// 			schedule_time = sdate.split('-')[1] + '.' + sdate.split('-')[2] + ' ' + formatTime(ev.extendedProps.s_time, locale) +' ~ ' + edate.split('-')[1] + '.' + edate.split('-')[2] + ' ' + formatTime(ev.extendedProps.e_time, locale);
		// 		} else {
		// 			schedule_time = (ev.extendedProps.fulltime == 'Y') ? '' : `${formatTime(ev.extendedProps.s_time, locale)} ~ ${formatTime(ev.extendedProps.e_time, locale)}`;
		// 		}
		// 		const isFull = (ev.extendedProps.fulltime == 'Y') ? $.lang[locale]['config.calendar.fulltime'] : formatTime(ev.extendedProps.s_time, locale);

		// 		modalHtml += `
		// 			<li class="schedule-view" data-index="${i}">
		// 				<div class="left-wrap">
		// 					<input type="text" class="scheduleColorPicker color2"
		// 						data-color="${ev.backgroundColor}"
		// 						style="background-color: ${ev.backgroundColor}" readonly>
		// 					<span>${isFull}</span>
		// 				</div>
		// 				<div class="right-wrap">
		// 					<div class="schedule-title">${ev._def.title}</div>
		// 					<div class="schedule-time">
		// 						${schedule_time}
		// 					</div>
		// 				</div>
		// 			</li>
		// 		`;
		// 	}

		// 	modalHtml += `
		// 						</ul>
		// 					</div>
		// 				</div>`;
		// 	if (property.UMEMBER.check_adm || property.UMEMBER.check_uadm) {
		// 		modalHtml += `<div class="schedule-plus-box">
		// 						<button class="schedule-plus pc">${$.lang[locale]['config.calendar.schedule-plus']}</button>
        //             			<button class="schedule-plus mobile"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M18 9h-7V2H9v7H2v2h7v7h2v-7h7V9z"/></svg></button>
		// 					</div>`;
		// 	}
		// 	modalHtml += `</div></div>`;

		// 	const $modalWrapper = $('.userEL' + pid).find(".calendarModal");
		// 	$modalWrapper.append(modalHtml);
		// 	calendarOverlayIn(pid);
		// 	$modalWrapper.find(".calendar-modal-overlay").fadeIn(200);

		// 	$modalWrapper.off('click', '.schedule-view').on('click', '.schedule-view', function () {
		// 		const index = $(this).data('index');
		// 		const eventData = sorted[index];
		// 		currentEvent = eventData;

		// 		showCalendarModalView(pid, eventData, true); 
		// 	});

		// 	$modalWrapper.off('click', '.schedule-plus').on('click', '.schedule-plus', function () {
		// 		const year = weekday[0].getFullYear();
		// 		const month = String(weekday[0].getMonth() + 1).padStart(2, '0');
		// 		const day = String(weekday[0].getDate()).padStart(2, '0');
		// 		var startDate = `${year}-${month}-${day} 12:00`;
		// 		var endDate = `${year}-${month}-${day} 13:00`;
		// 		var date = [startDate, endDate];
		// 		showCalendarModalEdit(pid, 0, date);
		// 	});
		// }

		function buildFcEvents(events) {
			function addDaysStr(ymd, days) {
				// ymd가 없거나 이상하면 오늘을 기준으로 보정
				if (!ymd || typeof ymd !== 'string' || ymd.length < 8) {
				const t = new Date();
				t.setDate(t.getDate() + (days || 0));
				const yy = t.getFullYear();
				const mm = String(t.getMonth() + 1).padStart(2, '0');
				const dd = String(t.getDate()).padStart(2, '0');
				return `${yy}-${mm}-${dd}`;
				}
				const [y, m, d] = ymd.split('-').map(Number);
				const dt = new Date((y || new Date().getFullYear()), (m ? m - 1 : 0), (d || 1));
				dt.setDate(dt.getDate() + (days || 0));
				const yy = dt.getFullYear();
				const mm = String(dt.getMonth() + 1).padStart(2, '0');
				const dd = String(dt.getDate()).padStart(2, '0');
				return `${yy}-${mm}-${dd}`;
			}

			// 허용: "9:05", "23:45", "23:45:00" (앞뒤 공백 허용)
			const TIME_RX = /^\s*\d{1,2}:\d{2}(?::\d{2})?\s*$/;
			const toHM = (t) => {
				if (!t || typeof t !== 'string') return '00:00';
				const parts = t.trim().split(':');   // ["HH","mm"] 또는 ["HH","mm","ss"]
				const Hn = parseInt(parts[0], 10);
				const Mn = parseInt(parts[1] ?? '0', 10);
				const HH = isFinite(Hn) ? String(Hn).padStart(2, '0') : '00';
				const MM = isFinite(Mn) ? String(Mn).padStart(2, '0') : '00';
				return `${HH}:${MM}`;
			};

			const mapped = (events || []).map(e => {
				let settings = {};
				try { settings = JSON.parse(e?.settings || '{}'); } catch {}

				const isHoliday = e?.seq && String(e.seq).startsWith('holiday_');

				// 날짜 확보: s_date/e_date → start/end → 오늘
				let sDate = (e?.s_date || '').slice(0, 10);
				let eDate = (e?.e_date || '').slice(0, 10);

				if (!sDate && typeof e?.start === 'string') sDate = e.start.slice(0, 10);
				if (!eDate && typeof e?.end   === 'string') eDate = e.end.slice(0, 10);
				if (!sDate) {
				const t = new Date();
				sDate = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
				}
				if (!eDate) eDate = sDate;

				// 시간 정규화
				const sHasTime = TIME_RX.test(e?.s_time || '');
				const eHasTime = TIME_RX.test(e?.e_time || '');
				const sTime = sHasTime ? toHM(e.s_time) : '00:00';
				const eTime = eHasTime ? toHM(e.e_time) : (sHasTime ? toHM(e.s_time) : '00:00');

				// fulltime 플래그
				const fullTFlag = (e?.fulltime === 'Y');

				// 시간이 둘 다 있으면 무조건 timed, 아니면 fullTFlag/날짜 범위로 all-day
				const isTimed = (sHasTime && eHasTime) && !fullTFlag;
				const fullT = !isTimed && (fullTFlag || sDate < eDate);

				// ── 공휴일(배경)
				if (isHoliday) {
				const endPlus1 = addDaysStr(eDate, 1);
				return {
					id: `holiday_${sDate}_${settings.title || e.title}`,
					title: e?.title || settings.title || '',
					start: `${sDate}T00:00`,
					end:   `${endPlus1}T00:00`,
					allDay: true,
					display: 'background',
					classNames: ['holiday-event'],
					start_date: sDate,
					end_date: eDate,
				};
				}

				let startISO, endISO, allDayFlag;

				if (isTimed) {
					allDayFlag = false;
					startISO = `${sDate}T${sTime}`;
					endISO   = `${eDate}T${eTime}`;

					// Invalid Date 방지: 유효하지 않으면 보정
					let s = new Date(startISO);
					let t = new Date(endISO);
					if (isNaN(s.getTime())) s = new Date(`${sDate}T00:00`);
					if (isNaN(t.getTime())) t = new Date(`${eDate}T${eTime || '00:00'}`);

					// end < start → 동일 시각(0-duration)
					if (t.getTime() < s.getTime()) t = new Date(s.getTime());

					// 같은 날짜인데 end가 다음날 00:00 경계로 넘어가면 23:59로 클램프
					const sameYMD = (a, b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
					if (!sameYMD(s, t) && sDate === eDate && t.getHours() === 0 && t.getMinutes() === 0) {
						t = new Date(s); t.setHours(23, 59, 0, 0);
					}

					// (선택) 0-duration 렌더 꼬임 방지 +1분
					if (t.getTime() === s.getTime()) t = new Date(t.getTime() + 60 * 1000);

					// ISO 재조립
					const yy = t.getFullYear();
					const mm = String(t.getMonth() + 1).padStart(2, '0');
					const dd = String(t.getDate()).padStart(2, '0');
					const HH = String(t.getHours()).padStart(2, '0');
					const MI = String(t.getMinutes()).padStart(2, '0');
					endISO = `${yy}-${mm}-${dd}T${HH}:${MI}`;
				} else {
					// all-day: end는 익스클루시브(+1일)
					allDayFlag = true;
					startISO = `${sDate}T00:00`;
					const endPlus1 = addDaysStr(eDate, 1);
					endISO   = `${endPlus1}T00:00`;
				}

				const isMulti = (sDate && eDate && sDate !== eDate) || (allDayFlag && sDate !== eDate);

				return {
				title: e?.title || settings.title || '',
				start: startISO,
				end:   endISO,
				allDay: allDayFlag,
				color: settings.color || '#4789e7',
				multiOrder: isMulti ? 0 : 1,
				memo: e?.memo,
				pid: e?.pid,
				seq: e?.seq,
				s_time: e?.s_time,
				e_time: e?.e_time,
				start_date: sDate,
				end_date: eDate,
				fulltime: e?.fulltime,
				classNames: []
				};
			});

			// 인터페이스 유지
			// console.log(calendarElsettings)
			let pid = null;

			if (Array.isArray(events) && events.length > 0) {
				pid = events[0].pid || null;
			}

			const calendarFlag = (pid && calendarElsettings.get(pid) === true);
			return calendarFlag ? mapped : mapped.filter(ev => ev.classNames.includes('holiday-event'));
		}

		function getClickedDateStrAccurate(info) {
			const stack = (info.jsEvent && document.elementsFromPoint)
				? document.elementsFromPoint(info.jsEvent.clientX, info.jsEvent.clientY)
				: [];

			const cell = stack.find(el => el && el.getAttribute && el.getAttribute('data-date'));

			if (cell) return cell.getAttribute('data-date');

			const byClosest = info.el.closest('.fc-daygrid-day[data-date], .fc-timegrid-col[data-date], [data-date]');
			if (byClosest) return byClosest.getAttribute('data-date');

			return (info.event.startStr || '').split('T')[0];
		}

		function ymKey(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }

		function ymAdd(ym, delta) {
			const [y, m] = ym.split('-').map(Number);
			const n = y * 12 + (m - 1) + delta;
			const yy = Math.floor(n / 12), mm = (n % 12) + 1;
			return `${yy}-${String(mm).padStart(2, '0')}`;
		}

		function monthsBetweenInclusive(sYmd, eYmd) {
			const out = [];
			const [sy, sm] = sYmd.split('-').map(Number);
			const [ey, em] = eYmd.split('-').map(Number);
			let y = sy, m = sm;
			while (y < ey || (y === ey && m <= em)) {
				out.push(`${y}-${String(m).padStart(2, '0')}`);
				m++;
				if (m === 13) { m = 1; y++; }
			}
			return out;
		}

		function invalidateAround(pid, ym) { // ym: 'YYYY-MM'
			const pidMap = monthCache.get(pid);
			if (!pidMap) return;

			const [y, m] = ym.split('-').map(Number);
			const prev = new Date(y, m - 2, 1);
			const cur  = new Date(y, m - 1, 1);
			const next = new Date(y, m, 1);

			[prev, cur, next].forEach(d => {
				const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
				pidMap.delete(key);
			});
		}

		// 서버에서 내려온 3개월치 data를 달별로 분배해서 병합
		function upsertMonthCacheFromServer(pid, serverEvents) {
			if (!serverEvents) return;
			let pidMap = monthCache.get(pid);
			if (!pidMap) {
				pidMap = new Map();
				monthCache.set(pid, pidMap);
			}

			const mapped = buildFcEvents(serverEvents) || [];  // ★ 동일 포맷으로 맞춤
			const bucket = new Map(); // key: 'YYYY-MM' -> ev[]
			for (const ev of mapped) {
				// 시작/끝 계산 (all-day 및 00:00 경계 보정)
				const s0 = new Date(ev.start);
				const e0 = new Date(ev.end);
				const s  = new Date(s0);
				const e  = new Date(e0);

				// 종일(Y) 또는 end가 00:00:00인 경우 표시용 inclusive 보정
				if (ev.fulltime === 'Y' || ev.allDay) {
				e.setDate(e.getDate() - 1);
				} else if (e0.getHours() === 0 && e0.getMinutes() === 0 && e0.getSeconds() === 0) {
				e.setMilliseconds(e.getMilliseconds() - 1);
				}

				const cur = new Date(s.getFullYear(), s.getMonth(), 1);
				const last = new Date(e.getFullYear(), e.getMonth(), 1);
				while (cur <= last) {
				const key = ymKey(cur);
				if (!bucket.has(key)) bucket.set(key, []);
				bucket.get(key).push(ev);
				cur.setMonth(cur.getMonth() + 1);
				}
			}

			for (const [key, arr] of bucket.entries()) {
				const prev = pidMap.get(key) || [];
				const seen = new Set();
				const merged = [];
				for (const item of [...prev, ...arr]) {
				const k = `${item.id || item.seq || item.title}|${item.start}|${item.end}|${item.allDay ? 1 : 0}`;
				if (!seen.has(k)) { seen.add(k); merged.push(item); }
				}
				pidMap.set(key, merged);
			}
		}

		function monthsAround(ym) {
			const [y, m] = ym.split('-').map(Number);
			const prev = new Date(y, m - 2, 1);
			const cur  = new Date(y, m - 1, 1);
			const next = new Date(y, m, 1);
			return [prev, cur, next].map(d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
		}

		// 전/당/다음 달 캐시 무효화
		function invalidateAround(pid, ym) {
			const pidMap = monthCache.get(pid);
			if (!pidMap) return;

			const [y, m] = ym.split('-').map(Number);
			const prev = new Date(y, m - 2, 1);  // 전월
			const cur  = new Date(y, m - 1, 1);  // 당월
			const next = new Date(y, m, 1);      // 다음월

			[prev, cur, next].forEach(d => {
				const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
				pidMap.delete(key);
			});
		}

		function monthsInRange(start, end){
			const arr = [];
			const d = new Date(start.getFullYear(), start.getMonth(), 1);
			while (d <= end) { arr.push(ymKey(d)); d.setMonth(d.getMonth()+1); }
			return arr;
		}

		// 세 달(전월/해당월/다음월)을 한 번에 받아 캐시에 분산 저장
		function fetchMonth(pid, yearMonth, data_type) {
			let pidCache = monthCache.get(pid);
			let pidInflight = inflight.get(pid);
			if (!pidCache) { pidCache = new Map(); monthCache.set(pid, pidCache); }
			if (!pidInflight) { pidInflight = new Map(); inflight.set(pid, pidInflight); }

			// 이미 캐시되어 있으면 재사용
			if (pidCache.has(yearMonth)) return Promise.resolve(pidCache.get(yearMonth));
			// 동일 YM에 대한 진행중 요청이 있으면 그것을 공유
			if (pidInflight.has(yearMonth)) return pidInflight.get(yearMonth);

			const prevYM = ymAdd(yearMonth, -1);
			const nextYM = ymAdd(yearMonth, +1);

			// 🔹 병합 유틸
			const dedupe = (list) => {
				const seen = new Set();
				const out = [];
				for (const ev of list) {
				const k = `${ev.id || ev.seq || ev.title}|${ev.start}|${ev.end}|${ev.allDay ? 1 : 0}`;
				if (!seen.has(k)) { seen.add(k); out.push(ev); }
				}
				return out;
			};
			const mergeSet = (cache, ym, arr) => {
				const prev = cache.get(ym) || [];
				const merged = dedupe(prev.concat(arr || []));
				cache.set(ym, merged);
			};

			const p = new Promise((resolve, reject) => {
				$.ajax({
				url: '/template/get_calendar',
				type: 'POST',
				dataType: 'json',
				data: { sid: b.SID, pid, yearMonth, data_type },
				success: function(raw) {
					checkError(raw);
					// 서버 → FC 이벤트로 변환
					const all = buildFcEvents(raw) || [];

					// 🔹 월 버킷팅
					const buckets = new Map();
					const put = (ym, ev) => {
					if (!buckets.has(ym)) buckets.set(ym, []);
					buckets.get(ym).push(ev);
					};

					for (const ev of all) {
					const sStr = ev.start_date || (ev.start?.slice(0, 10)) || '';
					let eStr   = ev.end_date   || '';

					if (!sStr) continue;

					// end 보정 (종일: exclusive → inclusive / 00:00 경계 보정)
					if (!eStr) {
						if (ev.allDay && ev.end) eStr = addDaysStr(ev.end.slice(0, 10), -1);
						else if (ev.end)         eStr = ev.end.slice(0, 10);
						else                     eStr = sStr;
					} else {
						// 선택: 서버 end_date가 'YYYY-MM-DD' 00:00:00 의미라면 하루 빼기
						// 만약 서버 end_date가 이미 inclusive라면 이 블록은 제거하세요.
						// (현재 로직은 allDay에서만 -1 처리하므로 그대로 두는 게 안전)
					}

					// 🔹 s~e 사이 모든 YM 버킷에 푸시
					const sYM = sStr.slice(0, 7);
					const eYM = eStr.slice(0, 7);
					for (const ym of monthsBetweenInclusive(sYM, eYM)) {
						put(ym, ev);
					}
					}

					// 🔹 set → mergeSet 로 변경 (덮어쓰기 금지)
					mergeSet(pidCache, prevYM,   buckets.get(prevYM));
					mergeSet(pidCache, yearMonth, buckets.get(yearMonth));
					mergeSet(pidCache, nextYM,   buckets.get(nextYM));

					// inflight 해제 (요청 공유했던 3개월 키 모두 제거)
					pidInflight.delete(prevYM);
					pidInflight.delete(yearMonth);
					pidInflight.delete(nextYM);

					resolve(pidCache.get(yearMonth));
				},
				error: function(xhr, status, err) {
					pidInflight.delete(prevYM);
					pidInflight.delete(yearMonth);
					pidInflight.delete(nextYM);
					reject(err);
				}
				});
			});

			// 동일 요청 공유 (3개월 모두 같은 Promise 공유)
			pidInflight.set(prevYM, p);
			pidInflight.set(yearMonth, p);
			pidInflight.set(nextYM, p);

			return p;
		}

		function calendarShow(elsettings) {
			return (
				property.UMEMBER.check_adm == true || 
				property.UMEMBER.check_uadm == true || 
				elsettings.read_chmod == 'all' || 
				(elsettings.read_chmod == 'admin' && property.UMEMBER.check_adm == true) || 
				(elsettings.read_chmod == 'admin' && property.UMEMBER.check_uadm == true) || 
				(elsettings.read_chmod == 'member' && property.UMEMBER.check_login == true) 
			);
		}

		// 주/일 캘린더 공휴일 추가
		function headerRoot(view) {
			if (view && view.calendar && view.calendar.el) return view.calendar.el;
			if (view && view.el) return view.el;
			return document;
		}
		function fmtDate(d) {
			const y = d.getFullYear();
			const m = String(d.getMonth() + 1).padStart(2, '0');
			const dd = String(d.getDate()).padStart(2, '0');
			return `${y}-${m}-${dd}`;
		}
		function stripTime(d) {
			if (!(d instanceof Date)) return null;
			return new Date(d.getFullYear(), d.getMonth(), d.getDate());
		}
		function clearHolidayHeaderLabels(view) {
			const root = headerRoot(view);
			const header = root.querySelector('.fc-col-header');
			if (!header) return;
			header.querySelectorAll('.holiday-label').forEach(n => n.remove());
			header.querySelectorAll('.fc-col-header-cell-cushion.holiday-box')
					.forEach(el => el.classList.remove('holiday-box'));
		}
		function addHolidayHeaderLabel(view, dateStr, title) {
			const root = headerRoot(view);
			const header = root.querySelector('.fc-col-header');
			if (!header) return;

			const th = header.querySelector(`[data-date="${dateStr}"]`);
			if (!th) return;

			const inner = th.querySelector('.fc-scrollgrid-sync-inner') || th;

			const cushion =
				inner.querySelector('.fc-col-header-cell-cushion') ||
				th.querySelector('.fc-col-header-cell-cushion') ||
				inner; 
			if (cushion && !cushion.classList.contains('holiday-box')) {
				cushion.classList.add('holiday-box');
			}

			const exists = Array.from(inner.querySelectorAll('.holiday-label'))
				.some(el => el.textContent === (title || ''));
			if (!exists) {
				const label = document.createElement('span');
				label.className = 'holiday-label';
				label.textContent = title || '';
				inner.appendChild(label);
			}
		}
		function isHolidayEvent(ev) {
			const classes = ev.classNames || ev.extendedProps?.classNames || [];
			const hasHoliday = Array.isArray(classes) ? classes.includes('holiday-event') : (typeof classes === 'string' && classes.indexOf('holiday-event') > -1);
			return hasHoliday && ev.display === 'background';
		}
		function rebuildHolidayHeaderLabels(calendar) {
			const view = calendar.view;
			const vt = view?.type;
			if (!(vt === 'timeGridWeek' || vt === 'timeGridDay')) {
				clearHolidayHeaderLabels(view);
				return;
			}

			const visibleStart = stripTime(view.activeStart);
			const visibleEnd   = stripTime(view.activeEnd); 
			if (!visibleStart || !visibleEnd) return;

			clearHolidayHeaderLabels(view);

			const map = {}; 

			calendar.getEvents().forEach(ev => {
				if (!isHolidayEvent(ev)) return;

				const evStart = stripTime(ev.start);
				if (!evStart) return; 

				let evEnd = stripTime(ev.end);
				if (!evEnd) {
					evEnd = new Date(evStart);
					evEnd.setDate(evEnd.getDate() + 1);
				}

				const s = new Date(Math.max(evStart.getTime(), visibleStart.getTime()));
				const e = new Date(Math.min(evEnd.getTime(), visibleEnd.getTime()));
				if (s >= e) return;

				for (let d = new Date(s); d < e; d.setDate(d.getDate() + 1)) {
				const dateStr = fmtDate(d);
				(map[dateStr] ||= new Set()).add(ev.title || '');
				}
			});

			Object.entries(map).forEach(([dateStr, titles]) => {
				titles.forEach(title => addHolidayHeaderLabel(view, dateStr, title));
			});
		}
		function setupHolidayHeaderHooks(calendar) {
			let t;
			const refresh = () => {
				clearTimeout(t);
				t = setTimeout(() => requestAnimationFrame(() => {
				rebuildHolidayHeaderLabels(calendar);
				rebuildMonthHolidayBoxes(calendar);
				}), 30);
			};

			calendar.on('datesSet',   refresh);
			calendar.on('eventAdd',   refresh);
			calendar.on('eventChange',refresh);
			calendar.on('eventRemove',refresh);
			calendar.on('loading', (isLoading) => { if (!isLoading) refresh(); });

			requestAnimationFrame(refresh);
		}
		//월간 공휴일
		function clearMonthHolidayBoxes(view) {
		const root = headerRoot(view);
		if (!root) return;
		root.querySelectorAll('.fc-daygrid-day-top.holiday-box')
			.forEach(n => n.classList.remove('holiday-box'));
		}

		function rebuildMonthHolidayBoxes(calendar) {
			const view = calendar.view;
			if (!view || !view.type.startsWith('dayGrid')) {
				clearMonthHolidayBoxes(view);
				return;
			}

			const locale = calendar.getOption("locale");
			if (locale != "ko") {
				clearMonthHolidayBoxes(view);
				return;
			}

			const visibleStart = stripTime(view.activeStart);
			const visibleEnd   = stripTime(view.activeEnd); 
			if (!visibleStart || !visibleEnd) return;

			clearMonthHolidayBoxes(view);

			const hasHolidayMap = {}; 
			calendar.getEvents().forEach(ev => {
				if (!isHolidayEvent(ev) || !ev.start) return;

				const evStart = stripTime(ev.start);
				let evEnd     = stripTime(ev.end);
				if (!evEnd) { evEnd = new Date(evStart); evEnd.setDate(evEnd.getDate() + 1); }

				const s = new Date(Math.max(evStart.getTime(), visibleStart.getTime()));
				const e = new Date(Math.min(evEnd.getTime(),   visibleEnd.getTime()));
				if (s >= e) return;

				for (let d = new Date(s); d < e; d.setDate(d.getDate() + 1)) {
				hasHolidayMap[fmtDate(d)] = true;
				}
			});

			const root = headerRoot(view);
			root.querySelectorAll('.fc-daygrid-day').forEach(td => {
				const dateStr = td.getAttribute('data-date');
				if (!dateStr) return;
				const top = td.querySelector('.fc-daygrid-day-top');
				if (!top) return;
				if (hasHolidayMap[dateStr]) top.classList.add('holiday-box');
			});
		}

		function fmt(dt) {
			const y  = dt.getFullYear();
			const m  = String(dt.getMonth() + 1).padStart(2, '0');
			const d  = String(dt.getDate()).padStart(2, '0');
			const hh = String(dt.getHours()).padStart(2, '0');
			const mm = String(dt.getMinutes()).padStart(2, '0');
			return `${y}-${m}-${d} ${hh}:${mm}`;
		}

		function toYMDLocal(d) {
			if (!d) return '';
			const yy = d.getFullYear();
			const mm = String(d.getMonth() + 1).padStart(2, '0');
			const dd = String(d.getDate()).padStart(2, '0');
			return `${yy}-${mm}-${dd}`;
		}


		function initCalendar(pid, c, retryCount = 0) {
			var c = (typeof c != 'undefined') ? c : '';
			// console.log(pid);
			const MAX_RETRIES = 5;
			var containerEl = document.querySelector('.userEL' + pid + ' .calendar-container');
			var lang = document.querySelector('.calendar[data-id="' + pid + '"]').classList.contains('en');
    
			var language = 'ko';
			if(lang) language = 'en';
			else language = 'ko';

			if (!containerEl) {
				if (retryCount < MAX_RETRIES) {
					setTimeout(() => initCalendar(pid, c, retryCount + 1), 300);
				} else {
					console.warn('initCalendar: containerEl을 찾을 수 없어 초기화를 중단합니다.');
				}
				return;
			}

			containerEl.innerHTML = '';

			var calendarEl = document.createElement('div');
			calendarEl.id = 'fc-calendar-' + pid;
			containerEl.appendChild(calendarEl);

			var instance = $.cl_calendar.instances[pid],
				maxEvent = parseInt(containerEl.getAttribute('data-view')),
				elsettings = '',
				view_mode = 'dayGridMonth'; // 기본값

			elsettings = JSON.parse(c.elsettings);
			if(elsettings.open_mwd == 'month') view_mode = 'dayGridMonth';
			else if(elsettings.open_mwd == 'week') view_mode = 'timeGridWeek';
			else if(elsettings.open_mwd == 'day') view_mode = 'timeGridDay';

			const color = elsettings.google_color ? elsettings.google_color.trim() : '#4789e7';
			googleColor.set(pid, color);
			// console.log(`pid:${pid} => color:${color}`);

			if(view_mode == 'timeGridWeek' && window.innerWidth < 768) {
				view_mode = 'dayGridMonth';
			}

			//구글캘린더 연동
			const googleShow = (calendarElsettings.get(pid) === true);
			const eventSources = [
				function(fetchInfo, success, failure) {
					const data_type = ($('.userEL' + pid).attr('data-modoo-type')) || '';
					const keys = monthsInRange(fetchInfo.start, fetchInfo.end); // YYYY-MM 배열

					// 각 월을 fetchMonth로 보장(캐시가 있으면 내부에서 스킵하게 구현)
					Promise.all(
						keys.map(k => fetchMonth(pid, k, data_type))
					)
					.then(() => {
						// 캐시에서 해당 범위의 이벤트 전부 모으기
						const pidCache = monthCache.get(pid) || new Map();
						const all = [];
						keys.forEach(k => {
							const arr = pidCache.get(k);
							if (arr && arr.length) all.push(...arr);
						});

						const src = all;

						const seen = new Set();
						const uniq = [];
						for (const ev of src) {
							const key = `${ev.id || ev.seq || ev.title}|${ev.start}|${ev.end}|${ev.allDay ? 1 : 0}`;
							if (!seen.has(key)) {
								seen.add(key);
								uniq.push(ev);
							}
						}

						success(uniq);
					})
					.catch(failure);
				}
			];

			// ✅ 2️⃣ 조건문으로 구글 캘린더/공휴일 캘린더를 추가
			const userCalendarId = elsettings.google_id; // 사용자 입력 또는 DB값
			const google_color = elsettings.google_color;
			const holidayCalendarId = 'ko.south_korea#holiday@group.v.calendar.google.com';
			const apiKey = elsettings.google_api;
			const googleSyncOn = String(elsettings.google_sync || '0') === '1';

			function fmtHHMM(date) {
				if (!date) return '';
				const hh = String(date.getHours()).padStart(2, '0');
				const mm = String(date.getMinutes()).padStart(2, '0');
				return `${hh}:${mm}`;
			}

			if (googleSyncOn && userCalendarId && userCalendarId.trim() !== '' && apiKey && googleShow) {
				eventSources.push({
					// 🔹 gcal 플러그인 대신 직접 Google Calendar API 호출
					events: function(fetchInfo, success, failure) {
						const params = new URLSearchParams({
							key: apiKey,
							timeMin: fetchInfo.startStr,
							timeMax: fetchInfo.endStr,
							singleEvents: 'true',
							orderBy: 'startTime'
						});

						const url = `https://www.googleapis.com/calendar/v3/calendars/${
							encodeURIComponent(userCalendarId)
						}/events?${params.toString()}`;

						fetch(url)
							.then(res => {
								if (!res.ok) throw new Error('Google Calendar API error: ' + res.status);
								return res.json();
							})
							.then(data => {
								const items = data.items || [];
								const googleColorHex = google_color || '#4789e7';

								const fcEvents = items
									.filter(ev => ev.visibility !== 'private')  // 비공개는 아예 제외
									.map(ev => {
										const isAllDay = !!ev.start.date;
										const startStr = ev.start.dateTime || ev.start.date;
										const endStr   = (ev.end && (ev.end.dateTime || ev.end.date)) || startStr;

										const start = startStr ? new Date(startStr) : null;
										const end   = endStr   ? new Date(endStr)   : null;

										let start_date = '',
											end_date   = '',
											s_time     = '',
											e_time     = '',
											fulltime   = isAllDay ? 'Y' : 'N',
											memo       = '';

										if (start) {
										start_date = fmtDate(start);

										if (isAllDay) {
											if (end) {
											const d = new Date(end);
											d.setDate(d.getDate() - 1);
											end_date = fmtDate(d);
											} else {
											end_date = start_date;
											}
											s_time = '';
											e_time = '';
										} else {
											end_date = end ? fmtDate(end) : start_date;
											s_time   = fmtHHMM(start);
											e_time   = end ? fmtHHMM(end) : '';
										}
										}

										// 🔹 제목 없는 이벤트 처리
										const hasTitle = ev.summary && ev.summary.trim().length > 0;
										const title    = hasTitle ? ev.summary.trim() : (language == 'ko') ? '(제목 없음)' : '(No title)';

										// description → memo
										memo = (ev.description && typeof ev.description === 'string')
										? ev.description
										: '';

										const googleColorHex = google_color || '#4789e7';

										return {
											id: ev.id,
											title,                 // ✅ 여기서 (제목 없음)까지 세팅
											start: startStr,
											end: endStr,
											allDay: isAllDay,
											backgroundColor: googleColorHex,
											borderColor: googleColorHex,
											extendedProps: {
												...ev,
												isGoogle: true,
												start_date,
												end_date,
												s_time,
												e_time,
												fulltime,
												memo,
												backgroundColor: googleColorHex
											}
										};
									});

								success(fcEvents);
							})
							.catch(err => {
								console.error('Google Calendar fetch error', err);
								failure(err);
							});
					},

					// 아래 옵션들은 그대로 유지해도 됨
					color: google_color || '#4789e7',
					className: 'personal-events'
				});
			}

			var calendar = new FullCalendar.Calendar(calendarEl, {
				initialView: view_mode,
				eventSources: eventSources,
				locale: language,
				locales: [
					{
						code: 'en',
						buttonText: {
							today: 'Today',
							month: 'Month',
							week: 'Week',
							day: 'Day',
							list: 'List',
							// 뷰별로 더 구체화도 가능
							dayGridMonth: 'Month',
							timeGridWeek: 'Week',
							timeGridDay: 'Day',
							listWeek: 'List',
						}
						},
						{
						code: 'ko',
						buttonText: {
							today: '오늘',
							month: '월',
							week: '주',
							day: '일',
							list: '목록',
							dayGridMonth: '월',
							timeGridWeek: '주',
							timeGridDay: '일',
							listWeek: '목록',
						}
					}
				],
				selectable: true,
				fixedWeekCount: false,
				showNonCurrentDates: true,
				eventDisplay: 'block',
				contentHeight: 'auto',
				expandRows: true,
				headerToolbar: {
					left: 'dayGridMonth,timeGridWeek,timeGridDay',
					center: 'prev,title,next',
					right: 'today'
				},
				nowIndicator: true,
				windowResize: function(arg) {
					const cal = arg.view.calendar;
					const isWeek = arg.view.type === 'timeGridWeek';
					const w = window.innerWidth;

					if (w <= 768 && isWeek) {
						cal.changeView('dayGridMonth');
					}
				},
				views: {
					dayGridMonth: {
						// dayMaxEventRows: maxEvent,
                		dayMaxEvents: maxEvent, 
						moreLinkDidMount: function(args) { args.el.removeAttribute('title'); },
						moreLinkContent: function(args) { 
							var locale = args.view.calendar.getOption("locale");
							if (locale === "ko") {
								return { html: `+${args.num}개<span class="more"> 더보기</span>` };
							} else {
								return { html: `+${args.num} <span class="more">more</span>` };
							}
						},
						moreLinkClick: function(info) {
							var locale = info.view.dateEnv.locale.codes[0];
							info.jsEvent.preventDefault();
							info.jsEvent.stopPropagation();
							const dateObj = info.date;
							var weekdayStr = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][dateObj.getDay()];
							if(locale == 'ko') weekdayStr = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][dateObj.getDay()];
							else weekdayStr = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dateObj.getDay()];
							var weekday = [dateObj, weekdayStr];
							const events = info.allSegs.map(seg => seg.event);

							openMoreEventsModal(pid, events, weekday);

						},
					},
					timeGridWeek: {
						slotEventOverlap: false, 
						eventOverlap: false,
						eventMaxStack: 10,
                		moreLinkContent() { return { html: '' } },
						titleFormat: function(arg) {
							const start = new Date(arg.date.marker);
							const end = new Date(start);
							end.setDate(end.getDate() + 6);
							end.setHours(23, 59, 59, 999);

							const now = new Date();

							const baseDate = (now >= start && now <= end) ? now : start;

							const locale = (arg.localeCodes && arg.localeCodes[0]) || "en";

							if (locale === "ko") {
								const y = baseDate.getFullYear();
								const m = String(baseDate.getMonth() + 1).padStart(2, "0");
								return `${y}년 ${m}월`;
							} else {
								return new Intl.DateTimeFormat(locale, {
								month: "long",
								year: "numeric",
								}).format(baseDate);
							}
						},
						dayHeaderContent: function(arg) {
							var d = arg.date?.marker || arg.date;
							var locale = arg.view.dateEnv.locale.codes[0];
							if (locale == 'ko') {
								const dayNumber = d.getDate();
								const weekDayKo = new Intl.DateTimeFormat('ko', { weekday: 'short' }).format(d);
								return {
									html: `<span class="round">${dayNumber}</span> ${weekDayKo}`,
								};
							} else {
								const dayNumber = d.getDate();
								const weekDayEn = new Intl.DateTimeFormat('en', { weekday: 'short' }).format(d);
								return {
									html: `<span class="round">${dayNumber}</span> ${weekDayEn}`,
								};
							}
						}
					},
					timeGridDay: {
						slotEventOverlap: false, 
						eventOverlap: false,
						eventMaxStack: 10,
                		moreLinkContent() { return { html: '' } },
						titleFormat: { year: 'numeric', month: 'long' },
						dayHeaderContent: function(arg) {
							const dateObj = arg.date; 
							const dayNumber = dateObj.getDate(); 

							var locale = arg.view.dateEnv.locale.codes[0];
							if (locale === "ko") {
								const weekNames = ["일", "월", "화", "수", "목", "금", "토"];
								const weekDay = weekNames[dateObj.getDay()];
								return {
									html: `<span class="round">${dayNumber}</span> ${weekDay}`,
								};
							} else {
								const weekDay = new Intl.DateTimeFormat("en", { weekday: "short" }).format(dateObj);
								return {
									html: `<span class="round">${dayNumber}</span> ${weekDay}`,
								};
							}
						}
					},
					timeGrid: {
                		allDayText: (!lang) ? '하루종일' : 'All day'
            		}
				},
				// events: function(fetchInfo, success, failure) {
				// 	const data_type = ($('.userEL' + pid).attr('data-modoo-type')) || '';
				// 	const keys = monthsInRange(fetchInfo.start, fetchInfo.end); // YYYY-MM 배열

				// 	// 각 월을 fetchMonth로 보장(캐시가 있으면 내부에서 스킵하게 구현)
				// 	Promise.all(
				// 		keys.map(k => fetchMonth(pid, k, data_type))
				// 	)
				// 	.then(() => {
				// 		// 캐시에서 해당 범위의 이벤트 전부 모으기
				// 		const pidCache = monthCache.get(pid) || new Map();
				// 		const all = [];
				// 		keys.forEach(k => {
				// 			const arr = pidCache.get(k);
				// 			if (arr && arr.length) all.push(...arr);
				// 		});

				// 		const src = all;

				// 		const seen = new Set();
				// 		const uniq = [];
				// 		for (const ev of src) {
				// 			const key = `${ev.id || ev.seq || ev.title}|${ev.start}|${ev.end}|${ev.allDay ? 1 : 0}`;
				// 			if (!seen.has(key)) {
				// 				seen.add(key);
				// 				uniq.push(ev);
				// 			}
				// 		}

				// 		success(uniq);
				// 	})
				// 	.catch(failure);
				// },
				eventOrder: ['multiOrder', 'start', 'duration', 'title'],
				// eventOrder: 'start',
				eventDidMount: function(info) {
					// 구글 이벤트만 색 덧칠
					if (info.event.extendedProps?.isGoogle) {
						const col = (googleColor && googleColor.get(pid)) || '';
						if (col) {
							info.el.style.backgroundColor = col;
							info.el.style.borderColor = col;

							// 월간 뷰의 작은 점에도 반영 (dot 모드일 경우)
							const dot = info.el.querySelector('.fc-daygrid-event-dot');
							if (dot) {
								dot.style.backgroundColor = col;
								dot.style.borderColor = col;
							}
						}
					}

					if (info.event.display === 'background' && info.event.classNames.includes('holiday-event')) {
						const viewType = info.view.type;
						if (viewType === 'timeGridWeek' || viewType === 'timeGridDay') {
							const start = new Date(info.event.start);
							const end   = new Date(info.event.end);
							for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
								const y = d.getFullYear();
								const m = String(d.getMonth() + 1).padStart(2, '0');
								const day = String(d.getDate()).padStart(2, '0');
								const dateStr = `${y}-${m}-${day}`;
								addHolidayHeaderLabel(info.view.el, dateStr, info.event.title || '');
							}
						}

						const cell = info.el.closest('.fc-daygrid-day');
						if (cell) {
							const harnessCount = cell.querySelectorAll('.fc-daygrid-bg-harness').length;
							if (harnessCount > 1) {
								const labels = cell.querySelectorAll('.holiday-label');
								labels.forEach((label, idx) => { label.classList.add(`multi_${idx + 1}`); });
							}
						}
					}

					if (info.event.extendedProps.seq) {
						info.el.setAttribute('data-seq', info.event.extendedProps.seq);
					}

					const durationHours = (info.event.end - info.event.start) / (1000 * 60 * 60);
					if (durationHours > 1) {
						const afterDiv = document.createElement('div');
						afterDiv.classList.add('event-overlay');
						afterDiv.style.position = 'absolute';
						afterDiv.style.top = '50px'; 
						afterDiv.style.left = '0';
						afterDiv.style.right = '0';
						afterDiv.style.height = `calc(100% - 50px)`;
						// afterDiv.style.backgroundColor = '#4789e71a';
						afterDiv.style.pointerEvents = 'none';
						info.el.appendChild(afterDiv);
					}
				},
				dateClick: function(info) {
					// console.log('dateClick');

					//현재시간기준 30분단위로 시작시간 설정
					const STEP_MIN = 30;

					function ceilToNextSlot(base, stepMin) {
						const d = new Date(base);
						d.setSeconds(0,0);
						let m = d.getMinutes();
						const r = m % stepMin;
						if (r !== 0) m += (stepMin - r);
						else m += stepMin;
						if (m >= 60) { d.setHours(d.getHours()+1); m -= 60; }
						d.setMinutes(m);
						return d;
					}

					const start = new Date(info.date);
					let time;

					if (info.view.type === 'dayGridMonth') {
						const next = ceilToNextSlot(new Date(), STEP_MIN);
						const s = new Date(
							start.getFullYear(), start.getMonth(), start.getDate(),
							next.getHours(), next.getMinutes(), 0, 0
						);
						const e = new Date(s); e.setHours(e.getHours() + 1);
						time = [fmt(s), fmt(e), 0];
					} else {
						const s = new Date(info.start);
						const e = new Date(info.start); e.setMinutes(e.getMinutes() + 30);
						const isAllDay = (info.startStr.includes('T')) ? 0 : 1;
						time = isAllDay ? [info.startStr, info.startStr, 1] : [fmt(s), fmt(e), 0];
					}
					if(isMobile() && (property.UMEMBER.check_adm || property.UMEMBER.check_uadm))  showCalendarModalEdit(pid, 0, time);
				},
				select: function(info) {
					// console.log('select');

					//현재시간기준 30분단위로 시작시간 설정
					const STEP_MIN = 30;

					function ceilToNextSlot(base, stepMin) {
						const d = new Date(base);
						d.setSeconds(0,0);
						let m = d.getMinutes();
						const r = m % stepMin;
						if (r !== 0) m += (stepMin - r);
						else m += stepMin;
						if (m >= 60) { d.setHours(d.getHours()+1); m -= 60; }
						d.setMinutes(m);
						return d;
					}

					const start = new Date(info.start);
					let time;

					if (info.view.type === 'dayGridMonth') {
						const next = ceilToNextSlot(new Date(), STEP_MIN); 
						const s = new Date(
							start.getFullYear(), start.getMonth(), start.getDate(),
							next.getHours(), next.getMinutes(), 0, 0
						);
						const e = new Date(s); e.setHours(e.getHours() + 1);
						time = [fmt(s), fmt(e), 0];
					} else {
						const s = new Date(info.start);
						const e = new Date(info.start); e.setMinutes(e.getMinutes() + 30);
						const isAllDay = (info.startStr.includes('T')) ? 0 : 1;
						time = isAllDay ? [info.startStr, info.startStr, 1] : [fmt(s), fmt(e), 0];
					}
					if(!isMobile() && property.UMEMBER.check_adm || property.UMEMBER.check_uadm) showCalendarModalEdit(pid, 0, time);
				},
				eventClick: function(info) {
					info.jsEvent.preventDefault();
            		info.jsEvent.stopPropagation();
					var locale = info.view.dateEnv.locale.codes[0];
					const clickedDateStr = getClickedDateStrAccurate(info);
					const clickedDate = new Date(clickedDateStr);
					var weekdayStr = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][clickedDate.getDay()];
					if(locale == 'ko') weekdayStr = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][clickedDate.getDay()];
					else weekdayStr = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][clickedDate.getDay()];
					const weekday = [clickedDate, weekdayStr];

					const calendar = info.view.calendar;
					const allEvents = calendar.getEvents();

					const eventsOnSameDay = allEvents.filter(ev => {

						const isGoogle = !!ev.extendedProps?.isGoogle;

						if (isGoogle) {
							// ---- 구글 이벤트 전용 날짜 계산 (로컬 기준) ----
							const s = ev.start ? new Date(ev.start) : null;
							let   e = ev.end   ? new Date(ev.end)   : null;

							if (!s) return false;

							// end 없으면 start와 같은 날로 취급
							if (!e) e = new Date(s);

							// allDay 인 경우, FullCalendar는 end를 "exclusive"로 쓰므로 마지막 날 = end - 1일
							if (ev.allDay && ev.end) {
								e.setDate(e.getDate() - 1);
							}

							const startStr = toYMDLocal(s);   // ✅ 로컬 날짜
							const endStr   = toYMDLocal(e);   // ✅ 로컬 날짜

							return (clickedDateStr >= startStr && clickedDateStr <= endStr);
						}

						// ---- 기존(내부) 이벤트 로직 그대로 유지, 날짜 계산만 toYMDLocal로 정리 ----
						const startStrBase = (ev.extendedProps.start_date || ev.startStr || '').split('T')[0];

						let startStr = startStrBase;
						if (!startStr && ev.start) {
							startStr = toYMDLocal(ev.start);   // 안전장치
						}

						let endInclStr;
						if (ev.extendedProps.end_date) {
							endInclStr = ev.extendedProps.end_date;
						} else if (ev.allDay) {
							if (ev.end) {
								const dayDiff = Math.ceil((ev.end - ev.start) / 86400000);
								if (dayDiff >= 2) {
									const d = new Date(ev.end);
									d.setDate(d.getDate() - 1);
									endInclStr = toYMDLocal(d);     // ✅ 여기서도 toISOString 대신 로컬
								} else {
									endInclStr = startStr;
								}
							} else {
								endInclStr = startStr;
							}
						} else if (ev.end) {
							// timed 이벤트는 endStr도 로컬 기준으로
							endInclStr = toYMDLocal(ev.end);
						} else {
							endInclStr = startStr;
						}

						return clickedDateStr >= startStr && clickedDateStr <= endInclStr;
					});

					openMoreEventsModal(pid, eventsOnSameDay, weekday);
				},
				eventContent: function(arg) {
					var locale = arg.view.dateEnv.locale.codes[0];
					const noTitleText = (locale === 'ko') ? '(제목 없음)' : '(No title)';

					if (arg.event.classNames.includes('holiday-event')) {
						if (locale === 'ko') {
							const titleText = (arg.event.title && arg.event.title.trim() !== '') ? arg.event.title : noTitleText;
							return { html: `<div class="holiday-label">${titleText}</div>` };
						} else {
							return { html: '' };
						}
					}

					const cal = arg.view.calendar;
					let timeText = '';

					if (!arg.event.allDay) {
						const start = arg.event.start;
						const end = arg.event.end;
						const fmtOpts = {
							hour: 'numeric',
							minute: '2-digit',
							meridiem: 'short',
							hour12: true
						};

						if (end && end.getTime() !== (start?.getTime() ?? 0)) {
							timeText = cal.formatRange(start, end, fmtOpts);
						} else if (start) {
							timeText = cal.formatDate(start, fmtOpts);
						}
					}

					const rawTitle = (typeof arg.event.title === 'string') ? arg.event.title : '';
					const titleText = rawTitle.trim() !== 'undefined' ? rawTitle : noTitleText;

					return {
						html: `
						<div class="fc-event-custom">
							<div class="fc-event-title">${titleText}</div>
							${timeText ? `<div class="fc-event-time">${timeText}</div>` : ''}
						</div>
						`
					};
				},
				dayCellContent: function(arg) { return arg.date.getDate(); },
				dayCellDidMount: function(arg) {
					// const dayEvents = arg.view.calendar.getEvents().filter(event => {
					// 	return moment(event.start).format('YYYY-MM-DD') === moment(arg.date).format('YYYY-MM-DD') 
					// 		&& event.classNames.includes('holiday-event');
					// });

					// if (dayEvents.length > 0) {
					// 	const eventsContainer = arg.el.querySelector('.fc-daygrid-day-top');
					// 	if (eventsContainer) {
					// 	eventsContainer.classList.add('holiday-box');
					// 	}
					// }
				},
				datesSet: function(arg) {
					clearHolidayHeaderLabels(arg.view.el);

					if (arg.view.type === 'timeGridWeek' || arg.view.type === 'timeGridDay') {
						const events = arg.view.calendar.getEvents().filter(ev =>
						ev.display === 'background' && ev.classNames.includes('holiday-event')
						);
						for (const ev of events) {
							const start = new Date(ev.start);
							const end   = new Date(ev.end);
							for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
								const y = d.getFullYear();
								const m = String(d.getMonth() + 1).padStart(2, '0');
								const day = String(d.getDate()).padStart(2, '0');
								addHolidayHeaderLabel(arg.view.el, `${y}-${m}-${day}`, ev.title || '');
							}
						}
					}
				}
			});

			calendar.on('datesSet', (arg) => { //월 초기 노출 개수
				// ▼ 부족 월 프리페치 (prev/next 이동 시 캐시에 없는 달만 보충)
				if (!calendar.__prefetching) {
					const keys = monthsInRange(arg.start, arg.end); // ['YYYY-MM', ...]
					const pidMap = monthCache.get(pid) || new Map();
					const missing = keys.filter(k => !pidMap.has(k));

					if (missing.length) {
						calendar.__prefetching = true;
						const dt = ($('.userEL'+pid).attr('data-modoo-type')) || '';
						Promise.all(missing.map(k => fetchMonth(pid, k, dt)))
						.then(() => arg.view.calendar.refetchEvents())
						.finally(() => { calendar.__prefetching = false; });
					}
				}
			});

			calendar.render();
			setupHolidayHeaderHooks(calendar);
			$.cl_calendar.instances[pid].calendar = calendar;

			$(`[data-type="calendar"][data-id="${pid}"]`).addClass('_calendar');
		}//calendar end

		// $('.gallery-item').live('click', function(e) {
		// 	if($(this).find('[attr-flink]').length > 0 ) {
		// 		e.preventDefault();
		// 		return false;
		// 	}

		// 	if($(e.target).hasClass('like') || $(e.target).closest('.figure').hasClass('like')) {
		//         e.preventDefault(); 
		//         return false;
		//     }
			
		// 	var $el = $(this).parents('.element');
		// 	var pid = $el.attr('data-id');
		//     $('.blueimp-gallery').addClass('blueimp-gallery-controls');
		//     $('.blueimp-gallery a.zoom-in').remove();
		// 	$('.blueimp-gallery a.gallery-like').addClass('hide').removeClass('active').removeAttr('data-like');

		// 	var gid = $(this).find('a').attr('data-gallery');
		//     var totalSlide = $(gid).find('.slide').length;
		//     $('.blueimp-gallery .slide-index .total-slide').text(totalSlide);

		//     if($(this).find('a').attr('data-img-original') == 'ON') {
		// 	    $('.blueimp-gallery a.close').after('<a class="zoom-in" data-id="' + pid + '"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M24 22.94l-6.42-6.42C19.08 14.76 20 12.49 20 10c0-5.52-4.48-10-10-10S0 4.48 0 10s4.48 10 10 10c2.49 0 4.76-0.92 6.52-2.42L22.94 24 24 22.94zM1.5 10c0-4.69 3.81-8.5 8.5-8.5 4.69 0 8.5 3.81 8.5 8.5s-3.81 8.5-8.5 8.5C5.31 18.5 1.5 14.69 1.5 10z"/><polygon points="10.75 6 9.25 6 9.25 9.25 6 9.25 6 10.75 9.25 10.75 9.25 14 10.75 14 10.75 10.75 14 10.75 14 9.25 10.75 9.25 "/></svg></a>');
		// 	}
			
		// 	$(gid).off('slide').off('slideend');
		// 	$(gid).on('slide', function (event, index, slide) {
		// 		if($(this).find('a').attr('data-gallery-like') != 'N') $('.blueimp-gallery a.gallery-like').removeAttr('data-like').addClass('hide');
	    //     }).on('slideend', function(event, index, slide){
        // 		$('.blueimp-gallery .slide-index .current-slide').text(index+1);
	    //     	if($(this).find('a').attr('data-gallery-like') != 'N') {
	    //     		var itemSeq = $el.find('.gallery-item').eq(index).attr('data-seq');
		//             if(itemSeq == undefined) {
		//                 itemSeq = $('.galleryPL'+pid+'.gallery-popup .gallery-item[data-index='+index+']').attr('data-seq');
		//             }
		// 			var l_position = setTimeout(function(){
		//                 if(!$(slide).hasClass('slide-loading')) {
		//                     galleryLikePosition(gid, slide, itemSeq);
		//                     clearTimeout(l_position);
		//                 }
		//             }, 600);
	    //     	}
	    //     });
		// 	$('.blueimp-gallery').find('h3.title').html($(this).find('a').attr('data-title'));

		//    	$.cookie('gallery-item', $(this).attr('data-seq'), { path : '/', expires: 12 * 60 * 60 * 1000 });
		//    	if(b.PARENT.prev != null) $('.data-page-prev').addClass('active');
		//    	if(b.PARENT.next != null) $('.data-page-next').addClass('active');
		// 	e.stopPropagation();
		// });

		// $('body').on('click','.blueimp-gallery a.zoom-in', function(e) {
		//     var idx = 0,
		//         eid = $(this).attr('data-id');
		//     $('#gframe-' + eid + ' .slide').each(function(i,v) {
		//         var trans = $(v).attr('style');
		//         if(trans.indexOf('translate(0px, 0px)') > -1 || trans.indexOf('transform: translate(0px) translateZ(0px)') > -1) {
		//             idx=i;
		//         }
		//     });
		//     // var src = $('#gframe-' + eid + ' .slide[data-index="' + idx + '"] > img').attr('src');

		//     // $('.blueimp-gallery a.zoom-in').attr('href',src).attr('target','_blank');
		//     e.stopPropagation();
		// });
``
		$('.element[data-type="contact"] .google-map .gm-fullscreen-control').live('click', function(e) {
			$(this).toggleClass('gm-open');

			if(!$(this).hasClass('gm-open')) {
				var el = $(this).closest('.element').attr('data-el');
				scrollToBlock('.'+el,300);
			}
		});

		$('#mobile-nav .siteLANG.cl-fixbtn.cl-visible .cl-lang').live({
			click: function(e) {
				if($('#mobile-nav .siteLANG.cl-fixbtn.cl-visible .dropdown-menu-wrap').hasClass('open')) {
					$('#mobile-nav #tpl-menu').css({
						'position':'relative',
						'z-index':'-1'
					});
				} else {
					$('#mobile-nav #tpl-menu').css({
						'position':'',
						'z-index':''
					});
				}
			}
		});

		$('#mobile-nav .dropdown-menu-wrap.open').live({
			click: function(e) {
				$('#mobile-nav .menu-has-children .dropdown-menu a').css('pointer-events','');
				$('#mobile-nav .menu-has-children i.fa-chevron-down').css('z-index','')
			}
		});
	

		/* page count */
		if(Object.keys(b.CONTENTS).length) {
			var ps_elupdate = this.contentUpdate(b.CONTENTS),
				vpmode = (typeof $('.mobilepc_ch').attr('data-desktop-option') != 'undefined') ? $('.mobilepc_ch').attr('data-desktop-option') : b.SETTINGS.viewportMode;

			ps_elupdate.done(function(r_data) {
				markPageMoveAOSDrawReady();
				elFooter();
                if(typeof r_data != 'undefined' && typeof r_data.showOnlyFooter != 'undefined' && r_data.showOnlyFooter) {
                	return false;
                }
				if(b.COUNT) {
					if(b.PARENT.mode == 'shopping') {
						if(typeof property.PRODINFO === 'object') $.products.display_info();
						if($('#review-onoff').val() == 'true') $.products.review(b.VIEW,b.PAGE);
						if($('#qna-onoff').val() == 'true') $.products.qna(b.VIEW,b.PAGE);
					} else {
						if(b.VIEW) _this.displayComment();
					}
				}
			
				if(!pageMoveAOSPending) restorePageMoveAOS();
			// }).then(function() {
		        // if(typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
		        // 	console.log(b.SETTINGS.zoom);
		        // 	$.mpcWeb.mpcWebhtml(vpmode,b.CONTENTS,b.SETTINGS.zoom);
		        // }
			}).then(function() {
				if(b.VIEW && b.PARENT.mode != 'shopping') {
					// initViewPageToolbar().then(function(pageToolbar){
	                //     setViewPageToolbar();
	                // });
					initViewPageBottom();
				}
	    	}).then(function() {
                if(typeof b.SETTINGS.hideScrollTop != 'undefined' && b.SETTINGS.hideScrollTop == true)  $('#goto-top').addClass('hide');
				if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
					var ismodeSm = ($('.cl-s-page').hasClass('mode-shopping')) ? true : false;
					if(!ismodeSm && b.ONE && !b.VIEW || b.PAGE == b.MENULINK[0] && !b.VIEW)	setSitePopup();
					$.siteBanner.init(true,true);

					if(b.VALIDTYPE == 'BN' || b.VALIDTYPE == 'SM') {
						if(typeof b.SETTINGS.fnav != 'undefined' && !$.isEmptyObject(b.SETTINGS.fnav) && (typeof b.SETTINGS.qm_onoff == 'undefined')) {
							$.fnav.draw(b.SETTINGS.fnav);
						}
					
						if(typeof b.SETTINGS.qm_onoff != 'undefined' && b.SETTINGS.qm_onoff==true) {	
							var quick_type = ($('body').width() > 768) ? 'pc' : 'mobile';
						
							if(!(b.PARENT.page != null && (quick_type=='mobile'))) {
								if($('.menu-lock-block').length>0) return false;
								if(!(ismodeSm && (quick_type=='mobile'))) {
									$.quickmenu.init(b.SID, b.PUBLISH,quick_type);
									mobileWebQuickmenuPosition(b,quick_type);
								}
								
							}			
						}

					}
				}

				if(typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
					mobileWebfnavCheck(vpmode);
				}

				if($('#page-loading-css').length > 0) {
					if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();
					$('#page-loading-css').remove(); 
				}
	    	});
		} 
		else {
			var checkUrl = b.PAGE.split(","),
				vpmode = '';
				vpmode = $.mpcWeb.mpcGetVpmode(vpmode,b.SETTINGS);

			isMenuLock(function() {
				if(b.SETTINGS.noError404 === true && !(b.MENULIST.indexOf(b.PAGE) > -1) && !b.ONE && !b.VIEW) { // refresh
					window.location.href = '/';
					return false;
				}
				
				if($('#page-loading-css').length > 0) {
					if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();
					$('#page-loading-css').remove(); 
				}

				if(property.ISLOCK == 'false') {
					if(property.COUNT==0) {
						elFooter();
						if(checkUrl[0] == "forum" && b.VIEW) {				
							if(b.VALIDPLAN && b.VALIDTYPE != 'PK' && typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
								$.mpcWeb.mpcWebhtml(vpmode,b.CONTENTS,b.SETTINGS.zoom);
							}
							var ps_fmview = $.forum.view(b.VIEW);
							ps_fmview.done(function(data) {
								if($(`.page-comments[data-id="${b.VIEW}"]`).length == 0) _this.displayComment(data);

								setTimeout(function() {
									if(b.VIEW) setViewPageToolbar();
									if(b.VALIDPLAN && (b.VALIDTYPE == 'BN' || b.VALIDTYPE == 'SM')) {
										if(typeof b.SETTINGS.fnav != 'undefined' && !$.isEmptyObject(b.SETTINGS.fnav) && (typeof b.SETTINGS.qm_onoff == 'undefined')) $.fnav.draw(b.SETTINGS.fnav);
									}
									if(b.VALIDPLAN && b.VALIDTYPE != 'PK' && typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
										$.mpcWeb.mpcWebhtml(vpmode,'',b.SETTINGS.zoom);
										mobileWebfnavCheck(vpmode);
									}
								}, 100);

							}).fail(function(error_msg) {
								// console.log(error_msg);
							});
						}

						if(property.PAGE == 'psearch') {
							vpmode = $.mpcWeb.mpcGetVpmode(vpmode,property.SETTINGS);

							if(b.VALIDPLAN && b.VALIDTYPE != 'PK' && typeof property.SETTINGS.viewportMode != 'undefined' && property.SETTINGS.vpMode_onoff===true) $.mpcWeb.mpcWebhtml(vpmode,property.CONTENTS,property.SETTINGS.zoom);

							setTimeout(function() {
								if(property.VALIDPLAN && (property.VALIDTYPE == 'BN' || property.VALIDTYPE == 'SM')) {
									if(typeof property.SETTINGS.fnav != 'undefined' && !$.isEmptyObject(property.SETTINGS.fnav) && (typeof b.SETTINGS.qm_onoff == 'undefined')) $.fnav.draw(property.SETTINGS.fnav);
								}
								if(typeof property.SETTINGS.viewportMode != 'undefined' && property.SETTINGS.vpMode_onoff===true) {
									mobileWebfnavCheck(vpmode);
								}
							}, 500);
						}

						var ismodeSm = ($('.cl-s-page').hasClass('mode-shopping')) ? true : false;
						if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
							if(!ismodeSm && b.ONE && !b.VIEW || b.PAGE == b.MENULINK[0] && !b.VIEW) setSitePopup(); 
							$.siteBanner.init(true,true);
						}
						if(b.VALIDPLAN && (b.VALIDTYPE == 'BN' || b.VALIDTYPE == 'SM')) {
							if(typeof b.SETTINGS.fnav != 'undefined' && !$.isEmptyObject(b.SETTINGS.fnav) && (typeof b.SETTINGS.qm_onoff == 'undefined')) {
								$.fnav.draw(b.SETTINGS.fnav);
							}

							if(typeof b.SETTINGS.qm_onoff != 'undefined' && b.SETTINGS.qm_onoff==true) {
								var quick_type = ($('body').width() > 768) ? 'pc' : 'mobile';
								if(!(b.PARENT.page != null && (quick_type=='mobile'))) $.quickmenu.init(b.SID, b.PUBLISH,quick_type);
							}
						}

						if(b.VALIDPLAN && b.VALIDTYPE != 'PK' && typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
							$.mpcWeb.mpcWebhtml(vpmode,'',b.SETTINGS.zoom);
							mobileWebfnavCheck(vpmode);
						}

					}
				} else {
					elFooter();
				}
			});
		}

		window._musicUserInteracted = false;
		$(document).one('click scroll touchstart keydown', function() {
			window._musicUserInteracted = true;
		});

	    $(window).load(function() {

	    	$('#no-fouc').css('opacity','1');
	        if(typeof $.cookie('gallery-return-page') != 'undefined' && b.VIEW == '') {
	            restoreGalleryReturnTarget();
	        } else if(typeof $.cookie('gallery-item') != 'undefined' && b.VIEW == '') {
	        	moveGallery($.cookie('gallery-item'));
	        }
	        
	        if(typeof $.cookie('forum_content_view') == 'undefined'){
		        moveScroll(0);
		    }
		    _this.loaded();

            if(b.VALIDPLAN && b.VALIDTYPE != 'PK') {
			    var musicPlay = true;
			    if(typeof b.SETTINGS.musicStop != 'undefined' && (b.SETTINGS.musicStop === true || b.SETTINGS.musicStop == 'true'))
			    	musicPlay = false;

			    if(typeof b.SETTINGS.musicUse != 'undefined' && (b.SETTINGS.musicUse === true || b.SETTINGS.musicUse == 'true')){
 					if( (typeof b.SITELOCK != 'undefined' && b.SITELOCK == 'true' ) || b.certOpenChk == true) {
						musicPlay = false;
					} else {
						$.musicON(musicPlay);
					}				
				}

				// JH 주석1 : 위 내용 주석 후 아래 주석 풀기
				// if(typeof b.SETTINGS.musicUse != 'undefined' && (b.SETTINGS.musicUse === true || b.SETTINGS.musicUse == 'true'))
				// $.musicON(musicPlay);
					
				if(musicPlay == false) $.musicPause();
			}

			var used_disk_value = b.USED_DISK / 1024,
				used_disk = Math.ceil(used_disk_value); // byte으로 가져와서 megsabyte으로 변한다

			if(Number(b.DISK_SPACE) != -1 && (used_disk > b.DISK_SPACE) && (b.MB_LEVEL != 10)) setlimitdiskPopup();

			// menu sidebar - height overflow
			if($('body').width() > 768) {
				$('header.navbar-li:not([data-fixtype]) #fixed-menu > li.dropdown').live({
					mouseenter: function(e) {
						var this_bottom = $(this).find('.cl-icon').position().top + $(this).find('.cl-icon').height();
						$(this).find('.dropdown-menu').css({
							'top': this_bottom+'px',
						});
					},
					mouseleave: function(e) {
						$(this).find('.dropdown-menu').removeAttr('style');
					}
				});

				$('header.navbar-li[data-fixtype] #fixed-menu > li.dropdown').live({
					mouseenter: function(e) {
						var dropdown_cover = '<div class="dropdown_cover"></div>',
							this_bottom = 0,
			                is_fhAlign = (typeof $('.el-menu header.navbar[data-fixtype]').find('.container').attr('data-fh-align') != 'undefined') ? true : false,                         
			                checkSidebar = ($('.el-menu header.navbar').hasClass('sidebar')) ? true : false,
			                $cl_fixbtn = ($('header.navbar[data-fixtype] .cl-fixed-menu .cl-fixbtn.cl-visible').length>0) ? $('header.navbar[data-fixtype] .cl-fixed-menu .cl-fixbtn.cl-visible') : '',
			                visible_aHght = ($(this).find(' > a:visible').length>0) ? $(this).parents('.cl-fixed-menu').find('li.cl-fixbtn').height() : 10;
			                	
						var height_arr = [],
			        		height_max = '';

		        		$cl_fixbtn.find('> a:visible').each(function(){
		        			var fixbtn_height = ($(this).find('.cl-icon').length>0) ? $(this).find('.cl-icon').height() : $(this).height(),
		        				fixbtn_fsize = Number($(this).css('font-size').replace(/px/gi,''));

								// console.log($(this).height());
								// console.log($(this).parents('li.cl-fixbtn').height());
	        				if($(this).height() != $(this).parents('li.cl-fixbtn').height()) {
	        					fixbtn_height = ($(this).find('.cl-icon').height() > $(this).height()) ? $(this).find('.cl-icon').height() : 
		        				(($(this).find('.cl-icon').height() + fixbtn_fsize < $(this).height()) ? fixbtn_fsize : $(this).outerHeight());
	        				} 
		        		
        					height_arr.push(fixbtn_height);
		        		});

		        		height_max = Math.max(...height_arr);
				
						var li_Hght = 0;
						$(this).parents('.cl-fixed-menu').find('li.cl-fixbtn').each(function(i,v){
							var li_display = $(this).css('display');
							if(li_display!='none') {
								li_Hght = Number($(this).height());
								return false;
							}
						});

		        		var li_Hght_half = Number((li_Hght/2).toFixed(0)),
		        			height_max_half = Number((height_max/2).toFixed(0)),
		        			ul_height_max_cal = li_Hght_half - height_max_half;
		        		
		        		ul_height_max_cal = (ul_height_max_cal <= 0 && ul_height_max_cal>-3) ? 0 : ul_height_max_cal;
	        			this_bottom = ul_height_max_cal + Number(height_max.toFixed(0)) + 5;

		             	//if(!is_fhAlign && !checkSidebar && $(this).hasClass('siteLANG')) { this_bottom -= ul_height_max_cal;}

						if(checkSidebar) {
							var fixtype = $('.el-menu header.navbar').attr('data-fixtype'),
								fixtype_check_arr = ['01','02','03','08'];
							this_bottom = ($.inArray(fixtype,fixtype_check_arr)>-1) ? this_bottom : visible_aHght;
						} 
						
						if(!checkSidebar) {
			                $(this).find('.dropdown-menu').before(dropdown_cover);
			            }
					
			            $(this).find('.dropdown-menu').css({
							'top': this_bottom+'px'
						});


					},
					mouseleave: function(e) {
						$(this).find('.dropdown-menu').removeAttr('style');
            			$(this).find('.dropdown_cover').remove();
					}
				});

				$('.sidebar .nav li.dropdown').live({
					mouseenter: function(e) {
						var checkSubMenuPosition = $(this).find('.dropdown-menu').css('position');
						if(checkSubMenuPosition == 'absolute') {
							var this_top = $(this).offset().top - $(document).scrollTop();
							if($(this).closest('header').parent('#element-display').length > 0) this_top -= $(this).closest('header').parent('#element-display').offset().top;
							
							$(this).find('.dropdown-menu').css({
								'position': 'fixed',
								'top': this_top+'px',
								'left': '260px'
							});
						}
					},
					mouseleave: function(e) {
						$(this).find('.dropdown-menu').removeAttr('style');
					}
				});
			} else {
				$('header.navbar-li #fixed-menu > li.dropdown').find('.dropdown-menu').removeAttr('style');
				$('header.sidebar #tpl-menu > li.dropdown').find('.dropdown-menu').removeAttr('style');
			}


			if(typeof $.cookie('ci_goto-gallery') != 'undefined' && $.cookie('ci_goto-gallery')) {
				var goto_gallery = '.element[data-id="' + $.cookie('ci_goto-gallery') + '"]',
					cookie_domain =  (property.HOST.indexOf(':') > -1) ? property.HOST.substring(0,property.HOST.indexOf(':')) : property.HOST;
				if($(goto_gallery).length > 0) {
					scrollToBlock(goto_gallery, 1000);
				}
				$.cookie('ci_goto-gallery', '', { domain: '.' + cookie_domain,expires: -1 });
				$.cookie('ci_goto-gallery-cate', '', { domain: '.' + cookie_domain,expires: -1 });
			}

			if(isAosBlock) {
				$('body,html').addClass('aos-height aos-overflowX');
				if($('header.navbar').hasClass('navbar-fheader')) $.fheader.position();
			} else {
				$('body,html').removeClass('aos-height aos-overflowX');
			}

			if(typeof fbq == 'function' && b.VALIDTYPE == 'SM') {
				if(b.VIEW) {
					var checkProduct = (b.PAGE.match(/^forum,/g) === null && typeof b.PARENT != 'undefined' && typeof b.PARENT.mode != 'undefined' && b.PARENT.mode == 'shopping') ? true : false,
						mn = (b.ONE) ? b.PARENT.opage : b.PARENT.ppage;
					if(checkProduct && typeof callbackEvtViewContent == 'function') callbackEvtViewContent(mn,b.PARENT.seq,b.PARENT.title,$('.total-price').text().replace(/[^0-9]/g,''));
				} else {
					var checkProductList = ($('.element[data-type="gallery"][data-mode="shopping"]').length > 0) ? true : false;
					if(checkProductList && typeof callbackEvtLead == 'function') callbackEvtLead(b.PAGE);
				}
			}

			if(refreshInitialTabmenuPage) {
				if(initialTabmenuPageChanged) {
					var tabmenuEntryUrl = (b.PUBLISH ? '' : '/render') + '/' + b.PAGE;
					window.history.replaceState(null, b.TITLE, tabmenuEntryUrl);
				}
				clearDsgnbody();
				elPush(true);
			}

	    });
    },
    contentUpdate : function(contents) {
    	// console.log(' page draw 01:: contentUpdate');
	    var deferred = $.Deferred();
    	var b = this.b,
    		_this = this,
    		idx = 0;
    	
    	var checkSiteLock = isSitePasswordLock();
		checkSiteLock.then(function() {
			isMenuLock(function() {
				var default_t_css = '', default_m_css  = '';
				var checkGalleryView = (b.VIEW && b.PAGE.match(/^forum,/g) === null) ? true : false,
					page_pos = 0,
					site_settings = (typeof b.SETTINGS != 'undefined' && b.SETTINGS) ? b.SETTINGS : {},
					vpmode = '';
                var is_templates = checkTemplateSite(b.SID);
				vpmode = $.mpcWeb.mpcGetVpmode(vpmode,b.SETTINGS);
				if(b.VALIDPLAN && b.VALIDTYPE != 'PK' && typeof b.SETTINGS.viewportMode != 'undefined' && b.SETTINGS.vpMode_onoff===true) {
					$.mpcWeb.mpcWebhtml(vpmode,b.CONTENTS,b.SETTINGS.zoom);
				}

				if(checkGalleryView) setViewPageStyle();

				var check_modoo = $('.dsgn-body').hasClass('modoo') ? true : false,
					fl_data = {};
					
				if(check_modoo || property?.SETTINGS?.modoo?.floating ) { 
					fl_data = draw_floating();
				}

				$.each(contents, function(i,v) {
		    		page_pos += 1;
					// console.log(`i: ${i}, v: `);console.log(v);
		    		var c = v.element;
		    		var $el = $('.' + c.elname);
					if(c.tabmenu_section_page) $el.attr('data-tabmenu-page', c.tabmenu_section_page);
					var settings = (c.elsettings == '' || typeof c.elsettings == 'undefined') ? {} : $.parseJSON(c.elsettings);
					var block_lang = (typeof settings.blocklang != 'undefined') ? settings.blocklang : LANG;
		    		var msny = (c.feature=='masonry') ? true : false;

					if(c.type == 'video') {
						c.mode = ($el.find('.video-gallery-url').length > 0) ? 'zoom' : 'thumb';
					}

		            //처음 접속 시
		            $el.addClass('el_' + idx)
		            	.addClass('element')
		                .attr('data-id', c.seq)
		                .attr('data-el','el_' + idx)
		                .attr('data-pos', c.pos)
		                .attr('data-name', c.elname)
		                .attr('data-msny', msny)
		                .attr('data-type', c.type)
		                .attr('data-type2', c.type2)
						.attr('data-feature', c.feature)
		                .attr('data-mode', c.mode)
		                .attr('data-width', c.folder)
		                .attr('data-overlap',c.overlap)
		                .attr('data-case', settings?.blockorg || c.name);
					if(c.type == 'form' && typeof c.form_done != 'undefined') $el.attr('data-form-done', c.form_done);

					setBlockAOS($el,{block:settings, skipRefresh:true});

					if($el.hasClass('modoo')) {
						if(window.innerWidth <= 768 && $el.find('._spotHomesite').hasClass('is_bottom')) {
							$el.find('._spotHomesite').removeClass('is_bottom');
						}

						if($el.find('._sectionSpot').hasClass('type_full') && window.innerWidth > 768) {
							var A = $el.find('._areaLogin').length ? true : false,
								C = window.innerHeight;
		
							if (A) {
								C -= 50;
							}
							
							$el.find("._sectionSpot .swiper-wrapper").css("height", C);
							$el.find("._sectionSpot .swiper-slide").css("height", C);
							$el.find("._sectionSpot ._imgCover").css("height", C).each(function(F, G) {
								var D = $(G);
								var E = D.attr("data-lazy-background-img-src");
								D.css({
									backgroundImage: "url(" + E + ")",
									filter: 'progid:DXImageTransform.Microsoft.AlphaImageLoader(src="' + E + '}", sizingMethod="scale")'
								});
							});
							if (!$el.find("._spotHomesite").hasClass("is_bottom")) {
								$el.find("._spotHomesite").css("height", C);
							}
						}
						if($el.find('.page-container-mobile').length > 0) {
							if(window.innerWidth <= 768) $el.find('[data-role="page-container"]._content').hide();
							else $el.find('[data-role="page-container"]._content').show();
						}

						if($el.parents('body').is('.clnav-overlap-OFF') && $el.is('[data-el="el_0"]')) {
							$el.find('._spotHomesite .site_info').append(fl_data.el_html);
						}
					}

					if(c.type == 'contact') {
						setContactSubmitSecurity($el, c.seq, settings, block_lang);
					}


					var tabmenuSectionStart = c.tabmenu_section_start || '';
					var checkPageblock = (c.seq === 'all_products' || (c.orgpos == 1 && c.orgpage)) ? true : false;
					if(tabmenuSectionStart) {
						$el.attr('data-pagename', JSON.parse('"' + tabmenuSectionStart + '"'));
						$el.addClass('link-to-'+JSON.parse('"'+tabmenuSectionStart.replace(/ /g,'-')+'"'));
					}
					if(b.ONE && checkPageblock) {
						$el.attr('data-pagename', JSON.parse('"' + c.orgpage + '"'));
						$el.addClass('link-to-'+JSON.parse('"'+c.orgpage.replace(/ /g,'-')+'"'));
					}

					var checkNotSupported = (!is_templates) ? $.notSupported.check(v.element.type,v.element.type2,v.element.feature) : false;
					if(checkNotSupported) {
						$(`.${v.element.elname}`).html('').attr('class',`hide element ${v.element.elname} el_${idx}`);
						$(`#el_${idx}css, #js_${idx}`).remove();
						idx++;
						return;
					}

					$el.find('video').attr({'playsinline': '','webkit-playsinline': ''});
					if(c.type == 'video' || c.type == 'others') {
						var checkFullscreen = (typeof settings.fullscreen != 'undefined' && settings.fullscreen == 'ON') ? true : false;
						if(checkFullscreen) $el.find('.video-wrap').addClass('video-fullscreen');
					}

		            if($el.length > 1 && c.type == 'showcase') {
			            $($el).each(function(i, v) {
			           		if(i>0) v.dataset['el'] = '';
			            });
		            }
					
					if($el.hasClass('error_404')==false) {
						if($el.hasClass('el-footer')==false) {
							if($el.hasClass('cl-s-product-detail')==false) {
								if(typeof setBlockAOS == 'function') setBlockAOS($el,{block:settings, skipRefresh:true});
								else aosAddblock(site_settings,settings,$el);
							}						
						}
					}

					var data_aos_attr = '';
					if($el.is('[data-aos]')) {
						data_aos_attr = $el.attr('data-aos');
						$el.removeAttr('data-aos');
						$el.addClass('aos-init')
					}

	              	var blocklang = '';
					if(typeof settings.blocklang != 'undefined') {
		                blocklang = settings.blocklang;
		                $el.attr('data-blocklang',blocklang);
		            }

					if (c.type == 'sync') {
						showHideSyncField($el, settings);
	
						var sync_list_total = (typeof v.element.sync !='undefined' && typeof v.element.sync.list != 'undefined' && (v.element.sync.list).length > 0) ? (v.element.sync.list).length : 0;
						if($el.find('.slick-page-label').length > 0) {
							var page_label = sync_list_total;
							if(c.type2 == 'imgpitem' && sync_list_total == 0) page_label = $el.find('.slick .item').length;

							$el.find('.slick-page-label .slick-page-now').text(1);
							$el.find('.slick-page-label .slick-page-total').text(page_label);
						}

						if($el.find('.sync-option').length > 0) {
							var sync_css = CSSJSON.toJSON(htmlspecialchars_decode(c.elcss)),
								sync_s = style.get(sync_css,c.elname);
							if(typeof sync_s.__display_count != 'undefined') {
								var display_cnt = Number(sync_s.__display_count) || 10;
								$el.find(`.sync-item:gt(${display_cnt-1})`).addClass('hide');

								if($el.find('.sync-page-label').length > 0) {
									var sync_p_cnt = $el.find('.sync-row .sync-item').length,
										sync_p_total = Math.ceil(sync_p_cnt / display_cnt);
									$el.find('.sync-page .sync-page-now').text(1);
									$el.find('.sync-page .sync-page-total').text(sync_p_total);
									
									if(sync_p_total == 1) $el.find('.sync-page-wrap').hide();
									else $el.find('.sync-page-wrap').show();
								}
							}
						}

						var sync_loadmore_lang = block_lang;
						if(typeof settings.loadmore_lang != 'undefined' && settings.loadmore_lang && $.inArray(settings.loadmore_lang.toLowerCase(), ['ko','en']) > -1) sync_loadmore_lang = settings.loadmore_lang.toLowerCase();
						$el.find('.sync-page-more-str').text($.lang[sync_loadmore_lang]['config.loadmore']);
					}

					if(checkGalleryView) {
						if(c.page == 'fixedblock_'+b.PARENT.pid) $el.addClass('el-fixedblock');
						else $el.removeClass('el-fixedblock');

						$el.attr('data-pos', page_pos);
						// if(b.LUX && (c.orgpos == '1' || $el.is('.lux-product-block'))) $el.attr('data-ppos', (c.pos*1) + 1);
						// else $el.attr('data-ppos', c.pos);
						$el.attr('data-ppos', c.pos);
						$el.attr('data-posby', c.elnew);
					}

					if(c.type == 'contact' && c.page == 'fixedcontact') {
						$.fixedContact.init($el);
		            }

		            // b.ISLOCK = (!b.VALIDPLAN) ? 'false' : b.ISLOCK;
		            if(b.ISLOCK == 'false') {
						$el.removeClass('hide');
						$el.triggerHandler('showcaseSliderLayoutReady');
					}
		            else $el.addClass('locked');

		            if(c.type == 'forum' || c.type == 'latest' || c.type == 'sync') $el.addClass('preloading');

					var elFonts = $el.css('font-family');
					elFonts = elFonts + ",'Nanum Gothic'";
					var reFonts = elFonts.replace(/"/g, "\'");
					$el.css('font-family',reFonts);

		            //add style
		            var jcss = CSSJSON.toJSON(c.elcss);

					var element_mh = jcss?.children[`.${c.elname}`]?.attributes['min-height'] ?? '';
					if (element_mh && /%$/.test(element_mh)) {
						const converted_mh = element_mh.replace('%', '');
						$el.css('min-height',`${converted_mh}vh`);
					}

		            var elpd = style.getPadding(jcss,c.elname);
		            var pt = parseInt(elpd.top);
		            var pb = parseInt(elpd.bottom);
		                
		            if(pt>0||pb>0){
		                default_t_css = default_t_css + '\n 	.'+c.elname + '{';
		                if(Math.ceil(pt*0.8)>0)
		                default_t_css = default_t_css + 'padding-top: '+Math.ceil(pt*0.8) + 'px!important;';
		                if(Math.ceil(pb*0.8)>0)
		                default_t_css = default_t_css + 'padding-bottom: '+Math.ceil(pb*0.8) + 'px!important;';
		                default_t_css = default_t_css + '}';

		                default_m_css = default_m_css + '\n 	.'+c.elname + '{';
		                if(Math.ceil(pt*0.5)>0)
		                default_m_css = default_m_css + 'padding-top: '+Math.ceil(pt*0.5) + 'px!important;';
		                if(Math.ceil(pb*0.5)>0)
		                default_m_css = default_m_css + 'padding-bottom: '+Math.ceil(pb*0.5) + 'px!important;';
		                default_m_css = default_m_css + '}';
		            }
		            
		            if(idx == Object.keys(b.CONTENTS).length-1){
		                var css = '@media only screen and (max-width:767px) {' + default_t_css + '\n}\n';
		               	css = css + '@media only screen and (max-width:480px) {' + default_m_css + '\n}';

		                if($('#el-paddingcss').length == 0) $('.dsgn-body').find('#el_'+(Object.keys(b.CONTENTS).length-1)+'css').after('<style id="el-paddingcss">'+css+'</style>');
		                else $('#el-paddingcss').append(css);
		            }

		            var settings = (c.elsettings == '' || typeof c.elsettings == 'undefined') ? {} : $.parseJSON(c.elsettings);

					if(typeof settings.bookmark != 'undefined' && settings.bookmark) {
						$el.attr('data-bookmark',c.seq);
					}
					
					if(b.VIEW && (c.type == 'project' || c.type == 'product')) {
						$el.find('.data-page-prev').addClass('active');
						$el.find('.data-page-next').addClass('active');

	                    if(b.PARENT.prev == null) $el.find('.data-page-prev').removeClass('active');
	                    if(b.PARENT.next == null) $el.find('.data-page-next').removeClass('active');

	                    //상세페이지 배경 style 추가
	                    // if(c.type == 'project') setGalleryProjectCss(b.PARENT,b.PARENT['elcss']);	                	
	                }

	                if(b.VIEW) {
		            	var img_onoff = (typeof settings.img_original_display != 'undefined' && settings.img_original_display) ? settings.img_original_display : 'OFF';
		            	$el.find('img[data-attach="true"]').attr('data-img-original',img_onoff);
	                }

					//video block ::: gallery
			        if(c.type == 'video') {
			            if($el.find('.video-gallery-url').length > 0) { //재생방식 : 확대보기 
			                $.each($el.find('.item'),function(i,v){
			                    if(c.mode=='zoom') appendGalleryFrame($(this).parents('.element'),c.seq,c.type);
			                });

		                    // let lsw = document.querySelector('.element[data-id="' + c.seq + '"] .swiper');
		                    // if(lsw && lsw.swiper) {
		                    //     let slider_motion = $('.element[data-id="' + c.seq + '"]').attr('data-slider-motion');

		                    // 	$('#gframe-' + c.seq).on('opened', function(event){
					        //     	console.log('gallery opend', $(this).data('gallery'), typeof $(this).data('gallery').index);
		                    //         if(slider_motion != 'stop') {
		                    //             lsw.swiper.autoplay.stop();
		                    //         }
			                //     }).on('closed', function (event){
					        //     	console.log('gallery closed');
		                    //         if(slider_motion != 'stop') {
		                    //             lsw.swiper.autoplay.start();
		                    //         }
			                //     });
		                    // }
			            }			            

						resizeVideoIframe($el);
			        }

					if(c.type == 'forum') {
						var page_num = 1
						if (typeof $.cookie('forum_' + v.element.seq) != 'undefined' && $.cookie('forum_' + v.element.seq)) {
							page_num = $.cookie('forum_' + v.element.seq);
						} 
						_this.forumUpdate(v.element.seq, page_num, v.view, c.page, v.list);
					} else if(c.type == 'gallery') {
	                    _this.galleryEL[c.seq] = {
	                    	'seq' : c.seq,
	                    	'elname' : c.elname,
	                    	'eltag' : c.eltag,
	                    	'folder' : c.folder,
	                    	'mode' : c.mode,
	                    	'elsettings' : c.elsettings,
	                    	'feature' : c.feature,
	                    	'type' : c.type,
	                    	'type2' : c.type2,
							'searches' : c.searches
	                    };

						_this.galleryUpdate(c,v);
                        if(c.only_category) {
                            localStorage.setItem('searches',JSON.stringify(new Array(c.searches.uri[0])));
                        }

						if (isShoppingGradePriceHidden(c)) {
							$el.find('.figure.price').html('');
						}

						//갤러리블럭 모바일 가로 갯수 설정 시 클래스추가
						var gal_css = CSSJSON.toJSON(htmlspecialchars_decode(c.elcss)),
							gal_s = style.get(gal_css,c.elname),
							gal_case = $el.attr('data-case');
						if(gal_s.__layout_m_on == 1 && gal_case != 'gallery61') {
							$el.addClass('el-col-m'+gal_s.__layout_col_mc);
						} else if(gal_s.__layout_m_on == 1 && gal_case == 'gallery61') {
							$el.addClass('el-col-m'+gal_s.__swiper_view_mc);
						}
					} else if(c.type == 'sync') {
						var sync_source = _this.syncUpdate($el,v.element);
						$el.html(sync_source);

						if($el.find('[data-sync-loop="true"]').length > 0) {
							if(c.type2 == 'tab') $el.find('[data-sync-loop="true"] > li[data-list-no="1"]').attr('data-list-no','');
							if(c.type2 == 'imgpitem' && sync_list_total > 0) $el.find('[data-sync-loop="true"] > li:not([data-idx])').remove();
							$el.find('[data-sync-loop="true"] > li').eq(0).addClass('active').siblings().removeClass('active');
						}
						
					} else if(c.type == 'tabs') {
						// tab block 우선순위 check
						var $tabs = $el.find(".tab-box .tab:not(.hover)"),
							$initial_tab = ($tabs.filter('.checked').length > 0) ? $tabs.filter('.checked').first() : $tabs.filter('.active').first();
						if($initial_tab.length == 0) $initial_tab = $tabs.eq(0);
						if($tabs.filter('.checked').length > 0) {
							$tabs.removeClass('active');
							$initial_tab.addClass('active');
							$el.find('.tab-editor').removeClass('active');
							$el.find('.tab-editor.tabs' + $initial_tab.attr('data-order')).addClass('active');
						}
						var el = $el.attr('data-name'),
							len = $tabs.length,
							motion_style = $el.attr("tab-motion-style"),
							tab_counted = $el.attr("tab-count"),
							mobile_tab_count = $el.attr("mobile-tab-count"),
							tab_count = ($(window).width() < 991) ? ((typeof mobile_tab_count != 'undefined' && mobile_tab_count) ? mobile_tab_count : ((tab_counted > 4) ? 4 : tab_counted)) : tab_counted,
							mobile_tab_line = $el.attr("mobile-tab-line"),
							tab_case = $el.attr("data-case"),
							motion = $el.attr("tab-motion"),
							priority = Number($initial_tab.attr('data-order')) || 1,
							navigation_use = $el.attr("navigation-use");
						tabArrow(el);
						if(navigation_use == '1' || ($(window).width() < 991 && mobile_tab_line == '1' && len > Number(tab_count))) {
							if(motion_style == 1) {
								var motion = (((priority + 1) - Number(tab_count)) >= 0) ? priority - Number(tab_count) : 0;
							} else {
								var motion = Math.ceil(Number(priority) / Number(tab_count)) - 1;
							}
							$el.attr('tab-motion', motion);
							tabMotion(el, motion, "", len, motion_style, tab_count, tab_case);
						}

					} else if(c.type == 'sns' && c.type2 == 'feed') {
		                $el.find('.data-feed-load-more').attr('data-feed-el',c.elname);
		                $el.find('.data-feed-load-more').removeAttr('style');
		                $el.find('.show-posts').removeClass('show-posts');

		                if(c.mode == 'site') {
							if(!$.isEmptyObject(b.SOCIAL)) {
								var load_sns = {};
								if(!$.isEmptyObject(b.SOCIAL.instagram) && typeof settings.sns_instagram != 'undefined' && settings.sns_instagram == 'ON') load_sns['instagram'] = b.SOCIAL.instagram;
								if(!$.isEmptyObject(b.SOCIAL.twitter) && typeof settings.sns_twitter != 'undefined' && settings.sns_twitter == 'ON') load_sns['twitter'] = b.SOCIAL.twitter;

								if(!$.isEmptyObject(load_sns)) {
									loadingElement(c.elname,'loading posts...');
									updateFeed(c.elname, load_sns, settings, function() {
										$('.'+c.elname+' .listprogress').remove();
									});
								}
							}
		                } else {
							// SNS FEED:: before version
							if(typeof settings.sns != 'undefined' && settings.sns.twitter) {
								loadingElement(c.elname,'loading posts...');
								updateFeed(c.elname,settings.sns);
							}
		                }

					} else if(c.type == 'others' && c.type2 == 'countdown') {
		                var el_dday = $el.find('[data-dday="true"]'),
		                	cd_date = (el_dday.attr('data-countdown')) ? el_dday.attr('data-countdown') : new Date(),
		                    dateformat  = { days : '%D', hours: '%H', minutes: '%M', seconds: '%S' },
		                    dateendformat  = { days : '00', hours: '00', minutes: '00', seconds: '00' };
						
						if( typeof settings.countdown != 'undefined' && settings.countdown ) {  //set - block setting date 
	                        cd_date = settings.countdown;
		                }
		                if( !el_dday.attr('data-countdown') && typeof cd_date == 'object' ) { //set - example date
		                    cd_date.setTime(cd_date.getTime() + (35*24*60*60*1000));
		                }
			            cd_date = moment(cd_date).format('YYYY/MM/DD HH:mm:ss');
			            
						el_dday.countdown(cd_date, function(event) {
							$(this).find('.date-item[data-datetype]').each(function(i) {
								var dd_type = $(this).attr('data-datetype'),
									dd_format = $(this).attr('data-format'),
									dd_endformat = $(this).attr('data-finish');

								if(typeof dd_format == 'undefined' || !dd_format) dd_format = dateformat[dd_type];
								if(typeof dd_endformat == 'undefined' || !dd_endformat) dd_endformat = dateendformat[dd_type];

								if(event.elapsed) $(this).text(dd_endformat);
								else $(this).text(event.strftime(dd_format));
							});
						});
                		if($el.find('[data-bg-video="true"]').length > 0) resizeVideoIframe($el);
					} else if (c.type == 'latest') {
						var latest_data = (typeof settings.latest_data != 'undefined' && settings.latest_data) ? settings.latest_data : {};
						$.latest.init(c.seq,latest_data);					
					} else if (c.type == 'review') {
						_this.galleryEL[c.seq] = {
							'seq' : c.seq,
							'elname' : c.elname,
							'eltag' : c.eltag,
							'folder' : c.folder,
							'mode' : c.mode,
							'elsettings' : c.elsettings,
							'feature' : c.feature,
							'type' : c.type,
							'type2' : c.type2,
							'searches' : c.searches
						};
		                var gallery_data = (typeof settings.gallery_data != 'undefined' && settings.gallery_data) ? settings.gallery_data : {};
                		$.reviewContents.init(c.seq, gallery_data);
		            } else if (c.type == 'form' || (c.type == 'contact' && c.type2 == 'franchise bar')) {
						$.forms.init(c.seq);
		            } else if (c.type == 'contact') {
		            	if(c.type2 == 'franchise map') {
		            		$.each($el.find('[data-fmap-loop="true"] .item .item-name'), function(i, v) {
		                        let itemName = $(v).html();
		                        itemName = itemName.replace(/&lt;&nbsp;/g, '&lt;').replace(/&nbsp;&gt;/g, '&gt;');
		                        $(v).html(itemName);
		                    });
		                    
		            		var $mapItem = $el.find('[data-fmap-loop="true"] > .item.selected');
                    		drawMap($mapItem, $el);
                    		fmapMobilePaging($el);
		            	}
		            } else if (c.type == 'calendar') {
						var currentDate = new Date(),
							getYear = currentDate.getFullYear(),
							getMonth = String(currentDate.getMonth() + 1).padStart(2, "0"),
							yearMonth = getYear + '-' + getMonth;
						$.cl_calendar.init(c.sid, c.seq, yearMonth, c);
					} else if (c.type == 'showcase') {
						if($el.hasClass('carousel') && $el.find('.item').length > 1 && $el.find('.control-box .carousel-control').hasClass('hide')) {
							$el.find('.control-box .carousel-control').removeClass('hide');
						}

						slideEffectClassAdd($el);
					}

					if($el.find('.slick').length > 0) {
						if (c.type == 'sync' && typeof syncSlickFn == 'function') syncSlickFn('.' + c.elname);
						else if($el.is('[data-clslick]') && typeof clSlickFn == 'function') clSlickFn('.' + c.elname);
					}

					if(data_aos_attr) {
						$el.attr('data-aos-dummy', data_aos_attr);
						var deferPageMoveAOS = window.CL_RENDER_AOS_TRANSITION
							&& typeof window.CL_RENDER_AOS_TRANSITION.isPending == 'function'
							&& window.CL_RENDER_AOS_TRANSITION.isPending();
						if(!deferPageMoveAOS) {
							$el.removeClass('aos-animate').addClass('render-aos');
							setTimeout(function(){
								$el.removeClass('render-aos').addClass('aos-animate');
							});
						}
					}

					// console.log(c.seq, c.type, settings);
					// Static SNS blocks initialize here; asynchronously loaded feeds initialize after their items are rendered.
					if($.inArray(c.type, ['contents', 'text', 'image', 'video', 'sns']) > -1) {
						let ecs = enableContentsSlider(c.seq, c.type, settings);
						if(typeof settings.list_type != 'undefined' && settings.list_type == 's' && ecs) {
							// console.log('enable slider');
							$.contentsSlider.ready(c.seq).then(() => {
								$.contentsSlider.init(c.seq, settings);
								setBlockAOS($el,{block:settings, skipRefresh:true});
							});
						}
					}

					// Initial render path shared by preview and published sites.
					// Galleries render after replacing their markup in galleryUpdate.
					if(c.type != 'gallery') applyRenderBgVideoLayer($el, settings);

					changeBrokenImages($el);

		            idx++;
		    	});

				
				// $('.tag.preloading').replaceWith(function () {
				//     return $(this).html();
				// });

				if(check_modoo) {
					m_floating(fl_data);
				}  else if (property?.SETTINGS?.modoo?.floating) { // 모두 사이트 메뉴 디자인 변경 시 dsgn-body에 modoo가 포함되지 않아 모바일에서 퀵메뉴 안 보이는 문제 해결					        
					m_floating(fl_data);
				}

				$('.preloading').removeClass('preloading');
				document.querySelectorAll('.element video').forEach(function(video) {
					if(video.readyState > 0) video.classList.add('loaded');
					video.addEventListener('loadeddata', function() {
						this.classList.add('loaded');
					});
				});

				// b.ISLOCK = (!b.VALIDPLAN) ? 'false' : b.ISLOCK;
				if(b.ISLOCK == 'true') {
					$('.locked').remove();
					return deferred.resolve({'showOnlyFooter':true});
				}
				
            	if($('.element:not([data-type2="franchise map"]) [data-map_kind="kakao"]').length && (typeof kakao == 'undefined' || typeof kakao.maps == 'undefined' || kakao.maps == null || property.VALIDPLAN == '')) {
	                $('.element:not([data-type2="franchise map"]) [data-map_kind="kakao"]').html('지도연결해제됨. Javascript키 확인');
	                $('.element:not([data-type2="franchise map"]) [data-map_kind="kakao"]').html('<iframe class="google-map" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3165.5659473821083!2d127.0282496015659!3d37.494568!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x357ca1598c361b2b%3A0xdbf9af292beff3c!2z6rCV64Ko!5e0!3m2!1sko!2skr!4v1637303748377!5m2!1sko!2skr" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>');
	            } else {
					$('.element:not([data-type2="franchise map"]) [data-map_kind="kakao"]').each(function() {
						var container = this;
                        var lat = $(this).data("lat");
                        var lng = $(this).data("lng");
                        var zoomInOut = $(this).data("zoominout");
                        var mapTitle = $(this).data("maptitle");
                        var mapContent = $(this).data("mapcontent");
                        var useTitle = $(this).data("usetitle");
                        var useContent = $(this).data("usecontent");

                        if (typeof zoomInOut == 'undefined' || !zoomInOut) zoomInOut = false;
                        if (typeof mapTitle == 'undefined' || !mapTitle) mapTitle = '';
                        if (typeof mapContent == 'undefined' || !mapContent) mapContent = '';
                        if (typeof useTitle == 'undefined' || !useTitle) useTitle = false;
                        if (typeof useContent == 'undefined' || !useContent) useContent = false;
                        
                        var options = { center: new kakao.maps.LatLng(lat, lng), level: 3 };
                        var c_map = new kakao.maps.Map(container, options);
                        var marker = new kakao.maps.Marker({ position: new kakao.maps.LatLng(lat, lng), map: c_map });

		                if(zoomInOut == true) {
	                        var zoomControlHtml = '';
	                        zoomControlHtml += '\
	                            <div class="zoom-control" style="margin-top: 8px; margin-right: 8px; right: 0; width: 30px; position: absolute; background-color: #fff; z-index: 1; border-radius: 3px; box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);">\
	                                <div class="btn-zoom-control" data-inout="I" style="cursor: pointer; width: 30px; height: 30px;">\
	                                    <svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 11h-4V7c0-.55-.45-1-1-1s-1 .45-1 1v4H7c-.55 0-1 .45-1 1s.45 1 1 1h4v4c0 .55.45 1 1 1s1-.45 1-1v-4h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
	                                </div>\
	                                <div class="slider-wrap-container" style="height: 130px;">\
	                                    <div class="slider-wrap small" style="text-align: center; height: 100%;">\
	                                        <div style="max-height: 100%;" class="zoom-control-slider"></div>\
	                                    </div>\
	                                </div>\
	                                <div class="btn-zoom-control" data-inout="O" style="cursor: pointer; width: 30px; height: 30px;">\
	                                    <svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 13H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"/></svg>\
	                                </div>\
	                            </div>\
	                        ';
	                        var $zoomController = $(zoomControlHtml);
	                        $(container).append($zoomController);
	                        var zoom_slider = $zoomController.find('.zoom-control-slider').slider({
	                            'orientation': 'vertical',
	                            'min' : 1,
	                            'max' : 14,
	                            'step' : 1,
	                            'value' : 3,
	                            'handle' : '<div>dfafasdfas</div>',
	                            // 'reversed' : true,
	                            'tooltip' : 'hide',
	                        }).on('slide', function(data) {
	                            c_map.setLevel(data.value);
	                            c_map.setCenter(marker.getPosition());
	                        }).on('slideStop', function(data) {
	                            c_map.setLevel(data.value);
	                            c_map.setCenter(marker.getPosition());
	                        });

	                        $zoomController.find('.btn-zoom-control').on('click', function() {
	                            if($(this).data('inout') == 'I') {
	                                c_map.setLevel(c_map.getLevel() - 1);
	                                zoom_slider.slider('setValue', c_map.getLevel());
	                            } else if($(this).data('inout' == 'O')) {
	                                c_map.setLevel(c_map.getLevel() + 1);
	                                zoom_slider.slider('setValue', c_map.getLevel());
	                            }
	                        });

			                kakao.maps.event.addListener(c_map, 'zoom_changed', function() {
			                    zoom_slider.slider('setValue', c_map.getLevel());
			                });
		                }

		                if((useTitle == true || useContent == true) && (mapTitle || mapContent)) {
		                    var iwContent = '';
		                    if(useTitle == true && mapTitle) {
		                        iwContent = '<div class="title">' + mapTitle + '</div>';
		                    }
		                    if(useContent == true && mapContent) {
		                        iwContent += '<div class="content">' + mapContent + '</div>';
		                    }
	                        if(iwContent) {
	                            iwContent = '<div class="contact-map-info-window"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8 0C4.69 0 2 2.69 2 6s1 4 6 10c5-6 6-6.69 6-10s-2.69-6-6-6zm0 8.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z"></path></svg>' + iwContent + '</div>';
	                            var infoWindow = $(iwContent);
	                            $(container).append(infoWindow);
	                        }
		                }
						$(window).on("resize", function() {
							c_map.relayout();
							c_map.setCenter(marker.getPosition());
						});
					});
				}

	            if($('.element:not([data-type2="franchise map"]) [data-map_kind="naver"]').length && (typeof naver == 'undefined' || typeof naver.maps == 'undefined' || naver.maps == null || property.VALIDPLAN == '')) {
	                $('.element:not([data-type2="franchise map"]) [data-map_kind="naver"]').html('지도연결해제됨. Client ID 확인');
	                $('.element:not([data-type2="franchise map"]) [data-map_kind="naver"]').html('<iframe class="google-map" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3165.5659473821083!2d127.0282496015659!3d37.494568!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x357ca1598c361b2b%3A0xdbf9af292beff3c!2z6rCV64Ko!5e0!3m2!1sko!2skr!4v1637303748377!5m2!1sko!2skr" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>');
	            } else {
					$('.element:not([data-type2="franchise map"]) [data-map_kind="naver"]').each(function() {
						var container = this;
						var lat = $(this).data("lat");
						var lng = $(this).data("lng");
						var options = { center: new naver.maps.LatLng(lat, lng), zoom: 17};
		                var zoomInOut = $(this).data("zoominout");
		                var zoom = $(this).data("zoom");
		                var mapTitle = $(this).data("maptitle");
		                var mapContent = $(this).data("mapcontent");
		                var useTitle = $(this).data("usetitle");
		                var useContent = $(this).data("usecontent");
		                if(typeof zoomInOut == 'undefined' || !zoomInOut) zoomInOut = false;
		                if(typeof mapTitle == 'undefined' || !mapTitle) mapTitle = '';
		                if(typeof mapContent == 'undefined' || !mapContent) mapContent = '';
		                if(typeof useTitle == 'undefined' || !useTitle) useTitle = false;
		                if(typeof useContent == 'undefined' || !useContent) useContent = false;
						var c_map = new naver.maps.Map(container, options);
						var marker = new naver.maps.Marker({ position: new naver.maps.LatLng(lat, lng), map: c_map});

		                if(zoomInOut == true) {
	                        var zoomControlHtml = '';
	                        zoomControlHtml += '\
	                            <div class="zoom-control" style="margin-top: 8px; margin-right: 8px; right: 0; width: 30px; position: absolute; background-color: #fff; z-index: 1; border-radius: 3px; box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);">\
	                                <div class="btn-zoom-control" data-inout="I" style="cursor: pointer; width: 30px; height: 30px;">\
	                                    <svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 11h-4V7c0-.55-.45-1-1-1s-1 .45-1 1v4H7c-.55 0-1 .45-1 1s.45 1 1 1h4v4c0 .55.45 1 1 1s1-.45 1-1v-4h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
	                                </div>\
	                                <div class="slider-wrap-container" style="height: 130px;">\
	                                    <div class="slider-wrap small" style="text-align: center; height: 100%;">\
	                                        <div style="max-height: 100%;" class="zoom-control-slider"></div>\
	                                    </div>\
	                                </div>\
	                                <div class="btn-zoom-control" data-inout="O" style="cursor: pointer; width: 30px; height: 30px;">\
	                                    <svg style="fill: #6b6b6b; margin: 3px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M17 13H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"/></svg>\
	                                </div>\
	                            </div>\
	                        ';
	                        var $zoomController = $(zoomControlHtml);
	                        $(container).append($zoomController);
	                        var zoom_slider = $zoomController.find('.zoom-control-slider').slider({
	                            'orientation': 'vertical',
	                            'min' : 6,
	                            'max' : 21,
	                            'step' : 1,
	                            'value' : 17,
	                            'handle' : '<div>dfafasdfas</div>',
	                            'reversed' : true,
	                            'tooltip' : 'hide',
	                        }).on('slide', function(data) {
	                            c_map.setZoom(data.value);
	                            c_map.setCenter(marker.getPosition());
	                        }).on('slideStop', function(data) {
	                            c_map.setZoom(data.value);
	                            c_map.setCenter(marker.getPosition());
	                        });

	                        $zoomController.find('.btn-zoom-control').on('click', function() {
	                            if($(this).data('inout') == 'I') {
	                                c_map.setZoom(c_map.getZoom() + 1);
	                                zoom_slider.slider('setValue', c_map.getZoom());
	                            } else if($(this).data('inout' == 'O')) {
	                                c_map.setZoom(c_map.getZoom() - 1);
	                                zoom_slider.slider('setValue', c_map.getZoom());
	                            }
	                        });

	                        naver.maps.Event.addListener(c_map, 'zoom_changed', function(zoom) {
	                            zoom_slider.slider('setValue', c_map.getZoom());
	                        });
		                }
		                
		                if((useTitle == true || useContent == true) && (mapTitle || mapContent)) {
		                    var iwContent = '';
		                    if(useTitle == true && mapTitle) {
		                        iwContent = '<div class="title">' + mapTitle + '</div>';
		                    }
		                    if(useContent == true && mapContent) {
		                        iwContent += '<div class="content">' + mapContent + '</div>';
		                    }
	                        if(iwContent) {
	                            iwContent = '<div class="contact-map-info-window"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M8 0C4.69 0 2 2.69 2 6s1 4 6 10c5-6 6-6.69 6-10s-2.69-6-6-6zm0 8.3a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z"></path></svg>' + iwContent + '</div>';
	                            var infoWindow = $(iwContent);
	                            $(container).append(infoWindow);
	                        }
		                }
						$(window).on("resize", function() {
							// c_map.relayout();
							c_map.setCenter(marker.getPosition());
						});
					});
				}

				$('.element [data-map="true"]:not(iframe)').each(function() {
					var map_url = $(this).attr('data-url');
					if(typeof map_url != 'undefined' && map_url) {
						var map_iframe = getMapURL(map_url,'html');
						$(this).replaceWith(map_iframe);
						if(map_iframe.indexOf('google-map disabled') === -1) $(this).next('.map-undefined').remove();
					}
				});
                
				if($('.element a[data-popup][data-popup-name], .element .fr-fic[data-popup][data-popup-name]').length > 0 && (!b.VALIDPLAN || b.VALIDTYPE == 'PK')) {
					$('.element a[data-popup][data-popup-name], .element .fr-fic[data-popup][data-popup-name]').addClass('disabled');
				}			
				if($('.element[data-layout]').length > 0) {
	                setLayoutHeight();
	            }
	            // if($('.element[data-parallax="true"]').length > 0 && $('.element[data-parallax-type="scroll"]').length > 0) setParallax();
				if(typeof setBlockParallax == 'function') setBlockParallax($('.element'));

		    	$('.dsgn-body').fitVids();
				if(window.clTextCount && window.clTextCount.init) {
					window.clTextCount.init($('.dsgn-body').get(0) || document, true);
				}

				var deferPageMoveAOSRefresh = window.CL_RENDER_AOS_TRANSITION
					&& typeof window.CL_RENDER_AOS_TRANSITION.isPending == 'function'
					&& window.CL_RENDER_AOS_TRANSITION.isPending();
				if(!deferPageMoveAOSRefresh && $('.element[data-aos], .element [data-aos]').length > 0) scheduleBlockAOSRefresh();
				$('html').toggleClass('gtoolbar-sticky-ON', $('.cl-gtoolbar[data-sticky="ON"]').length > 0 ? true : false);
				deferred.resolve();
		    });			
		});
		//parallax();
	    return deferred.promise();
    },
    setLoginout : function (show, sid, site, profileimg) {
		if(show=='1') {
			$.getJSON('/template/checkLogin', function(data) {
				if(data.user && site) {
					if($('#tpl-menu').find('.loginout')) $('#tpl-menu').find('.loginout').remove();
					setLoginoutNav(sid, function() {
						getProfileMember();
						getProfileAuthor(sid,profileimg);
						$('.el_0').css('margin-top','55px');
					});
				} else {
					$('#tpl-menu').append('<li class="loginout"><a href="javascript:;" title="CREATORLINK login"><i class="fa fa-user"></i></a></li>'); 
				}
			});
	    }
    },
    liveUpdate : function(obj) {
    	// console.log('liveUpdate');

    	var b = this.b;
		if ($.isArray(obj) && b.SETTINGS && b.SETTINGS.modoo && !$.isEmptyObject(b.SETTINGS.modoo)) {
			obj = $.extend(true, [], obj);
			removeModooDuplicateChildren(obj, b.SETTINGS);
		}
		$.psearch = $.psearch || {};
		if(typeof $.psearch.normalizeHref != 'function') {
			$.psearch.normalizeHref = function(href) {
				href = (href || '').toString().trim();
				if(!href) return '';

				href = href.replace(/^\/render/i, '');
				href = href.split('#')[0].split('?')[0];

				if(/^https?:\/\//i.test(href)) {
					try { href = new URL(href).pathname; } catch(e) {}
				}

				href = href.replace(/\/view\/\d+$/i, '');

				if(href && href.charAt(0) !== '/') href = '/' + href;
				return href;
			};
		}
		if(typeof $.psearch.buildMenuBreadcrumbMap != 'function') {
			$.psearch.buildMenuBreadcrumbMap = function(menuOption) {
				var map = {};
				if(!menuOption || !menuOption.length) return map;

				for(var i = 0; i < menuOption.length; i++) {
					var m = menuOption[i];
					var mainName = (m && m.name) ? m.name : '';
					var mainHref = $.psearch.normalizeHref(m && m.href);

					if(mainHref) {
						map[mainHref] = $.lang[LANG]['editor.resource.icon.home'] + ' > ' + mainName;
					}

					var children = (m && m.children) ? m.children : [];
					for(var j = 0; j < children.length; j++) {
						var c = children[j];
						var subName = (c && c.name) ? c.name : '';
						var subHref = $.psearch.normalizeHref(c && c.href);

						if(subHref) {
							map[subHref] = $.lang[LANG]['editor.resource.icon.home'] + ' > ' + mainName + ' > ' + subName;
						}
					}
				}
				return map;
			};
		}

		var checkSidebar = $('.el-menu > header').hasClass('sidebar'),
			checkClnav =  $.clnav.check(),
			menu_class = {
				'navlist': (checkClnav) ? 'cl-nav-list ' : '',
				'navitem': (checkClnav) ? 'cl-nav-item ' : '',
				'subnavlist': (checkClnav) ? 'cl-subnav-list ' : '',
				'subnavitem': (checkClnav) ? 'cl-subnav-item ' : '',
			},
			menu = (checkClnav) ? $('.el-menu > header.cl-nav .cl-nav-list') : $('#tpl-menu'),
	        idx = 0,
	        regex = /^(((http(s?))\:\/\/)?)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/,
	        regex2 = /^((http(s?))\:\/\/)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/;
	    menu.empty();
    	
		if($('.fmcss').length > 0) $('.fmcss').remove(); //forum background css

			var addMenuPages = function(level) {
				$.each(level || [], function (idx, obj) {
					if(obj.name == '전체상품') {
						if(b.LUX || b.VALIDTYPE != 'SM' || !b.SLANG || (typeof b.SLANG.select_code !== 'undefined' && b.SLANG.select_code != 'ko')){
							return true;
						}
					}

					b.MENULIST.push(getRenderMenuPage(obj));
					if(obj.children && obj.children.length > 0) addMenuPages(obj.children);
				});
			};
			addMenuPages(obj);

		if(b.ONE) {
			linkUrl = (b.VIEW) ? '/#' : '#';
			linkUrl = (b.VIEW && !b.PUBLISH) ? '/render/index#' : linkUrl;
		} else {
			linkUrl = (b.URL=='/') ? '/' : b.URL + '/';  
		}

		for (i = 0; i < obj.length; i++) {
	            var menuPage = getRenderMenuPage(obj[i]);
	            var link = menuPage;
				if(isRenderMenuPageLink(link, b.MENULIST)) link = normalizeRenderMenuLinkPage(link);
			
            if(link == '전체상품') {
	            if(b.LUX || b.VALIDTYPE != 'SM' || !b.SLANG || (typeof b.SLANG.select_code !== 'undefined' && b.SLANG.select_code != 'ko')) {
	                continue;
	            }
	        }

			var parent = b.PAGE.split(',');
			var link_text = '';
			var target = '';
			var name = (checkClnav) ? `<span class="cl-nav-name">${obj[i].name}</span>` : obj[i].name;
			var menuPageAttr = ` data-menu-page="${menuPage}"`;
			var menuUid = getRenderMenuUid(obj[i]);
			var menuUidAttr = (menuUid) ? ` data-menu-link-id="${menuUid}"` : '';
			var menuAnchorAttrs = menuPageAttr + menuUidAttr;
			var isInner = '';
			var isBookmark = '';
			var isFlink = '';
			var isFolder = '';

			if(i==0) {
				if(obj[i].display=='on') {
					b.MENUCHECK.intro = true;
					b.MENULINK.push(link);
				}
				continue;
			}

			if(obj[i].name =='전체상품') {
	            obj[i].link = '';
	        }

			var active = (link == b.PAGE || link == parent[0]) ? 'active' : '';
			var sub = obj[i].children.length;
			if (obj[i].display == 'on') {
				b.MENUCHECK.main = true;

				var menuoption_child = [];
				var tabmenuEnabled = isSiteMenuTabmenuEnabled(obj[i]);
				var menuLink = (!tabmenuEnabled && typeof obj[i].link != 'undefined') ? obj[i].link : '';
				if (menuLink && obj[i].link_uid) {
					var menuDestination = resolveRenderMenuDestination(b.SMENU, obj[i]);
					if (menuDestination.type == 'page') menuLink = menuDestination.value;
				}
				var checkLink = (menuLink) ? true : false;
				var menuLinkPage = normalizeRenderMenuLinkPage(menuLink);
				var checkLinkInner = (checkLink && $.inArray(menuLinkPage, b.MENULIST) > -1) ? true : false;
				var checkLinkBookmark = (menuLink.match(/^\@/g) !== null) ? true : false;
				var checkLinkFile = (menuLink.match(/^flink\@[0-9]/gi) !== null) ? true : false;
				var checkLinkFolder = (menuLink === 'folder-menu') ? true : false;

				link = (checkLink) ? ((checkLinkInner) ? menuLinkPage : menuLink) : link;
				isInner = (checkLinkInner) ? menuLinkPage : '';
				isBookmark = (checkLinkBookmark) ? ` attr-bookmark="${link.replace(/^\@/g,'')}"` : '';
				isFlink = (checkLinkFile) ? ` attr-flink="${link.replace(/^flink\@/gi,'')}"` : '';
				isFolder = (checkLinkFolder) ? ` attr-folder="true"` : '';
				target = (obj[i].ltarget == '_blank') ? 'target="_blank"' : '';

				if(checkLink && !checkLinkInner && !checkLinkBookmark) {												// link-type: link-out      ==> a[attr-link]
					if(checkBase64Encode(link)) link = Base64.decode(link);
				}

				if(link == 'folder-menu') {
					link_text = 'javascript:;';
					target = '';
					if(typeof menu.closest('.navbar-menu-'+b.SID).attr('data-submenu') != 'undefined') target = ' data-toggle="dropdown" aria-expanded="false" data-submenu="true" ';
				} else {
					if(!checkLink) b.MENULINK.push(link);
					link_text = (b.MENULIST.includes(link)) ? linkUrl + link : (!regex2.test(link) && regex.test(link)) ? '//' + link : link;
				}
				if ((checkLinkInner && isRenderLinkedMenuTarget(b.SMENU, obj[i].link_uid, menuLink))
					|| (checkLink && !checkLinkInner && !checkLinkFolder && /^[^\/?#.:@]+$/.test(link))) {
					link_text = linkUrl + menuPage;
					isInner = '';
					target = '';
					b.MENULINK.push(menuPage);
				}

	            if (sub) {
	                var sub_menu = '';
	                var sub_show = 0;
	                var firstTabmenuChild = null;
	                var tabmenuDefaultUid = getSiteMenuTabmenuDefaultUid(obj[i]);

	                sub_menu = `<ul class="${menu_class['subnavlist']} dropdown-menu">\r\n`;
	                for (j = 0; j < obj[i].children.length; j++) {
	                    var child = obj[i].children;
						if (isModooDuplicateChild(obj[i], child[j], b.SETTINGS)) continue;
						var childMenuUid = getRenderMenuUid(child[j]);
						var ignoreChildLink = tabmenuEnabled && tabmenuDefaultUid && childMenuUid == tabmenuDefaultUid;
						var childMenuLink = (!ignoreChildLink && typeof child[j].link != 'undefined') ? child[j].link : '';
						if (childMenuLink && child[j].link_uid) {
							var childDestination = resolveRenderMenuDestination(b.SMENU, child[j]);
							if (childDestination.type == 'page') childMenuLink = childDestination.value;
						}
						var checkChildLink = (childMenuLink) ? true : false;
							var childMenuLinkPage = normalizeRenderMenuLinkPage(childMenuLink);
							var checkChildLinkInner = (checkChildLink && b.MENULIST.includes(childMenuLinkPage)) ? true : false;
						var checkChildLinkBookmark = (childMenuLink.match(/^\@/g) !== null) ? true : false;
						var checkChildLinkFile = (childMenuLink.match(/^flink\@[0-9]/gi) !== null) ? true : false;
						var childPage = getRenderMenuPage(child[j]);
							var child_link = (checkChildLink) ? ((checkChildLinkInner) ? childMenuLinkPage : childMenuLink) : '';
							var child_isInner = (checkChildLinkInner) ? childMenuLinkPage : '';
						var child_isBookmark = (checkChildLinkBookmark) ? ` attr-bookmark="${child_link.replace(/^\@/g,'')}"` : '';
						var child_isFlink = (checkChildLinkFile) ? ` attr-flink="${child_link.replace(/^flink\@/gi,'')}"` : '';
						var sub_link = (child_link) ? child_link : childPage;
						var sub_target = (!ignoreChildLink && child[j].ltarget == '_blank') ? 'target="_blank"' : '';
						var sub_name = (checkClnav) ? `<span class="cl-subnav-name">${child[j].name}</span>` : child[j].name;
						var subPageAttr = ` data-menu-page="${childPage}"`;
						var subMenuUidAttr = (childMenuUid) ? ` data-menu-link-id="${childMenuUid}"` : '';
						var subAnchorAttrs = subPageAttr + subMenuUidAttr;
						var sub_active = '';
						var sub_link_text = '';

						if(checkChildLink && !checkChildLinkInner && !checkChildLinkBookmark) {							// link-type: link-out      ==> a[attr-link]
							if(checkBase64Encode(child_link)) sub_link = Base64.decode(child_link);
						}

						var page_arr = (b.VIEW) ? b.PAGE.split(',') : [b.PAGE];
						if (!active && (sub_link == page_arr[0] || link == parent[0])) {
							sub_active = 'active';
							active = 'open';
							if(!checkClnav && $('body').width() > 768) active = 'active';
						}	                    	

	                    if (child[j].display == 'on') {
							b.MENUCHECK.sub = true;
							if(!checkChildLink) b.MENULINK.push(childPage);
	                        sub_link_text = ($.inArray(sub_link,b.MENULIST) > -1) ? linkUrl+sub_link : (!regex2.test(sub_link) && regex.test(sub_link)) ? '//'+sub_link : sub_link;
							if ((checkChildLinkInner && isRenderLinkedMenuTarget(b.SMENU, child[j].link_uid, childMenuLink))
								|| (checkChildLink && !checkChildLinkInner && /^[^\/?#.:@]+$/.test(sub_link))) {
								sub_link_text = linkUrl + childPage;
								child_isInner = '';
								sub_target = '';
								b.MENULINK.push(childPage);
							}

							if(firstTabmenuChild === null || (tabmenuDefaultUid && childMenuUid == tabmenuDefaultUid)) {
								firstTabmenuChild = {
									href: sub_link_text,
									target: sub_target,
									isinner: child_isInner,
									isbookmark: child_isBookmark,
									isflink: child_isFlink
								};
							}

							sub_menu += `
								<li class="${menu_class['subnavitem'] + sub_active}"><a href="${sub_link_text}" ${sub_target + child_isBookmark + child_isFlink + subAnchorAttrs}>${sub_name}</a></li>\r\n
							`;
	                        sub_show++;

							menuoption_child.push({
								'idx0': b.MENUOPTION.length,
								'idx1': menuoption_child.length,
								'name': child[j].name,
								'page': childPage,
								'active': sub_active,
								'href': sub_link_text,
								'target': sub_target,
								'isinner': child_isInner,
								'isbookmark': child_isBookmark,
								'isflink': child_isFlink,
								'depth': 1,
								'menu_uid': childMenuUid,
								'topmobile': child[j].topmobile,
							});
	                    }
	                }
	                sub_menu = sub_menu +'</ul>\r\n';

	                if(tabmenuEnabled && firstTabmenuChild !== null) {
	                    link_text = firstTabmenuChild.href;
	                    target = firstTabmenuChild.target;
	                    isInner = firstTabmenuChild.isinner;
	                    isBookmark = firstTabmenuChild.isbookmark;
	                    isFlink = firstTabmenuChild.isflink;
	                    isFolder = '';
	                }

	                var caret = (checkSidebar) ? ' <i class="fa fa-caret-right fa-1" aria-hidden="true"></i>' : ' <i class="fa fa-caret-down fa-1" aria-hidden="true"></i>';
	                
					if (sub_show) {
                		var sub_menu_open = (typeof menu.closest('.navbar-menu-'+b.SID).attr('data-submenu') != 'undefined' && menu.closest('.navbar-menu-'+b.SID).attr('data-submenu') == 'open' && active != 'open') ? 'open' : '';
						menu.append(`\r\n<li class="${menu_class['navitem'] + active + sub_menu_open} dropdown"><a href="${link_text}" class="dropdown-toggle" ${target + isBookmark + isFlink + menuAnchorAttrs}>${name + caret}</a></li>\r\n`);
	                } else {
						menu.append(`\r\n<li class="${menu_class['navitem'] + active}"><a href="${link_text}" ${target + isBookmark + isFlink + menuAnchorAttrs}>${name}</a></li>\r\n`);
	                }
	                if(sub_show) menu.find('.dropdown:last').append(sub_menu);
	            } else {
					menu.append(`\r\n<li class="${menu_class['navitem'] + active}"><a href="${link_text}" ${target + isBookmark + isFlink + menuAnchorAttrs}>${name}</a></li>\r\n`);
	            } 

				b.MENUOPTION.push({
					'idx0': b.MENUOPTION.length,
					'name': obj[i].name,
					'page': menuPage,
					'active': active,
					'href': link_text,
					'target': target,
					'isinner': isInner,
					'isbookmark': isBookmark,
					'isflink': isFlink,
					'isfolder': isFolder,
					'depth': 0,
					'children': menuoption_child,
					'menu_uid': menuUid,
					'modooParentEntry': !!obj[i].modooParentEntry,
					'topmobile': obj[i].topmobile,
				});

	            idx++;
	        }
		}


		// menu ver3 : fheader
		//              - Add #fixed-menu, #mobile-nav
		//              - Set mobile-design
		if ($.clnav.check()) $.clnav.init();
		else if ($('header.navbar').hasClass('navbar-fheader')) {
			$.fheader.init();
			if (!b.ONE) syncLegacyMobileMenuPageState(b.PAGE, (checkTemplateSite(b.SID) || b.PUBLISH === false) ? '/render' : '');
		}

		if(	typeof b.VALIDPLAN != 'undefined' && b.VALIDPLAN && 
			typeof b.VALIDTYPE != 'undefined' && b.VALIDTYPE != 'PK'
		) {
			if(b.VALIDTYPE == 'SM') {
				$.umember.init(b.SITEUM,b.SITEUMLANG,b.SITEUMDISPLAY, function() { 
					$.psearch.init();
					$.shopping.init();
					$.slang.init(b.SLANG);
				});
			} else if(b.VALIDTYPE == 'BN') {
				$.umember.init(b.SITEUM,b.SITEUMLANG,b.SITEUMDISPLAY, function() { 
					$.slang.init(b.SLANG); 
				});
			} else {
				$.slang.init(b.SLANG);
			}
		} else {
			$.slang.init();
		}

		// menu ver3 : fheader
		//             - Set site page top padding
		//             - Set menu config btn position
			if ($('header.navbar').hasClass('navbar-fheader')) $.fheader.set();

			syncRenderUserLinksByMenuUid(b.SMENU, b.ONE, b.VIEW);
		    $('header .navbar-nav').removeClass('hide').removeClass('preloading');
		    $('body,html').animate({scrollTop: 0}, 300,'easeInOutQuart');

	},
	syncUpdate : function($el,data) {
		$('#el-empty').empty().append($el.outerHTML());
		var $sync = $('#el-empty'),
			nodes = $sync.find('.item'),
			$sync_row = ($sync.find('.sync-option').length > 0) ? $sync.find('.sync-row') : $sync.find('.slick'),
            $sync_loop = $sync.find('[data-sync-loop="true"]'),
            checkSyncGalleryFrame = false,
            checkSyncHtmlReplace = false,
            sync_gallery = {},
            p = _this.b.RESOURCE + '/' + _this.b.SID + '/';
		
		checkSyncHtmlReplace = ($sync.find('input.sync-option').length > 0 && $sync.find('.layout-container').length == 0) ? true : false;
		setOldVerBlockView($sync,data);

		if(typeof data.sync !='undefined' && typeof data.sync.list != 'undefined' && (data.sync.list).length) {
			$sync_row.empty();
			var nodes_count = nodes.length;
			$.each(data.sync.list, function(i,v) {
				var nodes_pos = i % nodes_count,
					$item = $(nodes[nodes_pos]);
				var imgbg_check = (typeof $item.find('.img-bg').attr('style') == 'undefined') ? false : true,
					href = '/' + v.page + '/view/' + v.seq,
					alink = (_this.b.PUBLISH) ? href : '/render' + href;

                switch(v.type) {
                    case "gallery":
                        var img = getServeImage(v.image,'0',p);
                        (v.mode == 'project') ?
                            $item.find('a').attr('href', alink) :
                            $item.find('a').attr('href', img).attr('data-gallery','').attr('data-title',v.title); 
                        break;
                    case "shopping":
                    	if(typeof data.sync.member_only[v.pid] != 'undefined' && data.sync.member_only[v.pid] == 'ON') {
                        	if(_this.b.UMEMBER.check_login == true) {
                        		$item.find('a').attr('href',alink);
                        	} else {
                        		$item.find('a').attr('href','javascript:member_only_item();');
                        	}
                        } else $item.find('a').attr('href',alink);
                        break;

                    case "lux":
                        $item.find('a').attr('href',(_this.b.PUBLISH) ? '/_product/' + v.seq : '/render/_product/' + v.seq);
                        break;
                }
                var brand_name = (v.brand_name != 'undefined' && v.brand_name && v.brand_name != '-') ? v.brand_name : '';
				$item.find('img').attr('src',v.image);
				$item.find('.brand').html(brand_name);
				$item.find('.name').html(v.title);
				$item.find('.caption').html(v.caption);

                if(v.type == 'gallery' && v.mode == 'gallery') {
                    checkSyncGalleryFrame = true;
                    sync_gallery.elsettings = v.elsettings;
                    sync_gallery.type = 'gallery';
                }
                if(typeof data.sync.member_only[v.pid] != 'undefined' && data.sync.member_only[v.pid] == 'ON' && _this.b.UMEMBER.check_login == false) {
                    $item.find('.price').addClass('hidden');
                    $item.find('.sale').addClass('hidden');
                    $item.find('.price-sale').addClass('hidden');
	                } else {
	                    var syncGsettings = (typeof v.gsettings != 'undefined' && v.gsettings) ? $.parseJSON(v.gsettings) : {};
	                    var syncBlockSettings = {};
	                    if (data && data.element && data.element.elsettings) {
	                        try {
	                            syncBlockSettings = (typeof data.element.elsettings == 'string') ? $.parseJSON(data.element.elsettings) : data.element.elsettings;
	                        } catch(e) {
	                            syncBlockSettings = {};
	                        }
	                    }
	                    var baseSyncPrice = (v.price !== '') ? Number(v.price) : 0;
	                    var baseSyncSalePrice = (v.sale > 0 && v.sale > baseSyncPrice) ? Number(v.sale) : 0;
	                    var syncPrice = baseSyncPrice;
	                    var syncSalePrice = baseSyncSalePrice;
	                    var syncSaleLabel = (v.sale_rate > 0) ? v.sale_rate + '%' : '';
	                    var syncGradePrice = 0;
	                    var syncGradeApplied = false;
	                    var syncGradeDisplay = syncBlockSettings.grade_price_display == 'ON';
	                    var syncGrade = getShoppingGradePreviewDiscountGrade(data.grade);
	                    var productGradeOnOff = getShoppingGradeProductGradeOnOff(v);
	                    $item.attr('data-editor-grade-price-enabled', productGradeOnOff).attr('data-config-grade-price-enabled', productGradeOnOff);

	                    if (
	                        baseSyncPrice > 0 &&
	                        isShoppingGradeProductGradePriceEnabled(v)
	                    ) {
	                        syncGradePrice = calcShoppingGradeDisplayPrice(baseSyncPrice, syncGrade);
	                        syncGradeApplied = syncGradePrice !== null;
	                    }

	                $item.find('.price').text('₩' + number_format(syncPrice));

                    if(syncSaleLabel) {
                        $item.find('.sale').removeClass('hide hidden').text(syncSaleLabel);
                    } else {
                        if($item.find('.sale').parent().hasClass('img-content')) $item.find('.sale').addClass('hide');
                        else $item.find('.sale').addClass('hidden');
                        $item.find('.sale').text('');
                    }
					$item.find('.price-unit-pricing').remove();
					if(v.product_unit_str) {
						var tmp_unit_selector = ($item.find('ul.price-wrap').length > 0) ? `ul.price-wrap` : `.content`,
							tmp_unit_wrap = ($item.find('ul.price-wrap').length > 0) ? `li` : `div`;
						$item.find(tmp_unit_selector).append(`<${tmp_unit_wrap} class="price-unit-pricing">${v.product_unit_str}</${tmp_unit_wrap}>`); // 단위당 가격
					}

					if(syncSalePrice > 0 && syncSalePrice > syncPrice) {
                        $item.find('.price-sale').removeClass('hidden hide').text('₩' + number_format(syncSalePrice));
                    } else {
	                    $item.find('.price-sale').addClass('hidden').text('');
                    }

					$item.find('.grade-discount-price').remove();
					if(syncGradeDisplay && syncGradeApplied) {
						var syncGradeWrap = ($item.find('ul.price-wrap').length > 0) ? 'ul.price-wrap' : '.content',
							syncGradeTag = ($item.find('ul.price-wrap').length > 0) ? 'li' : 'div';
						$item.find(syncGradeWrap).append('<' + syncGradeTag + ' class="grade-discount-price"><span class="grade-discount-price-value">￦' + syncGradePrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + '</span><span class="grade-discount-price-label">나의 할인가</span></' + syncGradeTag + '>');
					}
                }

                if(imgbg_check) $item.find('.img-bg').attr('style','background-image: url("' + v.image + '"');
				if($item.find('.sync-label-number').length > 0) $item.find('.sync-label-number').text(i+1);
                if(v.soldout) $item.find('.soldout').removeClass('hidden');
				$sync_row.append($item.outerHTML());

				if(data.type2 == 'imgpitem' && $sync_loop.length > 0) {
					if($sync_loop.children('li').eq(i).length == 0) $sync_loop.append($sync_loop.children('li').eq(0).clone().removeClass('active'));
					$sync_loop.children('li').eq(i).attr('data-idx',i);
				}
                checkSyncHtmlReplace = true;				
			});

            if(checkSyncGalleryFrame && typeof sync_gallery.type != 'undefined') {
                appendGalleryFrame($sync, data.seq, sync_gallery.type, sync_gallery.elsettings);
            }
            if(checkSyncHtmlReplace) tag = $sync.html();			
		}
		var r = $('#el-empty > .element:eq(0)').html();
		$('#el-empty').empty();
		// console.log(r);
		return r;		
	},
	galleryUpdate : function(el,data) {
		// console.log(`galleryUpdate: el`,el);
		var _this = this;
		$('#el-empty').append($(data.source));
		$('#el-empty').find('[data-loop="true"]').html('');

		var checkGalleryListSample = false,
			checkGalleryListEmpty = true,
			source = data.source,
			nodes = $(source).find('[data-loop="true"]').children('.grid'),
			p = $('#el-empty').children(),
			g = p.clone().removeClass().addClass('galleryPL'+el.seq).addClass('gallery-popup'),
            i = [],
            view = $(source).find('[data-loop="true"]').data('view'),
            g_number = $(tag).find("[data-loop='true']").data('gallery-no'),
            total = (typeof data.total != 'undefined' && data.total) ? data.total : 0;

        $('#el-empty').after(g);
        $(g).after('<div class="gallery-empty"></div>');

        if(typeof view == 'undefined') view = 10;

        var g_settings = (typeof el.elsettings == 'undefined' || el.elsettings == '') ? {} : $.parseJSON(el.elsettings),
        	cookie_page = 1,
            cookie_view = view,
            cookie_gallery_category = '',
            is_gc_cookie = (typeof $.cookie('gallery-category-'+el.seq) != 'undefined' && $.cookie('gallery-category-'+el.seq).length > 0) ? true : false,
            block_lang = (typeof g_settings.blocklang != 'undefined') ? g_settings.blocklang : LANG,
            field_oldver = (typeof g_settings.field_oldver != 'undefined' && g_settings.field_oldver.length > 0) ? g_settings.field_oldver : [];
            field_disable = (typeof g_settings.field_disable != 'undefined' && g_settings.field_disable.length > 0) ? g_settings.field_disable : [];
        var cookie_gallery_orderby = 'recent';

		var category_onoff = (typeof g_settings.category_display != 'undefined' && g_settings.category_display) ? g_settings.category_display : 'OFF';
        var gallery_sort = (typeof g_settings.gallery_sort != 'undefined' && g_settings.gallery_sort) ? g_settings.gallery_sort : 'default';
		if(el.mode != 'shopping' && gallery_sort == 'product') gallery_sort = 'default';

		// var adultonly_onoff = (typeof g_settings.adult_only != 'undefined' && g_settings.adult_only) ? g_settings.adult_only : 'OFF';
        if(	category_onoff == 'ON' &&
        	typeof $.cookie('ci_goto-gallery') != 'undefined' && $.cookie('ci_goto-gallery') == el.seq &&
        	typeof $.cookie('ci_goto-gallery-cate') != 'undefined' && g_settings.category.indexOf('|' + $.cookie('ci_goto-gallery-cate') + '|') > -1 &&
        	typeof g_settings.category != 'undefined' && g_settings.category 
    	) {
        	cookie_gallery_category = $.cookie('ci_goto-gallery-cate');
        	is_gc_cookie = true;
        } else if($.cookie('loadmore-' + el.seq)) {
			cookie_page = $.cookie('loadmore-'+el.seq);
			cookie_gallery_category = (typeof $.cookie('gallery-category-'+el.seq) != 'undefined') ? $.cookie('gallery-category-'+el.seq) : '';
            cookie_gallery_orderby = (typeof $.cookie('gallery-orderby-' + el.seq) != 'undefined') ? $.cookie('gallery-orderby-' + el.seq) : '';
			cookie_view = cookie_page * view;
        } else { 
			var checkCateHomeHide = (category_onoff == 'ON' &&
									typeof g_settings.category != 'undefined' && g_settings.category && 
									typeof g_settings.category_home_hide != 'undefined' && g_settings.category_home_hide) ? true : false;
			if(checkCateHomeHide) {
				var gc = g_settings.category.replace(/\|/g,'').split(',');
				cookie_gallery_category = gc[0];
				is_gc_cookie = true;

				$.cookie('gallery-catehome-' + el.seq, cookie_gallery_category, { path : '/', expires: 12 * 60 * 60 * 1000 });
			}
        }

        if(el.seq == 'all_products') {
        	// cookie_page = (typeof $.cookie('gallery-page-all_products') !== 'undefined' && $.cookie('gallery-page-all_products') != '')? $.cookie('gallery-page-all_products') : 1;
        	cookie_gallery_category = getAllProductsSortVal(g_settings);
        	// cookie_view = cookie_page * view;
        } else {
        	if(!property.VIEW) $.removeCookie('gallery-page-all_products', { path: '/' });
        }

		$.cookie('gallery-page-' + el.seq, cookie_page, { path : '/', expires: 12 * 60 * 60 * 1000 });
		$.cookie('gallery-category-' + el.seq, cookie_gallery_category, { path : '/', expires: 12 * 60 * 60 * 1000 });
	    $.cookie('gallery-orderby-' + el.seq, cookie_gallery_orderby, { path: '/', expires: 12 * 60 * 60 * 1000 });
        $.removeCookie('loadmore-' + el.seq, { path : '/' });

        var checkLoadmoreInLoop = ($(source).find('[data-loop="true"] .loadmore-wrap').length) ? true : false;
        var glm = $(source).find('.loadmore-wrap');

		var checkGallerySVG = ($(source).find('.gimg-svg-wrap').length > 0) ? true : false,
			checkGFrameTitleOFF = (el.mode == 'gallery' && (typeof g_settings.gframe_title_visible != 'undefined' && g_settings.gframe_title_visible == 'OFF')) ? true : false;

		var param = (el.page=='index,template' && property.param.indexOf('/org/') == -1) ? property.param + '/org/' + el.page : property.param;
		var post_data = { g_mode: el.mode, visible: true, sfl: 'category', stx: cookie_gallery_category };

		if(el.seq == 'all_products') {
			post_data = { g_mode: el.mode, visible: true, sfl: 'orderby', stx: cookie_gallery_category };
		}

		var g_data = {
			'list' : property.CONTENTS['el' + el.seq]['list'],
			'total' : property.CONTENTS['el' + el.seq]['total']
		}

		var checkUseComment = checkUseCommentFunc(el.mode, el.eltag);
		var checkUseLike = checkUseLikeFunc(el.mode, el.eltag);
		
		$.each(g_data.list, function (idx, v) {
			i.push(v);
		});
		
		total = (typeof g_data.total.list_total != 'undefined') ? g_data.total.list_total : g_data.total;
		// total = (typeof g_data.total.list_total != 'undefined') ? g_data.total.list_total : 0;
		cookie_view = (cookie_view < total) ? cookie_view : total;

		if( total > 0 ) checkGalleryListEmpty = false;
		if( i.length>0 || (i.length==0 && is_gc_cookie) ) {
			var loop_count = nodes.length, item_index = 0, elem = [];
			$.each(g_data.list,function(index,v) {
				// console.log(v);
				loop_pos = index%loop_count;
				c = nodes[loop_pos];
				var isTitle = (v.title.length > 0) ? true:false;
				$(c).find('.non_text').removeClass('non_text');

				if(el.mode != 'shopping') {
					if(v.title.length==0) $(c).find('.figure.title').removeClass('non_text').addClass('non_text');
					if(v.caption.length==0) $(c).find('.figure.caption').removeClass('non_text').addClass('non_text');
				}

				v.title = (v.title.length>0) ? v.title : $.lang[block_lang]['editor.block.gallery.sample.title'];
				v.caption = (v.caption.length>0) ? v.caption : $.lang[block_lang]['editor.block.gallery.sample.caption'];

				$(c).addClass('gallery-item').attr('data-index',index).attr('data-seq',v.seq);
				$(c).attr('data-gallery-product-url', el.seq == 'all_products' ? (v.product_url || '') : '');
				

				var vgsettings = (typeof v.gsettings != 'undefined' && v.gsettings) ? $.parseJSON(v.gsettings) : {},
					img_path = (typeof vgsettings['storage'] != 'undefined') ? vgsettings['storage'] : _this.b.RESOURCE + '/' + _this.b.SID + '/',
					img_original = (typeof vgsettings['storage'] != 'undefined') ? img_path + '1920/' : img_path;
				
				var folder = (typeof data.element.folder == 'undefined' || data.element.folder == 0) ? '' : data.element.folder + '/',
					src = getServeImage(v.image,data.element.folder,img_path),
						src_s0 = getServeImage(v.image,'0',img_path);
				$(c).attr('data-default-gallery-href', el.mode == 'gallery' ? src_s0 + '?gpos=' + v.pos : '');
				if($(c).find('img').length > 0) $(c).find('img').attr('src',src);

				if(el.mode == 'shopping') {
					if($(c).find('img').length > 0) $(c).find('img').attr('alt',v.title);
				} else if(typeof v.alt != 'undefined') {
				    alt_replace	= v.alt.replace(/\s+|\n+/g, '-');  
      				alt_replace.replace(/-+/g, '-')	
					if($(c).find('img').length > 0) $(c).find('img').attr('alt',alt_replace);						
				}
				ensureGalleryResponsiveImageClass($(c), v.image_fallback);

				if($(c).find('.g-img').length > 0) $(c).find('.g-img').css('background-image', 'url('+src+')');
				if(checkGallerySVG) {
					var gimgSVG = $(c).find('.gimg-svg-wrap svg');
					gimgSVG.find('pattern').attr('id','gimgSvg_'+el.elname+'_'+index);
					gimgSVG.find('image').attr('xlink:href', src);
					gimgSVG.find('polygon, path').attr('fill', 'url(#gimgSvg_'+el.elname+'_'+index+')');					
				}

				var gallery_menu_link = resolveRenderGalleryMenuLink(vgsettings, _this.b.SMENU),
					glink = gallery_menu_link.link,
					glink_uid = gallery_menu_link.uid,
					glink_target = (typeof vgsettings['glink_target'] != 'undefined' && vgsettings['glink_target']) ? vgsettings['glink_target'] : '';

				if(glink) {
					if(glink.match(/^\@/g) !== null) {															// link-type: link-bookmark ==> a[attr-bookmark]
					} else if(glink.match(/^flink\@[0-9]/gi) !== null) {										// link-type: link-file     ==> a[attr-flink]
						glink_target = '';
						} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {	// link-type: link-menu     ==> a[data-user-link]
					} else {																					// link-type: link-out      ==> a[attr-link]
						if(checkBase64Encode(glink)) glink = Base64.decode(glink);
					}
				}

				$(c).find('a').removeAttr('data-gallery').removeAttr('data-user-link').removeAttr('data-user-link-id').removeAttr('attr-bookmark').removeAttr('attr-link').removeAttr('attr-flink');

				// var gallery_page_chmod = JSON.parse(property.CONTENTS['el' + v.pid]['element']['elsettings']).gallery_page_chmod,
				// 	umgrade = property.UMGRADE['grade_seq'];
				var entry =	(property && property.CONTENTS && property.CONTENTS['el' + v.pid]) || (property && property.CONTENTS && property.CONTENTS[String(v.pid)]) || null;
				var elsettingsRaw = entry && entry.element ? entry.element.elsettings : null;
				var elsettingsObj = elsettingsRaw;

				if (typeof elsettingsRaw === 'string') {
					try { elsettingsObj = JSON.parse(elsettingsRaw); }
					catch (e) { console.error('[ERR] elsettings JSON 파싱 실패:', e, elsettingsRaw); elsettingsObj = {}; }
				}

				var gallery_page_chmod = elsettingsObj && elsettingsObj.gallery_page_chmod || null;
				var umgrade = property && property.UMGRADE ? (property.UMGRADE.seq || property.UMGRADE.grade_id || null) : null;
				if (typeof gallery_page_chmod === 'string') {
					try { gallery_page_chmod = JSON.parse(gallery_page_chmod); }
					catch (e) { gallery_page_chmod = gallery_page_chmod ? gallery_page_chmod.split(',') : []; }
				}
				gallery_page_chmod = $.isArray(gallery_page_chmod) ? $.map(gallery_page_chmod, function(v) { return String(v); }) : [];
				umgrade = (umgrade !== null && typeof umgrade != 'undefined') ? String(umgrade) : null;

				$(c).removeClass('noneShoppingGrade').removeAttr('data-shopping-grade-msg');
				if (isShoppingGradePriceHidden(v) && property['SITEUM'] >= 1) {
					$(c).addClass('gallery-item').addClass('nonePrice');
					$(c).find('a').attr('href', '#');
				} else {

					if(isShoppingGradeBlocked(v, el.seq == 'all_products' ? g_settings : elsettingsObj, property)) { //쇼핑등급
						$(c).addClass('gallery-item').addClass('noneShoppingGrade');
						$(c).attr('data-shopping-grade-msg', getShoppingGradeBlockedMessage(v));
						$(c).find('a').attr('href', '#');
					} else {
						if(glink) {
							var glink_val = makeLinkUrl(glink, _this.b.ONE, _this.b.VIEW);
							$(c).find('a').attr('href',glink_val);

							if(glink.match(/^\@/g) !== null) {
								$(c).find('a').attr('attr-bookmark',glink.replace(/^\@/g,''));
							} else if(glink.match(/^flink\@[0-9]/g) !== null) {
								$(c).find('a').attr('attr-flink',glink.replace(/^flink\@/g,''));
							// IE ERROR_includes__H.20210603
							// } else if(_this.b.MENULIST.includes(glink.replace(/ /g,'-'))) {
							} else if(isRenderMenuPageLink(glink, _this.b.MENULIST)) {
								$(c).find('a').attr('data-user-link',glink_val);
								if(glink_uid) $(c).find('a').attr('data-user-link-id',glink_uid);
							} else {
								$(c).find('a').attr('attr-link',glink);
							}
						} else {
							if (el.mode == 'gallery') {
								src_s0 = src_s0 + '?gpos='+v.pos;

								$(c).find('a').attr('href', src_s0);
								$(c).find('a').attr('data-gallery', '#gframe-' + el.seq);
							} else {
								if(el.seq == "all_products") {
									$(c).find('a').attr('href', v.product_url);
								} else {
									if(typeof URI == 'function') URI = '/';
									if(_this.b.LUX && el.mode == 'shopping') $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/_product/' + v.seq);
									else $(c).find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/' + _this.b.PAGE + '/view/' + v.seq);
								}
							}
						}
					}
				}

				if(glink_target == '_blank') $(c).find('a').attr('target','_blank');
				else $(c).find('a').removeAttr('target');

				if(checkGFrameTitleOFF || !isTitle) $(c).find('a').attr('data-title', '');
				else $(c).find('a').attr('data-title', v.title);

				// if(adultonly_onoff == 'ON') $(c).addClass('adultonly');

				// caption
				var ftitle = $(c).find('h5.figure'),
					fcaption = $(c).find('p.figure').not('.comment'),
					fdatetime = $(c).find('.figure.datetime'),
					fhashtag = $(c).find('.figure.hashtag'),
					fbrand = $(c).find('.figure.brand'),
					fprice = $(c).find('.figure.price'),
					freview = $(c).find('.figure.review'),
					fcomment = $(c).find('.figure.comment'),
					flike = $(c).find('.figure.like'),
					fbasket = $(c).find('.figure.basket');

				$(c).find('figcaption').removeClass('hide');
				
				if (v.title || v.caption) {
					var gallery_caption = v.caption;
					gallery_caption = gallery_caption.trim().replace(/\n/g,'<br />');
					
					ftitle.html(v.title);
					fcaption.html(gallery_caption);
					if(fdatetime.length > 0) fdatetime.text(v.datetime);
					if(fhashtag.length > 0) fhashtag.text(v.hashtag);
				}

				if(g_number) {
					var g_index = String(index + 1),
						g_num = g_index.padStart(g_number, '0');
					$(c).find('.figure.number').text(g_num);
				}

				if(fbrand.length > 0) {
					var fbrand_name = (typeof v.brand_name != 'undefined' && v.brand_name) ? v.brand_name : '';
					fbrand.html(v.brand_name);
				}

				if(el.mode == 'shopping' || el.seq == 'all_products') {
					fcomment.addClass('hide');
					flike.addClass('hide');

						v.price = typeof v.price != 'undefined' ? parseFloat(v.price) : 0;
						v.sale = typeof v.sale != 'undefined' ? parseFloat(v.sale) : 0;
						var productGradeOnOff = getShoppingGradeProductGradeOnOff(v);
						$(c).attr('data-editor-grade-price-enabled', productGradeOnOff).attr('data-config-grade-price-enabled', productGradeOnOff);

						var checkPriceHidden = isShoppingGradePriceHidden(v),
							base_gallery_price = (v.price && !checkPriceHidden) ? v.price : 0,
							base_gallery_sale_price = (typeof v.sale != 'undefined' && v.sale > 0 && v.sale > v.price && !checkPriceHidden) ? v.sale : 0,
							gallery_price = base_gallery_price,
							gallery_sale_price = base_gallery_sale_price,
							gallery_sale_per = (typeof v.sale_per != 'undefined' && v.sale_per && !checkPriceHidden) ? v.sale_per+'%' : '',
							grade_price_display = g_settings.grade_price_display == 'ON',
							grade_discount_grade = getShoppingGradePreviewDiscountGrade(data.grade),
							grade_discount_applied = false,
							grade_gallery_price = 0,
							product_soldout = '품절',
							product_no_sale = (typeof g_settings.sh_soldout == 'string') ? g_settings.sh_soldout : '구매불가',
							product_status = '';
						if (
							!checkPriceHidden &&
							isShoppingGradeProductGradePriceEnabled(v)
						) {
							grade_gallery_price = calcShoppingGradeDisplayPrice(base_gallery_price, grade_discount_grade);
							grade_discount_applied = grade_gallery_price !== null;
						}
					if(v.status == 'off' && !checkPriceHidden) {
						product_status = '<span class="cl-sh-soldout">' + product_no_sale + '</span>';
					} else if(v.quantity_on == 'on' && v.quantity < 1 && !checkPriceHidden) {
						product_status = '<span class="cl-sh-soldout">' + product_soldout + '</span>';
					}

					$(c).find('.cl-sh-soldout').remove();
					if(product_status != '') $(c).attr('data-soldout',true);
					else $(c).removeAttr('data-soldout');

					$(c).find('.product-badge').remove();
					product_status += drawBadgeList(v.use_badge, data.badge_settings);

					$(c).find('.cl-sh-limit').remove();
					if(v.status == 'lim') {
                        if(v.sale_now == false) {
                            var product_limit = '<p class="cl-sh-limit">상품 구매 가능 기간이 아닙니다.</p>';
                            if(freview.length > 0) {
                                freview.after(product_limit);
                            } else {
                                $(c).find('figcaption:not(.top) .figure:last-child').after(product_limit);
                            }
                        }
                    }

					if($(c).find('ul.figure.price').length > 0) {
						// var price_off = (v.sale_price > 0 && v.sale_price > v.price) ? 100 - Math.floor((v.price / v.sale_price) * 100) : 0,
						//         off_str = (price_off > 0) ? price_off + '% ' : ''
									var off_str = (v.sale_rate > 0) ? v.sale_rate + '% ' : '';
									if(!_this.b.LUX) off_str = gallery_sale_per;
									if(!off_str && gallery_sale_price > 0 && gallery_price > 0 && gallery_price < gallery_sale_price) {
										var price_off = Math.round(((gallery_sale_price - gallery_price) / gallery_sale_price) * 100);
										off_str = (price_off > 0) ? price_off + '% ' : '';
									}
									//Ver2
									if(!checkPriceHidden) {
										var $priceWrap = $(c).find('ul.figure.price'),
											$priceVal = $priceWrap.find('.price-val'),
											$priceSale = $priceWrap.find('.price-sale'),
											$priceSalePer = $priceWrap.find('.price-sale-per');
										$priceWrap.find('.sp-price, .grade-discount-price').remove();
										if($priceSale.length > 0 && $priceSalePer.length == 0) {
											$priceSale.after('<li class="price-sale-per hide"></li>');
											$priceSalePer = $priceWrap.find('.price-sale-per');
										}
										$priceWrap.css({display:'', flexDirection:'', alignItems:''});
										$priceVal.css({order:'', display:''});
										$priceSale.css({order:'', display:'', marginRight:''});
										$priceSalePer.css({order:'', display:'', marginLeft:'', marginTop:''});
											$priceVal.html('￦' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
										$priceVal.removeClass('hide');

										if(gallery_sale_price > 0 && gallery_price < gallery_sale_price) {
											$priceSale.html('￦' + gallery_sale_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,','));
												$priceSalePer.html(off_str);
											$priceSale.removeClass('hide');
												$priceSalePer.removeClass('hide');
											if(!grade_discount_applied && _this.b.LUX && (v.hashtag).indexOf('특가세일') > -1 && $(c).find('ul.figure.price .sp-price').length == 0) {
												$(c).find('ul.figure.price .price-sale').after('<li class="sp-price">특가세일</li>');
											}
										} else {
											$priceSale.addClass('hide').html('');
											$priceSalePer.addClass('hide').html('');

										}
							
							if(grade_price_display && grade_discount_applied) {
								$priceWrap.append('<li class="grade-discount-price"><span class="grade-discount-price-value">￦' + grade_gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + '</span><span class="grade-discount-price-label">나의 할인가</span></li>');
							}

							$(c).find('ul.figure.price .price-unit-pricing').remove();
							if(v.product_unit_str) {
								$(c).find('ul.figure.price').append(`<li class="price-unit-pricing">${v.product_unit_str}</li>`); // 단위당 가격
							}
						} else {
							$(c).find('ul.figure.price .price-val').html('￦0');
							$(c).find('ul.figure.price .price-val').addClass('hide');
						}
						if(el.seq == 'all_products' && checkPriceHidden) $(c).find('ul.figure.price').html('');
						if(product_status) $(c).find('ul.figure.price').append('<li>'+product_status+'</li>');

						var badge_size = getBadgeSize(data.badge_settings);
						$(c).find('.cl-sh-soldout').removeClass('badge-small badge-medium badge-large');
						$(c).find('.cl-sh-limit').removeClass('badge-small badge-medium badge-large');
						if(badge_size) {
							$(c).find('.cl-sh-soldout').addClass(badge_size);
							$(c).find('.cl-sh-limit').addClass(badge_size);
						}
					} else {
						//Ver1
						if(fprice.length == 0) fprice = fcaption;
						if(checkPriceHidden) fprice.html('');
						else fprice.html('<span class="figure-krw">￦</span>' + gallery_price.toString().replace(/\B(?=(\d{3})+(?!\d))/g,',') + product_status);
					}

					if($(c).find('ul.figure.review').length > 0) {
						var gallery_review = (v.review_onoff && v.review_cnt) ? v.review_cnt : 0;
						if(gallery_review > 0) {
							$(c).find('ul.figure.review, ul.figure.review li').removeClass('hide');
							$(c).find('ul.figure.review .figure-review-cnt').html(gallery_review);
							$(c).find('ul.figure.review .figure-review-score').html(v.review_score);
						} else {
							$(c).find('ul.figure.review, ul.figure.review li').addClass('hide');
							$(c).find('ul.figure.review .figure-review-cnt, ul.figure.review .figure-review-score').html('');
						}
					}

					if(fbasket.length > 0) {
						var checkOldBlock = ($(c).find('.figure.basket[data-oldver="true"]').length > 0) ? true : false,
							checkOldverBasket = (typeof field_oldver != 'undefined' && field_oldver && field_oldver.indexOf('basket') > -1) ? true : false,
							checkDisabledBasket = (typeof field_disable != 'undefined' && field_disable && field_disable.indexOf('basket') > -1) ? true : false;
						if(v.basket_off || v.shopping_grade_hidden == 'ON') fbasket.addClass('cannotby hide');
						else if(el.seq == 'all_products') fbasket.removeClass('hide');
						else if(checkDisabledBasket || (!checkDisabledBasket && checkOldBlock && !checkOldverBasket)) fbasket.addClass('hide');
						else if(property.VALIDTYPE != 'SM') fbasket.addClass('hide');
						else fbasket.removeClass('hide');
					}

				} else {
					fbrand.addClass('hide');
					fprice.addClass('hide');
					freview.addClass('hide');
					fbasket.addClass('hide');

					if ( checkUseComment 
						&& g_settings.comment_display == 'ON'
						&& !(field_disable !== undefined && field_disable.indexOf('comment') > -1)
						&& fcomment.length > 0
						&& (typeof v.comment_cnt != 'undefined' && v.comment_cnt > 0)
					) {
						fcomment.removeClass('hide');
						fcomment.find('.figure-comment-cnt').html(v.comment_cnt);
					} else {
						fcomment.addClass('hide');
						fcomment.find('.figure-comment-cnt').empty();
					}

					if ( checkUseLike 
						&& (g_settings.like_display !== undefined && g_settings.like_display != 'N')
						&& !(field_disable !== undefined && field_disable.indexOf('like') > -1)
						&& flike.length > 0
					) {
						flike.removeClass('hide').find('.figure-like-cnt').html(0);
						if(v.like !== undefined) {
							flike.find('.figure-like-cnt').html(v.like.cnt);
							if (v.like.own && v.like.cnt > 0) flike.attr('data-like', v.seq).addClass('active');
						}
					} else {
						flike.addClass('hide');
					}
				}
				
				if(checkUseLike == false) flike.html('');

				if(el.mode == 'gallery') {
					if(index < data.view) {
						$(p).find('[data-loop="true"]').append($(c)[0].outerHTML); 
					} else {
						$(c).find('figure').remove();
						$(g).find('[data-loop="true"]').append($(c)[0].outerHTML);
					}
					if (total == 2) {
						$(c).find('figure').remove();
						$('.gallery-empty').append($(c)[0].outerHTML);
					}
				} else {
					$(p).find('[data-loop="true"]').append($(c)[0].outerHTML);
				}
			});
		} else {
			checkGalleryListSample = true;
			if(el.mode=='project' && _this.b.TEMPLATE == false) {
				nodes.addClass('gallery-item');
				nodes.find('a').attr('href', ((_this.b.URL=='/') ? '' : _this.b.URL) + '/' + _this.b.PAGE + '/view/template').removeAttr('data-gallery').find('img').attr('data-index',0);
			}
			if(_this.b.TEMPLATE !== false) {
				if ( checkUseComment 
					&& g_settings.comment_display == 'ON'
					&& !(g_settings.field_disable !== undefined && g_settings.field_disable.indexOf('comment') > -1)
				) {
					nodes.find('.figure.comment').removeClass('hide');
				} else {
					nodes.find('.figure.comment').addClass('hide');
				}

				if ( checkUseLike 
					&& (g_settings.like_display !== undefined && g_settings.like_display != 'N')
					&& !(g_settings.field_disable !== undefined && g_settings.field_disable.indexOf('like') > -1)
				) {
					nodes.find('.figure.like').removeClass('hide');
				} else {
					nodes.find('.figure.like').addClass('hide');
				}
			}
			$(p).find('[data-loop="true"]').append(nodes);

			if(_this.b.LUX) {
				category_onoff = 'ON';
				checkGalleryListSample = false;
			}
		}
		if(checkLoadmoreInLoop) $(p).find('[data-loop="true"]').append(glm);

        var tag = $(p)[0].outerHTML;
        var $galleryEL = $('.element[data-id="' + el.seq + '"]');

		var $twoItemGalleryClones = $('.gallery-empty').find('.gallery-item').has('[data-gallery]');
		if (el.mode == 'gallery' && total == 2 && $twoItemGalleryClones.length == 2) {
			$.each($twoItemGalleryClones, function(i,v) {
				$(g).find('[data-loop="true"]').append(v);
			});
		}

		// 샘플 이미지의 확대 링크도 등록 항목 수/상세페이지 모드와 관계없이 초기화한다.
		if ($(tag).find('[data-gallery]').length) tag = appendGalleryFrame($(tag), el.seq, el.type, g_settings);
		$galleryEL.html($(tag).html()).removeClass('preloading');
		setOldVerBlockView($galleryEL,el);
		applyRenderBgVideoLayer($galleryEL, g_settings);

		$('#el-empty').empty();
		$('.gallery-empty').remove();

		var $tag = $galleryEL.find('.shop-filter-header');
		if($tag.length) shopHeaderDisplay($tag,data);

		$galleryEL.attr('data-category',category_onoff);
		$galleryEL.attr('data-gallery-sort',gallery_sort);
		
		if(category_onoff == 'ON' || gallery_sort == 'product') {
			initGToolbar($galleryEL, { id: el.seq, settings: g_settings });
		}

		showHideGalleryField($galleryEL,g_settings);
		reloadBlockMasonry('init',$galleryEL);

		var $glmBtnWrap = $galleryEL.find('.loadmore-wrap');
		var $glmBtn = $galleryEL.find('.loadmore-wrap .gallery-loadmore');
		var checkLoadmore = (total > view && total > cookie_view && !checkGalleryListEmpty) ? true : false;
		var glm_lang = LANG;

		if(typeof g_settings.loadmore_lang != 'undefined' && g_settings.loadmore_lang && $.inArray(g_settings.loadmore_lang.toLowerCase(), ['ko','en']) > -1) glm_lang = g_settings.loadmore_lang.toLowerCase();
		else if(typeof block_lang != 'undefined' && $.inArray(block_lang, ['ko','en']) > -1) glm_lang = block_lang;
		var glm_txt = $.lang[glm_lang]['config.loadmore'];

		if($glmBtnWrap.length == 0) {
			// gallery loadmore btn - default (ver1)
			if(checkLoadmore) {
				var glm_class = (el.feature=='masonry') ? 'gallery-loadmore masonry-layout' : 'gallery-loadmore',
				glm_btn = '<div class="' + glm_class + '" data-loadmore="true" data-selector=".gallery-loadmore" data-total="' + total + '" data-id="' + el.seq + '" data-page="' + (Number(cookie_page)+1) + '" data-view="' + view + '" data-folder="' + el.folder + '" data-mode="' + el.mode + '">' + glm_txt +' &nbsp;(<span class="display">' + cookie_view + '</span> / ' + number_format(total) + ')</div>';

				if($galleryEL.find('.gallery-loadmore').length > 0) $galleryEL.find('.gallery-loadmore').replaceWith(glm_btn);
				else $galleryEL.append(glm_btn);
			} else $galleryEL.find('.gallery-loadmore').remove();

		} else {
			// gallery loadmore btn - custom (ver2)
			if(checkLoadmore) {
				if(el.feature=='masonry') $glmBtn.addClass('masonry-layout');
				else $glmBtn.removeClass('masonry-layout');
				$glmBtn.attr('data-loadmore','true').attr('data-id',el.seq).attr('data-total',total).attr('data-page',Number(cookie_page)+1).attr('data-view',view).attr('data-folder',el.folder).attr('data-mode',el.mode);
				$glmBtn.find('.label').text(glm_txt);
				$glmBtn.find('.display .view').text(cookie_view);
				$glmBtn.find('.display .total').text(total);
				$glmBtnWrap.removeClass('hide').fadeIn();
			} else {
				$glmBtnWrap.fadeOut().addClass('hide');
				$glmBtn.removeAttr('data-loadmore').removeAttr('data-id').removeAttr('data-total').removeAttr('data-page').removeAttr('data-view').removeAttr('data-folder').removeAttr('data-mode').removeClass('masonry-layout');
				$glmBtn.find('.label').text(glm_txt);
				$glmBtn.find('.display .view').text('0');
				$glmBtn.find('.display .total').text('0');
			}
		}

		if(el.seq == 'all_products') {
			if(property.ONE) $galleryEL.addClass('link-to-전체상품');
			setGToolbarAllProducts($galleryEL, g_settings, el.total.list_total);
		}

		if($galleryEL.has('input.gjs').length) setGalleryJS('load-loop',$galleryEL);
		setBlockAOS($galleryEL,{block:g_settings});
	},
	forumUpdate : function(pid,page_num,view,page,data) {
		if(page_num > 1) {
			$.forum.init(pid, page, view, page_num,'', '', '');
		} else {
			$.forum.set(pid, page_num, view, page, '', '', '',data);
		}
	},
	displayComment : function(viewData) {
		if (typeof viewData == 'undefined' || !viewData) viewData = {};
		var checkUrl = this.b.PAGE.split(',');
		var type = (checkUrl[0] == 'forum') ? 'F' : 'P';
		var check_view_empty = (this.b.VIEW && this.b.COUNT == 1 && $('.error_404.element[data-name="error_404"]').length == 1) ? true : false;
		if(type == "P" 
			&& (this.b.COUNT == 0 || check_view_empty)
		) {
			$('.error_404.element[data-name="error_404"] *[data-lang]').each(function() {
				$(this).html($.lang[LANG][$(this).attr('data-lang')]);
			});
			return false;
		}

	    var option = (this.b.PARENT.settings) ? jQuery.parseJSON(this.b.PARENT.settings) : {};  

	    if(type == 'F') {
			if($.isEmptyObject(viewData) && this.b.PARENT.settings) viewData = {elsettings: jQuery.parseJSON(this.b.PARENT.settings)};
			let tmp_elsettings = getOrDefault(viewData,'elsettings',{});
	    	let tmp_fmsettings = getOrDefault(viewData,'fm_settings',{});

			let comment_display = 'ON';
			if(getOrDefault(tmp_fmsettings,'comment_display','') != '') comment_display = tmp_fmsettings.comment_display;
			else if(getOrDefault(tmp_elsettings,'comment_display','') != '') comment_display = tmp_elsettings.comment_display;

		    if(comment_display == 'OFF') return false;
	    } else {
			if(typeof option.comment_display == 'undefined' || option.comment_display == 'OFF') return false;
	    }
	     
	    $.comment.init();
	},
	loaded : function() {
		var b = _this.b;
		if($('body').width() <= 768 && $('.dsgn-body').hasClass('sidebar')) {
			if($('header.navbar').hasClass('sidebar')) {
				cssSidebar('off');
			}
			//$('.dsgn-body').removeClass('sidebar').addClass('removed-sidebar');
		} else if ($('body').width() > 768 /*&& $('.dsgn-body').hasClass('removed-sidebar')*/) {
			if($('header.navbar').hasClass('sidebar')) {
				cssSidebar('on');
			}
			//$('.dsgn-body').removeClass('removed-sidebar').addClass('sidebar');
		}

		$('.carousel').live('click',function(){
		    $('.carousel').carousel('cycle');
		});

		$('.carousel').live({
			click: function() {
				$('.carousel').carousel('cycle');
			},
			hover:  function(){
				$('.carousel').carousel('cycle');
			}
		});

        $('.carousel').carousel({
        	pause: 'none'
        });

        $('[data-fixed-width]').each(function() {
            var $fixed_target = $(this);

            if($fixed_target.is('[data-resource-type="icon"]')) {
                if(typeof window.cleanupConfigIconFixedImageAttrs == 'function') {
                    window.cleanupConfigIconFixedImageAttrs($fixed_target);
                } else {
                    if(this && typeof this.removeAttribute == 'function') {
                        this.removeAttribute('data-fixed-width');
                        this.removeAttribute('data-fixedsize');
                        this.removeAttribute('width');
                        this.removeAttribute('height');
                    }
                    $fixed_target.css({
                        'width': '',
                        'height': ''
                    });
                }
                return true;
            }

            $fixed_target.css('width',$fixed_target.attr('data-fixed-width')+'px');
        });
        
        SCREEN = getScreen();
        var targetUrl = document.URL,
        	isMoveLink = targetUrl.match(/#/g);

        $('.menu-logo-top').show();

		if(typeof $.cookie('gallery-return-page') != 'undefined' && b.VIEW == '') {
			restoreGalleryReturnTarget();
		} else if(typeof $.cookie('gallery-item') != 'undefined' && b.VIEW == '') {
    		moveGallery($.cookie('gallery-item'));
    	} else if(typeof $.cookie('forum-item') != 'undefined' && b.VIEW == '') {
    		// console.log('loaded', 'fm_view', $.cookie('forum_content_view'));	
    		if(typeof $.cookie('forum_content_view') != 'undefined'){
                var fm_view = $.cookie('forum_content_view');
                var fv = (fm_view !== undefined && fm_view)? fm_view.split('&'):array();
                var pid = (fv)? fv[0]:'';
                var row_id = (fv)? fv[1]:'';

                setTimeout(function(){
                	scrollToBlock('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="'+row_id+'"]', 1000);
                }, 500);
    			$.removeCookie('forum-item', { path : '/' });

                $('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="'+row_id+'"]').click();
            } else {
            	scrollToBlock('.element[data-id="' + $.cookie('forum-item') + '"]', 1000);
    			$.removeCookie('forum-item', { path : '/' });
            }
    	}   

    	if($('body').width() > 768) {
    		$('.form-date').attr('type','text');
    		$('.form-date').attr('maxlength','2');
    		$('.date-yyyy').attr('maxlength','4');
    	}

        $.modalOFF();
	},
	loadPage : function(page) {

	}
}

function applyRenderBgVideoLayer(target, settings) {
	var $target = $(target);
	var hasBgMediaTarget = false;
	var hasBgMediaSettings = false;
	if($target.length == 0) return $target;

	settings = settings || {};
	hasBgMediaSettings = Object.prototype.hasOwnProperty.call(settings, 'block_bgvideo')
		|| Object.prototype.hasOwnProperty.call(settings, 'block_bgmedia');
	hasBgMediaTarget = $target.is('[data-bgmedia]') || $target.children('[data-bgvideo-layer="true"]').length > 0;
	if(!hasBgMediaSettings && !hasBgMediaTarget) {
		if(typeof window.CLBackgroundVideo != 'undefined') {
			window.CLBackgroundVideo.renderBlur($target);
		}
		return $target;
	}

	if(typeof window.CLBackgroundVideo != 'undefined') {
		window.CLBackgroundVideo.render($target, settings);
	}

	hasBgMediaTarget = $target.is('[data-bgmedia]');

	if(!hasBgMediaTarget && $target.children('[data-bgvideo-layer="true"]').length == 0) return $target;

	if(typeof window.CLBackgroundVideo == 'undefined' && !hasBgMediaTarget) {
		$target.children('[data-bgvideo-layer="true"]').remove();
	}

	return $target;
}

var aosAddblock = function(site_settings,settings,$el) {
	if($el.is('[data-type="gallery"][data-type2="premium"]') 
		|| $el.has('input.gjs').length 
		|| $el.is('.el-fixedcontact[data-type="contact"][data-type2="franchise bar"]')
	) {
		$el.attr('data-aosinfo',false);
		return false;
	}

	var block_aos_site =  (typeof site_settings.block_aos != 'undefined' && site_settings.block_aos) ? site_settings.block_aos : {},
		block_aosAll_site =  (typeof block_aos_site['all'] != 'undefined' && block_aos_site['all']) ? block_aos_site['all'] : {},
		aos_time_site = (typeof block_aosAll_site.t != 'undefined' && block_aosAll_site.t) ? block_aosAll_site.t : '',
		aos_motion_site = (typeof block_aosAll_site.m != 'undefined' && block_aosAll_site.m) ? block_aosAll_site.m : '',
		aos_duration_site = (typeof block_aosAll_site.d != 'undefined' && block_aosAll_site.d) ? block_aosAll_site.d : '700';

	var block_aos_page =  (typeof settings.block_aos != 'undefined' && settings.block_aos) ? settings.block_aos : {},
		aos_time_page = (typeof block_aos_page.t != 'undefined' && block_aos_page.t) ? block_aos_page.t : '',
		aos_motion_page = (typeof block_aos_page.m != 'undefined' && block_aos_page.m) ? block_aos_page.m : '',
		aos_duration_page = (typeof block_aos_page.d != 'undefined' && block_aos_page.d) ? block_aos_page.d : '700';


    if(block_aos_site && (aos_time_site > aos_time_page) && aos_motion_site!='no-motion' && 
    	$('body').find('.menu-lock-block').length<1 && $('body').find('.site-lock-block').length<1) { 
        $el.attr('data-aos',aos_motion_site)
        	.attr('data-aos-duration',aos_duration_site)

    	if(aos_motion_site == 'fade-zoom-in' || aos_motion_page =='fade-zoom-in') {	            
	    	$el.attr('data-aos-easing','ease-in-back');
		}
		isAosBlock = true;
		$el.attr('data-aosinfo',true);
    } else {
        if($.isEmptyObject(block_aos_page) == false && (aos_time_site < aos_time_page) && aos_motion_page!='no-motion' && 
        	$('body').find('.menu-lock-block').length<1 && $('body').find('.site-lock-block').length<1) {
            $el.attr('data-aos',aos_motion_page)
            	.attr('data-aos-duration',aos_duration_page);
        	if(aos_motion_site == 'fade-zoom-in' || aos_motion_page =='fade-zoom-in') {	            
		    	$el.attr('data-aos-easing','ease-in-back');
			}
        	isAosBlock = true;
        	$el.attr('data-aosinfo',true);
        } else $el.attr('data-aosinfo',false);
    }

	if(isAosBlock) {
		$('body,html').addClass('aos-height aos-overflowX');
	} else {
		$('body,html').removeClass('aos-height aos-overflowX');
	}
}

var mobileWebfnavCheck = function(vpmode) {
	var checkFnav = ($('.fnav').length > 0 && vpmode=="mobile_web") ? true : false,
		WebType = isMobile();
                
	if(checkFnav && WebType) {
		$('.fnav.fnav-mobile-fnav').css('margin-bottom','53px');
		$('.element.el-footer').css('margin-bottom','100px');
	} else {
		$('.mobilepc_ch').css('margin-bottom','0px');
		$('.element.el-footer').css('margin-bottom','0px');
	}	
	
	if(WebType) {
		$('.element.el-footer').addClass('mpcwebheight');	
		$.mpcWeb.mpcMusicandGoTop(checkFnav,vpmode); 
	}
}
var mobileProductBtnPosition = function(property,device_type) {
	var quick_height = $(`.quick-menu-${property.SID}.quickmenu`).innerHeight();

	if(device_type=='mobile') {
		var quick_height = $(`.quick-menu-${property.SID}.quickmenu`).innerHeight(),
			productBtn_height = $('.m-product-btn').innerHeight(),
			productBtn_position = ($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') ? quick_height : '';

		if($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') $('.m-product-btn, .product-detail-btn').css('bottom',productBtn_position);
		else $(`.quick-menu-${property.SID}.quickmenu`).css('bottom',productBtn_height+30);

	}
}

var mobileWebQuickmenuPosition = function(property,device_type) {
	var check_music = (typeof property.SETTINGS.musicUse != 'undefined' && (property.SETTINGS.musicUse === true || property.SETTINGS.musicUse == 'true')) ? true : false,
		el_fixedheight = (typeof $.cookie(`fixedcontact-${property.SID}`) != 'undefined' && $.cookie(`fixedcontact-${property.SID}`) == 'off') ? 0 : $('.element.el-fixedcontact').innerHeight(),
		el_fixedonoffHeight = 22,
		quick_height = $(`.quick-menu-${property.SID}.quickmenu`).innerHeight(),
		mpc_height = (typeof property.SETTINGS.viewportMode != 'undefined' && property.SETTINGS.vpMode_onoff===true) ? $('.mobilepc_ch').innerHeight() : 0,
		check_mpc = (typeof property.SETTINGS.viewportMode != 'undefined' && property.SETTINGS.vpMode_onoff===true) ? true : false,
		quick_position = 12,
		gotop_position = 0,
		gotoTop_position = '';

	el_fixedblockheight = el_fixedheight + el_fixedonoffHeight;

	if($('.element.el-fixedcontact').length>0) {
		if(device_type=='pc') {
			gotop_position = el_fixedblockheight + 33;
		} else {
			var fixed_position = ($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') ? quick_height : '';
			quick_position = (check_music) ? el_fixedblockheight + 45 : el_fixedblockheight + 30;
			quick_position = ($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') ? 0 : quick_position;
			
			if(check_mpc) {
				var webtype = $.mpcWeb.mpcCheckWebType();
				if(webtype=='MOBILE') {											
					quick_position = (check_music) ? mpc_height + el_fixedblockheight + 45 : mpc_height + el_fixedblockheight + 10;
					if($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') {
						quick_position = mpc_height;
						fixed_position = fixed_position + mpc_height;
					}
				}
			} 
			$('.element.el-fixedcontact').css('bottom',fixed_position);	
		}
	} else {
		gotop_position = (device_type=='pc') ? 42 : gotop_position;
		quick_position = '';
		if(check_mpc) {
			var webtype = $.mpcWeb.mpcCheckWebType();
			if(webtype=='MOBILE') {	
				if($.quickmenu['quickmenu']['img_type'][device_type]=='bottom_default') {
					quick_position = mpc_height;
				}
				else quick_position = (check_music) ? mpc_height + 45 : mpc_height + 30;
			}
		} 
	}

	if(device_type=='pc') {
		$('#goto-top').css('bottom',gotop_position);
		quick_position = gotop_position + $('#goto-top').outerHeight() + 30;

		if(check_mpc) {
			var webtype = $.mpcWeb.mpcCheckWebType();
			if(device_type=='pc' && webtype=='MOBILE') {
				quick_position = quick_position + mpc_height;
				$('.element.el-fixedcontact').css('bottom','');	
				$('#goto-top').css('bottom',gotop_position + mpc_height);
			}
		}
		
	} 
	
	$(`.quick-menu-${property.SID}.quickmenu`).css('bottom',quick_position);	
}

var quickMenuMusicPosition = function(property) {
	var sid = (typeof property != 'undefined') ? property.SID : SID,
		vpModeOnoff = (property.SETTINGS.vpMode_onoff === true) ? true : false,
		webType = $.mpcWeb.mpcCheckWebType(),
		quick_type = ($('body').width() > 768) ? 'pc' : 'mobile';

	var el_fixedheight = (typeof $.cookie(`fixedcontact-${sid}`) != 'undefined' && $.cookie(`fixedcontact-${sid}`) == 'off') ? 0 : $('.element.el-fixedcontact').innerHeight(),
		mpc_height = (vpModeOnoff && webType == 'MOBILE') ? $('.mobilepc_ch').innerHeight() : 0,
		el_fixedonoffHeight = 22,                
		el_fixedblockheight = 0,
		quick_position = 0,
		music_position = 5;

	el_fixedblockheight = el_fixedheight + el_fixedonoffHeight;
	

	if($('.element.el-fixedcontact').length > 0) {
		if(quick_type=='pc') {
			music_position = el_fixedheight + 5;
		} else {
			var quick_height = (typeof $.quickmenu['quickmenu'] != 'undefined' && $.quickmenu['quickmenu']['img_type'][quick_type]=='bottom_default') ? $(`.quick-menu-${sid}.quickmenu`).innerHeight() : 0;
			music_position = quick_height + el_fixedblockheight + 5;                    
			quick_position = music_position + $('#cl-music-player-icon').outerHeight() + 5;
	
			if(vpModeOnoff && webType == 'MOBILE') {	
				quick_position = mpc_height + quick_position;
			} 
			
			if(typeof $.quickmenu['quickmenu'] != 'undefined' && $.quickmenu['quickmenu']['img_type'][quick_type]!='bottom_default') $(`.quick-menu-${sid}.quickmenu`).css('bottom',quick_position);	
		}  

		if(vpModeOnoff && webType == 'MOBILE') {	
			music_position = music_position + mpc_height;		
			quick_position = mpc_height + quick_position;
		} 
	} 
	$('#cl-music-player-icon, #cl-music-container').css('bottom',music_position);
}

var setlimitdiskPopup = function() {
	var icon = '<i class="site-space-icon fa fa-exclamation-circle"></i>',
		str = '<div class="site-space-disk">\
					<p>'+$.lang[LANG]['plan.disk-space.popup.limit.contents']+'</p>\
				</div>\
				';

	$(this).showModalFlat(icon + $.lang[LANG]['plan.disk-space.popup.limit.title'], str,false,false).addClass('flat-site-spacelimit-modal');
	$('.modal-backdrop.in').css('opacity','0');
}

var setSitePopup = function() {
    if(typeof property.SETTINGS != 'undefined' && property.SETTINGS.showPopup === true && typeof property.SETTINGS.sitePopup != 'undefined' && property.SITELOCK != 'true') {
        sitePopupOpen();
    }
}

var sitePopupOpen = function(idx,data) {
	var site_popup = (typeof data != 'undefined' & data) ? data : new Array();
	if(site_popup.length == 0)  site_popup = (typeof property.SETTINGS.sitePopup != 'undefined' && property.SETTINGS.sitePopup) ? property.SETTINGS.sitePopup : site_popup;
	if(site_popup.length > 0) {
        $('.refresh-popup').show().removeAttr('style');
        var isShow = true;

		if(typeof idx != 'undefined') {
			if($('#'+property.SID+'Popup'+idx).length == 0) isShow = false;
			else $('#'+property.SID+'Popup'+idx).fadeIn();
		} else {

			if($('.site-popup .modal-popup').length > 0) { 
				$('.site-popup .modal-popup').fadeIn();
			} else { 
				isShow = false; 
			}
		}

		if(!isShow) {
	        var modal = $(this).showPopupModal(site_popup,property.SID);
	        return modal;
	    }
	}
}

var sitePopupResize = function() {

	if($('.popup').find('.modal-popup').length == 0) return false;
	
	var img_w = new Array(),
		total_w = 0,
		add_w = 0,
		d_m = ($('.popup-modal').hasClass('popupimg-overflow-y')) ? 30 : 15;
		d_top = $('.header.el-menu').outerHeight() + 15,
		d_left = 0,
		x = 0, y = 0, y_r = 0;

	$('.modal-popup').each(function(i) {
		if($(this).css('display') != 'none') {
			img_w[i] = $(this).width();
			total_w += img_w[i] + d_m;
		}
	});


	var isOverflow = ($('.dsgn-body').width() < (Number($('.popup-modal').children().eq(0).css('left').replace('px',''))+total_w)) ? true : false,
		display_i = -1;

	if(isOverflow) { $('.popup-modal').addClass('popupimg-overflow-y');
	} else { $('.popup-modal').removeClass('popupimg-overflow-y'); }

	$('.modal-popup').each(function(i) {
		if($(this).css('display') != 'none') {
			display_i++;

			if(isOverflow) {
				x = (display_i==0) ? d_top : d_top + (display_i*30);
				y = d_left + ((display_i+1)*30);
				y_r = 120 - y;

				img_w[i] = 'auto';
			} else {
				d_left = ($('.dsgn-body').width() - total_w)/2;

				x = d_top;
				y = d_left + add_w + (i*15);
			}
			add_w = add_w + $(this).width();

			var css_val = (isOverflow) ? {'top': x +'px', 'left': y+'px', 'right': y_r+'px', 'margin-left': '0px', 'width': img_w[i], 'max-width': $(this).width()} : {'top': x +'px', 'left': y+'px' , 'width': img_w[i]};
			$(this).css(css_val);
		}
	});

}


var activeEL = function(el) {
    if(typeof el == 'undefined' || el=='') return;
    // header_fixed = $('header.navbar').height();
    // var offset = ($('.dsgn-body').hasClass('sidebar')) ? 0 : -header_fixed;
    // $('body').scrollTo('.'+el,0,{offset:offset});
   	scrollToBlock('.'+el);
}

var setLoginoutNav = function (sid, callback) {
	$('.creatorlink-header').remove();
	$('#tpl-menu li.loginout').remove();
	var str = '<div class="creatorlink-header">\n';
	str = str + '<div class="logo-text col-md-4 col-sm-6">\n';
	str = str + '	<a href="http://creatorlink.net"><img src="https://storage.googleapis.com/i.addblock.net/main/site_creatorlink_logo.png" alt="" /></a>\n';
	str = str + '</div>\n';
	str = str + '<div class="data-site col-md-4 col-sm-6 col-xs-6">\n';
	str = str + '	<ul>\n';
	str = str + '		<li class="profile-img"></li>\n';
	str = str + '		<li><span class="text">' + sid + '</span></li>\n';
	str = str + '	</ul>\n';
	str = str + '</div>\n';
	str = str + '<div class="data-user col-md-4 col-sm-6 col-xs-6">\n';
	str = str + '	<ul class="pull-right">\n';
	str = str + '		<li class="profile-img"></li>\n';
	str = str + '		<li><span class="caret"></span></li>\n';
	str = str + '	</ul>\n';
	str = str + '	<div class="message"></div>\n';
	str = str + '</div>\n';
	str = str + '</div>\n';
	str = str + '\n';
	str = str + '\n';
	$('.header.el-menu').before(str);
	var top = ($('header').hasClass('transparent')) ? '0' : '55px';
	$('.header.el-menu').css('top',top);
	if(top == '0') $('.creatorlink-header + .popover + .fixed-position').css('top','0');

	if(typeof callback == 'function') callback();
}

var getProfileAuthor = function(sid,img) {
	var imgstr = (img == 'https://storage.googleapis.com/i.addblock.net/member/profile_default.jpg') ? 'https://storage.googleapis.com/i.addblock.net/member/profile_default_top.png' : img;
	var str = 		'<span class="hexagon">\n';
		str = str + '	<svg viewBox="0 0 32 32">\n';
		str = str + '		<pattern id="pfimg-" + sid +"" patternUnits="userSpaceOnUse" width="32" height="32">\n';
		str = str + '			<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href=""+imgstr+"" x="-2px" y="-2px" width="36" height="36"></image>\n';
		str = str + '		</pattern>\n';
		str = str + '		<polygon points="16 0 30 8 30 24 16 32 2 24 2 8" fill="url(#pfimg-" + sid +")"></polygon>\n';
		str = str + '	</svg>\n';
		str = str + '</span>\n';
	$('.data-site .profile-img').append(str);
}

var getProfileMember = function() {
	$.getJSON('/template/checkLogin', function(data) {
		// if(!data.user) { }
		var imgstr = (data.myimg == 'https://storage.googleapis.com/i.addblock.net/member/profile_default.jpg') ? 'https://storage.googleapis.com/i.addblock.net/member/profile_default_top.png' : data.myimg;
		var str = 		'<span class="hexagon">\n';
			str = str + '	<svg viewBox="0 0 32 32">\n';
			str = str + '		<pattern id="pfimg-" + data.user +"" patternUnits="userSpaceOnUse" width="32" height="32">\n';
			str = str + '			<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href=""+imgstr+"" x="-2px" y="-2px" width="36" height="36"></image>\n';
			str = str + '		</pattern>\n';
			str = str + '		<polygon points="16 0 30 8 30 24 16 32 2 24 2 8" fill="url(#pfimg-" + data.user +")"></polygon>\n';
			str = str + '	</svg>\n';
			str = str + '</span>\n';
		$('.data-user .profile-img').append(str);
		$('.data-user .profile-img').addClass('user-'+data.name);
		$('.data-user .user-name').append('<span>'+data.name+'</span>');
		// $('.data-user .logoutlink').before('<span>You&apos;re logged in as '+data.name+' </span>');

		var str3_mysite = '';
		if($('.data-site ul li span.text').text() == data.sid) {
			$('.data-site').text('');
			var isNewmessage = (data.newCount == 0 ) ? false : true;
			var str2 = 		'<ul class="sub-menu pull-right">\n';
				str2 = str2 + '	<li class="newCount">\n';
				str2 = str2 + '		<a href="/message/lists"><i class="fa fa-envelope"></i>\n';
				if(isNewmessage) str2 = str2 + '<span class="badge">"+data.newCount+"</span>\n';
				str2 = str2 + '</a>\n';
				str2 = str2 + '	</li>\n';
				str2 = str2 + '</ul>\n';
			$(".data-user .message").append(str2);
		} else {
			str3_mysite = '		<div class="item"><a href="http://'+data.sid+'.creatorlink.net"><img src="https://storage.googleapis.com/i.addblock.net/main/icon_mysite.png"/><img src="https://storage.googleapis.com/i.addblock.net/main/icon_mysite_active.png" class="active"/>'+ $.lang[LANG]['header.mysite'] + '</a></div>\n';
		}

		var str3 = 		'<div class="popover bottom" id="pop"+data.name+"">\n';
			str3 = str3 + '	<div class="arrow"></div>\n';
			str3 = str3 + '	<div class="popover-content">\n';
			str3 = str3 + '		<div class="user-name">"+data.name+"</div>\n';
			str3 = str3 + str3_mysite;
			str3 = str3 + '		<div class="item"><a href="http://creatorlink.net"><img src="https://storage.googleapis.com/i.addblock.net/main/icon_dashboard.png"/><img src="https://storage.googleapis.com/i.addblock.net/main/icon_dashboard_active.png" class="active"/>'+ $.lang[LANG]['header.dashboard'] + '</a></div>\n';
			str3 = str3 + '		<div class="item"><a href="/mypage" ><img src="https://storage.googleapis.com/i.addblock.net/main/icon_acc.png"/><img src="https://storage.googleapis.com/i.addblock.net/main/icon_acc_active.png" class="active"/>'+ $.lang[LANG]['header.mypage'] +'</a></div>\n';
			str3 = str3 + '		<div class="item"><a href="/profile/myboard" ><img src="https://storage.googleapis.com/i.addblock.net/main/icon_qna.png"/><img src="https://storage.googleapis.com/i.addblock.net/main/icon_qna_active.png" class="active"/>'+ $.lang[LANG]['header.cts'] +'</a></div>\n';
			str3 = str3 + '		<div class="item user-logout"><a href="/member/login/out" class="logoutlink"><img src="https://storage.googleapis.com/i.addblock.net/main/icon_logout.png"/><img src="https://storage.googleapis.com/i.addblock.net/main/icon_logout_active.png" class="active"/>'+ $.lang[LANG]['header.logout'] + '</a></div>\n';
			str3 = str3 + '	</div>\n';
			str3 = str3 + '	</div>\n';
		$('.creatorlink-header').after(str3);

	});
}

var pageHeight = function() {
    $('.page-comments').css('margin-top','0px');
    $('.el-footer').css('margin-top','0px');
    var docHeight = $('.dsgn-body').height();
    $('.dsgn-body').wrapInner('<div class="dsgn-body-wrap"></div>');
    var dsgnHeight = $('.dsgn-body-wrap').height();
    var diff = docHeight - dsgnHeight;
    $('.dsgn-body > .dsgn-body-wrap').contents().unwrap();
    return (diff>0) ? diff : 0;
}

var setHeight = function(height) {
	if(typeof property.VIEW == 'undefined' || property.VIEW == "") return false;
    if(height>0) {
        height = (typeof MODE == 'undefined') ? height : height-35;
        if($('.page-comments').length) {
            $('.page-comments').css('margin-top',height+'px');
		} else if($('.page-bottomlist').length) {
			$('.page-bottomlist').css('margin-top',height+'px');
        } else if($('.el-footer').length) {
            $('.el-footer').css('margin-top',height+'px');
        }
    }
}

var makeLinkUrl = function(link, one, view) {
	var link_url = '',
		link_val = '',
		link_page = normalizeRenderMenuLinkPage(link),
		is_menu = ($.inArray(link_page, property.MENULIST) > -1) ? true : false,
		regex = /^(((http(s?))\:\/\/)?)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/,
		regex2 = /^((http(s?))\:\/\/)([0-9a-zA-Z\-]+\.)+[a-zA-Z]{2,7}(\:[0-9]+)?(\/\S[^\{\}]*)?$/;

	if (one) {
    	link_url = (view) ? '/#' : '#';
    	link_url = (view && !property.PUBLISH) ? '/render/index#' : link_url;
    	if(is_menu) link_url = '/';
	} else {
        link_url = (property.PUBLISH || is_menu) ? '/' : '/render/';
	}

	if (link) {
		if (/^[^@]+@[0-9]+$/.test(link) && !/^flink@/i.test(link)) return link_url + link;
		if (link.match(/^\@/g) !== null) { // link-type: link-bookmark ==> a[attr-bookmark]
		} else if (link.match(/^flink\@[0-9]/gi) !== null) { // link-type: link-file     ==> a[attr-flink]
			return link;
		} else if ($.inArray(link_page, property.MENULIST) > -1) { // link-type: link-menu     ==> a[data-user-link]
			link_val = link_url + link_page;
		} else { // link-type: link-out      ==> a[attr-link]
			if(checkBase64Encode(decodeURIComponent(link))) link = Base64.decode(decodeURIComponent(link));
			else if (checkBase64Encode(link)) link = Base64.decode(link);

			if(!regex2.test(link) && regex.test(link)) link_val = '//' + link;
		}

		if(link_val == '') link_val = link;
	}
	return link_val;
}

var checkError = function(data) {
    if(data && (data.error_code === 'LANGUAGE_SWAP_IN_PROGRESS'
        || data.error === 'Language swap is in progress. Complete it in language settings.')
        && typeof siteLanguageRestoreSwap === 'function') {
        siteLanguageRestoreSwap();
        return true;
    }
    if(typeof data.error != 'undefined' && data.error) {
        alert(data.error);
        if(data.error=='No user data') {
            location.href='/member/login';
        }
        return true;
    }
    return false;
}

var funcCallback = function(func,callback) {
    func();
    if(typeof callback=='function') {
        callback();
    }
}

var closeClnavMega = function() {
	if(typeof $.clnav == 'undefined') return;
	if($('.cl-nav[data-layout="meganav"]').length == 0) return;
	if(!$('body').is('[data-clnav-mega="open"]')) return;

	$.clnav.setMode('mega-open', false);
}

var cssSidebar = function(onoff) {
	var width = (onoff == 'on') ? '260px' : '',
		dsgn_css = CSSJSON.toJSON($('#dsgn-body').text());

	if(width) {
		if(typeof dsgn_css['children']['.dsgn-body.sidebar'] == 'undefined') {
			dsgn_css['children']['.dsgn-body.sidebar'] = {'children' : {}, 'attributes' : { 'padding-left' : width, 'padding-top': '0px' }};
		}
	} else {
		if(typeof dsgn_css['children']['.dsgn-body.sidebar'] != 'undefined') {
			delete dsgn_css['children']['.dsgn-body.sidebar'];
		}
	}

	$('#dsgn-body').text(CSSJSON.toCSS(dsgn_css));
}

var getScreen = function() {
    var wid = window.innerWidth;

    var screen_size = 0;
    if (0 < wid && wid < 480) {
        screen_size = 320;
    } else if(wid <= 480 && wid <768) {
        screen_size = 480;
    } else if (768 <= wid && wid < 992) {
        screen_size = 768;
    } else if (992 <= wid && wid < 1200 ) {
        screen_size = 992;
    } else if (wid >= 1200) {
        screen_size = 1200;
    }

    return screen_size;
}

var getScreenIndex = function() {
    var idx = 0;
    switch(SCREEN) {
        case 320:
        case 480:
            idx = 2;
            break;
        case 769:
            idx = 1;
            break;

        case 992:
        case 1200:
            idx = 0;
            break;

        default : idx = 0; break;
    }
    return idx;
}
var setGalleryReturnItemCookie = function(parent) {
	if(typeof parent == 'undefined' || !parent) return;
	var mode = (typeof parent.mode != 'undefined') ? parent.mode : '',
		seq = (typeof parent.seq != 'undefined') ? parent.seq : '',
		page = (typeof parent.page != 'undefined') ? parent.page : '',
		pid = (typeof parent.pid != 'undefined') ? parent.pid : '';

	if (typeof property != 'undefined' && property.ONE && typeof parent.opage != 'undefined' && parent.opage) page = parent.opage;
	if (!page && typeof parent.ppage != 'undefined') page = parent.ppage;

	if($.inArray(mode, ['project', 'shopping']) == -1 || !seq) return;
	$.cookie('gallery-item', seq, { path: '/', expires: 12 * 60 * 60 * 1000 });
	$.cookie('gallery-return-page', page, { path: '/', expires: 12 * 60 * 60 * 1000 });
	$.cookie('gallery-return-block', pid, { path: '/', expires: 12 * 60 * 60 * 1000 });
	$.cookie('gallery-return-item', seq, { path: '/', expires: 12 * 60 * 60 * 1000 });
}

var galleryReturnRestorePending = false;
var galleryReturnRestoreUrl = '';

var alignGalleryReturnItem = function($item) {
	if (!$item.length || !document.documentElement.contains($item[0]) || !$item.is(':visible')) return;
	var headerBottom = 0;
	$('.cl-nav, .cl-nav-section.main, header.navbar').each(function() {
		if ($(this).is(':visible')) headerBottom = Math.max(headerBottom, this.getBoundingClientRect().bottom);
	});
	var top = $item[0].getBoundingClientRect().top;
	if (top < headerBottom || top > window.innerHeight - 100) {
		window.scrollTo(0, window.scrollY + top - headerBottom - 12);
	}
};

var clearGalleryReturnTarget = function(clearGalleryState) {
	galleryReturnRestorePending = false;
	if (clearGalleryState) {
		$.removeCookie('gallery', { path: '/' });
		$.removeCookie('gallery-item', { path: '/' });
	}
	$.removeCookie('gallery-return-page', { path: '/' });
	$.removeCookie('gallery-return-block', { path: '/' });
	$.removeCookie('gallery-return-item', { path: '/' });
};

var activateGalleryReturnTab = function(page) {
	if (!(typeof property != 'undefined' && property.ONE) || !page) return true;
	if (!window.clTabmenu) return false;
	var $button = $('.dsgn-body .cl-tabmenu .tabmenu-btn[data-page], .tabmenu-sticky-rail .cl-tabmenu .tabmenu-btn[data-page]').filter(function() {
		return String($(this).attr('data-page') || '') == String(page);
	}).first();
	if (!$button.length) return null;

	var $tabmenu = $button.closest('.cl-tabmenu');
	var parentMenuUid = $tabmenu.attr('data-parent-menu-uid') || '';
	if (typeof window.clTabmenu.activateOnepageNavigationPage == 'function'
		&& window.clTabmenu.activateOnepageNavigationPage(page, parentMenuUid)) {
		return true;
	}
	if (($tabmenu.attr('data-tabmenu-mode') || 'page') == 'section' && typeof window.clTabmenu.activateSectionPage == 'function') {
		return window.clTabmenu.activateSectionPage(page, parentMenuUid);
	} else if (typeof window.clTabmenu.activateOnepagePage == 'function') {
		return window.clTabmenu.activateOnepagePage(page, parentMenuUid);
	}
	return false;
};

var restoreGalleryReturnTarget = function(attempt) {
	attempt = attempt || 0;
	if (attempt == 0 && galleryReturnRestorePending) return false;
	galleryReturnRestorePending = true;
	var page = $.cookie('gallery-return-page') || '';
	var galleryId = $.cookie('gallery-return-block') || '';
	var itemId = $.cookie('gallery-return-item') || '';
	if (!page && !galleryId && !itemId) {
		galleryReturnRestorePending = false;
		return false;
	}
	if (typeof property != 'undefined' && property.ONE) galleryReturnRestoreUrl = location.href;

	var tabActivated = activateGalleryReturnTab(page);
	var $gallery = galleryId ? $('.element[data-id="' + galleryId + '"]') : $();
	var $item = itemId ? (galleryId ? $gallery.find('.gallery-item[data-seq="' + itemId + '"]') : $('.gallery-item[data-seq="' + itemId + '"]')) : $();
	var canRestore = tabActivated === true || (tabActivated === null && $gallery.length && $gallery.is(':visible'));
	if (canRestore && $item.length) {
		var preserveGalleryState = $item.closest('.element[data-type="gallery"]').is('[data-gjs]');
		var $targetItem = $item.first();
		moveGallery(itemId, $targetItem);
		if (typeof property != 'undefined' && property.ONE) {
			setTimeout(function() { alignGalleryReturnItem($targetItem); }, 650);
			if (document.readyState != 'complete') {
				$(window).one('load.galleryReturnAlign', function() {
					setTimeout(function() { alignGalleryReturnItem($targetItem); }, 650);
				});
			}
		}
		clearGalleryReturnTarget(!preserveGalleryState);
		return true;
	}
	if (canRestore && !itemId && $gallery.length) {
		scrollToBlock($gallery.first(), 1000);
		clearGalleryReturnTarget(true);
		return true;
	}
	if (attempt < 40) {
		setTimeout(function() { restoreGalleryReturnTarget(attempt + 1); }, 150);
	} else {
		if ($gallery.length) scrollToBlock($gallery.first(), 1000);
		clearGalleryReturnTarget(true);
	}
	return false;
};
var moveGallery = function(element, $targetItem) {
	activateGalleryReturnTab($.cookie('gallery-return-page') || '');
    var $item = $targetItem && $targetItem.length ? $targetItem : $(`.gallery-item[data-seq="${element}"]`);
    if ($item.length == 0) {
		if($(`.element[data-id="${element}"]`).length > 0) $item = $(`.element[data-id="${element}"]`);
    	else return;
    }

	if($.clnav.check()) {
		goToElement($item);
	} else {
		var header_fixed = $('header.navbar').height();
		var offset = ($('.dsgn-body').hasClass('sidebar')) ? 0 : -header_fixed;
		if($('header.navbar').hasClass('disableOffset') && !$item.hasClass('el_0')) offset = 0;

		if (property.SID != 'undefined' && property.SID == 'kdomeshelter'){
			offset -= 300;
		}

		var sTop = $item.offset().top + offset;
		$('html, body').animate({scrollTop: sTop}, 500, 'easeInOutQuart');

		$.removeCookie('gallery', { path: '/' });
		$.removeCookie('gallery-item', { path : '/' });
	}
}

var scrollToBlock = function(el, duration) {
	if(typeof duration == 'undefined') duration = 1200;
	if(typeof el == 'undefined' || !el || $(el).length == 0) return;

	if($.clnav.check()) {
		goToElement(el);
	} else {
		var header_fixed = $('header.navbar').outerHeight();
		var offset = $('.dsgn-body').scrollTop();
		if(!$('.dsgn-body').hasClass('sidebar') && !$('header.navbar').hasClass('disableOffset')) offset -= header_fixed;
		var sTop = $(el).offset().top + offset;
		$('html, body').animate({ scrollTop: sTop }, duration, 'easeInOutQuart');
	}
}

var clearDsgnbody = function() {
	closeClnavMega();

	const removeSelectors = [
		'style[id^="el_"]:not([id*=el__]):not([data-tabmenu-page-preserve])',
		'script[id^="js_"]:not([id*=el__])',
		'.element[data-id="all_products"]',
		'.psearch-view',
		'.menu-lock-block',
		'.site-lock-block',
		'.config-image-view',
		'.forum-view',
		'.page-toolbars',
		'.page-comments',
		'.page-bottomlist',
	].join(',');
	$(removeSelectors).remove();
	$('.el-footer').hide();

	var element = $('.dsgn-body .element[class*="el_"]:not([class*=el__]):not(.el-footer)');
	element.each(function() {
		const $el = $(this);
		const $parentElem = $el.closest('.elem');
		if($el.is('[data-tabmenu-page-preserve]') || $parentElem.is('[data-tabmenu-page-preserve]')) return true;

		if($parentElem.length) {
			$parentElem.remove();
		} else {
			$el.remove();
		}
	});
}

var ensureGalleryResponsiveImageClass = function($scope, fallbackImage) {
	$scope.find('img').each(function() {
		if(fallbackImage) $(this).attr('data-gallery-fallback', fallbackImage);
		else $(this).removeAttr('data-gallery-fallback');
		$(this).removeAttr('data-gallery-fallback-applied');
		var removeAttrs = [];
		if(this.attributes) {
			$.each(this.attributes, function(i, attr) {
				if(attr && attr.name !== 'class' && attr.name.indexOf('img-responsive') > -1) removeAttrs.push(attr.name);
			});
		}
		for(var i = 0; i < removeAttrs.length; i++) this.removeAttribute(removeAttrs[i]);
		$(this).addClass('img-responsive');
	});
}

var golink = function(_this,link) {
	var wloc = window.location,
		local_link = (wloc.hostname == link.hostname) ? true : false,
		local_arr = ['/_register', '/_login'];

	if(local_link && $.inArray(link.pathname,local_arr) == -1) {
    	var loc = link.pathname,
    		uri = (_this.b.PUBLISH) ? loc : loc.replace('/render/','');

    	if((uri == '/render' || uri == '/') && !_this.b.ONE) {
			uri = '';
			$.each(_this.b.SMENU,function(i,v) {
				var menu_name = getRenderMenuPage(v);
				var checkMenuName = (uri == menu_name) ? true : false,
					checkMenuLink = (typeof v.link != 'undefined' && v.link) ? true : false;

    			if(checkMenuName && checkMenuLink) {
    				uri = (v.link).replace(' ','-');
    			}
    		});
    		
    	}

    	var go = (_this.b.PUBLISH) ? '/' + uri + link.hash: '/render/' + uri + link.hash;
		// 명품 쇼핑 검색 파라미터 처리
		if((link.search).length) go = go + link.search;
		_this.history.pushState(null,_this.b.TITLE,go);

		if(typeof $.cookie('forum-item') != 'undefined') {
			// console.log('fm_view', $.cookie('forum_content_view'));
			setTimeout(function() {
	    		if(typeof $.cookie('forum_content_view') != 'undefined'){
                    var fm_view = $.cookie('forum_content_view');
                    var fv = (fm_view !== undefined && fm_view)? fm_view.split('&'):array();
                    var pid = (fv)? fv[0]:'';
                    var row_id = (fv)? fv[1]:'';

                    scrollToBlock('.element[data-id="' + $.cookie('forum-item') + '"] .tpl-forum-list-title[data-id="'+row_id+'"]', 1000);
	    			$.removeCookie('forum-item', { path : '/' });

                    $('.element[data-id="' + pid + '"] .tpl-forum-list-title[data-id="'+row_id+'"]').click();
                    // $.removeCookie('forum_content_view', { path: '/', expires: 12 * 60 * 60 * 1000 });
                } else {
                	scrollToBlock('.element[data-id="' + $.cookie('forum-item') + '"]', 1000);
	    			$.removeCookie('forum-item', { path : '/' });
                }
			}, 300);
		}
	} else {
		location.href = link.href;
	}
}


function draw_floating() {
    var fl_section_html = '',
		fl_bottom_html = '',
		fl_circle_html = '',
		el_html = '',
		data = {};
 
    $.each($('.floating_item li'), function(fi, fv){
        var fl_class = $(this).find('.icon').attr('class'),
            cid = ($(this).find('a').attr('data-cid')) ? $(this).find('a').attr('data-cid') : '',
            fl_link = ($(this).find('a').attr('data-link')) ? $(this).find('a').attr('data-link') : '',
            type = ($(this).find('a').attr('data-type')) ? $(this).find('a').attr('data-type') : '',
            data = ($(this).find('a').attr('data-data')) ? $(this).find('a').attr('data-data') : '',
            name = ($(this).find('a').attr('data-name')) ? $(this).find('a').attr('data-name') : '',
            regexp = /[0-9]+/,
            fl_url = (type=='defaultPhone') ? 'tel:'+property.TEL_LINK : data;

            if(type=='top') return true;
            fl_icon_num = (type=='defaultPhone') ? '' : `${regexp.exec(fl_class)}`;
			// fl_link = (type=='address' || type=='page_move' || type=='storefarm') ? fl_link : '';
			fl_url = (type=='defaultPhone') ? fl_url : fl_link;
			fl_url = (type=='link') ? data : fl_url;
			fl_url = (type=='email') ? 'mailto:'+data : fl_url;
			fl_url = (type=='reservation') ? data : fl_url;
			fl_url = (type=='page_move' && data=='홈') ? '/' : fl_url;
			fl_url = (type=='sms') ? 'tel:'+ data : fl_url;
			fl_url = (type=='defaultPhone2') ? 'tel:'+ data : fl_url;
			if(fl_url.includes('pf.kakao')) {
				fl_url = (fl_url.includes('http://pf.kakao') || fl_url.includes('https://pf.kakao')) ? fl_url : fl_url = 'https://' + fl_url;
			}
         
        fl_section_html += `
        <li class="" data-type="${type}" data-name="${name}" data-cid="${cid}" data-link="${fl_url}">
            <a class="btn btn_ic${fl_icon_num}" href="${fl_url}">
                <div class="in">${name}
                    <span class="ic theme_background"></span>
                </div>
            </a>
        </li>
        `;
        
		var floating_open_sid = ['hyundae09']; // modoo 모바일 플로팅메뉴 open요청
		if($.inArray(property.SID, floating_open_sid) > -1) {
			fl_icon_num = (type=='defaultPhone') ? '1' : fl_icon_num;
			fl_bottom_html += `
			<a class="link_item _button_navi" href="${fl_url}" data-type="${type}">
				<span class=" icon icon${fl_icon_num}"></span>
			</a>
			`;
			fl_circle_html += `
			<a class="link_item _button_navi _bizPhone float-navi-button" href="${fl_url}" data-type="${type}">
				<span class=" icon icon${fl_icon_num} theme_background"></span>
			</a>
			`;

		} else {
			fl_icon_num = (type=='defaultPhone') ? '1' : fl_icon_num;
			fl_bottom_html += `
			<a class="link_item _button_navi" href="${fl_url}" data-type="${type}">
				<span class=" text _text">${name}</span><span class=" icon icon${fl_icon_num}"></span>
			</a>
			`;
			fl_circle_html += `
			<a class="link_item _button_navi _bizPhone float-navi-button mfl_hide" href="${fl_url}" data-type="${type}">
				<span class="text _text">${name}</span><span class=" icon icon${fl_icon_num} theme_background"></span>
			</a>
			`;
		}

		// console.log(fl_url);
    });

    el_html += `
        <div class="btn_wrap m_floating">
			<ul class="btn_list">
				${fl_section_html}
			</ul>
		</div>
    `;

	data = {
		'fl_bottom_html' : fl_bottom_html,
		'fl_circle_html' : fl_circle_html,
		'el_html' : el_html
	}

	// 메뉴 디자인 변경시 모두 퀵메뉴랑 기존 탑버튼 위치 겹치는 문제 발생하여 기존 크링 탑버튼 숨김처리
	if(!$('._floating').hasClass('hide') && $('.floating_item li').length > 0) {
		$('.goto-top').hide().addClass('hide').css('pointer-events','none');
		    
	}
	return data;
}
    

function m_floating(fl_data) {
	if($.isEmptyObject(fl_data)) return false;
	var	settings = (typeof property.SETTINGS !='undefined' && property.SETTINGS) ? property.SETTINGS : {},
		settings_modoo = (typeof settings.modoo !='undefined' && settings.modoo) ? settings.modoo : {},
		settings_mfloating = (typeof settings_modoo.mfloating !='undefined' && settings_modoo.mfloating) ? settings_modoo.mfloating : '';

	if(settings_mfloating!='' && settings_mfloating && $('ul.floating_item._floating.modoo').length>0 && !$('._floating').hasClass('hide')) {
		var modoo_fnav_html = (settings_mfloating=='bottom') ? `
			<div class="floating_area _floating_area modoo" data-mfltype="${settings_mfloating}">
				<div class="floating_item floating_bottom _float_buttons">
					${fl_data.fl_bottom_html}
					<button type="button" class="btn_top _top_btn" data-type="top">
						<span class="blind">TOP</span><span class="icon_top"></span>
					</button>
				</div>
			</div>		
		` : `
		<div class="floating_area _floating_area modoo" data-mfltype="${settings_mfloating}">
			<div class="dimmed _bg_dimmed"></div>
			<div class="floating_item _float_buttons">
				${fl_data.fl_circle_html}
				<button type="button" class="btn_menu _toggle_btn" style="-webkit-tap-highlight-color: transparent;">
					<span class="icon nicon_more4 _icon_area theme_background"></span>
				</button>
			</div>
		</div>`
		;


		var floating_open_sid = ['hyundae09']; // modoo 모바일 플로팅메뉴 open요청
		if($.inArray(property.SID, floating_open_sid) > -1) {
			modoo_fnav_html = `
				<div class="floating_area _floating_area modoo" data-mfltype="${settings_mfloating}">
					<div class="floating_item _float_buttons">
						${fl_data.fl_circle_html}
						<button type="button" class="btn_menu _toggle_btn" style="-webkit-tap-highlight-color: transparent;">
							<span class="icon nicon_more4 _icon_area theme_background"></span>
						</button>
					</div>
				</div>`;
		}
		//$('.dsgn-body.modoo').append(modoo_fnav_html); 기존 코드
		
		if ($('.dsgn-body.modoo').length > 0) {
			$('.dsgn-body.modoo').append(modoo_fnav_html);
		} else if (property?.SETTINGS?.modoo?.floating) { // 모두 사이트 메뉴 디자인 변경 시 dsgn-body에 modoo가 포함되지 않아 모바일에서 퀵메뉴 안 보이는 문제 해결
			$('.dsgn-body').append(modoo_fnav_html);
		} 
		
	}
	
}

function isMenuLock(callback) {
	var deferred = $.Deferred();
    var is_lock_block = 'active', r;
    var display_target = (property.VIEW) ? '.cl-s-product-detail, .lux-product-block, .cl-s-product-review, .cl-s-product-qna, .page-comments, .page-bottomlist' : '';

    // if(property.VALIDPLAN && property.ISLOCK == 'true') { 
    if(property.ISLOCK == 'true') {
		setRenderTabmenuLockPending(property.PAGE, true);
		r = $.post('/template/menuLockController/type/lock_check', {s: property.SMENU, sid: property.SID, page: property.PAGE, publish : property.PUBLISH}, function(data) {
			var lock_type = data.lock_type,
				lock_error_type = (typeof data.error_data != 'undefined' && data.error_data.type) ? '.' + data.error_data.type : '';
			
			if(!data.error && data.result) { 
				property.ISLOCK = 'false';
				setRenderTabmenuLockPending(property.PAGE, false);
			} else {
				if(property.PUBLISH && lock_type == 'umlevel' && $.inArray(lock_error_type, ['', '.unlikesite', '.creatorlink']) > -1) {
					var returnUrl = location.pathname + location.search + location.hash;
					location.href = '/_login?refer=' + encodeURIComponent(returnUrl);
					return false;
				}
				// var checkGotoURL = '';
				// if((property.SITEUM == '1' || property.SITEUM == '2') && lock_error_type == '') checkGotoURL = '/_login';
				// else if(property.SITEUM == '2'&&  $.inArray(lock_error_type,['.unlikesite','.creatorlink']) > -1) checkGotoURL = '/_register';
				// if(checkGotoURL) {
				// 	location.href = checkGotoURL;
				// 	return false;
				// }

				var text = $.lang[LANG]['render.menu-lock.' + lock_type + '.text'];
				if (typeof data.menuLockMsg !== 'undefined' && data.menuLockMsg) {
					text = data.menuLockMsg;
				}

				if (lock_type=='umlevel') {
					if(lock_error_type == '' && property.SITEUM == '1') lock_error_type = '.onlylogin';

					text = $.lang[LANG]['render.menu-lock.' + lock_type + '.text' + lock_error_type ];
					if(lock_error_type == '.lowerlevel') text = text.replace(/\#/gi, data.error_data.umlevel);
				} else if (lock_type == 'grade') {
					if(lock_error_type == '.nonmember' || (lock_error_type == '' && property.SITEUM == '1')) {
						if(property.PAGE!='_login' && property.PAGE!='_register' && property.PAGE!='_forgot') {
							location.href='/_login';
							return false;
						}
						lock_error_type = '.onlylogin';
					}

					text = $.lang[LANG]['render.menu-lock.' + lock_type + '.text' + lock_error_type ];
					if(typeof text == 'undefined') {
						text = $.lang[LANG]['render.menu-lock.umlevel.text' + lock_error_type] || $.lang[LANG]['render.menu-lock.umlevel.text.onlylogin'] || $.lang[LANG]['render.menu-lock.umlevel.text'];
					}
					if(lock_error_type == '.lowerlevel') text = text.replace(/\#/gi, data.error_data.grade);
				}

				var str = '\
							<div class="menu-lock-block">\
								<div class="inner-box text-center">\
									<div class="form-inline" role="form">\
										<div class="text">\
											<p> ' + text + ' </p>\
										</div>';
					if(lock_type=='password') {
						str = str + '\
										<div class="form-group">\
											<input class="form-control" type="password" placeholder="password" data-lock-password=""/>\
											<label class="error-text"></label>\
										</div>\
										<div class="form-group">\
											<span class="btn" data-edit="true" data-selector=".btn" data-lock-submit="">'+$.lang[LANG]['render.lock.password.submit']+'</span>\
										</div>\
						';
					}
					str = str + '\
									</div>\
								</div>\
							</div>\
				';
				if($.clnav.check()) {
					$('.dsgn-body').prepend(htmlspecialchars_decode(str));
				} else {
					$('.header.el-menu').after(htmlspecialchars_decode(str));
				}
		        $('#page-loading-css').remove();
			}
		    if(typeof callback == 'function') {
		    	callback();

		    	if(display_target) {
					setTimeout(function() {
				    	if(property.ISLOCK == 'true') $(display_target).addClass('hide');
				    	else $(display_target).removeClass('hide');
					},20);
		    	}
		    }

    	},'json');
	} else {
		setRenderTabmenuLockPending(property.PAGE, false);
	    if(typeof callback == 'function') {
	    	callback();
			setTimeout(function() {
				$('.header.el-menu.hide').removeClass('hide');
				if(display_target) $(display_target).removeClass('hide');
			},20);
	    }
	}

	deferred.resolve();
	return deferred.promise();
}

function isSitePasswordLock() {
	var deferred = $.Deferred();
	let last_activity = localStorage.getItem("last_activity");
	let ss_site_lock = localStorage.getItem('ss_' + property.SID + '_site_lock');
    
    if (last_activity && ss_site_lock) {
    	let timeDiff = Math.floor(Date.now() / 1000) - Number(last_activity);
    	// console.log(Math.floor(Date.now() / 1000), Number(last_activity), timeDiff);
    	if (timeDiff > 3600) {
	    	// console.log('localStorage clear');
	        localStorage.removeItem('last_activity');
	        localStorage.removeItem('ss_' + property.SID + '_site_lock');
	        setTimeout(function(){
	        	location.href = '/';
	        });
	    }
    }

	if(property.SETTINGS.sitePermit == undefined) {
		property.SETTINGS.sitePermit = 1;
	}

	if(property.SETTINGS.sitePermit == 3) {
		let pw = (ss_site_lock)? ss_site_lock : '';
		r = $.post('/template/siteLockController/type/lock_check', {sid: property.SID, publish : property.PUBLISH, pw: pw}, function(data) {
			var lock_error_type = (typeof data.error_data != 'undefined' && data.error_data.type) ? '.' + data.error_data.type : '';
			if(!data.error && data.result) { 
				property.SETTINGS.sitePermit = 1;
			} else {
				var str = '\
					<div class="site-lock-block passwordonly">\
						<div class="inner-box text-center">\
							<div class="form-inline" role="form">\
								<div class="text">\
									<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="625 326 116 116" width="114" height="114"><path d="M700.5 379.5h-36v-12c0-9.92 8.08-18 18-18s18 8.08 18 18v12zm-34-2h32v-10c0-8.82-7.18-16-16-16s-16 7.18-16 16v10z"/><path d="M700.88 415.5h-36.75c-4.2 0-7.63-3.42-7.63-7.63v-22.75c0-4.2 3.42-7.63 7.63-7.63h1.38v2h-1.38c-3.1 0-5.63 2.52-5.63 5.63v22.75c0 3.1 2.52 5.63 5.63 5.63h36.75c3.1 0 5.63-2.52 5.63-5.63v-22.75c0-3.1-2.52-5.63-5.63-5.63h-1.38v-2h1.38c4.2 0 7.63 3.42 7.63 7.63v22.75c-.01 4.21-3.43 7.63-7.63 7.63z"/><path d="M665.5 377.5h34v2h-34z"/><path d="M683 442c-31.98 0-58-26.02-58-58s26.02-58 58-58 58 26.02 58 58-26.02 58-58 58zm0-114c-30.88 0-56 25.12-56 56s25.12 56 56 56 56-25.12 56-56-25.12-56-56-56z"/><circle cx="683" cy="393" r="4"/><path d="M683 403c-.55 0-1-.45-1-1v-9c0-.55.45-1 1-1s1 .45 1 1v9c0 .55-.45 1-1 1z"/></svg>';
						var savedSiteLockTitle = (typeof data.sitelock_text != 'undefined') ? String(data.sitelock_text).trim() : '',
							siteLockTitle = savedSiteLockTitle || $.lang[LANG]['render.site-lock.password.text'];
						str += '<p class="title"></p>';
						str += '</div>\
								<div class="form-group">\
									<div>\
										<input type="password" placeholder="'+$.lang[LANG]['render.site-lock.password.placeholder']+'" data-lock-password=""/>\
										<label class="error-text"></label>\
									</div>\
									<span class="btn" data-edit="true" data-selector=".btn" data-lock="site" data-lock-submit="">\
									<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="676 378.59 13 9.41" width="13" height="9"><path d="m681 388-5-5 1.41-1.41 3.59 3.58 6.59-6.58L689 380z"></path></svg>\
									</span>\
								</div>\
							</div>\
						</div>\
					</div>\
				';
				if($.clnav.check()) {
					$('.dsgn-body').prepend(htmlspecialchars_decode(str));
				} else {
					$('.header.el-menu').after(htmlspecialchars_decode(str));
				}
				$('.site-lock-block.passwordonly .title').first().text(siteLockTitle);
			}
			if(data.reload === true && data.result) {
				setTimeout(function(){
					location.reload();
				});
			}
		}, 'json');
	}
	
    deferred.resolve();
	return deferred.promise();
}

function isUserCertified(history) {
	var referrer = (document.referrer !== undefined)? document.referrer.replace(/^https?:\/\//, ''):'';
	var seg = referrer.split('/');

	if(property.CERT_USE == 'A' && property.VALIDTYPE != 'BN' && property.VALIDTYPE != 'SM') { //요금제 만료
		var str = '\
			<div class="site-lock-block">\
				<div class="inner-box text-center">\
					<div class="form-inline">\
						<div class="text">\
							<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 118 118" width="118" height="118"><path d="M76.88 52.5h-.38v-10c0-9.92-8.08-18-18-18s-18 8.08-18 18v10h-.38c-4.2 0-7.62 3.42-7.62 7.62v22.75c0 4.2 3.42 7.62 7.62 7.62h36.75c4.2 0 7.62-3.42 7.62-7.62V60.12c.01-4.2-3.41-7.62-7.61-7.62zm-34.38-10c0-8.82 7.18-16 16-16s16 7.18 16 16v10h-32v-10zm40 40.38c0 3.1-2.52 5.62-5.62 5.62H40.12c-3.1 0-5.62-2.52-5.62-5.62V60.12c0-3.1 2.52-5.62 5.62-5.62h36.76c3.1 0 5.62 2.52 5.62 5.62v22.76z"/><path d="M59 1C27.02 1 1 27.02 1 59s26.02 58 58 58 58-26.02 58-58S90.98 1 59 1zm0 114C28.12 115 3 89.88 3 59S28.12 3 59 3s56 25.12 56 56-25.12 56-56 56z"/><path d="M59 64c-2.21 0-4 1.79-4 4 0 1.86 1.28 3.41 3 3.86V77c0 .55.45 1 1 1s1-.45 1-1v-5.14c1.72-.45 3-2 3-3.86 0-2.21-1.79-4-4-4z"/></svg>\
							<p class="title">'+$.lang[LANG]['siteum.site.access.limit']+'</p>\
						</div>\
					</div>\
				</div>\
			</div>\
		';

		if($.clnav.check()) {
			$('.dsgn-body').prepend(htmlspecialchars_decode(str));
		} else {
			$('.header.el-menu').after(htmlspecialchars_decode(str));
		}
		return false;
	}

	r = $.post('/template/isUserCertified', {sid: property.SID, publish : property.PUBLISH}, function(data) {
		var cert_form = '';

		// JH 주석2 : 문제 시 아래 주석
		if(property.CERT_USE == 'A' && typeof data.cert_adult != 'undefined' && data.cert_adult == 'N') {
			_this.b.certOpenChk = true;
		}
		

		if((property.CERT_USE == 'Y' && data.cert != 'Y') || (property.CERT_USE == 'A' && data.cert_adult != 'Y')) {
			// V2: ordr_idxx는 서버(cert_req)에서 생성 — 프런트 init_orderid() 불필요
			cert_form = '\
				<form name="form_auth" method="post" action="/cert_req">\
			        <input type="hidden" name="param_opt_1" value="myinfo"/>\
			        <input type="hidden" name="param_opt_2" value="'+data.userid+'"/>\
				</form>\
				<form name="myinfo_form" method="post" action="/_myinfo_proc">\
				<input type="hidden" id="cert_data" name="cert_data" value="">\
					<input type="hidden" id="input-name" name="name" value="'+data.name+'">\
					<input type="hidden" id="input-birth" name="birth" value="'+data.birth+'">\
					<input type="hidden" id="input-tel" name="tel" value="'+data.tel+'">\
					<input type="hidden" id="input-gender" name="gender" value="'+data.gender+'">\
					<input type="hidden" id="input-email" name="email" value="'+data.email+'">\
					<input type="hidden" id="input-id" name="id" value="'+data.userid+'">\
				</form>\
			';

			if(property.CERT_USE == 'Y'){
				if(property.SETTINGS.sitePermit == '2Y') {
					if(!data.userid){
						if(property.ONE && !property.VIEW) { //onepage site
							var onpage_seq = property.pageContent.index[0]['seq'];
							if(onpage_seq!='login' && onpage_seq!='register' && onpage_seq!='forgot'){
								location.href='/_login';
							}
						} else {
							if(property.PAGE!='_login' && property.PAGE!='_register' && property.PAGE!='_forgot') {
								location.href='/_login';
							}
						}
						
					} else {
						var str = '\
						<div class="site-lock-block useronly">\
							<div class="inner-box text-center">\
								<div class="form-inline">\
									<div class="text">\
									'+cert_form+'\
										<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs/><g><circle cx="-220.9" cy="60" r="24" class="cls-9"/></g><g/><g><circle cx="60" cy="24" r="22" style="fill:#dbdbdb;"/><path d="M54 52h12c16.56 0 30 13.44 30 30v12c0 4.42-3.58 8-8 8H32c-4.42 0-8-3.58-8-8V82c0-16.56 13.44-30 30-30Z" style="fill:#dbdbdb;"/><path d="m97.34 71.03 3.8 2.58c.67.46 1.43.77 2.23.92l4.51.86a5.95 5.95 0 0 1 4.73 4.73l.86 4.51c.15.8.47 1.56.92 2.23l2.58 3.8a5.942 5.942 0 0 1 0 6.68l-2.58 3.8c-.46.67-.77 1.43-.92 2.23l-.86 4.51a5.95 5.95 0 0 1-4.73 4.73l-4.51.86c-.8.15-1.56.47-2.23.92l-3.8 2.58a5.942 5.942 0 0 1-6.68 0l-3.8-2.58c-.67-.46-1.43-.77-2.23-.92l-4.51-.86a5.95 5.95 0 0 1-4.73-4.73l-.86-4.51c-.15-.8-.47-1.56-.92-2.23l-2.58-3.8a5.942 5.942 0 0 1 0-6.68l2.58-3.8c.46-.67.77-1.43.92-2.23l.86-4.51a5.95 5.95 0 0 1 4.73-4.73l4.51-.86c.8-.15 1.56-.47 2.23-.92l3.8-2.58a5.942 5.942 0 0 1 6.68 0Z" style="fill:#4D94FA"/><path d="M94 74c.39 0 .77.12 1.09.34l3.8 2.58c1.13.77 2.39 1.29 3.74 1.55l4.51.86c.79.15 1.39.76 1.54 1.54l.86 4.51c.26 1.35.78 2.6 1.55 3.74l2.58 3.8c.45.66.45 1.52 0 2.18l-2.58 3.8a9.941 9.941 0 0 0-1.55 3.74l-.86 4.51c-.15.79-.76 1.39-1.54 1.54l-4.51.86c-1.35.26-2.6.78-3.74 1.55l-3.8 2.58c-.32.22-.7.34-1.09.34s-.77-.12-1.09-.34l-3.8-2.58a9.941 9.941 0 0 0-3.74-1.55l-4.51-.86c-.79-.15-1.39-.76-1.54-1.54l-.86-4.51c-.26-1.35-.78-2.6-1.55-3.74l-2.58-3.8c-.45-.66-.45-1.52 0-2.18l2.58-3.8a9.941 9.941 0 0 0 1.55-3.74l.86-4.51c.15-.79.76-1.39 1.54-1.54l4.51-.86c1.35-.26 2.6-.78 3.74-1.55l3.8-2.58c.32-.22.7-.34 1.09-.34m0-4c-1.17 0-2.33.34-3.34 1.03l-3.8 2.58c-.67.46-1.43.77-2.23.92l-4.51.86a5.95 5.95 0 0 0-4.73 4.73l-.86 4.51c-.15.8-.47 1.56-.92 2.23l-2.58 3.8a5.942 5.942 0 0 0 0 6.68l2.58 3.8c.46.67.77 1.43.92 2.23l.86 4.51a5.95 5.95 0 0 0 4.73 4.73l4.51.86c.8.15 1.56.47 2.23.92l3.8 2.58c1.01.69 2.18 1.03 3.34 1.03s2.33-.34 3.34-1.03l3.8-2.58c.67-.46 1.43-.77 2.23-.92l4.51-.86a5.95 5.95 0 0 0 4.73-4.73l.86-4.51c.15-.8.47-1.56.92-2.23l2.58-3.8a5.942 5.942 0 0 0 0-6.68l-2.58-3.8c-.46-.67-.77-1.43-.92-2.23l-.86-4.51a5.95 5.95 0 0 0-4.73-4.73l-4.51-.86c-.8-.15-1.56-.47-2.23-.92l-3.8-2.58A5.919 5.919 0 0 0 94 70Z" style="fill: #4789e7;"/><path d="M91.59 101.71c-.51 0-1.02-.2-1.41-.59l-6.59-6.59c-.78-.78-.78-2.05 0-2.83s2.05-.78 2.83 0l5.17 5.17 10-10c.78-.78 2.05-.78 2.83 0s.78 2.05 0 2.83l-11.41 11.41c-.39.39-.9.59-1.41.59Z" style="fill:#fff"/></g></svg>\
										<p class="title">'+$.lang[LANG]['siteum.cert.user']+'</p>\
										'+$.lang[LANG]['siteum.cert.user.txt']+'\
										<button class="btn cl-s-btn cl-s-btn-full btn-cert" onclick="return auth_type_check(true);">\
										<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><path d="M22 0H10C7.79 0 6 1.79 6 4v24c0 2.21 1.79 4 4 4h12c2.21 0 4-1.79 4-4V4c0-2.21-1.79-4-4-4zm2 28c0 1.1-.9 2-2 2H10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v24z"/><path d="M18 4h-4c-.55 0-1 .45-1 1s.45 1 1 1h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
										'+$.lang[LANG]['siteum.cert.user.btn']+'</button>\
										<a class="btn cl-s-btn cl-s-btn-primary cl-s-btn-full logout" href="javascript:;">'+ $.lang[LANG]['siteum.cert.user.exit'] +'</a>\
									</div>\
								</div>\
							</div>\
						</div>\
						';
						if($.clnav.check()) {
							$('.dsgn-body').prepend(htmlspecialchars_decode(str));
						} else {
							$('.header.el-menu').after(htmlspecialchars_decode(str));
						}

						$(document).on('click', '.btn.logout', function(e){
							e.preventDefault();
							$.getJSON('/umember/login/out', function(r) {
								if($.cookie('cert_popup') !== undefined) {
									$.removeCookie('cert_popup', true, { path: '/', expires: 12 * 60 * 60 * 1000 });
								}							
								location.reload();
							},'json');
						});
					}
				} else {
					if($.inArray(property.PAGE, ['_register', '_login', '_forgot', '_mypost', '_myinfo']) == -1) {
						var modal_content = '<p class="text-center">' + $.lang[LANG]['siteum.cert.identify.verification.txt.1'] + '</p>\
							<div class="info">\
							' + $.lang[LANG]['siteum.cert.identify.verification.txt.2'] + '\
							</div>';

						if(data.cert == 'N') {
				        	modal_content += cert_form;
							$(this).showModalFlat($.lang[LANG]['siteum.cert.identify.verification'], modal_content, true, true, function() {
								auth_type_check(true);
							}, $.lang[LANG]['siteum.cert.identify.colse.btn'], $.lang[LANG]['siteum.cert.identify.verification.btn'],'modal-dialog cl-cmmodal cl-s-btn w560 cl-p70 cl-modal cl-close-btn user-not-cert-modal', false, function(){ //close
								$.getJSON('/umember/login/out', function(r) {
									location.href = r.url;
									// location.href = '/';
								},'json');
							}, '', function() { //hide
								$.getJSON('/umember/login/out', function(r) {
									location.href = r.url;
									// location.href = '/';
								},'json');
							});
						}
					}
				}
			} else if(property.CERT_USE == 'A') {
				if(!data.userid){
					if(property.ONE && !property.VIEW) { //onepage site
						var onpage_seq = property.pageContent.index[0]['seq'];
						if(onpage_seq!='login' && onpage_seq!='register' && onpage_seq!='forgot'){
							location.href='/_login';
						}
					} else {
						if(property.PAGE!='_login' && property.PAGE!='_register' && property.PAGE!='_forgot') {
							location.href='/_login';
						}
					}
					
				} else {
					var str = '\
					<div class="site-lock-block adultonly">\
						<div class="inner-box text-center">\
							<div class="form-inline">\
								<div class="text">\
								'+cert_form+'\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><path class="st54" d="M49.68 82.35h-4.82V41.79l-8 4.89v-4.76l8.57-5.52h4.25v45.95z"/><path class="st54" d="M80.58 44.77c.42 1.35.78 3.33 1.08 5.94.3 2.6.44 5.83.44 9.68 0 2.71-.18 5.34-.54 7.9-.36 2.56-.98 4.92-1.87 7.08-.97 2.24-2.34 4.04-4.09 5.4-1.76 1.35-3.99 2.03-6.7 2.03-1.86 0-3.54-.31-5.05-.92-1.5-.61-2.74-1.38-3.71-2.32a9.926 9.926 0 0 1-2.13-3.43c-.49-1.31-.73-2.52-.73-3.62h5.65c0 .51.1 1.2.29 2.06.19.87.52 1.6.98 2.19.46.59 1.11 1.1 1.94 1.52.83.42 1.79.63 2.89.63 1.48 0 2.78-.53 3.9-1.59s1.98-2.41 2.57-4.06c.59-1.65 1.03-3.37 1.3-5.17s.41-3.5.41-5.11v-2.41c-.85 1.23-1.9 2.22-3.17 2.98-1.61.97-3.28 1.46-5.01 1.46-2.12 0-3.9-.32-5.36-.95-1.46-.63-2.76-1.61-3.9-2.92-1.06-1.27-1.86-2.86-2.41-4.76s-.83-3.87-.83-5.9c0-1.99.29-3.92.86-5.81.57-1.88 1.39-3.48 2.44-4.79 1.14-1.27 2.55-2.21 4.22-2.83 1.67-.61 3.33-.92 4.98-.92 1.61 0 3.24.32 4.89.95s3.05 1.59 4.19 2.86c1.06 1.32 1.88 2.93 2.47 4.83zm-19.17 5.78c0 1.44.17 2.8.51 4.09.34 1.29.85 2.42 1.52 3.4.68.97 1.5 1.71 2.48 2.22.97.51 1.99.76 3.05.76 1.02 0 2.01-.25 2.98-.76.97-.51 1.82-1.25 2.54-2.22.63-.97 1.13-2.1 1.49-3.4.36-1.29.54-2.66.54-4.09 0-1.44-.18-2.8-.54-4.09-.36-1.29-.86-2.42-1.49-3.4a8.128 8.128 0 0 0-2.54-2.19c-.97-.53-1.97-.79-2.98-.79-1.06 0-2.07.26-3.05.79a7.51 7.51 0 0 0-2.48 2.19c-.68.97-1.19 2.11-1.52 3.4a15.97 15.97 0 0 0-.51 4.09z"/><path class="st54" d="M119 58h-9v-9h-4v9h-9v4h9v9h4v-9h9z"/><path d="M100.91 81C93.26 95.83 77.8 106 60 106c-25.36 0-46-20.64-46-46s20.64-46 46-46c17.8 0 33.26 10.17 40.91 25h4.47C97.44 21.88 80.11 10 60 10c-27.61 0-50 22.39-50 50s22.39 50 50 50c20.11 0 37.44-11.88 45.38-29h-4.47z" fill="#e00"/></svg>\
									<p class="title">'+$.lang[LANG]['siteum.cert.adult']+'</p>\
									'+$.lang[LANG]['siteum.cert.adult.txt']+'\
									<button class="btn cl-s-btn cl-s-btn-full btn-cert" onclick="return auth_type_check(true);">\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><path d="M22 0H10C7.79 0 6 1.79 6 4v24c0 2.21 1.79 4 4 4h12c2.21 0 4-1.79 4-4V4c0-2.21-1.79-4-4-4zm2 28c0 1.1-.9 2-2 2H10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h12c1.1 0 2 .9 2 2v24z"/><path d="M18 4h-4c-.55 0-1 .45-1 1s.45 1 1 1h4c.55 0 1-.45 1-1s-.45-1-1-1z"/></svg>\
									'+$.lang[LANG]['siteum.cert.adult.btn']+'</button>\
									<a class="btn cl-s-btn cl-s-btn-primary cl-s-btn-full logout" href="javascript:;">'+ $.lang[LANG]['manager.site-um.logout'] +'</a>\
								</div>\
							</div>\
						</div>\
					</div>\
					';
					if($.clnav.check()) {
						$('.dsgn-body').prepend(htmlspecialchars_decode(str));
					} else {
						$('.header.el-menu').after(htmlspecialchars_decode(str));
					}

					$(document).on('click', '.btn.logout', function(e){
						e.preventDefault();
						$.getJSON('/umember/login/out', function(r) {
							if($.cookie('cert_popup') !== undefined) {
								$.removeCookie('cert_popup', true, { path: '/', expires: 12 * 60 * 60 * 1000 });
							}							
							location.reload();
						},'json');
					});
				}
	    	}
		}
	}, 'json');
}

function call_auth_data(frm) {
	auth_data(frm);
}

var fonts_ko = ["@Korean", "IBM Plex Sans KR", "KoPub Batang", "Black Han Sans", "Gmarket Sans", "Godo", "Kukdetopokki", "Nanum Gothic", "Nanum Gothic Coding", "Nanum Myeongjo", "Nanum Barun Gothic", "Nanum Pen Script", "Nanum Barun Pen", "Nanum Brush Script", "Nanum Square", "Nanum Square Round", "Daraehand", "Dohyeon", "Recipekorea", "Monsori", "Noto Sans KR", "Noto Serif CJK KR", "BB Tree Gothic","BB Tree Namu",  "BB Tree Hand", "Seoul Namsan", "Seoul Hangang", "Suit", "Spoqa Han Sans", "S CoreDream", "Yeonsung", "Oseong and HanEum", "Iropke Batang", "EASTARJET", "Jalnan", "Jeju Gothic", "Jeju Myeongjo", "Jeju Hallasan", "Jua", "Youth", "Pretendard", "Hangyule", "Hanna"],
    fonts_en = ["@English", "Abel", "Abril Fatface", "Alegreya", "Aliquam", "Archivo", "Belleza", "Cardo", "Chakra Petch", "Caveat", "Cookie", "Cutive Mono", "Dancing Script", "Dosis", "Fredoka One", "Great Vibes", "Ibarra Real Nova", "Inter", "Jost", "Krona One", "Lato", "League Spartan", "Libre Baskerville", "Lora", "Montserrat", "Muli", "Nixie One", "Noto Sans", "Open sans", "Oswald", "Parisienne", "Playball", "Playfair Display", "Poppins", "PT Sans", "PT Serif", "Questrial", "Quicksand", "Raleway", "Roboto", "Roboto Slab", "Space Mono", "Source Code Pro", "Staatliches", "Stalemate", "Titillium Web"],
    fonts_ja = ["@Japanese", "Hannari", "Hokkori", "IoEI", "JKG", "MS Gothic", "MS Mincho", "Noto Sans JP", "Noto Serif JP"],
    fonts_th = ["@Thai", "Cyclin", "Hai Heritage Pro", "HFF Thai Dye", "Owah Tagu Siam NF"],
    fonts_ar = ["@Arabic", "Aceh Darusalam", "Amiri", "ArabDances", "Boecklins Universe", "Catharsis Bedouin", "Himchuli", "Kanisah", "Satyajit"],
    fonts_cr = ["@Cyrillic", "20db", "Alpha Echo", "Anonymous Pro", "Arsenal", "Bebas Neue", "Bitter", "Charis SIL", "Fira Mono", "Lato CR"],
    fonts_he = ["@Hebrew", "Alef", "Ezra SIL", "MendelSiddurMW"],
    fonts_ch = ["@Chinese", "cwTeXHei", "cwTeXKai", "cwTeXMing", "cwTeXYen", "Noto Sans SC", "Noto Sans TC", "Noto Serif SC", "Noto Serif TC"],
    fonts_vi = ["@Vietnamese", "Han Nom Gothic"];
    FONTS = [];

for(i=0; i<UFONTS.length; i++){
    var fonts = eval('fonts_'+UFONTS[i]);
    FONTS = arrayUnique(fonts.concat(FONTS));
}

function galleryStartHover() {
    $(this).find('figure').addClass('hover');
};
function galleryCloseHover() {
    $(this).find('figure').removeClass('hover');
};
function galleryMovelink() {
	$(this).find('a').click();
};

$(function () {
	$(document).on('click', '.modoo._floating_area[data-mfltype^="ci"] ._toggle_btn', function(){
		var navi_btn = $('.modoo._floating_area[data-mfltype^="ci"]').find('.float-navi-button');

		if(navi_btn.hasClass('mfl_hide')) {
			$('.modoo._floating_area[data-mfltype^="ci"]').removeClass('fl_open').addClass('fl_open');
			$('.modoo._floating_area[data-mfltype^="ci"]').find('.float-navi-button').removeClass('mfl_hide');
			$(this).removeClass('float-navi-open').addClass('float-navi-open');
			$(this).find('._icon_area').removeClass('nicon_more4').addClass('nicon_close');
		} else {
			$('.modoo._floating_area[data-mfltype^="ci"]').removeClass('fl_open');
			$('.modoo._floating_area[data-mfltype^="ci"]').find('.float-navi-button').addClass('mfl_hide');
			$(this).removeClass('float-navi-open');
			$(this).find('._icon_area').removeClass('nicon_close').addClass('nicon_more4');
		}
		
	});

	$(document).on('click', '.nonePrice', function () {
		alert('로그인 후 이용이 가능합니다.');
		if (property['VALIDTYPE'] != 'SM') {
			$('.login .cl_icon_profile').click();
		} else {
			location.href='/_login';
		}
		return false;
	});

	$(document).on('click', '.noneShoppingGrade, .noneShoppingGrade a', function(e) {
		e.preventDefault();
		e.stopImmediatePropagation();
		var msg = $(this).closest('.noneShoppingGrade').attr('data-shopping-grade-msg') || '해당 등급 고객 전용 상품입니다.';
		alert(normalizeShoppingGradeBlockedMessage(msg));
		return false;
	});

});

var naverLogCallback = function(callback) {
	if($('#naverLogload').length == 0) {
		var head= document.getElementsByTagName('head')[0];
		var script= document.createElement('script');
		script.type= 'text/javascript';
		script.id= 'naverLogload';
		script.src= '//wcs.naver.net/wcslog.js';
		script.addEventListener('load', callback);
		head.appendChild(script)
	} else {
		if(typeof callback == 'function') {
			callback();
		}
	}
}

var member_only_item = function() {
	alert('로그인 후 이용이 가능합니다');
	location.href = "/_login";
}
