if(typeof LANG == 'undefined') var LANG = getLanguage(); 

var normalizeMemberMenuLinkPage = function(value) {
	if (typeof normalizeRenderMenuLinkPage == 'function') return normalizeRenderMenuLinkPage(value);
	value = $.trim(String(value || ''));
	try {
		value = decodeURIComponent(value);
	} catch(e) {}
	value = value.replace(/^\/+/g, '');
	if (value.indexOf('#') === 0) value = value.replace(/^#+/g, '');
	else if (value.indexOf('#') > -1 && !/^https?:\/\//i.test(value)) value = value.split('#').pop();
	value = value.split('?')[0].split(',')[0];
	return value
		.replace(/ /g, '-')
		.replace(/\//g, '／')
		.replace(/&/g, '＆')
		.replace(/\./g, '．')
		.replace(/\+/g, '＋')
		.replace(/\(/g, '（')
		.replace(/\)/g, '）');
};
  
$(window).load(function(data) {
	setLanguage(LANG);
	collectionSortable();
});

$(function() {
	$('.pageIcon.nonpage a[href="#"]').click(function(e) {
		e.preventDefault();
	});

	$.fheader = {
		refreshFixedSub: function() {
			// console.log('refreshFixedSub');
			//ver4 ( ver3 + menu height )

			var body_width = (PAGE_MODE == 'c') ? $('body').width() : window.innerWidth,
				$fh = (typeof isElviewPage != 'undefined' && isElviewPage === true) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				fh_type = $fh.attr('data-fh-type'),
				fh_postion = (typeof $fh.attr('data-position') != 'undefined') ? $fh.attr('data-position') : '',
				fh_transparent = ($fh.hasClass('transparent')) ? true : false,
				checkFixTypeMenu = (typeof $fh.attr('data-fixtype') != 'undefined' && $fh.attr('data-fixtype')) ? true : false;

			if( $fh.find('#fixed-menu').length == 0 ||
				$fh.hasClass('sidebar') ||
				fh_type != 'right' ||
				$fh.find(' > .container[data-fh-align]').length == 0
			) { return false; }

			var fixedSubOn = ($fh.find('.fh-container').css('display') == 'none') ? false : true;

			if(!checkFixTypeMenu && window.innerWidth > 768) {
				var collapse_w	= $fh.find('.collapse').width(),
					tpl_nav_w	= $fh.find('#tpl-menu').outerWidth(),
					fixed_nav_w	= parseInt($fh.find('#fixed-menu').outerWidth()) + parseInt($fh.find('#fixed-menu').css('margin-left')) + parseInt($fh.find('#fixed-menu').css('margin-right')),
					checkWidth	= (parseInt(collapse_w) < parseInt(tpl_nav_w) + fixed_nav_w) ? true : false;

				if(checkWidth) {
					var checkOnepx = ((parseInt(tpl_nav_w) + fixed_nav_w) - parseInt(collapse_w) === 1) ? true : false;
					if(checkOnepx) checkWidth = false;
				}

				var tpl_nav_cnt	= $fh.find('#tpl-menu > li').length,
					tpl_nav_th	= (tpl_nav_cnt == 0) ? 0 : $fh.find('#tpl-menu > li').eq(0).position().top,
					tpl_nav_h	= (tpl_nav_cnt == 0) ? 0 : $fh.find('#tpl-menu > li').eq(tpl_nav_cnt-1).position().top,
					checkHeight	= (parseInt(tpl_nav_th) != parseInt(tpl_nav_h)) ? true : false;

				if(fixedSubOn) { // aready fixed menu sub show
					if(!checkWidth && !checkHeight) fixedSubOn = false;
				} else {
					if(checkWidth || checkHeight) fixedSubOn = true;
				}
			}

			if(fixedSubOn) {
				if($fh.hasClass('transparent')) {
					$fh.find('#tpl-menu').addClass('overflow-menu');
					$fh.find('#fixed-menu').addClass('overflow-menu');
					$fh.find('#fixed-menu-sub').addClass('overflow-menu');
				}
				var fh_nav_pdRight = parseInt($fh.find('#tpl-menu > li > a').css('padding-right')) + parseInt($fh.find('.collapse').css('padding-right')) - 10;

				if($fh.find('.navbar-center').length==0) {
					if(checkFixTypeMenu) return false;
					$('#fixed-menu').hide();
					$('#fixed-menu-sub').closest('.fh-container').eq(0).show().addClass('active');
				} 
				
				$('#fixed-menu-sub').css('margin-right',fh_nav_pdRight+'px');
			} else {
				$fh.find('#tpl-menu').removeClass('overflow-menu');
				$fh.find('#fixed-menu').removeClass('overflow-menu');
				$fh.find('#fixed-menu-sub').removeClass('overflow-menu');

				$('#fixed-menu').show();
				$('#fixed-menu-sub').closest('.fh-container').eq(0).hide().removeClass('active');
			}

			if($fh.hasClass('transparent') && $fh.hasClass('overflow-menu') && !$fh.find('#tpl-menu').hasClass('overflow-menu')) {
				$fh.find('#tpl-menu').addClass('overflow-menu');
				$fh.find('#fixed-menu').addClass('overflow-menu');
				$fh.find('#fixed-menu-sub').addClass('overflow-menu');
			}


			if(PAGE_MODE == 'c') {
				$('.addElementButton.addel-menu').css('top',$('header.navbar').outerHeight() + 'px');
			}

			if($('.element[data-feature*=fixedscroll]').length > 0) gjs01SetFixedscroll($('.element[data-feature*=fixedscroll]').eq(0));
		},
		init: function(mode) {
			// console.log('fheader init');
			var checkElviewer = '';
			if(window.parent && window.parent != this && $('.elviewhtml').length > 0) {
				checkElviewer = $('#el-list-image .elgrid.active', window.parent.document).find('.blockname-str').text().trim();
			}

			var s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				s_service = (PAGE_MODE == 'c') ? SERVICE : property.SERVICE,
				checkGabia = (s_service.indexOf('gabia') > -1) ? true : false,
				checkEllist = (typeof mode != 'undefined' && mode == 'ellist') ? true : false,
				checkTemplate = (typeof property != 'undefined' && property.TEMPLATE && property.TEMPLATE=='1') ? true : false,
				sid = (PAGE_MODE == 'c') ? ((checkEllist) ? checkElviewer.replace(/menu-/gi,'') : SID) : property.SID,
				$pc_nav = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				pc_nav_name = (checkEllist) ? $pc_nav.attr('data-name') : 'menu-'+sid,
				$mobile_nav = $pc_nav.find('#tpl-menu').closest('.navbar-'+pc_nav_name).clone(),
				checkFixTypeMenu = (typeof $pc_nav.attr('data-fixtype') != 'undefined' && $pc_nav.attr('data-fixtype')) ? true : false;

			if($pc_nav.find('.cl-menu-option').length > 0) $.moption.init(mode);

			$mobile_nav.prop({id:'mobile-nav'}).removeAttr('class').removeAttr('style');
			
			if(!$pc_nav.hasClass('navbar-fheader') || (checkFixTypeMenu && $pc_nav.find('.cl-fixed-menu').length>0)) return false;
			if(!checkFixTypeMenu && ($.inArray(s_validtype, ['BS','BN','SM']) > -1 || (checkGabia && s_validtype == 'FR'))) {

				var fh_sub = '',
					fh_type = $pc_nav.attr('data-fh-type');

				switch(s_validtype) {
					case 'FR':
					case 'BS':
						fh_sub = '\
							<li class="siteLANG"><a href="#"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a></li>\
						';
						break;
					case 'BN':
						fh_sub = '\
							<li class="siteUM"><a href="#"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></li>\
							<li class="siteLANG"><a href="#"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a></li>\
						';
						break;
					case 'SM':
						fh_sub = '\
							<li class="siteSEARCH"><a href="#"><i class="cl-icon cl_icon_magnifier" aria-hidden="true"></i></a></li>\
							<li class="siteUM"><a href="#"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></li>\
							<li class="siteCART"><a href="#"><i class="cl-icon cl_icon_cart" aria-hidden="true"></i></a></li>\
							<li class="siteLANG"><a href="#"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a></li>\
						';


						/* Shopping Only KO Site */
						// var slang = (PAGE_MODE == 'c') ? SLANG : property.SLANG;
						// if(typeof slang != 'undefined' && typeof slang.select_code != 'undefined' && slang.select_code != 'ko') {
						// 	fh_sub = '\
						// 	<li class="siteUM"><a href="#"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></li>\
						// 	<li class="siteLANG"><a href="#"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a></li>\
						// 	';
						// }
						break;
					default:
						break;
				}

				if(fh_type == 'top') {
					var menu_container = $pc_nav.find(' > .container').attr('class'),
						fh_line = '<hr class="fh-line"  style="display: none;"/>',
						fh_nav_pdRight = parseInt($pc_nav.find('#tpl-menu > li > a').css('padding-right')) + parseInt($pc_nav.find('.collapse').css('padding-right')) - 10,
						fh_content = '\
							<div class="' + menu_container +' fh-container" style="display: none;">\
								<div class="navbar-wrap">\
									<ul class="navbar-nav navbar-top" id="fixed-menu">\
									' + fh_sub + '\
									</ul>\
								</div>\
							</div>\
						';

					if($pc_nav.find('.cl-drop-fixed-menu').length > 0) $pc_nav.find('.cl-drop-fixed-menu').remove();

					if($pc_nav.find('.fh-line').length > 0) $pc_nav.find('.fh-line').replaceWith(fh_line);
					else $pc_nav.prepend(fh_line);

					if($pc_nav.find('#fixed-menu').length > 0) $pc_nav.find('.fh-container').replaceWith(fh_content);
					else $pc_nav.prepend(fh_content);


					if(!checkEllist) {
						if($mobile_nav.find('#fixed-menu').length > 0) $mobile_nav.find('#fixed-menu').replaceWith($(fh_content).find('#fixed-menu').clone());
						else $mobile_nav.prepend($(fh_content).find('#fixed-menu').clone());
					}

				} else if(fh_type == 'right' || fh_type == 'sidebar') {
					var fixed_menu_str = (fh_type == 'sidebar') ? '' : 'navbar-right',
						fh_line = '<hr class="fh-line visible-xs" style="display: none;"/>',
						fh_content = '\
							<ul class="navbar-nav ' + fixed_menu_str + '" id="fixed-menu" style="display: none;">\
							' + fh_sub + '\
							</ul>\
						';

					if(checkEllist) {
						if(fh_type == 'right' && $pc_nav.find('.mini-home').length > 0) {
							$pc_nav.find('.mini-home').closest('.navbar-collapse').attr('style','display: inline-block !important');
						}
					} else {
						var fh_container = $pc_nav.find(' > .container[data-fh-align]'),
							fh_nav_pdRight = parseInt($pc_nav.find('#tpl-menu > li > a').css('padding-right')) + parseInt($pc_nav.find('.collapse').css('padding-right')) - 10,
							fh_content2 = (	fh_type == 'sidebar' || fh_container.length == 0 ) ? '' : '\
							<div class="' + fh_container.attr('class') +' fh-container" style="display: none;">\
								<div class="navbar-wrap">\
									<ul class="navbar-nav navbar-top" id="fixed-menu-sub" style="margin-right: '+fh_nav_pdRight+'px;">\
										' + fh_sub + '\
									</ul>\
								</div>\
							</div>\
						';
					}

					if($pc_nav.find('#fixed-menu').length > 0) $pc_nav.find('#fixed-menu').replaceWith(fh_content);
					else $pc_nav.find('#tpl-menu').before(fh_content);

					if($pc_nav.find('.fh-line').length > 0) $pc_nav.find('.fh-line').replaceWith(fh_line);
					else $pc_nav.find('#tpl-menu').before(fh_line);

					if(!checkEllist) {
						if(fh_content2.length > 0) {
							if($pc_nav.find('#fixed-menu-sub').length > 0) $pc_nav.find('.fh-container').replaceWith(fh_content2);
							else $pc_nav.prepend(fh_content2);
						}

						if($mobile_nav.find('#fixed-menu').length > 0) $mobile_nav.find('#fixed-menu').replaceWith($(fh_content).removeAttr('style').clone());
						else $mobile_nav.prepend($(fh_content).removeAttr('style').clone());
					}

				}
			}

			/* 메뉴 ::: 확장기능 버튼 추가 버전(20220928) *********************************************************/
			if(checkFixTypeMenu && ($.inArray(s_validtype, ['BS','BN','SM']) > -1 || (checkGabia && s_validtype == 'FR'))) {
				var fh_sub = '',
					fixbtnData = $.menuFixBtn.getData($pc_nav),
					parent_dsgnbody = (checkEllist && typeof PAGE_MODE!='undefined' && PAGE_MODE=='c') ? window.parent.document : '',
					lang_txt = (checkEllist) ? $(parent_dsgnbody).find('header.navbar-fheader .siteLANG.cl-fixbtn').attr('data-fixlang') : '',
					lang_code = (checkEllist) ? $(parent_dsgnbody).find('header.navbar-fheader .siteLANG.cl-fixbtn').attr('data-fixlangcode') : '',
					lang_sidebar = (fixbtnData['fh-type']=='sidebar') ? false : true,
					slang_html = '',
					lang_str = LANG,
					validArray = {},
					validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
					validplan = (PAGE_MODE == 'c') ? VALIDPLAN : property.VALIDPLAN;

				if(checkEllist && typeof SLANG == 'undefined') {
					var slang_obj = {
							use_language : 'off',
							lists : {},
							select : lang_txt,
							select_code : lang_code
						}
					SLANG = slang_obj;
				} else SLANG = (PAGE_MODE == 'c') ? SLANG : property.SLANG;
				
				if((typeof SLANG != 'undefined' && typeof SLANG.select_code != 'undefined' && SLANG.select_code)
			                || (!$.isEmptyObject(SLANG) && SLANG.use_language == 'on' && SLANG.select_code)) {
			        lang_str = (SLANG['select_code'].toLowerCase()!='ko') ? 'en' : 'ko';
			    } 
			   
				var validArray = {
					'validtype' : validtype,
					'validplan' : validplan
				}
			
				$mobile_nav.attr('data-fixtype',fixbtnData['fixtype'])
							.attr('data-fixlangtype',fixbtnData['fixlangtype'])
							.attr('data-fixsize',fixbtnData['fixsize'])
							.attr('data-fixlangsize',fixbtnData['fixlangsize']);			
			
				if(fixbtnData['fixtypeText']=='top') fh_sub += $.menuFixBtn.topSet(fixbtnData['fixtypeNum'],false,validArray,SLANG);
				else fh_sub += $.menuFixBtn.sidebarSet(fixbtnData['fixtypeNum'],false,validArray,SLANG); 				

				if(fixbtnData['fh-type'] == 'top') {
					var menu_container = $pc_nav.find(' > .container').attr('class'),
						/*fh_line = '<hr class="fh-line"  style="display: none;"/>',*/
						fh_nav_pdRight = parseInt($pc_nav.find('#tpl-menu > li > a').css('padding-right')) + parseInt($pc_nav.find('.collapse').css('padding-right')) - 10,
						fh_content = '\
							<div class="' + menu_container +' fh-container">\
								<div class="navbar-wrap">\
									<ul class="navbar-nav navbar-top cl-fixed-menu" id="fixed-menu">\
									' + fh_sub + '\
									</ul>\
								</div>\
							</div>\
						';

					if($pc_nav.find('input[class*="cl-menu-"]').length > 0) $pc_nav.find('input[class*="cl-menu-"]').last().after(fh_content);
					else $pc_nav.prepend(fh_content);
					
					//if(!checkEllist) {
						if($mobile_nav.find('#fixed-menu').length > 0) $mobile_nav.find('#fixed-menu').replaceWith($(fh_content).find('#fixed-menu').clone());
						else $mobile_nav.prepend($(fh_content).find('#fixed-menu').clone());
					//}
				} else if(fixbtnData['fh-type'] == 'right' || fixbtnData['fh-type'] == 'sidebar') {
					var fixed_menu_str = (fixbtnData['fh-type'] == 'sidebar') ? '' : 'navbar-right',
						fh_line = '<hr class="fh-line visible-xs" style="display: none;"/>',
						fh_content = '\
							<ul class="navbar-nav ' + fixed_menu_str + ' cl-fixed-menu" id="fixed-menu">\
							' + fh_sub + '\
							</ul>\
						';

					if(checkEllist) {
						if(fixbtnData['fh-type'] == 'right' && $pc_nav.find('.mini-home').length > 0) {
							$pc_nav.find('.mini-home').closest('.navbar-collapse').attr('style','display: inline-block !important');
						}
					}

					$pc_nav.find('#fixed-menu').remove();
					$pc_nav.find('#tpl-menu').before(fh_content);

					//if(!checkEllist) {
						if($mobile_nav.find('#fixed-menu').length > 0) $mobile_nav.find('#fixed-menu').replaceWith($(fh_content).removeAttr('style').clone());
						else {
							$(fh_content).removeAttr('style').clone();
							$mobile_nav.prepend($(fh_content).removeAttr('style').clone());
						}
					//}
				}

				/* 메뉴 디자인변경 :: slang make X => fheader init(pc_nav)에서 적용 ***/
				if(checkEllist) {
					slang_html = $.menuFixBtn.fixLangSet(fixbtnData['fixlangtypeNum'],lang_sidebar,SLANG,'',validArray);
					$pc_nav.find('.siteLANG.cl-fixbtn').remove();
					(fixbtnData['fh-type']=='sidebar') ? $pc_nav.find('.menu-inner').after(slang_html) : $pc_nav.find('#fixed-menu').append(slang_html);
											
					$pc_nav.find('.siteLANG').removeClass('dropup').removeClass('dropdown');
					$pc_nav.find('.siteLANG .cl-lang').removeClass('dropdown-toggle');
					$pc_nav.find('.siteLANG .dropdown-menu').remove();
				}
			}

			// $mobile_nav.find('#fixed-menu').removeAttr('class');
			// $mobile_nav.find('#tpl-menu').prop({class:'nav navbar-nav'}).find('ul').prop({class:'',id:''});
			// $mobile_nav.find('#tpl-menu').removeAttr('class');
			$mobile_nav.find('#tpl-menu').removeClass('hide').removeClass('preloading');
			$mobile_nav.find('#tpl-menu').removeAttr('style');

			$mobile_nav.find('.dropdown').not('.siteUM.cl-fixbtn').each(function() {
				$(this).addClass('menu-has-children').removeClass('dropdown');
				$(this).find('> a').removeClass('dropdown-toggle');
				$(this).find('> a i').remove();

				if(($(this).hasClass('active') || $(this).hasClass('open')) && $(this).find('li.active').length > 0) {
					if($(this).find('li.active').length > 0) $(this).removeClass('active').addClass('open');
					$(this).find('> a').nextAll('ul').eq(0).css('display', 'block');
					$(this).prepend('<i class="fa fa-chevron-up"></i>');
				} else {
					$(this).prepend('<i class="fa fa-chevron-down"></i>');
				}
			});

			if(checkFixTypeMenu && ($.inArray(s_validtype, ['BS','BN','SM']) > -1 || (checkGabia && s_validtype == 'FR'))) {
				$mobile_nav.find('#fixed-menu').wrap('<div class="mobilenav_top"></div>');
				
				/* 메뉴 디자인변경 :: slang make X => fheader init(mobile_nav)에서 적용 ***/
				if(checkEllist) {
					var psearch_ellist = `
						<li class="siteSEARCH">
							<a href="javascript:;" class="psearch-btn"><i class="cl-icon cl_icon_magnifier" aria-hidden="true"></i></a>
							<div class="psearch-overlay">
								<span class="psearch-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Product Search"></span></span>
								<div class="psearch-body">
									<span class="psearch-wrap">
										<a href="#" class="psearch-icon"><i class="cl-icon cl_icon_magnifier"></i></a>
										<input class="psearch-input" type="text" name="" placeholder="${$.lang[LANG]['psearch.input.placeholder']}">
									</span>
								</div>
							</div>
						</li>
					`;
					var sitelangStr = $.menuFixBtn.fixLangSet(fixbtnData['fixlangtypeNum'],false,'',true);

					var hide_UM = (s_validtype=='BN' || s_validtype=='SM') ? '' : 'hide';
					$mobile_nav.find('.mobilenav_top').prepend('<div class="login-content siteUM"><a href="javascript:;" class="login '+hide_UM+'">' + $.lang[lang_str]['manager.site-um.mobile.login'] + clSVG('select_arrow',16,16) + '</a></div>');
					if(s_validtype=='SM') {
						$mobile_nav.find('#fixed-menu .siteSEARCH').replaceWith(psearch_ellist);
					}
					if(s_validtype && sitelangStr) $mobile_nav.append(sitelangStr).find('.cl-fixbtn.siteLANG');
				}
				//if(checkEllist) $mobile_nav.find('#fixed-menu .mobilenav_top').prepend(ellist_mobile_logincontent);
			}
			
			var fh_line = '<hr class="fh-line" />';
			(checkFixTypeMenu) ? $mobile_nav.find('.mobilenav_top').after(fh_line) : $mobile_nav.find('#fixed-menu').after(fh_line);
			//$mobile_nav.find('#tpl-menu').after(fh_line);

			var menu_selector = (checkEllist) ? '.elviewhtml .menu-'+sid : '.el-menu .menu-'+sid,
				$checkMenuEL = $(menu_selector),
				check_mobile_design = $checkMenuEL.hasClass('mobile-design-clear') ? false : true,
				check_mnormal = ($checkMenuEL.find('.cl-menu-normal').length > 0) ? true : false,
				check_msidebar = ($checkMenuEL.find('.cl-menu-sidebar').length > 0) ? true : false,
				check_moption = ($checkMenuEL.find('.cl-menu-option').length > 0) ? true : false;
			if(checkEllist) $mobile_nav.addClass('elview');
			if(check_moption) $mobile_nav.addClass('moption');
			else if(check_mnormal) $mobile_nav.addClass('mnormal');
			else if(check_msidebar) $mobile_nav.addClass('msidebar');
			if(!check_mobile_design) {
				$mobile_nav.addClass('mobile-design-clear menu-'+sid);
				$mobile_nav.find('.menu-has-children > ul').addClass('dropdown-menu');
			}
			
			$('.dsgn-body').append($mobile_nav);
			$('.dsgn-body').append('<div id="mobile-body-overly"><span class="pull-right hand" id="mobile-nav-toggle"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Menu"></span></div>');

			if(checkTemplate) {
				$(document).find('#mobile-nav').find('.mobilenav_top').hide();
				$(document).find('#mobile-nav').find('.mobilenav_top').next('.fh-line').hide();
			}

			var mobile_selector = (checkEllist) ? ['.elview','.elviewhtml'] : ['','.el-menu'];
			if(check_moption || check_mnormal || check_msidebar) {
				
				mobile_selector[0] += (check_moption) ? '.moption' : ((check_msidebar) ? '.msidebar' : '.mnormal');
				mobile_selector[1] +=  (check_moption) ? ' .cl-menu-option ~ .container' : ((check_msidebar) ? ' .cl-menu-sidebar ~ .container' : ' .cl-menu-normal ~ .container');
				
				var nav_font = getComputedStyle(document.querySelector(menu_selector)).getPropertyValue('--menu-fname'),
					nav_color = getComputedStyle(document.querySelector(menu_selector)).getPropertyValue('--menu-color'),
					nav_color_active = getComputedStyle(document.querySelector(menu_selector)).getPropertyValue('--menu-color-active'),
					nav_fixed_key = (check_mobile_design) ? '--menu-fname' : '--fixed-menu-color',
					fixed_color = (checkFixTypeMenu) ? getComputedStyle(document.querySelector(menu_selector)).getPropertyValue(nav_fixed_key) : '';
			} else {
				var nav_font = (checkFixTypeMenu) ? $('.menu-' + sid + ' ul#tpl-menu > li > a').css('font-family') : $('.menu-' + sid + ' ul.navbar-nav > li > a').css('font-family');
				if(typeof nav_font != 'undefined' && nav_font) {
					nav_font = nav_font.replace(/\'/gi,'').replace(/\"/gi,'');

					var nav_color = $('.menu-' + sid + ' ul.navbar-nav > li > a:not(:hover)').css('color'),
						nav_color_active = $('.menu-' + sid + ' ul.navbar-nav > li.active > a').css('color'),
						fixed_color = '';
					if(checkFixTypeMenu) {
						fixed_color = ($('.el-menu .navbar-fheader').hasClass('mobile-design-clear')) ? $('.menu-' + sid + ' ul.cl-fixed-menu > li.cl-fixbtn a').css('color') : $('.el-menu .navbar-toggle .icon-bar').css('background-color');
					}
				}

				if(typeof nav_color_active == 'undefined' || nav_color_active == '') nav_color_active = nav_color;
				var mcss_fixed = (checkFixTypeMenu) ? '\
						'+mobile_selector[1]+' .siteCART.micon {color : ' + fixed_color + '; }\
						#mobile-nav'+mobile_selector[0]+'.mobile-design-clear .mobilenav_top a {color : ' + fixed_color + '; }\
						#mobile-nav'+mobile_selector[0]+'.mobile-design-clear .mobilenav_top svg {fill : ' + fixed_color + '; }\
					' : '',
					mcss_more = '\
					@media only screen and (max-width:768px) {\
						#mobile-nav'+mobile_selector[0]+' { font-family: ' + nav_font + '; }\
						#mobile-nav'+mobile_selector[0]+'.mobile-design-clear #tpl-menu li.menu-has-children i,\
						#mobile-nav'+mobile_selector[0]+'.mobile-design-clear #tpl-menu li.menu-has-children i:focus { color: ' + nav_color + '; }\
						#mobile-nav'+mobile_selector[0]+'.mobile-design-clear #tpl-menu li.menu-has-children.active i { color: ' + nav_color_active + '; }\
						'+ mcss_fixed +'\
					}\
				';
	
				var menu_css_selector = (checkEllist) ? '.elviewcss' : '#menu-'+sid;
				$(menu_css_selector).append(mcss_more);
			}

			$('.el-menu').removeClass('_ready');
		},
		set: function(mode) {
			// console.log('fheader set');
			var checkEllist = (typeof mode != 'undefined' && mode=='ellist') ? true : false,
				checkStorageCapture = (typeof isStoragebox != 'undefined' && isStoragebox && typeof isCapture != 'undefined' && isCapture) ? true : false,
				$fh = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				fh_type = $fh.attr('data-fh-type'),
				checkFixTypeMenu = (typeof $fh.attr('data-fixtype') != 'undefined' && $fh.attr('data-fixtype')) ? true : false;
				
			if($fh.find('#fixed-menu').children().length == 0) {
				if(fh_type == 'top') $fh.find('.fh-container').remove();
				else if(fh_type == 'right' || fh_type == 'sidebar') $fh.find('#fixed-menu, .fh-line').remove();
				$('#mobile-nav #fixed-menu, #mobile-nav .fh-line').remove();
			}
			
			if(!checkFixTypeMenu) {
				if(checkStorageCapture) {
				} else {
					if(fh_type == 'top') {
						$fh.find('.fh-container').eq(0).slideToggle();
					} else if(fh_type == 'right' || fh_type == 'sidebar') {
						$fh.find('#fixed-menu').slideToggle();
					}
					
					$fh.find('.fh-line').slideToggle();
				}
			}			
			
			setTimeout(function() {				
				if(checkEllist) {
					if(fh_type == 'right' && $fh.find('.mini-home').length > 0) {
						$fh.find('.mini-home').closest('.navbar-collapse').attr('style','display: inline-block !important');
					} else if(checkFixTypeMenu && fh_type == 'sidebar') {
						$fh.find('#fixed-menu').css('overflow','');
					}
				} else {
					if($('#page-loading-css').length == 0) {
						setTimeout(function() {
							$.fheader.position();
						},400);
					}
				}
							
			},400);
		},
		position: function() {
			if(!$('header.navbar').hasClass('navbar-fheader')) {
	            var parentDocument = $(window.parent.document),
	                $detail_modal = parentDocument.find('.product-detail-modal');
	            if($detail_modal.length) {
	            	($('.openBandBanner').length) ? 
	            		$('.dsgn-body').css('padding-top','120px') :
	            		$('.dsgn-body').css('padding-top','0px');
	            }
				return false;
			}

			// console.log('fheader position');
			// if(!$('header.navbar').hasClass('navbar-fheader')) return false;

			var checkEllist = (typeof isElviewPage != 'undefined' && isElviewPage === true) ? true : false,
				$fh = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				fh_type = $fh.attr('data-fh-type'),
				fh_postion = (typeof $fh.attr('data-position') != 'undefined') ? $fh.attr('data-position') : '',
				fh_transparent = ($fh.hasClass('transparent')) ? true : false,
				checkFixTypeMenu = (typeof $fh.attr('data-fixtype') != 'undefined' && $fh.attr('data-fixtype')) ? true : false;
				
			var body_width = (PAGE_MODE == 'c') ? $('body').width() : window.innerWidth;
			
			if(body_width <= 768) {
				if(fh_type == 'right' && $fh.find('.mini-home').length > 0) { 
					$fh.find('.mini-home').parent().removeAttr('style'); 
				}
				$fh.find('.psearch-overlay.open').removeClass('open');
				$('.cl-popupBanner').removeClass('zindex20');
				if(!checkFixTypeMenu) $fh.find('#fixed-menu-sub').closest('.fh-container').eq(0).hide();
			} else {
				if(fh_type == 'right' && $fh.find('.mini-home').length > 0) {
					if(!checkFixTypeMenu) {
						$fh.find('.mini-home').closest('.navbar-collapse').attr('style','display: inline-block !important');
					} 
				}

				if(fh_type == 'right' && !$fh.hasClass('sidebar') && $fh.find(' > .container[data-fh-align]').length > 0) {
					$.fheader.refreshFixedSub();
				}

				$('#mobile-nav .psearch-overlay.open').removeClass('open');
				$('.cl-popupBanner').removeClass('zindex20');
				if($('.dsgn-body').hasClass('mobile-nav-active')) $fh.find('.navbar-toggle').click();
			}

			if(fh_transparent) {
				if($('.cl-bandBanner').length == 0) {
					$('.dsgn-body').css('padding-top','0px');
					if(PAGE_MODE == 'c') $('.el-menu_ctrl .config-element').removeAttr('style');
				}
			} else if(fh_postion != 'relative') {
				if(fh_type == 'sidebar' && body_width > 768) {
					var pt = '0px';
					if(typeof getComputedStyle(document.querySelector('body')).getPropertyValue('--bandBanner-height-pc') != 'undefined') {
						pt = getComputedStyle(document.querySelector('body')).getPropertyValue('--bandBanner-height-pc');
					}
					$('.dsgn-body').css('padding-top',pt);
					return false;
				}
			}

			if(PAGE_MODE == 'c') {
				if($('.dsgn-body').get(0).scrollHeight  > $('.dsgn-body').innerHeight()) {
					var scrollbar_gap = window.innerWidth - $('.dsgn-body').get(0).clientWidth;
					$('.navbar-fixed-top, .navbar-fixed-bottom').css('right',scrollbar_gap);
				} else {
	                $('.navbar-fixed-top, .navbar-fixed-bottom').removeAttr('style');
				}
			}
			if(checkEllist) {
				if(checkFixTypeMenu) setFixedMenuCss(true);
			} else {
				var delay_time = (PAGE_MODE == 'c') ? 800 : 0;
				setTimeout(function() {
					var header_h = (fh_transparent || ($fh.hasClass('sidebar') && $('.dsgn-body').width() > 767) ) ? 0 : $fh.outerHeight(),
						band_h = $.siteBanner.getBandHeight();
					if($fh.find('.cl-menu-option.open:not(.single:not(.nfullDrop))').length > 0 && $fh.find('.cl-menu-option.open').is('[data-moption="nfull"], [data-moption="ntoggle"]')) {
						var hide_h = $fh.find('.moption-container').outerHeight();
						header_h -= hide_h;
					}
					$('.dsgn-body').css('padding-top', (band_h + header_h)+'px'); 
					if($('.el_0.element').is('[data-type="gallery"][data-type2="premium"][data-feature*=fixedscroll]')) gjs01SetFixedscroll($('.el_0.element'));
				}, delay_time);

				if(PAGE_MODE == 'c') {
					setTimeout(function() {
						var btn_top = $('header.navbar').outerHeight();
						$('.addElementButton.addel-menu').css('top',btn_top + 'px');
					}, delay_time+200);
				}
			}
		}
	}

	$.moption = {
		getList: function(menu_selector) {
			var checkEditList = (menu_selector.match(/^\.elmenu-color-edit/gi)) ? true : false,
				moption_list = [];

			$(menu_selector).find('#tpl-menu > li').each(function() {
				var tmp_child = [],
					tmp_main = $(this);
				if(tmp_main.hasClass('dropdown')) {
					tmp_main.find('.dropdown-menu > li').each(function() {
						var tmp_sub = $(this);
						tmp_child.push({
							'idx0': moption_list.length,
							'idx1': tmp_child.length,
							'name': tmp_sub.find(' > a').eq(0).text().trim(),
							'active': (tmp_sub.hasClass('active')) ? 'active' : '',
							'href': (checkEditList) ? 'javascript:;' : '',
							'target': '',
							'isbookmark': '',
							'isflink': '',
							'depth': 1,
							'children': tmp_child, 
						});
					});
				}
			
				moption_list.push({
					'idx0': moption_list.length,
					'name': tmp_main.find(' > a').eq(0).text().trim(),
					'active': (tmp_main.hasClass('active')) ? 'active' : '',
					'href': (checkEditList) ? 'javascript:;' : '',
					'target': '',
					'isbookmark': '',
					'isflink': '',
					'depth': 0,
					'children': tmp_child, 
				});
			});
			return moption_list;
		},
		init: function(mode) {
			// console.log('fh moption(mode: '+mode+')');

			var checkElviewer = '';
			if(window.parent && window.parent != this && $('.elviewhtml').length > 0) {
				checkElviewer = $('#el-list-image .elgrid.active', window.parent.document).find('.blockname-str').text().trim();
			}

			var s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				s_service = (PAGE_MODE == 'c') ? SERVICE : property.SERVICE,
				checkGabia = (s_service.indexOf('gabia') > -1) ? true : false,
				checkEllist = (typeof mode != 'undefined' && mode == 'ellist') ? true : false,
				checkMenuEdit = (typeof mode != 'undefined' && mode == 'menuedit') ? true : false,
				checkTemplate = (typeof property != 'undefined' && property.TEMPLATE && property.TEMPLATE=='1') ? true : false,
				sid = (PAGE_MODE == 'c') ? ((checkEllist) ? checkElviewer.replace(/menu-/gi,'') : SID) : property.SID,
				pc_seletor = (checkEllist) ? '.elviewhtml header.navbar' : ((checkMenuEdit) ? '.elmenu-color-edit header.navbar' : '.el-menu header.navbar'),
				$pc_nav = $(pc_seletor),
				$mobile_nav = $pc_nav.find('#tpl-menu').closest('.navbar-menu-'+sid).clone(),
				checkFixTypeMenu = (typeof $pc_nav.attr('data-fixtype') != 'undefined' && $pc_nav.attr('data-fixtype')) ? true : false;

			var moption = $pc_nav.find('.cl-menu-option').attr('data-moption'),
				checkDrawClmoption = ($.inArray(moption, ['nfull','ntoggle']) > -1) ? true : false;
			if(checkDrawClmoption) {
				var moption_table = '<ul class="cl-'+moption+' cl-moption"></ul>',
					moption_col = '<li class="cl-moption-col"></li>',
					moption_row = '<div class="cl-moption-row"></div>';

				if($pc_nav.find('.container.moption-container').length > 0) $pc_nav.find('.container.moption-container').html('<div class="moption-row"></div>');
				else $pc_nav.find('.container:not(:is(.fh-container, .moption-container))').after('<div class="container moption-container"><div class="moption-row"></div></div>');
				var $moptionContainer = $pc_nav.find('.container.moption-container'),
					$moptionRow = $moptionContainer.find('.moption-row');
				if($pc_nav.find('.container:not(:is(.fh-container, .moption-container))').hasClass('full-width')) $moptionContainer.addClass('full-width');

				$moptionRow.append(moption_table);
				var menu_option = (PAGE_MODE == 'c') ? MENUOPTION : property.MENUOPTION,
					$moptionTable = $moptionContainer.find('.cl-moption');

				if(checkMenuEdit) menu_option = $.moption.getList(pc_seletor);
				$.each(menu_option, function(idx0, obj0) {
					var $tmpCol = $(moption_col),
						tmp_row = moption_row.replace(/cl\-moption\-row\"\>\</g,'cl-moption-row '+obj0.active+'"><a href="' + obj0.href + '" ' + obj0.target + obj0.isbookmark + obj0.isflink + '>' + obj0.name + '</a><');
					if(obj0.children.length > 0) {
						$.each(obj0.children, function(idx1, obj1) {
							tmp_row += moption_row.replace(/cl\-moption\-row\"\>\</g,'cl-moption-row '+obj1.active+'" data-parent="'+obj1.idx0+'"><a href="' + obj1.href + '" ' + obj1.target + obj1.isbookmark + obj1.isflink + '>' + obj1.name + '</a><');
						});
					}

					$tmpCol.append(tmp_row);
					if($tmpCol.find('.cl-moption-row').length > 1) $tmpCol.addClass('has-sub');
					if(menu_option.length-1 == idx0) $tmpCol.addClass('last-sub');
					$moptionTable.append($tmpCol);
				});
			}

			switch(moption) {
				case 'nfull':

					var hasSubMenu = (PAGE_MODE == 'c') ? MENUCHECK.sub : property.MENUCHECK.sub;
					if(hasSubMenu) $pc_nav.find('.cl-menu-option').removeClass('single');
					else $pc_nav.find('.cl-menu-option').addClass('single');

					$pc_nav.find('#tpl-menu > li, .moption-container').off('mouseover mouseleave').on({
						mouseover: function(e) {
							if($(this).find('.cl-moption').is(':empty') || (PAGE_MODE == 'c' && $('#el-blockConfig').hasClass('open') && selectEL != 'el-menu')) return false;

							$(this).closest('header').find('.cl-menu-option').addClass('open');
						},
						mouseleave: function(e) {
							if($(this).find('.cl-moption').is(':empty')) return false;

							if(	$(this).closest('header').find('.cl-menu-option').hasClass('fixed') ||
								$(this).closest('header').find('.cl-menu-option').hasClass('nfullDrop') ||
								$('#el-blockConfig').is('.open')
							) {
								return false;
							}

							$(this).closest('header').find('.cl-menu-option').removeClass('open');
							if($(this).closest('header').find('.cl-menu-option').is('[data-mwidth="all"]')) {
								$.fheader.position();
							}
						}
					});
					break;

				case 'ntoggle':
					break;

				default:
					break;
			}

			$pc_nav.find('.cl-drop-fixed-menu ~ .navbar-toggle, .cl-menu-option ~ .container .navbar-toggle').off('click').on({
				click: function() {
					if($('body').width() > 767) $.moption.setRootBlock($pc_nav,'--block-height',true);
				},
			});


			$pc_nav.ready(function() {
				setTimeout(function() {
					if($pc_nav.find('.cl-menu-option[data-moption="nfull"]').length > 0) $.moption.checkNfullDrop(pc_seletor);
					else if($pc_nav.find('.cl-menu-option[data-moption="ntoggle"]').length > 0 && $pc_nav.is('[data-fh-type="right"]')) $.moption.drawClDropFixedmenu($pc_nav);
				}, 300);
			});

            $(window).resize(function() {
                if(this.moptionResizeTO) {
                    clearTimeout(this.moptionResizeTO);
                }
                this.moptionResizeTO = setTimeout(function() {
                    $(this).trigger('resizeMoptionEnd');
                }, 300);
            });
            $(window).on('resizeMoptionEnd', function() {
                $.fheader.position();
                if($pc_nav.find('.cl-menu-option[data-moption="nfull"]').length > 0) $.moption.checkNfullDrop(pc_seletor);
				else if($pc_nav.find('.cl-menu-option[data-moption="ntoggle"]').length > 0 && $pc_nav.is('[data-fh-type="right"]')) $.moption.drawClDropFixedmenu($pc_nav);

				if($pc_nav.find('.cl-menu-option').length > 0  && $('body').width() < 767) {
					$pc_nav.find('.cl-menu-option').removeClass('open');
				} else {
			        if ($('header #tpl-menu').children().length) $('header.navbar-fheader .navbar-toggle').css({ 'visibility': 'visible' });
			        else $('header.navbar-fheader .navbar-toggle').css({ 'visibility': 'hidden' });
			        $('.dsgn-body').removeClass('mobile-nav-active');
			        $('#mobile-body-overly').removeClass('in');
			        $('#mobile-nav .siteLANG.cl-fixbtn').hide();
				}
            });
		},
		setRootBlock(thisBlock,root_key,usedtoggle) {
			if(	typeof thisBlock != 'undefined' && thisBlock.length > 0 && thisBlock.find('.cl-menu-option').length > 0) {
				if(root_key == '--block-height') {
					var h = thisBlock.outerHeight();
					document.querySelector('header').style.setProperty('--block-height', h + 'px', null);

					if($('#el-blockConfig').hasClass('open')) {
						if(!thisBlock.find('.cl-menu-option').hasClass('open')) thisBlock.find('.cl-menu-option').toggleClass('open');
					} else if(usedtoggle) {
						thisBlock.find('.cl-menu-option').toggleClass('open');
					} else {
						thisBlock.find('.cl-menu-option').removeClass('open');
					}

					if(thisBlock.find('.cl-menu-option').is('.nfullDrop[data-moption="nfull"]')) {
						var h_p_b = thisBlock.css('padding-bottom').replace(/[^0-9]/g,'') * 1;
						document.querySelector('header').style.setProperty('--cl-nfull-top', h_p_b + 'px', null);
					}
				}
			}

		},
		drawClDropFixedmenu: function(pcNav) {
			if($('header #fixed-menu').length > 0) {
				var drop_fixed_menu = '<ul class="cl-drop-fixed-menu">' + $('header #fixed-menu').html() + '</ul>';
				if(pcNav.find('.cl-drop-fixed-menu').length > 0) pcNav.find('.cl-drop-fixed-menu').replaceWith(drop_fixed_menu);
				else if(pcNav.find('.navbar-header .micon').length > 0) pcNav.find('.navbar-header .micon').before(drop_fixed_menu);
				else pcNav.find('.navbar-header .navbar-toggle').before(drop_fixed_menu);
			}
		},
		checkNfullDrop: function(nav_selector) {
			var $pc_nav = $(nav_selector),
				isellist = (nav_selector.match(/^\.elviewhtml/gi)) ? true : false,
				iselmenuedit = (nav_selector.match(/^\.elmenu-color-edit/gi)) ? true : false,
				isparent = (typeof window.parent != 'undefined' && window.parent != this) ? true : false;

			if($pc_nav.find('.cl-menu-option[data-moption="nfull"]').length > 0) {

				var checkBlockConfig = $('#el-blockConfig').hasClass('open');
				if(checkBlockConfig || isparent) {
					$pc_nav.find('.cl-drop-fixed-menu').remove();
					$pc_nav.find('.cl-menu-option').removeAttr('data-nfull-drop').removeClass('nfullDrop');
				}

				var delay = (checkBlockConfig) ? 500 : 0;
				setTimeout(function() {
					var checkMfullDrop = $pc_nav.find('.cl-menu-option').is('[data-nfull-drop]'),
						// checkMenuOrg = ($pc_nav.find('.cl-menu-option').is('[data-mwidth]')) ? false : true,
						// tpl_menu_selector = (checkMenuOrg) ? nav_selector+' #tpl-menu' : nav_selector+' .cl-moption',
						tpl_menu_selector = nav_selector + ' #tpl-menu',
						m_wrap = $(tpl_menu_selector).first().width(),
						m_w = 0,
						mdrop_onoff = (checkMfullDrop) ? $pc_nav.find('.cl-menu-option').hasClass('nfullDrop') : false;

					var fixed_menu_w = $pc_nav.find('#fixed-menu').outerWidth();
					if($pc_nav.is('[data-fh-type="right"][data-fixtextalign="center"]')) {
						$pc_nav.find(nav_selector+' #tpl-menu').css('padding-left',fixed_menu_w + 'px');
					} else {
						document.querySelector(nav_selector+' #tpl-menu').style.removeProperty('padding-left');
					}

					if(checkMfullDrop) {
						var m_container = $pc_nav.find('.container:not(.moption-container, .fh-container)').eq(0).width(),
							m_drop = $pc_nav.find('.cl-menu-option').attr('data-nfull-drop');
						if(Number(m_drop) > 0 && m_container > Number(m_drop)) {
							$pc_nav.find('.cl-menu-option[data-moption="nfull"]').removeClass('nfullDrop');
						} else {
							$pc_nav.find('.cl-menu-option[data-moption="nfull"]').addClass('nfullDrop');
							setFixedMenuCss(isellist);
						}
					} else {
						$(tpl_menu_selector).first().children().each(function() {
							m_w += $(this).outerWidth();
						});

						var m_top = $(tpl_menu_selector).first().children().first().offset().top,
							m_last = $(tpl_menu_selector).first().children().last().offset().top;
						if(m_top != m_last || m_w > m_wrap) {
							var mcontainer = $pc_nav.find('.container:not(.moption-container, .fh-container)').eq(0).width(),
								mdrop = mcontainer + (m_w - m_wrap);

							$pc_nav.find('.cl-menu-option[data-moption="nfull"]').attr('data-nfull-drop',mdrop).addClass('nfullDrop');
							setFixedMenuCss(isellist);
						} else {
							$pc_nav.find('.cl-menu-option[data-moption="nfull"]').removeAttr('data-nfull-drop');
						}
					}

					if($pc_nav.is('[data-fh-type="right"]') && $pc_nav.find('.cl-menu-option').hasClass('nfullDrop')) {
						$.moption.drawClDropFixedmenu($pc_nav);
					}

					// if(iselmenuedit) $pc_nav.find('.cl-menu-option[data-moption="nfull"]').removeClass('nfullDrop');
					if($('body').width() > 767) $.moption.setRootBlock($pc_nav,'--block-height',false);
				}, delay);
			} else {
				if($('body').width() > 767) $.moption.setRootBlock($pc_nav,'--block-height',false);
			}

		},
	}

	$.psearch = {
		init: function() {
			// console.log('psearch init');
			if(!$('.el-menu header.navbar').hasClass('navbar-fheader')) return false;

			// psearch - 쇼핑몰 요금제 사용여부 체크 후 on/off
            var s_validplan = (PAGE_MODE == 'c') ? VALIDPLAN : property.VALIDPLAN,
                s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
                checkSM = (s_validplan && s_validtype == 'SM') ? true : false;

            if(checkSM) $.psearch.set('on');
			else $.psearch.set('off');
		},
		set: function(onoff) {
			// console.log('psearch set');
			if(!$('.el-menu header.navbar').hasClass('navbar-fheader')) return false;

			if(onoff.match(/on/gi)) $.psearch.makeSiteSEARCH();
			else {
				$('#fixed-menu, #fixed-menu-sub').find('.siteSEARCH').remove();
			}
		},
		makeSiteSEARCH: function() {
			// console.log('psearch makeSiteSearch');
			// 우선 PC, MOBILE 구조 동일하게 적용함 => (menufixbtn적용 전 메뉴블럭)
			
			/* Shopping Only KO Site */
			// var slang = (PAGE_MODE == 'c') ? SLANG : property.SLANG;
			// if(typeof slang != 'undefined' && typeof slang.select_code != 'undefined' && slang.select_code != 'ko') {
			// 	$('#fixed-menu, #fixed-menu-sub').find('.siteSEARCH').remove();
			// 	return false;
			// }

			var pc_nav = $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub');
			var mobile_nav = $('#mobile-nav #fixed-menu');
			var checkFixTypeMenu = (typeof $('.el-menu header.navbar').attr('data-fixtype') != 'undefined' && $('.el-menu header.navbar').attr('data-fixtype')) ? true : false;
			var checkLux = (PAGE_MODE == 'c') ? LUX : property.LUX;
			var search_icon = (checkFixTypeMenu) ? clSVG('fixbtn_search4',28,28) : '<i class="cl-icon cl_icon_magnifier" aria-hidden="true"></i>';
				
			var content = (checkFixTypeMenu) ? `
				<div class="psearch-overlay">
                    <span class="psearch-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Product Search"></span></span>
                    <div class="psearch-body">
                        <span class="psearch-wrap">
                            <a href="#" class="psearch-icon"><i class="cl-icon cl_icon_magnifier"></i></a>
                            <input class="psearch-input" type="text" name="" placeholder="${$.lang[LANG]['psearch.input.placeholder']}">
                        </span>
                    </div>
                </div>
			` : `
				<li class="siteSEARCH">
                    <a href="javascript:;" class="psearch-btn"><i class="cl-icon cl_icon_magnifier" aria-hidden="true"></i></a>
                    <div class="psearch-overlay">
                        <span class="psearch-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Product Search"></span></span>
                        <div class="psearch-body">
                            <span class="psearch-wrap">
                                <a href="#" class="psearch-icon"><i class="cl-icon cl_icon_magnifier"></i></a>
                                <input class="psearch-input" type="text" name="" placeholder="${$.lang[LANG]['psearch.input.placeholder']}">
                            </span>
                        </div>
                    </div>
                </li>
			`;
			var mobile_content = `
				<li class="siteSEARCH">
					<a href="javascript:;" class="psearch-btn">${search_icon}</a>
					<div class="psearch-overlay">
						<span class="psearch-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Product Search"></span></span>
						<div class="psearch-body">
							<span class="psearch-wrap">
								<a href="#" class="psearch-icon"><i class="cl-icon cl_icon_magnifier"></i></a>
								<input class="psearch-input" type="text" name="" placeholder="${$.lang[LANG]['psearch.input.placeholder']}">
							</span>
						</div>
					</div>
				</li>
			`;
			
			if(pc_nav.find('.siteSEARCH').length > 0) {
				if(checkFixTypeMenu){
					pc_nav.find('.siteSEARCH').find('a').addClass('psearch-btn');
					pc_nav.find('.siteSEARCH').append(content);
				} else pc_nav.find('.siteSEARCH').replaceWith(content);
			} else pc_nav.prepend(content);
			
			if(mobile_nav.find('.siteSEARCH').length>0) {
				if(checkFixTypeMenu) {
					var regExp = new RegExp(/cl\-fixbtn|cl\-visible/, "gi"),
						addClass = (mobile_nav.find('.siteSEARCH').attr('class').match(regExp)!==null) ? mobile_nav.find('.siteSEARCH').attr('class').match(regExp).join(" ") : '',
						$site_search = mobile_nav.find('.siteSEARCH');

					mobile_nav.find('.siteSEARCH').find('a').addClass('psearch-btn');
					mobile_nav.find('.siteSEARCH').replaceWith(mobile_content);
					mobile_nav.find('.siteSEARCH').addClass(addClass);

					if(pc_nav.find('.siteSEARCH').css('display')=='none') mobile_nav.find('.siteSEARCH').hide();
				} else mobile_nav.find('.siteSEARCH').replaceWith(mobile_content);
			} else mobile_nav.prepend(mobile_content);
			
			// #fixed-menu-sub psearch not working 
			// pc_nav.each(function() {
			// 	if($(this).attr('id') == 'fixed-menu-sub') {
			// 		$(this).find('.psearch-overlay').remove();
			// 	}
			// });
		},
		groupByTab: function(list) {
			var groups = {
				all: [],
				shopping: [],
				forum: [],
				gallery: [],
				etc: []
			};

			for (var i = 0; i < list.length; i++) {
				var o = list[i];
				var tab = o.tab || 'etc';

				groups.all.push(o);

				if (!groups[tab]) tab = 'etc';
				groups[tab].push(o);
			}

			return groups;
		},
		initTabs: function($wrap){
			var groups = $wrap.data('psearchGroups') || {};
			var $tabs = $wrap.find('.psearch-tabs');
			if($tabs.length==0) return;

			var active = $tabs.attr('data-active') || 'all';

			// 초기 활성화
			$wrap.find('.psearch-tab-nav .tab-item').removeClass('active');
			$wrap.find('.psearch-tab-nav .tab-item[data-tab="'+active+'"]').addClass('active');

			$wrap.find('.psearch-panel').hide();
			$wrap.find('.psearch-panel[data-tab="'+active+'"]').show();

			// 클릭 이벤트
			$wrap.find('.psearch-tab-nav .tab-item').live('click', function(e){
				e.preventDefault();
				var tab = $(this).attr('data-tab');

				var tabPages = $wrap.data('psearchTabPages') || {};
				tabPages[tab] = 1;
				$wrap.data('psearchTabPages', tabPages);

				$tabs.attr('data-active', tab);
				if($wrap.find('#psearch-tab').length) $wrap.find('#psearch-tab').val(tab);

				$wrap.find('.psearch-tab-nav .tab-item').removeClass('active');
				$(this).addClass('active');

				$wrap.find('.psearch-panel').hide();
				$wrap.find('.psearch-panel[data-tab="'+tab+'"]').show();

				var cnt = groups[tab] ? groups[tab].length : 0,
					cnt_lang = (LANG == 'ko') ? '개' : '';
				$wrap.find('.psearch-total-count').html('<strong>'+cnt + cnt_lang +'</strong><span class="count-txt">' + $.lang[LANG]['fheader.psearch.result'] + '</span>');
			});
		},
		view: function() {
			// console.log('psearch view');
			// var deferred = $.Deferred();

			var check_p = (property.PAGE == 'psearch') ? true : false;
			if(check_p) {
				var p_stx = property.PARENT?.psearch_stx ?? '';
				var p_total = property.PARENT?.psearch_total ?? 0;
				var p_list = property.PARENT['psearch_list'];
				var p_page_num = property.PARENT['psearch_num'];
				var p_view = property.PARENT['psearch_view'];
				var p_selector = (property.LUX) ? 'psearch-block' : 'psearch-view';

				let psearch_view = '';
				if(property.LUX) {
					//lux search view
					psearch_view = property.PARENT['psearch_eltag'];
					if($('style#psearchblockcss').length == 0) {
						 $('body').append('<link rel="stylesheet" type="text/css" id="psearchblockcss" href="/css/block/psearch_block.css">');
					}
					if($('script#psearchblockjs').length == 0) {
						var psearchJS = document.createElement('script');
						psearchJS.setAttribute('src', '/js/block/psearch_block.js');
						psearchJS.setAttribute('id', 'psearchblockjs');
						document.body.appendChild(psearchJS);

						psearchJS.onload = function() {
							$('body').append('<input type="hidden" id="psearchblockjs" data-src="/js/block/psearch_block.js">');
							$(`.${p_selector}`).fadeIn().removeAttr('style');

							if($('.psearch-block .pfilter-fbox .fcol-c-ul:not([data-key="psearch"]) > li.active').length > 0) {
								if($('.psearch-block .pfilter-fbox .fcol-c-ul[data-key="brand"] > li.active').length > 0) {
									$('.psearch-block .pfilter-fbox .fcol-c-ul[data-key="brand"]').closest('.frow').addClass('open');
								}
								var cancel_svg = clSVG('close',10,10,true,'pick-cancel-btn');
								$('.psearch-block .pfilter-fbox .fcol-c-ul:not([data-key="psearch"]) > li.active').each(function() {
									var isOnly = $(this).closest('ul').is('[data-only="true"]');
									var pfilter_key = $(this).closest('ul').attr('data-key');
									var pfilter_name = $(this).text().trim();
									var pfilter_val = $(this).attr('data-val');
									var pfilter_input = (isOnly) ? pfilter_key : pfilter_key+'[]';
									if(isOnly) $('#psearchForm .psearch-pick.'+pfilter_key+'').remove();
									$('#psearchForm').append('<input type="hidden" class="psearch-pick '+pfilter_key+'" name="'+pfilter_input+'"  value="'+pfilter_val+'" />');
									$('.psearch-block .pfilter-fbox .frow.last .fcol-c-ul[data-key="psearch"]').append('<li data-key="'+pfilter_key+'" data-val="'+pfilter_val+'"><div class="fcol-c-label"><span class="fcol-c-name">'+pfilter_name+'</span>'+cancel_svg+'</div></li>');
								});
								$('.psearch-block .pfilter-fbox .frow.last').removeClass('hide');
							} else {
								$('.psearch-block .pfilter-fbox .frow.last').addClass('hide');
							}
						}
					}

				} else {
					//shopping search view
					var wrap = ($('header.navbar .container').hasClass('full-width')) ? 'full-width' : '';
					psearch_view = '\
						<div class="psearch-view" data-sid="'+property.SID+'" style="height:' + ($(document).height() * 0.2) + 'px; display: none;">\
							<input type="hidden" id="psearch-stx" value="' + p_stx + '" />\
							<input type="hidden" id="psearch-total" value="' + p_total + '" />\
							<input type="hidden" id="psearch-tab" value="all" />\
							<div class="container ' + wrap + '">\
								<div class="psearch-body">\
									<div class="row">\
										<div class="col-sm-offset-2 col-md-offset-4 col-xs-12 col-sm-8 col-md-4">\
											<span class="psearch-wrap">\
												<input class="psearch-input" type="text" name="" placeholder="' + $.lang[LANG]['fheader.psearch'] + '" value="' + p_stx + '">\
												<a href="#" class="psearch-icon"><i class="cl-icon cl_icon_magnifier"></i></a>\
											</span>\
										</div>\
									</div>\
					';

					// 탭 분류
					var groups = $.psearch.groupByTab(p_list);

					var PAGE_SIZE = 8;
					var PAGE_VIEW = 5;
					var $pEL = $('.'+p_selector);
					$pEL.data('psearchPageSize', PAGE_SIZE);
					$pEL.data('psearchPageView', PAGE_VIEW);

					// 탭별
					$pEL.data('psearchTabPages', { all:1, shopping:1, forum:1, gallery:1, etc:1 });

					// all 섹션별
					$pEL.data('psearchAllSectionPages', { shopping:1, gallery:1, forum:1, etc:1 });

					var tabCount = {
						all: groups.all.length,
						shopping: groups.shopping.length,
						forum: groups.forum.length,
						gallery: groups.gallery.length,
						etc: groups.etc.length
					};

					// 기본 활성 탭(쇼핑>게시판>갤러리>기타)
					var activeTab = 'all';
					// 전체 검색결과 수
					var totalCnt = tabCount.shopping + tabCount.forum + tabCount.gallery + tabCount.etc;
					if (totalCnt === 0) { //검색결과 0
						activeTab = 'all';
					} else {
						if (tabCount.shopping > 0 && totalCnt === tabCount.shopping) {
							activeTab = 'shopping';
						} else if (tabCount.forum > 0 && totalCnt === tabCount.forum) {
							activeTab = 'forum';
						} else if (tabCount.gallery > 0 && totalCnt === tabCount.gallery) {
							activeTab = 'gallery';
						} else if (tabCount.etc > 0 && totalCnt === tabCount.etc) {
							activeTab = 'etc';
						} else {
							activeTab = 'all';
						}
					}

					var p_sort = (typeof property.PARENT['psearch_sort'] != 'undefined' && property.PARENT['psearch_sort']) ? property.PARENT['psearch_sort'] : 'new',
						cnt_lang = (LANG == 'ko') ? '개' : '';
					// 탭 네비
					psearch_view += '\
						<div class="psearch-tabs" data-active="'+activeTab+'">\
							<ul class="psearch-tab-nav">\
								<li class="tab-item" data-tab="all">' + $.lang[LANG]['fheader.psearch.all'] + ' <span class="cnt">('+tabCount.all+')</span></li>\
								<li class="tab-item" data-tab="shopping">' + $.lang[LANG]['fheader.psearch.shopping'] + ' <span class="cnt">('+tabCount.shopping+')</span></li>\
								<li class="tab-item" data-tab="gallery">' + $.lang[LANG]['fheader.psearch.gallery'] + ' <span class="cnt">('+tabCount.gallery+')</span></li>\
								<li class="tab-item" data-tab="forum">' + $.lang[LANG]['fheader.psearch.forum'] + ' <span class="cnt">('+tabCount.forum+')</span></li>\
								<li class="tab-item" data-tab="etc">' + $.lang[LANG]['fheader.psearch.etc'] + ' <span class="cnt">('+tabCount.etc+')</span></li>\
							</ul>\
						</div>\
						<div class="psearch-sort-wrap">\
							<div class="psearch-total-count"><strong>'+ p_total + cnt_lang +'</strong><span class="count-txt">' + $.lang[LANG]['fheader.psearch.result'] + '</span></div>\
							<div class="gallery-sort-nav goption-row psearch-sort" data-sort-lang="' + LANG + '">\
								<div class="toggle-dropdown display-flex space-between align-items-center">\
									<span class="active-sort">'+(p_sort=='old' ? $.lang[LANG]['fheader.psearch.dropdown.old'] : $.lang[LANG]['fheader.psearch.dropdown.recent'])+'</span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="m8 11.35-6-6 .71-.7L8 9.94l5.29-5.29.71.7z"/></svg>\
								</div>\
								<ul>\
									<li class="'+(p_sort=='new' ? 'active' : '')+'"><a href="javascript:;" data-sort="new">' + $.lang[LANG]['fheader.psearch.dropdown.recent'] + '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 10" width="13" height="10"><path d="m5 9.71-5-5 1.41-1.42L5 6.88 11.59.29 13 1.71z"/></svg></a></li>\
									<li class="'+(p_sort=='old' ? 'active' : '')+'"><a href="javascript:;" data-sort="old">' + $.lang[LANG]['fheader.psearch.dropdown.old'] + '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 10" width="13" height="10"><path d="m5 9.71-5-5 1.41-1.42L5 6.88 11.59.29 13 1.71z"/></svg></a></li>\
								</ul>\
							</div>\
						</div>\
					';

					// 탭 패널 렌더
					psearch_view += '<div class="psearch-tab-panels">';

					psearch_view += (function(){
						var h = '<div class="psearch-panel" data-tab="all" style="display:none;">';
						var parts = [];
						var s1 = $.psearch.renderAllSection($pEL, 'shopping', groups.shopping);
						if(s1) parts.push(s1);
						var s2 = $.psearch.renderAllSection($pEL, 'gallery',  groups.gallery);
						if(s2) parts.push(s2);
						var s3 = $.psearch.renderAllSection($pEL, 'forum',    groups.forum);
						if(s3) parts.push(s3);
						var s4 = $.psearch.renderAllSection($pEL, 'etc',      groups.etc);
						if(s4) parts.push(s4);

						if(parts.length === 0){
							h += '<div class="row text-center pitem-empty">'
							+ $.lang[LANG]["fheader.psearch.pitem-empty"]
							+ '</div>';
						} else {
							h += parts.join('');
						}

						h += '</div>';
						return h;
					})();
					psearch_view += $.psearch.renderTabPanel($pEL, 'shopping', groups.shopping);
					psearch_view += $.psearch.renderTabPanel($pEL, 'forum',    groups.forum);
					psearch_view += $.psearch.renderTabPanel($pEL, 'gallery',  groups.gallery);
					psearch_view += $.psearch.renderTabPanel($pEL, 'etc',      groups.etc);
					psearch_view += '</div>';
					psearch_view += '</div></div></div></div>';

					$('.psearchcss').remove();
					var p_color = $('.dsgn-body').css('color');
					var p_line_color = $('.dsgn-body').css('color');
					var p_size = $('.dsgn-body').css('font-size');
					var p_css = `
						.dsgn-body > .psearch-view[data-sid="${property.SID}"] .psearch-wrap { border-bottom-color: ${p_line_color}; }
						.dsgn-body > .psearch-view[data-sid="${property.SID}"] .psearch-input { color: ${p_color}; }
						.dsgn-body > .psearch-view[data-sid="${property.SID}"] .psearch-pagination > li > a { color: ${p_color}; }
					`;
					$('#dsgn-body').after(`<style class="psearchcss"${p_css}</style>`);
				}

				if($.clnav.check()) {
					$('.dsgn-body').prepend(psearch_view);
				} else {
					$('.header.el-menu').after(psearch_view);
				}

				var $pEL = $('.'+p_selector);
				$pEL.data('psearchGroups', groups);
				
				changeBrokenImages($pEL);

				$.psearch.initTabs($('.'+p_selector));
				$.psearch.bindClientPagination($pEL);
				$pEL.find('.psearch-sort').val(p_sort);

				var p_tab = (property.PARENT && property.PARENT['psearch_tab'])	? property.PARENT['psearch_tab'] : ($pEL.find('.psearch-tabs').attr('data-active') || 'shopping');
				// console.log(p_tab);
				setTimeout(function(){
					$pEL.find('.psearch-tab-nav .tab-item[data-tab="'+p_tab+'"]').trigger('click');
				}, 0);

				// 정렬 드롭다운 토글 (열고/닫기)
				$pEL.off('click', '.psearch-sort .toggle-dropdown');
				$pEL.on('click', '.psearch-sort .toggle-dropdown', function(e){
					e.preventDefault();
					e.stopPropagation();
					$(this).closest('.psearch-sort').toggleClass('open');
				});
				// 바깥 클릭 시 닫기
				$(document).off('click.psearchSortClose').on('click.psearchSortClose', function(e){
					if($(e.target).closest('.psearch-sort').length === 0){
						$pEL.find('.psearch-sort').removeClass('open');
					}
				});

				// 정렬 선택
				$pEL.off('click', '.psearch-sort ul a[data-sort]');
				$pEL.on('click', '.psearch-sort ul a[data-sort]', function(e){
					e.preventDefault();

					var sort = $(this).attr('data-sort') || 'new'; // 클릭한 값
					var currentSort = property.PARENT['psearch_sort'] || 'new'; // 현재 값

					if(sort === currentSort){
						$pEL.find('.psearch-sort').removeClass('open');
						return;
					}

					var psearch_stx = $('#psearch-stx').val() || '';
					var tab  = $('#psearch-tab').val() || 'all';

					// UI 텍스트 반영
					$pEL.find('.psearch-sort .active-sort').text($(this).text().trim());
					$pEL.find('.psearch-sort').removeClass('open');

					var url = (PAGE_MODE=='s') ? '' : '/render';
					location.href = url + '/psearch/num/1/stx/' + encodeURIComponent(psearch_stx) + '/sort/' + sort + '/tab/' + tab;
				});

				if(p_selector == 'psearch-view') $pEL.fadeIn().removeAttr('style');

				// $pagination = $pEL.find('.psearch-pagination');
				// $.psearch.setPagination($pagination,p_stx,p_total,p_page_num,p_view);

				// if(p_total <= p_view) $pagination.addClass('hidden');
				// else $pagination.removeClass('hidden');

				if(p_selector == 'psearch-view') {
					if(PAGE_MODE != 'c') $.psearch.showSiteProjectSEARCH(true);
					if(PAGE_MODE == 's' && typeof callbackEvtProductSearch == 'function') callbackEvtProductSearch(p_stx);
				}

				$pEL.off('click', '.psearch-client-nav a');
					$pEL.on('click', '.psearch-client-nav a', function(e){
					e.preventDefault();

					// disabled면 무시
					if ($(this).parent().hasClass('disabled')) return;

					var sectionKey = $(this).closest('.psearch-client-nav').attr('data-skey');
					var page = parseInt($(this).attr('data-page'), 10) || 1;

					// 상태 저장
					var secPages = $pEL.data('psearchAllSectionPages') || {};
					secPages[sectionKey] = page;
					$pEL.data('psearchAllSectionPages', secPages);

					// 해당 섹션만 재렌더
					var groups = $pEL.data('psearchGroups') || {};
					var list = groups[sectionKey] || [];

					var html = renderSection(sectionKey, list);
					$pEL.find('.psearch-all-section[data-section="'+sectionKey+'"]').replaceWith(html);
				});

				$pEL.off('click', '.psearch-tab-navpage a');
					$pEL.on('click', '.psearch-tab-navpage a', function(e){
					e.preventDefault();
					if($(this).closest('li').hasClass('disabled')) return;

					var tabKey = $(this).closest('.psearch-tab-navpage').attr('data-tkey'); // shopping|forum|gallery|etc
					var page = parseInt($(this).attr('data-page'), 10) || 1;

					// 상태 저장
					var tabPages = $pEL.data('psearchTabPages') || {};
					tabPages[tabKey] = page;
					$pEL.data('psearchTabPages', tabPages);

					// 전체 패널 재렌더 (로컬 renderPanel 제거)
					$.psearch.rerenderPanels($pEL);

					// 활성 탭 유지
					var active = $pEL.find('.psearch-tabs').attr('data-active') || 'all';
					$pEL.find('.psearch-panel').hide();
					$pEL.find('.psearch-panel[data-tab="'+active+'"]').show();
				});

			}

			// deferred.resolve();
		 //    return deferred.promise();
		},
		pItemEmpty: function() {
			// console.log('psearch pItemEmpty');
			return `
				<div class="pitem sample-item">
					<div class="col-xs-3 col-sm-3 col-md-3 no-padding">
						<div class="center-block"><img src="//storage.googleapis.com/i.addblock.net/blitem_empty_img.png" alt="" class="img-responsive"/></div>
					</div>
				</div>
			`;
		},
		pItem: function(o) {
			// console.log('psearch pItem',o);
			var img_path = (typeof o.settings.storage != 'undefined' && o.settings.storage) ? o.settings.storage : property.RPATH;
			var img_original = (typeof o.settings.storage != 'undefined' && o.settings.storage) ? img_path + '1920/' : img_path;
			var img_src = getServeImage(o.image,600,img_path);
			var src_s0 = getServeImage(o.image,'0',img_path);

			var glink = (typeof o.settings.glink != 'undefined' && o.settings.glink) ? o.settings.glink : '';
			var glink_target = (typeof o.settings.glink_target != 'undefined' && o.settings.glink_target) ? o.settings.glink_target : '';

			if(glink) {
				if(glink.match(/^\@/g) !== null) {															// link-type: link-bookmark ==> a[attr-bookmark]
					var bookmark_seq = glink.replace(/^\@/g,'');
					if(typeof property.SETTINGS.blockBookmarkList == 'undefined' || typeof property.SETTINGS.blockBookmarkList['bookmark' + bookmark_seq] == 'undefined') {
						glink = '';
						glink_target = '';
					}
				} else if(glink.match(/^flink\@[0-9]/gi) !== null) {										// link-type: link-file     ==> a[attr-flink]
					glink_target = '';
				} else if($.inArray(normalizeMemberMenuLinkPage(glink), property.MENULIST) > -1) {	// link-type: link-menu     ==> a[data-user-link]
				} else {																					// link-type: link-out      ==> a[attr-link]
					if(checkBase64Encode(glink)) glink = Base64.decode(glink);
				}
			}

			var pitem_src = '';
			var pitem_option = '';

			if(glink) {
				pitem_src = makeLinkUrl(glink, property.ONE, property.VIEW);

				if(glink.match(/^\@/g) !== null) {
					pitem_option = 'attr-bookmark="' + glink.replace(/^\@/g,'') + '"';
				} else if(glink.match(/^flink\@[0-9]/g) !== null) {
					pitem_option = 'attr-flink="' + glink.replace(/^flink\@/g,'') + '"';
				} else if(property.MENULIST.includes(normalizeMemberMenuLinkPage(glink))) {
					pitem_option = 'data-user-link="' + pitem_src + '"';
				} else {
					var checkURL = /(http(s)?:\/\/)?\S+(\.[^(\n|\t|\s|\/))]+)+/gi;
					if(checkURL.test(glink)) pitem_option = 'attr-link="' + glink + '"';
					else pitem_src = 'javascript:;';
				}
			} else {
				// etc(page) 해당 페이지로 이동
				if (o.type === 'page') {
					var map = property.MENU_BREADCRUMB_MAP || {};

					// 1) page slug 구하기: "스토리-서브11122,580901" 같은 경우 대비
					var pageRaw = (o.page || '').toString();
					var slug = pageRaw.indexOf(',') > -1 ? $.trim(pageRaw.split(',')[0]) : pageRaw;

					// 2) 상세 URL이 있든 없든 메뉴 키는 "/slug" 로 맞춰서 lookup
					var key = $.psearch.normalizeHref('/' + slug);
					var crumb = map[key];

					if (crumb) {
						o.cont = crumb; // "홈 > 브랜드 스토리 > 스토리 서브11122"
					} else {
					// fallback
						o.cont = $.lang[LANG]['editor.resource.icon.home'] + ' > ' + slug.replace(/-/g,' ');
					}

					// /url/view/id 로 이동
					if (pageRaw.indexOf(',') > -1) {

						var parts = pageRaw.split(',');
						var urlPage = $.trim(parts[0] || '');
						var viewId  = $.trim(parts[1] || '');

						if (urlPage && viewId) {
							// /{urlPage}/view/{viewId}
							pitem_src = ((property.URL=='/') ? '' : property.URL) + '/' + urlPage + '/view/' + viewId;
							pitem_option = ''; // view 링크는 data-user-link 필요없음
						} else {
							pitem_src = 'javascript:;';
						}

					} else {
						if (property.MENULIST.indexOf(o.page) > -1 || property.ONE) {
							pitem_src = makeLinkUrl(o.page, property.ONE, property.VIEW);
							pitem_option = 'data-user-link="' + o.page + '" data-psearch-pid="' + o.pid + '"';
						} else {
							pitem_src = 'javascript:;';
						}
					}

				// forum은 /forum/view/{id} 로 이동
				} else if (o.type === 'forum') {

					var base = (PAGE_MODE == 'r') ? '/render' : '';
					pitem_src = base + '/forum/view/' + o.id;
					pitem_option = ''; // forum은 data-user-link 필요 없음

				// 쇼핑(상품) view 페이지 유지
				} else if (o.type === 'gallery' && o.p_mode === 'shopping') {

					pitem_src = ((property.URL == '/') ? '' : property.URL) + '/' + o.page + '/view/' + o.id;

				// 갤러리(상세페이지) view 페이지 이동
				} else if (o.type === 'gallery' && o.p_mode === 'project') {

					pitem_src = ((property.URL == '/') ? '' : property.URL) + '/' + o.page + '/view/' + o.id;

				// 일반 갤러리/기타 → 해당 페이지로 이동 (블럭 위치로)
				} else {

					if (property.MENULIST.indexOf(o.page) > -1 || property.ONE) {
						pitem_src = makeLinkUrl(o.page, property.ONE, property.VIEW);
						pitem_option = 'data-user-link="' + o.page + '" data-psearch-pid="' + o.pid + '"';
					} else {
						pitem_src = 'javascript:;';
					}

				}
			}

			// } else {
			// 	if (o.p_mode == 'gallery') {
			// 		if(property.MENULIST.indexOf(o.page) > -1 || property.ONE) {
			// 			var pitem_cookie = (o.p_cookie == 'gallery') ? 'data-psearch-pid="' + o.pid + '"' : 'data-psearch-seq="' + o.id + '"';
			// 			pitem_option = 'data-user-link="' + o.page + '" '+pitem_cookie;
			// 			pitem_src = makeLinkUrl(o.page, property.ONE, property.VIEW);
			// 		} else {
			// 			pitem_src = 'javascript:;';
			// 		}
			// 	} else {
			// 		pitem_src = ((property.URL=='/') ? '' : property.URL) + '/' + o.page + '/view/' + o.id;
			// 	}
			// }
			var isGallery = (o.type === 'gallery') ? '<img src="' + o.thumb + '" alt="" class="img-responsive" />' : '';
			// console.log(o);
			var str = '\
					<div class="col-xs-6 col-sm-4 col-md-3 no-padding pitem" data-index="' + o.num + '" data-pid="' + o.pid + '" data-gid="' + o.id + '">\
						<a href="'+pitem_src+'" '+ pitem_option + '>\
							'+ isGallery +'\
							<div class="info-wrap">\
								<h5 class="'+ ($.inArray('title', o.field_disable) > -1 ? 'hide' : '') +'">' + o.title + '</h5>\
							';
				if(o.p_mode == 'shopping' || o.p_mode == 'gallery') str += '<p class="'+ ($.inArray('caption', o.field_disable) > -1 ? 'hide' : '') +'">' + o.cont + '</p>';
				else str += '<p class="'+ ($.inArray('cont', o.field_disable) > -1 ? 'hide' : '') +'">' + o.cont + '</p>';
								
				if(o.p_mode == 'shopping') {
					if(o.price) {
						str += '\
								<p class="price-box '+ ($.inArray('price', o.field_disable) > -1 ? 'hide' : '') +'"><span class="figure-krw">￦</span> ' + o.price + '</p>\
								<span></span>\
						';
					}

					if(o.review_onoff && o.review_cnt > 0) {
						str += '\
								<ul class="review-box">\
									<li class="review-cnt">리뷰 <span class="sh-pcolor">' + o.review_cnt + '</span></li>\
									<li class="review-score">평점 <span class="sh-pcolor">' + o.review_score + '</span></li>\
								</ul>\
						';
					}

			// let str = `
			// <div class="col-xs-6 col-sm-4 col-md-3 no-padding pitem" data-index="${o.num}" data-pid="${o.pid}" data-gid="${o.id}">
			// 	<a href="${pitem_src}" ${pitem_option}>
			// 		<img src="${o.thumb}" alt="" class="img-responsive" />
			// 		<div class="info-wrap">
			// 			<h5>${htmlDecode(o.title)}</h5>
			// 			<p>${htmlDecode(o.cont)}</p>
			// `;

					var basket_class = (o.basket_off || $.inArray('basket', o.field_disable) > -1) ? 'hide' : '';
					str += '\
							<div class="basket-box ' + basket_class + '"><span class="basket-btn">장바구니 담기</span></div>\
					';
				}
				
				if(o.type == 'forum') {
					// var cate = o.cate;
					// if(cate == '') cate = '카테고리 없음'
					str += '\
						<p>\
							<span class="'+ ($.inArray('name', o.field_disable) > -1 ? 'hide' : '') +'">'+ o.name +' |</span>\
							<span class="'+ ($.inArray('date', o.field_disable) > -1 ? 'hide' : '') +'">'+ o.date +' |</span>\
							<span class="'+ ($.inArray('hit', o.field_disable) > -1 ? 'hide' : '') +'"><svg viewBox="0 0 16 16" width="16" height="16"><path d="M10.4 6.9c.4 1.3-.4 2.7-1.8 3.1-1.3.4-2.7-.4-3.1-1.8v-.5c0-.2.2-.2.3-.2h.5c.9 0 1.7-.7 1.7-1.7v-.5c0-.1 0-.3.2-.3 1.1 0 2 .8 2.3 1.9ZM8 4.3c-2.7 0-4.1 1.8-4.9 3.4v.6C4 9.9 5.3 11.7 8 11.7s4.1-1.8 4.9-3.4v-.6C12 6.1 10.7 4.3 8 4.3m0-1c3.3 0 4.9 2.3 5.8 4 .3.5.3 1 0 1.5-.9 1.6-2.5 4-5.8 4s-4.9-2.3-5.8-4c-.3-.5-.3-1 0-1.5.9-1.6 2.5-4 5.8-4Z"></path></svg>'+ o.hit +' |</span>\
							<span class="'+ ($.inArray('comment', o.field_disable) > -1 ? 'hide' : '') +'"><svg viewBox="0 0 16 16" width="16" height="16"><path d="M9.6 3h-3C4.3 3 2.2 4.7 2 7c-.1 1.6.6 3 1.8 3.8 0 .5-.2 1-.5 1.6-.1.3.1.6.4.6h.2c.7-.3 1.6-.7 2.4-1.3h3c2.3 0 4.3-1.6 4.6-3.9.2-2.6-1.8-4.7-4.4-4.7Zm-.2 7.6H6.1l-.3.2c-.3.3-.7.5-1 .6v-1.1l-.4-.4c-1-.7-1.5-1.8-1.4-3 .1-1.7 1.7-3.1 3.6-3.1h3c1 0 1.9.4 2.5 1.1.6.7.9 1.6.8 2.5-.2 1.7-1.7 3-3.6 3Z"></path></svg>'+ o.comment +'</span>\
						</p>\
					';
				}
				str += '\
							</div>';
				if(o.type == 'forum') {
					var thumb = (o.thumb) ? o.thumb : '//storage.googleapis.com/i.addblock.net/icon/noimage_250_black.png',
						empty = (o.thumb == '') ? 'empty' : '';
					str += '\
						<div class="image-wrap '+ empty +'"><image src='+ thumb +'></div>\
					';
				}
				str += '\
						</a>\
					</div>\
			';
			// console.log(str);
			return str;
		},
		// setPagination: function($obj,stx,total,page_num,view) {
		// 	// console.log('psearch setPagination');
		// 	var checkLux = (PAGE_MODE == 'c') ? LUX : property.LUX;
		// 	if(checkLux) stx += location.search;

		// 	var p_url = (PAGE_MODE == 'r') ? '/render' : '',
		// 		page_view = 5,
		// 		total_page = Math.ceil(total/view),
		// 		start_page = (page_num%page_view) ? page_num - (page_num%page_view) + 1 : page_num - (page_view-1), 
		// 		end_page = start_page + (page_view-1);
		// 	if(end_page > total_page) end_page = total_page;

		// 	var prev_page = ((start_page-1) == 0) ? 1 : start_page-1,
		// 		next_page = ((end_page+1) > total_page) ? end_page : end_page+1;

		// 	$obj.find('li').addClass('psearch-page');

		// 	var $first = $obj.children().first().clone(),
		// 		$prev = $obj.children().first().clone(),
		// 		$next = $obj.children().last().clone(),
		// 		$last = $obj.children().last().clone();

		// 	$obj.empty();
		// 	$first.find('a').attr('href',p_url+'/psearch/num/1/stx/'+stx).find('i').removeClass('fa-angle-left').addClass('fa-angle-double-left');
		// 	$prev.find('a').attr('href',p_url+'/psearch/num/'+prev_page+'/stx/'+stx);
		// 	$next.find('a').attr('href',p_url+'/psearch/num/'+next_page+'/stx/'+stx);
		// 	$last.find('a').attr('href',p_url+'/psearch/num/'+total_page+'/stx/'+stx).find('i').removeClass('fa-angle-right').addClass('fa-angle-double-right');

		// 	$obj.append($prev).append($next);
		// 	for(i=start_page; i<=end_page; i++) {
		// 		var active = (i == page_num) ? 'active' : '';
		// 		$obj.children().last().before($('<li class="psearch-page '+ active +'"><a href="'+p_url+'/psearch/num/'+i+'/stx/'+stx+'">' + i + '</a></li>'));
		// 	}

		// 	if(start_page == prev_page) $obj.children().eq(0).hide();
		// 	if(end_page == next_page) $obj.children().last().hide();

		// 	// if(start_page > page_view) $obj.prepend($first);
		// 	// if(end_page < total_page) $obj.append($last);

		// },
		bindClientPagination: function($wrap){
			$wrap.find('.psearch-client-nav .psearch-page a').off('click').on('click', function(e){
				e.preventDefault();

				var $nav = $(this).closest('.psearch-client-nav');
				if($nav.find('li.disabled').length && $(this).parent().hasClass('disabled')) return;

				var key = $nav.attr('data-key');     // 예: "shopping" 또는 "all:shopping"
				var page = parseInt($(this).attr('data-page'), 10) || 1;

				if (typeof key === 'string' && key.indexOf('all:') === 0) {
					var sectionKey = key.replace('all:', '');
					var secPages = $wrap.data('psearchAllSectionPages') || {};
					secPages[sectionKey] = page;
					$wrap.data('psearchAllSectionPages', secPages);
				} else if (typeof key === 'string') {
					var tabPages = $wrap.data('psearchTabPages') || {};
					tabPages[key] = page;
					$wrap.data('psearchTabPages', tabPages);
				} else {
					// 디버깅용
					console.warn('psearch pagination key is undefined', this);
				}

				// 패널 재렌더
				$.psearch.rerenderPanels($wrap);
				$.psearch.initTabs($wrap); // 활성 탭 유지
			});
		},
		renderAllSection: function($wrap, sectionKey, list){
			var total = (list && list.length) ? list.length : 0;

			// ✅ 전체탭에서만 쓰는 섹션이므로: 결과 없으면 아예 출력하지 않음
			if(total === 0) return '';

			var pageSize = $wrap.data('psearchPageSize') || 8;
			var secPages = $wrap.data('psearchAllSectionPages') || {};
			var cur = secPages[sectionKey] || 1;

			var totalPage = Math.ceil(total / pageSize);
			var sliced = list.slice((cur-1)*pageSize, cur*pageSize);

			var title_name = (sectionKey == 'shopping') ? $.lang[LANG]['fheader.psearch.shopping']
							: (sectionKey == 'forum') ? $.lang[LANG]['fheader.psearch.forum']
							: (sectionKey == 'gallery') ? $.lang[LANG]['fheader.psearch.gallery']
							: $.lang[LANG]['fheader.psearch.etc'];

			var html = '<div class="psearch-all-section" data-section="'+sectionKey+'">';
			html += '<div class="psearch-section-title">'+title_name+'</div>';

			html += '<div class="row multi-columns-row" data-loop="true">';
			for(var i=0;i<sliced.length;i++){
				html += $.psearch.pItem(sliced[i]);
			}
			html += '</div>';

			// 섹션 페이지네이션(원하는 정책대로: 1페이지도 무조건 노출이면 totalPage<=0 체크로 조정)
			html += $.psearch.renderSectionPagination(sectionKey, cur, totalPage);

			html += '</div>';
			return html;
		},
		renderTabPanel: function($wrap, tabKey, list){
			var pageSize = $wrap.data('psearchPageSize') || 8;
			var tabPages = $wrap.data('psearchTabPages') || {};
			var cur = tabPages[tabKey] || 1;

			var total = (list && list.length) ? list.length : 0;
			var totalPage = Math.ceil(total / pageSize);
			var sliced = (total > 0) ? list.slice((cur-1)*pageSize, cur*pageSize) : [];

			var html = '<div class="psearch-panel" data-tab="'+tabKey+'" style="display:none;">';

			if(total === 0){
			html += '<div class="row text-center pitem-empty">' + $.lang[LANG]["fheader.psearch.pitem-empty"] + '</div>';
			} else {
			html += '<div class="row multi-columns-row" data-loop="true">';
			for(var i=0;i<sliced.length;i++){
				html += $.psearch.pItem(sliced[i]);
			}
			html += '</div>';

			// 탭 pagination
			html += $.psearch.renderTabPagination(tabKey, cur, totalPage);
			}

			html += '</div>';
			return html;
		},
		rerenderPanels: function($wrap){
			var groups = $wrap.data('psearchGroups') || {};
			if(!groups) return;

			// 패널 영역만 다시 그림
			var $panels = $wrap.find('.psearch-tab-panels');
			if($panels.length==0) return;

			var html = '';

			// all 패널
			html += (function(){
				function renderSection(sectionKey, list){
					return $.psearch.renderAllSection($wrap, sectionKey, list);
				}
				var h = '<div class="psearch-panel" data-tab="all" style="display:none;">';
				h += renderSection('shopping', groups.shopping);
				h += renderSection('gallery', groups.gallery);
				h += renderSection('forum', groups.forum);
				h += renderSection('etc', groups.etc);
				h += '</div>';
				return h;
			})();

			// 탭 패널들
			html += $.psearch.renderTabPanel($wrap, 'shopping', groups.shopping);
			html += $.psearch.renderTabPanel($wrap, 'forum', groups.forum);
			html += $.psearch.renderTabPanel($wrap, 'gallery', groups.gallery);
			html += $.psearch.renderTabPanel($wrap, 'etc', groups.etc);

			$panels.html(html);

			// 클릭 바인딩 다시
			$.psearch.bindClientPagination($wrap);
		},
		renderSectionPagination: function(sectionKey, current, totalPage){
			if(totalPage <= 0) return '';

			var pageView = 5;
			var start = (Math.floor((current-1)/pageView)*pageView) + 1;
			var end = Math.min(start + pageView - 1, totalPage);
			var showArrows = totalPage > pageView;
			var prevBlock = Math.max(1, start-1);
			var nextBlock = Math.min(totalPage, end+1);

			// all 탭 섹션용 key는 "all:섹션"
			var html = '<nav class="text-center clear psearch-client-nav" data-key="all:'+sectionKey+'">';
			html += '<ul class="pagination pagination-sm psearch-pagination">';

			if(showArrows){
				html += '<li class="psearch-page prev '+(start==1?'disabled':'')+'">'
				+ '<a href="#" data-page="'+prevBlock+'"><i class="fa fa-angle-left"></i></a></li>';
			}

			for(var p=start; p<=end; p++){
				html += '<li class="psearch-page '+(p==current?'active':'')+'">'
				+ '<a href="#" data-page="'+p+'">'+p+'</a></li>';
			}

			if(showArrows){
				html += '<li class="psearch-page next '+(end==totalPage?'disabled':'')+'">'
				+ '<a href="#" data-page="'+nextBlock+'"><i class="fa fa-angle-right"></i></a></li>';
			}

			html += '</ul></nav>';
			return html;
		},
		renderTabPagination: function(tabKey, current, totalPage){
			if(totalPage <= 0) return '';

			var pageView = 5;
			var start = (Math.floor((current-1)/pageView)*pageView) + 1;
			var end   = Math.min(start + pageView - 1, totalPage);
			var showArrows = totalPage > pageView; // 6페이지 이상일 때만 prev/next
			var prevBlock = Math.max(1, start-1);
			var nextBlock = Math.min(totalPage, end+1);

			var html = '<nav class="text-center clear psearch-tab-navpage" data-tkey="'+tabKey+'">';
			html += '<ul class="pagination pagination-sm psearch-pagination">';

			if(showArrows){
				html += '<li class="psearch-page prev '+(start==1?'disabled':'')+'">'
						+ '<a href="#" data-page="'+prevBlock+'"><i class="fa fa-angle-left"></i></a></li>';
			}
			for(var p=start; p<=end; p++){
				html += '<li class="psearch-page '+(p==current?'active':'')+'">'
					+ '<a href="#" data-page="'+p+'">'+p+'</a></li>';
			}
			if(showArrows){
				html += '<li class="psearch-page next '+(end==totalPage?'disabled':'')+'">'
						+ '<a href="#" data-page="'+nextBlock+'"><i class="fa fa-angle-right"></i></a></li>';
			}

			html += '</ul></nav>';
			return html;
		},
		showSiteProjectSEARCH: function(view_page) {
			// console.log('psearch showSiteProjectSEARCH');
			if(PAGE_MODE == 'c') return false;
			$('.cl-popupBanner.openPopupBanner').addClass('zindex20');

			var sid = property.SID,
				checkUsedMpcWeb = property.SETTINGS.vpMode_onoff;
			
			var active_nav = $('.el-menu header');
			if(window.innerWidth <= 768) active_nav = active_nav.is('.cl-nav') ? $('.clnav-sidemobile') : $('#mobile-nav');

			var psearchWarp = active_nav.find('.psearch-overlay');
			if(view_page) psearchWarp = $('.psearch-view').find('.psearch-wrap');

			psearchWarp.find('input.psearch-input').live({
				focus: function() {
				},
				keydown: function(key) {
					if(key.keyCode == 13) psearchWarp.find('.psearch-icon').click();
				},
			});

			psearchWarp.find('.psearch-icon').live({
				click: function() {
					var psearch_wrap = $(this).closest('.psearch-body');
					var psearch_input = $(this).closest('.psearch-wrap').find('input.psearch-input');
                    var regExp = new RegExp('^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣\\?\\@\\!\\- ]*$');
					var stx = psearch_input.val().trim();
					var error_str = '';

					if(stx.length == 0) error_str = $.lang[LANG]['psearch.input.empty'];
					else if(!regExp.test(stx)) error_str = $.lang[LANG]['psearch.input.regexp'];

					if(error_str.length > 0) {
						if(psearch_wrap.find('.error').length > 0) psearch_wrap.find('.error').html('<i class="cl-icon alert02"></i> ' + error_str);
						else psearch_input.closest('.psearch-wrap').after('<span class="error"><i class="cl-icon alert02"></i> ' + error_str + '</span>');
						
						psearch_input.focus();
						return;
					} else {
						psearch_wrap.find('.error').remove();
					}

					//check mpcWeb Mode
					if(checkUsedMpcWeb) {
						var viewportMode = property.SETTINGS.viewportMode,
							vpmode = (typeof $('.mobilepc_ch').attr('data-desktop-option') != 'undefined') ? $('.mobilepc_ch').attr('data-desktop-option') : viewportMode;
						$.cookie('desktop-option',vpmode, { path: '/' });
					}
					
					var url = (PAGE_MODE=='s') ? '' : '/render',
						href = url + '/psearch/num/1/stx/' + encodeURIComponent(stx);
					location.href = href;

				}
			});

		},
		normalizeHref: function(href) {
			href = (href || '').toString().trim();
			if(!href) return '';

			href = href.replace(/^\/render/i, '');
			href = href.split('#')[0].split('?')[0];

			if(/^https?:\/\//i.test(href)){
				try { href = new URL(href).pathname; } catch(e){}
			}

			href = href.replace(/\/view\/\d+$/i, '');

			if(href && href.charAt(0) !== '/') href = '/' + href;
			return href;
		},
		buildMenuBreadcrumbMap: function(menuOption) {
			var map = {}; // key: normalized href  value: "홈 > 메인 > 서브"

			if(!menuOption || !menuOption.length) return map;

			for(var i=0; i<menuOption.length; i++){
				var m = menuOption[i];
				var mainName = (m && m.name) ? m.name : '';
				var mainHref = $.psearch.normalizeHref(m && m.href);

				if(mainHref){
				map[mainHref] = $.lang[LANG]['editor.resource.icon.home'] + ' > ' + mainName;
				}

				var children = (m && m.children) ? m.children : [];
				for(var j=0; j<children.length; j++){
				var c = children[j];
				var subName = (c && c.name) ? c.name : '';
				var subHref = $.psearch.normalizeHref(c && c.href);

				if(subHref){
					map[subHref] = $.lang[LANG]['editor.resource.icon.home'] + ' > ' + mainName + ' > ' + subName;
				}
				}
			}
			return map;
		}
	}

	$.shopping = {
		init: function() {
			// console.log('shopping init');
			var checkEllist = (typeof isElviewPage != 'undefined' && isElviewPage === true) ? true : false,
				fheader_selec = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar');

			if(!fheader_selec.hasClass('navbar-fheader')) return false;

			var sid = (PAGE_MODE == 'c') ? SID : property.SID,				
				s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE;

			var scart = (s_validtype == 'SM') ? true : false;
			
			if(scart) $.shopping.set('on',checkEllist);
			else $.shopping.set('off',checkEllist);
		},
		set: function(onoff,checkEllist){
			var checkClnav =  $.clnav.check();
			if(checkClnav) return false;

			// console.log('shopping set');
			var checkEllist = ( typeof checkEllist!='undefined' && checkEllist) ? checkEllist : false;
			fheader_selec = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar');
			if(!fheader_selec.hasClass('navbar-fheader')) return false;

			if(onoff.match(/on/gi)) $.shopping.makeSiteFixedCART();
			else {
				$('#fixed-menu, #fixed-menu-sub').find('.siteCART').remove();
				$('#tpl-menu').find('.siteCART').remove();
				$('div.siteCART.micon').remove();
			}
		},
		makeSiteFixedCART: function() {
			var checkClnav =  $.clnav.check();
			if(checkClnav) return false;

			// console.log('shopping makeSiteFixedCART');
			var checkEllist = (typeof isElviewPage != 'undefined' && isElviewPage === true) ? true : false,
				pc_nav = (checkEllist) ? $('.elviewhtml header.navbar #fixed-menu, .elviewhtml header.navbar #fixed-menu-sub') : $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub'),
				mobile_nav = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				checkfixtype_nav = (checkEllist) ? $('.elviewhtml header.navbar') : $('.el-menu header.navbar'),
				checkFixTypeMenu = (typeof checkfixtype_nav.attr('data-fixtype') != 'undefined' && checkfixtype_nav.attr('data-fixtype')) ? true : false;

			var sid = (PAGE_MODE == 'c') ? SID : property.SID,
				cart_url = (PAGE_MODE == 'c' || PAGE_MODE == 'r') ? 'javascript:;' : '/_cart',
				content = '\
				<li class="siteCART">\
					<a href="' + cart_url + '"><i class="cl-icon cl_icon_cart" aria-hidden="true"></i></a>\
				</li>\
			',
				mobile_content = '\
				<div class="siteCART micon">\
					<a href="' + cart_url + '"><i class="cl-icon cl_icon_cart" aria-hidden="true"></i></a>\
				</div>\
			';

			/* Shopping Only KO Site */
			// var slang = (PAGE_MODE == 'c') ? SLANG : property.SLANG;
			// if(typeof slang != 'undefined' && typeof slang.select_code != 'undefined' && slang.select_code != 'ko') {
			// 	$('#fixed-menu, #fixed-menu-sub').find('.siteCART').remove();
			// 	$('#tpl-menu').find('.siteCART').remove();
			// 	$('div.siteCART.micon').remove();
			// 	return false;
			// }

			if(pc_nav.find('.siteCART').length > 0) {
				if(checkFixTypeMenu) pc_nav.find('.siteCART').find('a').attr('href',cart_url);
				else pc_nav.find('.siteCART').replaceWith(content);
			} else pc_nav.append(content);

			if(mobile_nav.find('div.siteCART.micon').length>0) {
				if(checkFixTypeMenu) mobile_nav.find('div.siteCART.micon').find('a').attr('href',cart_url);
				else mobile_nav.find('div.siteCART.micon').replaceWith(mobile_content);
			} else {
				mobile_nav.find('.navbar-toggle').before(mobile_content);
			}

			if(pc_nav.find('.siteCART').css('display')=='none') mobile_nav.find('.siteCART.micon').hide();
			
			var fixed_a_color = (checkFixTypeMenu) ? '' : $('.el-menu .navbar-toggle .icon-bar').css('background-color');
			//var mobile_color = $('#mobile-nav').find('.cl-fixbtn.cl-visible').find('svg').css('fill');
			if(checkEllist && typeof PAGE_MODE!='undefined' && PAGE_MODE=='c') {
				fixed_a_color = mobile_nav.find('.navbar-toggle .icon-bar').css('background-color');
			}
			

			if(pc_nav.closest('header').find('.cl-menu-option').length > 0) {
			} else {
				mobile_nav.find('div.siteCART.micon').css({
					'color': fixed_a_color,
					'right': '56px',
					'display': (checkFixTypeMenu) ? $('header.navbar-fheader').find('.siteCART.cl-fixbtn').css('display') : ''
				});
			}
			
			if(PAGE_MODE == 's') {
				var cart_active = Number(property.CART);
				// $.ajax({
				// 	type: 'POST',
				// 	url: '/_basket/check',
				// 	data: { sid : sid },
				// 	dataType: 'json',
				// 	async: true,
				// 	success: function(r) {
				// 		if(typeof r.error != 'undefined' && r.error) {
				// 			// console.log(r.error);
				// 			return false;
				// 		}
				// console.log(property.CART);
						if(Number(cart_active) > 0) {
							if(checkFixTypeMenu) {
								var cart_active_str = cart_active.toString(),
									$selec = $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub'),
									fixtypeNum = $('.el-menu header.navbar').attr('data-fixtype').replace(/(top|sidebar)\_/gi,''),
									cart_active_selec = ($selec.find('.siteCART .cart-active-txt').length>0) ? $selec.find('.cart-active-txt') : $selec.find('.cart-active'),									
									cart_active_class = (cart_active_str.length>1 && cart_active_str.length<3) ? 'cartActive_2' : ((cart_active_str.length>2 && cart_active_str.length<4) ? 'cartActive_3' : ''),
									radius_arr = ['03','04','05','06','10'];

								cart_active_selec.text(cart_active);
								$('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.siteCART .cart-active').show();
								$('.el-menu header.navbar').find('.siteCART.micon .cl_icon_cart').html('<span class="cart-active"></span>');

								if($.inArray(fixtypeNum,radius_arr) > -1) $selec.find('.cart-active').removeClass('cartActive_2 cartActive_3').addClass(cart_active_class);
								
							} else {
								var cart_active = '<span class="cart-active"></span>';
								$('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.siteCART .cl_icon_cart').html(cart_active);
							}
							
						} else {
							var r = { member : property.UMEMBER },
								check_login = (typeof r.member != 'undefined') ? r.member.check_login : false;

							// if(!check_login) $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.siteCART .cart-active').hide();
							// else $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.siteCART .cart-active').show();

							if(checkFixTypeMenu && Number(cart_active)==0) {
								$('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.cart-active').hide();
							}
						}
				// 	}
				// });
			} else {
				if(PAGE_MODE=='r' && checkFixTypeMenu) $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub').find('.cart-active').remove();
			}

		}
	}

	$.slang = {
		init: function(data) {
            // console.log('$.slang.init()');
			if(typeof data != 'undefined' && data) {
				if(PAGE_MODE == 'c') SLANG = data;
				else property.SLANG = data;
			}

			var slang = (PAGE_MODE == 'c')
					? ((typeof SLANG != 'undefined' && SLANG) ? SLANG : {})
					: ((typeof property != 'undefined' && property && property.SLANG) ? property.SLANG : {}),
				slang_lists = $.isArray(slang['lists']) ? slang['lists'] : [],
				s_validplan = (PAGE_MODE == 'c') ? VALIDPLAN : property.VALIDPLAN,
				s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				checkFree = (!s_validplan || s_validtype == 'PK') ? true : false;

			if(checkFree || $.isEmptyObject(slang) || slang.use_language != 'on' || slang_lists.length === 0) {
				$.slang.set('off');
			} else {
				$.slang.set('on');
			}
		},
		set: function(onoff) {
            // console.log('$.slang.set()');
			var check_fh = ($('.el-menu header.navbar').hasClass('navbar-fheader')) ? true : false,
				pc_nav = (check_fh) ? (($('.el-menu > header.navbar').hasClass('sidebar')) ? $('.el-menu > header.navbar') : $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub')) : $('.el-menu header.navbar #tpl-menu'),
				mobile_nav = (check_fh) ? $('#mobile-nav #fixed-menu') : $('.el-menu header.navbar'),
				checkFixOnSearch = (typeof $('.el-menu header.navbar').attr('data-fixon') != 'undefined' && $('.el-menu header.navbar').attr('data-fixon').indexOf('search')>-1) ? true : false;

			if(onoff.match(/on/gi)) $.slang.make();
			else {
				$('.el-menu .siteLANG, #mobile-nav .siteLANG').remove();

				if(pc_nav.find('.siteUM').css('display')=='none') {
					if(!checkFixOnSearch) {
						mobile_nav.parent().addClass('hide');
					} else {
						mobile_nav.parent().find('.login-content').css('pointer-events','none');
						mobile_nav.parent().find('.login-content').children().css('visibility','hidden');
					}
				}
			}
		},
		make: function() {
            // console.log('$.slang.make()');
			var slang = (PAGE_MODE == 'c')
					? ((typeof SLANG != 'undefined' && SLANG) ? SLANG : {})
					: ((typeof property != 'undefined' && property && property.SLANG) ? property.SLANG : {}),
				check_fh = ($('.el-menu > header.navbar').hasClass('navbar-fheader')) ? true : false,
				caret = ($('.el-menu > header.navbar').hasClass('sidebar')) ? 'fa fa-caret-right fa-1' : 'fa fa-caret-down fa-1',
				slang_data = $.isArray(slang['lists']) ? slang['lists'] : [],
				slang_str = (typeof slang['select'] != 'undefined') ? slang['select'] : '',
				slang_arrow = (slang_data.length > 1) ? '<i class="cl-icon arrow09" aria-hidden="true"></i>' : '',
				slang_list = '',
				checkFixLangTypeMenu = (typeof $('.el-menu > header.navbar').attr('data-fixlangtype') != 'undefined' && $('.el-menu > header.navbar').attr('data-fixlangtype')) ? true : false,
				pc_nav = (check_fh) ? (($('.el-menu > header.navbar').hasClass('sidebar')) ? $('.el-menu > header.navbar') : $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub')) : $('.el-menu header.navbar #tpl-menu'),
				mobile_nav = (check_fh) ? $('#mobile-nav #fixed-menu') : $('.el-menu header.navbar'),
				fixbtnData = ($('.el-menu > header.navbar').hasClass('sidebar')) ? $.menuFixBtn.getData(pc_nav) : $.menuFixBtn.getData($('.el-menu > header.navbar')),
				checkFixOnSearch = (typeof $('.el-menu header.navbar').attr('data-fixon') != 'undefined' && $('.el-menu header.navbar').attr('data-fixon').indexOf('search')>-1) ? true : false;
				
			if(slang_data.length === 0) {
				$.slang.set('off');
				return;
			}


			$.each(slang_data, function(i,o) {
				var active = (o['name'] == slang_str) ? 'active' : '';

				/* Shopping Only KO Site */
				// if(active && o['code'] != 'ko') {
				// 	pc_nav.find('.makeSiteSEARCH').remove();
				// 	pc_nav.find('.siteCART').remove();
				// }

				slang_list += '\
						<li class="' + active + '"><a href="javascript:;" data-code="' + o['code'] + '">' + o['name'] + '</a></li>\
				';
			});

			/*SLANG = (PAGE_MODE == 'c') ? SLANG : property.SLANG;*/
			var content = (checkFixLangTypeMenu) ? ($('.el-menu > header.navbar').hasClass('sidebar') ? $.menuFixBtn.fixLangSet(fixbtnData['fixlangtypeNum'],false) : $.menuFixBtn.fixLangSet(fixbtnData['fixlangtypeNum'])) : '\
				<li class="siteLANG dropdown">\
					<a href="javascript:;" class="dropdown-toggle"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i> <span class="slang-active">' + slang_str + '</span>' + slang_arrow + '</a>\
					<ul class="dropdown-menu">\
						' + slang_list + '\
					</ul>\
				</li>\
				',
				mobile_content = (checkFixLangTypeMenu) ? $.menuFixBtn.fixLangSet(fixbtnData['fixlangtypeNum'],false,'',true) : ((check_fh) ? '\
								<li class="siteLANG dropdown">\
									<a href="javascript:;" class="dropdown-toggle" data-toggle="dropdown" data-target="#m-dropdown-wrap-lang"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a>\
									<div class="dropdown-menu-wrap" id="m-dropdown-wrap-lang">\
										<span class="dropdown-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Change Multilingual Site"></span></span>\
										<ul class="dropdown-menu">\
											' + slang_list + '\
										</ul>\
									</div>\
								</li>\
								':'\
								<div class="siteLANG micon dropdown">\
									<a href="javascript:;" class="dropdown-toggle" data-toggle="dropdown" data-target=".siteLANG-dmenu-wrap"><i class="cl-icon cl_icon_globe" aria-hidden="true"></i></a>\
								</div>\
								'),
				mobile_dropdown_menu = '\
				<div class="siteLANG-dmenu-wrap">\
					<!--<span class="dropdown-close"><span class="icon-bar"></span><span class="icon-bar"></span></span>-->\
					<ul class="dropdown-menu">\
						' + slang_list + '\
					</ul>\
				</div>\
			';

			if(pc_nav.find('.siteLANG').length > 0) {
				pc_nav.find('.siteLANG').replaceWith(content);
				if($('.el-menu > header.navbar').hasClass('sidebar')) {
					pc_nav.find('.fh-line').remove();
					pc_nav.parents('.menu-inner').after('<hr class="fh-line" />');
				} 
			} else {
				pc_nav.find('.siteLANG.cl-fixbtn').remove();
				if(checkFixLangTypeMenu && $('.el-menu > header.navbar').hasClass('sidebar')) {
					pc_nav.find('.fh-line').remove();
					$('.el-menu > header.navbar').find('.menu-inner').after(content);
					pc_nav.parents('.menu-inner').after('<hr class="fh-line" />');
				} else pc_nav.append(content);
			}
			if(pc_nav.find('.siteUM').css('display')=='none') {
				if(!checkFixOnSearch) {
					mobile_nav.parent().addClass('hide');
				} else {
					mobile_nav.parent().find('.login-content').css('pointer-events','none');
					mobile_nav.parent().find('.login-content').children().css('visibility','hidden');
				}
			}
		
			if(check_fh) {
				if(checkFixLangTypeMenu) {
					if(mobile_nav.find('.cl-fixbtn.siteLANG').length==0) {
						$('#mobile-nav').append(mobile_content);
						$('#mobile-nav').find('.cl-fixbtn.siteLANG.dropup .dropdown-backdrop').remove();
					}

					var mobile_color = mobile_nav.find('.siteSEARCH.cl-fixbtn svg').css('fill');
					
					$('#mobile-nav').find('.siteLANG.cl-fixbtn a').css({
						'color':mobile_color,
						'border-color':mobile_color
					})

					$('#mobile-nav').find('.siteLANG.cl-fixbtn a svg').css('fill',mobile_color);
				} else {
					if(mobile_nav.find('.siteLANG').length > 0) mobile_nav.find('.siteLANG').replaceWith(mobile_content);
					else mobile_nav.append(mobile_content);
				}
			} else {
				if(mobile_nav.find('div.siteLANG.micon').length>0) mobile_nav.find('div.siteLANG.micon').replaceWith(mobile_content);
				else mobile_nav.find('.navbar-toggle').before(mobile_content);

				if($('div.siteLANG-dmenu-wrap').length>0) $('div.siteLANG-dmenu-wrap').replaceWith(mobile_dropdown_menu);
				else if($('div.siteUM-dmenu-wrap').length>0) $('div.siteUM-dmenu-wrap').after(mobile_dropdown_menu);
				else $('#tpl-menu').parent().after(mobile_dropdown_menu);

				mobile_nav.find('div.siteLANG.micon').css({
					'color': $('.el-menu .navbar-toggle .icon-bar').css('background-color'),
					'right': '56px',
				});
			}
		}
	} /*slang end*/


	$.umember = {		
		init: function(um_used, um_lang, um_display, callback) {
			// console.log('umember init');
			
			if(typeof um_used != 'undefined' && um_used) {
				if(PAGE_MODE == 'c') SITEUM = um_used;
				else property.SITEUM = um_used;
			}

			if(typeof um_lang != 'undefined' && um_lang) {
				if(PAGE_MODE == 'c') SITEUMLANG = um_lang;
				else property.SITEUMLANG = um_lang;
			}

			if(typeof um_display != 'undefined' && um_display) {
				if(PAGE_MODE == 'c') SITEUMDISPLAY = um_display;
				else property.SITEUMDISPLAY = um_display;
			}

			var s_um = (PAGE_MODE == 'c') ? SITEUM : property.SITEUM,
				check_fh = ($('.el-menu header.navbar').hasClass('navbar-fheader')) ? true : false;

			if(s_um == 0 || (typeof s_um == 'string' && s_um == '0')) {
				if(check_fh) {
					$('#fixed-menu, #fixed-menu-sub').find('.siteUM').remove();
					$('#mobile-nav').find('.siteUM').remove();
					$('#mobile-nav').find('.mobilenav_top').addClass('hide');
				} else {
					$('#tpl-menu').find('.siteUM').remove();
					$('div.siteUM.micon').remove();
					$('div.siteUM-dmenu-wrap').remove();
				}
				if(typeof callback == 'function') { callback(); }
			} else {
				if(check_fh) $.umember.makeSiteFixedUM(callback);
				else $.umember.makeSiteUM(callback);
			}
		},
		setUM: function(onoff,callback) {
			// console.log('umember setUM');
			var check_fh = ($('.el-menu header.navbar').hasClass('navbar-fheader')) ? true : false;
			// menu ver2 : navbar-simple(mobile design)
			// menu ver3 : navbar-fheader(+shopping cart, mobile slide nav)

			if(onoff.match(/on/gi)) {
				if(check_fh) $.umember.makeSiteFixedUM(callback);
				else $.umember.makeSiteUM(callback);
			} else {
				if(check_fh) {
					$('#fixed-menu, #fixed-menu-sub').find('.siteUM').remove();
					$('#mobile-nav').find('.siteUM').remove();
				} else {
					$('#tpl-menu').find('.siteUM').remove();
					$('div.siteUM.micon').remove();
					$('div.siteUM-dmenu-wrap').remove();
				}

				if(typeof callback == 'function') {
					callback();
				}
			}
		},
		makeSiteFixedUM: function(callback) {
			// console.log('umember makeSiteFixedUM');
			var sid = (PAGE_MODE == 'c') ? SID : property.SID,
				s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				s_um = (PAGE_MODE == 'c') ? SITEUM : property.SITEUM,
				s_um_lang = (PAGE_MODE == 'c') ? SITEUMLANG : property.SITEUMLANG,
				s_um_display = (PAGE_MODE == 'c') ? SITEUMDISPLAY : property.SITEUMDISPLAY,
				s_service = (PAGE_MODE == 'c') ? SERVICE : property.SERVICE;

			if( s_validtype != 'BN' && s_validtype != 'SM' ||
				s_validtype == 'BN' && s_um == '-1'
			) {
				$.umember.setUM('off',callback);
				return false;
			}

			if(s_validtype == 'SM' && s_um_display == 'join') s_um_display = 'login';

			if(PAGE_MODE == 'c') {
				if(typeof callback == 'function') {
					callback();
				}
				return false;
			}

			var display = (s_um == 1) ? 'login' : s_um_display,
				caret = ($('.el-menu > header.navbar').hasClass('sidebar')) ? 'fa fa-caret-right fa-1' : 'fa fa-caret-down fa-1',
				str = (s_um == 1) ? $.lang[LANG]['manager.site-um.login'] : ((s_um_display) ? $.lang[s_um_lang]['manager.site-um.'+s_um_display] : '');
			
			// $.post('/umember/login/check', { sid : sid }, function(r) {
				var r = { member : property.UMEMBER };

				var check_login = (typeof r.member != 'undefined') ? r.member.check_login : false, 
					check_admin = (typeof r.member != 'undefined') ? r.member.check_adm : false, 
					check_uadmin = (typeof r.member != 'undefined') ? r.member.check_uadm : false,
					check_groot = (typeof r.member != 'undefined') ? r.member.check_groot : false,
					uadmin_type = (typeof r.member != 'undefined') ? r.member.uadmin_type : '',
					check_id_type = (typeof r.member != 'undefined') ? r.member.id_type : '',
 					login_id = (typeof r.member != 'undefined') ? r.member.id : '',
 					login_nick = (typeof r.member.nick != 'undefined') ? r.member.nick : login_id,
 					login_profile = (typeof r.member.profile != 'undefined') ? r.member.profile : '//storage.googleapis.com/i.addblock.net/defaultImg.png',
 					f_color = ($('.el-menu .navbar-fheader').hasClass('mobile-design-clear')) ? 'style="color:' + $('.el-menu ul.navbar-nav > li > a').css('color') + ';"' : '',
 					checkFixTypeMenu = (typeof $('.el-menu header.navbar').attr('data-fixtype') != 'undefined' && $('.el-menu header.navbar').attr('data-fixtype')) ? true : false,
 					fixtype_color = (checkFixTypeMenu) ? (($('.el-menu .navbar-fheader').hasClass('mobile-design-clear')) ? 'style="color:' + $('.el-menu ul.cl-fixed-menu > li > a').css('color') + ';"' : '') : f_color,
 					fixtype_menu_color = (checkFixTypeMenu) ? (($('.el-menu .navbar-fheader').hasClass('mobile-design-clear')) ? 'style="color:' + $('.el-menu #tpl-menu > li > a').css('color') + ';"' : '') : f_color,
 					checkFixOnSearch = (typeof $('.el-menu header.navbar').attr('data-fixon') != 'undefined' && $('.el-menu header.navbar').attr('data-fixon').indexOf('search')>-1) ? true : false;
					
				var hostAry = window.location.hostname.split('.'),
					isCoKr = hostAry[2] == 'co' && hostAry[3] == 'kr',
					checkDomain = (hostAry[1] != 'creatorlink' && hostAry[1] != 'addblock') ? true : false,
					checkPort = (location.port) ? ':'+location.port : '',
					host = (!checkDomain) ? (!isCoKr ? `${hostAry[1]}.${hostAry[2]}` : 'creatorlink.co.kr') : 'creatorlink.net',
					host_url = (s_service.indexOf('gabia') > -1) ? '//creatorlink-gabia.com' : '//'+host+checkPort,
					menu_url = {
						'dashboard': (check_uadmin) ? '/_admin/dashboard' : host_url + '/dashboard',
						'member'   : (check_uadmin) ? '/_admin/member' : host_url + '/manager/member',
					};

				var menu_dashboard_str = (check_admin || check_uadmin) ? '\
							<li><a href="' + menu_url['dashboard'] + '" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
							' : '',
					menu_member_str = (check_admin) ? '\
							<li><a href="' + host_url + '/manager/member/" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.manage'] + '</a></li>\
							' : '',
					menu_mygabia_str = (s_service.indexOf('gabia') > -1 && (check_admin || (check_uadmin && check_groot))) ? '\
							<li><a href="https://www.gabia.com/mygabia/service" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.mypage.gabia'] + '</a></li>\
							' : '',
					menu_mypage_str = (check_admin) ? '' : ((checkFixTypeMenu) ? '\
							<li><a class="mypost cl-umMenu" href="/_mypost">' + $.lang[LANG]['manager.site-um.mypage.post'] + '</a></li>\
							<li><a class="hand cl-umMenu myinfo-change" href="javascript:;" onclick="myinfoChangeBtn(this)" id="myinfo-change-btn" data-sid="'+sid+'">' + $.lang[LANG]['manager.site-um.mypage'] + '</a></li>\
							' : '<li><a class="mypage" href="javascript:;">' + $.lang[LANG]['manager.site-um.mypage'] + '</a></li>');

				if(checkDomain && check_admin) {
					menu_dashboard_str = '\
							<li><a class="dashboard cl-umMenu" href="javascript:;" target="_blank">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
							';
				}

				if(s_validtype == 'SM') {
					if(checkFixTypeMenu) {
						var propertySettings = (PAGE_MODE!='c' && typeof property.SETTINGS!='undefined') ? property.SETTINGS : {},
							smSettings = (PAGE_MODE!='c' && typeof property.SMSETTINGS!='undefined') ? property.SMSETTINGS : {},
							point_settings = (PAGE_MODE!='c' && typeof property.POINGSETTINGS!='undefined') ? property.POINGSETTINGS : {},
							point_user = (PAGE_MODE!='c' && typeof point_settings.point_use != 'undefined' && point_settings.point_use) ? point_settings.point_use : '',
							coupon_btn_str = (PAGE_MODE!='c' && typeof smSettings.coupon_use_yn != 'undefined' && smSettings.coupon_use_yn == 'Y') ? ('<li><a class="coupon cl-umMenu" href="/_coupon">' + $.lang[LANG]['manager.site-um.mypage.coupon'] + '</a></li>') : '',
							point_useStr = (PAGE_MODE!='c' && point_user && point_user=='Y' && LANG=='ko') ? '<li><a class="mypoint cl-umMenu" href="/_point">' + $.lang[LANG]['manager.site-um.mypage.point'] + '</a></li>' : '',
							wishlist_btn_str = (typeof propertySettings.product_wishlist_btn != 'undefined' && (propertySettings.product_wishlist_btn=='Y') && LANG=='ko') ? '<li><a class="mywishlist cl-umMenu" href="/_wishlist">' + $.lang[LANG]['manager.site-um.mypage.wishlistbtn'] + '</a></li>' : '';
						
						menu_mypage_str = (check_admin) ? '' : '\
								<li><a class="myorderlist cl-umMenu" href="/_mypage">' + $.lang[LANG]['manager.site-um.mypage.orderlist'] + '</a></li>' 
								+ wishlist_btn_str + coupon_btn_str + point_useStr + '\
								<li><a class="mypost cl-umMenu" href="/_mypost">' + $.lang[LANG]['manager.site-um.mypage.post'] + '</a></li>\
								<li><a class="hand myinfo-change cl-umMenu" href="javascript:;" onclick="myinfoChangeBtn(this)" id="myinfo-change-btn" data-sid="'+sid+'">' + $.lang[LANG]['manager.site-um.mypage.new'] + '</a></li>\
						';
					} else {
						menu_mypage_str = (check_admin) ? '' : '\
								<li><a class="mypage" href="javascript:;">' + $.lang[LANG]['manager.site-um.mypage.SM'] + '</a></li>\
						';
					}
				}

				if(login_id == 'naverpaytest') {
					menu_mypage_str = '';
				}

				var SLANG = (PAGE_MODE == 'c') ? SLANG : property.SLANG,
					lang_str = LANG;

				if((typeof SLANG != 'undefined' && typeof SLANG.select_code != 'undefined' && SLANG.select_code)
			                || (!$.isEmptyObject(SLANG) && SLANG.use_language == 'on' && SLANG.select_code)) {
			        lang_str = (SLANG['select_code'].toLowerCase()!='ko') ? 'en' : LANG;
			    } 
			  
				var login_url = (s_validtype == 'SM') ? '/_login' : 'javascript:;',	
					login_content_dropdown_class = (checkFixTypeMenu) ? 'dropdown-toggle' : '',
					login_content_dropdown = (checkFixTypeMenu) ? 'data-toggle="dropdown" data-target="#m-dropdown-wrap-um"' : '',
					login_svg = (checkFixTypeMenu) ? clSVG('arrow_next',16,16) : '',
					login_content = (!check_login) ? '<div class="login-content siteUM"><a href="javascript:;" class="' + display + '" ' + fixtype_color + '>' + $.lang[lang_str]['manager.site-um.mobile.'+s_um_display] + login_svg + '</a></div>' : '\
					<div class="login-content '+login_content_dropdown_class+'" '+login_content_dropdown+'>\
						<div class="login-profile">\
							<img src="' + login_profile + '" alt="" class="img-responsive" />\
						</div>\
						<div class="login-nick"  ' + fixtype_menu_color + '><span>' + login_nick + '</span> 님</div>\
					</div>',
					menu_str = menu_dashboard_str + menu_member_str + menu_mygabia_str + menu_mypage_str,
					pc_dropdown = (check_login) ? '\
					<ul class="dropdown-menu">\
							' + menu_str + '\
							<li><a class="logout cl-umMenu" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
						' : '',
					content = (!check_login) ? '\
					<li class="siteUM"><a href="javascript:;" class="' + display + '"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></li>' : '\
					<li class="siteUM dropdown">\
						<a href="javascript:;" class="dropdown-toggle"><i class="cl-icon cl_icon_profile_on02" aria-hidden="true"></i></a>\
						'+ pc_dropdown +'\
					</li>\
					',
					mobile_dropdown = (check_login) ? '\
					<div class="dropdown-menu-wrap" id="m-dropdown-wrap-um">\
						<span class="dropdown-close"><img src="//storage.googleapis.com/i.addblock.net/fa-close-modal-white.png" alt="Close Member Menu"></span></span>\
						<ul class="dropdown-menu">\
							' + menu_str + '\
							<li><a class="logout cl-umMenu" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
					</div>\
					' : '',
					mobile_content = (!check_login) ? '\
					<li class="siteUM"><a href="javascript:;" class="' + display + '"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></li>' : '\
					<li class="siteUM dropdown">\
						<a href="javascript:;" class="dropdown-toggle" data-toggle="dropdown" data-target="#m-dropdown-wrap-um"><i class="cl-icon cl_icon_profile_on02" aria-hidden="true"></i></a>\
						'+ mobile_dropdown +'\
					</li>\
					';

				// IE ERROR_promise__H.20210603
				// var successSiteUMLogin = new Promise(function(resolve, reject) {
				var successSiteUMLogin = function() {
					var deferred = $.Deferred();

					var pc_nav = $('.el-menu header.navbar #fixed-menu, .el-menu header.navbar #fixed-menu-sub'),
						mobile_nav = $('#mobile-nav #fixed-menu'),
						checkFixTypeMenu = (typeof $('.el-menu header.navbar').attr('data-fixtype') != 'undefined' && $('.el-menu header.navbar').attr('data-fixtype')) ? true : false;

					if(pc_nav.find('.siteUM').length > 0) {
						if(checkFixTypeMenu) {
							setLoginLogoutAttribute(check_login,pc_nav,display);
							if(check_login) pc_nav.find('.siteUM').find('.cl-logout').after(pc_dropdown);										
						} else pc_nav.find('.siteUM').replaceWith(content);
					} else {
						if(pc_nav.find('.siteSEARCH').length > 0) pc_nav.find('.siteSEARCH').after(content);
						else if(pc_nav.find('.siteCART').length > 0) pc_nav.find('.siteCART').before(content);
						else if(pc_nav.find('.siteLANG').length > 0) pc_nav.find('.siteLANG').before(content);
						else pc_nav.append(content);
					}

					if(mobile_nav.find('.siteUM').length > 0) {
						if(checkFixTypeMenu) {
							setLoginLogoutAttribute(check_login,mobile_nav,display);
							if(check_login) mobile_nav.prepend(mobile_dropdown);
						} else mobile_nav.find('.siteUM').replaceWith(mobile_content);
					} else {
						if(mobile_nav.find('.siteSEARCH').length > 0) mobile_nav.find('.siteSEARCH').after(mobile_content);
						else if(mobile_nav.find('.siteCART').length > 0) mobile_nav.find('.siteCART').before(mobile_content);
						else if(mobile_nav.find('.siteLANG').length > 0) mobile_nav.find('.siteLANG').before(mobile_content);
						else mobile_nav.append(mobile_content);
					}

					
					if(mobile_nav.closest('#mobile-nav').find('.login-content').length > 0) mobile_nav.closest('#mobile-nav').find('.login-content').replaceWith(login_content);
					else mobile_nav.before(login_content);

					if(pc_nav.find('.siteUM').css('display')=='none') {
						if(!checkFixOnSearch) {
							mobile_nav.parent().addClass('hide');
						} else {
							mobile_nav.parent().find('.login-content').css('pointer-events','none');
							mobile_nav.parent().find('.login-content').children().css('visibility','hidden');
						}
					}

					// var loginStr = (checkFixTypeMenu && !check_login) ? mobile_nav.find('.siteUM').removeClass('dropdown').find('.cl-login').clone() : '';

					// if(checkFixTypeMenu && (mobile_nav.closest('#mobile-nav').find('.login-content').length > 0) && !check_login) {
					// 	$('.mobilenav_top .login-content').html(loginStr);
					// } 

				// IE ERROR_promise__H.20210603
				// 	resolve();
				// });
					deferred.resolve();
					return deferred.promise();
				}


				// IE ERROR_promise__H.20210603
				// successSiteUMLogin.then(function(value) {
				successSiteUMLogin().then(function(value) {
					if(typeof callback == 'function') {
						callback();
					}
				});


			// },'json');


		},
		makeSiteUM: function(callback) {
			// console.log('umember makeSiteUM');
			var sid = (PAGE_MODE == 'c') ? SID : property.SID,
				s_validtype = (PAGE_MODE == 'c') ? VALIDTYPE : property.VALIDTYPE,
				s_um = (PAGE_MODE == 'c') ? SITEUM : property.SITEUM,
				s_um_lang = (PAGE_MODE == 'c') ? SITEUMLANG : property.SITEUMLANG,
				s_um_display = (PAGE_MODE == 'c') ? SITEUMDISPLAY : property.SITEUMDISPLAY,
				s_service = (PAGE_MODE == 'c') ? SERVICE : property.SERVICE;

			if( s_validtype != 'BN' && s_validtype != 'SM' ||
				s_validtype == 'BN' && s_um == '-1') {
				$.umember.setUM('off',callback);
				return false;
			}

			if(s_validtype == 'SM' && s_um_display == 'join') s_um_display = 'login';

			var display = (s_um == 1) ? 'login' : s_um_display,
				caret = ($('.el-menu > header.navbar').hasClass('sidebar')) ? 'fa fa-caret-right fa-1' : 'fa fa-caret-down fa-1',
				str = (s_um == 1) ? $.lang[LANG]['manager.site-um.login'] : ((s_um_display) ? $.lang[s_um_lang]['manager.site-um.'+s_um_display] : '');

			$.post('/umember/login/check', { sid : sid }, function(r) {
				var check_login = (typeof r.member != 'undefined') ? r.member.check_login : false, 
					check_admin = (typeof r.member != 'undefined') ? r.member.check_adm : false, 
					check_uadmin = (typeof r.member != 'undefined') ? r.member.check_uadm : false,
					uadmin_type = (typeof r.member != 'undefined') ? r.member.uadmin_type : '',
					check_id_type = (typeof r.member != 'undefined') ? r.member.id_type : '',
 					login_id = (typeof r.member != 'undefined') ? r.member.id : '',
 					login_nick = (typeof r.member.nick != 'undefined') ? r.member.nick : login_id;

                var hostAry = window.location.hostname.split('.'),
					isCoKr = hostAry[2] == 'co' && hostAry[3] == 'kr',
                    checkDomain = (hostAry[1] != 'creatorlink' && hostAry[1] != 'addblock') ? true : false,
                    checkPort = (location.port) ? ':'+location.port : '',
					host = (!checkDomain) ? (!isCoKr ? `${hostAry[1]}.${hostAry[2]}` : 'creatorlink.co.kr') : 'creatorlink.net',
                    host_url = (s_service.indexOf('gabia') > -1) ? '//creatorlink-gabia.com' : '//'+host+checkPort,
					menu_url = {
					'dashboard': (check_uadmin) ? '/_admin/dashboard' : host_url + '/dashboard',
					'member'   : (check_uadmin) ? '/_admin/member' : host_url + '/manager/member',
				};

				var menu_dashboard_str = (check_admin || check_uadmin) ? '\
							<li><a href="' + menu_url['dashboard'] + '" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
							' : '',
					menu_member_str = (check_admin) ? '\
							<li><a href="' + host_url + '/manager/member" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.manage'] + '</a></li>\
							' : '',
					menu_mygabia_str = (s_service.indexOf('gabia') > -1 && (check_admin || (check_uadmin && check_groot))) ? '\
							<li><a href="https://www.gabia.com/mygabia/service" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.mypage.gabia'] + '</a></li>\
							' : '',
					menu_mypage_str = (check_admin) ? '' : '\
							<li><a class="mypost cl-umMenu" href="/_mypost">' + $.lang[LANG]['manager.site-um.mypage.post'] + '</a></li>\
							<li><a class="hand myinfo-change cl-umMenu" onclick="myinfoChangeBtn(this)" id="myinfo-change-btn" data-sid="'+sid+'">' + $.lang[LANG]['manager.site-um.mypage'] + '</a></li>\
							';

				if(checkDomain && check_admin) {
					menu_dashboard_str = '\
							<li><a class="dashboard cl-umMenu" href="javascript:;" target="_blank">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
							';
				}

				if(s_validtype == 'SM') {
					var propertySettings = (PAGE_MODE!='c' && typeof property.SETTINGS!='undefined') ? property.SETTINGS : {},
						smSettings = (PAGE_MODE!='c' && typeof property.SMSETTINGS!='undefined') ? property.SMSETTINGS : {},
						point_settings = (PAGE_MODE!='c' && typeof property.POINGSETTINGS!='undefined') ? property.POINGSETTINGS : {},
						point_user = (PAGE_MODE!='c' && typeof point_settings.point_use != 'undefined' && point_settings.point_use) ? point_settings.point_use : '',
						coupon_btn_str = (PAGE_MODE!='c' && typeof smSettings.coupon_use_yn != 'undefined' && smSettings.coupon_use_yn=='Y') ? ('<li><a class="coupon cl-umMenu" href="/_coupon">' + $.lang[LANG]['manager.site-um.mypage.coupon'] + '</a></li>') : '';
						point_useStr = (PAGE_MODE!='c' && point_user && point_user=='Y') ? '<li><a class="mypoint cl-umMenu" href="/_point">' + $.lang[LANG]['manager.site-um.mypage.point'] + '</a></li>' : '',
						wishlist_btn_str = (typeof propertySettings.product_wishlist_btn != 'undefined' && (propertySettings.product_wishlist_btn=='Y')) ? '<li><a class="mywishlist cl-umMenu" href="/_wishlist">' + $.lang[LANG]['manager.site-um.mypage.wishlistbtn'] + '</a></li>' : '';
					
					menu_mypage_str = (check_admin) ? '' : '\
							<li><a class="myorderlist cl-umMenu" href="/_mypage">' + $.lang[LANG]['manager.site-um.mypage.orderlist'] + '</a></li>'
							+ wishlist_btn_str + coupon_btn_str + point_useStr + '\
							<li><a class="mypost cl-umMenu" href="/_mypost">' + $.lang[LANG]['manager.site-um.mypage.post'] + '</a></li>\
							<li><a class="hand myinfo-change cl-umMenu" href="javascript:;" onclick="myinfoChangeBtn(this)" id="myinfo-change-btn" data-sid="'+sid+'">' + $.lang[LANG]['manager.site-um.mypage'] + '</a></li>\
					';
				}

				var menu_str = menu_dashboard_str + menu_member_str + menu_mygabia_str + menu_mypage_str,
					content = (!check_login) ? '<li class="siteUM"><a class="' + display + '" href="javascript:;"><span class="glyphicon glyphicon-user"></span> ' + str + '</a></li>' : '\
					<li class="siteUM dropdown">\
						<a href="javascript:;" class="dropdown-toggle">' + login_nick + ' <i class="' + caret + '" aria-hidden="true"></i></a>\
						<ul class="dropdown-menu">\
							' + menu_str + '\
							<li><a class="logout" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
					</li>\
					',
					mobile_content = (!check_login) ? '<div class="siteUM micon"><a class="' + display + '" href="javascript:;"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a></div>' : '\
					<div class="siteUM micon dropdown">\
						<a href="javascript:;" class="dropdown-toggle" data-toggle="dropdown" data-target=".siteUM-dmenu-wrap"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a>\
					</div>\
					',
					mobile_dropdown_menu = '\
					<div class="siteUM-dmenu-wrap">\
						<!--<span class="dropdown-close"><span class="icon-bar"></span><span class="icon-bar"></span></span>-->\
						<ul class="dropdown-menu">\
							' + menu_str + '\
							<li><a class="logout" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
					</div>\
				';

				if(check_id_type == 'creatorlink' && !check_admin && login_id) { //creatorlink member
					var mypage_url = (s_service.indexOf('gabia') > -1) ? '//www.gabia.com/mygabia/service' : '//'+host_url+'/mypage',
						mypage_name = (s_service.indexOf('gabia') > -1) ? $.lang[LANG]['manager.site-um.mypage.gabia'] : $.lang[LANG]['manager.site-um.mypage'];

					content = '\
					<li class="siteUM dropdown">\
						<a href="javascript:;" class="dropdown-toggle">' + login_nick + ' <i class="' + caret + '" aria-hidden="true"></i></a>\
						<ul class="dropdown-menu">\
							<li><a href="' + host_url + '/dashboard" target="_blank" class="cl-umMenu">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
					';

					if(!check_uadmin) content +='\
							<li><a href="' + mypage_url + '" target="_blank" class="cl-umMenu">' + mypage_name + '</a></li>\
					';
					content += '\
							<li><a class="logout cl-umMenu" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
					</li>\
					';
					mobile_content = '\
					<div class="siteUM micon dropdown">\
						<a href="javascript:;" class="dropdown-toggle" data-target=".siteUM-dmenu-wrap"><i class="cl-icon cl_icon_profile" aria-hidden="true"></i></a>\
					</div>\
					';
					mobile_dropdown_menu = '\
					<div class="siteUM-dmenu-wrap">\
						<!--<span class="dropdown-close"><span class="icon-bar"></span><span class="icon-bar"></span></span>-->\
						<ul class="dropdown-menu">\
							<li><a href="' + host_url + '/dashboard" target="_blank">' + $.lang[LANG]['manager.site-um.dashboard'] + '</a></li>\
							<li><a href="' + mypage_url + '" target="_blank">' + $.lang[LANG]['manager.site-um.mypage'] + '</a></li>\
							<li><a class="logout" href="javascript:;">' + $.lang[LANG]['manager.site-um.logout'] + '</a></li>\
						</ul>\
					</div>\
					';
				} 


				// IE ERROR_promise__H.20210603
				// var successSiteUMLogin = new Promise(function(resolve, reject) {
				var successSiteUMLogin = function() {
					var deferred = $.Deferred();

					if($('#tpl-menu').find('.siteUM').length > 0) $('#tpl-menu').find('.siteUM').replaceWith(content);
					else {
						if($('#tpl-menu').find('.siteLANG').length > 0 ) $('#tpl-menu').find('.siteLANG').before(content);
						else $('#tpl-menu').append(content);
					}

					if($('div.siteUM.micon').length>0) $('div.siteUM.micon').replaceWith(mobile_content);
					else $('.el-menu .navbar-toggle').before(mobile_content);

					if($('div.siteUM-dmenu-wrap').length>0) $('div.siteUM-dmenu-wrap').replaceWith(mobile_dropdown_menu);
					else $('#tpl-menu').parent().after(mobile_dropdown_menu);

					var check_slang = (PAGE_MODE == 'c') ? SLANG : property.SLANG;
					$('.el-menu .navbar-header div.siteUM.micon').css({
						'color': $('.el-menu .navbar-toggle .icon-bar').css('background-color'),
						'right': ($.isEmptyObject(check_slang)) ? '56px' : '91px',
					});

				// IE ERROR_promise__H.20210603
				// 	resolve();
				// });
					deferred.resolve();
					return deferred.promise();
				}

				// IE ERROR_promise__H.20210603
				// successSiteUMLogin.then(function(value) {
				successSiteUMLogin().then(function(value) {
					if(typeof callback == 'function') {
						callback();
					}
				});
			},'json');

		},
		showMngModal: function(sid, content, id, backdrop, showcallback, showncallback, hiddencallback, callback, closecallback) {
			// console.log('umember showMngModal');
			var container = $(content),
				backdrop = (typeof backdrop == 'undefined') ? false : true;

			$('body').append(container);
			var newInstance = jQuery.extend(true, {}, container);
			var modalElement = newInstance.find('#' + id);

			modalElement.attr('data-sid',sid);

			if(backdrop) modalElement.modal({ backdrop : 'static'});
			else modalElement.modal();

			modalElement.on('show.bs.modal', function(e) {
				if(typeof showcallback == 'function') showcallback();
			});

			modalElement.on('shown.bs.modal', function(e) {
				var modal = document.querySelector('.modal');
				modal.style.position = 'absolute';
				setTimeout(function() {
					modal.style.position = 'fixed';
				},0);
				if(window.innerWidth <= 768) $.mobileToggleMenu.close();
				if(typeof showncallback == 'function') showncallback();
			});

			modalElement.on('hidden.bs.modal', function(e) {
				var flat_modal_id = $(this).attr('id');
				$('.editor-navbar').css('z-index','1040');
				var this_modal = $('#'+flat_modal_id).closest('.flat-modal');
				this_modal.next('.modal-backdrop').remove();
				this_modal.remove();

				if($('.modal-backdrop').length) {
					setTimeout(function() {
						$('body').addClass('modal-open');    
					},10);                
				}
				$('body').removeClass('no-fixed');

				if(typeof hiddencallback == "function") hiddencallback();
			});

			newInstance.find('.ok-button-dialog').bind('click', function () {
				if(typeof callback == 'function')
					callback();
			});

			newInstance.find('.close-button-dialog').bind('click', function () {
				if(typeof closecallback == 'function')
					closecallback();
			});

			return modalElement;
		},
		showJoinModal: function(sid,mode) {
			console.log('umember showJoinModal');
			mode = (typeof mode != 'undefined' && mode) ? '-' + mode : '';

			if($('#join-modal' + mode).length > 0) return false;
			if($('#login-modal').length > 0) $('#login-modal').delay(3000).modal('hide');

			$.post('/umember/get/type/join', { sid : sid, field : '*' }, function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}
				
				COLLECTION_REGEX = $.parseJSON(data['regExp']);

				var content = $.umember.makeJoinModalContent(sid,data,mode);
				$.umember.showMngModal(sid, content, 'join-modal' + mode, false,
										function() { $.umember.joinModalInit(mode); }, 
										function() { $.umember.joinModalKeyFunc(mode); }, '', '', '');
				
			}, 'json');
		},
		makeJoinCollectionsTypeVal: function(oval_i,oval_type,oval_v,org_field,optional_class,check_page,val) {
			var str = '';

			check_page = (typeof check_page != 'undefined' && check_page) ? check_page : '';
			val = (typeof val != 'undefined' && val) ? val : '';
	
			switch (oval_type) {
				case 'memo':
					str += '\
						<textarea class="cl-s-form-control" name="'+org_field+'" cols="120" rows="10" id="cl-etc-input-val-memo">'+oval_v+'</textarea>\
					';
					break;
				case 'radio':
					var oval_checked = ((check_page=='mypage') && (oval_v==val)) ? 'checked' : '';
					str += '\
						<div class="newcheckbox">\
							<label>\
								<div class="newcheckboxSvgRadio">\
									<input type="radio" class="cl-common-form-radio-hide cl-etc-input-val cl-s-form-control" name="'+org_field+'" value="'+oval_v+'" '+oval_checked+'>\
									<svg viewBox="0 0 18 18" width="18" height="18">\
										<path d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"/>\
									</svg>\
									<svg class="active" viewBox="0 0 18 18" width="18" height="18">\
										<path d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"/>\
										<circle cx="9" cy="9" r="6"/>\
									</svg>\
								</div>\
								<span>'+oval_v+'</span>\
							</label>\
						</div>\
					';
					
					break;				
					
				case 'check':
					var oval_checked = ((check_page=='mypage') && (oval_v==val)) ? 'checked' : '';
						if(check_page=='mypage' && (val.indexOf('`') > -1)) {
							if(val.indexOf(oval_v) > -1) {
								oval_checked = 'checked';
							}
						}
						str += '\
						<div class="newcheckbox">\
							<label>\
								<div class="newcheckboxSvg">\
									<input type="checkbox" class="cl-common-form-radio-hide cl-etc-input-val cl-s-form-control" id="" name="'+org_field+'" value="'+oval_v+'" '+oval_checked+'>\
									<svg viewBox="0 0 16 16" width="16" height="16">\
										<path class="st6" d="M3 0h10c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H3c-1.66 0-3-1.34-3-3V3C0 1.34 1.34 0 3 0z"></path>\
										<path class="st19" d="M13 1c1.1 0 2 0.9 2 2v10c0 1.1-0.9 2-2 2H3c-1.1 0-2-0.9-2-2V3c0-1.1 0.9-2 2-2H13M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0L13 0z"></path>\
									</svg>\
									<svg class="active" viewBox="0 0 16 16" width="16" height="16">\
										<rect x="2" y="2" class="st6" width="12" height="12"></rect>\
										<path class="st19" d="M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0zM13.03 6.03l-5.5 5.5C7.38 11.68 7.19 11.75 7 11.75s-0.38-0.07-0.53-0.22l-3.5-3.5c-0.29-0.29-0.29-0.77 0-1.06s0.77-0.29 1.06 0L7 9.94l4.97-4.97c0.29-0.29 0.77-0.29 1.06 0S13.32 5.74 13.03 6.03z"></path>\
									</svg>\
								</div>\
								<span>'+oval_v+'</span>\
							</label>\
						</div>\
						';
					
					break;

				case 'select':
					var selected = ((check_page=='mypage') && (oval_v==val)) ? 'selected' : '';
					str += '\
						<option value="'+oval_v+'" '+selected+'>'+oval_v+'</option>\
					';
					
					break;

				case 'fupload':
					str += $.umember.fileHtmlRender(org_field, {
						val : val,
						type : "type1",
					})
					break;

				default:
					break;
			}
				if(org_field=='etc7') {
				console.log(oval_v);
				}
			return str;
						
		},
		makeJoinConditionsStr: function(sid,data,key,mode) {
			// console.log('umember makeJoinConditionsStr');
			switch(key) {
				case 'captcha' :
					return `
								<div class="kcaptcha-wrap clearfix ${(data['captcha'] == '1') ? '' : 'hide'}">
									<div class="col-xs-4 col-sm-4 col-md-4 no-padding kcaptcha-box">
										<p id="write_option"><img src="" id="kcaptcha" alt=""/></p>
									</div>
									<div class="col-xs-8 col-sm-8 col-md-8 text-left kcaptcha-key-wrap">
										<input type="text" id="wr_key" name="wr_key" class="col-xs-12 col-sm-12 col-md-12 ed" placeholder="${$.lang[LANG]['manager.join.cl.captcha-msg']}" />
										<a class="kcaptcha-change hand small">${$.lang[LANG]['manager.join.cl.captcha-change']}</a>
									</div>
								</div>
					`;
					break;

				case 'collections':
					var collections_html = '';
					$.each(data['collections'], function(field,o) {
						if(field == 'email') return;
						if(o['used']) {
							var org_field = (field == 'addr') ? field + '1' : field,
								optional = o['optional'],
								name = (o['name']) ? o['name'] : $.lang[LANG]['manager.list.info.'+org_field],
								optional_class = (optional) ? 'optional' : '',
								key_func = '',
								add_input = '',
								jcollection_val_str = '',
								fupload_label = '',
 								etc_val_type = ['memo','radio','check','select','fupload'];

							if(field == 'birth') {
								name = $.lang[LANG]['siteum.mypage.Birth'];
								key_func = 'onkeyup="auto_date_format(event, this)" onkeypress="auto_date_format(event, this)"';
								key_func = 'onkeydown="auto_date_format(event, this)"';
							}
						
							var star = (optional) ? '<span class="input-star">*</span>' : '';
							if(field.indexOf('etc')>-1 && etc_val_type.includes(o['type'])) {
								var o_val = o['val'],
									o_val_arr = ((o_val.indexOf('`') > -1) && (o['type']=='radio' || o['type']=='check' || o['type']=='select'|| o['type']=='fupload')) ? o_val.split('`') : [o_val],
									description_class = (o['description_used']=='true' && (o['type']=='memo')) ? 'use_descr' : '';

								add_input = '\
								<div class="cl-s-join-collections-etcwrap cl-s-form-wrap '+(o['type']=='fupload' ? 'nodata' : '') +' '+ optional_class + '" data-jcoltype="'+o['type']+'">';
								add_input += '\
									<div class="cl-s-etc">\
										<span class="cl-s-etc-name">'+ name + star +'</span>\
										';
								add_input += (o['description_used']=='true') ? '<span class="cl-s-etc-description">'+ o['description'] +'</span>' : '';
								add_input += '\
									</div>\
									';

								add_input += '\
									<div class="cl-s-etc-val '+description_class+'">\
								';

								if(o['type']=='select') {
									add_input += '\
									<div class="cl-s-form-group cl-s-form-group-select">\
										<select class="cl-s-form-control" name="'+org_field+'" id="input-' + org_field + '" required="required">\
											<option value="">'+$.lang[LANG]['manager.list.info.gender.select']+'</option>\
									';
								} 
								if(o_val_arr.length > 0) {
									$.each(o_val_arr, function(oval_i,oval_v){
										jcollection_val_str += $.umember.makeJoinCollectionsTypeVal(oval_i,o['type'],oval_v,org_field,optional_class);
									});
								} 
								
								if(o['type']=='select') {
									jcollection_val_str += '\
										</select>\
										<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
									</div>\
									';
								}
								jcollection_val_str += '</div></div>';
								
							} else {
								add_input = '\
											<div class="cl-s-form-wrap ' + optional_class + '">\
												<div class="cl-s-form-group">\
													<input type="text" class="cl-s-form-control" name="'+org_field+'" id="input-' + org_field + '" required="required" value="" ' + (field == 'name' ? 'maxlength="10" ' : '') + key_func + '>\
													<label for="input" class="cl-s-control-label">' + name + star + '</label>\
												</div>\
											</div>\
									';
								
								if(field == 'addr') {
									var addr_modal = (mode.indexOf('shopping') > -1 || o['addrsearch']) ? 'readonly onfocus="addrSearchModal(\'input\')" ' : '';
									add_input = '\
											<div class="cl-s-form-wrap ' + optional_class + '">\
												<div class="cl-s-form-group">\
													<input type="hidden" class="cl-s-form-control" name="postcode" id="input-postcode" value="">\
													<input type="text" class="cl-s-form-control" name="'+org_field+'" id="input-' + org_field + '" required="required" value="" ' + addr_modal + '>\
													<label for="input" class="cl-s-control-label">' + $.lang[LANG]['manager.list.info.addr1'] + star + '</label>\
												</div>\
											</div>\
											<div class="cl-s-form-wrap">\
												<div class="cl-s-form-group">\
													<input type="text" class="cl-s-form-control" name="addr2" id="input-addr2" required="required" value="">\
													<label for="input" class="cl-s-control-label">' + $.lang[LANG]['manager.list.info.addr2'] + '</label>\
												</div>\
											</div>\
									';
								}

								if(field == 'gender') {
									add_input = '\
											<div class="cl-s-form-wrap ' + optional_class + '">\
												<div class="cl-s-form-group">\
													<select class="cl-s-form-control" name="'+org_field+'" id="input-' + org_field + '" required="required">\
														<option value="">'+$.lang[LANG]['manager.list.info.gender.select']+'</option>\
														<option value="01">'+$.lang[LANG]['manager.list.info.gender.01']+'</option>\
														<option value="02">'+$.lang[LANG]['manager.list.info.gender.02']+'</option>\
													</select>\
													<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
													<label for="input" class="cl-s-control-label">' + $.lang[LANG]['manager.list.info.gender'] + star + '</label>\
												</div>\
											</div>\
									';
								}

								//if(mode == 'shopping_social' && !optional) add_input = '';
								if(mode == 'shopping_social' && !o['used']) add_input = '';


								if(mode.indexOf('cert') > -1) {
									switch (field) {
										case 'name':
										case 'gender':
										case 'birth':
										case 'tel':
											add_input = '<input id="input-' + org_field + '" type="hidden" name="' + org_field + '" value="">';
											break;
									}
								}
							}

							collections_html += add_input + jcollection_val_str;

						}
					});
					return collections_html;
					break;

				default:
					return data[key];
					break;
			}

		},
		makeJoinModalContent: function(sid,data,mode) {
			// console.log('umember makeJoinModalContent');
			if(PAGE_MODE == 's') { // 게시사이트 다국어 회원가입 페이지 한글과 섞여나오는 부분 방지
				if(property.SLANG.select_code == undefined) {
					LANG = 'ko';
				} else {
					if(property.SLANG.select_code == 'ko') LANG = 'ko';
					else LANG = 'en';
				}
			}
			var collections = $.umember.makeJoinConditionsStr(sid,data,'collections',mode),
				captcha = $.umember.makeJoinConditionsStr(sid,data,'captcha',mode),
				privacy_type = (LANG == 'ko') ? 'privacy-join' : 'privacy',
				approval = (typeof data.approval != 'undefined' && data.approval) ? data.approval : 'hand',
				mode2 = data.mode2;

			var sns_input = (mode == 'shopping_social' || (mode == 'shopping_cert' && mode2 == 'shopping_sns')) ? 'readonly="true"' : '',
				content = '\
					<div class="cl-s-form-wrap optional">\
						<div class="cl-s-form-group">\
							<input type="text" class="cl-s-form-control" name="email" id="input-email" required="required" value="" '+sns_input+'>\
							<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.login.email'] + '<span class="input-star">*</span></label>\
						</div>\
					</div>\
			';

			if(mode == 'shopping_social' || (mode == 'shopping_cert' && mode2 == 'shopping_sns')) {
				content += collections;
				var register_form_arr = {
					'content' : content
				}
			} else {
				content += '\
						<div class="cl-s-form-wrap optional">\
							<div class="cl-s-form-group">\
								<input type="password" class="cl-s-form-control" name="password" id="input-password" required="required" value="">\
								<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.login.password'] + '<span class="input-star">*</span></label>\
							</div>\
						</div>\
						<div class="cl-s-form-wrap optional">\
							<div class="cl-s-form-group">\
								<input type="password" class="cl-s-form-control" name="password_checked" id="input-password-checked" required="required" value="">\
								<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.login.password-check'] + '<span class="input-star">*</span></label>\
							</div>\
						</div>\
						<div class="cl-s-form-description">' + $.lang[LANG]['siteum.login.password.description'] + '</div>\
						' + collections + '\
				';
				var register_form_arr = {
					'content' : content,
					'captcha' : captcha
				}
			}
			return register_form_arr;
		},
		joinModalInit: function(mode) {
			// console.log('umember joinModalInit');
			mode = (mode) ? '-' + mode : '';
			var joinModal = $('#join-modal' + mode);

			joinModal.find('.form-group').each(function() {
				$(this).removeClass('focus');
				$(this).find('.error').remove();
				$(this).find('input.form-control').val('');
				$(this).find('#join-textarea').html('');
			});
			
			joinModal.find('#wr_key').val('');
		},
		joinModalKeyFunc: function(mode) {
			// console.log('umember joinModalKeyFunc');
			mode = (mode) ? '-' + mode : '';
			var joinModal = $('#join-modal' + mode);

			if(!joinModal.find('.kcaptcha-wrap').hasClass('hide')) {
				load_kcaptcha();
				joinModal.find('#wr_key').live({
					keyup: function() {
						if($(this).val().trim().length > 0) { $(this).next('.error').remove(); }
					}
				});
			}

			joinModal.find('input.form-control').live({
				focus: function() {
					$(this).closest('.form-group').addClass('focus').siblings().removeClass('focus');
				}, 
				blur: function() {
					$(this).closest('.form-group').removeClass('focus');
				},
				keydown: function(key) {
					if(key.keyCode == 13) $('#uJoin').click();
				},
				keyup: function() {
					var groupEl = $(this).closest('.form-group'),
						errorEL = $(this).next().next('.error'),
						field = $(this).attr('id').trim().replace(/input-/,''),
						reg_has = (typeof COLLECTION_REGEX[field] != 'undefined' && COLLECTION_REGEX[field]) ? true : false,
						reg_pattern = (reg_has) ? COLLECTION_REGEX[field]['pattern_j'] : '',
						reg_ex = (reg_has) ? COLLECTION_REGEX[field]['ex'] : '';

					if(field=='password' || field == 'password-checked') {
						var pwEl = joinModal.find('#input-password'),
							pw2El = joinModal.find('#input-password-checked'),
							error_str = $.lang[LANG]['siteum.regexp.pw.invalid'];

						if(pwEl.val() == pw2El.val()) { 
							pw2El.next().next('.error').remove();
						} else {
							if(pw2El.val().length > 0) {
								if(pw2El.next().next('.error').length > 0) pw2El.next().next('.error').removeClass('empty').text(error_str);
								else pw2El.closest('.form-group').append('<span class="error">'+ error_str + '</span>');
							}
						}	
					}

					if(reg_has && errorEL.length > 0) { 

						var reg = new RegExp(reg_pattern);
						if(reg.test($(this).val())) errorEL.remove();
						else {
							if(errorEL.hasClass('empty')) errorEL.removeClass('empty').text(reg_ex);
						}

					}

				}
			});
		},
		showLoginModal: function(sid) {
			// console.log('umember showLoginModal');
			if($('#join-modal').length > 0 ) $('#join-modal').delay(3000).modal('hide');
			if($('#forgotpw-modal').length > 0 ) $('#forgotpw-modal').delay(3000).modal('hide');

			var content = $.umember.makeLoginModalContent();
			$.umember.showMngModal(sid, content, 'login-modal', false,
									function() { $.umember.LoginModalInit(); }, 
									function() { $.umember.loginModalKeyFunc(); }, '', '', '');
		},
		makeLoginModalContent: function() {
			// console.log('umember makeLoginModalContent');
			var s_um = (PAGE_MODE == 'c') ? SITEUM : property.SITEUM,
				join_btn = (s_um == 1) ? '' : '<div class="btn-join siteUM"><span class="join hand">' + $.lang[LANG]['manager.site-um.join.3'] + '</span></div>',
				privacy_type = (LANG == 'ko') ? 'privacy-join' : 'privacy';
	
			var loginModal_html = '\
				<div class="flat-modal mng-login-modal mng-siteUM-modal">\
					<div class="modal modal-default fade" id="login-modal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel" aria-hidden="true">\
						<div class="modal-dialog" role="document">\
							<div class="modal-content">\
								<div class="modal-header">\
									<button type="button" class="close" data-dismiss="modal" aria-label="Close">\
										<span aria-hidden="true"><img src="https://storage.googleapis.com/i.addblock.net/fa-close-siteUM-modal.png" alt="close"></span>\
									</button>\
									<h5 class="modal-title" id="exampleModalLabel">' + $.lang[LANG]['header.login'] + '</h5>\
								</div>\
								<div class="modal-body">\
									<span class="form-group optional initial">\
										<input class="form-control" type="text" id="input-id" placeholder="' + $.lang[LANG]['siteum.login.id'] + '"/>\
										<label for="input-id">\
											<i class="fa fa-asterisk"></i>\
											<span>id</span>\
										</label>\
									</span>\
									<span class="form-group optional initial">\
										<input class="form-control" type="password" id="input-password" placeholder="' + $.lang[LANG]['siteum.login.password'] + '"/>\
										<label for="input-password">\
											<i class="fa fa-asterisk"></i>\
											<span>password</span>\
										</label>\
									</span>\
								</div>\
								<div class="modal-footer">\
									<button type="button" class="btn btn-primary" id="uLogin">' + $.lang[LANG]['manager.site-um.login'] + '</button>\
									' + join_btn + '\
									<p class="modal-change-wrap siteUM"><span class="forgot-pw hand">' + $.lang[LANG]['siteum.forgot.id-pw'] + '</span></p>\
								</div>\
							</div>\
						</div>\
					</div>\
				</div>\
				';


			return loginModal_html;
		},
		loginModalInit: function(mode) {
			mode = (mode) ? '-' + mode : '';
			var loginModal = $('#login-modal'+mode);

			loginModal.find('.form-group').each(function() {
				$(this).removeClass('focus');
				$(this).find('.error').remove();
				$(this).find('input.form-control').val('');
			});
		},
		loginModalKeyFunc: function(mode) {
			mode = (mode) ? '-' + mode : '';
			var loginModal = $('#login-modal'+mode);

			loginModal.find('input.form-control').live({
				focus:   function(e) { $(this).closest('.form-group').addClass('focus').siblings().removeClass('focus'); }, 
				blur: 	 function(e) { $(this).closest('.form-group').removeClass('focus'); },
				keydown: function(e) { 
					if($('.dsgn-body').hasClass('mobile-nav-active')) $('.el-menu header.navbar-fheader .navbar-toggle').click();
					if(e.keyCode == 13) $('#uLogin').click(); 
				},
				keyup: function(e) {
					var groupEl = $(this).closest('.form-group'),
						errorEL = $(this).next().next('.error');
					if($(this).val().length > 0) errorEL.remove();
				}
			});
		},
		showForgotIDModal: function(sid) {
			if($('#forgotpw-modal').length > 0 ) $('#forgotpw-modal').delay(3000).modal('hide');

			var content = $.umember.makeForgotIDModalContent();
			$.umember.showMngModal(sid, content, 'forgotid-modal', false, function() {
					$('#forgotid-modal').find('.error').remove();
					$('#forgotid-modal').find('input.form-control').val('');
					$('#forgotid-modal .modal-body').children().removeAttr('style');
					$('#forgotid-modal .modal-footer').children('button').removeAttr('style');
					$('#forgotid-modal').find('.forgot-id-result').text('');
				}, function() {
					$('#forgotid-modal').find('input.form-control').live({
						keydown: function(key) { if(key.keyCode == 13) $('#uForgotID').click(); },
						keyup: function() {
							$('#forgotid-modal .modal-body').children().removeAttr('style');
							$('#forgotid-modal .modal-footer').children('button').removeAttr('style');
							$('#forgotid-modal').find('.forgot-id-result').text('');
							var regexp = /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
								errorEL = $(this).closest('.form-group').find('.error');

							if(!regexp.test($(this).val())) errorEL.text($.lang[LANG]['siteum.regexp.check.email']);
							else errorEL.remove();
						}
					});
				}, '', '', '');
		},
		makeForgotIDModalContent: function() {
			var forgotIDModal_html = '\
				<div class="flat-modal mng-forgotid-modal mng-siteUM-modal">\
					<div class="modal modal-default fade" id="forgotid-modal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel" aria-hidden="true">\
						<div class="modal-dialog" role="document">\
							<div class="modal-content">\
								<div class="modal-header">\
									<button type="button" class="close" data-dismiss="modal" aria-label="Close">\
										<span aria-hidden="true"><img src="https://storage.googleapis.com/i.addblock.net/fa-close-siteUM-modal.png" alt="close"></span>\
									</button>\
									<h5 class="modal-title" id="exampleModalLabel">' + $.lang[LANG]['siteum.forgot.id.link'] + '</h5>\
								</div>\
								<div class="modal-body">\
									<div>' + $.lang[LANG]['siteum.forgot.id.description'] + '</div>\
									<span class="form-group">\
										<input class="form-control" type="text" id="input-email" placeholder="' + $.lang[LANG]['siteum.forgot.pw.input-email'] + '"/>\
									</span>\
									<div class="forgot-id-result"></div>\
								</div>\
								<div class="modal-footer">\
									<button type="button" class="btn btn-primary" id="uForgotID">' + $.lang[LANG]['siteum.forgot.id.btn'] + '</button>\
									<p class="modal-change-wrap siteUM"> <span class="forgot-pw hand">' + $.lang[LANG]['siteum.forgot.pw.link'] + '</span></p>\
									<p class="modal-change-wrap siteUM"> <span class="login hand">' + $.lang[LANG]['manager.site-um.login'] + '</span></p>\
								</div>\
							</div>\
						</div>\
					</div>\
				</div>\
			';

			return forgotIDModal_html;
		},
		showForgotPWModal: function(sid) {
			if($('#login-modal').length > 0 ) $('#login-modal').delay(3000).modal('hide');
			if($('#forgotid-modal').length > 0 ) $('#forgotid-modal').delay(3000).modal('hide');

			var content = $.umember.makeForgotPWModalContent();
			$.umember.showMngModal(sid, content, 'forgotpw-modal', false, function() {
					$('#forgotpw-modal').find('.focus').removeClass('focus');
					$('#forgotpw-modal').find('.error').remove();
					$('#forgotpw-modal').find('input.form-control').val('');
				}, function() {
					$('#forgotpw-modal').find('input.form-control').live({
						foucs: function() { $(this).closest('.form-group').addClass('focus').siblings().removeClass('focus'); },
						blur: function() { $(this).closest('.form-group').removeClass('focus'); },
						keydown: function(key) { if(key.keyCode == 13) $('#uForgotPW').click(); },
						keyup: function() { 
							var regexp = /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
								field = $(this).attr('id').trim().replace(/input-/,''),
								errorEL = $(this).closest('.form-group').find('.error');

							if(field == 'email' && !regexp.test($(this).val())) errorEL.text($.lang[LANG]['siteum.regexp.check.email']);
							else errorEL.remove();
						}
					});
				}, '', '', '');
		},
		makeForgotPWModalContent: function() {
			var forgotPWModal_html = '\
				<div class="flat-modal mng-forgotpw-modal mng-siteUM-modal">\
					<div class="modal modal-default fade" id="forgotpw-modal" tabindex="-1" role="dialog" aria-labelledby="exampleModalLabel" aria-hidden="true">\
						<div class="modal-dialog" role="document">\
							<div class="modal-content">\
								<div class="modal-header">\
									<button type="button" class="close" data-dismiss="modal" aria-label="Close">\
										<span aria-hidden="true"><img src="https://storage.googleapis.com/i.addblock.net/fa-close-siteUM-modal.png" alt="close"></span>\
									</button>\
									<h5 class="modal-title" id="exampleModalLabel">' + $.lang[LANG]['siteum.forgot.pw.title'] + '</h5>\
								</div>\
								<div class="modal-body">\
									<div>' + $.lang[LANG]['siteum.forgot.pw.description'] + '</div>\
									<span class="form-group">\
										<input class="form-control" type="text" id="input-id" placeholder="' + $.lang[LANG]['manager.list.info.id'] + '"/>\
									</span>\
									<span class="form-group">\
										<input class="form-control" type="text" id="input-email" placeholder="' + $.lang[LANG]['siteum.forgot.pw.input-email'] + '"/>\
									</span>\
								</div>\
								<div class="modal-footer">\
									<button type="button" class="btn btn-primary" id="uForgotPW">' + $.lang[LANG]['siteum.forgot.pw.btn'] + '</button>\
									<p class="modal-change-wrap siteUM"> <span class="forgot-id hand">' + $.lang[LANG]['siteum.forgot.id.link'] + '</span></p>\
									<p class="modal-change-wrap siteUM"> <span class="login hand">' + $.lang[LANG]['manager.site-um.login'] + '</span></p>\
								</div>\
							</div>\
						</div>\
					</div>\
				</div>\
			';

			return forgotPWModal_html;
		},
		showMypageModal: function(sid) {
			if($('.mng-siteUM-modal').length > 0 ) $('.mng-siteUM-modal').children().first().modal('hide');

			$.getJSON('/umember/get/type/mypage', function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}
				// COLLECTION_REGEX = $.parseJSON(data['regExp']);
				COLLECTION_REGEX = data['regExp'];

				var content = $.umember.makeMypageContent(sid,data,'');
				$('body').find('.dsgn-body').append('<link rel="stylesheet" href="/css/manager.css" type="text/css" class="manager_css">');
				$.umember.showMngModal(sid, content, 'mypage-modal', false,
										function() { }, 
										function() { }, 
										function() { $('body .dsgn-body').find('link.manager_css').remove(); }, '', '');
			});
		},
		
		makeMypageConditionsStr: function(sid,data,mode,cert) {
			if(typeof cert === 'undefined' || !cert) cert = 'N';

			var collections = '',
				make_pass = ['sid', 'no', 'id', 'image', 'regExp', 'cert', 'cert_date', 'cert_adult', 'cert_adult_date', 'sm_addr', 'shopgrade_name', 'coupon_cnt', 'my_point', 'acc_amount', 'acc_count', 'to_next_amount', 'to_next_count', 'next_grade', 'grade_notice_type', 'period_label', 'period_guide_label', 'next_apply_label', 'renewal_label'];
				
			$.each(data, function(field,o) {
				if (field != 'um_sns_key') {
					if($.inArray(field,make_pass) == -1) {
						var name = (o['name']) ? o['name'] : $.lang[LANG]['manager.list.info.'+field],
							optional = (o['optional']) ? o['optional'] : false,
							optional_class = (optional) ? 'optional' : '',
							prev_val = (field == 'email' || field == 'nick') ? 'data-prev="' + o['value'] + '"' : '',
							etc_val_type = ['memo','radio','check','select','fupload'],
							cl_val_str = '',
							add_input = '',
							jcollection_val_str = '';
							 // 간결하게 삼항 연산자로 리팩토링
							 
							 var filecount_data = o['type'] === 'fupload' && o['value'] ? 'isdata' : o['type'] === 'fupload' ? 'nodata' : '';

						var star = (optional) ? '<span class="input-star">*</span>' : '';
				
						if(field.indexOf('etc')>-1 && etc_val_type.includes(o['type'])) {
							var o_val = o['value'],
								o_val_arr = ((o['jcol_val'].indexOf('`') > -1) && (o['type']=='radio' || o['type']=='check' || o['type']=='select')) ? o['jcol_val'].split('`') : [o_val],
								description_class = (o['description_used']=='true' && (o['type']=='memo')) ? 'use_descr' : '';

							add_input = '\
							<div class="cl-s-join-collections-etcwrap cl-s-form-wrap '+filecount_data+' '+ optional_class + '" data-jcoltype="'+o['type']+'">';
									
							var text_class = (o_val && (o['type']=='memo')) ? 'textarea-active' : '';
							add_input += '\
								<div class="cl-s-etc '+text_class+'">\
									<span class="cl-s-etc-name">'+ name + star +'</span>\
									';
							add_input += (o['description_used']=='true') ? '<span class="cl-s-etc-description">'+ o['description'] +'</span>' : '';
							add_input += '\
								</div>\
								';

							add_input += '\
								<div class="cl-s-etc-val '+description_class+'">\
							';

							if(o['type']=='select') {
								add_input += '\
								<div class="cl-s-form-group cl-s-form-group-select">\
									<select class="cl-s-form-control" name="'+field+'" id="input-' + field + '" required="required">\
										<option value="">'+$.lang[LANG]['manager.list.info.gender.select']+'</option>\
								';
							} 

							if(o_val_arr.length > 0) {
								$.each(o_val_arr, function(oval_i,oval_v){			
									jcollection_val_str += $.umember.makeJoinCollectionsTypeVal(oval_i,o['type'],oval_v,field,optional_class,'mypage',o_val);
								});
							} 

							if(o['type']=='select') {
								jcollection_val_str += '\
									</select>\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
								</div>\
								';
							}
							jcollection_val_str += '</div></div>';
							
						} else {
							add_input += '\
							<div class="cl-s-form-wrap ' + optional_class + '">\
								<div class="cl-s-form-group">\
									<input type="text" class="cl-s-form-control" name="'+field+'" id="input-' + field + '" required="required" value="' + o['value'] + '" ' + (field == 'name' ? 'maxlength="10" ' : '') + prev_val + '>\
									<label for="input" class="cl-s-control-label">' + name + star + '</label>\
								</div>\
							</div>\
						';
						
						}
						if(field == 'birth') {
							var birth = (o['name']) ? o['name'] : $.lang[LANG]['manager.list.info.'+field];

							add_input = '\
								<div class="cl-s-form-wrap ' + optional_class + '">\
									<div class="cl-s-form-group">\
										<input type="text" class="cl-s-form-control cl-s-form-birth" name="'+field+'" id="input-' + field + '" required="required" value="' + o['value'] + '" onkeyup="auto_date_format(event, this)" onkeypress="auto_date_format(event, this)">\
										<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.mypage.Birth'] + star + ' </label>\
									</div>\
								</div>\
							';
						} else if(field == 'addr') {
							
							
							if(  mode && mode === 'business'){
								var o_postcode = (o['value'][0]) ? o['value'][0].trim() : '',
									o_addr1 = (o['value'][1]) ? o['value'][1].trim() : '',
									o_addr2 = (o['value'][2]) ? o['value'][2].trim() : '',
									addr_has_clas = (o_postcode || o_addr1) ? 'has-value' : '',
									addr_modal = (mode == 'shopping' || o['addrsearch']) ? 'readonly onfocus="addrSearchModal(\'input\')" ' : '';

								add_input = '\
										<div class="cl-s-form-wrap ' + optional_class + '">\
											<div class="cl-s-form-group">\
												<input type="hidden" class="cl-s-form-control" name="postcode" id="input-postcode" value="' + o_postcode + '">\
												<input type="text" class="cl-s-form-control '+addr_has_clas+'" name="addr1" id="input-addr1" required="required" value="' + o_addr1 + '" ' + addr_modal + '>\
												<label for="input" class="cl-s-control-label">' + name + star + '</label>\
											</div>\
										</div>\
										<div class="cl-s-form-wrap">\
											<div class="cl-s-form-group">\
												<input type="text" class="cl-s-form-control" name="addr2" id="input-addr2" required="required" value="' + o_addr2 + '">\
												<label for="input" class="cl-s-control-label">' + $.lang[LANG]['manager.list.info.addr2'] + '</label>\
											</div>\
										</div>\
								';								
							} else if(mode && mode === 'shopping') {
								var sm_name    = '', 
									sm_tel     = '', 
									sm_addr0   = '', 
									sm_addr0_empty ='',
									sm_addr1   = '', 
									sm_addr2   = '', 
									sm_isalias = '',
									sm_isalias_empty = '',
									aliasText = '',
									sm_nodata  = '';
									btn_text =''
									  
								if (data['sm_addr'] && data['sm_addr']['is_default'] === 0) {
									sm_nodata = 'emptyFlag';
									btn_text = '추가하기';
								} else{
									const sm = data?.sm_addr || {};

									sm_name    = sm.name?.trim?.() || '';
									sm_tel     = sm.tel?.trim?.() || '';
									
									addrText   = sm.value?.[0]?.trim?.() || '';
									sm_addr0   = addrText ? '[' + addrText + ']' : '';
									sm_addr0_empty = sm_addr0 ? '' : 'hide';

									sm_addr1   = sm.value?.[1]?.trim?.() || '';
									sm_addr2   = sm.value?.[2]?.trim?.() || '';
									aliasText = sm.alias?.trim?.() || '';  // 먼저 alias 문자열 뽑기
									sm_isalias = aliasText ? '(' + aliasText + ')' : '';  // 괄호 처리
									sm_isalias_empty = aliasText ? '' : 'hide';  // 클래스 처리


									btn_text = '변경하기';
  
								}		
					 
								var valueCheckEl = "";
								(valueCheckEl = sm_nodata ? '<input type="text" class="cl-s-form-control hide" required="required" value="">' : '' );
								add_input = '\
								<div class="cl-s-form-wrap sm-parent '+sm_nodata+'">\
									<div class="cl-s-form-wrap '+(sm_nodata ? optional_class : "") +'">\
										<div class="cl-s-form-group">\
											<div class="cl-s-form-control flexbox">\
											'+valueCheckEl+'\
												<label for="input" class="cl-s-control-label">배송지 정보<span class="input-star '+ (optional_class ? '' : 'hide') +'">*</span></label>\
												<div class="cl-s-form-wrap btn-load-addresses mypage" data-action="getList">\
													<div class="cl-s-form-group EditBtn">\
													<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="m15.29 7-1.31 1.31c.16-3-1.96-5.71-5-6.22-1.91-.32-3.86.3-5.23 1.67l.71.71a5.003 5.003 0 0 1 7.07 0 4.989 4.989 0 0 1 1.45 3.81L11.7 7l-.71.71 2.5 2.5 2.5-2.5-.71-.71ZM4.46 11.53a4.989 4.989 0 0 1-1.45-3.81L4.29 9 5 8.29l-2.5-2.5L0 8.29.71 9l1.31-1.31c-.16 3 1.96 5.71 5 6.22 1.91.32 3.86-.3 5.23-1.67l-.71-.71a5.003 5.003 0 0 1-7.07 0Z"/></svg><span>'+btn_text+'</span>\
													</div>\
													<div class="cl-s-form-group ">\
													<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="M6.5 12h-1V6.5H0v-1h5.5V0h1v5.5H12v1H6.5V12Z"/></svg><span>'+btn_text+'</span>\
													</div>\
												</div>\
											</div>\
											<div class="cl-s-form-control"><div class="sm-name">'+sm_name+'</div><div class="sm-alias '+sm_isalias_empty+'">'+sm_isalias+'</div><div class="sm-default-addr"><span>기본배송지</span></div></div>\
											\
											<div class="cl-s-form-control"><div class="sm-addr1"><span class ="'+sm_addr0_empty+'">'+sm_addr0+'</span><span>'+sm_addr1+' '+sm_addr2+'</span></div></div>\
											<div class="cl-s-form-control"><div class="sm-tel">'+sm_tel+'</div></div>\
											<div class="cl-s-form-control noaddress" style="text-align:center; padding:20px; color:#999;">등록된 배송지가 없습니다.</div>\
										</div>\
									</div>\
								</div>\
								';		
							}

						} else if(field == 'gender') {
							add_input = '\
									<div class="cl-s-form-wrap ' + optional_class + '">\
										<div class="cl-s-form-group">\
											<select class="cl-s-form-control" name="gender" id="input-gender" required="required">\
												<option value="">선택</option>';
							if(o['value'] == '01') {
								add_input += '\
												<option value="01" selected>남</option>\
												<option value="02">여</option>';
							} else if(o['value'] == '02') {
								add_input += '\
												<option value="01">남</option>\
												<option value="02" selected>여</option>';
							} else {
								add_input += '\
												<option value="01">남</option>\
												<option value="02">여</option>';
							}
							add_input += '\
											</select>\
											<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
											<label for="input" class="cl-s-control-label">' + name + star +'</label>\
										</div>\
									</div>\
							';
						}

						if(cert == 'Y') {
							switch (field) {
								case 'name':
								case 'gender':
								case 'birth':
								case 'tel':
									var value = (o['value'])? o['value']:'';
									add_input = '<input id="input-' + field + '" type="hidden" name="' + field + '" value="' + value + '">';
									break;
							}
						}
						
						collections += add_input + jcollection_val_str;

					}
				}
			});
			return collections;
		},
		makeMypageContent: function(sid,data,mode,cert) {
			if(typeof cert === 'undefined' || !cert) cert = 'N';
			
			var collections = $.umember.makeMypageConditionsStr(sid,data,mode,cert),
				s_validtype = (typeof VALIDTYPE != 'undefined') ? VALIDTYPE : property.VALIDTYPE;

			var default_info = '\
				<div class="profile-wrap cl-s-profile-box col-xs-12 col-sm-12 col-md-12 no-padding">\
					<div class="profile-image-wrap profile-image-box">\
						<svg viewBox="0 0 110 110">\
							<pattern id="profileMyImg" patternUnits="userSpaceOnUse" width="110" height="110">\
								<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="' + data['image'] + '" x="0" width="110" height="110"></image>\
							</pattern>\
							<circle cx="55" cy="56" r="54" fill="url(#profileMyImg)" stroke="#ededed"></circle>\
						</svg>\
					</div>\
					<div class="profile-text-wrap">\
						<div class="cl-s-form-wrap cl-s-info-id" disabled>\
							<input type="hidden" class="cl-s-form-control" name="id" id="input-id" required="required" value="' + data['id']['value'] + '">\
							<span class="id-text">' + data['id']['value'] + '</span>\
						</div>\
						<label for="profileMyImgFileupload">' + $.lang[LANG]['siteum.mypage.change.image'] + '</label>\
						<input id="profileMyImgFileupload" class="modal-upload-button um-image-upload" type="file" name="files[]" data-sid="' + sid + '" data-uid="' + data['id']['value'] + '" />\
						<p class="cl-s-image-size">' + $.lang[LANG]['manager.mypage.profile.image.note'] + ' ' + $.lang[LANG]['manager.mypage.profile.image.size'] + '</p>\
					</div>\
				</div>\
				<div class="clearfix"></div>\
				';

			var mypage_avatar = '\
				<div class="profile-wrap cl-s-profile-box col-xs-12 col-sm-12 col-md-12 no-padding">\
					<div class="profile-image-wrap profile-image-box">\
						<svg viewBox="0 0 110 110">\
							<pattern id="profileMyImg" patternUnits="userSpaceOnUse" width="110" height="110">\
								<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="' + data['image'] + '" x="0" width="110" height="110"></image>\
							</pattern>\
							<circle cx="55" cy="56" r="54" fill="url(#profileMyImg)" stroke="#ededed"></circle>\
						</svg>\
					</div>\
				</div>\
				<div class="clearfix"></div>\
				';

			var content = '\
				<div class="cl-s-form-wrap">\
					<div class="cl-s-form-group">\
						<input type="password" class="cl-s-form-control" name="password" id="input-password" required="required" value="">\
						<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.login.password.myinfo'] + '</label>\
					</div>\
				</div>\
				<div class="cl-s-form-wrap">\
					<div class="cl-s-form-group">\
						<input type="password" class="cl-s-form-control" name="password_checked" id="input-password-checked" required="required" value="">\
						<label for="input" class="cl-s-control-label">' + $.lang[LANG]['siteum.login.password-check'] + '</label>\
					</div>\
				</div>\
				<div class="cl-s-form-description">' + $.lang[LANG]['siteum.login.password.description'] + '</div>\
			';

			return { content: content, collections: collections, default_info: default_info, mypage_avatar:mypage_avatar };
		},
		showMyImageUploadModal: function(sid,uid,src) {
			var content = '\
				<div class="flat-modal mng-mypage-modal">\
					<div class="modal modal-default fade" id="my-image-modal" tabindex="-1" role="dialog" aria-labelledby="mySmallModalLabel" aria-hidden="true" data-sid="' + sid + '" data-uid="' + uid + '">\
						<div class="modal-dialog w385">\
							<div class="modal-content">\
								<button type="" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true"><img src="https://storage.googleapis.com/i.addblock.net/fa-close-modal.png" alt="close"></span></button>\
								<div class="modal-body">\
									<div class="profile-image-wrap no-opacity">\
										<div>\
											<span class="top"></span>\
											<span class="bottom"></span>\
										</div>\
										<img class="my-image img-responsive" src="' + src + '" alt="profile image" />\
									</div>\
									<p>' + $.lang[LANG]['manager.mypage.profile.image.note'] + ' <strong>' + $.lang[LANG]['manager.mypage.profile.image.size'] + '</strong></p>\
								</div>\
								<div id="progress" class="progress">\
									<div class="progress-bar progress-bar-success"></div>\
								</div>\
								<div class="modal-footer">\
									<button type="button" class="btn btn-default" data-dismiss="modal">' + $.lang[LANG]['config.close'] + '</button>\
									<span class="btn btn-primary fileinput-button">\
										<span>' + $.lang[LANG]['manager.mypage.profile.image.apply'] + '</span>\
										<input id="profileUMFileupload" class="modal-upload-button um-image-upload" type="file" name="files[]" data-sid="' + sid + '" data-uid="' + uid + '" >\
									</span>\
								</div>\
							</div>\
						</div>\
					</div>\
				</div>\
			';

			$.umember.showMngModal(sid, content, 'my-image-modal', false, '', '', '', '', '');				
		},
		fileurlcreate : function(cl_val) {
			// 단일 파일 URL 생성 함수
			// cl_val을 받아서 다운로드 링크와 파일 정보를 반환
			var result = {
				download_link: '',
				file_links: '',
				file_data: '',
				file_info: {
					name: '',
					size: '',
					url: '',
					size_display: ''
				}
			};
			
			if(cl_val && cl_val.trim() !== '') {
				// 단일 파일 처리 - 첫 번째 파일만 사용
				var file_data = cl_val.split(',')[0];
				result.file_data = file_data;
				
				if(file_data && file_data.trim() !== '') {
					var explode_v = file_data.split('||');
					// console.log('fileurlcreate explode_v:', explode_v); // 디버깅용
					
					// 현재 데이터 구조에 맞게 수정
					// explode_v[0]: 파일명, explode_v[1]: 파일 크기, explode_v[2]: URL
					var link_url = explode_v[2] || '';
					var link_url_arr = link_url.split('/');
					var true_file_name = link_url_arr[link_url_arr.length - 1];
					
					if(explode_v[0]) {
						// 파일 크기 계산 (explode_v[1]에서 크기 추출)
						var flink_s = (explode_v[1]) ? parseFloat(explode_v[1].replace(/[^0-9\.]/g, '')) : 0;
						var flink_unit = (explode_v[1] && explode_v[1].indexOf('MB') > -1) ? 'MB' : 'KB';
						var flink_size = (flink_unit === 'MB') ? flink_s : flink_s;
						// view.html의 round($flink_size,2)와 동일하게 소수점 2자리까지 표시
						var flink_str = (explode_v[1]) ? parseFloat(flink_size.toFixed(2)) + flink_unit : '';
						
						var current_sid = (typeof property !== 'undefined' && property.SID) ? property.SID : (typeof SID !== 'undefined' ? SID : '');
						var download_link = '<a href="/down/flink/1/sid/' + current_sid + '/name/' + encodeURIComponent(explode_v[0]) + '/s/' + true_file_name + '" class="file-download-btn" target="_blank">';
						
						result.download_link = download_link;
						result.file_links = download_link;
						result.file_info = {
							name: explode_v[0],
							size: explode_v[1] || '',
							url: link_url,
							size_display: flink_str
						};
					}
				}
			}
			
			return result;
		},
		fileHtmlRender : function(orgfield,option){// 그리기 담당 메서드
 			// 온 값에따라 그리는거 달라지기 
			option = $.extend({
				val : "",
				type : "",
				type2_downlink : ""	

				
			},  option);
			
			// option.val에서 파일 정보 파싱 (파일명||파일크기||파일경로 형태)
			var fileName = '';
			var fileSize = '';
			var filePath = '';
			var fileSizeDisplay = '';
			var fileSizeUnit = 'KB';
			var hasValidFile = false;
			// option.val이 있고 파일 정보 형식이 맞는지 확인
			if (option.val && option.val.indexOf('||') > -1) {
				var fileData = option.val.split('||');
				if (fileData.length >= 3) {
					fileName = fileData[0];
					fileSize = fileData[1];
					filePath = fileData[2];
					filePaths = (filePath && filePath.indexOf('/') > -1 ? [filePath.split('/').pop()] : []);
					// 파일명과 경로가 모두 있는 경우에만 유효한 파일로 판단
					if (fileName && filePath) {
						hasValidFile = true;
						
						// 파일 크기 단위 처리
						if (fileSize.indexOf('KB') > -1) {
							fileSize = parseFloat(fileSize.replace('KB', ''));
							fileSizeUnit = 'KB';
						} else if (fileSize.indexOf('MB') > -1) {
							fileSize = parseFloat(fileSize.replace('MB', ''));
							fileSizeUnit = 'MB';
						} else {
							fileSize = parseFloat(fileSize);
							fileSizeUnit = 'KB';
						}
						
						// 파일 크기 표시 형식 조정
						if (fileSizeUnit === 'KB' && fileSize > 1024) {
							fileSizeDisplay = (fileSize / 1024).toFixed(2) + 'MB';
						} else {
							fileSizeDisplay = fileSize.toFixed(2) + fileSizeUnit;
						}
					}
				}
			}
			
			var temphtml = '';

			if(option.type == 'type1') {
				if (hasValidFile) {
					// 파일이 있는 경우
					temphtml +=	'\
					<div class="cl-s-form-group">\
						<input type="text" class="cl-s-form-control valueCheck"  value="' + option.val + '" required="required" name="'+orgfield+'" id="input-' + orgfield + '">\
						<div class="cl-s-form-control-register">\
							<p class="file-title text hide">첨부된 파일이 없습니다.</p>\
							<label r-fupload-type="file.upload" r-fupload-require="" class="hide"><input type="file" class="hide" ><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 15v-3.5h1V14h12v-2.5h1V15H1Zm6.5-2.79v-9.3L4.35 6.06l-.71-.71L8 1l4.35 4.35-.71.71-3.15-3.15v9.29h-1Z"/></svg>' + $.lang[LANG]['register.fileUpload.btn.text'] + '</label>\
							<div class="file-row display-flex align-items-center">\
								<div class="r-flex-left">\
									<div class="file-thumb"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M4 16c-1.66 0-3-1.34-3-3V6l6-6h5c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H4Zm-2-3c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2H8v4c0 1.1-.9 2-2 2H2v6Zm.41-7H6c.55 0 1-.45 1-1V1.41L2.41 6ZM4 13v-1h8v1H4Zm0-3V9h8v1H4Z"/></svg></div>\
									<div>\
										<p class="file-name">'+fileName+'</p>\
									</div>\
								</div>\
								<div class="r-flex-right">\
									<p class="file-size">'+fileSizeDisplay+'</p>\
									<span class="form-file-delete" data-src="'+filePaths+'">\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="15" height="15"><g><path d="M2.35 12.65c-.2-.2-.2-.51 0-.71l9.6-9.6c.2-.2.51-.2.71 0 .2.2.2.51 0 .71l-9.6 9.6c-.2.2-.52.2-.71 0z"/><path d="M12.3 2.2a.47.47 0 0 0-.35.15l-9.6 9.6c-.2.2-.2.51 0 .71.1.1.23.15.35.15.13 0 .26-.05.35-.15l9.6-9.6c.2-.2.2-.51 0-.71-.1-.1-.22-.15-.35-.15z"/><path d="M12.65 12.65c-.2.2-.51.2-.71 0l-9.6-9.6c-.2-.2-.2-.51 0-.71.2-.2.51-.2.71 0l9.6 9.6c.2.2.2.52 0 .71z"/><path d="M2.7 2.2a.47.47 0 0 0-.35.15c-.2.2-.2.51 0 .71l9.6 9.6c.1.1.23.15.35.15.13 0 .26-.05.35-.15.2-.2.2-.51 0-.71l-9.6-9.6a.47.47 0 0 0-.35-.15z"/></g></svg>\
									</span>\
								</div>\
							</div>\
						</div>\
					</div>\
					';
				} else {
					// 파일이 없는 경우
					temphtml +=	'\
					<div class="cl-s-form-group">\
						<input type="text" class="cl-s-form-control valueCheck"  value=""  required="required" name="'+orgfield+'" id="input-' + orgfield + '">\
						<div class="cl-s-form-control-register"  >\
							<p class="file-title hide text">첨부된 파일이 없습니다.</p><label r-fupload-type="file.upload" r-fupload-require="" class=""><input type="file" class="hide" ><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 15v-3.5h1V14h12v-2.5h1V15H1Zm6.5-2.79v-9.3L4.35 6.06l-.71-.71L8 1l4.35 4.35-.71.71-3.15-3.15v9.29h-1Z"/></svg>' + $.lang[LANG]['register.fileUpload.btn.text'] + '</label></div>\
						</div>\
					</div>\
					';
				}
			} else if(option.type == 'type2') {
				if(!option.val){
					temphtml += '\
					<div class="type2 cl-common-form-wrap nonplace-holder  '+ (option.val ? 'isdata' : 'nodata') +'" data-jcoltype="fupload" id="member-'+ orgfield + '">\
						<div class="cl-common-form-group">\
									<div class="cl-s-form-group">\
										<input type="text" class="member-info-input form-control cl-s-form-control valueCheck"  value=""  required="required" name="member-'+orgfield+'" id="member-' + orgfield + '">\
										<div class="cl-s-form-control-register"  >\
										<label r-fupload-type="file.upload" r-fupload-require="" class=""><input type="file" class="hide" ><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 15v-3.5h1V14h12v-2.5h1V15H1Zm6.5-2.79v-9.3L4.35 6.06l-.71-.71L8 1l4.35 4.35-.71.71-3.15-3.15v9.29h-1Z"/></svg>' + $.lang[LANG]['register.fileUpload.btn.text'] + '</label></div>\
										</div>\
									</div>\
					</div>';					
				} else {
					temphtml += '\
					<div class="type2 cl-common-form-wrap nonplace-holder  '+ (option.val ? 'isdata' : 'nodata') +'" data-jcoltype="fupload" id="member-'+ orgfield + '">\
						<div class="cl-common-form-group">\
									<div class="cl-s-form-group">\
										<input type="text" class="member-info-input form-control cl-s-form-control valueCheck"  value="'+option.val+'"  required="required" name="member-'+orgfield+'" id="member-' + orgfield + '">\
										<div class="cl-s-form-control-register"  >\
																<div class="file-row file-info-layout">\
																	<div class="file-left-area">\
																		<p class="file-name">'+fileName+'</p>\
																	</div>\
																	<div class="file-right-area">\
																		<span class="file-size">'+fileSizeDisplay+'</span>\
																		'+$.umember.fileurlcreate(option.val).download_link+'\
																			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
																				<path d="M5 19v-3.5h1V18h12v-2.5h1V19H5Zm2.65-7.15.71-.71 3.15 3.15V5h1v9.29l3.15-3.15.71.71-4.35 4.35-4.35-4.35Z"/>\
																			</svg>\
																		</a>\
																		<span class="form-file-delete" data-src="'+filePaths+'">\
																			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
																				<path d="M19 8h-3V6H8.02v2H5v1h1v9c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V9h1V8ZM9.02 7H15v1H9.02V7ZM17 18c0 .55-.45 1-1 1H8c-.55 0-1-.45-1-1V9h10v9Zm-7-7h1v6h-1v-6Zm3 0h1v6h-1v-6Z"/>\
																			</svg>\
																		</span>\
																	</div>\
																</div>\
										<label r-fupload-type="file.upload" r-fupload-require="" class=""><input type="file" class="hide" ><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M1 15v-3.5h1V14h12v-2.5h1V15H1Zm6.5-2.79v-9.3L4.35 6.06l-.71-.71L8 1l4.35 4.35-.71.71-3.15-3.15v9.29h-1Z"/></svg>' + $.lang[LANG]['register.fileUpload.btn.text'] + '</label></div>\
										</div>\
									</div>\
					</div>';						
				}
			}

			return temphtml;
		}
	} /*umember end*/



	$(document).on("click", "label[r-fupload-type='file.upload']", function () {
		var currentPage = ""
		if($(this).closest('.info-modal').length > 0) currentPage = "info";
		else if ($(this).closest(".register_form-wrap").length > 0) currentPage = "register";
		else if ($(this).closest(".account-info").length > 0) currentPage = "mypage";


		var REGISTER_MAX_FILE_NUMBER = 1;

    $(" div[data-jcoltype='fupload'] input[type='file']").fileupload({        
        url: '/template/register_fupload/upload-file',
        dataType: 'json',
        async: true,
        pasteZone: null,
        formData: function() {
            // sid 값을 가져오기 위한 로직
            var current_sid = (typeof property !== 'undefined' && property.SID) ? property.SID : (typeof SID !== 'undefined' ? SID : '');
            return [
                {name: 'sid', value: current_sid}
            ];
        },			
        change : function (e, data) { // 파일 선택 후 확인 버튼 클릭할때 change 조건들 통과해야 함
            if(data.files.length > REGISTER_MAX_FILE_NUMBER || $(this).closest(".cl-s-form-control-register ").find('.file-row').length + data.files.length > REGISTER_MAX_FILE_NUMBER){
				//		    $(this).showModalFlat($.lang[LANG]['manager.list.member.block.title'], modal_content, true, true, function() {

                var modal = $(this).showModalFlat('',$.lang[LANG]['register.file.upload.limit'], modal_content, true, true, function() {
                    $(document).on('keydown', function(e) {
                        if(e.keyCode == 27) modal.modal('hide');
                    });
                }, 'cancel','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0');
                return false; 
            }
			// console.log("afaf");
			var maxsize = "";
			if(typeof property != 'undefined' && property) maxsize = (property.VALIDPLAN && $.inArray(property.VALIDTYPE,['BN','SM']) > -1) ? 104857600 : 10485760;
			else if(typeof VALIDTYPE != 'undefined' && VALIDTYPE) maxsize = ($.inArray(VALIDTYPE,["BUSNESS","SHOPPING"]) > -1) ? 104857600 : 10485760;
			// console.log(maxsize);
            var flag = true;
            $.each(data.files, function(idx, file) {
                var filesize = file.size;
                if(file.size > maxsize) {
                    filesize = (filesize/1024/1024).toFixed(1);
                    if(maxsize == 104857600) err = $.lang[LANG]['editor.upload.max.100'] + $.lang[LANG]['editor.upload.max.2'];
                    else err = $.lang[LANG]['editor.upload.max.1'] + $.lang[LANG]['editor.upload.max.2'];
				
					$('.flat-modal').addClass('hide');
					$('.modal-backdrop').addClass('hide');
					
					var modal = $(this).showModalFlat('', err,true,false,function(){
						
						$(document).on('keydown', function(e) {
                            if(e.keyCode == 27) modal.modal('hide');
                        });
						$('.flat-modal').removeClass('hide');
						$('.modal-backdrop').removeClass('hide');

					},'ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-none-title cl-close-btn',false,function(){
						$('.flat-modal').removeClass('hide');
						$('.modal-backdrop').removeClass('hide');

					});
					

                    flag = false;
                    return false;
                }
            });

            if(!flag) return false;
        },
        add: function(e,data) { // 서버에 업로드 일단 함
            var r = $.upload_add(e,data,'register_flink');
			// r 객체에 submit이 false이고 err 메시지가 있는 경우 에러 팝업을 띄우는 처리 예시입니다.
			if (r && r.submit === false && r.err) {
				$('.flat-modal').addClass('hide');
				$('.modal-backdrop').addClass('hide');
			}

            if(r.submit) {
                $('#loading').css('left','-100%');
                $.processON();
                data.submit();
				
                // var jqXHR = data.submit();
            } else {
				
				

				var modal = $(this).showModalFlat('', r.err,true,false,function(){
					$(document).on('keydown', function(e) {
                        if(e.keyCode == 27) modal.modal('hide');
                    });
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				},'ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-none-title cl-close-btn',false,function(){
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				});				
            }
        },
        done: function (e, data) {
            if(typeof data.result.error != 'undefined' && data.result.error) {
                // alert(data.result.error);

				var modal = $(this).showModalFlat('', data.result.error,true,false,function(){
						
					$(document).on('keydown', function(e) {
                        if(e.keyCode == 27) modal.modal('hide');
                    });
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				},'ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-none-title cl-close-btn',false,function(){
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				});	
                // $('.progress .progress-bar').css('width','0%');
                $.processOFF();
                return;
            }
            if(typeof data.result.file == 'undefined' || !data.result.file || typeof data.result.uploaded == 'undefined' || !data.result.uploaded) {
              

				var modal = $(this).showModalFlat('', $.lang[LANG]['form.file.upload.disabled'],true,false,function(){
						
					$(document).on('keydown', function(e) {
                        if(e.keyCode == 27) modal.modal('hide');
                    });
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				},'ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-none-title cl-close-btn',false,function(){
					$('.flat-modal').removeClass('hide');
					$('.modal-backdrop').removeClass('hide');

				});					
                $.processOFF();
                return;
            }

            if(data.result.uploaded) {
                var flink_s = (data.result.uploaded.file_size) ? Number(data.result.uploaded.file_size) : 0,
                    flink_unit = (flink_s > 1024) ? 'MB' : 'KB',
                    flink_size = (flink_s > 1024) ? flink_s/1024 : flink_s;
                    
                var uploaded = data.result.uploaded;
                var thumb = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="50" height="50"><g><path d="M28 16.82c0 1.21.98 2.18 2.18 2.18H40L28 7v9.82z" style="fill:#3870B2"/><path d="M30.18 19c-1.2 0-2.18-.98-2.18-2.18V7H13c-1.66 0-3 1.34-3 3v30c0 1.66 1.34 3 3 3h24c1.66 0 3-1.34 3-3V19h-9.82zM32 35H18v-2h14v2zm0-5H18v-2h14v2zm0-5H18v-2h14v2z" style="fill:#4789e7"/></g></svg>';
                if(uploaded.file_type.indexOf('image/') > -1 && uploaded.thumbnail_url) {
                    thumb = '<img src="' + uploaded.thumbnail_url + '">';
                }
                
                //$(this).closest(".cl-s-etc-val").find("input[type='text']").remove();
                $(this).closest("[data-jcoltype='fupload']").find(".valueCheck").val(data.result.uploaded.orig_name + '||' + data.result.uploaded.file_size + 'KB' + '||' + data.result.file);
                $(this).closest(".cl-s-form-wrap").removeClass("empty");
				
				switch(currentPage){
					case "mypage" : 
					case "register" : 
						var fileRow = '\
						<div class="file-row display-flex align-items-center">\
							<div class="r-flex-left">\
								<div class="file-thumb"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M4 16c-1.66 0-3-1.34-3-3V6l6-6h5c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H4Zm-2-3c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2H8v4c0 1.1-.9 2-2 2H2v6Zm.41-7H6c.55 0 1-.45 1-1V1.41L2.41 6ZM4 13v-1h8v1H4Zm0-3V9h8v1H4Z"/></svg></div>\
								<div>\
									<p class="file-name">'+uploaded.orig_name+'</p>\
								</div>\
							</div>\
							<div class="r-flex-right">\
									<p class="file-size">'+flink_size.toFixed(2) + flink_unit+'</p>\
								<span class="form-file-delete" data-src="'+uploaded.file_name+'">\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" width="15" height="15"><g><path d="M2.35 12.65c-.2-.2-.2-.51 0-.71l9.6-9.6c.2-.2.51-.2.71 0 .2.2.2.51 0 .71l-9.6 9.6c-.2.2-.52.2-.71 0z"/><path d="M12.3 2.2a.47.47 0 0 0-.35.15l-9.6 9.6c-.2.2-.2.51 0 .71.1.1.23.15.35.15.13 0 .26-.05.35-.15l9.6-9.6c.2-.2.2-.51 0-.71-.1-.1-.22-.15-.35-.15z"/><path d="M12.65 12.65c-.2.2-.51.2-.71 0l-9.6-9.6c-.2-.2-.2-.51 0-.71.2-.2.51-.2.71 0l9.6 9.6c.2.2.2.52 0 .71z"/><path d="M2.7 2.2a.47.47 0 0 0-.35.15c-.2.2-.2.51 0 .71l9.6 9.6c.1.1.23.15.35.15.13 0 .26-.05.35-.15.2-.2.2-.51 0-.71l-9.6-9.6a.47.47 0 0 0-.35-.15z"/></g></svg>\
								</span>\
							</div>\
						</div>\
						';
					break; 		
								
					case "info" :
						// 파일 정보를 조합하여 다운로드 링크 생성
						var file_info_str = uploaded.orig_name + '||' + uploaded.file_size + 'KB' + '||' + data.result.file;
						var fileResult = $.umember.fileurlcreate(file_info_str);
						var download_link = fileResult.download_link;
						
						var fileRow = '\
						<div class="file-row file-info-layout">\
							<div class="file-left-area">\
								<p class="file-name">'+uploaded.orig_name+'</p>\
							</div>\
							<div class="file-right-area">\
								<span class="file-size">'+flink_size.toFixed(2) + flink_unit+'</span>\
								'+download_link+'\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
										<path d="M5 19v-3.5h1V18h12v-2.5h1V19H5Zm2.65-7.15.71-.71 3.15 3.15V5h1v9.29l3.15-3.15.71.71-4.35 4.35-4.35-4.35Z"/>\
									</svg>\
								</a>\
								<span class="form-file-delete" data-src="'+uploaded.file_name+'">\
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">\
										<path d="M19 8h-3V6H8.02v2H5v1h1v9c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V9h1V8ZM9.02 7H15v1H9.02V7ZM17 18c0 .55-.45 1-1 1H8c-.55 0-1-.45-1-1V9h10v9Zm-7-7h1v6h-1v-6Zm3 0h1v6h-1v-6Z"/>\
									</svg>\
								</span>\
							</div>\
						</div>\
						';
					break; 	
				}	
                $(this).closest("[data-jcoltype='fupload'] .cl-s-form-control-register").append(fileRow);
				$(this).closest("[data-jcoltype='fupload']").find('label[r-fupload-type="file.upload"]').addClass('hide');

				$(this).closest("[data-jcoltype='fupload']").addClass('isdata');
				$(this).closest("[data-jcoltype='fupload']").removeClass('nodata');
            }
            
             if($(this).closest("[data-jcoltype='fupload']").find('.file-row').length >= REGISTER_MAX_FILE_NUMBER) {
                $(this).closest("[data-jcoltype='fupload'] .cl-s-form-control-register").find('label').addClass('disabled');
                $(this).closest("[data-jcoltype='fupload'] .cl-s-form-control-register ").find('input[type="file"]').prop('disabled', true);

				var $inputElement = $(this).closest("[data-jcoltype='fupload']").find('.valueCheck');
				$inputElement.attr('data-etcidx', '');
				$inputElement.attr('data-id', '');
				$inputElement.attr('data-file-name', '');				
            }
            $.processOFF();
            // $('#loading').css('left','50%');
        },
    }).prop('disabled', !$.support.fileInput)
        .parent().addClass($.support.fileInput ? undefined : 'disabled');
	});

	$(document).on("click", "div[data-jcoltype='fupload'] .form-file-delete", function() {
		var REGISTER_MAX_FILE_NUMBER = 1;
		var $elem = $(this);

		var $label = $(this).closest("[data-jcoltype='fupload']").find('label');
		var $inputFile = $(this).closest("[data-jcoltype='fupload']").find('input[type="file"]');
		var etcIdx = $(this).closest("[data-jcoltype='fupload']").find('.valueCheck').attr('name');
		etcIdx = etcIdx.replace('member-', '');
		var directDeleteFlag = false;
		var $closestForm = $(this).closest('form[name="myinfo_form"]');
		var id = "";

		if( $closestForm.length > 0 && $closestForm.attr('action') === '/_myinfo_proc') {
			directDeleteFlag = true;
			id = $(this).closest($closestForm).find('[name="email"]').val();
		} else if (($(this).closest(".mng-modal-body").length > 0)){
			directDeleteFlag = true;
			id = $(this).closest(".mng-modal-body").find(".member-info-input").val();
		}

		if(directDeleteFlag) {

			var $inputElement = $elem.closest("[data-jcoltype='fupload']").find('.valueCheck');
			$inputElement.attr('data-etcidx', etcIdx);
			$inputElement.attr('data-id', id || '');
			$inputElement.attr('data-file-name', $elem.data('src'));
			
			// 파일 업로드 상태 업데이트
			var fileRowCnt = $elem.closest("[data-jcoltype='fupload']").find('.file-row').length;
			$elem.closest("[data-jcoltype='fupload']").find(".valueCheck").attr('value', '');
			
			$elem.closest("[data-jcoltype='fupload']").addClass('nodata');
			$elem.closest("[data-jcoltype='fupload']").removeClass('isdata');
			$elem.closest("[data-jcoltype='fupload']").find('label[r-fupload-type="file.upload"]').removeClass('hide');

			if($elem.closest("[data-jcoltype='fupload']").hasClass("type2")) {
				$elem.closest("[data-jcoltype='fupload']").removeClass("isdata");
				$elem.closest("[data-jcoltype='fupload']").addClass("nodata");
			}
			if(fileRowCnt - 1 < REGISTER_MAX_FILE_NUMBER) {
				$label.removeClass('disabled');
				$inputFile.prop('disabled', false);
			}
			$elem.closest('.file-row').remove();
			
			// 확인 메시지
			
		} else {
			if(confirm(directDeleteFlag ? $.lang[LANG]['upload.file.confirm.delete'] : $.lang[LANG]['form.file.confirm.delete'])) {
			
 			$.ajax({
				url:"/template/register_fupload/delete-file",
				type:"post",
				async: true,
				beforeSend: function() {
					$.processON();
				},
				data:{
					"s": $elem.data("src"),
					"directDeleteflag" : directDeleteFlag ,
					"etcIdx" : etcIdx,
					"id" : id || "",
					"sid": (typeof property !== 'undefined' && property.SID) ? property.SID : (typeof SID !== 'undefined' ? SID : '')
				},
				dataType:"json",
				success:function() {
					var fileRowCnt = $elem.closest("[data-jcoltype='fupload']").find('.file-row').length;
					$elem.closest("[data-jcoltype='fupload']").find(".valueCheck").attr('value', '');
					if(fileRowCnt > 1) {
						$elem.closest("[data-jcoltype='fupload']").find('.file-uploaded-number').text('(' + (fileRowCnt - 1) + '/' + REGISTER_MAX_FILE_NUMBER + ')');
					} else {
						$elem.closest("[data-jcoltype='fupload']").addClass('nodata');
						$elem.closest("[data-jcoltype='fupload']").removeClass('isdata');
						$elem.closest("[data-jcoltype='fupload']").find('label[r-fupload-type="file.upload"]').removeClass('hide');

						if($elem.closest("[data-jcoltype='fupload']").hasClass("type2")) {
							$elem.closest("[data-jcoltype='fupload']").removeClass("isdata");
							$elem.closest("[data-jcoltype='fupload']").addClass("nodata");
						}
					}
					
					if(fileRowCnt - 1 < REGISTER_MAX_FILE_NUMBER) {
						$label.removeClass('disabled');
						$inputFile.prop('disabled', false);
					}
				},
				complete: function() {
					$elem.closest('.file-row').remove();
					$.processOFF();
				}
			});
		 }
		}			
	});		
	// $.fixbtnConfig = {
	// 	html: function(e){
	// 		// console.log('fixbtnConfig html');

	// 		var $this = ($('.siteLANG').has(e.target).length || $(e.target).hasClass('siteLANG')) ? $('.el-menu .siteLANG') : $(e.target),
	// 			fixbtnPosition = $.fixbtnConfig.position($this),
	// 			checkSidebar = ($('.navbar-fheader').hasClass('sidebar')) ? true : false,
	// 			fh_type = $('header.navbar[data-fixtype]').attr('data-fh-type'),	
	// 			fixtypeNum = $('header.navbar').attr('data-fixtype').replace(/(top|sidebar)\_/gi,''),		
	// 			fixtypeArr = ['01','02','03','08'],
	// 			edit_html = '<div class="fixbtn_wrap"><span class="fixbtn_edit">' + clSVG('block-config',15,15) + '</span></div>',
	// 			checktarget = $.fixbtnConfig.checkTarget($this);
				
	// 		if(checktarget.indexOf('FixedMenu')>-1) {
	// 			if(checkSidebar) $('.navbar-fheader[data-fixtype] .cl-fixed-menu').prepend(edit_html);
	// 			else $('.navbar-fheader[data-fixtype] .cl-fixed-menu').before(edit_html);
	// 		} else {
	// 			$('.element [data-fixtype^="sidebar_"] .siteLANG.cl-fixbtn').prepend(edit_html);
	// 		}
			
	// 		$('.fixbtn_wrap').css('left',fixbtnPosition.left+'px');
			
	// 		if(checkSidebar && $.inArray(fixtypeNum, fixtypeArr) > -1) $('.fixbtn_wrap').css('top',fixbtnPosition.top+'px');
	// 		if(!checkSidebar) $('.fixbtn_wrap').css('height',fixbtnPosition.height+'px');
	// 		if(!checkSidebar && (fh_type=='top')) $('header.navbar[data-fixtype]').find('.cl-fixed-menu').css('padding-left','50px');
	// 	},
	// 	position: function($this){
	// 		// console.log('fixbtnConfig position');
	// 	    if((window.innerWidth < 769 && typeof MODE == 'undefined')) return false; 
	// 	    var height_arr = {},
	// 	    	fh_type = ($('c').attr('data-fh-type')) ? $('header.navbar[data-fixtype]').attr('data-fh-type') : 'top',
	// 	    	fixtextalign = ($('header.navbar[data-fixtype]').attr('data-fixtextalign')) ? $('header.navbar[data-fixtype]').attr('data-fixtextalign') : 'center',
	// 	        fixtypeNum = $('header.navbar').attr('data-fixtype').replace(/(top|sidebar)\_/gi,''),
	// 	        fixtypeArr = ['01','02','03','08'],
	// 	        checkSlang = ($('.cl-fixbtn.siteLANG').length > 0) ? true : false,
	// 	        checkFixedMenu = ($('.cl-fixed-menu').length > 0) ? true : false,
	// 	        checkSidebar = ($('.navbar-fheader').hasClass('sidebar')) ? true : false,
	// 	        checktarget = $.fixbtnConfig.checkTarget($this);

	// 			$this = (checktarget.indexOf('FixedMenu')>-1) ? $('.element header.navbar[data-fixtype] .cl-fixed-menu') : $('.element [data-fixtype^="sidebar_"] .siteLANG.cl-fixbtn');

	// 	    var $cl_fixbtn = ($('header.navbar[data-fixtype] .cl-fixed-menu .cl-fixbtn.cl-visible').length>0) ? $('header.navbar[data-fixtype] .cl-fixed-menu .cl-fixbtn.cl-visible') : '',
	// 	    	width_val = ($cl_fixbtn) ? $cl_fixbtn.width() : 0,
    //             clfixbtn_eq = (fixtextalign=='left' && checkSidebar && !$this.hasClass('siteLANG')) ? ($cl_fixbtn ? $cl_fixbtn.last() : $cl_fixbtn.first()) : ($this.hasClass('siteLANG') ? '' : $cl_fixbtn.first()),
    //             $selector = $this.hasClass('siteLANG') ? $this.find('.cl-lang').offset().left.toFixed(0) : 
	// 	        			( $cl_fixbtn ? ((clfixbtn_eq.find('> a:visible').length>0) ? clfixbtn_eq.find('> a:visible').offset().left.toFixed(0) : 0) : 0),
	//    			leftPosCal = (checkSidebar) ? 50 : 47,
	// 	        top_cal = '';

	//    			$selector = Number($selector);

   	// 		//사이드바 세로디자인 확장기능버튼(01,02,03,08) => a 태그 width 최대값 구하기
   	// 		if(checkSidebar && ($.inArray(fixtypeNum, fixtypeArr) > -1) && !$this.hasClass('siteLANG')) {  
	//         	var width_arr = [],
	//         		selector_arr = [];

    //             $cl_fixbtn.find('> a:visible').each(function(){
    //             	var w_val = $(this).width();
    //             	if(!top_cal) top_cal = Number(($(this).parents('li.cl-fixbtn.cl-visible').height() - 25) / 2);
            
    //             	width_arr.push(w_val);
    //             	selector_arr.push($(this));
    //             });

    //             var w_max = Math.max(...width_arr),
    //             	w_index = width_arr.indexOf(w_max);
	
    //         	$selector = Number($(selector_arr[w_index]).offset().left.toFixed(0));      
            	     	
    //         	width_val = w_max;
    //         } 
          	
    //         var fixed_left = ($this.hasClass('siteLANG')) ? ((fixtextalign=='left') ? $selector+$this.find('.cl-lang').width()-3 : $selector-47) : ((fixtextalign=='left' && checkSidebar) ? $selector+width_val : $selector-leftPosCal),
	// 	        fixed_height = ($this.height() < 15) ? 45 : (fh_type=='right' ? $('header.navbar[data-fixtype]').find('#tpl-menu li').height() + 1 : $('header.navbar[data-fixtype]').find('#fixed-menu').height());
	       
	// 	    height_arr = {
	// 	        'left' : fixed_left,
	// 	        'height' : fixed_height,
	// 	        'top' : top_cal
	// 	    }

	// 	    return height_arr;
	// 	},
	// 	checkTarget : function($this) {
	// 		// console.log('fixbtnConfig checkTarget');
	// 		var checkTarget = '',
	// 			checkSidebar = ($('.navbar-fheader').hasClass('sidebar')) ? true : false;

	// 		if(checkSidebar) {
	// 	    	checkTarget = ($this.has($('.siteLANG')).length>0 || $this.hasClass('siteLANG')) ? 'sidebarSiteLang' : 'sidebarFixedMenu';
	// 	    } else {	
	// 	    	checkTarget = 'topFixedMenu'
	// 	    }

	// 	    return checkTarget;
	// 	}
	// }

	var setLoginLogoutAttribute = function(check_login,nav,display) {
		if(!check_login) {
			nav.find('.siteUM').removeClass('dropdown').find('.cl-login').show().removeClass(display).addClass(display);
			nav.find('.siteUM').find('.cl-logout').hide();
		} else {
			nav.find('.siteUM').find('.cl-login').hide();				
			nav.find('.siteUM').find('.cl-logout').show();
			nav.find('.siteUM').find('.dropdown-menu').remove();
		}
	}

	var getJoinCollectionsList = function(sid) {
		var returnHtml = '';
		$.ajax({
			url: '/umember/collections',
			type: 'post',
			data: { sid : sid },
			dataType: 'html',
			success: function (list_html) {
				// $('.order-list-area').html(list_html);
				returnHtml += list_html;
			}, error: function () {
	
			}, complete: function () {
				// $.processOFF();
			}
		});
	   
		return returnHtml;
	}	
	
	/***********************************************************************************************************************************member-config page START*/
	var activePrev = $('#join-activate').selectpicker('val');
	$('#join-activate, #join-language, #join-approval, #join-display, #join-captcha').live('change', function () {
		var key = $(this).attr('id').replace(/join-/gi,''),
			val = ($(this).is('select')) ? $(this).val() : $(this).prop('checked');

		$.ajax({
			type: 'POST',
			url: '/umember/update/type/condition',
			data: { sid : SID, key : key, val : val },
			dataType: 'json',
			async: true,
			success: function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}
				if(data.cert_use !== undefined && data.cert_use) {
					$('#join-activate').selectpicker('val', activePrev);
		            var modal_str = $.lang[LANG]['manager.cert.disable.option.txt'];
		            $(this).showModalFlat($.lang[LANG]['manager.cert.disable.option'], modal_str,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-okbtn-pbt70 site-umember-modal');
		            return false;
				}
				activePrev = val;

				if(val == '0') {
					$('#section-top-menu li').addClass('disabled-cert');
				} else {
					$('#section-top-menu li').removeClass('disabled-cert');
				}
			}
		});
	});

	var joinStyleKeys = ['s1','s2','s3','s4','s5'],
		joinStylePalette = ['#2F6BFF','#3B4351','#111827','#6B7280','#0FA97F','#7C3AED','#F2545B','#F59E0B'],
		joinStyleBgPalette = ['#FFFFFF','#FAFBFC','#F5F6F8','#EDF0F4','#EEF2FF','#F5F3FF','#FDF3EE','#12161D'];

	function normalizeJoinStyleClient(val) {
		val = (typeof val == 'undefined' || !val) ? 's1' : String(val);
		if($.inArray(val, joinStyleKeys) == -1) val = 's1';

		return val;
	}

	function normalizeJoinStyleHex(val, fallback) {
		val = (typeof val == 'undefined' || val === null) ? '' : $.trim(String(val));
		if(/^#?[0-9a-fA-F]{6}$/.test(val)) {
			if(val.charAt(0) != '#') val = '#' + val;
			return val.toUpperCase();
		}

		return fallback;
	}

	function parseJoinStyleJson(raw, fallback) {
		if(!raw) return fallback;

		try {
			return (typeof $.parseJSON == 'function') ? $.parseJSON(raw) : JSON.parse(raw);
		} catch(e) {
			return fallback;
		}
	}

	function getJoinStyleSection() {
		return $('.mng-settings[data-type="join-style"]').eq(0);
	}

	function getJoinStyleModal() {
		return $('#join-style-preview-modal');
	}

	function escapeJoinStyleHtml(val) {
		val = (typeof val == 'undefined' || val === null) ? '' : String(val);
		return val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
	}

	function joinStyleNl2br(val) {
		return escapeJoinStyleHtml(val).replace(/\r\n|\r|\n/g, '<br>');
	}

	function getJoinStyleDefaultText() {
		var checkEn = (typeof LANG != 'undefined' && LANG == 'en') ? true : false;

		return {
			title: checkEn ? 'Sign up' : '회원가입',
			sub: checkEn ? 'Welcome to CL Shop.' : 'CL Shop 방문을 환영합니다.',
			help: checkEn ? '- Use 6-20 characters with letters, numbers, and symbols.<br>- Spaces are not allowed.' : '- 영문, 숫자, 특수문자를 혼합하여 6~20자로 사용 가능합니다.<br>- 공백은 사용할 수 없습니다.',
			agree: checkEn ? 'By clicking Sign up, you agree to the <a>Terms</a> and <a>Privacy Policy</a>.' : '가입하기 버튼을 클릭하면, <a>이용약관</a>과 <a>개인정보 수집 및 이용 동의</a>에 동의한 것으로 간주합니다.',
			login: checkEn ? 'Already have an account? <a>Log in</a>' : '아이디가 있으신가요? <a>로그인</a>',
			button: checkEn ? 'Agree and sign up' : '동의하고 가입하기',
			captcha: checkEn ? 'Security code' : '보안문자',
			captcha_ph: checkEn ? 'Enter the security code.' : '좌측의 보안문자를 입력해주세요.',
			captcha_refresh: checkEn ? 'Refresh image' : '이미지 새로 고침',
			account: checkEn ? 'Account' : '계정 정보',
			basic: checkEn ? 'Basic information' : '기본 정보',
			extra: checkEn ? 'Additional information' : '추가 정보',
			required: checkEn ? 'Required' : '필수',
			optional: checkEn ? 'Optional' : '선택',
			input_suffix: checkEn ? '' : ' 입력',
			new_bullet: checkEn ? 'New item' : '새 항목을 입력하세요',
			delete: checkEn ? 'Delete' : '삭제',
			add_bullet: checkEn ? 'Add item' : '항목 추가',
			point: checkEn ? 'Point color' : '포인트 컬러',
			bg: checkEn ? 'Background' : '배경색',
			custom_color: checkEn ? 'Custom color' : '직접 지정',
			footer: checkEn ? 'This preview will be shown as the signup page on the actual site.' : '실제 사이트에서는 회원가입 페이지로 표시됩니다.',
			apply: checkEn ? 'Apply this style' : '이 스타일 적용',
			current: checkEn ? 'Current style' : '현재 적용된 스타일'
		};
	}

	function getJoinStyleDefaultSettings() {
		var checkEn = (typeof LANG != 'undefined' && LANG == 'en') ? true : false;

		return {
			style: 's1',
			point: '#2F6BFF',
			bg: '#FAFBFC',
			s4_title: checkEn ? 'Welcome.\nJoin now and get benefits.' : '환영합니다.\n지금 가입하고\n혜택을 받아보세요.',
			s4_desc: checkEn ? 'Members can manage orders and\nuse member-only benefits.' : '회원이 되시면 주문 내역 관리와\n맞춤 혜택을 이용하실 수 있습니다.',
			s4_bullets: checkEn ? ['Signup benefits', 'Order tracking', 'Member-only offers'] : ['신규 가입 쿠폰 즉시 발급', '주문·배송 조회', '회원 전용 상품 구매']
		};
	}

	function normalizeJoinStylePlainText(val, maxLen, fallback) {
		val = (typeof val == 'undefined' || val === null) ? '' : String(val);
		val = val.replace(/\u00a0/g, ' ').replace(/\r\n|\r/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
		val = $.trim(val);
		if(!val && typeof fallback != 'undefined') val = fallback;
		if(maxLen && val.length > maxLen) val = val.substring(0, maxLen);

		return val;
	}

	function normalizeJoinStyleBullets(list, fallback) {
		var result = [],
			i, text;

		if(!$.isArray(list)) list = fallback;
		if(!$.isArray(list)) list = [];

		for(i = 0; i < list.length; i++) {
			text = normalizeJoinStylePlainText(list[i], 40, '');
			if(text) result.push(text);
			if(result.length >= 5) break;
		}

		return result;
	}

	function getJoinStyleEditableText($el) {
		var html = $el.html() || '';
		html = html.replace(/<div><br><\/div>/gi, '\n').replace(/<div>/gi, '\n').replace(/<\/div>/gi, '').replace(/<br\s*\/?>/gi, '\n');

		return $('<div/>').html(html).text();
	}

	var joinStyleText = $.extend(getJoinStyleDefaultText(), parseJoinStyleJson(getJoinStyleModal().attr('data-text'), {})),
		joinStyleInitialSettings = $.extend(getJoinStyleDefaultSettings(), parseJoinStyleJson(getJoinStyleModal().attr('data-settings'), {})),
		joinStylePrev = normalizeJoinStyleClient(joinStyleInitialSettings.style || $('.signup-style-card.on').attr('data-style') || 's1'),
		joinStylePreviewViewing = joinStylePrev,
		joinStylePoint = normalizeJoinStyleHex(joinStyleInitialSettings.point, '#2F6BFF'),
		joinStyleBg = normalizeJoinStyleHex(joinStyleInitialSettings.bg, '#FAFBFC'),
		joinStyleS4 = {
			title: normalizeJoinStylePlainText(joinStyleInitialSettings.s4_title, 80, getJoinStyleDefaultSettings().s4_title),
			desc: normalizeJoinStylePlainText(joinStyleInitialSettings.s4_desc, 120, getJoinStyleDefaultSettings().s4_desc),
			bullets: normalizeJoinStyleBullets(joinStyleInitialSettings.s4_bullets, getJoinStyleDefaultSettings().s4_bullets)
		},
		joinStyleSavedState = null;

	function getJoinStyleState(style) {
		return {
			style: normalizeJoinStyleClient(style),
			point: normalizeJoinStyleHex(joinStylePoint, '#2F6BFF'),
			bg: normalizeJoinStyleHex(joinStyleBg, '#FAFBFC'),
			s4_title: normalizeJoinStylePlainText(joinStyleS4.title, 80, ''),
			s4_desc: normalizeJoinStylePlainText(joinStyleS4.desc, 120, ''),
			s4_bullets: normalizeJoinStyleBullets(joinStyleS4.bullets, [])
		};
	}

	function sameJoinStyleArray(a, b) {
		var i;
		if(!$.isArray(a) || !$.isArray(b) || a.length != b.length) return false;
		for(i = 0; i < a.length; i++) {
			if(a[i] != b[i]) return false;
		}

		return true;
	}

	function hasJoinStyleChanges(style) {
		var state = getJoinStyleState(style);
		if(!joinStyleSavedState) return true;

		return (
			state.style != joinStyleSavedState.style ||
			state.point != joinStyleSavedState.point ||
			state.bg != joinStyleSavedState.bg ||
			state.s4_title != joinStyleSavedState.s4_title ||
			state.s4_desc != joinStyleSavedState.s4_desc ||
			!sameJoinStyleArray(state.s4_bullets, joinStyleSavedState.s4_bullets)
		);
	}

	function getJoinStyleInfo(val) {
		var $card = getJoinStyleSection().find('.signup-style-card[data-style="' + normalizeJoinStyleClient(val) + '"]'),
			idx = ($card.length) ? ($card.index() + 1) : 1;

		return {
			style: normalizeJoinStyleClient(val),
			num: $card.attr('data-num') || idx,
			name: $card.attr('data-name') || $card.find('.signup-style-name').text().replace(/^\s*\d+\.\s*/, ''),
			desc: $card.attr('data-desc') || '',
			index: idx
		};
	}

	function setJoinStyleActive($section, val) {
		val = normalizeJoinStyleClient(val);
		var $card = $section.find('.signup-style-card[data-style="' + val + '"]');
		if(!$card.length) {
			val = 's1';
			$card = $section.find('.signup-style-card[data-style="s1"]');
		}

		$section.find('.signup-style-card').removeClass('on').attr('aria-pressed','false');
		$card.addClass('on').attr('aria-pressed','true');

		var name = $card.attr('data-name') || $card.find('.signup-style-name').text().replace(/^\s*\d+\.\s*/, ''),
			desc = $card.attr('data-desc') || '',
			$desc = $section.find('#join-style-desc');

		$desc.empty().append($('<b/>').text(name)).append(document.createTextNode(' · ' + desc));

		return val;
	}

	function getJoinStyleCssVars() {
		return '--sg-point:' + joinStylePoint + '; --sg-bg:' + joinStyleBg + ';';
	}

	function isDarkJoinStyleBg(hex) {
		hex = normalizeJoinStyleHex(hex, '#FAFBFC').replace('#', '');
		var r = parseInt(hex.substr(0, 2), 16),
			g = parseInt(hex.substr(2, 2), 16),
			b = parseInt(hex.substr(4, 2), 16);

		return (((r * 299) + (g * 587) + (b * 114)) / 1000) < 135;
	}

	function getJoinStyleFieldName(type) {
		var checkEn = (typeof LANG != 'undefined' && LANG == 'en') ? true : false,
			map = checkEn ? {
				email: 'Email',
				password: 'Password',
				password_confirm: 'Confirm password',
				nick: 'Nickname',
				name: 'Name',
				tel: 'Phone',
				birth: 'Birth date',
				gender: 'Gender',
				addr: 'Address'
			} : {
				email: '이메일',
				password: '비밀번호',
				password_confirm: '비밀번호 확인',
				nick: '닉네임',
				name: '이름',
				tel: '연락처',
				birth: '생년월일',
				gender: '성별',
				addr: '주소'
			};

		if(typeof map[type] != 'undefined') return map[type];
		return checkEn ? 'Additional field' : '추가 항목';
	}

	function getJoinStyleFields() {
		var fields = [],
			emailAdded = false;

		$('#join-collections .collection-item').each(function() {
			var $item = $(this),
				type = $item.attr('data-type') || '',
				used = $item.find('.collection-item-used').prop('checked'),
				name = $.trim($item.find('.collection-name').text()),
				required = $item.find('.collection-item-optional').prop('checked');

			if(!name) name = $.trim($item.find('.collection-name-input').val());
			if(!name) name = getJoinStyleFieldName(type);
			if(type == 'email') used = true;
			if(!used) return true;

			if(type == 'email') {
				emailAdded = true;
				fields.push({type: 'email', name: name, required: true, focus: true});
				fields.push({type: 'password', name: getJoinStyleFieldName('password'), required: true});
				fields.push({type: 'password_confirm', name: getJoinStyleFieldName('password_confirm'), required: true});
			} else {
				if(type == 'nick') required = true;
				fields.push({type: type, name: name, required: required});
			}
		});

		if(!emailAdded) {
			fields.unshift({type: 'password_confirm', name: getJoinStyleFieldName('password_confirm'), required: true});
			fields.unshift({type: 'password', name: getJoinStyleFieldName('password'), required: true});
			fields.unshift({type: 'email', name: getJoinStyleFieldName('email'), required: true, focus: true});
		}

		return fields;
	}

	function getJoinStyleFieldGroups() {
		var fields = getJoinStyleFields(),
			groups = {account: [], basic: [], extra: []},
			i, field;

		for(i = 0; i < fields.length; i++) {
			field = fields[i];
			if(field.type == 'email' || field.type == 'password' || field.type == 'password_confirm') groups.account.push(field);
			else if(groups.basic.length < 4) groups.basic.push(field);
			else groups.extra.push(field);
		}

		return groups;
	}

	function renderJoinStyleField(field, mode, idx) {
		var name = escapeJoinStyleHtml(field.name),
			req = field.required ? '<i class="sg-req">*</i>' : '',
			focus = (field.focus || idx === 0) ? ' focus' : '',
			placeholder = name + (field.required && mode == 'plain' ? req : '');

		if(mode == 'label') {
			return '<div class="sg-lb">' + name + req + '</div><div class="sg-in' + focus + '"><span class="sg-ph">' + name + escapeJoinStyleHtml(joinStyleText.input_suffix || '') + '</span></div>';
		}

		if(mode == 'line') {
			return '<div class="sg-lb">' + name + req + '</div><div class="sg-in' + focus + '"><span class="sg-ph">' + name + escapeJoinStyleHtml(joinStyleText.input_suffix || '') + '</span></div>';
		}

		return '<div class="sg-in' + focus + '"><span class="sg-ph">' + placeholder + '</span></div>';
	}

	function renderJoinStyleCaptcha(mode) {
		if(!$('#join-captcha').prop('checked')) return '';

		return '<div class="sg-cap"><span class="sg-cap-img"><svg viewBox="0 0 112 46" xmlns="http://www.w3.org/2000/svg"><rect width="112" height="46" fill="#fff"/><path d="M6 30 C28 8, 45 43, 70 16 S103 32, 108 13" fill="none" stroke="#b8c0cc" stroke-width="2"/><path d="M8 12 L104 36 M12 39 L96 8" stroke="#e1e5eb" stroke-width="1"/><text x="19" y="29" fill="#596273" font-size="18" font-family="Arial" font-weight="700">A7K9</text></svg></span><span class="sg-cap-r"><span class="sg-in"><span class="sg-ph">' + escapeJoinStyleHtml(joinStyleText.captcha_ph) + '</span></span><a class="sg-cap-re">' + escapeJoinStyleHtml(joinStyleText.captcha_refresh) + '</a></span></div>';
	}

	function renderJoinStyleFields(mode, fields, includeCaptcha) {
		fields = fields || getJoinStyleFields();
		if(typeof includeCaptcha == 'undefined') includeCaptcha = true;

		var html = '',
			i;

		for(i = 0; i < fields.length; i++) {
			html += renderJoinStyleField(fields[i], mode, i);
			if(fields[i].type == 'password') html += '<div class="sg-help">' + joinStyleText.help + '</div>';
		}
		if(includeCaptcha) html += renderJoinStyleCaptcha(mode);

		return html;
	}

	function renderJoinStyleGroup(title, fields) {
		if(!fields.length) return '';

		var required = $.grep(fields, function(field) { return field.required; }).length > 0,
			badge = required ? joinStyleText.required : joinStyleText.optional,
			badgeClass = required ? '' : 'opt';

		return '<div class="sg-grp"><div class="sg-gh"><i></i>' + escapeJoinStyleHtml(title) + '<em class="' + badgeClass + '">' + escapeJoinStyleHtml(badge) + '</em></div>' + renderJoinStyleFields('label', fields, false) + '</div>';
	}

	function renderJoinStyleS4Left(editable) {
		var titleAttr = editable ? ' contenteditable="true" spellcheck="false" data-sg-edit="s4_title"' : '',
			descAttr = editable ? ' contenteditable="true" spellcheck="false" data-sg-edit="s4_desc"' : '',
			html = '<div class="sg-left"><h3 class="sg-ed"' + titleAttr + '>' + joinStyleNl2br(joinStyleS4.title) + '</h3><p class="sg-ed"' + descAttr + '>' + joinStyleNl2br(joinStyleS4.desc) + '</p>',
			bullets = normalizeJoinStyleBullets(joinStyleS4.bullets, []),
			empty = bullets.length ? '' : ' is-empty',
			i;

		html += '<div class="sg-bul' + empty + '">';
		for(i = 0; i < bullets.length; i++) {
			html += '<span class="sg-bulrow" data-sg-bullet-row="' + i + '"><i>&#10003;</i><em' + (editable ? ' class="sg-ed" contenteditable="true" spellcheck="false" data-sg-bullet="' + i + '"' : '') + '>' + escapeJoinStyleHtml(bullets[i]) + '</em>';
			if(editable) html += '<button type="button" class="sg-bul-del" data-sg-bullet-del="' + i + '" title="' + escapeJoinStyleHtml(joinStyleText.delete) + '"><svg viewBox="0 0 20 20" fill="none"><path d="M5 5l10 10M15 5L5 15" stroke-width="2" stroke-linecap="round"/></svg></button>';
			html += '</span>';
		}
		if(editable) html += '<span class="sg-bul-add"><i>+</i><em>' + escapeJoinStyleHtml(joinStyleText.add_bullet) + '</em></span>';
		html += '</div></div>';

		return html;
	}

	function renderJoinStyleMarkup(style, editable) {
		style = normalizeJoinStyleClient(style);
		var vars = getJoinStyleCssVars(),
			fieldsLabel = renderJoinStyleFields('label'),
			fieldsLine = renderJoinStyleFields('line'),
			fieldsPlain = renderJoinStyleFields('plain'),
			title = escapeJoinStyleHtml(joinStyleText.title),
			sub = escapeJoinStyleHtml(joinStyleText.sub),
			button = escapeJoinStyleHtml(joinStyleText.button);

		if(style == 's2') {
			return '<div class="sg-root sg-s2" style="' + vars + '"><div class="sg-card"><h2 class="sg-title">' + title + '</h2><p class="sg-sub">' + sub + '</p>' + fieldsLabel + '<div class="sg-btn">' + button + '</div><p class="sg-agree">' + joinStyleText.agree + '</p><p class="sg-login">' + joinStyleText.login + '</p></div></div>';
		}

		if(style == 's3') {
			return '<div class="sg-root sg-s3" style="' + vars + '"><h2 class="sg-title">' + title + '<i></i></h2><p class="sg-sub">' + sub + '</p>' + fieldsLine + '<div class="sg-btn">' + button + '</div><p class="sg-agree">' + joinStyleText.agree + '</p><p class="sg-login">' + joinStyleText.login + '</p></div>';
		}

		if(style == 's4') {
			return '<div class="sg-root sg-s4" style="' + vars + '">' + renderJoinStyleS4Left(editable) + '<div class="sg-right"><h2 class="sg-title">' + title + '</h2><p class="sg-sub">' + sub + '</p>' + fieldsPlain + '<div class="sg-btn">' + button + '</div><p class="sg-agree">' + joinStyleText.agree + '</p><p class="sg-login">' + joinStyleText.login + '</p></div></div>';
		}

		if(style == 's5') {
			var groups = getJoinStyleFieldGroups(),
				groupHtml = renderJoinStyleGroup(joinStyleText.account, groups.account);

			groupHtml += renderJoinStyleGroup(joinStyleText.basic, groups.basic);
			groupHtml += renderJoinStyleGroup(joinStyleText.extra, groups.extra);
			groupHtml += renderJoinStyleCaptcha('label');

			return '<div class="sg-root sg-s5" style="' + vars + '"><h2 class="sg-title">' + title + '</h2><p class="sg-sub">' + sub + '</p>' + groupHtml + '<div class="sg-btn">' + button + '</div><p class="sg-agree">' + joinStyleText.agree + '</p><p class="sg-login">' + joinStyleText.login + '</p></div>';
		}

		return '<div class="sg-root sg-s1" style="' + vars + '"><h2 class="sg-title">' + title + '</h2><p class="sg-sub">' + sub + '</p>' + fieldsPlain + '<div class="sg-btn">' + button + '</div><div class="sg-hr"></div><p class="sg-agree">' + joinStyleText.agree + '</p><p class="sg-login">' + joinStyleText.login + '</p></div>';
	}

	function renderJoinStyleColorGroup(type, label, colors, value, chipClass) {
		var html = '<div class="sgv-tgrp"><span class="sgv-tlb">' + escapeJoinStyleHtml(label) + '</span><span class="sgv-tsw">',
			i, color, active;

		for(i = 0; i < colors.length; i++) {
			color = normalizeJoinStyleHex(colors[i], value);
			active = (color == value) ? ' on' : '';
			html += '<button type="button" class="sg-sw' + active + '" data-sg-color-type="' + type + '" data-sg-color="' + color + '" style="background:' + color + '" title="' + color + '"></button>';
		}
		html += '<label class="sg-sw sg-sw-custom" title="' + escapeJoinStyleHtml(joinStyleText.custom_color) + '"><input type="color" data-sg-color-type="' + type + '" value="' + value + '"></label></span>';
		html += '<span class="sg-hexwrap"><span class="' + chipClass + '"></span><input type="text" class="sg-hex" data-sg-color-type="' + type + '" value="' + value + '"></span></div>';

		return html;
	}

	function renderJoinStyleTools() {
		return '<div class="sgv-tools" style="' + getJoinStyleCssVars() + '">' + renderJoinStyleColorGroup('point', joinStyleText.point, joinStylePalette, joinStylePoint, 'sg-hexchip') + '<div class="sgv-tdiv"></div>' + renderJoinStyleColorGroup('bg', joinStyleText.bg, joinStyleBgPalette, joinStyleBg, 'sg-bgchip') + '</div>';
	}

	function renderJoinStylePreview() {
		var $stage = $('#join-style-preview-stage'),
			darkClass = isDarkJoinStyleBg(joinStyleBg) ? ' sg-on-dark' : '';

		if(!$stage.length) return false;

		$stage.html(renderJoinStyleTools() + '<div class="sgv-page' + darkClass + '" style="' + getJoinStyleCssVars() + '"><div class="sgv-nav-bar"><div class="sgv-nav-inner"><div class="sgv-logo">CL Shop</div><div class="sgv-menu"><span class="on">Join</span><span>Shop</span><span>Board</span></div><div class="sgv-mright"><span>Login</span><b>Join</b></div></div></div><div class="sgv-body">' + renderJoinStyleMarkup(joinStylePreviewViewing, true) + '</div><div class="sgv-site-foot">' + escapeJoinStyleHtml(joinStyleText.footer) + '</div></div>');
		updateJoinStylePreviewText();
	}

	function renderJoinStyleCards() {
		getJoinStyleSection().find('.signup-style-card').each(function() {
			var $card = $(this),
				style = normalizeJoinStyleClient($card.attr('data-style'));

			$card.find('.signup-style-thumb').html(renderJoinStyleMarkup(style, false));
		});
	}

	function updateJoinStylePreviewText() {
		var $modal = getJoinStyleModal(),
			info = getJoinStyleInfo(joinStylePreviewViewing),
			total = getJoinStyleSection().find('.signup-style-card').length || 5,
			apply_text = $modal.attr('data-apply-text') || joinStyleText.apply,
			current_text = $modal.attr('data-current-text') || joinStyleText.current,
			check_current = !hasJoinStyleChanges(joinStylePreviewViewing);

		$('#join-style-preview-name').text(info.num + '. ' + info.name);
		$('#join-style-preview-desc').text(info.desc);
		$('#join-style-preview-index').text(info.index + ' / ' + total);
		$('#join-style-preview-apply').toggleClass('on', check_current).text(check_current ? current_text : apply_text);
	}

	function applyJoinStyleServerSettings(settings, fallbackStyle) {
		var defaults = getJoinStyleDefaultSettings(),
			checkCustomized = (settings && settings.customized) ? true : false;

		if(settings) {
			joinStylePoint = normalizeJoinStyleHex(checkCustomized ? settings.point : defaults.point, defaults.point);
			joinStyleBg = normalizeJoinStyleHex(checkCustomized ? settings.bg : defaults.bg, defaults.bg);
			joinStyleS4.title = normalizeJoinStylePlainText(checkCustomized ? settings.s4_title : defaults.s4_title, 80, defaults.s4_title);
			joinStyleS4.desc = normalizeJoinStylePlainText(checkCustomized ? settings.s4_desc : defaults.s4_desc, 120, defaults.s4_desc);
			joinStyleS4.bullets = normalizeJoinStyleBullets(checkCustomized ? settings.s4_bullets : defaults.s4_bullets, defaults.s4_bullets);
			joinStylePrev = normalizeJoinStyleClient(settings.style || fallbackStyle);
		} else {
			joinStylePrev = normalizeJoinStyleClient(fallbackStyle);
		}

		joinStyleSavedState = getJoinStyleState(joinStylePrev);
	}

	function getJoinStyleSaveData(val, includeOptions) {
		var data = { sid : SID, key : 'join_style', val : normalizeJoinStyleClient(val) };

		if(includeOptions) {
			data.point = joinStylePoint;
			data.bg = joinStyleBg;
			data.s4_title = normalizeJoinStylePlainText(joinStyleS4.title, 80, '');
			data.s4_desc = normalizeJoinStylePlainText(joinStyleS4.desc, 120, '');
			data.s4_bullets = (window.JSON && JSON.stringify) ? JSON.stringify(normalizeJoinStyleBullets(joinStyleS4.bullets, [])) : '[]';
		}

		return data;
	}

	function saveJoinStyle(val, includeOptions, callback) {
		var $section = getJoinStyleSection(),
			prev = joinStylePrev;

		if(typeof includeOptions == 'function') {
			callback = includeOptions;
			includeOptions = false;
		}

		val = normalizeJoinStyleClient(val);
		if(!includeOptions && val == prev) {
			if(typeof callback == 'function') callback(true, val);
			return false;
		}
		if(includeOptions && !hasJoinStyleChanges(val)) {
			if(typeof callback == 'function') callback(true, val);
			return false;
		}

		setJoinStyleActive($section, val);

		$.ajax({
			type: 'POST',
			url: '/umember/update/type/condition',
			data: getJoinStyleSaveData(val, includeOptions),
			dataType: 'json',
			async: true,
			success: function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					joinStylePrev = setJoinStyleActive($section, prev);
					alert(data.error);
					return false;
				}

				applyJoinStyleServerSettings((data && data.settings) ? data.settings : null, (typeof data.val != 'undefined' && data.val) ? data.val : val);
				joinStylePrev = setJoinStyleActive($section, joinStylePrev);
				renderJoinStyleCards();
				updateJoinStylePreviewText();
				if(typeof mngShowToast == 'function') mngShowToast('check', $.lang[LANG]['manager.check.save.text'], $section);
				if(typeof callback == 'function') callback(true, joinStylePrev);
			},
			error: function() {
				joinStylePrev = setJoinStyleActive($section, prev);
				alert('error!');
				if(typeof callback == 'function') callback(false, prev);
				return false;
			}
		});
	}

	var joinStylePreviewAnchor = null;

	function syncJoinStylePreviewViewport() {
		var $modal = getJoinStyleModal();
		if(!$('body').hasClass('cl-dashboard-redesign-page') || !$modal.hasClass('open')) return;
		var viewport = window.visualViewport;
		var modal = $modal[0];
		modal.style.setProperty('--join-preview-top', (viewport ? viewport.offsetTop : 0) + 'px');
		modal.style.setProperty('--join-preview-left', (viewport ? viewport.offsetLeft : 0) + 'px');
		modal.style.setProperty('--join-preview-width', (viewport ? viewport.width : window.innerWidth) + 'px');
		modal.style.setProperty('--join-preview-height', (viewport ? viewport.height : window.innerHeight) + 'px');
	}

	function openJoinStylePreviewModal(style) {
		var $modal = getJoinStyleModal();
		if(!$modal.length) return false;

		// 페이지 스크롤/transform의 영향을 받지 않도록 미리보기를 최상위에 표시한다.
		if($('body').hasClass('cl-dashboard-redesign-page') && !joinStylePreviewAnchor) {
			joinStylePreviewAnchor = document.createComment('join-style-preview');
			$modal[0].parentNode.insertBefore(joinStylePreviewAnchor, $modal[0]);
			$modal.appendTo(document.body);
		}
		joinStylePreviewViewing = normalizeJoinStyleClient(style || joinStylePrev);
		$modal.addClass('open');
		$('body').addClass('join-style-preview-open');
		syncJoinStylePreviewViewport();
		window.addEventListener('resize', syncJoinStylePreviewViewport);
		if(window.visualViewport) {
			window.visualViewport.addEventListener('resize', syncJoinStylePreviewViewport);
			window.visualViewport.addEventListener('scroll', syncJoinStylePreviewViewport);
		}
		renderJoinStylePreview();
	}

	function closeJoinStylePreviewModal() {
		var $modal = getJoinStyleModal();
		$modal.removeClass('open');
		$('body').removeClass('join-style-preview-open');
		window.removeEventListener('resize', syncJoinStylePreviewViewport);
		if(window.visualViewport) {
			window.visualViewport.removeEventListener('resize', syncJoinStylePreviewViewport);
			window.visualViewport.removeEventListener('scroll', syncJoinStylePreviewViewport);
		}
		if(joinStylePreviewAnchor && joinStylePreviewAnchor.parentNode) {
			joinStylePreviewAnchor.parentNode.replaceChild($modal[0], joinStylePreviewAnchor);
		}
		joinStylePreviewAnchor = null;
	}

	function stepJoinStylePreview(step) {
		var idx = $.inArray(normalizeJoinStyleClient(joinStylePreviewViewing), joinStyleKeys);

		idx = idx + step;
		if(idx < 0) idx = joinStyleKeys.length - 1;
		if(idx >= joinStyleKeys.length) idx = 0;

		joinStylePreviewViewing = joinStyleKeys[idx];
		renderJoinStylePreview();
	}

	function updateJoinStyleColor(type, color) {
		color = normalizeJoinStyleHex(color, (type == 'bg') ? joinStyleBg : joinStylePoint);
		if(type == 'bg') joinStyleBg = color;
		else joinStylePoint = color;

		renderJoinStyleCards();
		renderJoinStylePreview();
	}

	function refreshJoinStylePreviews() {
		renderJoinStyleCards();
		if(getJoinStyleModal().hasClass('open')) renderJoinStylePreview();
		else updateJoinStylePreviewText();
	}

	applyJoinStyleServerSettings(joinStyleInitialSettings, joinStylePrev);
	setJoinStyleActive(getJoinStyleSection(), joinStylePrev);
	renderJoinStyleCards();
	window.refreshJoinStylePreviews = refreshJoinStylePreviews;

	$(document).on('click', '.signup-style-card', function () {
		var $card = $(this);
		if($card.prop('disabled') || $card.hasClass('member_disabled')) return false;

		saveJoinStyle($card.attr('data-style'), false);
		return false;
	});

	$(document).on('click', '.signup-style-preview-button', function(e) {
		e.preventDefault();
		e.stopImmediatePropagation();

		if($(this).prop('disabled') || $(this).hasClass('member_disabled')) return false;
		openJoinStylePreviewModal($('.signup-style-card.on').attr('data-style') || joinStylePrev);

		return false;
	});

	$(document).on('click', '.join-style-preview-close', function() {
		closeJoinStylePreviewModal();
		return false;
	});

	$(document).on('click', '#join-style-preview-modal', function(e) {
		if(e.target === this && !window.ClDashboardModal.hasEditableField(this)) closeJoinStylePreviewModal();
	});

	$(document).on('click', '.join-style-preview-step', function() {
		stepJoinStylePreview(parseInt($(this).attr('data-step'), 10));
		return false;
	});

	$(document).on('click', '#join-style-preview-apply', function() {
		if($(this).hasClass('on')) return false;

		saveJoinStyle(joinStylePreviewViewing, true, function(success, savedVal) {
			if(success) {
				joinStylePreviewViewing = savedVal;
				renderJoinStylePreview();
			}
		});

		return false;
	});

	$(document).on('click', '.sg-sw[data-sg-color-type]', function() {
		updateJoinStyleColor($(this).attr('data-sg-color-type'), $(this).attr('data-sg-color'));
		return false;
	});

	$(document).on('change input', '.sg-sw-custom input[type="color"]', function() {
		updateJoinStyleColor($(this).attr('data-sg-color-type'), $(this).val());
	});

	$(document).on('change keyup', '.sg-hex', function(e) {
		var val = $(this).val();
		if(e.type == 'keyup' && !/^#?[0-9a-fA-F]{6}$/.test(val)) return;
		updateJoinStyleColor($(this).attr('data-sg-color-type'), val);
	});

	$(document).on('input blur', '.join-style-preview-stage [data-sg-edit]', function(e) {
		var key = $(this).attr('data-sg-edit'),
			text = getJoinStyleEditableText($(this));

		if(key == 's4_title') joinStyleS4.title = normalizeJoinStylePlainText(text, 80, '');
		else if(key == 's4_desc') joinStyleS4.desc = normalizeJoinStylePlainText(text, 120, '');

		renderJoinStyleCards();
		updateJoinStylePreviewText();
		if(e.type == 'blur') renderJoinStylePreview();
	});

	$(document).on('input blur', '.join-style-preview-stage [data-sg-bullet]', function(e) {
		var idx = parseInt($(this).attr('data-sg-bullet'), 10),
			text = normalizeJoinStylePlainText(getJoinStyleEditableText($(this)), 40, '');

		if(!isNaN(idx)) joinStyleS4.bullets[idx] = text;
		if(e.type == 'blur' && !text && !isNaN(idx)) {
			joinStyleS4.bullets.splice(idx, 1);
			renderJoinStylePreview();
		}
		renderJoinStyleCards();
		updateJoinStylePreviewText();
	});

	$(document).on('click', '.sg-bul-del', function() {
		var idx = parseInt($(this).attr('data-sg-bullet-del'), 10);
		if(!isNaN(idx)) joinStyleS4.bullets.splice(idx, 1);
		renderJoinStyleCards();
		renderJoinStylePreview();
		return false;
	});

	$(document).on('click', '.sg-bul-add', function() {
		var idx = joinStyleS4.bullets.length;
		if(idx >= 5) return false;

		joinStyleS4.bullets.push(joinStyleText.new_bullet);
		renderJoinStyleCards();
		renderJoinStylePreview();
		setTimeout(function() {
			$('.join-style-preview-stage [data-sg-bullet="' + idx + '"]').focus();
		}, 0);
		return false;
	});

	$(document).on('change.joinStylePreview click.joinStylePreview', '#join-captcha, .collection-item-used, .collection-item-optional', function() {
		setTimeout(refreshJoinStylePreviews, 50);
	});

	$(document).on('click.joinStylePreview', '.jcol-btn-save, .jcol-btn-cancel, .collection-delete, .collection-add', function() {
		setTimeout(refreshJoinStylePreviews, 350);
	});

	$(document).on('keydown.joinStylePreview', function(e) {
		if(!getJoinStyleModal().hasClass('open')) return;

		if(e.keyCode == 27) closeJoinStylePreviewModal();
		else if(e.keyCode == 37 && !$(e.target).is('[contenteditable="true"], input')) stepJoinStylePreview(-1);
		else if(e.keyCode == 39 && !$(e.target).is('[contenteditable="true"], input')) stepJoinStylePreview(1);
	});

	$(document).off('click', '.mng-settings[data-type="collection"] .collection-item-used, .mng-settings[data-type="collection"] .collection-item-optional')
			   .on('click', '.mng-settings[data-type="collection"] .collection-item-used, .mng-settings[data-type="collection"] .collection-item-optional', function() {
		if($(this).closest('.checkboxs').hasClass('disabled')) {
			var modal = $(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['manager.check.collection.required.message'], true, false, '', 'ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0');
			return false;
		}

		var cl_val = $(this).prop('checked'),
			item_seq = $(this).parents('.collection-item').attr('data-seq'),
			jcol_name = $(this).parents('.collection-item').find('.collection-name').text(),
			update_data = {},
			jcol_data = {},
			d_index = 0,
			check_class = $(this).attr('class').replace(/collection-item-/gi,'');

		check_class = (check_class=='optional') ? 'require' : check_class;
				
		jcol_data[0] = {
			seq : item_seq,
			[check_class] : cl_val.toString()
		}

		if (check_class === 'used' && cl_val.toString() === 'false' && $(this).closest('.use-option-check').find('.collection-item-optional').prop('checked') === true) {
			jcol_data[0]['require'] = 'false';
			$(this).closest('.use-option-check').find('.collection-item-optional').prop('checked', false);
		}
		if (check_class === 'require' && cl_val.toString() === 'true' && $(this).closest('.use-option-check').find('.collection-item-used').prop('checked') === false) {
			jcol_data[0]['used'] = 'true';
			$(this).closest('.use-option-check').find('.collection-item-used').prop('checked', true);
		}
		
		$.ajax({
			type: 'POST',
			url: '/umember/setJoinCollections/type/jcol_update',
			data: { sid: SID, update_data: jcol_data },
			dataType: 'json',
			async: true,
			success: function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}

				var slog_val = check_class+'.'+cl_val.toString(),
					slog_field = {'field_name':jcol_name};
				setSiteLogs('um.config.collection.new',slog_val,slog_field,'um.config.collection.new');
			},
			complete: function () {
				$.processOFF();
			}
		});
	});
	
	$('.cl-s-join-collections-etcwrap[data-jcoltype="memo"] textarea').live({
		focus : function(e){
			$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').addClass('etc-mouseEnter');
			if($(this).val()) {
				$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('textarea-active').addClass('textarea-active');
			} else {
				$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('textarea-active');
			}
		},
		focusout : function(e) {
			$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('etc-mouseEnter');
			$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('textarea-active-text').addClass('textarea-active-text');
			if($(this).val()) {
				$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('textarea-active').addClass('textarea-active');
			} else {
				$(this).parents('.cl-s-join-collections-etcwrap').find('.cl-s-etc').removeClass('textarea-active');
			}
		}
		
	});

	$('.mng-member .mng-settings[data-type="collection"] .collection-add').live('click',function() {

		if($('.mng-member .collection-content').find('.collection-item.additem').length>0) {
			return false;
		}
		// if($('.mng-member .collection-content').find('.collection-update').length>0) {
		// 	$('.mng-member .collection-content .collection-update').find('input').focus();
		// 	return false;
		// }
	
		if($('.mng-member .collection-content').find('.collection-item').length==15) $(this).hide();
		if($('.mng-member .collection-content').find('.collection-item').length>16) {
			var modal = $(this).showModalFlat('DELETE FIELD', $.lang[LANG]['manager.join.cl.item.max-add'], true, false, '', 'ok');
			return false;
		}

		var cl_etc_arr = $('.mng-member .collection-content .collection-item').map(function() { 
							var cl_type = $(this).attr('data-type');
							if(cl_type.match(/^etc/)) return cl_type.replace('etc','');
						}).get().sort(),
			cl_etc = $('.collection-content .collection-item').length-6;

		for (var i = 0; i < 10; i++) {
			if(typeof cl_etc_arr[i] == 'undefined' || parseInt(cl_etc_arr[i]) != (i+1) ) {
				cl_etc = i+1; 
				break;
			}
		}

		var str = collectionItem('',cl_etc);
		
        $('.mng-member .collection-content').append(str)
		
		
		$('.mng-member .collection-content').find('.collection-item[data-etc="' + cl_etc + '"] .collection-edit').click();
		$('.collection-type-selectbox select[name="jcollection-select-type"]').selectpicker();		
		
		$('.collection-item.additem').find('.collection-config').removeClass('hide').addClass('hide');
		collectionSortable('.mng-member .collection-item');
		
	});


	

    $(document).on('click', '.mng-member .mng-settings[data-type="collection"] .collection-edit', function() {
		if ($(this).closest('.ss_user_noActive, .member_disabled').length || $(this).closest('.collection-item').hasClass('fix')) return false;
		if($('.mng-member .collection-content').find('.collection-update').length > 0 ) {
			return false;
		}
		var selectCl = $(this).closest('.collection-item'),
			cl_name = selectCl.find('.collection-name').text(),
			input_text = addCollectionInput(cl_name);

		selectCl.removeClass('collection-status-edit').addClass('collection-status-edit');
		$('.mng-member .collection-content').removeClass('collection-status-disabled').addClass('collection-status-disabled');
		$(this).parents('.collection-item').siblings().find('.collection-config > .icons').removeClass('hide').addClass('hide');
		// $(input_text).prependTo(selectCl.find('.collection-info'));
		// $(input_text).prependTo(selectCl);

		// $(this).parents('.collection-item').find('.collection-info .collection-name').hide();
		// $('.mng-member .collection-content').find('.collection-item').css('pointer-events','none');
		// $('.mng-member .collection-content').find('.collection-update-cancel, .collection-update-save, .collection-update-name').css('pointer-events','auto');
		// $('.mng-member .collection-update .collection-update-name').focus();
		if (selectCl.closest('#cl-member-signup-settings-page').length) {
			collectionSortable();
		} else {
			$('#join-collections,#mjoin-collections').sortable({cancel: '.collection-item' });
		}
	});

	$(document).on('click', '.mng-member .mng-settings[data-type="collection"] .collection-delete', function() {
		if ($(this).closest('.ss_user_noActive, .member_disabled, .collection-status-disabled').length || $(this).closest('.collection-item').hasClass('fix')) return false;
		var selectCl = $(this).closest('.collection-item'),
			cl_etc = (typeof selectCl.attr('data-etc') != 'undefined' && selectCl.attr('data-etc')) ? selectCl.attr('data-etc') : '',
			cl_field = 'etc' + cl_etc,
			cl_name = selectCl.find('.collection-name').text(),
			item_seq = $(this).parents('.collection-item').attr('data-seq');

		var del_modal = $(this).showModalFlat($.lang[LANG]['manager.join.cl.item.delete.title'], $.lang[LANG]['manager.join.cl.item.delete'], true, true, function() {
			selectCl.addClass('delete_item');

			$.processON();

			$.ajax({
				type: 'POST',
				url: '/umember/setJoinCollections/type/jcol_delete',
				data: { sid: SID, d_seq : item_seq },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						alert(data.error);
						return false;
					}
			
					$('.mng-member .collection-content').find('.collection-item[data-etc="'+cl_etc+'"]').remove();
					if($('.mng-member .collection-content').find('.collection-item').length<16) {
						$('.mng-member .collection-add').show();
					}
					
					del_modal.modal('hide');

					setSiteLogs('um.config.collection','delete',{'field_name':cl_name,'field':cl_field},'um.config.collection');

				},
				complete: function () {
					$.processOFF();
				}
			});
		}, 'cancel',$.lang[LANG]['manager.join.cl.item.delete.btn.delete'],'cl-cmmodal cl-s-btn w440 cl-p130 cl-p0 cl-member-danger cl-member-collection-delete-modal');
	});


	$('.mng-member .mng-settings[data-type="collection"] .collection-update-cancel').live('click', function() {
		if($('.mng-member .collection-content').find('.collection-item').length<16) $('.mng-member .collection-add').show();
		if(!$(this).closest('.collection-item').find('.collection-name').text()) {
			$(this).closest('.collection-item').remove();
		}
		$(this).parents('.collection-item').find('.collection-info .collection-name').show();
		$('.mng-member .collection-content').find('.config-error').remove();
		$('.mng-member .collection-content').find('.collection-item').removeAttr('style');
		$(this).closest('.collection-update').remove();
		collectionSortable();
	});

	$('.mng-member .collection-update-save').live('click', function(e) {
		var selectCl = $(this).closest('.collection-item'),
			cl_etc = (typeof selectCl.attr('data-etc') != 'undefined' && selectCl.attr('data-etc')) ? selectCl.attr('data-etc') : '',
			cl_field = 'etc' + cl_etc,
			cl_type = selectCl.find('.collection-item-type-select').val(),
			cl_name = selectCl.find('.collection-update-name').val().trim(),
			cl_prev = selectCl.find('.collection-name').text().trim(),
			regexp = /^[ㄱ-ㅎ가-힣ㅏ-ㅣa-zA-Z0-9\# ]+$/i,
			error_str = '';


		$('.collection-content .config-error').remove();
		$(this).parents('.collection-item').find('.collection-info .collection-name').show();

		if(cl_prev == cl_name) {
			if(selectCl.hasClass('additem')) {
				error_str = $.lang[LANG]['manager.join.cl.item.name.enter'];
			} else {
				$('.collection-content').find('.collection-item').removeAttr('style');
				$('.collection-content').find('.collection-update').remove();
				return false;
			}
		}


		if(cl_name.length == 0) error_str = $.lang[LANG]['board.enter-group-name'];
		else if(checkEmojis(cl_name)) error_str = $.lang[LANG]['config.unable.emoji'];
		else if(!regexp.test(cl_name)) error_str = $.lang[LANG]['board.allowed-chars'];
		else if(cl_name.length>20) error_str = $.lang[LANG]['board.enter-max-chars'];
		else if(cl_prev == cl_name) {
			if(selectCl.hasClass('additem')) {
				error_str = $.lang[LANG]['manager.join.cl.item.name.enter'];
			} else {
				$('.collection-content').find('.collection-item').removeAttr('style');
				$('.collection-content').find('.collection-update').remove();
				return false;
			}
		} else {
			var cl_name_list = $('.collection-content').find('.collection-name').map(function() { return $(this).text().trim(); }).get();
			if($.inArray(cl_name,cl_name_list) > -1) {
				error_str = $.lang[LANG]['manager.join.cl.item.name.inuse'];
			}
		}

		if(error_str.length > 0) {
			e.preventDefault();
			$(this).parents('.collection-item').find('.collection-info .collection-name').hide();
			selectCl.append('<div class="config-error collection-edit">' + error_str + '</div>');
			return false;
		}
			
		var collections = {};
		$('.mng-member .collection-content').children('.collection-item').each(function() {
			var field = $(this).attr('data-type'),
				name = (field == cl_field) ? cl_name : $(this).find('.collection-name').text().trim(),
				type = (field == cl_field) ? cl_type : $(this).find('.collection-item-type-select').val(),
				used = $(this).find('.collection-item-used').prop('checked'),
				optional = $(this).find('.collection-item-optional').prop('checked');

			collections[field] = {
				'used'	: used,
				'optional'	: optional,
				'name'	: name,
				'type'	: type
			};
		});
		
		$.ajax({
			type: 'POST',
			url: '/umember/update/type/condition',
			data: { sid: SID, key: 'collections_all', val: JSON.stringify(collections) },
			dataType: 'json',
			async: true,
			success: function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}

				if(selectCl.hasClass('additem')) {
					selectCl.removeClass('additem');
					selectCl.find('#collection-item-used-additem').removeAttr('id').attr('id','collection-item-used-'+cl_field);
					// selectCl.find('label[for="collection-item-used-additem"]').removeAttr('for').attr('for','collection-item-used-'+cl_field);
					selectCl.find('#collection-item-optional-additem').removeAttr('id').attr('id','collection-item-optional-'+cl_field);
					// selectCl.find('label[for="collection-item-optional-additem"]').removeAttr('for').attr('for','collection-item-optional-'+cl_field);
				}
				selectCl.find('.collection-name').text(cl_name);

				$('.collection-content').find('.config-error').remove();
				$('.collection-content').find('.collection-item').removeAttr('style');
				selectCl.find('.collection-update').remove();
				collectionSortable();


				var checkAdd = (cl_prev == '') ? true : false,
					slog_val = (checkAdd) ? 'add' : 'edit',
					slog_field = (checkAdd) ? {'field_name':cl_name,'field':cl_field} : {'field_name':cl_prev,'field':cl_field,'before':cl_prev,'after':cl_name};
				setSiteLogs('um.config.collection',slog_val,slog_field,'um.config.collection');

			}
		});
	});


	$('#config-acces-terms, #config-privacy, #config-privacy-join, #config-privacy-nonmem, #config-description').live('blur', function(e) {
		var blur_id = $(this).attr('id'),
			key = blur_id.replace(/config-/gi,'').replace(/-/gi,'_'),
			val = $(this).val().trim(),
			mng_settings_el = $(this).closest('.mng-settings');

		if(key.charAt(0) == 'm') key = key.substring(1,key.length);

		$.ajax({
			type: 'POST',
			url: '/umember/update/type/condition',
			data: { sid : SID, key : key, val : val },
			dataType: 'json',
			async: true,
			success: function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					alert(data.error);
					return false;
				}
				mngShowToast('check', $.lang[LANG]['manager.check.save.text'] , mng_settings_el);

				if(typeof data.val  != 'undefined' && val == '') {
					$('#'+blur_id).val(data.val);
				}
			}
		});

	});


	/*가입 수집 항목 : type 변경 기능(추후) 사용되는 부분.*/
	$('.mng-settings[data-type="collection"] .collection-toggle').live('click', function() {
	    $(this).closest('.collection-item').toggleClass('item-content-open');
	    if($(this).closest('.collection-item').hasClass('item-content-open')) {
	        $(this).removeClass('fa-angle-down').addClass('fa-angle-up');
	        // $(this).closest('.collection-item').find('.collection-item-content').removeAttr('style');
	    } else {
	        $(this).removeClass('fa-angle-up').addClass('fa-angle-down');
	        // $(this).closest('.collection-item').find('.collection-item-content').css('display','none');
	    }
	});


    $('.mng-siteUM-modal .profile-image-wrap,#my-image-modal .profile-image-wrap').live({
		click: function() {
			var checkFirstStep = ($(this).find('#profileMyImg').length > 0) ? false : true;
			if(checkFirstStep) $('.mng-siteUM-modal .my-image-edit').click();
			else $('#profileUMFileupload').click();
		}
	});

    $('#profileUMFileupload').live({
		click: function() {
			
			var sid = $('#my-image-modal').attr('data-sid'),
				uid = $('#my-image-modal').attr('data-uid');

			$(this).fileupload({
				url: '/umember/update/type/myimage/sid/'+sid+'/uid/'+uid,
				dataType: 'json',
				pasteZone: null,
				async: true,
				add: function(e, data) {
					$('#loading').css('left','-100%');
					$.processON();
					data.submit();
				}, 
				done: function(e, data) {
					if(typeof data.result.error != 'undefined' && data.result.error) {
						alert(data.result.error);
						$('.progress .progress-bar').css('width','0%');
						$.processOFF();
						return;
					}
					if(data.result.src) {
						$('.profile-image-wrap .my-image').prop('src',data.result.src);
						if($('.dashboard._admin_dashboard').length > 0) $('#dashboard-image-top image').attr('xlink:href',data.result.src);
						if($('#mobile-nav').length > 0) $('#mobile-nav .login-profile img').prop('src',data.result.src);
					}
                    $.processOFF();
					$('#loading').css('left','50%');
				},
				progressall: function(e, data) {
					var progress = parseInt(data.loaded / data.total * 100, 10);
					$('.progress .progress-bar').css(
						'width',
						progress + '%'
					);
				},
			}).prop('disabled', !$.support.fileInput)
				.parent().addClass($.support.fileInput ? undefined : 'disabled');

		}
	});


	$('#uJoin').live('click', function() {
		var joinModal = $('#join-modal'),
			approval = $(this).attr('data-approval'),
			input_data = {};

		if($(this).closest('#join-modal-preview').length != 0) {
			$(this).showModalFlat('INFORMATION', $.lang[LANG]['manager.check.no-support.render-mode'], true, false, '', 'ok');
			return false; 
		}

		joinModal.find('.form-group').each(function(i) { 
			var inputEL = $(this).find('input.form-control'),
				errorEL = $(this).find('.error'),
				field 	= inputEL.attr('id').trim().replace(/input-/,''),
				val		= inputEL.val(), 
				optional = $(this).hasClass('optional'),
				empty_class = (optional && val.trim().length == 0) ? 'empty' : '',
				error_str =   (optional && val.trim().length == 0) ? $.lang[LANG]['manager.check.required.message'] : '';

			if(!error_str && val.trim().length > 0) {
				switch(field) {
					case 'password-checked': 
						if(joinModal.find('#input-password').val().trim() != val.trim()) {
							error_str = $.lang[LANG]['siteum.regexp.pw.invalid'];
						}
						break;

					default:
						if(typeof  COLLECTION_REGEX[field] != 'undefined' &&  COLLECTION_REGEX[field]) {
							var pattern = COLLECTION_REGEX[field]['pattern_j'],
								reg = new RegExp(pattern);
							if(!reg.test(val)) error_str = COLLECTION_REGEX[field]['error'];
						}
						break;
				}
			}


			if(error_str.length > 0) {
				if(errorEL.length > 0) errorEL.text(error_str);
				else $(this).append('<span class="error ' + empty_class + '">' + error_str + '</span>');

				if(joinModal.find('.focus').length == 0) inputEL.focus();
			} else {
				errorEL.remove();
				if(field == 'id') val = val.toLowerCase();
				if(field == 'password') val = hex_md5(val);
				if(field == 'email') val = val.toLowerCase();

				if(field != 'password-checked') input_data[field] = val;
			}

			input_data['wr_key'] = $("#wr_key").val();
		});

		if(!joinModal.find('.kcaptcha-wrap').hasClass('hide')) {
			var captcha = joinModal.find('#wr_key'),
				val = captcha.val(),
				captcha_error = captcha.next('label.error'),
				error_str = '';

			if( val.trim().length == 0 ) {
				error_str = $.lang[LANG]['manager.join.regexp.captcha'];
			} else if( val && !/^[0-9]{4}$/.test($.trim(val))) {
				error_str = $.lang[LANG]['manager.join.regexp.captcha.wrong'];
			} 

			if( error_str.length > 0 ) {
				if(captcha_error.length > 0) captcha_error.text(error_str);
				else captcha.after('<label class="error">' +  error_str + '</label>');
				
				if(joinModal.find('.focus').length == 0) captcha.focus();
			} else {
				captcha_error.remove();
			}
		}


		if(joinModal.find('.error').length == 0) {

			var sid = joinModal.attr('data-sid');
			$.post('/umember/join/update', { sid : sid, data : JSON.stringify(input_data) }, function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					$.each(data.error, function(key,str) {
						if(key == 'wr_key') {
							joinModal.find('#wr_key').next('label.error').remove();
							joinModal.find('#wr_key').after($('<label class="error">').text(str)).focus();
							load_kcaptcha();
							return;
						}
						if(joinModal.find('#input-'+key).length > 0 ) {
							joinModal.find('#input-'+key).focus();
							joinModal.find('#input-'+key).closest('.form-group').append('<span class="error">' + str + '</span>');
						} else { alert(str,'/manager/member'); return false; }
					});
					if(joinModal.find('.error').length > 0) return false;
				}
				
				if(typeof userSiteJoinCallback == 'function')
			    			userSiteJoinCallback();
			    		
				var okModal = $(this).showModalFlat('INFORMATION', $.lang[LANG]['manager.join.success.'+approval], true, false, '', $.lang[LANG]['config.close']);
				$.umember.joinModalInit();
				joinModal.modal('hide');
			},'json');

		}


	});


	$('.view-join-textarea').live('click', function() {
		var sid = $(this).closest('.modal-default').attr('data-sid'),
			type = $(this).attr('data-type').replace(/-/gi,'_');

		$.post('/umember/get/type/join', { sid : sid, field : type }, function(data) {
			if(typeof data.error != 'undefined' && data.error) {
				alert(data.error);
				return false;
			}

			$('#join-textarea').html(data);
			if($('#join-textarea').css('display') == 'none') $('#join-textarea').fadeIn();

		}, 'json');

	});


	$('#uLogin').live('click', function() {
		var loginModal = $('#login-modal'),
			input_data = {};

		loginModal.find('.form-group').each(function(i) { 
			var inputEL = $(this).find('input.form-control'),
				errorEL = $(this).find('.error'),
				field 	= inputEL.attr('id').trim().replace(/input-/,''),
				val		= inputEL.val(),
				error_str = (val.trim().length == 0) ? $.lang[LANG]['siteum.regexp.'+field+'.input'] : '';

			if(error_str.length > 0 ) {
				if(errorEL.length > 0) errorEL.text(error_str);
				else $(this).append('<span class="error">' + error_str + '</span>');

				if(loginModal.find('.focus').length == 0) inputEL.focus();
			} else {
				errorEL.remove();
				if(field == 'id') val = val.trim().toLowerCase();
				if(field == 'password') val = hex_md5(val);
				input_data[field] = val;
			}
		});

		if(loginModal.find('.error').length == 0) {

			var sid = loginModal.attr('data-sid');
			$.post('/umember/login/in', { sid : sid, data : JSON.stringify(input_data) }, function(data) {

				if(typeof data.error != 'undefined' && data.error) {
					$.each(data.error, function(key,str) {
						if(loginModal.find('#input-'+key).length > 0 ) {
							loginModal.find('#input-'+key).closest('.form-group').append('<span class="error">' + str + '</span>');
						} else { alert(str,'/manager/member'); return false; }
					});
					if(loginModal.find('.error').length > 0) return false;
				}

				$.umember.loginModalInit();
				$.umember.init();
				loginModal.modal('hide');

				if(data.member.check_login) {
					if(typeof data.ss_url != 'undefined' && data.ss_url) {
						$.each(data.ss_url, function(i,url) {
							$('.dsgn-body').after('<img class="auth-img" src="' + url + '">');
						});
					}

					if(typeof data.ga_uid != 'undefined' && data.ga_uid) {
						localStorage.setItem('googleAnalyticsUID'+sid, data.ga_uid);
					}
				}

				if($('.menu-lock-block').length > 0 || $('.forum-view').length > 0) location.reload(); 
				if($('.element[data-type="latest"]').find('.latest-table-loop').hasClass('latest-table-empty')) location.reload();
				if($('.element[data-type="forum"]').length > 0) {
					if( 
						$('.element[data-type="forum"]').find('.tpl-forum-list-title[data-option="S"]').length > 0 ||
						$('.element[data-type="forum"]').find('.container .table tr > td[colspan="10"]').length > 0 ||
						$('.element[data-type="forum"]').find('.tpl-forum-write:contains(login)').length > 0 
					) location.reload();
				}

				$('.gallery-item').each(function () {
					if ($(this).hasClass('nonePrice')) {
						location.reload();
					}
				});

			},'json');

		}

	});

	$('#uForgotID').live('click', function() {
		var forgotIDModal = $('#forgotid-modal'),
			input_data = '';

		var groupEL = forgotIDModal.find('.form-group'),
			errorEL = groupEL.find('.error'),
			val		= forgotIDModal.find('input.form-control').val(),
			regexp = /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
			error_str = (val.trim().length == 0) ? $.lang[LANG]['siteum.regexp.email.input'] : '';
		
		if(error_str.length == 0 &&  !regexp.test(val)) {
			error_str = $.lang[LANG]['siteum.regexp.check.email'];
		}

		if(error_str.length > 0 ) {
			if(errorEL.length > 0) errorEL.text(error_str);
			else groupEL.append('<span class="error">' + error_str + '</span>');
			
			groupEL.find('input').focus();
		} else {
			errorEL.remove();
			input_data = val.toLowerCase();
		}

		if(forgotIDModal.find('.error').length == 0) {

			$.post('/umember/password/forgot', { fn:'id', email:input_data }, function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					$.each(data.error, function(key,str) {
						if(forgotIDModal.find('#input-'+key).length > 0 ) {
							forgotIDModal.find('#input-'+key).closest('.form-group').append('<span class="error">' + str + '</span>');
							forgotIDModal.find('#input-'+key).focus();
						} else { return false; }
					});
					if(forgotIDModal.find('.error').length > 0) return false;
				}

				forgotIDModal.find('input.form-control').val('');
				var num = ((data.uid.length/3)*2).toFixed(0),
					uid = data.uid.substr(0,num);
				for(var i=0; i<(data.uid.length-num); i++) {
					uid += '*';
				}
				forgotIDModal.find('.modal-body').children(':not(.forgot-id-result)').css({'opacity':0.4});
				forgotIDModal.find('.modal-footer').children('button').css({'opacity':0.4, 'pointer-events':'none'});
				forgotIDModal.find('.modal-body').find('.forgot-id-result').text(uid);

			},'json');

		}

	});

	$('#uForgotPW').live('click', function() {
		var forgotPWModal = $('#forgotpw-modal'),
			input_data = {};

		forgotPWModal.find('.form-group').each(function(i) { 
			var inputEL = $(this).find('input.form-control'),
				errorEL = $(this).find('.error'),
				field 	= inputEL.attr('id').trim().replace(/input-/,''),
				val		= inputEL.val(),
				regexp = /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
				error_str = (val.trim().length == 0) ? $.lang[LANG]['siteum.regexp.'+field+'.input'] : '';
			
			if(error_str.length == 0 &&  field == 'email' && !regexp.test(val)) {
				error_str = $.lang[LANG]['siteum.regexp.check.email'];
			}

			if(error_str.length > 0 ) {
				if(errorEL.length > 0) errorEL.text(error_str);
				else $(this).append('<span class="error">' + error_str + '</span>');

				if(forgotPWModal.find('.focus').length == 0) inputEL.closest('.form-group').addClass('focus').find('input').focus();
			} else {
				errorEL.remove();
				input_data[field] = val.toLowerCase();
			}
		});

		if(forgotPWModal.find('.error').length == 0) {

			$.post('/umember/password/forgot', { fn:'pw', uid:input_data['id'], email:input_data['email'] }, function(data) {
				if(typeof data.error != 'undefined' && data.error) {
					$.each(data.error, function(key,str) {
						if(forgotPWModal.find('#input-'+key).length > 0 ) {
							forgotPWModal.find('#input-'+key).closest('.form-group').append('<span class="error">' + str + '</span>');
							forgotPWModal.find('#input-'+key).focus();
						} else { return false; }
					});
					if(forgotPWModal.find('.error').length > 0) return false;
				}
				forgotPWModal.find('input.form-control').val('');
				forgotPWModal.modal('hide');

				var modal = $(this).showModalFlat('INFORMATION', data.result, true, false, '', 'ok');
				// var modal = $(this).showModalFlat('INFORMATION', '<h3>이메일 발송 완료!</h3><p>비밀번호 재설정 링크 확인 및 변경을 위한 이메일을 확인하세요.</p>', true, false, '', 'ok');

			},'json');

		}

	});



	/* [Fixed menu link] Click*/
	$(` .siteUM .join, 
		.siteUM .login, 
		.siteUM .logout, 
		.siteUM .forgot-id, 
		.siteUM .forgot-pw, 
		.siteUM .dashboard, 
		.siteUM .mypage, 
		.siteUM-dmenu-wrap .mypage, 
		.siteUM-dmenu-wrap .logout, 
		.cl-fixed-menu#fixed-menu .logout.cl-umMenu,
		.cl-fixnav-item.loginout a.login,
		.cl-fixnav-item.loginout a.logout,
		.cl-nav .clnav-mobile-btn.mypage .cl-fixsubnav-item > a.dashboard,
		.cl-nav .clnav-mobile-btn.mypage .cl-fixsubnav-item > a.logout,
		.clnav-sidemobile .section-area.user > .login,
		.clnav-sidemobile .section-area.user > .logout,
		.clnav-sidemobile .cl-fixsubnav-item > a.logout,
		#mobile-nav .dashboard
	`).live({
		click: function(e) {
			e.preventDefault();

			if(typeof PAGE_MODE != 'undefined' && PAGE_MODE == 's' && property.SITEFIXEDLANG && property.SITEFIXEDLANG != LANG) {
				LANG = property.SITEFIXEDLANG;
			}
			var sid = (typeof SID != 'undefined' && SID) ? SID : property.SID;


			var possible_page = ['s', 'um'];
			if(typeof PAGE_MODE != 'undefined' && PAGE_MODE && $.inArray(PAGE_MODE,possible_page) == -1) {
				var str = (PAGE_MODE == 'r') ? $.lang[LANG]['manager.check.no-support.render-mode'] : $.lang[LANG]['manager.check.no-support.config-mode'];
				if($.clnav.check()) str = '';
				if(str != '') $(this).showModalFlat('INFORMATION',str,true,false,'','ok');
				return false;
			} else {

				var checkUAdminMode = ($('header').hasClass('_admin')) ? true : false,
					s_validtype = (typeof VALIDTYPE != 'undefined' && VALIDTYPE) ? VALIDTYPE : ((typeof property != 'undefined' && property) ? property.VALIDTYPE : ''),
					s_siteum = (typeof SITEUM != 'undefined' && SITEUM) ? SITEUM : ((typeof property != 'undefined' && property) ? property.SITEUM : -1),
					checkShoppingUM = (!checkUAdminMode && s_validtype == 'SM') ? true : false,
					service = (typeof SERVICE == 'undefined') ? ((typeof property == 'undefined') ? '' : property.SERVICE) : SERVICE,
					checkGabia = (service.indexOf('gabia') > -1) ? true : false;

				if($(this).hasClass('join')) {

					var mode = (typeof $(this).attr('data-preview') == 'undefined') ? '' : 'preview';
					if(mode == 'preview') {
						var checkUadmin = ($('.mng-dashboard').hasClass('_admin')) ? true : false,
							check_url = (checkUadmin) ? '/_admin/dashboard/checkDomainConnect' : '/dashboard/checkDomainConnect',
							domains_flag = false;
					    $.ajax({
					        url: check_url,
					        type:'post',
					        dataType:'json',
					        data:{'sid' : SID},
					        success:function(data) {

							var domain = sid + '.' + getServiceHost();
							if(!location.port && data.domains_active_list.length) {
								domain = data.domains_active_list[0].zone_domain;
							} else if(!location.port && checkUadmin) {
								domain = getServiceHost();
							}

							var http_str = (checkGabia) ? 'http://' : location.protocol + '//';
							window.open(http_str + domain + '/_register/preview', '_blank');
					        }
					    });
					} else {
						location.href = '/_register';
						return false;
					}

					/*
					if(checkShoppingUM) {
						location.href = '/_register';
						return false;
					}

					var mode = (typeof $(this).attr('data-preview') == 'undefined') ? '' : 'preview';
					var joinModal = $.umember.showJoinModal(sid,mode);
					*/
				} else if($(this).hasClass('login')) {

					location.href = (location.port) ? '/_login' : 'https://'+location.host+'/_login';
					return false;
					/*
					if($('#join-modal-preview').length > 0) {
			            $(this).showModalFlat('INFORMATION', $.lang[LANG]['manager.check.no-support.render-mode'], true, false, '', 'ok');
						return false;
					}

					if($('header').hasClass('_admin')) { //goto url -> uadmin login page
						if($(this).closest('#join-modal-preview').length >0) {
				            $(this).showModalFlat('INFORMATION', $.lang[LANG]['manager.check.no-support.render-mode'], true, false, '', 'ok');
							return false;
						}
						if(location.pathname == '/_admin') $('.flat-modal[class*="mng-"] .modal').modal('hide');
						else location.replace('/_admin');
						return false;
					}

					if(checkShoppingUM) {
						location.href = (location.port) ? '/_login' : 'https://'+location.host+'/_login';
						return false;
					}

					if(typeof s_siteum != 'undefined' && s_siteum > 0)  var loginModal = $.umember.showLoginModal(sid);
					else return false;
					*/
				} else if($(this).hasClass('forgot-id')) {
					/*
					var forgotIDModal = $.umember.showForgotIDModal(sid);
					*/
				} else if($(this).hasClass('forgot-pw')) {
					/*
					var forgotPWModal = $.umember.showForgotPWModal(sid);
					*/
				} else if($(this).hasClass('logout')) {
					$.getJSON('/umember/login/out', function(r) {
						if($.cookie('cert_popup') !== undefined) {
							$.removeCookie('cert_popup', true, { path: '/', expires: 12 * 60 * 60 * 1000 });
						}
						
			            if(typeof sid!='undefined' && sid) {
			            	if($.cookie('domainSet-next-'+sid) !== undefined) $.removeCookie('domainSet-next-'+sid, { path: '/' });  
			            }

						var load_url =  (typeof r.url != 'undefined' && r.url) ? r.url : '/';
						if($('header').hasClass('_admin')) location.href = load_url;
						else if(s_validtype == 'SM')  location.href = load_url;
						else location.reload();
					},'json');
				} else if($(this).hasClass('dashboard')) {
					$.getJSON('/umember/goDashboard', function(r) {
						if(typeof r.url != 'undefined' && r.url) location.href = r.url;
					},'json');
				} else if($(this).hasClass('mypage')) {
					if(checkUAdminMode) {
							location.replace('/_myinfo');			
					} else {
						if(s_validtype == 'BN') {
							location.replace('/_mypost');
						} else {
							location.replace('/_mypage');
						}
					}

					return false;
					/*
					if(checkShoppingUM && $(this).attr('href') == 'javascript:;') {
						location.replace('/_mypage');
						return false;
					}

					var mypageModal = $.umember.showMypageModal(sid);
					*/
				}
			}

		}
	});


	/*************************************************************************************************************************************member-config page END*/



	/*************************************************************************************************************************************member-list page START*/
	function initMemberListCustomSelects() {
		$('.mng-settings.memberlist[data-type="member-list"] .member-native-select').each(function() {
			var $select = $(this);
			if ($select.data('customSelectInit')) return;

			var selectId = $select.attr('id'),
				$custom = $('<div/>', { 'class': 'member-custom-select', 'data-target': selectId }),
				$button = $('<button/>', { 'class': 'member-custom-select-btn', 'type': 'button' }),
				$label = $('<span/>', { 'class': 'member-custom-select-label' }),
				$icon = $('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="M4 4 0 0h8z"/></svg>'),
				$list = $('<ul/>', { 'class': 'member-custom-select-list' });

			$select.find('option').each(function() {
				var $option = $(this),
					$item = $('<li/>', {
						'class': 'member-custom-select-option',
						'data-value': $option.val()
					}).text($option.text());

				if ($option.is(':selected')) {
					$item.addClass('active');
					$label.text($option.text());
				}
				$list.append($item);
			});

			$button.append($label, $icon);
			$custom.append($button, $list);
			$select.after($custom).data('customSelectInit', true);
		});
	}

	initMemberListCustomSelects();

	$(document).on('click', '.mng-settings.memberlist[data-type="member-list"] .member-custom-select-btn', function(e) {
		e.preventDefault();
		e.stopPropagation();

		var $custom = $(this).closest('.member-custom-select');
		$('.mng-settings.memberlist[data-type="member-list"] .member-custom-select').not($custom).removeClass('active');
		$custom.toggleClass('active');
	});

	$(document).on('click', '.mng-settings.memberlist[data-type="member-list"] .member-custom-select-option', function(e) {
		e.preventDefault();
		e.stopPropagation();

		var $option = $(this),
			$custom = $option.closest('.member-custom-select'),
			target = $custom.data('target'),
			$select = $('#' + target);

		$custom.find('.member-custom-select-option').removeClass('active');
		$option.addClass('active');
		$custom.find('.member-custom-select-label').text($option.text());
		$custom.removeClass('active');
		$select.val($option.data('value')).trigger('change');
	});

	$('body').on('click', function(e) {
		if($(e.target).closest('.member-custom-select').length == 0) {
			$('.mng-settings.memberlist[data-type="member-list"] .member-custom-select').removeClass('active');
		}
	});

	function renderShopgradeChangeSelect($modal) {
		var $select = $modal.find('#shopgrade-select'),
			$oldCustom = $modal.find('.shopgrade-modal-select');

		$oldCustom.remove();
		if (!$select.length) return;

		var $custom = $('<div/>', { 'class': 'member-custom-select shopgrade-modal-select', 'data-target': 'shopgrade-select' }),
			$button = $('<button/>', { 'class': 'member-custom-select-btn', 'type': 'button' }),
			$label = $('<span/>', { 'class': 'member-custom-select-label' }),
			$icon = $('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="m6 8 4-4H2z"/></svg>'),
			$list = $('<ul/>', { 'class': 'member-custom-select-list' }),
			selectedText = '';

		$select.find('option').each(function() {
			var $option = $(this),
				$item = $('<li/>', {
					'class': 'member-custom-select-option',
					'data-value': $option.val()
				}).text($option.text());

			if ($option.is(':selected')) {
				$item.addClass('active');
				selectedText = $option.text();
			}
			$list.append($item);
		});

		$label.text(selectedText || $select.find('option:first').text());
		if ($select.val() === '') $button.addClass('placeholder');
		$button.append($label, $icon);
		$custom.append($button, $list);
		$select.after($custom);
	}

	$(document).on('click', '.shopgrade-change-modal .member-custom-select-btn', function(e) {
		e.preventDefault();
		e.stopPropagation();

		var $custom = $(this).closest('.member-custom-select');
		$('.shopgrade-change-modal .member-custom-select').not($custom).removeClass('active');
		$custom.toggleClass('active');
	});

	$(document).on('click', '.shopgrade-change-modal .member-custom-select-option', function(e) {
		e.preventDefault();
		e.stopPropagation();

		var $option = $(this),
			$custom = $option.closest('.member-custom-select'),
			$modal = $option.closest('.shopgrade-change-modal'),
			$select = $modal.find('#shopgrade-select');

		$custom.find('.member-custom-select-option').removeClass('active');
		$option.addClass('active');
		$custom.find('.member-custom-select-label').text($option.text());
		$custom.find('.member-custom-select-btn').toggleClass('placeholder', String($option.attr('data-value')) === '');
		$custom.removeClass('active');
		$select.val($option.data('value')).trigger('change');
	});

	$('body').on('click', function(e) {
		if($(e.target).closest('.shopgrade-change-modal .member-custom-select').length == 0) {
			$('.shopgrade-change-modal .member-custom-select').removeClass('active');
		}
	});

	$('.mng-settings.memberlist[data-type="member-list"] .mng-selectboxlist select.form-control, .mng-settings.memberlist[data-type="member-list"] .mng-selectboxlist select.cl-member-toolbar-select').live('change',function() {
		// var sfl_type = $(this).attr('id').replace('sfl_',''),
		// 	val = $(this).val();
		// location.replace('/manager/member/list/page/1/'+sfl_type+'/'+val);

		var url_str = ($('header').hasClass('_admin')) ?  '/_admin/member/list' : '/manager/member/list',
			sfl_sort = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_sort').val(),
			sfl_view = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_view').val(),
			stx =  $(this).parents('.mng-list').find('.mng-search-box').find('#stx').val();

		var sgi = buildSgiSeg();

		location.replace(url_str+'/page/1/sort/'+sfl_sort+'/view/'+sfl_view+sgi);
	});

	// 검색 결과에서 검색어를 모두 지우면 현재 정렬/표시 개수로 전체 목록을 연다.
	$('.mng-settings.memberlist[data-type="member-list"] .mng-search-box #stx').live('input search compositionend', function(e) {
		if (e.originalEvent && e.originalEvent.isComposing) return;
		var $input = $(this);
		if ($.trim($input.val()) || !$.trim(this.defaultValue) || $input.data('member-search-reset-pending')) return;
		$input.data('member-search-reset-pending', true).val('');
		$input.closest('.mng-search-box').find('.search-btn').trigger('click');
	});

	$('.mng-settings.memberlist[data-type="member-list"] .mng-search-box .search-btn').live('click',function(e) {
		var url_str = ($('header').hasClass('_admin')) ?  '/_admin/member/list' : '/manager/member/list',
			sfl_sort = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_sort').val(),
			sfl_view = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_view').val(),
			stx =  $.trim($(this).parents('.mng-search-box').find('#stx').val());

		if(checkEmojis(stx)) {
			e.preventDefault();
			errorEmojisModal();
			return false;
		}

		setSiteLogs('um.list','search',{'stx':stx},'um.list');

		var sgi = buildSgiSeg();
		if(stx.length > 0) stx = '/stx/'+stx;
		location.replace(url_str+'/page/1/sort/'+sfl_sort+'/view/'+sfl_view+stx+sgi);
	});

	$('.mng-settings[data-type="member-list"] .mng-sortBtn').live('click',function() {
		if ($('.mng-sortBtn').hasClass('active') === true) {
			$('.mng-sortBtn').removeClass('active');
			$('.mng-sortWrap').removeClass('active');
			$('.mng-sortlistWrap').hide();	
			} else {
			$('.mng-sortBtn').addClass('active');
			$('.mng-sortWrap').addClass('active');
			$('.mng-sortlistWrap').show();
		}
	});

	$('.mng-settings[data-type="member-list"] .mng-sortshopBtn').live('click',function() {
		if ($('.mng-sortshopBtn').hasClass('active') === true) {
			$('.mng-sortshopBtn').removeClass('active');
			$('.mng-shopgradeWrap').removeClass('active');
			$('.mng-sortshoplistWrap').hide();	
			} else {
			$('.mng-sortshopBtn').addClass('active');
			$('.mng-shopgradeWrap').addClass('active');
			$('.mng-sortshoplistWrap').show();
		}
	});

	$('body').click(function(e){
		if($(e.target).parents('.mng-sortWrap').length==0) {
			$('.mng-sortBtn').removeClass("active");
			$('.mng-sortWrap').removeClass("active");
			$('.mng-sortlistWrap').hide();
		}
		if($(e.target).parents('.mng-shopgradeWrap').length==0) {
			$('.mng-sortshopBtn').removeClass("active");
			$('.mng-shopgradeWrap').removeClass("active");
			$('.mng-sortshoplistWrap').hide();
		}		
	});

	$('.member-message-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
			$(this).showModalFlat('INFORMATION', check_data.error, true, false, '', 'ok');
			return false;
		}

		var first_name = (LANG == 'en' && check_data.count > 0) ? '' : '<span class="addressee-name">' + check_data.name + '</span> ' + ((check_data.count == 0) ? $.lang[LANG]['manager.list.member.str'] : ''),
			others_name = (LANG == 'en' || check_data.count < 1) ? '' :  $.lang[LANG]['manager.list.member.selected.multi.1'] + '\
						<span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">\
						' + check_data.count + '</span>' + $.lang[LANG]['manager.list.member.selected.multi.2'],
			last_name = (LANG == 'en' && check_data.count > 0) ? $.lang[LANG]['manager.list.member.selected.multi.3'] : '',
			selected_str = $.lang[LANG]['manager.list.member.message.txt.1'] + first_name + others_name + last_name + $.lang[LANG]['manager.list.member.message.txt.2'];

		var modal_content = '\
			<div class="mng-modal-body message-modal">\
				<p class="desc">\
					' + selected_str + '\
				</p>\
				<div class="form-group">\
					<input type="text" class="form-control" id="message-title" placeholder="제목" />\
				</div>\
				<div class="form-group clearfix">\
					<textarea class="form-control" name="" id="message-content" cols="30" rows="2" placeholder="내용"></textarea>\
					<label for="message-content"><span class="write-count">0</span>/1000</label>\
				</div>\
				<div class="form-group">\
					<div class="btn-wrap">\
						<span class="btn btn-xs btn-white"><i class="fa fa-sticky-note-o" aria-hidden="true"></i>파일첨부</span>\
					</div>\
				</div>\
			</div>\
		';

		$('#message-title, #message-content').live('keyup', function() {
			var type = ($(this).attr('id').match(/title/) !== null) ? 'title' : 'content',
				str = $(this).val();

			if(str.length > 0) $(this).closest('.form-group').find('.mng-error').remove();
			$(this).next('label').find('.write-count').text(str.length);
			if(str.length > 1000 && type == 'content') {
				$(this).val($(this).val().substring(0, 1000));
			}
		});

		var message_modal = $(this).showModalFlat('SEND MESSAGE', modal_content, true, true, function() {
			var message_title = $('#message-title').val(),
				message_content = $('#message-content').val();

			if(message_title.length == 0) {
				$('#message-title').focus();
				$('#message-title').closest('.form-group').append('<div class="mng-error">제목을 입력하세요</div>');
				return false;
			}
			if(message_content.length == 0) {
				$('#message-content').focus();
				$('#message-content').closest('.form-group').append('<div class="mng-error">내용을 입력하세요</div>');
				return false;
			}
			//메시지 전송 기능 작업.

			message_modal.modal('hide');
			mngShowToast('check', '전송 완료', mng_settings_el);

		}, 'cancel', 'send', 'w480');
	});


	// 쇼핑그룹 ids
	function buildSgiSeg() {
		if(typeof LANG != 'undefined' && LANG == 'en') return '';

		var $items = $('.mng-settings.memberlist[data-type="member-list"] .mng-sortshoplistWrap input.sgSortCheckbox').filter(':not(:disabled)'),
			$checked = $items.filter(':checked');

		// 전체 선택은 등급 필터가 아니다. /sgi 경로를 제거해 등급이 없는 회원도 함께 조회한다.
		if ($items.length && $checked.length === $items.length) return '';

		var ids = $checked.map(function(){ return this.value; }).get();
		if (!ids.length) {
			ids = $('li.active input.sgSortCheckbox').map(function(){ return this.value; }).get();
		}

		if (!ids.length) {
			var v = $('#sgi_current').val(); // <input type="hidden" id="sgi_current" value="1,9">
			if (v) ids = v.split(',');
		}

		if (!ids.length) {
			var m = location.pathname.match(/\/sgi\/([^\/?]+)/);
			if (m) ids = m[1].split(',');
		}

		var seen = {}, uniq = [];
		for (var i=0;i<ids.length;i++){
			var k = String(ids[i]);
			if (k && !seen[k]) { seen[k]=1; uniq.push(k); }
		}
		return uniq.length ? '/sgi/' + uniq.join(',') : '';
	}


	/*$('.member-sms-btn').live('click', function() {
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
			$(this).showModalFlat('INFORMATION', check_data.error, true, false, '', 'ok');
			return false;
		}

		var others_str = (check_data.count<1) ? '' : ' 외 <span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">' + check_data.count + '</span> 명';
		var modal_content = '\
			<div class="mng-modal-body sms-modal">\
				<p class="desc">\
					<span class="addressee-name">' + check_data.name + '</span> \
					' + others_str + ' 에게 SMS를 보냅니다.\
				</p>\
				<div class="sms-recharge-btn-wrap">\
					<div>잔여 SMS <span class="sms-count point">8</span>건 </div>\
					<span class="sms-recharge-btn btn btn-xs btn-white">충전하기</span>\
				</div>\
				<div class="form-group">\
					<input type="text" class="form-control" id="sms-title" placeholder="보내는 번호" />\
				</div>\
				<div class="form-group clearfix">\
					<textarea class="form-control" name="" id="sms-content" cols="30" rows="2" placeholder="내용"></textarea>\
					<label for="sms-content"><span class="write-count">0</span>/90 Byte</label>\
					<span class="info">90바이트가 초과될 경우 MS로 전환되어 3건의 SMS가 차감됩니다.</span>\
				</div>\
				<div class="form-group clearfix">\
					<div class="btn-wrap pull-left">\
						<span class="btn btn-xs btn-white"><i class="fa fa-sticky-note-o" aria-hidden="true"></i>파일첨부</span>\
					</div>\
					<div class="precautions pull-right">\
						<span data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="' + $.lang[LANG]['manager.list.sms.precautions'] + '"><i class="fa fa-info-circle"></i> 광고성 SMS 전송 시 주의사항</span>\
					</div>\
				</div>\
			</div>\
		';

		$('#sms-title, #sms-content').live('keyup', function() {
			var type = ($(this).attr('id').match(/title/) !== null) ? 'title' : 'content',
				str = $(this).val(),
				str_len = $(this).val().length,
				cbyte = 0,
				clen = 0,
				maxInputByte = 90;

			if(str.length > 0) $(this).closest('.form-group').find('.mng-error').remove();

			if(type == 'content') {
				for(var i=0; i<str_len; i++) {
					var is_one_char = $(this).val().charAt(i);
					if(escape(is_one_char).length > 4) {
						cbyte += 2; //korean 1 char == 2byte
					} else {
						cbyte++;
					}

					if(cbyte <= maxInputByte) {
						clen = i + 1;
					}
				}
				$(this).next('label').find('.write-count').text(parseInt(cbyte));
				if(parseInt(cbyte) > parseInt(maxInputByte)) {
					$(this).val($(this).val().substring(0, clen));
					$(this).next('label').find('.write-count').text(parseInt(maxInputByte));
				}
			}
		});

		var sms_modal = $(this).showModalFlat('SEND SMS', modal_content, true, true, function() {
			var sms_title = $('#sms-title').val(),
				sms_content = $('#sms-content').val();

			if(sms_title.length == 0) {
				$('#sms-title').focus();
				$('#sms-title').closest('.form-group').append('<div class="mng-error">보내실 번호를 입력하세요</div>');
				return false;
			}
			if(sms_content.length == 0) {
				$('#sms-content').focus();
				$('#sms-content').closest('.form-group').append('<div class="mng-error">내용을 입력하세요</div>');
				return false;
			}
			//SMS 전송 기능 작업.


			sms_modal.modal('hide');
			mngShowToast('check', '전송 완료', mng_settings_el);

		}, 'cancel', 'send', 'w480');

		$('.sms-recharge-btn').click(function() {
			smsRechargeModal(SID);
		});

	});/*sms*/


	/*$('.member-level-btn .dropdown-item').live('click', function() {
		var level = parseInt($(this).text().trim()),
			check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
			$(this).showModalFlat('INFORMATION', check_data.error, true, false, '', 'ok');
			return false;
		}

		var others_str = (check_data.count<1) ? '' : ' 외 <span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">' + check_data.count + '</span> 명';
		var modal_content = '\
			<div class="mng-modal-body level-modal">\
				<p class="addressee-wrap">\
					<span class="addressee-name">' + check_data.name + '</span> \
					' + others_str + ' 의 회원 레벨을 <br><span class="point">' + level + '</span> (으)로 적용하시겠습니까?\
				</p>\
			</div>\
		';

		var level_modal = $(this).showModalFlat('회원 등급 변경', modal_content, true, true, function() {
			var uids = check_data.ids;ㅈ

			$.ajax({
				type: 'POST',
				url: '/umember/update/type/level',
				data: { sid : SID, uids : uids, val : level },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						// alert(data.error);
						if(level_modal.find('.error').length == 0) level_modal.find('.level-modal').append('<span class="error">' + data.error + '</span>');
						else level_modal.find('.level-modal').find('.error').text(data.error);
						return false;
					}

					$.each(uids, function(i,v) {
						$(mng_settings_el).find('.mng-list table tbody tr[data-uid="'+v+'"]').find('.level').text(level);
					});

					level_modal.modal('hide');
					mngShowToast('check', '저장완료', mng_settings_el);
				}
			});


		});

	});/*level-all*/


	$('#member-level-select').live('change', function() {
		var conf = confirm("선택하신 회원의 레벨을 변경하시겠습니까?");
		if(conf){
			var uid = $(this).closest('tr').attr('data-uid')
			var level = $(this).val();

			if(typeof uid == 'undefined' || !uid) {
				window.location.reload();
				return false;
			}
			
			$.ajax({
				type: 'POST',
				url: '/umember/update/type/level',
				data: { sid : SID, uids : uid, val : level },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						alert(data.error);
						return false;
					}
					
					// setSiteLogs('um.edit','level.one',{'id':uid,'level':level},'um.list');
				}
			});
		}else{
			window.location.reload();
			return false;
		}
		
	});

	$('.member-leave-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
			$(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], check_data.error,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block cl-member-list-leave-empty-modal');
			return false;
		}

		var first_name = (LANG == 'en' && check_data.count > 0) ? '' : '<span class="addressee-name">' + check_data.name + '</span> ' + ((check_data.count == 0) ? $.lang[LANG]['manager.list.member.str'] : ''),
			others_name = (LANG == 'en' || check_data.count < 1) ? '' :  $.lang[LANG]['manager.list.member.selected.multi.1'] + '\
						<span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">\
						' + check_data.count + '</span>' + $.lang[LANG]['manager.list.member.selected.multi.2'],
			last_name = (LANG == 'en' && check_data.count > 0) ? $.lang[LANG]['manager.list.member.selected.multi.3'] : '',
			selected_str = $.lang[LANG]['manager.list.member.leave.txt.1'] + first_name + others_name + last_name + $.lang[LANG]['manager.list.member.leave.txt.2'];

		var modal_content = '\
			<div class="mng-modal-body leave-modal">\
				<p class="addressee-wrap">\
					' + selected_str + '\
				</p>\
			</div>\
		';

		var level_modal = $(this).showModalFlat($.lang[LANG]['manager.list.member.leave.title'], modal_content, true, true, function() {
			var uids = check_data.ids;

			$.ajax({
				type: 'POST',
				url: '/umember/update/type/leave',
				data: { sid : SID, uids : uids, val : 'deny' },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						// alert(data.error);
						if(level_modal.find('.error').length == 0) level_modal.find('.leave-modal').append('<span class="error">' + data.error + '</span>');
						else level_modal.find('.leave-modal').find('.error').text(data.error);
						return false;
					} else {
						level_modal.modal('hide');
						window.location.reload();
					}

				}
			});


		}, 'cancel','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-leave-modal');

	});


	$('.member-block-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
            $(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], check_data.error,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block');
			return false;
		}

		var first_name = (LANG == 'en' && check_data.count > 0) ? '' : '<span class="addressee-name">' + check_data.name + '</span> ' + ((check_data.count == 0) ? $.lang[LANG]['manager.list.member.str'] : ''),
			others_name = (LANG == 'en' || check_data.count < 1) ? '' :  $.lang[LANG]['manager.list.member.selected.multi.1'] + '\
						<span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">\
						' + check_data.count + '</span>' + $.lang[LANG]['manager.list.member.selected.multi.2'],
			last_name = (LANG == 'en' && check_data.count > 0) ? $.lang[LANG]['manager.list.member.selected.multi.3'] : '',
			selected_str = $.lang[LANG]['manager.list.member.block.txt.1'] + first_name + others_name + last_name + $.lang[LANG]['manager.list.member.block.txt.2'];

		var modal_content = '\
			<div class="mng-modal-body block-modal">\
				<p class="addressee-wrap">\
					' + selected_str + '\
				</p>\
			</div>\
		';

		var block_modal = $(this).showModalFlat($.lang[LANG]['manager.list.member.block.title'], modal_content, true, true, function() {
			var val = check_data.ids;

			$.ajax({
				type: 'POST',
				url: '/umember/set/type/block',
				data: { sid : SID, key : 'id', val : val },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						// alert(data.error);
						if(block_modal.find('.error').length == 0) block_modal.find('.block-modal').append('<span class="error">' + data.error + '</span>');
						else block_modal.find('.block-modal').find('.error').text(data.error);
						return false;
					} else {
						block_modal.modal('hide');
						window.location.reload();
					}
				}
			});

		}, 'cancel','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block-modal');
	});
	
	let startX, startY;
	$('.fullcover-scroll.payment .address-item')
	.live('click',function(e){
		if( $(e.target).closest('.edit btn-edit-addr').length > 0) {
			return;
		}
		

	})
	.live('mousedown', function(e) {
		startX = e.clientX;
		startY = e.clientY;
	})
	.live('mouseup', function(e) {
		const dx = Math.abs(e.clientX - startX);
		const dy = Math.abs(e.clientY - startY);

		// 드래그가 거의 없었으면 클릭으로 판단
		if (dx < 5 && dy < 5) {
		// 클릭 동작 수행
		$(this).find('input[type="radio"]').prop('checked',true)
		//   console.log('클릭됨');
		} else {
		// 드래그한 것으로 판단하여 무시
		console.log('텍스트 선택 감지됨, 클릭 무시');
		}
	});

	$('.adm-member-addr').live('click',function(){
		const action = $(this).data('action');
		switch (action){
			case "adm-edit" : 
				getaddrList("manager", false, function(result) {
				});
			break;
		}
	});

	
	// 주소 목록, 기본 주소 설정
 	$('.btn-load-addresses, .btn-default-address, .btn-add-addr, .btn-edit-addr,.address-delete').live('click',function(){
		//if (!property?.SID || !property?.UMEMBER?.id) return;
		
		const action = $(this).data('action');
		let currentPage =  '';
		const elcurPage = $('.btn-load-addresses');		
		if(elcurPage.hasClass('mypage')){
			currentPage = 'mypage';
		} else if (elcurPage.parent().hasClass('smpage-btn')){
			currentPage = 'payment';
		} else {
			currentPage = 'manager';
		}

		if (!action) return;		
 
		// 목록 버튼 눌렀을때 > 
		// 추가 팝업에서 저장하기 눌렀을떄 
		// 기본 주소 설정하기 눌렀을 때
		if (action === 'getList') {
			getaddrList(currentPage);
		} else if (action == "add") {
			if ($('.address-item').length <= 14) {				
				editAndaddPoppup("N","add",currentPage);
			}
		} else if (action == "edit") {
			editAndaddPoppup("N","edit",currentPage,$(this));
		} else if (action =="delete") {
			deletePopup(currentPage,$(this));
		} else if (action === 'setDefault') {
			var seq = $(this).attr('seq');
			if(!seq) return;

			$.ajax({
				type: 'POST',
				url: '/umember/get/type/smAddressList',
				data: {
				sid: property.SID,
				uid: property.UMEMBER.id,
				seq: seq,
				action: 'setDefault'
				},
				dataType: 'json',
				success: function (data) {
					
					//$addresslist_popup.modal('hide');

					if (data?.error) {
						alert(data.error);
						getaddrList(currentPage);
						return;
					} else {
						//$addresslist_popup.one('hidden.bs.modal', function () {
							// setTimeout(function() {
							// 	getaddrList(currentPage);
							// 	updateAddressUI(data,currentPage);
														
							// }, '50');
								getaddrList(currentPage,true);

								if(currentPage == "payment"){
									var elSeq = $('.sm-parent').attr('data-smseq');
									var elDefault = $('.sm-parent').find('.sm-default-addr').hasClass("hide");

									if(!elDefault || elSeq == seq){
										updateAddressUI(data,currentPage);
									}
								} else {
									updateAddressUI(data,currentPage);
								}
						//});
					}
				}
			}); 
		}
  	});
	window.checkNumberPopup = function(el) {
		var val = el.val();
		el.val(val.replace(/[^0-9]/g,''));
	}
	// 주소 가져오기 
	var getaddrList = function(currentPage,changeHtml = false ) {
 		$.ajax({
			type: 'POST',
			url: '/umember/get/type/smAddressList',
			data: {
			sid: (typeof property !== 'undefined' && property?.SID) ? property.SID : SID,
			uid: (currentPage=='manager') ? $('.memberinfo-modal .member-info-input').val() :  property.UMEMBER.id,
			action: 'getList'
			},
			dataType: 'json',
			success: function (data) {
				// if(currentPage === "manager" && callback){
				// 	callback(data);
				// 	return true;
				// } 
				if (data?.error) {
					alert(data.error);
					return;
				}
				if (data.length > 0) {
					// 가져온 주소 팝업에 그리기
					// console.log(changeHtml);
					var changehtm = showList(data, currentPage,changeHtml);
					if(changehtm){
						// console.log(changehtm);
						const $tempDom = $('<div>').html(changehtm); 
						const $newItems = $tempDom.find('li.address-item');

						const $list = $addresslist_popup.find('ul.address-list');

						// 기존 li 제거 후 새 li 삽입
						$list.empty().append($newItems);
					}
					if(data.length >= 15) {
						
						$('.btn-add-addr').addClass('pointer-none');
					}					
					
				} else {	
					// 가져온 주소x 
					editAndaddPoppup("Y","add",currentPage);
				}

			}
		});
	}
	
	// 주소 그리기
	var showList = function(d,currentPage,changeHtml = false) { 
		var addressListTitle = (currentPage == 'manager') ? $.lang[LANG]['manager.member.address.list'] : '배송지 목록',
			defaultAddressLabel = (currentPage == 'manager' && LANG == 'en') ? $.lang[LANG]['manager.member.address.default'] : '기본 배송지',
			editAddressLabel = (currentPage == 'manager') ? $.lang[LANG]['manager.list.member.action.edit'] : '수정',
			userDataTranslation = (currentPage == 'manager') ? ' translate="no"' : '';
		
		if(currentPage == "manager") {
			$('.memberinfo-modal').closest('.flat-modal').hide();
			$('.memberinfo-modal').closest('.flat-modal').next('.modal-backdrop').hide();
		}
		var content_li = '';
		$.each(d,function(i,v){
			const isDefault = v.is_default == 1 ? 'show' : 'hide';
			const name = v.to_name;
			const alias = v.alias || '';
			const aliasel = (v.alias) ? 'open' : 'hide';
			const seq = v.seq;			
			const tel = v.to_tel;
			
			
			const to_addr1 = v.to_addr1 || '';
			let postCode = '';
			let addr1 = '';

			if (to_addr1.includes('||')) {
			const parts = to_addr1.split('||');
			postCode = parts[0].trim();
			addr1 = parts[1].trim();
			} else {
			postCode = '';
			addr1 = to_addr1.trim();
			}

			const addr2 = v.to_addr2 || '';
			content_li += `
			<li class="address-item">
				<div class="div1">
					<span class="name"${userDataTranslation}>${name}</span>
					<span class="tag ${!alias ? 'hide' : ''}" edit-tag="${escape(alias)}"${userDataTranslation}>${alias ? '(' + alias + ')' : ''}</span>
					<span class="default ${isDefault}">${defaultAddressLabel}</span>
					<div class="newcheckbox hand">
						<div class="newcheckboxSvgRadio">
						<label>
							<input type="radio" name="temp" value="${seq}"  ${v.is_default == 1 ? 'checked' : ''}>
							<svg viewBox="0 0 18 18" width="18" height="18">
								<path fill="#dbdcdf" d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"></path>
							</svg>
							<svg class="active" viewBox="0 0 18 18" width="18" height="18">
								<path fill="#4789e7" d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"></path>
								<circle fill="#4789e7" cx="9" cy="9" r="6"></circle>
							</svg>
						</laberl>		
						</div>
					</div>
				</div>
				<div  class="div2"${userDataTranslation}>
					<span class="address1 ${!postCode ? 'hide' : ''}" edit-postcode="${postCode}">${postCode ? '[' + postCode + ']' : ''}</span><span class="address2" edit-addr1="${escape(addr1)}" edit-addr2="${escape(addr2)}">${addr1} ${addr2}</span>
				</div>
				<div class="div3 phone"${userDataTranslation}>${tel}</div>
				<div class="div4 actions clearfix">
					<button class="edit btn-edit-addr" data-action="edit" ><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" class="address-edit" data-toggle="tooltip" data-placement="top" title="" data-original-title="${editAddressLabel}" width="12" height="12"><path d="m11.56.57-.13-.13C11.14.15 10.76 0 10.37 0c-.38 0-.77.15-1.06.44L.75 9 0 12l3-.75 8.56-8.56c.59-.59.59-1.54 0-2.12zm-9.07 9.78-1.11.28.28-1.11 6.58-6.58.84.84-6.59 6.57zm8.36-8.37L9.77 3.06l-.83-.83 1.08-1.08a.487.487 0 0 1 .7 0l.13.13c.2.19.2.51 0 .7z"></path></svg></button><button class=" ${currentPage == "manager" ? 'hide' : ''} delete ${(v.is_default == 1) ? 'hide' : ''}"><svg viewBox="0 0 12 13" width="12" height="13" class="address-delete" data-toggle="tooltip" data-placement="top" title="" data-original-title="삭제" data-action="delete"><path d="M11.01 2H9V0H3v2H0.99 0v1h1v8c0 1.1 0.9 2 2 2h6c1.1 0 2-0.9 2-2V3h1V2H11.01zM4 1h4v1H4V1zM10 11c0 0.55-0.45 1-1 1H3c-0.55 0-1-0.45-1-1V3h1.02H9h1V11z"></path><rect x="4" y="4" width="1" height="7"></rect><rect x="7" y="4" width="1" height="7"></rect></svg></button>
					<div data-action="setDefault" seq ="${v.seq}" class="  ${currentPage == "manager" ? 'hide' : ''} btn-default-address ${(v.is_default == 1) ? 'hide': ''}" style="">기본 배송지 설정</div>
				</div>
			</li>
		`;
		});

		var modal_content =`
		<div class="btn-add-addr  ${currentPage == "manager" ? 'hide' : ''}"  data-action="add" >
			<div>
				<svg viewBox="0 0 15 15" width="15" height="15">
					<polygon points="15 7 8 7 8 0 7 0 7 7 0 7 0 8 7 8 7 15 8 15 8 8 15 8 "></polygon>
				</svg>		
				<span>배송지 추가</span>
			</div>
		</div>
		<ul class="fullcover-scroll address-list ${currentPage}">
			${content_li}
		</ul>
		`		 
		if(changeHtml) return content_li;
		$addresslist_popup = $(this).showModalFlat(addressListTitle, modal_content, true, (currentPage == "mypage" ||currentPage == "manager" ) ? false : true , function(){
			
			
				// 결제 페이지의 목록 팝업에서 확인 버튼 클릭 시
				$("#no-fouc").removeClass("scroll-lock-fullcover-popup");
				var seq = $addresslist_popup.find('.address-item input[type="radio"]:checked').attr('value');

				$.ajax({
					type: 'POST',
					url: '/umember/get/type/smAddressList',
					data: {
					sid: property.SID,
					uid: property.UMEMBER.id,
					seq:seq,
					action: 'getExistAddr',
					},
					dataType: 'json',
					success: function (data) {
						if (data?.error) {
							alert(data.error);
							$addresslist_popup.modal('hide');
							getaddrList(currentPage);						
							return;
						} else {
							UpdateelSeq(seq);
							updateAddressUI(data,currentPage);
							$addresslist_popup.modal('hide');

						}
					}
				});				
		},   (currentPage == "payment" ? 'cancel' : 'close' )  , 'config.save', 'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0  addr-list-parents cover fullcover-modal fullcover-modal-scroll  ' + ((currentPage === 'manager') ? "manager" : "") + '   ',true,function(){
			$("#no-fouc").removeClass("scroll-lock-fullcover-popup");

			if(currentPage == "manager") {
				$('.memberinfo-modal').closest('.flat-modal').show();
				$('.memberinfo-modal').closest('.flat-modal').next('.modal-backdrop').show();
			}
		},function(){

			// if($addresslist_popup.closest('#flat-modal1').length >0 ){
			// 	$addresslist_popup.closest('#flat-modal1').attr('id','flat-modal');
			// }

		});
		
		if($("#no-fouc").addClass("scroll-lock-fullcover-popup"));
	  
		
	}
	
	// 마이페이지 팝업에서 주소를 등록하거나 결제 페이지 팝업에서 저장 버튼을 클릭했을 때 데이터 반영
	var updateAddressUI = function(d,cPage){
			
		if(cPage == "mypage"){
			var removeEl = $('.sm-parent.emptyFlag'); // 요소 자체를 담음
			if (removeEl.length) { 
				// optional 클래스 제거
				removeEl.find('.cl-s-form-wrap.empty').removeClass('empty');
				removeEl.find('.optional').removeClass('optional');
				// flexbox 안의 input 제거
				removeEl.find('.flexbox').children('input').remove();
			}
		} 
			

		var $sm = $('.sm-parent');
		var $sm_btn = $sm.find('.btn-load-addresses div span');
		var $sm_name = $sm.find('.sm-name');
		var $sm_alias = $sm.find('.sm-alias');
		var $sm_default = $sm.find('.sm-default-addr');

		const $sm_addr1 = $sm.find('.sm-addr1 span').first();   // [우편번호]
		const $sm_addr2 = $sm.find('.sm-addr1 span').last();    // 주소
		const $sm_tel = $sm.find('.sm-tel');  				    // 주소2

		d?.alias ? $sm_alias.text('(' + d.alias + ')').removeClass('hide') : $sm_alias.text('').addClass('hide');
		
		$sm.removeClass('emptyFlag');
		

		
		(cPage == "mypage") ? $sm_btn.text('변경하기') : $sm_btn.text((cPage == 'manager') ? $.lang[LANG]['manager.member.address.list'] : '배송지 목록');
		
		$sm_name.text(d?.to_name);
		
		const tempArr = d.to_addr1?.split('||') || [];			
		tempArr[0] ? $sm_addr1.text('[' + tempArr[0] + ']').removeClass('hide') : $sm_addr1.addClass('hide');
		$sm_addr2.text(tempArr[1] +' '+d?.to_addr2);
		$sm_tel.text(d?.to_tel);
		$sm.find('.cl-checkout-contact-error').remove();
		$sm.find('.noaddress').addClass('hide');

		if($('.btn-load-addresses.empty').length > 0) {
			$('.btn-load-addresses.empty').removeClass('empty');
		}

		if(cPage == "payment") {

			if (+d.is_default > 0) {
			$sm_default.removeClass("hide");
			} else {
			$sm_default.addClass("hide");
			}				
			
			$('#reciever-name').val(d.to_name);
			$('#reciever-phone').val(d.to_tel);
			$('#reciever-postcode').val(tempArr[0]);
			$('#reciever-addr1').val(tempArr[1]);
			$('#reciever-addr2').val(d.to_addr2);
			changeDeliveryPrice($(this).closest('form').attr('data-sid'));
			// console.log($(this));
		}
	}

	var editAndaddPoppup = function(fix_addr = "N",  mode = "", cpage = "",select = ""){
		var dontclick_label = "";		
		var opa = "";

		if (fix_addr === "Y") {
			dontclick_label = 'disabled checked';
			opa = "opa";
		} else if (mode === "edit") {
			var $a_item = select.closest('.address-item');

			if ($a_item.find('.default.show').length > 0) {
				dontclick_label = 'disabled checked';				
				opa = "opa";
			}
		}

		var modal_content =  `
					<div>
						<div class="cl-s-info">배송지 정보</div>
						<div class="col-xs-12 col-sm-12 col-md-12 no-padding">
							<div class="cl-s-form-wrap">
								<div class="cl-s-form-group">
									<input type="text" class="cl-s-form-control-popup" id="addrPopup-alias"name ="alias" required>
									<label for="input" class="cl-s-control-label">배송지명</label>
								</div>
							</div>
						</div> 					
						<div class="col-xs-6 col-sm-6 col-md-6 no-padding p-r-5">
							<div class="cl-s-form-wrap">
								<div class="cl-s-form-group">
									<input type="text" class="cl-s-form-control-popup" id="addrPopup-name" name="to_name" required="required">
									<label for="input" class="cl-s-control-label">이름<span class="input-star">*</span></label>
									
								</div>
							</div>
						</div>
						<div class="col-xs-6 col-sm-6 col-md-6 no-padding p-l-5">
							<div class="cl-s-form-wrap">
								<div class="cl-s-form-group">
									<input type="text" class="cl-s-form-control-popup" id="addrPopup-phone" name="to_tel" required="required" onkeyup="checkNumberPopup($(this))">
									<label for="input" class="cl-s-control-label">연락처<span class="input-star">*</span></label>
								</div>
							</div>
						</div>
						<div class="col-xs-12 col-sm-12 col-md-12 no-padding clearfix">
							<div class="cl-s-form-wrap">
								<div class="cl-s-form-group">
									<input type="hidden" class="cl-s-form-control-popup" id="addrPopup-postcode" name="addr1" required="required" value="">
									<input type="text" class="cl-s-form-control-popup" id="addrPopup-addr1" name="addr2" required="required" readonly onfocus="addrSearchModal('addrPopup')">
									<label for="input" class="cl-s-control-label">주소<span class="input-star">*</span></label>
								</div>
							</div>
							<div class="cl-s-form-wrap">
								<div class="cl-s-form-group">
									<input type="text" class="cl-s-form-control-popup" id="addrPopup-addr2" name="addr3" required>
									<label for="input" class="cl-s-control-label">상세주소</label>
								</div>
							</div>
						</div> 
						<span class="pull-left checkbox-wrap ${cpage == "manager" ? 'hide' : ''}">
							<div class="cl-s-checkbox ${opa}">
								<label>
									<input type="checkbox" id="addrPopup-set" name="is_default" ${dontclick_label}>
									<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M13 0H3C1.3 0 0 1.3 0 3v10c0 1.7 1.3 3 3 3h10c1.7 0 3-1.3 3-3V3C16 1.3 14.7 0 13 0zM15 13c0 1.1-0.9 2-2 2H3c-1.1 0-2-0.9-2-2V3c0-1.1 0.9-2 2-2h10c1.1 0 2 0.9 2 2V13z"></path></svg>
									<svg class="active" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0zM13.03 6.03l-5.5 5.5C7.38 11.68 7.19 11.75 7 11.75s-0.38-0.07-0.53-0.22l-3.5-3.5c-0.29-0.29-0.29-0.77 0-1.06s0.77-0.29 1.06 0L7 9.94l4.97-4.97c0.29-0.29 0.77-0.29 1.06 0S13.32 5.74 13.03 6.03z"></path></svg>
									기본 배송지 설정
								</label>
							</div>
						</span>						
					</div>			
		`		
		
		var $addPopup = $(this).showModalFlat( (mode == "add") ? "배송지 추가" : "배송지 수정" , modal_content, true, true , function(){
			
			$addPopup.find('.cl-s-form-wrap').removeClass('empty');

			let focused = false;
			let flagCheck = false;

			$addPopup.find('.cl-s-form-wrap').each(function (i,e) {
				const $wrap = $(this);
				const $inputs = $wrap.find('input:not([type=hidden]), textarea');
				const hasError = $wrap.hasClass('error');

				let isEmpty = false;

				// 오직 required="required" 로 명시된 필드만 검사
				$inputs.each(function () {
					const input = this;
					const $input_id = $(input).attr('id');
				 	let error_str= "";
					// required만 검사
					if (input.getAttribute('required') === 'required') {
						// console.log($(this));
						const val = $(input).val()?.trim();
						const $wrap = $(input).closest('.cl-s-form-wrap');
						const $errorLabel = $wrap.next('.cl-s-control-label.error');

						// 기존 에러 제거
						$errorLabel.remove();

						const invalidPhone = $input_id === 'addrPopup-phone' && val &&
							(!/^\+?[0-9][0-9 -]*$/.test(val) || !/^\+?[0-9]{7,15}$/.test(val.replace(/[ -]/g, '')));
						if (!val || invalidPhone) {
							isEmpty = true;

							switch($input_id){
								case "addrPopup-name" :
									error_str = " 이름을 입력해 주세요.";
									break;
								case "addrPopup-phone" :
									error_str = invalidPhone ? "받는 분 연락처를 숫자 7~15자리로 입력해 주세요." : " 연락처를 입력해 주세요.";
									break;
								case "addrPopup-addr1" :
									error_str = " 주소 찾기를 통해 주소를 입력해주세요."									
									break;
							}
							// 새 에러 추가
							$wrap.after(
								'<label for="input" class="cl-s-control-label error"><i class="cl-icon alert02"></i>' + error_str + '</label>'
							);
						}
					}
				});

				if (isEmpty) {
					$wrap.addClass('empty');
					flagCheck = true;
				}

				// 포커스: 첫 번째 error 또는 empty 항목
				if ((isEmpty || hasError) && !focused) {
					flagCheck = true;
					const $focusTarget = $wrap.find('input, textarea').filter(':visible').first();
					if ($focusTarget.length > 0) {
					$focusTarget.focus();
					focused = true;
					}
				}
			});

			if (flagCheck) return true;


			const formValues = {
				to_name: $addPopup.find('#addrPopup-name').val()?.trim(),
				to_tel: $addPopup.find('#addrPopup-phone').val()?.trim(),
				to_addr1: `${$addPopup.find('#addrPopup-postcode').val()?.trim()}||${$addPopup.find('#addrPopup-addr1').val()?.trim()}`,
				to_addr2: $addPopup.find('#addrPopup-addr2').val()?.trim(),
				alias: $addPopup.find('#addrPopup-alias').val()?.trim(),				
				is_default: $addPopup.find('#addrPopup-set').prop('checked') ? '1' : '0'
			};

			if(mode == "add"){
				$.ajax({
					type: 'POST',
					url: '/umember/get/type/smAddressList',
					data: {
					sid: property.SID,
					uid: property.UMEMBER.id,
					action: 'add',
					fixaddr : fix_addr,
					value : formValues
					},
					dataType: 'json',
					success: function (data) {
						if (data?.error) {
							alert(data.error);
							$addPopup.modal('hide');
							getaddrList(cpage);						
							return;
						} else {
							if( typeof $addresslist_popup !== "undefined" && $addresslist_popup.length > 0) {
								$addresslist_popup.modal('hide');
							}

							if(cpage == "mypage" && formValues.is_default == "1"){
								updateAddressUI(formValues,cpage);
							} 
							else if (
								(cpage == "payment" && fix_addr == "Y") ||
								(cpage == "payment" && formValues.is_default > 0 && $('.sm-default-addr:not(.hide)').length > 0)
							) {
								updateAddressUI(formValues,cpage);
								UpdateelSeq(data["seq"]);
							}
							$addPopup.modal('hide');							
							getaddrList(cpage);
						}
					}
				});		
			} else if (mode == "edit") {
			
				var $tempitem = select.closest('.address-item');
				var radio_value = $tempitem.find('input[type="radio"]').val() || '';
				if (!radio_value) return true;
				
				if(cpage == "manager" && $('#member-postcode').length > 0 && formValues.is_default > 0) {
					$('#member-addr1').val($addPopup.find('#addrPopup-addr1').val()?.trim()) ;
					$('#member-addr2').val(formValues.to_addr2) ;
					// console.log('afaf');
					$('#member-postcode').attr('value',$addPopup.find('#addrPopup-postcode').val()?.trim());	
					
					var temp_uid = $('.memberinfo-modal .member-info-input').val();
					$('.mng-list table tr[data-uid="' + temp_uid + '"]').find('.'+'addr').text(formValues.to_addr1 + formValues.to_addr2);

				}
					$.ajax({
						type: 'POST',  
						url: '/umember/get/type/smAddressList',
						data: {
						sid: (typeof property !== 'undefined' && property.SID) ? property.SID : SID,
						uid: (cpage=='manager') ? $('.memberinfo-modal .member-info-input').val() :  property.UMEMBER.id,
						action: 'edit',
						seq : radio_value,
						value : formValues
						},
						dataType: 'json',
						success: function (data) {
							if (data?.error) {
								alert(data.error);
								$addPopup.modal('hide');
								getaddrList(cpage);						
								return;
							} else {
								$addPopup.modal('hide');
								$addresslist_popup.modal('hide');
								
								getaddrList(cpage);
								
								var elSeq = $('.sm-parent').attr('data-smseq');
								var elDefault = $('.sm-parent').find('.sm-default-addr').hasClass("hide");

								if(cpage =="payment" && !elDefault &&  formValues["is_default"] == 1 || 
								   cpage =="payment" &&  elSeq == radio_value
								){
									updateAddressUI(formValues,cpage);
								} else if(cpage != "payment"){

									updateAddressUI(formValues,cpage);
								}
							}
						}
					});		

			}
	


		}, 'cancel', (cpage === 'manager' ? '저장' : 'config.save'), 'cl-cmmodal cl-s-btn w560 cl-p70 cl-p0 parallax-description-modal cl-s-add-addrPopup cover fullcover-modal ' + ( (cpage == "manager") ? 'manageredit' : '')  +'',true,function(){
			console.log('a');
		},function(){});		

		if(mode == "edit") {
			if($addresslist_popup.length > 0) {

				var $item = select.closest('.address-item');

				var name_edit = $item.find('.name').text().trim();
				var aliasAttr = unescape($item.find('.tag').attr('edit-tag'));
				var alias_edit = aliasAttr ? aliasAttr.trim() : '';
				var is_default_edit = $item.find('.default.show').length > 0 ? '1' : '0';
				var postcodeAttr = $item.find('[edit-postcode]').attr('edit-postcode');
				var postcode_edit = postcodeAttr ? postcodeAttr.trim() : '';
				var addr1Attr = unescape($item.find('[edit-addr1]').attr('edit-addr1'));
				var address1_edit = addr1Attr ? addr1Attr.trim() : '';
				var addr2Attr = unescape($item.find('[edit-addr2]').attr('edit-addr2'));
				var address2_edit = addr2Attr ? addr2Attr.trim() : '';
				var phone_edit = $item.find('.div3.phone').text().trim();
				if (mode === 'edit') {
						$addPopup.find('#addrPopup-alias').val(alias_edit);
						$addPopup.find('#addrPopup-name').val(name_edit);
						$addPopup.find('#addrPopup-phone').val(phone_edit);
						$addPopup.find('#addrPopup-postcode').val(postcode_edit);
						$addPopup.find('#addrPopup-addr1').val(address1_edit).addClass('has-value');
						$addPopup.find('#addrPopup-addr2').val(address2_edit);
						$addPopup.find('#addrPopup-set').prop('checked', is_default_edit === '1');
				}
			}
		}	 
	}	

	var deletePopup = function(cpage,c_this){

		$addresslist_popup.addClass('hide');
		var $tempitem = $(c_this).closest('.address-item');
		var radio_value = $tempitem.find('input[type="radio"]').val() || '';
						
		var $addr_modal_delete = $(this).showModalFlat("주소를 삭제하시겠습니까?", "삭제한 주소는 복구할 수 없습니다. <br> 정말 삭제하시겠습니까?", true, true , function(){
			
			$.ajax({
				type: 'POST',
				url: '/umember/get/type/smAddressList',
				data: {
				sid: property.SID,
				uid: property.UMEMBER.id,
				seq:radio_value,
				action: 'delete',
				},
				dataType: 'json',
				success: function (data) {		
					setTimeout(function() {
						getaddrList(cpage);							
					},'');		
					$addr_modal_delete.modal('hide');
					$addresslist_popup.modal('hide'); 
				}
			});

		}, 'cancel','config.delete','modal-dialog cl-cmmodal cl-s-btn w560 cl-p70',false,'','',function(){
			$addresslist_popup.removeClass('hide');
		});
				

	}

	var UpdateelSeq = function(seq){
		$('.sm-parent').attr("data-smseq",seq);
	}

	$('.btn-add-addr.pointer-none').live('click',function(e) {
		var modal = $(this).showModalFlat($.lang[LANG]['config.information'], $.lang[LANG]['shopping.addr.title.dec'], true, false, function(){
			$backModal = $('#flat-modal').closest('.cl-common-modal').css('opacity',1)		
			if ($backModal.next().hasClass('modal-backdrop')) {
				$backModal.next().css('opacity', 0.9);  // 원하는 스타일
			}
		}, 'ok', '', 'cl-p130 cl-cmmodal cl-s-btn w560 cl-p0 cl-okbtn-pbt70',true,function(){
			$backModal = $('#flat-modal').closest('.cl-common-modal').css('opacity',1)		
			if ($backModal.next().hasClass('modal-backdrop')) {
				$backModal.next().css('opacity', 0.9);  // 원하는 스타일
			}

		},function(){
		});
		$backModal = $('#flat-modal').closest('.cl-common-modal').css('opacity',0)		
		if ($backModal.next().hasClass('modal-backdrop')) {
			$backModal.next().css('opacity', 0);  // 원하는 스타일
		}
	});


	$('.cl-s-add-addrPopup .cl-s-form-group').live('click',function(e) {
		if($(e.target).hasClass('cl-s-form-group')) {
			$(e.target).find('.cl-s-form-control-popup:not([type=hidden])').focus();
		}
	});
	$('.cl-s-form-control-popup').live({
		
		focus: function(e) {
			if($(this).attr('type') == 'hidden') {
				e.preventDefault();
				return false;
			}
			if($(this).is('#addrPopup-addr2') && $('#addrPopup-addr1').val().trim().length > 0 ) {

				const formWrap = $('#addrPopup-addr1').closest('.cl-s-form-wrap');
				const nextElement = formWrap.next('.cl-s-control-label');

				if (nextElement.length > 0) {
					nextElement.remove();
				}
				var input_id = $(this).attr('id'),
					input_addr1 = input_id.replace('-addr2','-addr1');
					// console.log(input_addr1);
				if($('#'+input_addr1).val().trim().length > 0) {
					$('#'+input_addr1).closest('.cl-s-form-wrap').removeClass('empty');
				}
			}
			$(this).closest('.cl-s-form-wrap').addClass('active');
		},
		blur: function(e) {
			$(this).closest('.cl-s-form-wrap').removeClass('active');

			if($(this).attr('type') == 'hidden' || $(this).is('textarea')) {
				e.preventDefault();
				return false;
			}

			var	error_str = '',
				val = $(this).val().trim();


			if (val.length === 0 && this.getAttribute('required') === 'required') {
				$(this).closest('.cl-s-form-wrap').removeClass('error').addClass('empty');
				$(this).closest('.cl-s-form-wrap').find('.cl-s-control-label.error').remove();
				return false;
			} else {
				$(this).closest('.cl-s-form-wrap').removeClass('empty');
				$(this).closest('.cl-s-form-wrap').next('.cl-s-control-label.error').remove();

				if(val.length > 0 && checkEmojis(val)){
				 	error_str = $.lang[LANG]['config.unable.emoji'];
					
				} else if( ($(this).is('#addrPopup-alias') || $(this).is('#addrPopup-name')) &&  val.length > 50) {
					      error_str = '50자 이내로 입력해 주세요.';
				}

				if(error_str.length > 0) {
					$(this).closest('.cl-s-form-wrap').addClass('error');
					if($(this).parent().find('.cl-s-control-label.error').length > 0) {
						$(this).parent().find('.cl-s-control-label.error').html(error_str);
					} else {
						$(this).after('<label for="input" class="cl-s-control-label error">' + error_str + '</label>');
					}
					return false;
				}
			}

			// 유효성 통과 시 에러 문구들 제거
			$(this).closest('.cl-s-form-wrap').removeClass('error').removeClass('empty');
			$(this).closest('.cl-s-form-wrap').find('.cl-s-control-label.error').remove();

		}
	});
	//레벨변경 탭 추가
	$('.member-level-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var blank = $('input[type="checkbox"]:checked').hasClass("blank");
		if(blank){
			$(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], $.lang[LANG]['manager.list.member.selected.blank'],true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block');
			return false;
		}
		
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
            $(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], check_data.error,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block');
			return false;
		}

		var first_name = (LANG == 'en' && check_data.count > 0) ? '' : '<span class="addressee-name">' + check_data.name + '</span> ',
			others_name = (LANG == 'en' || check_data.count < 1) ? '' :  $.lang[LANG]['manager.list.member.selected.multi.1'] + '\
						<span class="addressee-count point" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">\
						' + check_data.count + '</span>' + $.lang[LANG]['manager.list.member.selected.multi.2'],
			last_name = (LANG == 'en' && check_data.count > 0) ? $.lang[LANG]['manager.list.member.selected.multi.3'] : '',
			selected_str = $.lang[LANG]['manager.list.member.level.txt.1'] + first_name + others_name + last_name + $.lang[LANG]['manager.list.member.level.txt.2'];
		
		//레벨숫자버튼 생성
		var level_btn = "";
		for(var i=1; i < 11; i++){
			level_btn += '<button class="btn-lg btn-default level-btn" value="' + i + '">' + i + '</button>';
		}
		
		var modal_content = '\
			<div class="mng-modal-body level-modal">\
			<p class="addressee-wrap">\
				' + selected_str + '\
				</p>\
				' + level_btn + '\
			</div>\
		';
		
		var level_modal = $(this).showModalFlat($.lang[LANG]['manager.list.member.level.title'], modal_content, true, true, function() {
			var uids = check_data.ids;
			var level = $(".level-modal").children(".active").val();

			if(level == "undefined" || !level){
				if ($('body').hasClass('cl-dashboard-redesign-page')) {
					$(this).showModalFlat($.lang[LANG]['config.information'], "레벨을 선택해 주세요", true, false, '', 'ok', '', 'cl-cmmodal cl-s-btn');
				} else alert("레벨을 선택해 주세요");
				return false;
			}

			if(typeof uids == 'undefined' || !uids) {
				window.location.reload();
				return false;
			}
			
			$.ajax({
				type: 'POST',
				url: '/umember/update/type/level',
				data: { sid : SID, uids : uids, val : level },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						//alert(data.error);
						if(level_modal.find('.error').length == 0) level_modal.find('.level-modal').append('<span class="error">' + data.error + '</span>');
						else level_modal.find('.level-modal').find('.error').text(data.error);
						return false;
					} else {
						level_modal.modal('hide');
					}
					location.reload(true);
				}
			});
			
		}, 'cancel','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-level-modal',true);
	});


	//  쇼핑등급 변경 탭 추가
	$('.member-shopgrade-btn').live('click', function() {
		if(typeof LANG != 'undefined' && LANG == 'en') return false;

		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var blank = $('input[type="checkbox"]:checked').hasClass("blank");
		if(blank){
			$(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], $.lang[LANG]['manager.list.member.selected.blank'],true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block');
			return false;
		}
		
		var check_data = getMemberListCheckData($(this)),
			mng_settings_el = $(this).closest('.mng-settings');

		if( typeof check_data.error != 'undefined' && check_data.error) {
            $(this).showModalFlat($.lang[LANG]['manager.list.member.selected.empty.title'], check_data.error,true,false,'','ok','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cl-member-list-block');
			return false;
		}

		var selected_str = '<span class="shopgrade-member-id">' + check_data.name + '</span>';
		if (check_data.count > 0) {
			selected_str += '<span class="shopgrade-member-extra" data-toggle="tooltip" data-placement="bottom" data-html="true" data-original-title="' + check_data.names + '">' + $.lang[LANG]['manager.shopgrade.change.extra.prefix'] + '<span class="shopgrade-member-count">' + check_data.count + $.lang[LANG]['manager.shopgrade.change.extra.suffix'] + '</span></span>';
		}
		var notice_send_enabled = (typeof shopgradeNoticeSendEnabled == 'undefined') ? true : !!shopgradeNoticeSendEnabled;
		var notice_disabled_class = notice_send_enabled ? '' : ' shopgrade-notice-disabled';
		var notice_checked_attr = notice_send_enabled ? ' checked' : '';
		var notice_disabled_attr = notice_send_enabled ? '' : ' disabled';
		
		// 쇼핑등급 select
		var shopgrade_btn =
			'<select id="shopgrade-select" class="form-control shopgrade-select member-native-select" disabled>' +
			'  <option value="">' + $.lang[LANG]['manager.shopgrade.change.loading'] + '</option>' +
			'</select>';

		var modal_content = '\
			<div class="mng-modal-body sg-modal">\
				<table class="grade-create-table">\
					<tr>\
						<td class="form-title form-title-chagne">' + $.lang[LANG]['manager.shopgrade.change.members'] + '</td>\
						<td>\
							<div class="form-inline2">\
								<p class="shopgrade-name">'+ selected_str +'</p>\
							</div>\
						</td>\
					</tr>\
					<tr><td colspan="2"> </td></tr>\
					<tr>\
						<td class="form-title form-title-chagne">' + $.lang[LANG]['manager.shopgrade.change.grade'] + '</td>\
						<td>\
							<div class="form-inline2">\
								' + shopgrade_btn + '\
							</div>\
						</td>\
					</tr>\
				</table>\
				<label class="shopgrade-notice-row' + notice_disabled_class + '">\
					<span class="newcheckbox hand shopgrade-notice-check"><span class="newcheckboxSvg"><input type="checkbox" id="shopgrade-notice-send" class="shopgrade-notice-checkbox"' + notice_checked_attr + notice_disabled_attr + '><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M13 0H3C1.3 0 0 1.3 0 3v10c0 1.7 1.3 3 3 3h10c1.7 0 3-1.3 3-3V3C16 1.3 14.7 0 13 0zM15 13c0 1.1-0.9 2-2 2H3c-1.1 0-2-0.9-2-2V3c0-1.1 0.9-2 2-2h10c1.1 0 2 0.9 2 2V13z"/></svg><svg class="active" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16"><path d="M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0zM13.03 6.03l-5.5 5.5C7.38 11.68 7.19 11.75 7 11.75s-0.38-0.07-0.53-0.22l-3.5-3.5c-0.29-0.29-0.29-0.77 0-1.06s0.77-0.29 1.06 0L7 9.94l4.97-4.97c0.29-0.29 0.77-0.29 1.06 0S13.32 5.74 13.03 6.03z"/></svg><svg class="disabled" preserveAspectRatio="none" overflow="visible" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 0H3C1.34 0 0 1.34 0 3V13C0 14.66 1.34 16 3 16H13C14.66 16 16 14.66 16 13V3C16 1.34 14.66 0 13 0ZM13.03 6.03L7.53 11.53C7.38 11.68 7.19 11.75 7 11.75C6.81 11.75 6.62 11.68 6.47 11.53L2.97 8.03C2.68 7.74 2.68 7.26 2.97 6.97C3.26 6.68 3.74 6.68 4.03 6.97L7 9.94L11.97 4.97C12.26 4.68 12.74 4.68 13.03 4.97C13.32 5.26 13.32 5.74 13.03 6.03Z" fill="#D9D9D9"/><rect x="2" y="2" width="12" height="12" fill="#D9D9D9"/></svg></span></span>\
					<span class="shopgrade-notice-text">\
						<span class="shopgrade-notice-title-row"><span class="shopgrade-notice-title">' + $.lang[LANG]['manager.shopgrade.change.notice.title'] + '</span><span class="config-tooltip shopgrade-notice-tooltip-wrap"><svg class="sg-grade-use shopgrade-notice-tooltip" viewBox="0 0 13 13" width="13" height="13" tabindex="0" data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="' + $.lang[LANG]['manager.shopgrade.change.notice.help'] + '"><path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/><rect x="6" y="9" width="1" height="1"/><path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 0.06-0.01 0.12 0 0.2h1.02c0-0.07 0.01-0.15 0.02-0.23 0.08-0.62 0.52-0.76 1.08-0.76 0.63 0 1.02 0.37 1.02 0.95 -0.01 0.48-0.3 0.87-0.76 1.34C6.21 6.97 6.02 7.37 6 8h0.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/></svg></span></span>\
						<span class="shopgrade-notice-desc">' + $.lang[LANG]['manager.shopgrade.change.notice.description'] + '</span>\
					</span>\
				</label>\
			</div>\
		';
		
		var shopgrade_modal = $(this).showModalFlat($.lang[LANG]['manager.shopgrade.change.title'], modal_content, true, true, function () {
			var uids  = check_data.ids;
			var grade_id = shopgrade_modal.find('#shopgrade-select').val();
			var send_notice = (notice_send_enabled && shopgrade_modal.find('#shopgrade-notice-send').is(':checked')) ? 'Y' : 'N';
			// console.log('uids: ', uids);
			if (!grade_id) {
				alert($.lang[LANG]['manager.shopgrade.change.required']);
				return false;
			}

			if (!confirm($.lang[LANG]['manager.shopgrade.change.confirm'])) return false;

			if (!uids) {
				window.location.reload();
				return false;
			}
			
			$.ajax({
				type: 'POST',
				url: '/shop_grade/check_update',
				data: { sid: SID, uids: uids, grade_id: grade_id, send_notice: send_notice },
				dataType: 'json',
				async: true,
				success: function (data) {
					if (typeof data.error !== 'undefined' && data.error) {
						if (shopgrade_modal.find('.error').length === 0)
							shopgrade_modal.find('.sg-modal').append('<span class="error">' + data.error + '</span>');
						else
							shopgrade_modal.find('.sg-modal .error').text(data.error);
						return false;
					} else {
						shopgrade_modal.modal('hide');
					}
					location.reload(true);
				},

			});
		}, 'cancel', '', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cover shopgrade-change-modal cl-member-list-shopgrade-modal', true);
		shopgrade_modal.find('.shopgrade-notice-tooltip').tooltip({
			container: 'body',
			template: '<div class="tooltip shopgrade-notice-tooltip-popover" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>'
		});
		shopgrade_modal.find('.shopgrade-notice-tooltip').on('click', function(e) {
			e.preventDefault();
			e.stopPropagation();
		});

		setTimeout(function () {
			var $sel = shopgrade_modal.find('#shopgrade-select');
			$.ajax({
				type: 'POST',
				url: '/shop_grade/get_list',
				data: { sid: SID },
				dataType: 'json',
				success: function (data) {
					if (data && data.success && $.isArray(data.list) && data.list.length) {
						var opts = '<option value="">' + $.lang[LANG]['manager.shopgrade.change.select'] + '</option>';
						$.each(data.list, function (_, g) {
							var id   = (g.grade_id != null) ? g.grade_id : (g.id != null ? g.id : g.seq);
							var name = g.grade_name || g.name || g.title || ($.lang[LANG]['manager.shopgrade.change.fallback'] + id);
							if (id != null) opts += '<option value="' + id + '">' + name + '</option>';
						});
						$sel.html(opts).prop('disabled', false); // disabled 해제
						renderShopgradeChangeSelect(shopgrade_modal);
					} else {
						$sel.html('<option value="">' + $.lang[LANG]['manager.shopgrade.change.empty'] + '</option>').prop('disabled', false);
						renderShopgradeChangeSelect(shopgrade_modal);
					}
				},
				error: function () {
					$sel.html('<option value="">' + $.lang[LANG]['manager.shopgrade.change.load.error'] + '</option>').prop('disabled', false);
					renderShopgradeChangeSelect(shopgrade_modal);
				}
			});
		}, 0);

	});




		/* 쇼핑등급 설정 shopgrade start */
	$('.shopGrade').on('click', function () {
		if(typeof LANG != 'undefined' && LANG == 'en') return false;
		if(typeof canConfigureShopgrade != 'undefined' && !canConfigureShopgrade) return false;
		let currentShopgradeAutoPolicyCycleType = '2';
		let currentShopgradeAutoPolicyEnabled = (typeof shopgradeAutoPolicyEnabled != 'undefined') ? !!shopgradeAutoPolicyEnabled : false;
		let modal = null;

		$.ajax({
			url: '/shop_grade/get_list',
			type: 'post',
			data: { sid : SID },
			dataType: 'json',
			success: function (data) {
				if (data.success) {
					group_list = data.list;
					openShoppingGradeModal.call($('.shopGrade'));

					// policy
					$.ajax({
						url: '/shop_grade/get_policy',
						type: 'post',
						data: { sid: SID },
						dataType: 'json',
						success: function (res) {
							const policy = res.success && res.policy ? res.policy : null;
							const html = renderPolicyBox(
								policy?.cycle_type,
								policy?.accumulate_month
							);
							currentShopgradeAutoPolicyEnabled = !!(policy && policy.cycle_type);
							shopgradeAutoPolicyEnabled = currentShopgradeAutoPolicyEnabled;
							currentShopgradeAutoPolicyCycleType = policy?.cycle_type ? String(policy.cycle_type) : '2';
							$('.policy-box').html(html);
							$('.policy-area').toggleClass('policy-empty-area', !policy || !policy.cycle_type);
						}
					});

				} else {
					alert('등급 목록을 불러오지 못했습니다.');
				}
			},
			error: function () {
				alert('서버 오류로 등급 목록을 불러오지 못했습니다.');
			}
		});

		function escapeShopgradeText(value) {
			return $('<div/>').text(value || '').html();
		}

		function renderGroupList(groups) {
			let html = '';
			const deleteIconViewBox = $('body').hasClass('cl-dashboard-redesign-page') ? '4 4 16 16' : '0 0 24 24';
			groups.forEach(g => {
				const gradeName = g.grade_name || '';
				const sgSeq = g.seq;
				const isDefaultGrade = String(g.grade_seq) === '0';
				const autoIcon = g.use_auto == 1 ? '<span class="grade_auto-badge">자동 등급</span>' : '';
				const defaultIcon = isDefaultGrade ? '<span class="grade-default-badge">기본 등급</span>' : '';
				const editIcon = `
					<button class="edit-group-btn" data-group="${sgSeq}" title="수정">
						<svg class="shopgrade-edit-icon memberconfig-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
						<span class="shopgrade-action-text">등급 수정</span>
					</button>`;
				const trashIcon = g.grade_seq != 0 ? `<button class="delete-group-btn" data-gradename="${gradeName}" data-sgseq="${sgSeq}" title="삭제"><svg class="shopgrade-delete-icon" xmlns="http://www.w3.org/2000/svg" viewBox="${deleteIconViewBox}" width="24" height="24" preserveAspectRatio="none" fill="none"><path d="M20 7.1875H17V4.1875H7V7.1875H4V8.4375H5.749V17.1875C5.75006 17.8834 6.02696 18.5504 6.51901 19.0425C7.01107 19.5345 7.67813 19.8114 8.374 19.8125H15.688C16.3839 19.8114 17.0509 19.5345 17.543 19.0425C18.035 18.5504 18.3119 17.8834 18.313 17.1875V8.4375H20V7.1875ZM8.25 5.4375H15.75V7.1875H8.25V5.4375ZM17.063 17.1875C17.0625 17.552 16.9174 17.9014 16.6597 18.1592C16.4019 18.4169 16.0525 18.562 15.688 18.5625H8.374C8.00966 18.5617 7.66049 18.4166 7.40296 18.1588C7.14543 17.9011 7.00053 17.5518 7 17.1875V8.4375H17.063V17.1875ZM9.375 10.8125H10.625V15.8125H9.375V10.8125ZM13.375 10.8125H14.625V15.8125H13.375V10.8125Z" fill="#8E9095"/></svg><span class="shopgrade-action-text">삭제</span></button>` : '';

				let gradeDesc = '<ul class="grade-desc-list">';
				let hasGradeDesc = false;

				// 기준
				if (isDefaultGrade) {
					gradeDesc += `
						<li class="grade-desc-item">
							<strong class="grade-desc-title">기준</strong>
							<span class="grade-desc-content">가입 시 적용</span>
						</li>`;
					hasGradeDesc = true;
				} else if (g.use_auto == 1) {
					gradeDesc += `
						<li class="grade-desc-item">
							<strong class="grade-desc-title">기준</strong>
							<span class="grade-desc-content">${Number(g.use_auto_amount_min || 0).toLocaleString()}원 이상 ${Number(g.use_auto_amount_max || 0).toLocaleString()}원 미만 구매</span>
						</li>`;
					hasGradeDesc = true;
				}

				// 혜택
				if (g.discount_use == 1 || g.reserve_use == 1) {
					let discountPart = '';
					let reservePart = '';

					if (g.discount_use == 1) {
						const discountUnit = g.discount_type == '1' ? '원' : '%';
						const discountMaxPart = g.discount_type == '0' ? ` (최대 ${Number(g.discount_max || 0).toLocaleString()}원)` : '';
						discountPart = `${Number(g.discount_amount || 0).toLocaleString()}원 이상 구매 시 ${Number(g.discount_value || 0).toLocaleString()}${discountUnit} 할인${discountMaxPart}`;
					}
					if (g.reserve_use == 1) {
						const reserveUnit = g.reserve_type == '1' ? '원' : '%';
						const reserveMaxPart = g.reserve_type == '0' ? ` (최대 ${Number(g.reserve_max || 0).toLocaleString()}원)` : '';
						reservePart = `${Number(g.reserve_amount || 0).toLocaleString()}원 이상 구매 시 ${Number(g.reserve_value || 0).toLocaleString()}${reserveUnit} 적립${reserveMaxPart}`;
					}
					let benefitHtml = '';
					if (discountPart) benefitHtml += `<span class="benefit-line">${discountPart}</span>`;
					if (reservePart) benefitHtml += `<span class="benefit-line ${discountPart ? 'indent' : ''}">${reservePart}</span>`;

					gradeDesc += `
					<li class="grade-desc-item">
						<strong class="grade-desc-title">혜택</strong>
						${benefitHtml}
					</li>`;
					hasGradeDesc = true;
				}

				// 배송비
				if (g.delivery_benefit == 1) {
					gradeDesc += `
						<li class="grade-desc-item">
							<strong class="grade-desc-title">배송비</strong>
							<span class="grade-desc-content">배송비 무료</span>
						</li>`;
					hasGradeDesc = true;
				}

				if (!hasGradeDesc) {
					gradeDesc += `
						<li class="grade-desc-item grade-desc-empty">
							<strong class="grade-desc-title"></strong>
							<span class="grade-desc-content grade-desc-empty-text">내용 없음</span>
						</li>`;
				}

				gradeDesc += '</ul>';

				html += `
					<div class="grade-block" data-seq="${sgSeq}" ${g.grade_seq == 0 ? 'data-fixed="true"' : ''}>
						<div class="grade-line">
							<span class="drag-handle">${isDefaultGrade ? '' : '<svg class="shopgrade-drag-icon" preserveAspectRatio="none" overflow="visible" width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg"><g><path d="M13 8C13 8.29667 12.912 8.58668 12.7472 8.83336C12.5824 9.08003 12.3481 9.27229 12.074 9.38582C11.7999 9.49935 11.4984 9.52906 11.2074 9.47118C10.9164 9.4133 10.6491 9.27044 10.4393 9.06066C10.2296 8.85088 10.0867 8.58361 10.0288 8.29264C9.97093 8.00166 10.0006 7.70006 10.1141 7.42597C10.2277 7.15189 10.42 6.91762 10.6666 6.7528C10.9133 6.58797 11.2033 6.5 11.5 6.5C11.8978 6.5 12.2794 6.65804 12.5607 6.93934C12.842 7.22064 13 7.60218 13 8ZM16.5 9.5C16.7967 9.5 17.0867 9.41203 17.3334 9.2472C17.58 9.08238 17.7723 8.84811 17.8859 8.57403C17.9994 8.29994 18.0291 7.99834 17.9712 7.70736C17.9133 7.41639 17.7704 7.14912 17.5607 6.93934C17.3509 6.72956 17.0836 6.5867 16.7926 6.52882C16.5016 6.47094 16.2001 6.50065 15.926 6.61418C15.6519 6.72771 15.4176 6.91997 15.2528 7.16664C15.088 7.41332 15 7.70333 15 8C15 8.39782 15.158 8.77936 15.4393 9.06066C15.7206 9.34196 16.1022 9.5 16.5 9.5ZM11.5 12.5C11.2033 12.5 10.9133 12.588 10.6666 12.7528C10.42 12.9176 10.2277 13.1519 10.1141 13.426C10.0006 13.7001 9.97093 14.0017 10.0288 14.2926C10.0867 14.5836 10.2296 14.8509 10.4393 15.0607C10.6491 15.2704 10.9164 15.4133 11.2074 15.4712C11.4984 15.5291 11.7999 15.4994 12.074 15.3858C12.3481 15.2723 12.5824 15.08 12.7472 14.8334C12.912 14.5867 13 14.2967 13 14C13 13.6022 12.842 13.2206 12.5607 12.9393C12.2794 12.658 11.8978 12.5 11.5 12.5ZM16.5 12.5C16.2033 12.5 15.9133 12.588 15.6666 12.7528C15.42 12.9176 15.2277 13.1519 15.1141 13.426C15.0006 13.7001 14.9709 14.0017 15.0288 14.2926C15.0867 14.5836 15.2296 14.8509 15.4393 15.0607C15.6491 15.2704 15.9164 15.4133 16.2074 15.4712C16.4984 15.5291 16.7999 15.4994 17.074 15.3858C17.3481 15.2723 17.5824 15.08 17.7472 14.8334C17.912 14.5867 18 14.2967 18 14C18 13.6022 17.842 13.2206 17.5607 12.9393C17.2794 12.658 16.8978 12.5 16.5 12.5ZM11.5 18.5C11.2033 18.5 10.9133 18.588 10.6666 18.7528C10.42 18.9176 10.2277 19.1519 10.1141 19.426C10.0006 19.7001 9.97093 20.0017 10.0288 20.2926C10.0867 20.5836 10.2296 20.8509 10.4393 21.0607C10.6491 21.2704 10.9164 21.4133 11.2074 21.4712C11.4984 21.5291 11.7999 21.4994 12.074 21.3858C12.3481 21.2723 12.5824 21.08 12.7472 20.8334C12.912 20.5867 13 20.2967 13 20C13 19.6022 12.842 19.2206 12.5607 18.9393C12.2794 18.658 11.8978 18.5 11.5 18.5ZM16.5 18.5C16.2033 18.5 15.9133 18.588 15.6666 18.7528C15.42 18.9176 15.2277 19.1519 15.1141 19.426C15.0006 19.7001 14.9709 20.0017 15.0288 20.2926C15.0867 20.5836 15.2296 20.8509 15.4393 21.0607C15.6491 21.2704 15.9164 21.4133 16.2074 21.4712C16.4984 21.5291 16.7999 21.4994 17.074 21.3858C17.3481 21.2723 17.5824 21.08 17.7472 20.8334C17.912 20.5867 18 20.2967 18 20C18 19.6022 17.842 19.2206 17.5607 18.9393C17.2794 18.658 16.8978 18.5 16.5 18.5Z" fill="#B1B3B7"/></g></svg>'}</span>
							<span class="grade-name">${gradeName}${defaultIcon}<span class="auto-icon">${isDefaultGrade ? '' : autoIcon}</span></span>
						</div>
						<div class="grade-desc">${gradeDesc}</div>
						<div class="grade-actions">${isDefaultGrade ? editIcon : editIcon + trashIcon}</div>
					</div>
				`;
			});
			return html;
		}

		function renderPolicyBox(cycle_type, accumulate_month) {
			if (!cycle_type) {
				return `
					<div class="policy-empty-state">
						<div class="policy-empty-title">설정된 정책이 없습니다.</div>
						<div class="policy-empty-desc">등급을 구매 금액 기준으로 자동 조정하려면 정책을 설정해주세요.</div>
						<button class="auto-adjust-setting policy-empty-setting">
							<svg class="shopgrade-setting-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3h-4l-.6 2.5a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.3-.9a7 7 0 0 0 2 1.2L10 21h4l.6-2.5a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"></path></svg><span class="shopgrade-action-text">정책 설정하기</span>
						</button>
					</div>
				`;
			} else{
				const cycleText = cycle_type === '2'
					? '<span>월 단위 (매월 1일 갱신)</span>'
					: '주 단위 (매주 월요일 갱신)';
				const accText = cycle_type === '2' 
					? `<span>최근 ${accumulate_month}개월간의 총 구매 금액</span>`
					: '최근 1주일간의 총 구매 금액';

				return `
					<div class="policy-row">
						<div class="policy-label">자동 변경 주기</div>
						<div class="policy-value">${cycleText}</div>
					</div>
					<div class="policy-row">
						<div class="policy-label">누적기간</div>
						<div class="policy-value">${accText}</div>
					</div>
				`;
			}
		}

		function openShoppingGradeModal() {
			$('#modalAutopolicy').remove();
			const cleanupShoppingGradeModal = function () {
				$(document).off('keydown.disableEsc');
				if (modal && modal.length && $.fn.popover) {
					modal.find('.shopgrade-setting-info-popover').popover('destroy');
				}
			};
			const shopgradeSettingTooltipBullet = '<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 4 4\' width=\'4\' height=\'4\'><circle cx=\'2\' cy=\'2\' r=\'2\'/></svg>';
			const shopgradeSettingTooltipContent = '<div>' + shopgradeSettingTooltipBullet + '사이트 회원들의 등급을 지정해보세요.</div><div>' + shopgradeSettingTooltipBullet + '회원가입 시 모든 회원은 기본등급으로 지정됩니다.</div><div>' + shopgradeSettingTooltipBullet + '사이트/브랜드 운영에 맞게 등급 자동 조정이 필요하다면 설정해 보세요.</div><div>' + shopgradeSettingTooltipBullet + '생성한 등급을 삭제 시, 해당 등급은 삭제되고 기본등급으로 변경됩니다.</div>';
			const shopgradeAutoTooltipContent = '<div>' + shopgradeSettingTooltipBullet + '사이트 회원들의 등급을 주기에 맞춰 자동으로 변경합니다.</div><div>' + shopgradeSettingTooltipBullet + '자동 조정을 사용하지 않는 등급의 회원은 영향받지 않습니다.</div>';
			
			const setGroup_modal = `
			<div class="shopping-grade-modal">
				<a class="shopgrade-use-guide-link" href="https://supportcenter.creatorlink.net/creatorlink/management/ecommerce/additional-function/membership" target="_blank" rel="noopener noreferrer">쇼핑 등급 이용 가이드 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="12" height="12"><path d="M.88 2.12v11h11v-5h-1.25v3.75H2.12V3.38h3.75V2.13H.88Zm7-1.24v1.25H11L5.44 7.69l.88.88 5.56-5.56v3.12h1.25V.88z"></path></svg></a>
				<div class="grade-grid">
					<div class="grade-grid-left">
						<div class="grade-label">등급 설정
								<span class="config-tooltip">
									<svg class="sg-grade-use cl_icon_info contents-align shopgrade-setting-info-popover shopgrade-setting-tooltip" viewBox="0 0 13 13" width="13" height="13" tabindex="0" data-trigger="hover" data-toggle="popover" data-placement="right" data-html="true" data-content="${shopgradeSettingTooltipContent}" data-original-title="" title=""><path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path><rect x="6" y="9" width="1" height="1"></rect><path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 .06-.01.12 0 .2h1.02c0-.07.01-.15.02-.23.08-.62.52-.76 1.08-.76.63 0 1.02.37 1.02.95-.01.48-.3.87-.76 1.34C6.21 6.97 6.02 7.37 6 8h.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"></path>
									</svg>
								</span>
						</div>
					</div>
					<div class="grade-grid-right">
						<div class="grade-list-wrap">${renderGroupList(group_list)}</div>
						<div class="grade-header">
							<button class="create-group-btn">
								<svg class="shopgrade-add-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"></path></svg>
								<span class="shopgrade-add-text">등급 추가</span>
							</button>
						</div>
					</div>
				</div>
				<div class="grade-grid">
					<div class="grade-grid-left">
						<div class="grade-label">등급 자동 조정
							<span class="config-tooltip">
								<svg class="sg-grade-use cl_icon_info contents-align shopgrade-setting-info-popover shopgrade-auto-tooltip" viewBox="0 0 13 13" width="13" height="13" tabindex="0" data-trigger="hover" data-toggle="popover" data-placement="right" data-html="true" data-content="${shopgradeAutoTooltipContent}" data-original-title="" title=""><path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path><rect x="6" y="9" width="1" height="1"></rect><path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 .06-.01.12 0 .2h1.02c0-.07.01-.15.02-.23.08-.62.52-.76 1.08-.76.63 0 1.02.37 1.02.95-.01.48-.3.87-.76 1.34C6.21 6.97 6.02 7.37 6 8h.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"></path>
								</svg>
							</span>		
						</div>
					</div>
					<div class="grade-grid-right">
						<a class="shopgrade-notice-setting-link" href="/notificationtalkmail">쇼핑 등급 변경 알림 설정하기 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="12" height="12"><path d="M.88 2.12v11h11v-5h-1.25v3.75H2.12V3.38h3.75V2.13H.88Zm7-1.24v1.25H11L5.44 7.69l.88.88 5.56-5.56v3.12h1.25V.88z"></path></svg></a>
						<div class="policy-area">
							<div class="gradeauto-line">정책</div>
							<div class="policy-box"></div>
						</div>
						<div class="policy-setting-footer">
							<button class="auto-adjust-setting">
								<svg class="shopgrade-setting-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14 3h-4l-.6 2.5a7 7 0 0 0-2 1.2l-2.3-.9-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.3-.9a7 7 0 0 0 2 1.2L10 21h4l.6-2.5a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"></path></svg><span class="shopgrade-action-text">설정하기</span>
							</button>
						</div>
					</div>
				</div>
			</div>

			`;

			modal = $(this).showModalFlat(
				'쇼핑 등급 설정',
				setGroup_modal,
				true,
				true,
				function () {        // 확인 버튼 콜백
					if (hasShopgradeAutoCriteriaGap()) {
						showShopgradeCriteriaGapNotice();
						return;
					}
					cleanupShoppingGradeModal();
					modal.modal('hide');
    		},
				'닫기',
				'닫기',
				'cl-cmmodal cl-s-btn cl-p130 cl-p0 cover shopgrade-setting-modal',
				true,
				cleanupShoppingGradeModal,
				null,
				cleanupShoppingGradeModal
			);
			modal.closest('.flat-modal').addClass('cl-source-shopgrade-setting-modal-wrap');
			modal.on('click.clShopgradeBackdrop', function(e) {
				if(e.target === this && !window.ClDashboardModal.hasEditableField(this)) modal.modal('hide');
			});
			const modalContent = modal.find('.modal-content').first();
			modalContent.find('.modal-body > .modal-title').first().prependTo(modalContent);
			modal.find('.modal-footer .close-button-dialog').remove();
			modal.find('.modal-footer .ok-button-dialog')
				.removeClass('btn-primary ok-button-dialog')
				.addClass('btn-default close-button-dialog shopgrade-setting-close-action');
			modal.find('.shopgrade-setting-info-popover').popover({
				html: true,
				trigger: 'hover',
				placement: 'right'
			});
			
			// esc 방지 mspark
			$(document).off('keydown.disableEsc').on('keydown.disableEsc', function (e) {
				if (e.key === "Escape" || e.keyCode === 27) {
					e.preventDefault();
					e.stopPropagation();
					return false;
				}
			});

			bindEditEvents(modal);

			setTimeout(() => {
				bindDragAndDrop(); // <== 드래그앤드롭 활성화
			}, 100);

		}

		function getShopgradeAutoCriteriaIntervals() {
			const intervals = [];
			$.each(group_list || [], function (_, grade) {
				if (!grade || String(grade.use_auto) !== '1') return true;
				if (String(grade.grade_seq) === '0') return true;

				const min = Number(String(grade.use_auto_amount_min || '').replace(/,/g, ''));
				const max = Number(String(grade.use_auto_amount_max || '').replace(/,/g, ''));
				if (!isFinite(min) || !isFinite(max) || min >= max) return true;

				intervals.push({ min: min, max: max });
			});

			intervals.sort(function (a, b) {
				if (a.min === b.min) return a.max - b.max;
				return a.min - b.min;
			});

			return intervals;
		}

		function hasShopgradeAutoCriteriaGap() {
			const intervals = getShopgradeAutoCriteriaIntervals();
			if (intervals.length < 2) return false;

			let coveredMax = intervals[0].max;
			for (let i = 1; i < intervals.length; i++) {
				if (coveredMax < intervals[i].min) return true;
				coveredMax = Math.max(coveredMax, intervals[i].max);
			}

			return false;
		}

		function getDefaultShopgradeName() {
			let defaultName = '씨앗등급';
			$.each(group_list || [], function (_, grade) {
				if (grade && String(grade.grade_seq) === '0' && grade.grade_name) {
					defaultName = grade.grade_name;
					return false;
				}
			});
			return defaultName;
		}

		function showShopgradeCriteriaGapNotice() {
			const defaultGradeName = escapeShopgradeText(getDefaultShopgradeName());
			const html = `
				<div class="delete-grade-modal">
					<div class="delete-grade-message">
						등급 기준 사이에 적용되지 않는 구매금액 구간이 있습니다.<br>
						일부 회원은 기준에 맞는 등급이 없습니다.<br>
						해당 회원은 기본 등급(${defaultGradeName})으로 적용됩니다.
					</div>
				</div>
			`;

			const noticeModal = $(window).showModalFlat(
				'안내',
				html,
				true,
				false,
				'',
				'ok',
				'',
				'cl-cmmodal cl-s-btn cl-p0 shopgrade-delete-confirm-modal shopgrade-gap-notice-modal',
				true,
				function () {
					$('.modal-overlay-blocker').remove();
					$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
				}
			);

			setTimeout(() => {
				$('.modal-dialog.cl-cmmodal')
					.not(':last')
					.addClass('shopgrade-auto-policy-covered')
					.append('<div class="modal-overlay-blocker shopgrade-auto-policy-backdrop"></div>');
			}, 10);

			return noticeModal;
		}

		function bindDragAndDrop() {
			function getPointerClientY(event) {
				const originalEvent = event.originalEvent || event;
				const touch = (originalEvent.touches && originalEvent.touches[0])
					|| (originalEvent.changedTouches && originalEvent.changedTouches[0]);

				if (touch && typeof touch.clientY === 'number') return touch.clientY;
				if (typeof event.clientY === 'number') return event.clientY;
				if (typeof originalEvent.clientY === 'number') return originalEvent.clientY;

				return null;
			}

			const $gradeList = $('.grade-list-wrap');
			$gradeList
				.off('mousedown.clShopgradeDrag touchstart.clShopgradeDrag', '.drag-handle')
				.on('mousedown.clShopgradeDrag touchstart.clShopgradeDrag', '.drag-handle', function (event) {
					const pointerClientY = getPointerClientY(event);
					if (pointerClientY === null) return;

					const $gradeBlock = $(this).closest('.grade-block');
					const gradeBlockRect = $gradeBlock[0].getBoundingClientRect();
					$gradeBlock.data('cl-sort-grab-y', pointerClientY - gradeBlockRect.top);
				});

			$gradeList.sortable({
				handle: '.drag-handle',
				items: '.grade-block:not([data-fixed="true"])', // grade_seq=0 은 제외
				placeholder: 'grade-placeholder',
				axis: 'y',
				forcePlaceholderSize: true,
				tolerance: 'pointer',
				start: function (event, ui) {
					const itemWidth = ui.item.outerWidth();
					const itemHeight = ui.item.outerHeight();
					ui.placeholder.css({ width: itemWidth, height: itemHeight });
					ui.helper.css({ width: itemWidth, height: itemHeight }).addClass('cl-shopgrade-dragging');
				},
				sort: function (event, ui) {
					const pointerClientY = getPointerClientY(event);
					const grabOffsetY = ui.helper.data('cl-sort-grab-y');
					if (pointerClientY === null || typeof grabOffsetY !== 'number') return;

					const helperRect = ui.helper[0].getBoundingClientRect();
					const correction = pointerClientY - grabOffsetY - helperRect.top;
					if (Math.abs(correction) < 0.5) return;

					ui.position.top += correction;
					ui.helper.css('top', ui.position.top);
				},
				stop: function (event, ui) {
					ui.item.removeData('cl-sort-grab-y').removeClass('cl-shopgrade-dragging').css({
						width: '',
						height: '',
						position: '',
						top: '',
						right: '',
						bottom: '',
						left: '',
						zIndex: ''
					});
				},
				update: function () {
					const order = [];
					$('.grade-list-wrap .grade-block').each((idx, el) => {
						const $el = $(el);
						const seq = $el.data('seq');
						const fixed = $el.data('fixed');

						if (!fixed) {
							order.push({ seq: seq, grade_seq: idx});
						}
					});

					// 서버에 업데이트 요청
					$.ajax({
						url: '/shop_grade/update_gradeseq',
						type: 'POST',
						data: {
							sid: SID,
							order: JSON.stringify(order)
						},
						success: function (res) {
							if (typeof res === 'string') res = JSON.parse(res);
							if (res.success) {
								console.log('등급 순서가 저장되었습니다.');
							} else {
								alert('순서 저장 실패: ' + (res.error || '알 수 없음'));
							}
						},
						error: function () {
							alert('순서 저장 중 오류가 발생했습니다.');
						}
					});
				}
			});
		}

		function bindEditEvents() {
			$(document).off('click', '.edit-group-btn').on('click', '.edit-group-btn', function () {
				const sgSeq = $(this).data('group');

				$.ajax({
					type: 'POST',
					url: '/shop_grade/get_one',
					data: {	seq: sgSeq,	sid: SID },
					dataType: 'json',
					success: function (res) {
						if (res.success && res.item) {
							openGroupEditModal(res.item);
						} else {
							alert('등급 정보를 불러오지 못했습니다.');
						}
					},
					error: function () {
						alert('서버 오류가 발생했습니다.');
					}
				});
			});
		}

		$(document).off('click', '.auto-adjust-setting').on('click', '.auto-adjust-setting', function () {
			$('#modalAutopolicy').remove();
			$.ajax({
				type: 'POST',
				url: '/shop_grade/get_policy',
				data: { sid: SID },
				dataType: 'json',
				success: function (res) {
					openAutoAdjustModal(res.policy, function () {
						$.ajax({
							type: 'POST',
							url: '/shop_grade/get_policy',
							data: { sid: SID },
							dataType: 'json',
							success: function (res2) {
								const policy = res2.success && res2.policy ? res2.policy : null;
								const html = renderPolicyBox(policy ? policy.cycle_type : null, policy ? policy.accumulate_month : null);
								currentShopgradeAutoPolicyEnabled = !!(policy && policy.cycle_type);
								shopgradeAutoPolicyEnabled = currentShopgradeAutoPolicyEnabled;
								currentShopgradeAutoPolicyCycleType = policy && policy.cycle_type ? String(policy.cycle_type) : '2';
								$('.modal-content .policy-box').html(html);
								$('.modal-content .policy-area').toggleClass('policy-empty-area', !policy || !policy.cycle_type);
							}
						});
					});
				}
			});
		});

		// 등급 자동조정 설정
		function openAutoAdjustModal(policy, onSaveCallback) {
			const autogradecycle = $.lang[LANG]['manager.list.member.shopgrade.autogradecycle'],
						autogradepolicyperiod = $.lang[LANG]['manager.list.member.shopgrade.autogradepolicyperiod'];
			const restoreAutoPolicyParentModal = function () {
				$('.cl-shopgrade-auto-policy-tooltip').remove();
				$('.auto-policy-month-select-floating-menu').remove();
				$('.auto-policy-month-select').removeClass('open has-floating-menu');
				$('.modal-overlay-blocker.shopgrade-auto-policy-backdrop').remove();
				$('.shopgrade-auto-policy-covered .modal-overlay-blocker').remove();
				$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
				$('.shopgrade-auto-policy-parent-covered').removeClass('shopgrade-auto-policy-parent-covered');
			};
			const modalAutopolicy = `
			<form id="auto-adjust-form">
				<input type="hidden" name="base_date">
				<input type="hidden" name="start_date">
				<input type="hidden" name="end_date">
				<div class="mng-modal-body">
					<table class="grade-create-table">
						<tr>
							<td class="form-title"><span class="shopgrade-auto-policy-title-label">자동 변경 주기</span><span class="config-tooltip">
									<svg class="sg-grade-use cl_icon_info shopgrade-auto-policy-help" viewBox="0 0 13 13" width="13" height="13" tabindex="0" data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${autogradecycle}"><path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/><rect x="6" y="9" width="1" height="1"/><path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 .06-.01.12 0 .2h1.02c0-.07.01-.15.02-.23.08-.62.52-.76 1.08-.76.63 0 1.02.37 1.02.95-.01.48-.3.87-.76 1.34C6.21 6.97 6.02 7.37 6 8h.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
									</svg>
								</span>
							</td>
							<td>
								<div class="form-inline cycle_type">
									<label class="shopgrade-auto-policy-radio">
										<input type="radio" name="cycle_type" value="1">
										<span class="shopgrade-auto-policy-radio-ui" aria-hidden="true"></span>
										<span class="shopgrade-auto-policy-radio-text">주 단위(매주 월요일 갱신)</span>
									</label>
									<label class="shopgrade-auto-policy-radio">
										<input type="radio" name="cycle_type" value="2">
										<span class="shopgrade-auto-policy-radio-ui" aria-hidden="true"></span>
										<span class="shopgrade-auto-policy-radio-text">월 단위(매월 1일 갱신)</span>
									</label>
								</div>
							</td>
						</tr>
						<tr>
							<td class="form-title"><span class="shopgrade-auto-policy-title-label">누적 기간</span><span class="config-tooltip">
									<svg class="sg-grade-use cl_icon_info shopgrade-auto-policy-help" viewBox="0 0 13 13" width="13" height="13" tabindex="0" data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${autogradepolicyperiod}"><path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/><rect x="6" y="9" width="1" height="1"/><path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 .06-.01.12 0 .2h1.02c0-.07.01-.15.02-.23.08-.62.52-.76 1.08-.76.63 0 1.02.37 1.02.95-.01.48-.3.87-.76 1.34C6.21 6.97 6.02 7.37 6 8h.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
									</svg>
								</span>							
							</td>
							<td>
								<div class="form-inline">
									<select name="accumulate_month" class="grade_select">
										<option value="1">최근 1개월</option>
										<option value="2">최근 2개월</option>
										<option value="3">최근 3개월</option>
										<option value="6">최근 6개월</option>
										<option value="12">최근 12개월</option>
										<option value="24">최근 24개월</option>
										<option value="36">최근 36개월</option>
										<option value="48">최근 48개월</option>
										<option value="60">최근 60개월</option>
										<option value="72">최근 72개월</option>
									</select>
									간의 총 구매 금액
								</div>
							</td>
						</tr>
						<tr>
							<td class="form-title">변경 시점 예시</td>
							<td class="policy-preview"></td>
						</tr>
					</table>
				</div>
			</form>
			`;

			const policy_modal = $('<div>').showModalFlat(
				'등급 자동 조정 설정',
				modalAutopolicy,
				true,
				true,
				function () {
					const formData = $('#auto-adjust-form').serializeArray();
					const data = { sid: SID };
					formData.forEach(e => data[e.name] = e.value);

					$.ajax({
						type: 'POST',
						url: '/shop_grade/update_policy',
						data: data,
						dataType: 'json',
						success: function (res) {
							if (res.success) {
								alert('설정이 저장되었습니다.');
								policy_modal.modal('hide');
								$('#modalAutopolicy').remove();
								restoreAutoPolicyParentModal();

								if (typeof onSaveCallback === 'function') {
									onSaveCallback();
								}

							} else {
								alert('설정 저장 실패: ' + res.error);
							}
						},
						error: function () {
							alert('서버 오류 발생');
						}
					});
				},
				'취소',
				'저장',
				'cl-cmmodal cl-s-btn w560 cl-p130 cl-p0 cover shopgrade-auto-policy-modal',
				true,
				restoreAutoPolicyParentModal,
				null,
				restoreAutoPolicyParentModal
			);
			policy_modal.closest('.flat-modal').addClass('cl-source-shopgrade-auto-policy-modal-wrap');
			policy_modal.addClass('shopgrade-auto-policy-modal-scroll');
			policy_modal.find('.modal-body > .modal-title').first().prependTo(policy_modal.find('.modal-content').first());

			setTimeout(() => {

				const $coveredModals = $('.modal-dialog.cl-cmmodal')
					.not(':last') // 가장 마지막에 열린 모달 제외
					.addClass('shopgrade-auto-policy-covered');
				$coveredModals.closest('.flat-modal').addClass('shopgrade-auto-policy-parent-covered');

				const $form = $('#auto-adjust-form');
				const $cycleType = $form.find('input[name="cycle_type"]');
				const $accumulateSelect = $form.find('select[name="accumulate_month"]');
				const $autoPolicyHelp = $form.find('.shopgrade-auto-policy-help');

				if ($.fn.tooltip) {
					$autoPolicyHelp.tooltip({
						html: true,
						container: 'body',
						placement: 'right',
						trigger: 'hover focus',
						template: '<div class="tooltip cl-shopgrade-auto-policy-tooltip" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>'
					}).on('shown.bs.tooltip.shopgradeAutoPolicy', function () {
						const modalZIndex = parseInt($form.closest('.flat-modal').css('z-index'), 10) || 1000000;
						$('.cl-shopgrade-auto-policy-tooltip').last().css('z-index', modalZIndex + 2);
					});
				}

				if (!policy) {
					$cycleType.filter('[value="2"]').prop('checked', true);
					$accumulateSelect.val('1');
				}

				if (policy) {
					$cycleType.filter(`[value="${policy.cycle_type}"]`).prop('checked', true);
					$accumulateSelect.val(policy.accumulate_month);
				}

				function syncAutoPolicyMonthSelect() {
					const $custom = $form.find('.auto-policy-month-select');
					if (!$custom.length) return;

					const isWeekly = $cycleType.filter(':checked').val() === '1';
					const selectedText = isWeekly
						? '최근 1주일'
						: $accumulateSelect.find('option:selected').text();
					$custom.find('.auto-policy-month-select-value').text(selectedText);
					$custom.find('.auto-policy-month-select-option').removeClass('selected');
					if (!isWeekly) {
						$custom.find(`.auto-policy-month-select-option[data-value="${$accumulateSelect.val()}"]`).addClass('selected');
					}
					$custom.toggleClass('disabled', $accumulateSelect.prop('disabled'));
				}

				function buildAutoPolicyMonthSelect() {
					if ($accumulateSelect.next('.auto-policy-month-select').length) return;

					const $custom = $('<div/>', { 'class': 'auto-policy-month-select', tabindex: 0 });
					const $button = $('<button/>', { type: 'button', 'class': 'auto-policy-month-select-btn' });
					const $value = $('<span/>', { 'class': 'auto-policy-month-select-value' });
					const $menu = $('<div/>', { 'class': 'auto-policy-month-select-menu' });

					$accumulateSelect.find('option').each(function () {
						const $option = $(this);
						$menu.append($('<button/>', {
							type: 'button',
							'class': 'auto-policy-month-select-option',
							'data-value': $option.val(),
							text: $option.text()
						}));
					});

					$button.append($value);
					$custom.append($button, $menu);
					$accumulateSelect.addClass('auto-policy-native-select').after($custom);
					syncAutoPolicyMonthSelect();
				}

				function removeAutoPolicyFloatingMonthSelect() {
					$('.auto-policy-month-select-floating-menu').remove();
					$('.auto-policy-month-select').removeClass('open has-floating-menu');
				}

				function openAutoPolicyFloatingMonthSelect($wrap) {
					removeAutoPolicyFloatingMonthSelect();

					const $button = $wrap.find('.auto-policy-month-select-btn');
					const offset = $button.offset();
					const $menu = $wrap.find('.auto-policy-month-select-menu').clone();
					const modalZIndex = parseInt($form.closest('.flat-modal').css('z-index'), 10) || 1000000;

					$wrap.addClass('open has-floating-menu');
					$menu
						.addClass('auto-policy-month-select-floating-menu')
						.css({
							top: offset.top + $button.outerHeight() + 2,
							left: offset.left,
							width: $button.outerWidth(),
							zIndex: modalZIndex + 1
						})
						.appendTo('body')
						.show();
				}

				buildAutoPolicyMonthSelect();

				$(document).off('click.autoPolicyMonthSelect').on('click.autoPolicyMonthSelect', function (e) {
					if (!$(e.target).closest('.auto-policy-month-select, .auto-policy-month-select-floating-menu').length) {
						removeAutoPolicyFloatingMonthSelect();
					}
				});

				$form.off('click.autoPolicyMonthSelectBtn', '.auto-policy-month-select-btn').on('click.autoPolicyMonthSelectBtn', '.auto-policy-month-select-btn', function (e) {
					e.preventDefault();
					e.stopPropagation();
					const $wrap = $(this).closest('.auto-policy-month-select');
					if ($wrap.hasClass('disabled')) return;
					if ($wrap.hasClass('open')) {
						removeAutoPolicyFloatingMonthSelect();
						return;
					}
					openAutoPolicyFloatingMonthSelect($wrap);
				});

				$form.off('click.autoPolicyMonthSelectOption', '.auto-policy-month-select-option').on('click.autoPolicyMonthSelectOption', '.auto-policy-month-select-option', function (e) {
					e.preventDefault();
					e.stopPropagation();
					const $option = $(this);
					$accumulateSelect.val($option.attr('data-value'));
					syncAutoPolicyMonthSelect();
					removeAutoPolicyFloatingMonthSelect();
					$accumulateSelect.trigger('change');
				});

				$(document).off('click.autoPolicyMonthSelectFloatingOption').on('click.autoPolicyMonthSelectFloatingOption', '.auto-policy-month-select-floating-menu .auto-policy-month-select-option', function (e) {
					e.preventDefault();
					e.stopPropagation();
					const $option = $(this);
					$accumulateSelect.val($option.attr('data-value'));
					syncAutoPolicyMonthSelect();
					removeAutoPolicyFloatingMonthSelect();
					$accumulateSelect.trigger('change');
				});

				function formatDateLocal(date) {
					return date.getFullYear() + '-' +
						String(date.getMonth() + 1).padStart(2, '0') + '-' +
						String(date.getDate()).padStart(2, '0');
				}

				$form.find('input, select').off('change.policyPreview').on('change.policyPreview', function () {
					const type = $form.find('input[name="cycle_type"]:checked').val();
					const month = parseInt($form.find('select[name="accumulate_month"]').val(), 10);
					const today = new Date();

					if (type === '1') {
						$form.find('select[name="accumulate_month"]').prop('disabled', true);
					} else {
						$form.find('select[name="accumulate_month"]').prop('disabled', false);
					}
					syncAutoPolicyMonthSelect();

					let start, end, baseDate;

					if (type === '1') {
						const day = today.getDay();
						const diffToMon = ((1 - day + 7) % 7) || 7;
						baseDate = new Date(today);
						baseDate.setDate(today.getDate() + diffToMon);
						start = new Date(baseDate);
						start.setDate(start.getDate() - 7);
						end = new Date(baseDate);
						end.setDate(end.getDate() - 1);
					} else {
						baseDate = new Date(today.getFullYear(), today.getMonth() + 1, 1); // 기준일: 다음달 1일
						start = new Date(today.getFullYear(), today.getMonth() + 1 - month, 1); // 누적 시작일
						end = new Date(today.getFullYear(), today.getMonth() + 1, 0); // 누적 종료일 (이번달 말일)
					}
					const baseDateFormatted = formatDateLocal(baseDate);
					const startStr = formatDateLocal(start);
					const endStr = formatDateLocal(end);

					const preview = `
						<div class="grade-changeex shopgrade-auto-policy-preview-text">
							<span class="policy-date-text">${baseDateFormatted}</span> 일에 <span class="policy-date-text">${startStr}</span> ~ <span class="policy-date-text">${endStr}</span> 간의 총 누적 기준으로 변경됩니다.
						</div>
					`;

					$('.policy-preview').html(preview);
					$form.find('input[name="base_date"]').val(baseDateFormatted);
					$form.find('input[name="start_date"]').val(startStr);
					$form.find('input[name="end_date"]').val(endStr);
				});

				$form.find('input, select').trigger('change');
			}, 50);
		}

		// 등급 추가
		$(document).off('click', '.create-group-btn').on('click', '.create-group-btn', function () {
			openGradeModal('add', {}); 
		});

		// 등급 수정
		function openGroupEditModal(data) {
			openGradeModal('edit', data);
		}


		function stripNumberOnly($form) {
			$form.find('input[numberOnly]').each(function () {
				this.value = normalizeIntegerInputValue(this.value);
			});
		}

		function normalizeIntegerInputValue(value, max) {
			value = (value == null) ? '' : String(value).replace(/,/g, '').trim();
			if (value === '') return '';

			const num = parseFloat(value.replace(/[^0-9.]/g, ''));
			if (!isFinite(num)) return '';

			let intValue = Math.floor(num);
			if (typeof max !== 'undefined') intValue = Math.min(intValue, max);
			return String(intValue);
		}

		function formatNumberFieldsOnce($form) {
			const names = [
				'use_auto_amount_min', 'use_auto_amount_max',
				'discount_amount', 'discount_value', 'discount_max',
				'reserve_amount',  'reserve_value',  'reserve_max'
			];
			names.forEach((n) => {
				const $el = $form.find(`input[name="${n}"]`);
				if (!$el.length) return;
				let v = $el.val();
				if (v == null || v === '') return;
				v = normalizeIntegerInputValue(v);
				const withComma = (window.addCommas ? window.addCommas(v) : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
				$el.val(withComma);
			});
		}

		function alertShopgradeAutoPolicyRequired() {
			alert('등급 자동 조정 설정을 해주세요.');
		}

		function syncShopgradeAutoPolicyToggle($form) {
			if (!$form || !$form.length) $form = $('#grade-form').last();
			const $useAuto = $form.find('input[name="use_auto"]');
			if (!$useAuto.length) return;

			const disabled = !currentShopgradeAutoPolicyEnabled;
			const $switch = $useAuto.closest('.simple-switch');
			$switch.toggleClass('shopgrade-auto-policy-disabled', disabled);
			$useAuto.attr('aria-disabled', disabled ? 'true' : 'false');

			if (disabled) {
				$useAuto.prop('checked', false);
				$form.find('input[name="use_auto_amount_min"], input[name="use_auto_amount_max"]')
					.prop('required', false)
					.prop('disabled', true)
					.removeClass('input-error');
				$form.find('.criteria-row').hide();
				$form.find('.criteria-divider, .auto-error-row').hide();
			}
		}

		function openGradeModal(mode, data = {}) {
			const isDefaultGrade = mode === 'edit' && String(data.grade_seq) === '0';
			const title = (mode === 'edit') ? '쇼핑 등급 수정' : '쇼핑 등급 추가';
			const html  = getGradeFormHtml(data, mode);
			const useShopgradeFormStyle = mode === 'add' || mode === 'edit';
			const modalClass = 'cl-cmmodal cl-s-btn cl-p130 cl-p0 cover' + (useShopgradeFormStyle ? ' shopgrade-add-modal,cl-source-shopgrade-form-modal-wrap' : '');
			const removeShopgradeModalOverlay = function () {
				$('.modal-overlay-blocker').remove();
				$('.shopgrade-add-modal-covered').removeClass('shopgrade-add-modal-covered');
				$('.shopgrade-add-modal-covered-wrap').removeClass('shopgrade-add-modal-covered-wrap');
			};

			const modal = $('<div>').showModalFlat(
				title,
				html,
				true,
				true,
				function onConfirm() {
					const $form = $('#grade-form').last();
					const $input = $form.find('.grade_name');
					const gradeNameVal = $.trim($input.val());
					$input.val(gradeNameVal);
					$form.find('.input-error').removeClass('input-error');
					$('.grade-error-text, .auto-error-row').remove();
					$form.find('.shopgrade-has-error').removeClass('shopgrade-has-error');
					let valid = true;
					let $firstInvalid = $();
					if ($.trim($input.val()) === '') {
						$input.closest('tr').addClass('shopgrade-has-error');
						$input.addClass('input-error')
									.after(`
										<div class="grade-error-text">
											<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
												<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
												<rect x="6" y="3" width="1" height="5"></rect>
												<rect x="6" y="9" width="1" height="1"></rect>
											</svg> 등급 이름을 입력 해 주세요.
										</div>
									`).focus();
						$input.next('.grade-error-text').contents().filter(function () {
							return this.nodeType === 3;
						}).remove();
						$input.next('.grade-error-text').append(document.createTextNode('등급 이름을 입력해주세요.'));

						$(document).off('input.grade_name').on('input.grade_name', 'input.grade_name', function () {
							const $t = $(this);
							if ($t.val().trim().length > 0) {
								$t.removeClass('input-error');
								$t.next('.grade-error-text').remove();
								$t.closest('tr').removeClass('shopgrade-has-error');
							}
						});
						$firstInvalid = $input;
						valid = false;
					}

					const isAutoChecked     = !isDefaultGrade && $form.find('input[name="use_auto"]').is(':checked');
					const isDiscountChecked = $form.find('input[name="discount_use"]').is(':checked');
					const isReserveChecked  = $form.find('input[name="reserve_use"]').is(':checked');

					if (isAutoChecked && !currentShopgradeAutoPolicyEnabled) {
						syncShopgradeAutoPolicyToggle($form);
						alertShopgradeAutoPolicyRequired();
						return false;
					}

					function reqInput($el) {
						const val = $.trim($el.val());
						const num = Number(String(val).replace(/,/g, ''));

						if (val === '' || val === '0' || (!isNaN(num) && num === 0)) {
							$el.addClass('input-error');
							if (!$firstInvalid.length) $firstInvalid = $el;
							valid = false;
						} else {
							$el.removeClass('input-error');
						}
					}

					function reqSelect($el) {
						const val = $.trim($el.val());

						if (val === '' || val == null) {
							$el.addClass('input-error');
							if (!$firstInvalid.length) $firstInvalid = $el;
							valid = false;
						} else {
							$el.removeClass('input-error');
						}
					}

					// 가시 상태에 따라 필수 검사
					reqInput($input);
					if (gradeNameVal !== '') {
						let hasDuplicateGradeName = false;
						$.each(group_list || [], function (_, grade) {
							if (!grade) return true;
							if (mode === 'edit' && String(grade.seq) === String(data.seq)) return true;
							if ($.trim(grade.grade_name || '') === gradeNameVal) {
								hasDuplicateGradeName = true;
								return false;
							}
						});

						if (hasDuplicateGradeName) {
							$input.next('.grade-error-text').remove();
							$input.closest('tr').addClass('shopgrade-has-error');
							$input.addClass('input-error').after(`
								<div class="grade-error-text">
									<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
										<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
										<rect x="6" y="3" width="1" height="5"></rect>
										<rect x="6" y="9" width="1" height="1"></rect>
									</svg>
								</div>
							`);
							$input.next('.grade-error-text').append(document.createTextNode('이미 생성된 등급이름 입니다.'));
							if (!$firstInvalid.length) $firstInvalid = $input;
							valid = false;
						}
					}

					if (isAutoChecked) {
						reqInput($form.find('input[name="use_auto_amount_min"]'));
						reqInput($form.find('input[name="use_auto_amount_max"]'));
					}
					if (isDiscountChecked) {
						reqInput($form.find('input[name="discount_amount"]'));
						reqInput($form.find('input[name="discount_value"]'));
						reqSelect($form.find('select[name="discount_type"]'));
						if ($form.find('select[name="discount_type"]').val() === '0') {
							reqInput($form.find('input[name="discount_max"]'));
						}
					}
					if (isReserveChecked) {
						reqInput($form.find('input[name="reserve_amount"]'));
						reqInput($form.find('input[name="reserve_value"]'));
						reqSelect($form.find('select[name="reserve_type"]'));
						if ($form.find('select[name="reserve_type"]').val() === '0') {
							reqInput($form.find('input[name="reserve_max"]'));
						}
					}

					if (isAutoChecked) {
						const $autoMin = $form.find('input[name="use_auto_amount_min"]');
						const $autoMax = $form.find('input[name="use_auto_amount_max"]');
						const autoMinVal = $.trim($autoMin.val());
						const autoMaxVal = $.trim($autoMax.val());
						const autoMin = Number(String(autoMinVal).replace(/,/g, ''));
						const autoMax = Number(String(autoMaxVal).replace(/,/g, ''));
						let hasAutoOverlap = false;

						if (autoMinVal !== '' && autoMaxVal !== '' && autoMin > 0 && autoMax > 0 && autoMin < autoMax) {
							$.each(group_list || [], function (_, grade) {
								if (!grade || String(grade.use_auto) !== '1') return true;
								if (String(grade.grade_seq) === '0') return true;
								if (mode === 'edit' && String(grade.seq) === String(data.seq)) return true;

								const gradeMin = Number(String(grade.use_auto_amount_min || 0).replace(/,/g, ''));
								const gradeMax = Number(String(grade.use_auto_amount_max || 0).replace(/,/g, '')) || 1000000000000;
								if (autoMin < gradeMax && autoMax > gradeMin) {
									hasAutoOverlap = true;
									return false;
								}
							});
						}

						if (hasAutoOverlap) {
							$('.auto-error-row').remove();
							$form.find('.criteria-row').after(`
								<div class="auto-error-text auto-error-row">
									<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
										<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
										<rect x="6" y="3" width="1" height="5"></rect>
										<rect x="6" y="9" width="1" height="1"></rect>
									</svg> 중복된 기준의 쇼핑등급이 존재합니다.
								</div>
							`);
							$form.find('.auto-error-row').last().contents().filter(function () {
								return this.nodeType === 3;
							}).remove();
							$form.find('.auto-error-row').last().append(document.createTextNode('동일한 기준의 쇼핑등급이 존재합니다.'));
							$autoMin.add($autoMax).addClass('input-error');
							if (!$firstInvalid.length) $firstInvalid = $autoMin;
							valid = false;
						}
					}
					if (!valid) {
						if ($firstInvalid.length) $firstInvalid.focus();
						return false;
					}

					// 서버 전송 전 숫자 정제
					stripNumberOnly($form);
					const formData = new FormData($form[0]);
					formData.append('sid', SID);
					if (mode === 'edit' && typeof data.seq !== 'undefined') {
						formData.append('seq', data.seq);
					}
					if (isDefaultGrade) {
						if (typeof formData.set === 'function') {
							formData.set('use_auto', '0');
							formData.set('use_auto_amount_min', '0');
							formData.set('use_auto_amount_max', '0');
						} else {
							formData.append('use_auto_amount_min', '0');
							formData.append('use_auto_amount_max', '0');
						}
					}
					if ($form.find('select[name="discount_type"]').val() === '1') {
						if (typeof formData.set === 'function') formData.set('discount_max', '0');
						else formData.append('discount_max', '0');
					}
					if ($form.find('select[name="reserve_type"]').val() === '1') {
						if (typeof formData.set === 'function') formData.set('reserve_max', '0');
						else formData.append('reserve_max', '0');
					}

					const url = (mode === 'edit')
						? '/shop_grade/update/type/edit'
						: '/shop_grade/update/type/add';

					// 상태 트리거(뷰 갱신)
					$form.find('input[name="use_auto"]').trigger('change');
					$form.find('input[name="discount_use"]').trigger('change');
					$form.find('input[name="reserve_use"]').trigger('change');

					$.ajax({
						type: 'POST',
						url,
						data: formData,
						processData: false,
						contentType: false,
						dataType: 'json',
						success: function (res) {
							if ((mode === 'edit' && res.success) || (mode === 'add' && !res.error)) {
								alert(mode === 'edit' ? '수정되었습니다.' : '저장되었습니다.');
								modal.modal('hide');
								removeShopgradeModalOverlay();
								refreshGradeList();
								return;
							}

							// 에러 처리
							const err = res.error;
							if (err === 'auto_policy_required') {
								syncShopgradeAutoPolicyToggle($form);
								alertShopgradeAutoPolicyRequired();
								return;
							}
							if (err === 'grade_name') {
								const $in = $form.find('.grade_name');
								$in.next('.grade-error-text').remove();
								$in.closest('tr').addClass('shopgrade-has-error');
								$in.addClass('input-error').after(`
									<div class="grade-error-text">
										<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
											<rect x="6" y="3" width="1" height="5"></rect>
											<rect x="6" y="9" width="1" height="1"></rect>
										</svg> 중복된 등급 이름 입니다.
									</div>
								`).focus();
								$in.next('.grade-error-text').contents().filter(function () {
									return this.nodeType === 3;
								}).remove();
								$in.next('.grade-error-text').append(document.createTextNode('이미 생성된 등급이름 입니다.'));
								$(document).off('input.grade_name').on('input.grade_name', 'input.grade_name', function () {
									const $t = $(this);
									if ($t.val().trim().length > 0) {
										$t.removeClass('input-error');
										$t.next('.grade-error-text').remove();
										$t.closest('tr').removeClass('shopgrade-has-error');
									}
								});
								return;
							}

							if (err === 'use_auto') {
								$('.auto-error-row').remove();
								const $autoMin = $form.find('input[name="use_auto_amount_min"]');
								const $autoMax = $form.find('input[name="use_auto_amount_max"]');
								const autoMinVal = $.trim($autoMin.val());
								const autoMaxVal = $.trim($autoMax.val());
								if (autoMinVal === '' || autoMaxVal === '') {
									$autoMin.add($autoMax).filter(function () {
										return $.trim($(this).val()) === '';
									}).addClass('input-error');
									return;
								}
								$form.find('.criteria-row').after(`
									<div class="auto-error-text auto-error-row">
										<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
											<rect x="6" y="3" width="1" height="5"></rect>
											<rect x="6" y="9" width="1" height="1"></rect>
										</svg> 중복된 기준의 쇼핑등급이 존재합니다.
									</div>
								`);
								$form.find('.auto-error-row').last().contents().filter(function () {
									return this.nodeType === 3;
								}).remove();
								$form.find('.auto-error-row').last().append(document.createTextNode('동일한 기준의 쇼핑등급이 존재합니다.'));
								$autoMin.add($autoMax).addClass('input-error');
								return;
							}

							if (err === 'invalid_range') {
								$('.auto-error-row').remove();
								$form.find('.criteria-row').after(`
									<div class="auto-error-text auto-error-row">
										<svg viewBox="0 0 13 13" width="13" height="13" fill="currentColor">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"></path>
											<rect x="6" y="3" width="1" height="5"></rect>
											<rect x="6" y="9" width="1" height="1"></rect>
										</svg> 최소값이 최대값보다 크거나 같습니다.
									</div>
								`);
								$form.find('.auto-error-row').last().contents().filter(function () {
									return this.nodeType === 3;
								}).remove();
								$form.find('.auto-error-row').last().append(document.createTextNode('최소값이 최대값보다 크거나 같습니다.'));
								$form.find('input[name="use_auto_amount_min"], input[name="use_auto_amount_max"]').addClass('input-error');
								return;
							}

							if (err === 'nama_full') {
								alert('쇼핑등급은 최대 20개까지만 등록할 수 있습니다.');
								return;
							}

							alert(res.error || '처리에 실패했습니다.');
						},
						error: function () {
							alert('서버 오류가 발생했습니다.');
						}
					});
				},
				'취소',
				'저장',
				modalClass,
				true,
				removeShopgradeModalOverlay,
				'',
				removeShopgradeModalOverlay
			);

			if (useShopgradeFormStyle) {
				modal.closest('.flat-modal').addClass('cl-source-shopgrade-form-modal-wrap');
				const shopgradeFormModalContent = modal.find('.modal-content').first();
				shopgradeFormModalContent.find('.modal-body > .modal-title').first().prependTo(shopgradeFormModalContent);
				modal.addClass('shopgrade-add-modal-scroll');
				$('.modal-dialog.shopgrade-setting-modal')
					.addClass('shopgrade-add-modal-covered')
					.closest('.modal')
					.addClass('shopgrade-add-modal-covered-wrap');
				modal.find('.config-tooltip svg.sg-grade-use')
					.attr({
						'xmlns': 'http://www.w3.org/2000/svg',
						'viewBox': '0 0 13 13',
						'width': '13',
						'height': '13'
					})
					.html('<path d="M0 6.5a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm1 0C1 9.54 3.46 12 6.5 12S12 9.54 12 6.5 9.54 1 6.5 1 1 3.46 1 6.5ZM6 10V9h1v1H6Zm0-2c.02-.67.35-1.29.88-1.69.42-.33.69-.81.76-1.34a.923.923 0 0 0-.87-.96h-.14c-.56 0-1 .14-1.08.76 0 .08-.02.16-.02.23H4.51v-.2c.07-1.06.98-1.87 2.04-1.8.04 0 .08 0 .12.01A1.89 1.89 0 0 1 8.7 4.77v.11c-.07.74-.44 1.42-1.03 1.88-.63.62-.67.91-.68 1.25H6Z"/>');
				modal.find('#grade-form input[type="text"]').not('.grade_name').attr('placeholder', '0');
				modal.find('select[name="discount_type"], select[name="reserve_type"]').each(function () {
					var $select = $(this);
					var $wonOption = $select.find('option[value="1"]');
					var $percentOption = $select.find('option[value="0"]');
					if ($wonOption.length && $percentOption.length) {
						$wonOption.insertBefore($percentOption);
					}
				});
				modal.find('.modal-footer .close-button-dialog').text('취소');
				modal.find('.delivery-benefit-toggle-row').closest('tr').addClass('delivery-benefit-row');
				modal.find('.grade-create-table tr:has(td[colspan] hr)').addClass('shopgrade-hr-row');
				var $criteriaRow = modal.find('.criteria-row');
				$criteriaRow.closest('tr').addClass('auto-grade-row');
				var $autoMin = $criteriaRow.find('input[name="use_auto_amount_min"]');
				var $autoMax = $criteriaRow.find('input[name="use_auto_amount_max"]');
				var criteriaCycleText = currentShopgradeAutoPolicyCycleType === '1' ? '매주' : '매월';
				if ($criteriaRow.length && $autoMin.length && $autoMax.length) {
					$criteriaRow.empty().append(
						$('<div/>', { 'class': 'form-inline3 criteria-title' }).append(
							document.createTextNode('등급 충족 기준 : '),
							$('<span/>', { 'class': 'criteria-cycle', text: criteriaCycleText })
						),
						$('<div/>', { 'class': 'criteria-amount-row criteria-amount-line' }).append(
							$('<span/>', { 'class': 'criteria-label', text: '구매 금액' }),
							$('<span/>', { 'class': 'criteria-input-wrap' }).append($autoMin),
							$('<span/>', { 'class': 'criteria-unit', text: '원 이상,' }),
							$('<span/>', { 'class': 'criteria-input-wrap' }).append($autoMax),
							$('<span/>', { 'class': 'criteria-unit', text: '원 미만' })
						)
					);
				}
			}

			// 모달 겹침 방지 오버레이
			setTimeout(() => {
				const $coveredModals = $('.modal-dialog.cl-cmmodal').not(':last');
				if (useShopgradeFormStyle) {
					$coveredModals.filter('.shopgrade-setting-modal')
						.addClass('shopgrade-add-modal-covered')
						.closest('.modal')
						.addClass('shopgrade-add-modal-covered-wrap');
				} else {
					$coveredModals.append('<div class="modal-overlay-blocker"></div>');
				}
				const $gradeForm = $('#grade-form').last();
				formatNumberFieldsOnce($gradeForm);
				$gradeForm.find('input[name="use_auto"], input[name="discount_use"], input[name="reserve_use"], input[name="delivery_benefit"], select[name="discount_type"], select[name="reserve_type"]').trigger('change');
				syncShopgradeAutoPolicyToggle($gradeForm);
				if (useShopgradeFormStyle) {
					modal.find('.discount-benefit-row:not(.discount-max-row), .reserve-benefit-row:not(.reserve-max-row)').each(function () {
						var $row = $(this);
						var isDiscountRow = $row.hasClass('discount-benefit-row');
						$row.closest('tr').addClass(isDiscountRow ? 'discount-benefit-form-row' : 'reserve-benefit-form-row');
						var isEnabled = isDiscountRow
							? modal.find('input[name="discount_use"]').is(':checked')
							: modal.find('input[name="reserve_use"]').is(':checked');
						var $amount = $row.find('.pos-relative').first().detach();
						var $value = $row.find('input.input-ms').first().detach();
						var $select = $row.find('select').first().detach();
						var $label = $row.find('span').last().detach();
						var $amountUnit = $amount.children('.pos-span, .pos-span1, .pos-span2').last();
						var $conditionSpan = $amount.children('span').not('.pos-span, .pos-span1, .pos-span2').last();
						var amountUnitText = $.trim($amountUnit.text());
						var amountConditionText = $.trim($amount.contents().filter(function () {
							return this.nodeType === 3;
						}).text());
						if (!amountConditionText && $conditionSpan.length) {
							amountConditionText = $.trim($conditionSpan.text());
						}
						$conditionSpan.remove();
						$amountUnit.remove();
						$amount.contents().filter(function () {
							return this.nodeType === 3;
						}).remove();
						var conditionText = amountConditionText || $.trim($row.contents().filter(function () {
							return this.nodeType === 3;
						}).text());
						if (amountUnitText) {
							conditionText = amountUnitText + (conditionText ? ' ' + conditionText : '');
						}
						$row.empty().addClass('shopgrade-benefit-line').append(
							$amount,
							$('<span/>', { 'class': 'benefit-condition', text: conditionText }),
							$value,
							$select,
							$label
						);
						$row.css('display', isEnabled ? 'grid' : 'none');
					});
					modal.find('.discount-max-row, .reserve-max-row').each(function () {
						var $row = $(this);
						var isDiscountRow = $row.hasClass('discount-max-row');
						var isEnabled = isDiscountRow
							? modal.find('input[name="discount_use"]').is(':checked')
							: modal.find('input[name="reserve_use"]').is(':checked');
						var $maxLabel = $row.find('.max-label').first().detach();
						var $maxInput = $row.find('.pos-relative').first().detach();
						$maxInput.children('.pos-span, .pos-span1, .pos-span2').last().addClass('benefit-max-unit');
						$row.empty().addClass('shopgrade-benefit-max-line').append(
							$('<span/>', { 'class': 'benefit-condition' }),
							$maxLabel,
							$maxInput,
							$('<span/>', { 'class': 'benefit-unit-placeholder' })
						);
						var isPercent = isDiscountRow
							? modal.find('select[name="discount_type"]').val() === '0'
							: modal.find('select[name="reserve_type"]').val() === '0';
						$row.css('display', (isEnabled && isPercent) ? 'grid' : 'none');
					});
					$gradeForm.find('input[name="discount_use"], input[name="reserve_use"], select[name="discount_type"], select[name="reserve_type"]').trigger('change');
					modal.find('select[name="discount_type"], select[name="reserve_type"]').each(function () {
						var $select = $(this);
						if ($select.next('.shopgrade-type-select').length) return;
						var $custom = $('<div/>', { 'class': 'shopgrade-type-select', tabindex: 0 });
						var $button = $('<button/>', { type: 'button', 'class': 'shopgrade-type-select-btn' });
						var $value = $('<span/>', { 'class': 'shopgrade-type-select-value', text: $select.find('option:selected').text() });
						var $menu = $('<div/>', { 'class': 'shopgrade-type-select-menu' });
						$select.find('option').each(function () {
							var $option = $(this);
							$menu.append($('<button/>', {
								type: 'button',
								'class': 'shopgrade-type-select-option' + ($option.is(':selected') ? ' selected' : ''),
								'data-value': $option.val(),
								text: $option.text()
							}));
						});
						$button.append($value);
						$custom.append($button, $menu);
						$select.addClass('shopgrade-native-type-select').after($custom);
					});
					syncShopgradeBenefitRows($gradeForm);
				}
			}, 10);
		}



		function normalizeGradeFormData(data = {}, mode = 'edit') {
			const isAddMode = mode === 'add';
			const isDefaultGrade = mode === 'edit' && String(data.grade_seq) === '0';
			const emptyIfNull = (value, fallback = '') => {
				return (value === null || typeof value === 'undefined' || value === 'null') ? fallback : value;
			};
			const isEmptyValue = (value) => {
				return value === null || typeof value === 'undefined' || value === '' || value === 'null';
			};
			const isEmptyNumberValue = (value) => {
				return isEmptyValue(value) || String(value) === '0';
			};
			const emptyIfNoNumber = (value) => {
				return isEmptyNumberValue(value) ? '' : normalizeIntegerInputValue(value);
			};
			const hasNoBenefitSettings = (fields) => {
				return fields.every((field) => isEmptyNumberValue(data[field]));
			};
			const defaultBenefitType = isAddMode ? '0' : '1';
			return {
				seq: emptyIfNull(data.seq),
				grade_seq: emptyIfNull(data.grade_seq),
				grade_name: emptyIfNull(data.grade_name),
				use_auto: isDefaultGrade ? 0 : (hasNoBenefitSettings(['use_auto_amount_min', 'use_auto_amount_max']) ? 0 : emptyIfNull(data.use_auto, 0)),
				use_auto_amount_min: isDefaultGrade ? '' : emptyIfNoNumber(data.use_auto_amount_min),
				use_auto_amount_max: isDefaultGrade ? '' : emptyIfNoNumber(data.use_auto_amount_max),
				discount_use: isAddMode ? 1 : (hasNoBenefitSettings(['discount_amount', 'discount_value', 'discount_max']) ? 0 : emptyIfNull(data.discount_use, 0)),
				discount_amount: emptyIfNoNumber(data.discount_amount),
				discount_value: emptyIfNoNumber(data.discount_value),
				discount_type: emptyIfNull(data.discount_type, defaultBenefitType),
				discount_max: emptyIfNoNumber(data.discount_max),
				reserve_use: isAddMode ? 1 : (hasNoBenefitSettings(['reserve_amount', 'reserve_value', 'reserve_max']) ? 0 : emptyIfNull(data.reserve_use, 0)),
				reserve_amount: emptyIfNoNumber(data.reserve_amount),
				reserve_value: emptyIfNoNumber(data.reserve_value),
				reserve_type: emptyIfNull(data.reserve_type, defaultBenefitType),
				reserve_max: emptyIfNoNumber(data.reserve_max),
				delivery_benefit: isAddMode ? 1 : emptyIfNull(data.delivery_benefit, 0)
			};
		}

		function getGradeFormHtml(data = {}, mode = 'edit') {
			const {
				grade_seq = '',
				grade_name = '',
				use_auto = 0,
				use_auto_amount_min = '',
				use_auto_amount_max = '',
				discount_use = 1,
				discount_amount = '',
				discount_value = '',
				discount_type = '0',
				discount_max = '',
				reserve_use = 1,
				reserve_amount = '',
				reserve_value = '',
				reserve_type = '0',
				reserve_max = '',
				delivery_benefit = 0
			} = normalizeGradeFormData(data, mode);
			const isDefaultGrade = mode === 'edit' && String(grade_seq) === '0';

			const slAutouse   = '&#8226;&nbsp;앞에서 설정한 등급 자동 조정이 반영됩니다. 해당 등급은 사용을 원치 않을 경우 자동으로 등급 변경이 되지 않습니다.<br><br>&#8226;&nbsp;충족 기준은 총 실결제금액에서 각종 할인,쿠폰,적립금, 배송비 등 혜택이 제외된 금액) 기준 입니다.',
						slAddbenefit= $.lang[LANG]['manager.list.member.shopgrade.addbenefit'],
						slSavebenefit=$.lang[LANG]['manager.list.member.shopgrade.savebenefit'],
						slDelibenefit=$.lang[LANG]['manager.list.member.shopgrade.delibenefit'];

			return `
				<form id="grade-form">
					<div class="mng-modal-body">
						<table class="grade-create-table">
							<tr>
								<td class="form-title">등급 이름</td>
								<td>
									<div class="form-inline">
										<input type="text" name="grade_name" class="grade_name" required
													placeholder="등급 이름을 입력 해 주세요." value="${grade_name}">
									</div>
								</td>
							</tr>

							${isDefaultGrade ? '' : `
							<tr>
								<td class="form-title">자동 등급 사용
									<span class="config-tooltip">
										<svg class="sg-grade-use" viewBox="0 0 13 13" width="13" height="13" tabindex="0"
												data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${slAutouse}">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>
											<rect x="6" y="9" width="1" height="1"/>
											<path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 0.06-0.01 0.12 0 0.2h1.02c0-0.07 0.01-0.15 0.02-0.23 0.08-0.62 0.52-0.76 1.08-0.76 0.63 0 1.02 0.37 1.02 0.95 -0.01 0.48-0.3 0.87-0.76 1.34C6.21 6.97 6.02 7.37 6 8h0.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
										</svg>
									</span>
								</td>
								<td>
									<div class="toggle-switch">
										<label class="simple-switch">
											<input type="checkbox" name="use_auto" class="simple-switch-input" value="1" ${(use_auto == 1 && currentShopgradeAutoPolicyEnabled) ? 'checked' : ''}>
											<span class="simple-switch-label" data-on="On" data-off="Off"></span>
											<span class="simple-switch-handle"></span>
										</label>
									</div>

									<div class="criteria-row" style="display: ${use_auto == 1 ? 'block' : 'none'};">
										<div class="form-inline3">등급 충족 기준 : <span class="criteria-cycle">${currentShopgradeAutoPolicyCycleType === '1' ? '매주' : '매월'}</span></div>
										<div class="form-inline">
											구매 금액
											<div class="pos-relative">
												<input type="text" name="use_auto_amount_min" class="input-ss" numberOnly data-keep-comma value="${use_auto_amount_min}">
												<span class="pos-span1">원 이상,</span>
												<input type="text" name="use_auto_amount_max" class="input-ss" numberOnly data-keep-comma value="${use_auto_amount_max}">
												<span class="pos-span2">원 미만</span>
											</div>
										</div>
									</div>
								</td>
							</tr>
							`}

							<tr><td colspan="2"><hr></td></tr>

							<tr>
								<td class="form-title">추가 할인 혜택
									<span class="config-tooltip">
										<svg class="sg-grade-use" viewBox="0 0 13 13" width="13" height="13" tabindex="0"
												data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${slAddbenefit}">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>
											<rect x="6" y="9" width="1" height="1"/>
											<path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 0.06-0.01 0.12 0 0.2h1.02c0-0.07 0.01-0.15 0.02-0.23 0.08-0.62 0.52-0.76 1.08-0.76 0.63 0 1.02 0.37 1.02 0.95 -0.01 0.48-0.3 0.87-0.76 1.34C6.21 6.97 6.02 7.37 6 8h0.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
										</svg>
									</span>
								</td>
								<td>
									<div class="toggle-switch">
										<label class="simple-switch">
											<input type="checkbox" name="discount_use" class="simple-switch-input" value="1" ${discount_use == 1 ? 'checked' : ''}>
											<span class="simple-switch-label" data-on="On" data-off="Off"></span>
											<span class="simple-switch-handle"></span>
										</label>
									</div>

									<div class="form-inline3 discount-benefit-row" style="display: ${discount_use == 1 ? '' : 'none'};">
										<div class="pos-relative">
											<input type="text" name="discount_amount" class="input-mm" numberOnly data-keep-comma value="${discount_amount}">
											<span class="pos-span">원</span>
											<span>이상 구매 시</span>
										</div>
										<input type="text" name="discount_value" class="input-ms" numberOnly data-keep-comma value="${discount_value}">
										<select name="discount_type">
											<option value="0" ${discount_type == '0' ? 'selected' : ''}>%</option>
											<option value="1" ${discount_type == '1' ? 'selected' : ''}>원</option>
										</select>
										<span>할인</span>
									</div>

									<div class="form-inline1 discount-benefit-row discount-max-row" style="display: ${(discount_use == 1 && discount_type == '0') ? '' : 'none'};">
										<span class="max-label discount-limit-label"><span class="limit-star"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="M5.5 4.04v1.31l-1.25-.41-.31.95 1.25.4-.77 1.07.81.59L6 6.89l.77 1.06.81-.59-.77-1.06 1.25-.4-.31-.96-1.25.4V4.03h-1Z"/></svg></span>할인 한도 :</span>
										<div class="pos-relative">
											<input type="text" name="discount_max" class="input-mm" numberOnly data-keep-comma value="${discount_max}">
											<span class="pos-span">원</span>
										</div>
									</div>
								</td>
							</tr>

							<tr>
								<td class="form-title">추가 적립 혜택
									<span class="config-tooltip">
										<svg class="sg-grade-use" viewBox="0 0 13 13" width="13" height="13" tabindex="0"
												data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${slSavebenefit}">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>
											<rect x="6" y="9" width="1" height="1"/>
											<path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 0.06-0.01 0.12 0 0.2h1.02c0-0.07 0.01-0.15 0.02-0.23 0.08-0.62 0.52-0.76 1.08-0.76 0.63 0 1.02 0.37 1.02 0.95 -0.01 0.48-0.3 0.87-0.76 1.34C6.21 6.97 6.02 7.37 6 8h0.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
										</svg>
									</span>
								</td>
								<td>
									<div class="toggle-switch">
										<label class="simple-switch">
											<input type="checkbox" name="reserve_use" class="simple-switch-input" value="1" ${reserve_use == 1 ? 'checked' : ''}>
											<span class="simple-switch-label" data-on="On" data-off="Off"></span>
											<span class="simple-switch-handle"></span>
										</label>
									</div>

									<div class="form-inline3 reserve-benefit-row" style="display: ${reserve_use == 1 ? '' : 'none'};">
										<div class="pos-relative">
											<input type="text" name="reserve_amount" class="input-mm" numberOnly data-keep-comma value="${reserve_amount}">
											<span class="pos-span">원</span>
											<span>이상 구매 시</span>
										</div>
										<input type="text" name="reserve_value" class="input-ms" numberOnly data-keep-comma value="${reserve_value}">
										<select name="reserve_type">
											<option value="0" ${reserve_type == '0' ? 'selected' : ''}>%</option>
											<option value="1" ${reserve_type == '1' ? 'selected' : ''}>원</option>
										</select>
										<span>적립</span>
									</div>

									<div class="form-inline1 reserve-benefit-row reserve-max-row" style="display: ${(reserve_use == 1 && reserve_type == '0') ? '' : 'none'};">
										<span class="max-label reserve-limit-label"><span class="limit-star"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="12" height="12"><path d="M5.5 4.04v1.31l-1.25-.41-.31.95 1.25.4-.77 1.07.81.59L6 6.89l.77 1.06.81-.59-.77-1.06 1.25-.4-.31-.96-1.25.4V4.03h-1Z"/></svg></span>적립 한도 :</span>
										<div class="pos-relative">
											<input type="text" name="reserve_max" class="input-mm" numberOnly data-keep-comma value="${reserve_max}">
											<span class="pos-span">원</span>
										</div>
									</div>
								</td>
							</tr>

							<tr>
								<td class="form-title">배송비 무료
									<span class="config-tooltip">
										<svg class="sg-grade-use" viewBox="0 0 13 13" width="13" height="13" tabindex="0"
												data-toggle="tooltip" data-placement="right" data-html="true" data-original-title="${slDelibenefit}">
											<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>
											<rect x="6" y="9" width="1" height="1"/>
											<path d="M6.66 3.01C5.61 3.01 4.58 3.5 4.5 4.8c0 0.06-0.01 0.12 0 0.2h1.02c0-0.07 0.01-0.15 0.02-0.23 0.08-0.62 0.52-0.76 1.08-0.76 0.63 0 1.02 0.37 1.02 0.95 -0.01 0.48-0.3 0.87-0.76 1.34C6.21 6.97 6.02 7.37 6 8h0.99C7 7.66 7.04 7.37 7.67 6.75 8.17 6.27 8.7 5.68 8.7 4.87 8.7 3.85 7.89 3.01 6.66 3.01z"/>
										</svg>
									</span>
								</td>
								<td>
									<div class="delivery-benefit-toggle-row">
									<div class="toggle-switch">
										<label class="simple-switch">
											<input type="checkbox" name="delivery_benefit" class="simple-switch-input delivery-toggle" value="1" ${delivery_benefit == 1 ? 'checked' : ''}>
											<span class="simple-switch-label" data-on="On" data-off="Off"></span>
											<span class="simple-switch-handle"></span>
										</label>
									</div>
									</div>
								</td>
							</tr>

						</table>
					</div>
				</form>
			`;
		}


		$(document).off('blur.keepComma', 'input[numberOnly][data-keep-comma]').on('blur.keepComma', 'input[numberOnly][data-keep-comma]', function () {
			var v = $(this).val();
			v = (typeof removeCommas === 'function') ? removeCommas(v) : String(v).replace(/,/g, '');
			if (typeof addCommas === 'function') {
				$(this).val(addCommas(v));
			} else {
				$(this).val(String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','));
			}
		});

		function stripNumberOnly($form) {
			$form.find('input[numberOnly]').each(function () {
				this.value = (typeof removeCommas === 'function')
					? removeCommas(this.value)
					: String(this.value).replace(/,/g, '');
			});
		}

		$(function () {
			$('input[numberOnly]').each(function () {
				var v = $(this).val();
				if (v) {
					v = v.replace(/,/g, ''); // 혹시 기존 콤마 제거
					$(this).val(v.replace(/\B(?=(\d{3})+(?!\d))/g, ",")); // 천단위 콤마 찍기
				}
			});
		});



		function getShopgradeCriteriaDisplay() {
			return $(window).width() <= 767 ? 'flex' : 'block';
		}

		$(document).off('change', '.simple-switch-input').on('change', '.simple-switch-input', function (e) {
			const $tr = $(this).closest('tr');

			if ($tr.find('td:first').text().includes('자동')) {
				if ($(this).attr('name') === 'use_auto' && !currentShopgradeAutoPolicyEnabled) {
					const $form = $(this).closest('#grade-form');
					syncShopgradeAutoPolicyToggle($form);
					if (e.originalEvent) alertShopgradeAutoPolicyRequired();
					return false;
				}
				const checked = $(this).is(':checked');
				$('.criteria-row').css('display', checked ? getShopgradeCriteriaDisplay() : 'none');
				$('.criteria-divider, .auto-error-row').toggle(checked);
			}
		});

		$(document).off('click.shopgradeAutoPolicy', '#grade-form .shopgrade-auto-policy-disabled')
			.on('click.shopgradeAutoPolicy', '#grade-form .shopgrade-auto-policy-disabled', function (e) {
				e.preventDefault();
				e.stopImmediatePropagation();
				const $form = $(this).closest('#grade-form');
				syncShopgradeAutoPolicyToggle($form);
				alertShopgradeAutoPolicyRequired();
				return false;
			});

		$(window).off('resize.shopgradeCriteria').on('resize.shopgradeCriteria', function () {
			$('.shopgrade-add-modal .criteria-row:visible').css('display', getShopgradeCriteriaDisplay());
		});

		function syncShopgradeBenefitRows($form) {
			if (!$form || !$form.length) $form = $('#grade-form').last();

			var $discountType = $form.find('select[name="discount_type"]');
			var $discountUse = $form.find('input[name="discount_use"]');
			var $discountMax = $form.find('input[name="discount_max"]');
			var showDiscountRows = $discountUse.is(':checked');
			var showDiscountMax = showDiscountRows && $discountType.val() === '0';

			$form.find('tr.discount-benefit-form-row')
				.toggleClass('shopgrade-benefit-off', !showDiscountRows);
			$form.find('.discount-benefit-row').not('.discount-max-row')
				.toggleClass('shopgrade-benefit-hidden', !showDiscountRows)
				.css('display', showDiscountRows ? 'grid' : 'none');

			$form.find('.discount-max-row')
				.toggleClass('shopgrade-benefit-hidden shopgrade-max-hidden', !showDiscountMax)
				.css('display', showDiscountMax ? 'grid' : 'none');
			$form.find('input[name="discount_amount"], input[name="discount_value"], select[name="discount_type"]')
				.prop('required', showDiscountRows)
				.prop('disabled', !showDiscountRows);
			$discountMax.prop('required', showDiscountMax).prop('disabled', !showDiscountMax);
			if (!showDiscountRows) {
				$form.find('input[name="discount_amount"], input[name="discount_value"], input[name="discount_max"]').removeClass('input-error');
			} else if (!showDiscountMax) {
				$discountMax.removeClass('input-error').val('');
			}

			var $reserveType = $form.find('select[name="reserve_type"]');
			var $reserveUse = $form.find('input[name="reserve_use"]');
			var $reserveMax = $form.find('input[name="reserve_max"]');
			var showReserveRows = $reserveUse.is(':checked');
			var showReserveMax = showReserveRows && $reserveType.val() === '0';

			$form.find('tr.reserve-benefit-form-row')
				.toggleClass('shopgrade-benefit-off', !showReserveRows);
			$form.find('.reserve-benefit-row').not('.reserve-max-row')
				.toggleClass('shopgrade-benefit-hidden', !showReserveRows)
				.css('display', showReserveRows ? 'grid' : 'none');

			$form.find('.reserve-max-row')
				.toggleClass('shopgrade-benefit-hidden shopgrade-max-hidden', !showReserveMax)
				.css('display', showReserveMax ? 'grid' : 'none');
			$form.find('input[name="reserve_amount"], input[name="reserve_value"], select[name="reserve_type"]')
				.prop('required', showReserveRows)
				.prop('disabled', !showReserveRows);
			$reserveMax.prop('required', showReserveMax).prop('disabled', !showReserveMax);
			if (!showReserveRows) {
				$form.find('input[name="reserve_amount"], input[name="reserve_value"], input[name="reserve_max"]').removeClass('input-error');
			} else if (!showReserveMax) {
				$reserveMax.removeClass('input-error').val('');
			}
		}

		$(document).off('click.shopgradeTypeSelect').on('click.shopgradeTypeSelect', function (e) {
			if (!$(e.target).closest('.shopgrade-type-select').length) {
				$('.shopgrade-type-select').removeClass('open');
			}
		});

		$(document).off('click.shopgradeTypeSelectBtn', '.shopgrade-type-select-btn').on('click.shopgradeTypeSelectBtn', '.shopgrade-type-select-btn', function (e) {
			e.preventDefault();
			e.stopPropagation();
			var $wrap = $(this).closest('.shopgrade-type-select');
			$('.shopgrade-type-select').not($wrap).removeClass('open');
			$wrap.toggleClass('open');
		});

		$(document).off('click.shopgradeTypeSelectOption', '.shopgrade-type-select-option').on('click.shopgradeTypeSelectOption', '.shopgrade-type-select-option', function (e) {
			e.preventDefault();
			e.stopPropagation();
			var $option = $(this);
			var $wrap = $option.closest('.shopgrade-type-select');
			var $select = $wrap.prev('select.shopgrade-native-type-select');
			var selectedValue = $option.attr('data-value');
			var $form = $select.closest('#grade-form');
			$select.val(selectedValue);
			if ($select[0]) {
				$select[0].dispatchEvent(new Event('change', { bubbles: true }));
			} else {
				$select.trigger('change');
			}
			syncShopgradeBenefitRows($form);
			$wrap.find('.shopgrade-type-select-value').text($option.text());
			$wrap.find('.shopgrade-type-select-option').removeClass('selected');
			$option.addClass('selected');
			$wrap.removeClass('open');
		});

		let isComposing = false;

		// 공통 필터링 함수
		function filterGroupName($input) {
			let val = $input.val();
			val = val.replace(/[^a-zA-Z가-힣 ]/g, '');
			if (val.length > 40) val = val.substring(0, 40);
			$input.val(val);
		}

		// 조합 입력 시작
		$(document).on('compositionstart', '.grade_name', function () {
			isComposing = true;
		});

		// 조합 입력 끝났을 때 필터링
		$(document).on('compositionend', '.grade_name', function () {
			isComposing = false;
			filterGroupName($(this));
		});

		// 일반 입력 중일 때 (영문 입력 등)
		$(document).on('input', '.grade_name', function () {
			if (!isComposing) {
				filterGroupName($(this));
			}
		});

		$(document).on('change input', 'select[name="discount_type"], input[name="discount_value"], select[name="reserve_type"], input[name="reserve_value"], .input-mm, .input-ms, .input-ss', function (e) {
			const $target = $(this);
			const $form = $target.closest('#grade-form');
			const isUserChange = !!e.originalEvent;

			if ($target.hasClass('input-mm') || $target.hasClass('input-ms') || $target.hasClass('input-ss')) {
				$target.val(normalizeIntegerInputValue($target.val(), 99999999));
			}

			if ($target.attr('name') === 'discount_type' ||	$target.attr('name') === 'discount_value') {
				const $type = $form.find('select[name="discount_type"]');
				const $value = $form.find('input[name="discount_value"]');
				const $discountMax = $form.find('input[name="discount_max"]');
				const isPercent = $type.val() === '0';
				$value.attr(isPercent ? { min: 0, max: 100 } : { min: 0, max: 99999999 });

				if ($target.attr('name') === 'discount_type' && isUserChange) {
					$value.removeClass('input-error').val('');
					$discountMax.removeClass('input-error').val('');
				} else if ($target.attr('name') === 'discount_value') {
					$value.val(normalizeIntegerInputValue($value.val(), isPercent ? 100 : 99999999));
				}

				syncShopgradeBenefitRows($form);
			}

			if ($target.attr('name') === 'reserve_type' || $target.attr('name') === 'reserve_value') {
				const $type = $form.find('select[name="reserve_type"]');
				const $value = $form.find('input[name="reserve_value"]');
				const $reserveMax = $form.find('input[name="reserve_max"]');
				const isPercent = $type.val() === '0';
				$value.attr(isPercent ? { min: 0, max: 100 } : { min: 0, max: 99999999 });

				if ($target.attr('name') === 'reserve_type' && isUserChange) {
					$value.removeClass('input-error').val('');
					$reserveMax.removeClass('input-error').val('');
				} else if ($target.attr('name') === 'reserve_value') {
					$value.val(normalizeIntegerInputValue($value.val(), isPercent ? 100 : 99999999));
				}

				syncShopgradeBenefitRows($form);
			}
		});

		// 1. 자동 등급 체크 상태에 따라 기준 필드 required 여부 설정
		$(document).on('change', 'input[name="use_auto"]', function () {
				const isChecked = $(this).is(':checked');
				$('input[name="use_auto_amount_min"], input[name="use_auto_amount_max"]')
						.prop('required', isChecked)
						.prop('disabled', !isChecked);
		});

		// 2. 할인 혜택 필드 제어
		$(document).on('change', 'input[name="discount_use"]', function () {
				const $form = $(this).closest('#grade-form');
				syncShopgradeBenefitRows($form);
		});

		// 3. 적립 혜택 필드 제어
		$(document).on('change', 'input[name="reserve_use"]', function () {
				const $form = $(this).closest('#grade-form');
				syncShopgradeBenefitRows($form);
		});

		$(document).off('input.shopgradeRequired change.shopgradeRequired', '#grade-form input, #grade-form select')
			.on('input.shopgradeRequired change.shopgradeRequired', '#grade-form input, #grade-form select', function () {
				const $field = $(this);
				const val = $.trim($field.val());
				if (val !== '' && val !== '0') {
					$field.removeClass('input-error');
					if ($field.hasClass('grade_name')) {
						$field.next('.grade-error-text').remove();
						$field.closest('tr').removeClass('shopgrade-has-error');
					}
				}
			});


		// 등급 삭제
		$(document).off('click', '.delete-group-btn').on('click', '.delete-group-btn', function () {
			const gradeSeq = $(this).data('sgseq');
			const gradeName = $(this).data('gradename');

			// 등급에 포함된 회원 수 조회
			$.ajax({
				type: 'POST',
				url: '/shop_grade/shopgrade_member_count',
				dataType: 'json',
				data: { sid: SID, grade_id: gradeSeq },
				success: function (res) {
					const memberCount = res.count || 0;

					if (memberCount > 0) {
						const warnModal = $(this).showModalFlat(
							'쇼핑 등급 삭제',
							`
							<div class="delete-grade-modal">
								<div class="delete-grade-name-row">
									<span class="delete-grade-name-label">등급명</span>
									<span class="delete-grade-name-value">[ ${gradeName} ]</span>
								</div>
								<div class="delete-grade-message">
									이 등급에 회원이 <strong>${memberCount}</strong>명 있습니다.<br>
									<span class="delete-grade-danger">삭제</span> 하면 기본 등급으로 내려갑니다.
								</div>
							</div>
							`,
							true,
							true,
							function () {
								$.ajax({ // 기존 씨앗으로 리셋
									type: 'POST',
									url: '/shop_grade/shopgrade_member_reset',
									dataType: 'json',
									data: { sid: SID, grade_id: gradeSeq },
									success: function (resetRes) {
										$.ajax({
											type: 'POST',
											url: '/shop_grade/update/type/delete',
											dataType: 'json',
											data: { sid: SID, seq: gradeSeq },
											success: function (res) {
												if (res.success) {
													alert('삭제되었습니다.');
													warnModal.modal('hide');
													$('.modal-overlay-blocker').remove();
													$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
													refreshGradeList();
												} else {
													alert('삭제 실패: ' + res.error);
												}
											}
										});
									}
								});
							},
							'취소',
							'삭제',
							'cl-cmmodal cl-s-btn cl-p0 shopgrade-delete-confirm-modal',
							true,
							function () {
								$('.modal-overlay-blocker').remove();
								$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
							}
						);

						setTimeout(() => {
							$('.modal-dialog.cl-cmmodal')
								.not(':last')
								.addClass('shopgrade-auto-policy-covered')
								.append('<div class="modal-overlay-blocker shopgrade-auto-policy-backdrop"></div>');
						}, 10);

					} else {

						const confirmModal = $(this).showModalFlat(
							'쇼핑 등급 삭제',
							`
							<div class="delete-grade-modal">
								<div class="delete-grade-name-row">
									<span class="delete-grade-name-label">등급명</span>
									<span class="delete-grade-name-value">[ ${gradeName} ]</span>
								</div>
								<div class="delete-grade-message">
									삭제된 쇼핑 등급은 복구 불가능합니다.<br>
									쇼핑 등급을 <span class="delete-grade-danger">삭제</span> 하시겠습니까?
								</div>
							</div>
							`,
							true,
							true,
							function () {
								$.ajax({
									type: 'POST',
									url: '/shop_grade/update/type/delete',
									dataType: 'json',
									data: { sid: SID, seq: gradeSeq },
									success: function (res) {
										if (res.success) {
											alert('삭제되었습니다.');
											confirmModal.modal('hide');
											$('.modal-overlay-blocker').remove();
											$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
											refreshGradeList();
										} else {
											alert('삭제 실패: ' + res.error);
										}
									}
								});
							},
							'취소',
							'삭제',
							'cl-cmmodal cl-s-btn cl-p0 shopgrade-delete-confirm-modal',
							true,
							function () {
								$('.modal-overlay-blocker').remove();
								$('.shopgrade-auto-policy-covered').removeClass('shopgrade-auto-policy-covered');
							}
						);

						setTimeout(() => {
							$('.modal-dialog.cl-cmmodal')
								.not(':last')
								.addClass('shopgrade-auto-policy-covered')
								.append('<div class="modal-overlay-blocker shopgrade-auto-policy-backdrop"></div>');
						}, 10);
					}
				}
			});
		});

		// 등급 리스트 새로고침
		function refreshGradeList() {
			$.ajax({
				type: 'POST',
				url: '/shop_grade/get_list',
				dataType: 'json',
				data: { sid: SID },
				success: function (res) {
					if (res.success) {
						group_list = res.list;
						const newListHtml = renderGroupList(group_list);
						modal.find('.grade-list-wrap').html(newListHtml);
						bindEditEvents(modal);
					}
				}
			});
		}


		});
		/* 쇼핑등급 설정 end */

		function hasShopgradeSettingOpenParam() {
			var params = new URLSearchParams(window.location.search || '');
			return params.get('open_shopgrade_setting') == '1';
		}

		function removeShopgradeSettingOpenParam() {
			if(typeof history == 'undefined' || typeof history.replaceState != 'function') return;

			var url = new URL(window.location.href);
			url.searchParams.delete('open_shopgrade_setting');
			history.replaceState({}, document.title, url.pathname + url.search + url.hash);
		}

		function openShopgradeSettingModalFromUrl() {
			if(!hasShopgradeSettingOpenParam()) return;

			removeShopgradeSettingOpenParam();
			if(typeof LANG != 'undefined' && LANG == 'en') return;
			setTimeout(function() {
				var $btn = $('.shopgrade-setting-btn.shopGrade').not('.shopping_disabled, .ss_user_noActive').first();
				if($btn.length == 0) $btn = $('.shopGrade').not('.shopping_disabled, .ss_user_noActive').first();
				if(typeof canConfigureShopgrade != 'undefined' && !canConfigureShopgrade) return;
				if($btn.length > 0) $btn.trigger('click');
			}, 300);
		}

		openShopgradeSettingModalFromUrl();








	$('input[type="checkbox"].cl-etc-input-val').live('click',function(){ 
		if($(this).is(":checked")===true) {
			
			console.log($(this).prop('checked'));
			$(this).prop('checked',true);
		} else {
			
			console.log($(this).prop('checked'));
			$(this).prop('checked',false);
		}
	
	});
	
	var memberInfoProcessShownAt = 0;

	var showMemberInfoProcess = function(text) {
		if(window.ClInfoProcess && typeof window.ClInfoProcess.show == 'function') {
			window.ClInfoProcess.show(text);
			return;
		}

		var $process = $('#info-process');
		if($process.length < 1) {
			$('body').append('\
				<div id="info-process" class="cl-info-process" role="status" aria-live="polite">\
					<div class="cl-info-process-box">\
						<span class="cl-info-process-spinner" aria-hidden="true"></span>\
						<p></p>\
					</div>\
				</div>\
			');
			$process = $('#info-process');
		}

		$process.find('p').text(text);
		$process.addClass('show');
		memberInfoProcessShownAt = Date.now();
	};

	var hideMemberInfoProcess = function() {
		if(window.ClInfoProcess && typeof window.ClInfoProcess.hide == 'function') {
			window.ClInfoProcess.hide();
			return;
		}

		var closeProcess = function() {
			$('#info-process').removeClass('show');
		};
		var elapsed = Date.now() - memberInfoProcessShownAt,
			delay = Math.max(0, 250 - elapsed);

		if(delay > 0) setTimeout(closeProcess, delay);
		else closeProcess();
	};

	$('.member-info').live('click', function() {
		var $memberInfoBtn = $(this);
		if($('.member-info.is-loading').length > 0) return false;

		var isGabia = ($('.dashboard_u.gabia').length > 0) ? true : false,
			checkViewMode = ($memberInfoBtn.find('.collection-view').length > 0) ? true : false,
			uid = $memberInfoBtn.closest('tr').attr('data-uid'),
			mng_settings_el = $memberInfoBtn.closest('.mng-settings'),
			list_type = mng_settings_el.attr('data-type'),
			list_str = '',
			no_active_btn = $('div[data-ssuser]').attr('data-ssuser'),
			loading_txt = (typeof LANG != 'undefined' && LANG == 'en') ? 'Loading member details...' : '회원 정보를 불러오는 중입니다.';

		$memberInfoBtn.addClass('is-loading').attr('aria-busy', 'true');
		showMemberInfoProcess(loading_txt);

		var requestMemberInfo = function() {
			$.ajax({
				type: 'POST',
				url: '/umember/lists/type/memberinfo',
				data: { sid : SID, val : uid },
				dataType: 'json',
				async: true
			}).done(function(data) {
			if(typeof data.error != 'undefined' && data.error) {
				alert(data.error);
				return false;
			}
			var page_type = $('.mng-settings').attr('data-type'),
				slog_p = '';
			if(typeof page_type != 'undefined' && page_type) {
				if(page_type == 'member-waitlist') setSiteLogs('um.wait','info',{'id':uid},'um.waitlist');
				else setSiteLogs('um.list','info',{'id':uid},'um.list');
			}
			var cert_use = $('.memberlist-table').attr('data-cert');
			$.each(data, function(k,o) {
				if(isGabia && $.inArray(k, ['cert_date','cert_adult_date']) > -1) return true;				
				var cl_name = (o['name']) ? o['name'] : $.lang[LANG]['manager.list.info.'+k],
					cl_type = (o['type']) ? o['type'] : 'text',
					cl_val = (o['value']) ? o['value'].replace(/\"/g,'&quot;').replace(/\'/g,'&#39;').replace(/\</g,'&lt;').replace(/\>/g,'&gt;') : '',
					pass_field = ['no','addr2','umseq'],
					disabled_field = ['id','approvaldate'],
                    cl_jcol_list_type = ((o['type']=='check') || (o['type']=='radio')) ? 'cl-etc-list-type' : '';

				list_str += ($.inArray(k,pass_field) > -1) ? '' : '\
					<div class="form-group">\
						<label class="memW-title control-label '+cl_jcol_list_type+' " id="member-'+ k + '-label">'+ cl_name + '</label>\
						<div class="memW-info-wrap">\
				';

				if(k=='birth') cl_val = (cl_val=='0000-00-00') ? '' : cl_val;
				
				switch(k) {
					case 'no':
					case 'addr2': 
					case 'umseq': 
						break;

					case 'addr1':
						var addr2_str = (data['addr2']['value']) ? '||' + data['addr2']['value'] : '|| ',
							addr_str = (cl_val.indexOf('||') === -1) ? ' || '+cl_val+addr2_str : cl_val+addr2_str,
							addr = addr_str.split('||'),
							plan_type = (typeof property != 'undefined' && property) ? property.VALIDTYPE : VALIDTYPE,
							checkSM = (typeof plan_type != 'undefined' && (plan_type == 'SM' || plan_type == 'SHOPPING')) ? true : false,
							usedAddrSearchModal = (checkSM || o['addrsearch']) ? 'readonly onclick="addrSearchModal(\'member\')"' : '';
							;
							
						var sm_addr =  (data && data.umseq) ? data.umseq : '',
							sm_name =  (sm_addr && sm_addr.to_name) ? sm_addr.to_name : '',							
							sm_alias = (sm_addr && sm_addr.alias) ? sm_addr.alias : '',
							sm_tel = (sm_addr && sm_addr.to_tel) ? sm_addr.to_tel : '',
							addr_list_btn ='';
							addr_default_html = '';
							if(sm_addr || checkSM) {
								
								addr_list_btn += '\
								<div class="cl-s-form-wrap btn-load-addresses adm-member-addr '+(!sm_addr? 'hide' : '' )+' " data-action="adm-edit">\
									<div class="cl-s-form-group "><span>' + $.lang[LANG]['manager.member.address.list'] + '</span>\
									</div>\
								</div>';		
								
								addr_default_html += '\
								<div class="sm-parent '+ (!sm_addr ? 'emptyFlag' : '') +'">\
									<div class="cl-s-form-wrap">\
										<div class="cl-s-form-group">\
											<div class="cl-s-form-control"><div class="sm-name" translate="no">'+sm_name+'</div><div translate="no" class="sm-alias ' +(sm_alias ? '':'hide')+ '">' +(sm_alias ? '('+sm_alias+')' : '' )+ ' </div><div class="sm-default-addr"><span>' + $.lang[LANG]['manager.member.address.default'] + '</span></div></div>\
											<div class="cl-s-form-control"><div class="sm-addr1" translate="no"><span class=" '+ (addr[0]?.trim() ? '' : 'hide')+' "> '+(addr[0]?.trim() ? '['+ addr[0]?.trim() +']' : '' )+'</span><span>'+  addr[1].trim() +' '+ addr[2].trim() +'</span></div></div>\
											<div class="cl-s-form-control"><div class="sm-tel" translate="no">'+sm_tel+'</div></div>\
											<div class="cl-s-form-control noaddress" style="text-align:center; padding:20px; color:#999;">' + $.lang[LANG]['manager.member.address.empty'] + '</div>\
										</div>\
									</div>\
								</div>\
								';
							}
							 
						if(list_type == 'member-list') {
							if(sm_addr || checkSM) { list_str += addr_list_btn; }

							list_str += '\
								<input class="hide" id="member-postcode" type="hidden" value="' + addr[0].trim() + '">\
								<div class="cl-common-form-wrap nonplace-holder">\
			   						<div class="cl-common-form-group">\
                                       	<input class="member-info-input form-control" id="member-'+ k + '" type="text" value="' + addr[1].trim() + '" ' + usedAddrSearchModal + ' name="member-'+ k + '" required="required">\
			 						</div>\
			   					</div>\
			   					<div class="cl-common-form-wrap nonplace-holder">\
			   						<div class="cl-common-form-group">\
                                       	<input class="member-info-input form-control" id="member-addr2" type="text" value="' + escapeHtml(addr[2].trim()) + '" name="member-addr2" required="required">\
			 						</div>\
			   					</div>\
							';

							if (sm_addr || checkSM) { list_str += addr_default_html;}							
						} else {
							list_str += '\
								<input class="hide" id="member-postcode" type="hidden" value="' + addr[0].trim() + '">\
								<span id="member-'+ k + '" '+usedAddrSearchModal+'>'
									+ addr[1].trim() + ((addr[2].trim() != '') ? '<br>'+addr[2].trim() : '') +
								'</span>\
							';
						}
						break;
					case 'gender':
						if(list_type == 'member-list') {
							var disabled = (cert_use == 'Y' || cert_use == 'A' || checkViewMode) ? ' disabled':'';
							list_str += '\
								<select class="form-control" name="member-'+ k + '" id="member-'+ k+ '"'+disabled+'>\
									<option value="">선택</option>';
							if(o['value'] == '01') {
								list_str += '\
									<option value="01" selected>남</option>\
									<option value="02">여</option>';
							} else if(o['value'] == '02') {
								list_str += '\
									<option value="01">남</option>\
									<option value="02" selected>여</option>';
							} else {
								list_str += '\
									<option value="01">남</option>\
									<option value="02">여</option>';
							}
							list_str += '\
								</select>\
								<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
							';
						} else {
							var gender_val = (cl_val)? ((cl_val == '01')? '남':'여'):'';
							list_str += '\
								<span id="member-'+ k + '">'
									+ gender_val +
								'</span>\
								';
						}
							
						break;
					case 'memo':
						var m_count = cl_val.length,
							checkReadonly = (checkViewMode) ? 'readonly' : '';
						if(list_type == 'member-list') {
							list_str += '\
								<textarea class="form-control" name="member-'+ k + '" id="member-'+ k+ '" rows="3" '+checkReadonly+'>' + cl_val + '</textarea>\
								<label for="member-'+ k + '"><span class="write-count">' + m_count + '</span>/1000</label>\
								';
						} else {
							list_str += '\
								<span id="member-'+ k+ '">' + cl_val + '</span>';
						}
						break;

					case 'birth':
						if(list_type == 'member-list') {
							var disabled = (cert_use == 'Y' || cert_use == 'A') ? ' disabled':'';
							list_str += '\
								<div class="cl-common-form-wrap nonplace-holder">\
			   						<div class="cl-common-form-group'+disabled+'">\
	                                       <input class="member-info-input form-control birthKeyCheck" id="member-'+ k + '" type="text" value="' + cl_val + '" name="member-'+ k + '" onkeyup="auto_date_format(event, this)" onkeypress="auto_date_format(event, this)" required="required"'+disabled+'>\
			 						</div>\
			   					</div>\
							';
						} else {
							list_str += '\
								<span id="member-'+ k + '" class="birthKeyCheck" onkeyup="auto_date_format(event, this)" onkeypress="auto_date_format(event, this)">'
									+ cl_val +
								'</span>\
							';
						}

						break;

					case 'cert_date':
					case 'cert_adult_date':
						if(list_type == 'member-list') {
							list_str += '\
		                            <div class="cl-common-form-wrap nonplace-holder member-'+ k + '-wrap">';
		                        if(cl_val != '' && cl_val != '0000-00-00 00:00:00') {
				   				list_str += '\
				   						<div class="cl-common-form-group">\
		                                    <input class="member-info-input form-control" id="member-'+ k + '" type="text" value="' + cl_val + '" name="member-'+ k + '" required="required" ' + prev_val + ' disabled>\
				 						</div>';
					 			}
				 			list_str += '\
				   					</div>\
								';
						} else {
							if(cl_val != '' && cl_val != '0000-00-00 00:00:00') {
								list_str += '\
									<span id="member-'+ k + '">'
										+ cl_val +
									'</span>\
								';
							}
						}

						break;
					default:
						var disabled = ($.inArray(k,disabled_field) > -1) ? 'disabled' : '',
							prev_val = (k == 'email' || k == 'nick') ? 'data-prev="' + cl_val + '"' : '',
							cl_type_str = '';

						if(list_type == 'member-list') {
							if($.inArray(k, ['name', 'tel']) > -1 && (cert_use == 'Y' || cert_use == 'A')) disabled = 'disabled';
							var list_jcolval = [o['jcol_val']];
							if((cl_type=='select') || (cl_type=='check') || (cl_type=='radio')) {
								list_jcolval =  (o['jcol_val'].indexOf('`') > -1) ? o['jcol_val'].split('`') : list_jcolval;
							}
							switch (cl_type) {
								case 'memo':
									cl_type_str += '<textarea class="form-control" name="member-'+ k + '" id="member-'+ k+ '" rows="3">' + cl_val + '</textarea>';
									break;
								case 'select':									
									if(list_jcolval.length > 0) {
										cl_type_str += '\
										<select class="form-control etc-select" name="member-'+ k + '" id="member-'+ k+ '"'+disabled+'>\
											<option value="">선택</option>';
										$.each(list_jcolval, function(i,v) {
											var selected = (v==cl_val) ? 'selected' : '';
											cl_type_str += '\
											<option value="'+v+'" '+selected+'>'+v+'</option>\
											';
										});
										cl_type_str += '\
										</select>\
										<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 4" width="8" height="4"><path d="m0 0 4 4 4-4z"/></svg>\
										';
									}
									
									break;

								case 'radio':
									if(list_jcolval.length > 0) {
										$.each(list_jcolval, function(i,v) {
											var checked = (v==cl_val) ? 'checked' : '';
											cl_type_str += '\
											<div class="newcheckbox cl-etc-jcoltype">\
												<label>\
													<div class="newcheckboxSvgRadio">\
														<input type="radio" class="form-control cl-common-form-radio-hide cl-etc-input-val cl-s-form-control" id="member-'+ k + '-'+i+'" name="member-'+ k + '" value="'+v+'" '+checked+'>\
														<svg viewBox="0 0 18 18" width="18" height="18">\
															<path d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"/>\
														</svg>\
														<svg class="active" viewBox="0 0 18 18" width="18" height="18">\
															<path d="M9 0C4.03 0 0 4.03 0 9c0 4.97 4.03 9 9 9s9-4.03 9-9C18 4.03 13.97 0 9 0zM9 17c-4.41 0-8-3.59-8-8 0-4.41 3.59-8 8-8s8 3.59 8 8C17 13.41 13.41 17 9 17z"/>\
															<circle cx="9" cy="9" r="6"/>\
														</svg>\
													</div>\
													<span>'+v+'</span>\
												</label>\
											</div>\
											';
										});		
									}

									break;	

                                case 'check':
                                    if(list_jcolval.length > 0) {
                                        $.each(list_jcolval, function(i,v) {
											var checked = ((cl_val.indexOf('`') > -1) && (cl_val.indexOf(v.trim()) > -1)) ? 'checked' : (v==cl_val ? 'checked' : '');
											cl_type_str += '\
												<div class="newcheckbox cl-etc-jcoltype">\
													<label>\
														<div class="newcheckboxSvg">\
															<input type="checkbox" class="form-control cl-common-form-radio-hide cl-etc-input-val cl-s-form-control" id="member-'+ k + '-'+i+'" name="member-'+ k + '" value="'+v+'" '+checked+'>\
															<svg viewBox="0 0 16 16" width="16" height="16">\
																<path class="st6" d="M3 0h10c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H3c-1.66 0-3-1.34-3-3V3C0 1.34 1.34 0 3 0z"></path>\
																<path class="st19" d="M13 1c1.1 0 2 0.9 2 2v10c0 1.1-0.9 2-2 2H3c-1.1 0-2-0.9-2-2V3c0-1.1 0.9-2 2-2H13M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0L13 0z"></path>\
															</svg>\
															<svg class="active" viewBox="0 0 16 16" width="16" height="16">\
																<rect x="2" y="2" class="st6" width="12" height="12"></rect>\
																<path class="st19" d="M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0zM13.03 6.03l-5.5 5.5C7.38 11.68 7.19 11.75 7 11.75s-0.38-0.07-0.53-0.22l-3.5-3.5c-0.29-0.29-0.29-0.77 0-1.06s0.77-0.29 1.06 0L7 9.94l4.97-4.97c0.29-0.29 0.77-0.29 1.06 0S13.32 5.74 13.03 6.03z"></path>\
															</svg>\
														</div>\
														<span>'+v+'</span>\
													</label>\
												</div>\
											';
                                        });	
                                    }
                                   
                                    break;

								case 'fupload':
									var fileResult = $.umember.fileurlcreate(cl_val);
									var download_link = fileResult.download_link;
									var file_data = fileResult.file_data;
									cl_type_str += $.umember.fileHtmlRender(k, {
										val : file_data || '',
										type : "type2",
										type2_downlink : download_link,
									})

									break;
                    
								default:
									cl_type_str += '\
									<div class="cl-common-form-wrap nonplace-holder" id="member-'+ k + '">\
										<div class="cl-common-form-group '+disabled+'">\
											<input class="member-info-input form-control" id="member-'+ k + '" type="text" value="' + cl_val + '" ' + disabled + ' name="member-'+ k + '" required="required" ' + prev_val + '>\
										</div>\
									</div>';
									break;
							}

							list_str += cl_type_str;

						} else {
							if((cl_type=='select') || (cl_type=='check') || (cl_type=='radio')) {
								cl_val =  (cl_val.indexOf('`') > -1) ? cl_val.replace(/`/gi,',') : cl_val;
							}
							 
							if(cl_type=='fupload' && cl_val) {
								var templink = $.umember.fileurlcreate(cl_val|| '');

								var tempdownicon = '<svg class="file-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M5 19v-3.5h1V18h12v-2.5h1V19H5Zm2.65-7.15.71-.71 3.15 3.15V5h1v9.29l3.15-3.15.71.71-4.35 4.35-4.35-4.35Z"/></svg>'
								cl_val = ''
								+ '<div class="fupload-cell">'
								+   '<span class="file-name">' + templink.file_info.name + '</span>'
								+     templink.download_link  // <a href="... " class="file-download-btn" target="_blank">
								+       tempdownicon          // <svg ...>
								+     '</a>'
								+ '</div>';								
							}
							
							list_str += '\
								<span id="member-'+ k + '">'
									+ cl_val +
								'</span>\
							';
						}
						break;
				}
				list_str += ($.inArray(k,pass_field) > -1) ? '' : '\
				</div>\
				</div>\
				';
			});
			
			var modal_view = (checkViewMode) ? 'readonly' : '',
				modal_content = '\
			<div class="mng-modal-body info-modal '+modal_view+'" data-uid="' + uid + '" data-list-type="' + list_type + '">\
				<div class="form-horizontal">\
					' + list_str + '\
				</div>\
			</div>\
			';
			if(list_type == 'member-list') {
				var closed_txt = (checkViewMode) ? 'close' : 'cancel';
				var info_modal = $(this).showModalFlat($.lang[LANG]['manager.member.details.title'], modal_content, true, !checkViewMode, function() {

					var info_data = {},
						regExp_arr = ['name','nick','email','tel','birth'],
						regexp = {
							name: /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣 ]*$/i,
							nick: /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣 ]*$/i,
							email: /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
							tel: /^[0-9-+]*$/,
							birth: /^(19[0-9][0-9]|20\d{2})-(0[0-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1])$/,
						},
						check_error = false,
						slog_more = '',
						slog_more_array = {},
						etc_Array = [],
						etc_i= 0;
						
					$('.info-modal').find('.form-control:not([disabled])').each(function(i) {
						var type = $(this).attr('id').replace(/(member\-)|(\-\d)/gi,''),
							type_str = $(this).closest('.form-group').find('.control-label').text(),
							error_str = '',
							etc_type_arr = etc_Array[type];
							
                        if($(this).parents('.newcheckbox').hasClass('cl-etc-jcoltype')) {
							
							if($(this).is(":checked")) {								
								val = $(this).val().trim();
								var check_jcol_first = false;
								if((typeof $(this).parents('.form-group').attr('data-jcolval')=='undefined') || (!$(this).parents('.form-group').attr('data-jcolval'))) {
									check_jcol_first = true;
									$(this).parents('.form-group').attr('data-jcolval',val);
								}

								var jcolVal = $(this).parents('.form-group').attr('data-jcolval');
								if($(this).parents('.form-group').find('.cl-etc-input-val:checked').length>1 && val && !check_jcol_first) {
									val = jcolVal + '`' + val;
									val = val.replace(/\`$/gi, ''); 
									$(this).parents('.form-group').attr('data-jcolval',val);
								} 
							} else {
								if($(this).parents('.form-group').find('.cl-etc-input-val:checked').length==0) val = '';
							}

                        } else val = $(this).val().trim();
					
						if(typeof $(this).parents('.form-group').attr('data-jcolval') != 'undefined' && $(this).parents('.form-group').attr('data-jcolval')) {
							val = $(this).parents('.form-group').attr('data-jcolval');
						}					

						var emoji_val = (type.indexOf('addr') > -1) ? $('#member-addr1').val().trim() + ' ' + $('#member-addr2').val().trim() : val;
						if(checkEmojis(emoji_val)) error_str = $.lang[LANG]['config.unable.emoji'];
						else {
							// if(type == 'addr1') slog_more += type_str+' : '+val;
							// else if(type == 'addr2') slog_more += ' '+val+'<br>';
							// else slog_more += type_str+' : '+val+'<br>';
							
							if((val.length == 0 && type != 'email') || regExp_arr.indexOf(type) == -1) {
								
								if(type == 'addr1') val = $('#member-postcode').val() + ' || ' + val;																
								info_data[type] = val;

								if(type=='addr2') {
									slog_more_array[type_str] = info_data['addr1'] + ' ' + val;
								} else slog_more_array[type_str] = val;
								
								return true;
							}
							if(!regexp[type].test(val)) {
								error_str = $.lang[LANG]['siteum.regexp.check.'+type];
								if(val.length == 0 && type == 'email') error_str = $.lang[LANG]['manager.check.required.message'];
							} else if(type == 'nick' && (val.length < 1 || val.length > 20)) {
								error_str = $.lang[LANG]['siteum.regexp.check.nick'];
							} else {
								$(this).closest('.form-group').removeClass('has-error');
								$(this).parent().find('.mng-error').remove();
								info_data[type] = val;
								slog_more_array[type_str] = val;								
							}

							
							
						}
						var this_group = $(this).closest('.form-group');
						if(error_str.length > 0) {
							var error_icon = '\
									<svg class="error-icon" viewBox="0 0 13 13" width="13" height="13">\
										<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>\
										<rect x="6" y="3" width="1" height="5"/>\
										<rect x="6" y="9" width="1" height="1"/>\
									</svg>\
							';

							this_group.addClass('has-error');
							if(this_group.find('.mng-error').length > 0 ) this_group.find('.mng-error').html(error_icon + error_str);
							else this_group.append('<span class="mng-error">' + error_icon + error_str + '</span>');

							if($(this).closest('.form-horizontal').find('.has-error').length == 0) $(this).focus();
						}
					}).promise().done(function() {
						
						check_error = ($('.info-modal').find('.has-error').length == 0) ? true : false;
						if(!check_error) {
							$('.info-modal').find('.has-error').first().find('input').focus();
							return false; 
						} else {
							// deletes 클래스가 있는 파일들 수집
							var deletedFiles = [];
							$('.info-modal .valueCheck[data-etcidx]').each(function() {
								var $inputElement = $(this);
								
								deletedFiles.push({
									file_name: $inputElement.attr('data-file-name'),
									etcIdx: $inputElement.attr('data-etcidx'),
									id: $inputElement.attr('data-id')
								});
							});
							$.processON();
							
							$.ajax({
								type: 'POST',
								url: '/umember/update/type/member',
								data: { sid : SID, val: JSON.stringify(info_data), uid : uid ,addrnoupdate : data.umseq,deleted_files: JSON.stringify(deletedFiles)},
								dataType: 'json',
								async: true,
								success: function(data) {
										
									if(typeof data.error != 'undefined' && data.error) {
										$.each(data.error, function(key,str) {
											if(info_modal.find('#member-'+key).length > 0 ) {
												info_modal.find('#member-'+key).focus();
												if(info_modal.find('#member-'+key).closest('.form-group').find('.mng-error').length > 0) info_modal.find('#member-'+key).closest('.form-group').find('.mng-error').text(str);
												else info_modal.find('#member-'+key).closest('.form-group').append('<span class="mng-error">' + str + '</span>');
											} else { alert(str); return false; }
										});
										$.processOFF();

										if(info_modal.find('.mng-error').length > 0) return false;
									}
									$.processOFF(); // 성공 시에도 processOFF 호출

									slog_more += '\
									<div class="slog-jcol-wrap">\
										<ul class="slog-jcol-ul">\
										';
										$.each(slog_more_array, function(key,v){
											v = (v.indexOf('`')>-1) ? v.replace(/`/gi,', ') : v;					
											slog_more += '\
											<li class="slog-jcol-li">\
												<div class="slog-jcol-title">'+key+'</div>\
												<div class="slog-jcol-contents">'+v+'</div>\
											</li>\
											';
										});
					
									slog_more += '\
											</ul>\
										</div>\
									';

									//console.log(slog_more);
									setSiteLogs('um.edit','info',{'id':uid,'more':slog_more},'um.list');

									info_modal.find('.mng-error').remove();									
									info_data.addr = info_data.addr1+' '+info_data.addr2;
									console.log(info_data);
									$.each(info_data, function(k, v) {
										if(k == 'gender') {
											v = (v == '01')? '남':'여';
										}
										$('.mng-list table tr[data-uid="' + uid + '"]').find('.'+k).text(v);
									});

									info_modal.modal('hide');
								},
								error: function(xhr, status, error) {
									console.error('AJAX 요청 실패:', error);
									$.processOFF(); // 에러 시에도 processOFF 호출
								}
							});
						}

					});

				}, closed_txt, 'save', 'memberinfo-modal cl-source-member-info-modal cl-cmmodal cl-s-btn cover', true, '', function() {
					
					var regexp = {
							name: /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣 ]*$/i,
							nick: /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣 ]*$/i,
							email: /^[a-zA-Z0-9+-\_.]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/i,
							tel: /^[0-9-+]*$/,
							birth: /^(19[0-9][0-9]|20\d{2})-(0[0-9]|1[0-2])-(0[1-9]|[1-2][0-9]|3[0-1])$/,
						};

					var info_recheck_regexp = function(input,event_type) {
						var type = $(input).attr('id').replace(/member-/i,''),
							val = $(input).val().trim(),
							emoji_val = (type.indexOf('addr') > -1) ? $('#member-addr1').val().trim() + ' ' + $('#member-addr2').val().trim() : '',
							error_str = '';

						if(checkEmojis(emoji_val)) error_str = $.lang[LANG]['config.unable.emoji'];
						else if(regexp.hasOwnProperty(type)) {
							if(!regexp[type].test(val)) error_str = $.lang[LANG]['siteum.regexp.check.'+type];
							else {
								var checkDuplicate = (	event_type == 'blur' &&
														$.inArray(type, ['email','nick']) > -1 &&
														typeof $(input).attr('data-prev') != 'undefined' && 
														$(input).attr('data-prev').trim().toLowerCase() != val.toLowerCase()
													) ? true : false;
								if(type == 'email' && $('input#member-id').val().trim().toLowerCase() == val.toLowerCase()) checkDuplicate = false;
								else if(type == 'nick' && ($('input#member-nick').val().trim().length < 1 || $('input#member-nick').val().trim().length > 20)) {
									checkDuplicate = false;
									error_str = $.lang[LANG]['siteum.regexp.check.nick'];
								}
								if(checkDuplicate) {
									var splan = (typeof VALIDTYPE != 'undefined' && VALIDTYPE) ? VALIDTYPE : '';
									$.post('/umember/join/used_check', { sid : SID, field : type, data : val, splan : splan }, function(check_result) {
										if(typeof check_result.error != 'undefined' && check_result.error) {
											error_str = check_result.error;
										}
									}, 'json');
								}
							}
						}

							
						if(error_str.length > 0) {
							var error_html = '<span class="mng-error">\
									<svg class="error-icon" viewBox="0 0 13 13" width="13" height="13">\
										<path d="M6.5 0C2.91 0 0 2.91 0 6.5S2.91 13 6.5 13 13 10.09 13 6.5 10.09 0 6.5 0zM6.5 12C3.47 12 1 9.53 1 6.5S3.47 1 6.5 1 12 3.47 12 6.5 9.53 12 6.5 12z"/>\
										<rect x="6" y="3" width="1" height="5"/>\
										<rect x="6" y="9" width="1" height="1"/>\
									</svg>' + error_str + '</span>\
							';

							$(input).closest('.form-group').addClass('has-error');
							if($(input).closest('.form-group').find('.mng-error').length > 0) $(input).closest('.form-group').find('.mng-error').replaceWith(error_html);
							else $(input).closest('.form-group').append(error_html);
						} else {
							$(input).closest('.form-group').removeClass('has-error').find('.mng-error').remove();
						}
					}

					$('.info-modal .form-control').live({
						keyup : function(e) { info_recheck_regexp($(this),'keyup');	},
						blur  : function(e) { info_recheck_regexp($(this),'blur');	}
					});

				});


				$('#member-memo').live('keyup', function() {
					var str = $(this).val();
					if(str.length > 0) $(this).closest('.form-group').find('.mng-error').remove();
					$(this).next('label').find('.write-count').text(str.length);
					if(str.length > 1000) {
						$(this).val($(this).val().substring(0, 1000));
					}
				});
				if(no_active_btn) $('.memberinfo-modal.cl-cmmodal .ok-button-dialog.btn-sm').addClass(no_active_btn);
			} else { // only show__
				var info_modal = $(this).showModalFlat($.lang[LANG]['manager.member.details.title'], modal_content, true, false, '', 'ok', '', 'memberinfo-modal cl-source-member-info-modal member-waitlist cl-cmmodal cl-s-btn cover');
				if(no_active_btn) $('.member-waitlist.cl-cmmodal .ok-button-dialog.btn-sm').addClass(no_active_btn);
			}


		})
		.fail(function() {
			alert((typeof LANG != 'undefined' && LANG == 'en') ? 'Failed to load member details.' : '회원 상세정보를 불러오지 못했습니다.');
		})
		.always(function() {
			$memberInfoBtn.removeClass('is-loading').removeAttr('aria-busy');
			hideMemberInfoProcess();
		});
		};

		if(typeof window.requestAnimationFrame == 'function') window.requestAnimationFrame(requestMemberInfo);
		else setTimeout(requestMemberInfo, 0);

	});

	/***************************************************************************************************************************************member-list page END*/





	/*********************************************************************************************************************************member-waitlist page START*/
	$('.approval-btn, .deny-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var position = $(this).closest('td'),
			uno = $(this).closest('tr').attr('data-uno'),
			uid = $(this).closest('tr').attr('data-uid'),
			result = ($(this).hasClass('approval-btn')) ? 'hand' : 'deny',
			wait_cnt = parseInt($(this).closest('.mng-wrap').find('.wait-count').text()),
			isDeny = $(this).hasClass('deny-btn') ? true : false,
			applyhtml = '';

		if(isDeny) $(this).parents('tr[data-uno="'+uno+'"]').find('.member-info').addClass('hide');

		$.post('/umember/update/type/approval', { sid : SID, val : result, uid : uid, uno : uno }, function(data) {
			if(typeof data.error != 'undefined' && data.error) {
				alert(data.error);
				return false;
			}
			
			applyhtml += '\
						<span>'+$.lang[LANG]['manager.wait-list.approval.'+result]+'</span>\
						<span>('+data.result.um_approvaldate+')</span>\
						';
			$('.mng-settings[data-type="member-waitlist"]').find('.wait-count').text(wait_cnt-1);
			position.html(applyhtml).addClass('approval-status');
		}, 'json');

	});
	/***********************************************************************************************************************************member-waitlist page END*/

	/********************************************************************************************************************************member-blocklist page START*/
	
	$('.block-add-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var mng_settings_el = $(this).closest('.mng-settings'),
			add_content = '\
			<div class="form-row">\
				<div class="form-inline clearfix">\
					<div class="form-group col-sm-5">\
						<select id="block-type" class="form-control" name="block-type" placeholder="Search">\
							<option value="id">회원 아이디</option>\
							<option value="ip">IP</option>\
						</select>\
					</div>\
					<div class="form-group col-sm-7"><input class="form-control" type="text" id="block-data"/></div>\
				</div>\
			</div>\
		';

		var modal = $(this).showModalFlat('Block data add', add_content, true, true, function() {
			var key = modal.find('#block-type').val(),
				val = modal.find('#block-data').val().trim(),
				regExp_ip = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]).){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]).){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/gi;

			if(key === null) {
				modal.find('#block-type').click();
				return false;
			} else if(modal.find('.error').length > 0) {
				modal.find('#block-data').focus();
				return false;
			} else if (modal.find('#block-data').val().trim().length == 0) {
				modal.find('#block-data').focus();
				modal.find('#block-data').parent().append('<span class="error">내용을 입력하세요</span>');
				return false;
			} else if (key == 'ip' && !regExp_ip.test(val)) {
				modal.find('#block-data').focus();
				modal.find('#block-data').parent().append('<span class="error">ip 형식이 올바르지 않습니다.</span>');
				return false;
			}

				$.ajax({
					type: 'POST',
					url: '/umember/set/type/block',
					data: { sid : SID, key : key, val : val },
					dataType: 'json',
					async: true,
					success: function(data) {

						if(typeof data.error != 'undefined' && data.error) {
							if(modal.find('.error').length == 0) modal.find('#block-data').focus().parent().append('<span class="error">' + data.error + '</span>');
							else modal.find('#block-data').focus().next('.error').text(data.error);
							return false;
						} else {
							modal.modal('hide');
							window.location.reload();
						}

					}
				});


		}, 'cancel','save', 'block-add-modal');

		$('#block-data').live({
			keyup: function() {
				$(this).parent().find('.error').remove();
			}
		});


	});

	$('.block-clear-btn').live('click', function() {
		if($(this).hasClass('member_disabled')) {
			siteNotice('manager');
			return false;
		}
		var block_type = $(this).closest('tr').find('.type').attr('data-type'),
			block_val = $(this).closest('tr').find('.val').text().trim(),
			block_id = $(this).closest('tr').find('.id').text().trim(),
			block_data = $(this).closest('tr').attr('data-id'),
			is_uadmin = $(this).parents('.mng-member').attr('data-uadmin');

		if(block_data == 0) return false;
		else {
			var modal_content = '\
				<div class="mng-modal-body clear-modal">\
					<p class="addressee-wrap">\
						'  + $.lang[LANG]['manager.block-list.block.clear.txt.1'] + '\
						<span class="addressee-name">' + block_id + '</span> \
						' + $.lang[LANG]['manager.block-list.block.clear.txt.2'] + '\
					</p>\
				</div>\
				';	

			var modal = $(this).showModalFlat($.lang[LANG]['manager.block-list.block.clear.title'], modal_content, true, true, function() {

				$.ajax({
					type: 'POST',
					url: '/umember/delete/type/block',
					data: { sid : SID, val : block_data, block_type : block_type, block_val : block_val },
					async: true,
					success: function(data) {
						if(typeof data.error != 'undefined' && data.error) {
							alert(data.error);
							return false;
						} else {
							var cntTr = $(this).parents('table').length;

							if(cntTr > 0) window.location.reload();
							else location.href = is_uadmin+'/member/blocklist';							
						}
					}
				});

			},'cancel','','cl-cmmodal cl-s-btn w560 cl-p130 cl-p0');

		}

	});

	/**********************************************************************************************************************************member-blocklist page END*/


	/********************************************************************************************************************************member-leavelist page START*/
	$('.leavelist .mng-selectboxlist select.form-control, .leavelist .mng-selectboxlist select.cl-member-toolbar-select').live('change',function() {
		var url_str = ($('header').hasClass('_admin')) ?  '/_admin/member/leavelist' : '/manager/member/leavelist',
			sfl_sort = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_sort').val(),
			sfl_view = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_view').val(),
			stx =  $(this).parents('.mng-list').find('.mng-search-box').find('#stx').val();

		location.replace(url_str+'/page/1/sort/'+sfl_sort+'/view/'+sfl_view);
	});

	$('.leavelist .mng-search-box .search-btn').live('click',function(e) {
		var url_str = ($('header').hasClass('_admin')) ?  '/_admin/member/leavelist' : '/manager/member/leavelist',
			sfl_sort = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_sort').val(),
			sfl_view = $(this).parents('.mng-list').find('.mng-subMenu-list').find('#sfl_view').val(),
			stx =  $(this).parents('.mng-search-box').find('#stx').val();

		if(checkEmojis(stx)) {
			e.preventDefault();
			errorEmojisModal();
			return false;
		}

		setSiteLogs('um.leavelist','search',{'stx':stx},'um.leavelist');

		if(stx.length > 0) stx = '/stx/'+stx;
		location.replace(url_str+'/page/1/sort/'+sfl_sort+'/view/'+sfl_view+stx);
	});

	function escapeHtml(str) {
		return str
			.replace(/&/g, '&amp;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;');
	}
	/**********************************************************************************************************************************member-leavelist page END*/


	/****************************************************************************************************************************************Mypage Modal START*/	
	$('.my-cl-edit').live({
		click: function() {
			var cl = $('.mng-settings[data-type="profile"]').find('.cl-wrap'),
				sid = $('#mypage-modal').attr('data-sid'),
				uid = $('#mypage-modal').attr('data-uid');

			var clInput = function(type, value) {
				if(type == 'id') return;
				var str = '\
						<div class="input-group my-cl-update-wrap">\
				';

				$.each(value, function(i,v) {

					if(type == 'addr') {
						var plan_type = (typeof property != 'undefined' && property) ? property.VALIDTYPE : VALIDTYPE,
							checkSM = (typeof plan_type != 'undefined' && (plan_type == 'SM' || plan_type == 'SHOPPING')) ? true : false,
							usedAddrSearchModal = (checkSM && i==1) ? 'readonly onclick="addrSearchModal(\'my-input\')"' : '';
							field_name = (i == 0) ? 'postcode' : type + i,
							hide_class = (i == 0) ? 'hide' : '';

						str += '\
								<input type="text" id="my-input-'+field_name+'" class="my-cl-update form-control ' + hide_class + '" placeholder="' + $.lang[LANG]['manager.join.cl.item.name.enter'] + '" value="' + v + '" data-type="' + type + '"/ ' + usedAddrSearchModal + '>\
						';
					} else {
						str += '\
								<input type="text" id="my-input-'+type+'" class="my-cl-update form-control" placeholder="' + $.lang[LANG]['manager.join.cl.item.name.enter'] + '" value="' + v + '" data-type="' + type + '"/>\
						';
					}

				});
				str += '\
						</div>\
				';
				return str;
			}
			$(this).hide();
			cl.find('.my-cl-cancel,.my-cl-save').show();
			cl.addClass('update-mode');
			cl.children().each(function() {
				var type = $(this).attr('data-type'),
					value = $(this).find('.my-data').map(function() { return $(this).text().trim(); }).get(),
					input_text = clInput(type,value);

				if(type != 'id') $(input_text).prependTo($(this).find('.mng-panel-body'));
				if(cl.children('.focus').length == 0) $(this).addClass('focus').find('input').focus();
			});



		}
	});

	$('.my-cl-cancel').live({
		click: function() {
			var cl = $('.mng-settings[data-type="profile"]').find('.cl-wrap');

			cl.find('.mng-error').remove();
			cl.find('.my-cl-cancel,.my-cl-save').hide();
			cl.find('.my-cl-edit').show();
			cl.removeClass('update-mode');
			cl.children().each(function() {
				$(this).find('.my-cl-update-wrap').remove();
			});
		}
	});

	$('.my-cl-save').live({
		click: function() {
			var cl = $('.mng-settings[data-type="profile"]').find('.cl-wrap'),
				sid = $('#mypage-modal').attr('data-sid'),
				uid = $('#mypage-modal').attr('data-uid'),
				cl_data = {},
				check_error = false;

			if(cl.find('.has-error').length > 0) cl.find('.has-error').addClass('foucs').find('.my-cl-update').first().focus();

			var recheck_regexp = function(input) {
				var field = input.attr('data-type'),
					val = input.val(),
					reg_has = (typeof COLLECTION_REGEX[field] != 'undefined' && COLLECTION_REGEX[field]) ? true : false,
					reg_pattern = (reg_has) ? COLLECTION_REGEX[field]['pattern_j'] : '',
					reg = new RegExp(reg_pattern),
					reg_ex = (reg_has) ? COLLECTION_REGEX[field]['ex'] : '';

				if(reg_has && !reg.test(val)) {
					input.closest('.mng-panel-body').find('.mng-error').text(reg_ex);
				} else {
					input.closest('.mng-panel').removeClass('has-error').find('.mng-error').remove();
				}
			}

			$('#mypage-modal .mng-settings[data-type="profile"] .my-cl-update').live({
				focus: function(e) { $(this).closest('.mng-panel').addClass('focus').siblings().removeClass('foucs'); },
				keyup : function(e) { recheck_regexp($(this)); },
				blur  : function(e) { $(this).closest('.mng-panel').removeClass('focus'); }
			});

			cl.children('.mng-panel:not([data-type="id"])').each(function() {
				var field = $(this).attr('data-type'),
					optional = $(this).hasClass('optional') ? true : false,
					value = $(this).find('.my-cl-update').map(function() { return $(this).val().trim(); }).get(),
					this_cl = $(this),
					// prev_value = $(this).find('.my-data').map(function() { return $(this).text().trim(); }).get(),
					error_str = '',
					reg_has = (typeof COLLECTION_REGEX[field] != 'undefined' && COLLECTION_REGEX[field]) ? true : false,
					reg_pattern = (reg_has) ? COLLECTION_REGEX[field]['pattern_j'] : '',
					reg = new RegExp(reg_pattern),
					reg_ex = (reg_has) ? COLLECTION_REGEX[field]['ex'] : '';

				$.each(value, function(i,v) {

					if(field == 'addr' && i == 0) return true;

					var field_name = (field == 'addr') ? field + i : field,
						this_wrap = this_cl.find('.mng-panel-body'); 

					if(optional && v.length==0 && i==0) error_str = $.lang[LANG]['manager.check.required.message'];
					else if(reg_has && !reg.test(v)) {
						error_str = (v.length == 0 && !optional) ? '' : COLLECTION_REGEX[field]['error'];
					}
					
					if(error_str.length > 0)  {
						this_cl.addClass('has-error');
						if(this_wrap.find('.mng-error').length > 0) this_wrap.find('.mng-error').text(error_str);
						else this_wrap.append('<span class="mng-error">' + error_str + '</span>');

						if(cl.find('.mng-panel.focus').length == 0) this_cl.find('.my-input-'+field_name).focus();
					} else {
						this_cl.removeClass('has-error');
						this_wrap.find('.mng-error').remove();

						if(field == 'addr' && i == 1) {
							var postcode = $('#my-input-postcode').val();
							v = (typeof postcode != 'undefined' && postcode) ? postcode.trim() + '|| ' + v : ' || ' + v;
						}

						cl_data[field_name] = v;
					}
				});
			}).promise().done(function() {
				var check_error = (cl.find('.has-error').length == 0) ? true : false;

				if(!check_error) {
					cl.find('.has-error').first().first('input').focus();
				} else {
					$.ajax({
						type: 'POST',
						url: '/umember/update/type/member',
						data: { sid : sid, val: JSON.stringify(cl_data), uid : uid },
						dataType: 'json',
						async: true,
						success: function(data) {
							// if(typeof data.error != 'undefined' && data.error) {
							// 	alert(data.error);
							// 	return false;
							// }
							if(typeof data.error != 'undefined' && data.error) {
								$.each(data.error, function(key,str) {
									if(cl.find('#my-input-'+key).length > 0 ) {
										cl.find('#my-input-'+key).focus();
										cl.find('#my-input-'+key).closest('.mng-panel-body').append('<span class="mng-error">' + str + '</span>');
									} else { alert(str); return false; }
								});
								if(cl.find('.mng-error').length > 0) return false;
							}
							cl.find('.mng-error').remove();

							cl.find('.my-cl-cancel,.my-cl-save').hide();
							cl.find('.my-cl-edit').show();
							cl.removeClass('update-mode');
							$.each(cl_data,function(k,v) {

								if(k == 'addr1') {
									var addr_arr = v.split('||'),
										postcode_str = (addr_arr[0]) ? addr_arr[0].trim() : '';
									cl.find('.my-postcode').text(postcode_str);
									v = (addr_arr[1]) ? addr_arr[1].trim() : '';
								}

								cl.find('.my-'+k).text(v);

								if(k == 'nick') {
									if($('._admin_dashboard .site-info .site-data .site-username').length > 0) {
										$('._admin_dashboard .site-info .site-data .site-username').text(v).attr('data-user-name',v);
									}
									if($('#mobile-nav').length > 0) $('#mobile-nav .login-nick span').text(v);
								}
							});
							cl.find('.my-cl-update-wrap').remove();
						}
					});
				}

			});


		}
	});










	$('.mng-siteUM-modal .my-image-edit').live({
		click: function() {
			var sid = $('#mypage-modal').attr('data-sid'),
				uid = $('#mypage-modal').attr('data-uid'),
				src = $('.mng-settings[data-type="profile"]').find('.my-image').attr('src');

			$.umember.showMyImageUploadModal(sid, uid, src);
		}
	});


	$('.mng-siteUM-modal .my-password-save').live({
		click: function() {
			var mypageModal = $('#mypage-modal'),
				myPasswordWrap = mypageModal.find('.mng-settings[data-type="password-change"]'),
				mng_settings_el = $(this).closest('.mng-settings');

			myPasswordWrap.find('input.form-control').each(function() {
				var field = $(this).attr('id').trim().replace(/input-/,''),
					val = $(this).val(),
					errorEL = $(this).next('.mng-error'),
					error_str = '',
					reg_has = (field != 'new-password-checked') ? true : false,
					reg_pattern = (reg_has) ? COLLECTION_REGEX['password']['pattern_j'] : '',
					reg = new RegExp(reg_pattern),
					reg_error = (reg_has) ? COLLECTION_REGEX['password']['error'] : '';

				if(val.length == 0) error_str = $.lang[LANG]['siteum.regexp.password.input'];
				else {
					if(reg_has && !reg.test($(this).val()) ) error_str = reg_error;
					else if( field == 'new-password-checked' && ($(this).val() != myPasswordWrap.find('#input-new-password').val())) error_str = $.lang[LANG]['siteum.regexp.pw.invalid'];
				}

				if(error_str.length > 0) {
					if(errorEL.length > 0 ) errorEL.addClass('empty').text(error_str);
					else $(this).after('<span class="mng-error empty">'+ $.lang[LANG]['siteum.regexp.password.input'] + '</span>');

					if(myPasswordWrap.find('.mng-panel-body.focus').length == 0) $(this).focus();
					else { myPasswordWrap.find('.mng-panel-body.focus input').focus(); }
				} else {
					errorEL.remove();
					$(this).closest('.mng-panel-body').removeClass('focus');
				} 
			});


			if(myPasswordWrap.find('.mng-error').length == 0) {
				var uid = mypageModal.find('.my-id').text(),
					pw = hex_md5(myPasswordWrap.find('#input-password').val()),
					new_pw = hex_md5(myPasswordWrap.find('#input-new-password').val());

				$.post('/umember/password/change', { uid : uid, pw : pw, new_pw : new_pw }, function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						$.each(data.error, function(key,str) {
							if(mypageModal.find('#input-'+key).length > 0) {
								mypageModal.find('#input-'+key).closest('.mng-panel-body').append('<span class="mng-error">' + str + '</span>');
								mypageModal.find('#input-'+key).focus();
							} else { alert(str,'/manager/member'); return false; }
						});
						if(mypageModal.find('.mng-error').length > 0) return false;
					}
					mypageModal.find('input.form-control').val('');
					mngShowToast('check', $.lang[LANG]['siteum.forgot.pw.success'], mng_settings_el);

				}, 'json');
			}




		}
	});

	$('.mng-siteUM-modal .mng-settings[data-type="password-change"] input.form-control').live({
		focus: function() {
			$(this).closest('.mng-panel-body').addClass('focus').siblings().removeClass('focus');
		}, 
		blur: function() {
			$(this).closest('.mng-panel-body').removeClass('focus');
		},
		keyup: function() {

			var field = $(this).attr('id').trim().replace(/input-/,''),
				groupEl = $(this).closest('.mng-panel-body'),
				errorEL = $(this).next('.mng-error'),
				reg_pw = (field == 'new-password-checked') ? field : 'password',
				reg_has = (typeof COLLECTION_REGEX[reg_pw] != 'undefined' && COLLECTION_REGEX[reg_pw]) ? true : false,
				reg_pattern = (reg_has) ? COLLECTION_REGEX[reg_pw]['pattern_j'] : '',
				reg_ex = (reg_has) ? COLLECTION_REGEX[reg_pw]['ex'] : '';

			if(field == 'new-password' || field == 'new-password-checked') {
				var pwEl = $('.mng-settings[data-type="password-change"]').find('#input-new-password'),
					pw2El = $('.mng-settings[data-type="password-change"]').find('#input-new-password-checked'),
					error_str = $.lang[LANG]['siteum.regexp.pw.invalid'];

				if(pwEl.val() == pw2El.val()) { 
					pw2El.next('.mng-error').remove();
				} else {
					if(pw2El.val().length > 0) {
						if(pw2El.next('.mng-error').length > 0) pw2El.next('.mng-error').removeClass('empty').text(error_str);
						else pw2El.closest('.mng-panel-body').append('<span class="mng-error">'+ error_str + '</span>');
					}
				}

			}

			if(reg_has && errorEL.length > 0) { 
				var reg = new RegExp(reg_pattern);
				if(reg.test($(this).val())) errorEL.remove();
				else { errorEL.removeClass('empty').text(reg_ex); }
			}

		}
	});

	$('.mng-siteUM-modal .my-account-remove').live({
		click: function() {
			var sid = $('#mypage-modal').attr('data-sid'),
				uid = $('#mypage-modal').attr('data-uid');

			var content = '\
				<div class="mng-in-flat-modal-wrap">\
					<div class="my-account-remove-info text-left">\
						<strong>' + $.lang[LANG]['manager.mypage.my-remove.txt.1'] + '</strong>\
						<ol>\
							<li>' + $.lang[LANG]['manager.mypage.my-remove.txt.2'] + '</li>\
							<li>' + $.lang[LANG]['manager.mypage.my-remove.txt.3'] + '</li>\
							<li>' + $.lang[LANG]['manager.mypage.my-remove.txt.4'] + '</li>\
						</ol>\
					</div>\
					<div class="my-account-remove-check clearfix">\
						<div class="checkboxs hand">\
							<input type="checkbox" class="my-account-remove-agree" id="my-account-remove-agree">\
							<strong>' + $.lang[LANG]['manager.mypage.my-remove.agree.txt'] + '</strong>\
						</div>\
					</div>\
				</div>\
			';

			$('.my-account-remove-agree').live({
				click: function() {
					if($(this).prop('checked')) $(this).closest('.my-account-remove-check').find('.mng-error').remove();
				}
			});

			$('.my-account-remove-input-password').live({
				keyup: function() {
					if($(this).val().length > 0) $(this).closest('.form-group').find('.mng-error').remove();
				}
			});

			var agreeModal = $(this).showModalFlat('DELETE ACCOUNT', content, true, true, function() {
				var checked = agreeModal.find('#my-account-remove-agree').prop('checked'),
					errorEL = agreeModal.find('.my-account-remove-check').find('.mng-error'),
					error_str = (!checked) ? $.lang[LANG]['manager.mypage.my-remove.agree.check'] : '';

				if(!checked) {
					if(errorEL.length > 0) errorEL.text(error_str);
					else $('.my-account-remove-check').append('<span class="mng-error">' + error_str + '</span>');
					return false;
				}

				var udata_content = '\
					<div class="mng-in-flat-modal-wrap padding-top-0">\
						<p style="margin-bottom: 15px;">' + $.lang[LANG]['manager.mypage.my-remove.description'] + '</p>\
						<span class="form-group">\
							<input class="form-control" type="password" id="input-password" placeholder="' + $.lang[LANG]['siteum.regexp.password.input'] + '">\
						</span>\
					</div>\
				';

				var removeModal = $(this).showModalFlat('DELETE ACCOUNT', udata_content, true, true, function() {
					var pw = removeModal.find('#input-password').val();

					if(pw.length == 0) {
						if(removeModal.find('.mng-error').length > 0) removeModal.find('.mng-error').text($.lang[LANG]["siteum.regexp.password.input"]);
						else removeModal.find('.form-group').append('<span class="mng-error">' + $.lang[LANG]["siteum.regexp.password.input"] + '</span>');

						removeModal.find('#input-password').focus();
						return false;
					} else {
						$.processON('Deleting....');
						var remove_data = {
							'id' : uid,
							'password' : hex_md5(pw),
						};

						removeModal.find('.mng-error').remove();
						$.post('/umember/login/remove', { data : JSON.stringify(remove_data) }, function(data) {
							if(typeof data.error != 'undefined' && data.error) {
								$.processOFF();
								$.each(data.error, function(key,str) {
									if(removeModal.find('#input-'+key).length > 0 ) {
										removeModal.find('#input-'+key).closest('.form-group').append('<span class="mng-error">' + str + '</span>');
										removeModal.find('#input-'+key).focus();
									} else { alert(str); return false; }
								});
								if(removeModal.find('.mng-error').length > 0) return false;
							}

							removeModal.modal('hide');
							agreeModal.modal('hide');
							$('#mypage-modal').modal('hide');
							$.umember.init();
							setTimeout(function() {
								$.processOFF();
								var successModal = $(this).showModalFlat('INFORMATION', $.lang[LANG]['manager.mypage.my-remove.success'], true, false, '', 'ok');
							}, '1000');

						}, 'json');
					}

					
				}, 'cancel', 'manager.mypage.my-remove.last-btn', 'mng-mypage-modal'); /*removeModal:: END*/



			}, 'cancel', '', 'w480 mng-mypage-modal'); /*agreeModal:: END*/


		}
	});


	

	/******************************************************************************************************************************************Mypage Modal END*/

});

// psearch 모바일 탭 좌우 그라데이션 추가 ***********************************************************************************************************************
document.addEventListener('DOMContentLoaded', () => {
	const wrap = document.querySelector('.dsgn-body .psearch-body .psearch-tabs');
	const nav  = wrap && wrap.querySelector('.dsgn-body .psearch-body .psearch-tab-nav, .psearch-tab-nav');
	if (!wrap || !nav) return;

	const MOBILE_MQ = window.matchMedia('(max-width: 767px)');
	const isOverflowing = () => nav.scrollWidth > nav.clientWidth + 1;

	/* =========================
	   1) 모바일 그라데이션(페이드)
	========================= */
	const updateFade = () => {
		const max = nav.scrollWidth - nav.clientWidth;

		if (!MOBILE_MQ.matches || max <= 1) {
			wrap.classList.remove('has-left', 'has-right');
			return;
		}

		wrap.classList.toggle('has-left', nav.scrollLeft > 1);
		wrap.classList.toggle('has-right', nav.scrollLeft < max - 1);
	};

	nav.addEventListener('scroll', updateFade, { passive: true });
	window.addEventListener('resize', updateFade);
	MOBILE_MQ.addEventListener?.('change', updateFade);
	requestAnimationFrame(() => requestAnimationFrame(updateFade));


	/* =========================
	   2) PC(마우스) 드래그 스크롤 (클릭 살리는 버전)
	   - threshold 이상 움직였을 때만 drag로 전환
	   - 그때만 setPointerCapture + preventDefault
	========================= */
	const DRAG_THRESHOLD = 6;

	let pointerId = null;
	let down = false;
	let dragging = false;
	let startX = 0;
	let startLeft = 0;
	let moved = 0;
	let suppressClick = false;

	nav.addEventListener('pointerdown', (e) => {
		if (e.pointerType !== 'mouse') return;
		if (!isOverflowing()) return;
		if (e.button !== 0) return;

		down = true;
		dragging = false;
		suppressClick = false;
		moved = 0;

		pointerId = e.pointerId;
		startX = e.clientX;
		startLeft = nav.scrollLeft;
	});

	nav.addEventListener('pointermove', (e) => {
		if (!down) return;
		if (e.pointerId !== pointerId) return;

		const dx = e.clientX - startX;
		moved = Math.max(moved, Math.abs(dx));

		// threshold 넘어가는 순간 드래그 모드로 전환
		if (!dragging && moved >= DRAG_THRESHOLD) {
			dragging = true;
			suppressClick = true;
			nav.classList.add('is-dragging');
			nav.setPointerCapture?.(pointerId);
		}

		if (dragging) {
			nav.scrollLeft = startLeft - dx;
			e.preventDefault(); // 드래그 중에만 텍스트 선택 방지
			updateFade();
		}
	});

	const endPointer = () => {
		if (!down) return;
		down = false;

		if (dragging) {
			nav.classList.remove('is-dragging');
		}

		dragging = false;
		pointerId = null;

		// 드래그 직후 클릭 1회만 막고 다음 클릭은 정상
		if (suppressClick) {
			setTimeout(() => { suppressClick = false; }, 0);
		}
	};

	nav.addEventListener('pointerup', endPointer);
	nav.addEventListener('pointercancel', endPointer);
	window.addEventListener('blur', endPointer);

	// 진짜 드래그였던 경우에만 클릭 차단
	nav.addEventListener('click', (e) => {
		if (suppressClick) {
			e.preventDefault();
			e.stopPropagation();
		}
	}, true);


	/* =========================
	   3) 동적 배경색 → 그라데이션 색 자동 추출
	========================= */
	const applyDynamicBg = () => {
		const bg = getComputedStyle(wrap).backgroundColor;

		if (bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') {
			let parent = wrap.parentElement;
			while (parent) {
				const parentBg = getComputedStyle(parent).backgroundColor;
				if (parentBg !== 'rgba(0, 0, 0, 0)' && parentBg !== 'transparent') {
					wrap.style.setProperty('--tab-bg', parentBg);
					return;
				}
				parent = parent.parentElement;
			}
		} else {
			wrap.style.setProperty('--tab-bg', bg);
		}
	};

	applyDynamicBg();
	window.addEventListener('resize', applyDynamicBg);
});
// psearch 모바일 탭 좌우 그라데이션 추가 end ****************************************************************************************************************

/***********************************************************************************************************************************member-config page START*/
var collectionSortable = function(cancel) {
	cancel = (cancel) ? cancel : '.collection-item.fix[data-type="email"], .collection-item-used, .collection-item-optional, .collection-name-input, button, .collection-edit, .collection-delete, label, .collection-item-type-select';

	$('#join-collections,#mjoin-collections').sortable({
		items: '.collection-item:not(.fix[data-type="email"])',
		handle: '.icon-move',
		cancel: cancel,
		scroll: true,
		tolerance: $('#cl-member-signup-settings-page').length ? 'pointer' : 'intersect',
		placeholder: 'collection-item-placeholder',
		start: function(event, ui) {
			if ($(this).closest('#cl-member-signup-settings-page').length) {
				ui.placeholder.height(ui.item.outerHeight(true));
			}
		},
		update: function(event,ui) {
			$.processON();

			var update_data = {},
				new_data = {},
				d_index = 0;
			
			$('#join-collections').children('.collection-item').each(function(i,v){
				var org_idx = $(this).attr('data-idx'),
					new_idx = $(this).index(),
					item_seq = $(this).attr('data-seq');
				
				if(org_idx!=new_idx) {
					$(this).attr('data-idx',new_idx);
					update_data[d_index] = {
						seq : item_seq,
						idx : new_idx
					}
					d_index++;
				}				
			});							
		
			$.ajax({
				type: 'POST',
				url: '/umember/setJoinCollections/type/jcol_update',
				data: { sid: SID, update_data: update_data },
				dataType: 'json',
				async: true,
				success: function(data) {
					if(typeof data.error != 'undefined' && data.error) {
						alert(data.error);
						return false;
					}
			
					var slog_field = {'field_name':$(ui.item).find('.collection-name').text().trim(),'field':$(ui.item).attr('data-type')};
					setSiteLogs('um.config.collection','sort',slog_field,'um.config.collection');
				},
				complete: function () {
					$.processOFF();
				}
			});
		}
	}).disableSelection();

}

var collectionItem = function(name,etc) {
	var types = '';

	$.each(COLLECTION_TYPES, function(k,v) {
		types = types + '<option value="' + k + '" '+((k == 'text') ? 'selected' : '')+'>' + v + '</option>';
	});

	var jcollection_select_type = ['text','memo','radio','check','select','fupload'],
		collectionAdd = (!name) ? 'additem' : '',
		str = '\
		<div class="collection-item ' + collectionAdd + '" data-type="etc' + etc + '" data-etc="' + etc + '" data-orgjcoltype="text" data-jcoltype="" data-seq="">\
			<div class="collection-info">\
				<span class="icons icon-move cl-sort-handle hand">\
					<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M9 4c0 .83-.67 1.5-1.5 1.5S6 4.83 6 4s.67-1.5 1.5-1.5S9 3.17 9 4m3.5 1.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5S11 3.17 11 4s.67 1.5 1.5 1.5m-5 3C6.67 8.5 6 9.17 6 10s.67 1.5 1.5 1.5S9 10.83 9 10s-.67-1.5-1.5-1.5m5 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5S14 10.83 14 10s-.67-1.5-1.5-1.5m-5 6c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5S9 16.83 9 16s-.67-1.5-1.5-1.5m5 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5S14 16.83 14 16s-.67-1.5-1.5-1.5"/></svg>\
				</span>\
				<span class="collection-name">' + name + '</span>\
			</div>\
			<input type="text" id="collection-name-text" name="name" class="setting-input collection-name-input hide jcol-text"  value="'+ name +'" placeholder="'+$.lang[LANG]['manager.config.jcollection.item.placeholder.collection-name-input']+'">\
			<div class="collection-config">\
				<button type="button" class="icons hand cl-collection-action collection-edit" title="수정" aria-label="수정"><svg class="memberconfig-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg></button>\
				<button type="button" class="icons hand cl-collection-action collection-delete" title="삭제" aria-label="삭제"><svg class="memberconfig-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/></svg></button>\
				<div class="use-option-check">\
					<div class="checkboxs hand newcheckbox">\
						<label>\
							<div class="newcheckboxSvg">\
								<input type="checkbox" class="collection-item-used" id="collection-item-used-additem"/>\
								<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="m4.4 5.6 2.21 2.21A9.03 9.03 0 0 0 3.52 12c1.27 3.59 4.67 6 8.48 6 1.35 0 2.69-.31 3.9-.9l2.5 2.5 1.2-1.2-14-14zM12 16c-2.21 0-4-1.79-4-4 0-.76.24-1.51.66-2.14l1.09 1.09c-.16.33-.24.69-.25 1.05a2.5 2.5 0 0 0 2.5 2.5c.36 0 .72-.09 1.05-.25l1.09 1.09c-.63.42-1.38.65-2.14.66m2.43-4.57-1.86-1.86c.92.22 1.64.94 1.86 1.86m6.05.57a9.05 9.05 0 0 1-2.12 3.36l-2.47-2.46a3.965 3.965 0 0 0-4.78-4.78L9.39 6.4c4.6-1.41 9.49 1.07 11.09 5.61"/></svg>\
								<svg class="active" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M12 6c-3.81 0-7.21 2.41-8.48 6 1.65 4.68 6.78 7.14 11.46 5.49A8.95 8.95 0 0 0 20.47 12c-1.27-3.59-4.67-6-8.48-6M12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4m2.5-4a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 5 0"/></svg>\
								<!--<label for="collection-item-used-additem"></label>-->\
							</div>\
						</label>\
					</div>\
					<div class="checkboxs hand newcheckbox">\
						<label>\
							<div class="newcheckboxSvg">\
								<input type="checkbox" class="collection-item-optional" id="collection-item-optional-additem"/>\
								<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><g data-name="그룹_6435"><path class="collection-optional-bg" d="M5 2h10c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H5c-1.66 0-3-1.34-3-3V5c0-1.66 1.34-3 3-3" data-name="패스_4513"/><path class="collection-optional-line" d="M15 3.25c.97 0 1.75.78 1.75 1.75v10c0 .97-.78 1.75-1.75 1.75H5c-.97 0-1.75-.78-1.75-1.75V5c0-.97.78-1.75 1.75-1.75zM15 2H5C3.34 2 2 3.34 2 5v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3"/></g></svg>\
								<svg class="active" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><path d="M15 2H5C3.34 2 2 3.34 2 5v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3m.03 6.03-5.5 5.5c-.29.29-.77.29-1.06 0l-3.5-3.5a.754.754 0 0 1 0-1.06c.29-.29.77-.29 1.06 0L9 11.94l4.97-4.97c.3-.29.77-.28 1.06.02.28.29.28.75 0 1.04"/></svg>\
								<!--<label for="collection-item-optional-additem"></label>-->\
							</div>\
						</label>\
					</div>\
				</div>\
			</div>\
			<div class="clear"></div>\
			<div class="collection-item-content" style="display:none;">\
				<div class="collection-item-content-wrap">\
					<div class="collection-type-selectbox common-selectbox">\
						<select name="jcollection-select-type" class="setting-small-input selectpicker dropdown jcollection-select">\
					';
					$.each(jcollection_select_type, function(i,v){
						var selected = (v=='text') ? 'selected' : '';
		str +=			'<option class="jcollection-type-opt" value="'+v+'" '+selected+'>'+$.lang[LANG]['manager.config.siteUM.jcollections.'+v]+'</option>';
					});
		
		str +=		'\
						</select>\
						<svg viewBox="0 0 8 4" width="8" height="4"><polygon points="0 0 4 4 8 0 "></polygon></svg>\
					</div>	\
					<span class="collection-type-info hand">\
						<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><path d="M5.5 12c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5-2.9 6.5-6.5 6.5-6.5-2.9-6.5-6.5Zm1 0c0 3 2.5 5.5 5.5 5.5s5.5-2.5 5.5-5.5S15 6.5 12 6.5 6.5 9 6.5 12Zm5 3.5v-1h1v1h-1Zm0-2c0-.7.3-1.3.9-1.7.4-.3.7-.8.8-1.3 0-.5-.4-.9-.9-1h-.1c-.6 0-1 .1-1.1.8v.2h-1v-.2c0-1.1 1-1.9 2-1.8h.1c1 0 2 .7 2 1.8v.1c0 .7-.4 1.4-1 1.9-.6.6-.7.9-.7 1.2h-1Z"/></svg>\
					</span>\
				</div>\
				<div class="description-wrap hide">\
					<div class="description-input hide">\
						<div class="cl-common-form-wrap nonplace-holder">\
							<div class="cl-common-form-group">\
								<input type="text" id="collection-description-text" name="description" class="setting-input description-text jcol-text"  value="" placeholder="'+$.lang[LANG]['manager.config.siteUM.jcollections.description.placeholder']+'">\
							</div>\
						</div>\
					</div>\
					<div class="newcheckbox hand">\
						<label>\
							<div class="newcheckboxSvg">\
								<input type="checkbox" class="" id="collection-description" name="description" value="">\
								<svg viewBox="0 0 16 16" width="16" height="16">\
									<path class="st6" d="M3 0h10c1.66 0 3 1.34 3 3v10c0 1.66-1.34 3-3 3H3c-1.66 0-3-1.34-3-3V3C0 1.34 1.34 0 3 0z"></path>\
									<path class="st19" d="M13 1c1.1 0 2 0.9 2 2v10c0 1.1-0.9 2-2 2H3c-1.1 0-2-0.9-2-2V3c0-1.1 0.9-2 2-2H13M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0L13 0z"></path>\
								</svg>\
								<svg class="active" viewBox="0 0 16 16" width="16" height="16">\
									<rect x="2" y="2" class="st6" width="12" height="12"></rect>\
									<path class="st19" d="M13 0H3C1.34 0 0 1.34 0 3v10c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V3C16 1.34 14.66 0 13 0zM13.03 6.03l-5.5 5.5C7.38 11.68 7.19 11.75 7 11.75s-0.38-0.07-0.53-0.22l-3.5-3.5c-0.29-0.29-0.29-0.77 0-1.06s0.77-0.29 1.06 0L7 9.94l4.97-4.97c0.29-0.29 0.77-0.29 1.06 0S13.32 5.74 13.03 6.03z"></path>\
								</svg>\
							</div>\
							'+$.lang[LANG]['manager.config.siteUM.jcollections.description.text']+'\
						</label>\
					</div>\
				</div>\
				<div class="jcol-btn-wrap">\
					<div class="jcol-btn-cancel jcol-btn hand">\
						'+$.lang[LANG]['manager.config.jcollection.item.btn.cancel']+'\
					</div>\
					<div class="jcol-btn-save jcol-btn hand">\
						'+$.lang[LANG]['manager.config.jcollection.item.btn.save']+'\
					</div>\
				</div>\
			</div>\
		</div>\
	';
	return str;
}

var addCollectionInput = function(cl_name) {
	var cl_name = (typeof cl_name == 'undefined' || !cl_name) ? '' : cl_name,
		str = '\
		<div class="collection-update">\
			<div class="input-group">\
				<input type="text" class="collection-update-name form-control" placeholder="' + $.lang[LANG]['manager.join.cl.item.name.enter'] + '" value="' + cl_name + '"/>\
				<span class="input-group-btn">\
					<button class="collection-update-save btn btn-active">\
						<svg viewBox="0 0 15 10" width="15" height="10"><path d="M14.29 0L5.5 8.79 0.71 4 0 4.71l5.15 5.15C5.24 9.95 5.37 10 5.5 10s0.26-0.05 0.35-0.15L15 0.71 14.29 0z"/></svg>\
					</button>\
				</span>\
				<div class="collection-update-cancel"><svg viewBox="0 0 12 12" width="12" height="12"><polygon points="12 0.71 11.29 0 6 5.29 0.71 0 0 0.71 5.29 6 0 11.29 0.71 12 6 6.71 11.29 12 12 11.29 6.71 6"/></svg></div>\
			</div>\
		</div>\
	';
	return str;
}

//keyup birth
var auto_date_format = function( e, oThis ){        
    var num_arr = [ 
        97, 98, 99, 100, 101, 102, 103, 104, 105, 96,
        48, 49, 50, 51, 52, 53, 54, 55, 56, 57
    ]      

    var key_code = ( e.which ) ? e.which : e.keyCode;

    if((num_arr.indexOf( Number( key_code ) ) != -1) || (key_code != 229) || (key_code != 0)){
	    var len = oThis.value.length;
	    if( len == 4 && (key_code != 8)) oThis.value += '-';
	    if( len == 7 && (key_code != 8)) oThis.value += '-';
    }
}

var myinfoChangeBtn = function(e) {
    var sid = (typeof $(e).attr('data-sid')!='undefined') ? $(e).attr('data-sid') : property['SID'];
    if(property.UMEMBER.check_sns) {
        $(location).attr('href','/_myinfo');
        return false;
    }

    var str = '\
        <div>\
            <div class="cl-s-form-wrap">\
                <div class="cl-s-form-group">\
                    <input type="password" class="cl-s-form-control" id="check-password" required="required">\
                    <label for="input" class="cl-s-control-label">'+ $.lang[LANG]['manager.mypage.personal.info.pw.input'] +'</label>\
                </div>\
            </div>\
        </div>\
    ';

    $('.flat-modal .modal').modal('hide');
    var checkMyinfoPwMdoal = $(e).showModalFlat($.lang[LANG]['manager.mypage.personal.info.pw.title'],str,true,true,function () {

        var pw_val = $('#check-password').val().trim();
        if(!pw_val) {
            $('#check-password').closest('.cl-s-form-wrap').addClass('empty');
            $('#check-password').focus();
            return false;
        } else if(checkEmojis(pw_val)) {
            $('#check-password').focus();
            return false;
        }
        
        $.post('/_check_mypw', { sid:sid, pw:hex_md5(pw_val) }, function(data) {
            if(typeof data.error != 'undefined' && data.error) {
                $('#check-password').closest('.cl-s-form-wrap').removeClass('empty').addClass('error');
                if($('#check-password').closest('.cl-s-form-wrap').find('.cl-s-control-label.error').length > 0) {
                    $('#check-password').closest('.cl-s-form-wrap').find('.cl-s-control-label.error').html(data.error);
                } else {
                    $('#check-password').after('<label for="input" class="cl-s-control-label error">' + data.error + '</label>');
                }
                $('#check-password').val('').focus();
                return false;
            } else {
                checkMyinfoPwMdoal.modal('hide');
                $(location).attr('href','/_myinfo');
            }
        },'json');

    },'닫기',$.lang[LANG]['manager.mypage.personal.info.pw.btn'],'cl-s-product-pw cl-modal cl-s-btn w620',false,'', function() {

        $('.cl-s-product-pw .cl-s-form-group').on('click',function(e) {
            if($(e.target).hasClass('cl-s-form-group')) {
                $(e.target).find('.cl-s-form-control:not([type=hidden])').focus();
            }
        });

        $('.cl-s-product-pw .cl-s-form-control').on({
            keyup: function(e) {
                if($(this).val().trim().length == 0) {
                    $(this).closest('.cl-s-form-wrap').removeClass('error');
                    $(this).closest('.cl-s-form-wrap').find('.cl-s-control-label.error').remove();
                }
            },
            focus: function(e) {
                $(this).closest('.cl-s-form-wrap').addClass('active');
            },
            blur: function(e) {
                $(this).closest('.cl-s-form-wrap').removeClass('active');

                var val = $(this).val().trim();
                if(val.length == 0) {
                    $(this).closest('.cl-s-form-wrap').removeClass('error').addClass('empty');
                    $(this).closest('.cl-s-form-wrap').find('.cl-s-control-label.error').remove();
                    return false;
                } else if(checkEmojis(val)) {
                    $('#check-password').closest('.cl-s-form-wrap').removeClass('empty').addClass('error');
                    if($('#check-password').closest('.cl-s-form-wrap').find('.cl-s-control-label.error').length > 0) {
                        $('#check-password').closest('.cl-s-form-wrap').find('.cl-s-control-label.error').html($.lang[LANG]['config.unable.emoji']);
                    } else {
                        $('#check-password').after('<label for="input" class="cl-s-control-label error">' + $.lang[LANG]['config.unable.emoji'] + '</label>');
                    }
                    $('#check-password').val('').focus();
                    return false;
                }

                $(this).closest('.cl-s-form-wrap').removeClass('error').removeClass('empty');
                $(this).closest('.cl-s-form-wrap').find('.cl-s-control-label.error').remove();
            }
        });

    });
}

/*
var smsRechargeModal = function(sid) {
	var recharge_plan = {
		'plan-5000': { name : '5,000원', content: '250건', price: '20원'},
		'plan-10000': { name : '10,000원', content: '500건', price: '20원'},
		'plan-20000': { name : '20,000원', content: '1100건<span class="additional">(보너스 100건 포함)</span>', price: '18.2원'},
		'plan-30000': { name : '30,000원', content: '1800건<span class="additional">(보너스 300건 포함)</span>', price: '16.7원'},
		'plan-50000': { name : '50,000원', content: '3100건<span class="additional">(보너스 600건 포함)</span>', price: '16.1원'},
	}
	var modal_content = '\
		<div class="mng-modal-body recharge-modal">\
			<div class="row">\
				<div class="recharge-head clearfix">\
					<div class="col-xs-4 col-sm-4 col-md-4 plan">금액별(VAT별도)</div>\
					<div class="col-xs-4 col-sm-4 col-md-6 content">충전 SMS 건수</div>\
					<div class="col-xs-4 col-sm-4 col-md-2 price">단가</div>\
				</div>\
	';
	$.each(recharge_plan, function(i,v) {
		modal_content = modal_content + '\
				<div class="recharge-item clearfix">\
					<div class="col-xs-4 col-sm-4 col-md-4 plan">\
						<div class="radio-inline">\
							<input type="radio" id="recharge-'+ i + '" name="recharge-plan" value="'+ i +'">\
							<label for="recharge-' + i + '">' + v['name'] + '</label>\
						</div>\
					</div>\
					<div class="col-xs-4 col-sm-4 col-md-6 content">' + v['content'] + '</div>\
					<div class="col-xs-4 col-sm-4 col-md-2 price">' + v['price'] + '</div>\
				</div>\
		';
	});
	modal_content = modal_content + '\
				<div class="recharge-payment clearfix">\
					<div class="col-xs-4 col-sm-4 col-md-3">결제방법</div>\
					<div class="col-xs-4 col-sm-4 col-md-9">\
						<div class="radio-group">\
							<div class="radio-inline">\
								<input type="radio" class="payment-method-radio" id="payment-method-card" name="payment-method-radio" value="card">\
								<label for="payment-method-card">신용카드</label>\
							</div>\
							<div class="radio-inline">\
								<input type="radio" class="payment-method-radio" id="payment-method-vbank" name="payment-method-radio" value="vbank">\
								<label for="payment-method-vbank">가상계좌</label>\
							</div>\
						</div>\
					</div>\
				</div>\
			</div>\
		</div>\
	';

	var recharge_modal = $(this).showModalFlat('문자메시지(SMS) 충전', modal_content, true, true, function() {
		
		//문자메시지(SMS) 충전 기능 작업.


		recharge_modal.modal('hide');
	}, 'cancel', '충전하기', 'w480');

}
/*sms*/

var setJcolError = function(col_item, error_selector, error_text) {	
	var error_str = '\
		<div class="error_wrap '+error_selector+'-error">\
			<span class="error_svg">\
				<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 13 13" width="13" height="13"><path d="M6.5 0C2.9 0 0 2.9 0 6.5S2.9 13 6.5 13 13 10.1 13 6.5 10.1 0 6.5 0Zm0 12C3.5 12 1 9.5 1 6.5S3.5 1 6.5 1 12 3.5 12 6.5 9.5 12 6.5 12ZM6 3h1v5H6V3Zm0 6h1v1H6V9Z"/></svg>\
			</span>\
			<span class="error_str">\
			'+$.lang[LANG]['manager.config.jcollection.item.error.'+error_text]+'\
			</span>\
		</div>';
		
	col_item.find('.'+error_selector+'.empty').removeClass('jcol_error').addClass('jcol_error');

	return error_str;
	
}

var getJcollectionItemOptionVal = function(t) {
	var opt_str = '';
	$.each(t.find('.jcollection-item-option'), function(i,v) {
		var opt_name = $(this).find('.jcol-option-name').val().trim(),
			split_str = (i==(t.find('.jcollection-item-option').length-1)) ? '' : '`',
			error_str = '';

		// if(!opt_name) {
		// 	$(this).find('.jcol-option-name').removeClass('empty').addClass('empty');
			
		// 	error_str = setJcolError(t, 'jcol-option-name', 'opt_name');
		// 	$(this).find('.error_wrap.jcol-option-name-error').remove();			
		// 	$(this).find('.jcol-option-name').after(error_str);
			
		// 	return false;
		// } else {
		// 	$(this).find('.jcol-option-name').removeClass('empty').removeClass('jcol_error');
		// 	$(this).find('.error_wrap.jcol-option-name-error').remove();
		// }

		// t.removeClass('empty');
		opt_str += opt_name + split_str;
	});

	return opt_str;
};

var setJoinCollectionData = function(t, sid){
	/*
		sid : sid
		mb_id : mb_id
		collection_type : email/addr/...etc1...
		used : true / false
		require : optional
		name : name
		type : type 	(text(단문형), memo(장문형), radio(단일선택형), check(다중선택형), select(목록선택형))
		idx : idx
		val : val      
		regdate : regdate
	*/

	var data = {};

	t.each(function(i,v) {
		var collection_type = (typeof $(this).attr('data-collectiontype')!='undefined') ? $(this).attr('data-collectiontype') : 'etc1',
			seq = (typeof $(this).attr('data-seq') != 'undefined') ? $(this).attr('data-seq') : '',
			used = (typeof $(this).attr('data-used') != 'undefined') ? $(this).attr('data-used') : 'false',
			require = (typeof $(this).attr('data-require')!='undefined') ? $(this).attr('data-require') : 'false',
			name = (typeof $(this).attr('data-name')!='undefined') ? (!$(this).attr('data-name') ? $(this).find('.jcollection_item_input').val() : $(this).attr('data-name')) : '',
			type = (typeof $(this).attr('data-type')!='undefined') ? $(this).attr('data-type') : 'text',
			idx = (typeof $(this).attr('data-idx')!='undefined') ? $(this).attr('data-idx') : '0',
			val = '';

		val = getJcollectionItemOptionVal($(this));
		
		used = (used===false) ? 'false' : 'true';
		require = (require===false) ? 'false' : 'true';
		
		data[collection_type] = {
			sid : sid,
			seq : seq,
			collection_type : collection_type,
			used : used,
			require : require,
			name : name,
			type : type,
			idx : idx,
			val : val
		}
	});
	console.log(data);

	return data;	
}















/*************************************************************************************************************************************member-config page END*/




/*************************************************************************************************************************************member-list page START*/
	
var getMemberListCheckData = function(el) {
	var select_count = el.closest('.mng-list').find('tr.active td.no input[type="checkbox"]:checked').length - 1,
		select_ids = el.closest('.mng-list').find('tr.active').map(function() {  return $(this).find('td.id').text().trim(); }).get(),
		select_name = '',
		select_names = '';

	if(select_count < 0) return { error: $.lang[LANG]['manager.list.member.selected.empty'] };
	el.closest('.mng-list').find('tr.active').map(function(i) { 
		if(i==0) select_name = $(this).find('td.id').text().trim();
		else select_names = select_names + ((select_names.length > 0) ? ', ' : '') + $(this).find('td.id').text().trim(); 
	});

	var result = {
		count	: select_count,
		ids 	: select_ids,
		name	: select_name,
		names	: select_names
	};

	return result;
}

// var dissmissCert = function(el, uid) {
// 	var id = $(el).attr('id');
// 	var dismiss = '';
// 	if(id == 'member-cert_date-button') {
// 		dismiss = 'cert';
// 	} else if (id == 'member-cert_adult_date-button') {
// 		dismiss = 'adult';
// 	}

// 	$.ajax({
// 		type: 'POST',
// 		url: '/umember/update/type/dismiss_cert',
// 		data: { sid : SID, uid : uid, dismiss : dismiss },
// 		dataType: 'json',
// 		async: true,
// 		success: function(data) {
// 			if(data.affected_rows > 0) {
// 				var modalTitle = '';
// 				if(data.um_cert == 'N') {
// 					modalTitle = '본인인증이 해제되었습니다.';
// 					$('.member-cert_date-wrap').html('');
// 				} else if (data.um_cert_adult == 'N') {
// 					modalTitle = '성인인증이 해제되었습니다.';
// 					$('.member-cert_adult_date-wrap').html('');
// 				}
// 				$(this).showModalFlat(modalTitle, '해당 계정의 인증이 해제되어 인증 이전 상태로 복구되었습니다.', true, false, function() {
// 					location.reload();
// 				}, 'ok', 'cl-cmmodal cl-s-btn w560 cl-p130 cl-t80 cl-modal cl-close-btn');
// 			} else {
// 				alert('error');
// 			}
// 		}
// 	});
// }
/*************************************************************************************************************************************member-list page   END*/

var mngShowToast = function(icon,message,el,time) {
        if(window.ClToast && window.ClToast.enabled()) { return window.ClToast.show(message, icon === 'check' ? 'success' : 'warn', {duration: typeof time === 'undefined' ? 1800 : time}); }
	console.log('mngShowToast')
	if($('.mng-toast-wrap').length > 0 ) $('.mng-toast-wrap.remove').remove();
	if(typeof time == 'undefined') time = 800;
	var icon = "fa fa-"+icon,
		toast = '\
		<div class="mng-toast-wrap">\
			<div class="mng-toast">\
				<span class="mng-toast-icon"><i class="' + icon + '"></i></span>\
				<span class="mng-toast-message">' + message + ' </span>\
			</div>\
		</div>\
	';

	el.find('.mng-title, .mng-wrap').addClass('mng-toast-showing').animate({
		'opacity': 0.3,
		'pointer-events': 'none'
	}, { 
		duration: '.5s', 
		easing: 'easeInOutCubic'
	},50).delay(time).fadeIn(100, function() { 
		$(this).animate({
			'opacity': 1, 
			'pointer-events': 'auto'
		}, {
			duration: '.5s', 
			easing: 'easeInOutCubic'
		}, 100).removeClass('mng-toast-showing'); 
	});

	$(toast).appendTo(el).css({
		'opacity': 0,
		'margin-top': '-10px'
	}).animate({
		'opacity': 1,
		'margin-top': '0px'
	}, {
		duration: '.7s',
		easing: 'easeInOutCubic'
	},50).delay(time).fadeOut(100, function() { $(this).addClass('remove'); });

}

var howToApplyCert = function() {
	if ($('body').hasClass('cl-dashboard-redesign-page') && window.clKcpGuide) {
		window.clKcpGuide.open();
		return;
	}
	var mobile = (window.innerWidth<768) ? 'm.' : '',
	str = '\
			<div class="guide-top lang-'+LANG+'">\
				<h3 class="modal-title guidetitle">'+$.lang[LANG]['manager.cert.guide.title']+'</h3>\
				<div class="guide-menu">\
					<ul>';
					for (var i=0;i<3;i++) {
						var menuactive = (i==0) ? 'active' : '';
						str = str + '<li class="hand '+menuactive+'">';
						if(i==2) str = str + '<div class="line left"></div>';
						else if(i==1) {
							str = str +'\
								<div class="line left"></div>\
								<div class="line right"></div>\
							';	
						}
						str = str + '<p>'+$.lang[LANG]['manager.cert.guide.step.'+mobile+i]+'</p>';
						if(i==0) str = str + '<div class="line right"></div>';
						str = str + '</li>';
					};
		str +=	'\
					</ul>\
				</div>\
			</div>\
			<div class="guide-wrap">\
				<div class="step">\
					<div id="step1">\
						<h3>'+$.lang[LANG]['manager.cert.guide.step.1.title']+'</h3>\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.1.sub.title.1']+'</h4>\
						<p>'+$.lang[LANG]['manager.cert.guide.step.1.sub.1']+'</p>\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.1.sub.title.2']+'</h4>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_01_'+LANG+'.jpg">\
			';
			if(LANG == 'ko') {
				str +=	'\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.1.sub.title.3']+'</h4>\
						<p>'+$.lang[LANG]['manager.cert.guide.step.1.sub.3']+'</p>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_02_'+LANG+'.jpg">\
				';	
			}
			str +=	'\
					</div>\
					<hr class="line">\
					<div id="step2">\
						<h3>'+$.lang[LANG]['manager.cert.guide.step.2.title']+'</h3>\
						<div class="step2-step text-left"><span>STEP 01.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.1']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_03_'+LANG+'.jpg">\
						<div class="step2-step text-left"><span>STEP 02.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.2']+'</div>\
						<div class="step2-step text-left"><span>STEP 03.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.3']+'</div>\
				';
			if(LANG == 'ko') {
				str +=	'\
					 	<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_04_'+LANG+'.jpg">';
			} else {
				str +=	'\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_05_'+LANG+'.jpg">\
				';
			}
			str +=	'\
					 	<div class="step2-step text-left">\
					 		<span>STEP 04.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.4']+'\
					 	';
			if(LANG != 'ko') {
				str +=	'<p>'+$.lang[LANG]['manager.cert.guide.step.1.sub.3']+'</p>\
				';	
			}
			str += '\
					 	</div>';
			if(LANG == 'ko') {
				str += '\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_05_'+LANG+'.jpg">';
			}
			str += '\
					 	<div class="step2-step text-left"><span>STEP 05.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.5']+'</div>\
					 	<div class="step2-step text-left">\
					 		<span>STEP 06.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.6']+'\
					 		<p>'+$.lang[LANG]['manager.cert.guide.step.2.txt.6.sub']+'</p>\
					 	</div>\
					 	<div class="step2-step text-left"><span>STEP 07.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.7']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_06_'+LANG+'.jpg">\
						<div class="step2-step text-left"><span>STEP 08.</span>'+$.lang[LANG]['manager.cert.guide.step.2.txt.8']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_07_'+LANG+'.jpg">\
					</div>\
					<hr class="line">\
					<div id="step3">\
						<h3>'+$.lang[LANG]['manager.cert.guide.step.3.title']+'</h3>\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.3.sub.title.1']+'</h4>\
						<p>'+$.lang[LANG]['manager.cert.guide.step.3.txt.1-1']+'</p>\
						<div class="step3-step text-left"><span>STEP 01.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.1-2']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_08_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 02.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.1-3']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_09_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 03.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.1-4']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_10_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 04.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.1-5']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_11_'+LANG+'.jpg">\
						\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.3.sub.title.2']+'</h4>\
						<p>'+$.lang[LANG]['manager.cert.guide.step.3.txt.2-1']+'</p>\
						<div class="step3-step text-left"><span>STEP 01.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.2-2']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_12_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 02.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.2-3']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_13_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 03.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.2-4']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_14_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 04.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.2-5']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_15_'+LANG+'.jpg">\
						\
						<h4 class="text-left">'+$.lang[LANG]['manager.cert.guide.step.3.sub.title.3']+'</h4>\
						<p>'+$.lang[LANG]['manager.cert.guide.step.3.txt.3-1']+'</p>\
						<div class="step3-step text-left"><span>STEP 01.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.3-2']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_16_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 02.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.3-3']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_17_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 03.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.3-4']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_18_'+LANG+'.jpg">\
						<div class="step3-step text-left"><span>STEP 04.</span>'+$.lang[LANG]['manager.cert.guide.step.3.txt.3-5']+'</div>\
						<img class="img-responsive" src="//storage.googleapis.com/i.addblock.net/member/cert_guide/'+LANG+'/verification_guide_19_'+LANG+'.jpg">\
					</div>\
				</div>\
				<div class="modal-footer guideClose">\
					<button type="button" class="btn btn-default btn-sm close-button-dialog clostbtnfalse" data-dismiss="modal">'+$.lang[LANG]['config.close']+'</button>\
				</div>\
			</div>\
			';

	var certApplyGuideModal = $(this).showModalFlat('',str,true,false,'','close','','guidePopup cl-cmmodal cl-s-btn cover w700 cert-guide-modal', false ,'',function() {
		$(window).resize(function () {
			var mobile = (window.innerWidth<768) ? 'm.' : '';

			$('.cert-guide-modal .guide-menu li').each(function(i) {
				$(this).find('p').html($.lang[LANG]['manager.cert.guide.step.'+mobile+i]);
			});
		});
		$.guidePopup.scrollevent();
	});
	certApplyGuideModal.addClass('cl-source-social-guide-modal cl-source-cert-guide-modal');
	certApplyGuideModal.closest('.flat-modal').addClass('cl-source-social-guide-root cl-source-cert-guide-root');
}
