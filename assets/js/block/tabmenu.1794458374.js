(function(window, document) {
    'use strict';

    var defaultPresetId = 'tabmenu-01';
    var presetRootKeys = [
        '--tabmenu-btn-fname',
        '--tabmenu-btn-fsize',
        '--tabmenu-btn-fweight',
        '--tabmenu-btn-letterspacing',
        '--tabmenu-btn-lineheight',
        '--tabmenu-btn-color',
        '--tabmenu-btn-color-active',
        '--tabmenu-line-color',
        '--tabmenu-line-color-active',
        '--tabmenu-object-color',
        '--tabmenu-list-bgcolor',
        '--tabmenu-list-style-full',
        '--tabmenu-list-blur',
        '--tabmenu-btn-bgcolor-active',
        '--tabmenu-block-bgcolor',
        '--tabmenu-block-bgimg',
        '--tabmenu-block-bgimg-layer-color',
        '--tabmenu-block-bgimg-size',
        '--tabmenu-block-bgimg-position',
        '--tabmenu-block-bgimg-repeat',
        '--block-layer-color',
        '--block-bg-blur',
        '--tabmenu-btn-col',
        '--tabmenu-btn-col-mobile',
        '--tabmenu-btn-gap-col',
        '--tabmenu-btn-gap-row',
        '--tabmenu-list-width',
        '--tabmenu-list-align',
        '--tabmenu-btn-minh',
        '--tabmenu-list-margin-top',
        '--tabmenu-padding-top',
        '--tabmenu-padding-bottom'
    ];
    /*
     * 탭메뉴 디자인은 이 목록에서만 추가/수정/삭제한다.
     * 디자인 고유 장식 CSS만 tabmenu.css의 동일한 data-tabmenu-design 섹션에 둔다.
     * button.columns: {pc, mobile}. 숫자 하나만 지정하면 PC/모바일에 공통 적용한다.
     * controls.lineColor: none | default | active | both
     * controls.objectMinGap: 오브젝트 노출에 필요한 탭 상단 최소 간격(px)
     * content.styles: content.preview의 직계 div 순서대로 적용할 {className, css} 편집기 텍스트 스타일
     */
    var presetDefinitions = [
        {
            id: 'tabmenu-01',
            name: '01',
            button: {sizing: 'auto', style: 'default'},
            controls: {lineColor: 'default'},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_001_ko.png',
                    previewItems: ['우리의 문화', '히스토리', '오시는길'],
                    content: {
                        preview: '<div>About Us</div><div>일상 속 모든 순간을 위해 뜨겁게 달립니다</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.5;color:#222428;text-align:left'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#222428;text-align:left'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_001_en.png',
                    previewItems: ['Our Culture', 'History', 'Directions'],
                    content: {
                        preview: '<div>About Us</div><div>We work passionately for every moment of everyday life.</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.5;color:#222428;text-align:left'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#222428;text-align:left'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-02',
            name: '02',
            button: {sizing: 'equal', style: 'table', columns: {pc: 4, mobile: 4}},
            controls: {lineColor: 'both'},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_002_ko.png',
                    previewItems: ['브랜드', '문화', '히스토리', 'Contact'],
                    content: {
                        preview: '<div>Our Story</div><div>우리가 걸어온 길과 앞으로 만들어갈 이야기</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.6;color:#fff;text-align:left'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#fff;text-align:left'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_002_en.png',
                    previewItems: ['Brand', 'Culture', 'History', 'Contact'],
                    content: {
                        preview: '<div>Our Story</div><div>The story of where we have been and where we are going.</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.6;color:#fff;text-align:left'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#fff;text-align:left'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-03',
            name: '03',
            button: {sizing: 'equal', style: 'table', columns: {pc: 3, mobile: 3}},
            controls: {buttonBackgroundActive: true, lineColor: 'none'},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_003_ko.png',
                    previewItems: ['숲을 걷다', '연혁', '오시는길'],
                    content: {
                        preview: '<div>Stay Close to Nature</div><hr class="fr-hr" style="width:15px;margin-top:10px;margin-bottom:10px;border-top:none;border-bottom:2px solid #fff" align="left"><div>자연의 소리에 귀 기울이고,<br>계절의 향기를 느끼며 하루를 천천히 채워갑니다.</div>',
                        styles: [
                        {className: 'fsize15', css: 'font-family:Dosis,sans-serif;font-weight:300;line-height:1.5;color:#fff;text-align:left'},
                        {className: 'fsize28', css: 'font-family:"Jeju Myeongjo","Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#fff;text-align:left'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_003_en.png',
                    previewItems: ['Walk in the Forest', 'History', 'Directions'],
                    content: {
                        preview: '<div>Stay Close to Nature</div><hr class="fr-hr" style="width:15px;margin-top:10px;margin-bottom:10px;border-top:none;border-bottom:2px solid #fff" align="left"><div>Listen to nature,<br>feel the scent of each season, and fill your days slowly.</div>',
                        styles: [
                        {className: 'fsize15', css: 'font-family:Dosis,sans-serif;font-weight:300;line-height:1.5;color:#fff;text-align:left'},
                        {className: 'fsize28', css: 'font-family:"Jeju Myeongjo","Noto Sans KR",sans-serif;font-weight:400;line-height:1.5;color:#fff;text-align:left'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-04',
            name: '04',
            button: {sizing: 'equal', style: 'table', columns: {pc: 4, mobile: 4}},
            controls: {lineColor: 'active'},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_004_ko.png',
                    previewItems: ['TRENDING', 'FAMILY', 'ROMANTIC', 'CASUAL'],
                    content: {
                        preview: '<div>Explore unforgettable dining experiences,<br>curated for every craving, every mood, and every occasion.</div><div>Taste Journey</div>',
                        styles: [
                        {className: 'fsize16', css: 'font-family:Belleza,Georgia,serif;font-weight:400;line-height:1.45;color:#f1dbae;text-align:center'},
                        {className: 'fsize80', css: 'font-family:Belleza,Georgia,serif;font-weight:400;line-height:1.1;color:#f1dbae;text-align:center'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_004_en.png',
                    previewItems: ['TRENDING', 'FAMILY', 'ROMANTIC', 'CASUAL'],
                    content: {
                        preview: '<div>Explore unforgettable dining experiences,<br>curated for every craving, every mood, and every occasion.</div><div>Taste Journey</div>',
                        styles: [
                        {className: 'fsize16', css: 'font-family:Belleza,Georgia,serif;font-weight:400;line-height:1.45;color:#f1dbae;text-align:center'},
                        {className: 'fsize80', css: 'font-family:Belleza,Georgia,serif;font-weight:400;line-height:1.1;color:#f1dbae;text-align:center'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-05',
            name: '05',
            button: {sizing: 'equal', style: 'table', columns: {pc: 3, mobile: 3}},
            controls: {lineColor: 'both'},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_005_ko.png',
                    previewItems: ['플랫폼', '디바이스', '확장'],
                    content: {
                        preview: '<div>Our Work</div><div>해외사업</div>',
                        styles: [
                        {className: 'fsize20', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.5;color:#61d92f;text-align:center'},
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.2;color:#fff;text-align:center'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_005_en.png',
                    previewItems: ['Platform', 'Devices', 'Expansion'],
                    content: {
                        preview: '<div>Our Work</div><div>Global Business</div>',
                        styles: [
                        {className: 'fsize20', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.5;color:#61d92f;text-align:center'},
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.2;color:#fff;text-align:center'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-06',
            name: '06',
            button: {sizing: 'equal', style: 'table', columns: {pc: 3, mobile: 3}},
            controls: {buttonBackgroundActive: true, lineColor: 'none', objectColor: true, objectMinGap: 120},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_006_ko.png',
                    previewItems: ['비전', '연혁', '오시는길'],
                    content: {
                        preview: '<div>기업소개</div><div><br>지속가능한 내일을 위한 우리의 도전은 멈추지 않습니다.</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.35;color:#fff;text-align:center'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1;color:#fff;text-align:center'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_006_en.png',
                    previewItems: ['Vision', 'History', 'Directions'],
                    content: {
                        preview: '<div>About Us</div><div><br>Our challenge for a sustainable tomorrow never stops.</div>',
                        styles: [
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.35;color:#fff;text-align:center'},
                        {className: 'fsize16', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:1;color:#fff;text-align:center'}
                        ]
                    }
                }
            }
        },
        {
            id: 'tabmenu-07',
            name: '07',
            button: {sizing: 'auto', style: 'default'},
            controls: {lineColor: 'active', objectColor: true, objectMinGap: 210},
            locales: {
                ko: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_007_ko.png',
                    previewItems: ['수출 지원', '수입 지원', '물류 서비스', '무역 컨설팅'],
                    content: {
                        preview: '<div>OUR SOLUTIONS<br></div><div>글로벌 서비스</div>',
                        styles: [
                        {className: 'fsize13', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:2.3;letter-spacing:.2em;color:rgba(255,255,255,.5);text-align:center'},
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.2;color:#fff;text-align:center'}
                        ]
                    }
                },
                en: {
                    thumbnail: '//storage.googleapis.com/i.addblock.net/template/tabmenu_007_en.png',
                    previewItems: ['Export Support', 'Import Support', 'Logistics Services', 'Trade Consulting'],
                    content: {
                        preview: '<div>OUR SOLUTIONS<br></div><div>Global Services</div>',
                        styles: [
                        {className: 'fsize13', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:400;line-height:2.3;letter-spacing:.2em;color:rgba(255,255,255,.5);text-align:center'},
                        {className: 'fsize60', css: 'font-family:Pretendard,"Noto Sans KR",sans-serif;font-weight:700;line-height:1.2;color:#fff;text-align:center'}
                        ]
                    }
                }
            }
        }
    ];

    var presets = [];
    var presetMap = {};

    var getPreset = function(presetId) {
        var id = presetId || defaultPresetId;

        return presetMap[id] || presetMap[defaultPresetId] || presets[0];
    };
    var editorTextStyleProperties = [
        'font-family',
        'font-size',
        'font-weight',
        'font-style',
        'line-height',
        'letter-spacing',
        'color',
        'background-color',
        'text-align',
        'text-decoration',
        'word-break'
    ];

    var keepEditorTextStyles = function(element) {
        var savedStyles = [];

        for (var i = 0; i < editorTextStyleProperties.length; i++) {
            var property = editorTextStyleProperties[i];
            var value = element.style.getPropertyValue(property);
            if (!value) continue;

            savedStyles.push({
                property: property,
                value: value,
                priority: element.style.getPropertyPriority(property)
            });
        }

        element.removeAttribute('style');
        for (var styleIndex = 0; styleIndex < savedStyles.length; styleIndex++) {
            var styleValue = savedStyles[styleIndex];
            element.style.setProperty(styleValue.property, styleValue.value, styleValue.priority);
        }
        if (!element.style.cssText) element.removeAttribute('style');
    };

    var applySampleTextStyles = function(content, presetId) {
        var wrapper = document.createElement('div');
        var preset = getPreset(presetId);
        var styles = preset && preset.content ? preset.content.styles : null;
        wrapper.innerHTML = content || '';

        if (!Array.isArray(styles)) return wrapper.innerHTML;
        var styleIndex = 0;
        for (var i = 0; i < wrapper.children.length && styleIndex < styles.length; i++) {
            if (wrapper.children[i].tagName.toLowerCase() != 'div') continue;
            if (styles[styleIndex]) {
                wrapper.children[i].className = styles[styleIndex].className || '';
                wrapper.children[i].style.cssText = styles[styleIndex].css || '';
            }
            styleIndex++;
        }

        return wrapper.innerHTML;
    };

    var normalizeSampleContent = function(content) {
        var wrapper = document.createElement('div');
        wrapper.innerHTML = content || '';

        var samples = wrapper.querySelectorAll('.tabmenu-sample-title, .tabmenu-sample-description, [data-tabmenu-sample-role]');
        for (var i = 0; i < samples.length; i++) {
            var sample = samples[i];
            keepEditorTextStyles(sample);
            sample.removeAttribute('data-tabmenu-sample-role');
            sample.classList.remove('tabmenu-sample-title', 'tabmenu-sample-description');
            if (!sample.className) sample.removeAttribute('class');
        }

        return wrapper.innerHTML;
    };

    var registerPreset = function(definition) {
        if (!definition || !definition.id) return null;

        var id = String(definition.id);
        var existing = presetMap[id];
        var existingIndex = existing ? presets.indexOf(existing) : -1;
        var listIndex = existingIndex > -1 ? existingIndex : presets.length;
        var button = definition.button || {};
        var locale = LANG == 'en' ? 'en' : 'ko';
        var localized = definition.locales && (definition.locales[locale] || definition.locales.ko)
            ? (definition.locales[locale] || definition.locales.ko)
            : {};
        var content = localized.content || {};
        var controls = definition.controls || {};
        var buttonColumns = button.columns && typeof button.columns == 'object'
            ? button.columns
            : {pc: button.columns, mobile: button.columnsMobile || button.columns};
        var buttonColumnsPcValue = parseInt(buttonColumns.pc, 10);
        var buttonColumnsMobileValue = parseInt(buttonColumns.mobile, 10);
        var buttonColumnsPc = isNaN(buttonColumnsPcValue) ? null : Math.min(6, Math.max(1, buttonColumnsPcValue));
        var buttonColumnsMobile = isNaN(buttonColumnsMobileValue)
            ? buttonColumnsPc
            : Math.min(6, Math.max(1, buttonColumnsMobileValue));
        var presetName = definition.name || ('0' + (listIndex + 1)).slice(-2);
        var localizedItems = localized.previewItems || [];
        var localizedPreview = content.preview || '';
        var localizedStyles = content.styles || [];
        if (/^\d+$/.test(presetName)) {
            presetName = $.lang[LANG]['editor.tabmenu.design.style'] + ' ' + presetName;
        }
        var preset = {
            id: id,
            name: presetName,
            thumbnail: localized.thumbnail || '',
            previewItems: Array.isArray(localizedItems) ? localizedItems.slice() : [],
            button: {
                sizing: button.sizing == 'equal' ? 'equal' : 'auto',
                style: button.style == 'table' ? 'table' : 'default',
                columns: {
                    pc: buttonColumnsPc,
                    mobile: buttonColumnsMobile
                }
            },
            controls: {
                buttonBackgroundActive: controls.buttonBackgroundActive === true,
                lineColor: controls.lineColor || 'none',
                objectColor: controls.objectColor === true,
                objectMinGap: Math.min(300, Math.max(0, parseInt(controls.objectMinGap, 10) || 0))
            },
            content: {
                preview: localizedPreview,
                styles: Array.isArray(localizedStyles) ? localizedStyles.slice() : []
            },
            contentWrap: !definition.layout || definition.layout.contentWrap !== false
        };

        /* 렌더링과 설정 컨트롤에서 사용하는 디자인 파생 속성 */
        preset.buttonSizing = preset.button.sizing;
        preset.buttonStyle = preset.button.style;
        preset.buttonColumns = preset.button.columns.pc;
        preset.buttonColumnsMobile = preset.button.columns.mobile;

        if (existingIndex > -1) presets[existingIndex] = preset;
        else presets.push(preset);
        presetMap[id] = preset;
        preset.previewContent = applySampleTextStyles(preset.content.preview, id);

        return preset;
    };

    var removePreset = function(presetId) {
        var id = String(presetId || '');
        var preset = presetMap[id];
        if (!preset || id == defaultPresetId) return false;

        var index = presets.indexOf(preset);
        if (index > -1) presets.splice(index, 1);
        delete presetMap[id];
        return true;
    };

    for (var presetIndex = 0; presetIndex < presetDefinitions.length; presetIndex++) {
        registerPreset(presetDefinitions[presetIndex]);
    }

    var getPresetButtonColumns = function(preset, device) {
        if (!preset || preset.buttonSizing != 'equal') return null;

        var presetColumns = device == 'mobile' ? preset.buttonColumnsMobile : preset.buttonColumns;
        if (!presetColumns) return null;

        return presetColumns;
    };

    var escapeHtml = function(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };

    var safeToken = function(value, fallback) {
        var token = String(value == null ? '' : value)
            .replace(/[^a-zA-Z0-9_-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');

        return token || fallback;
    };

    var getCurrentItem = function(items, currentMenuUid) {
        var i;

        for (i = 0; i < items.length; i++) {
            if (String(items[i].menuUid) == String(currentMenuUid)) return items[i];
        }

        return items.length ? items[0] : null;
    };

    var applyMissingPresetOptions = function(root) {
        if (!root || !root.getAttribute) return null;

        var preset = getPreset(root.getAttribute('data-tabmenu-design') || defaultPresetId);

        if (!root.getAttribute('data-tabmenu-design')) root.setAttribute('data-tabmenu-design', preset.id);
        if (root.getAttribute('data-tabmenu-mode') != 'section') root.setAttribute('data-tabmenu-mode', 'page');
        if (!root.getAttribute('data-btn-sizing')) root.setAttribute('data-btn-sizing', preset.buttonSizing);
        if (!root.getAttribute('data-btn-style')) root.setAttribute('data-btn-style', preset.buttonStyle);
        root.removeAttribute('data-theme');
        // Preset defaults must not shadow saved layout CSS with inline overrides.
        ['pc', 'mobile'].forEach(function(device) {
            var columns = getPresetButtonColumns(preset, device);
            var key = device === 'mobile' ? '--tabmenu-btn-col-mobile-default' : '--tabmenu-btn-col-default';
            if (columns && root.style.getPropertyValue(key) !== String(columns)) {
                root.style.setProperty(key, columns);
            }
        });
        if (!root.hasAttribute('data-content-wrap')) {
            root.setAttribute('data-content-wrap', preset.contentWrap !== false ? 'true' : 'false');
        }

        var container = root.querySelector('.tabmenu-container');
        if (container) {
            container.classList.toggle('full-width', root.getAttribute('data-content-wrap') === 'false');
        }

        var box = root.querySelector('.tabmenu-box');
        if (box && root.getAttribute('data-tabmenu-content-custom') !== 'true' && !box.innerHTML.trim()) {
            box.innerHTML = preset.previewContent || '';
            box.setAttribute('data-tabmenu-sample', 'true');
        }

        return preset;
    };

    var render = function(options) {
        options = options || {};

        var preset = getPreset(options.designId);
        var sid = safeToken(options.sid, 'preview');
        var parentMenuUid = options.parentMenuUid || '';
        var items = Array.isArray(options.items) ? options.items : [];
        var currentItem = getCurrentItem(items, options.currentMenuUid);
        var currentMenuUid = currentItem ? currentItem.menuUid : '';
        var defaultMenuUid = options.defaultMenuUid || currentMenuUid;
        var tabMode = options.tabMode == 'section' ? 'section' : 'page';
        var commonContent = options.content || '';
        var editableAttr = options.editable
            ? ` data-edit="true" data-edit-context="tabmenu" data-menu-uid="${escapeHtml(parentMenuUid)}"`
            : '';
        var previewAttr = options.preview ? ' data-tabmenu-preview="true"' : '';
        var contentWrap = typeof options.contentWrap == 'boolean'
            ? options.contentWrap
            : preset.contentWrap !== false;
        var containerClass = 'tabmenu-container container' + (contentWrap ? '' : ' full-width');
        var buttonSizingValue = options.buttonSizing || preset.buttonSizing;
        var buttonStyleValue = options.buttonStyle || preset.buttonStyle;
        var buttonSizing = buttonSizingValue == 'auto' ? 'auto' : 'equal';
        var buttonStyle = buttonStyleValue == 'table' ? 'table' : 'default';
        var buttonColumnsValue = options.buttonColumns != null
            ? options.buttonColumns
            : getPresetButtonColumns(preset);
        var buttonColumnsMobileValue = options.buttonColumnsMobile != null
            ? options.buttonColumnsMobile
            : getPresetButtonColumns(preset, 'mobile');
        var buttonColumns = parseInt(buttonColumnsValue, 10);
        var buttonColumnsMobile = parseInt(buttonColumnsMobileValue, 10);
        var buttonColumnStyles = [];
        if (!isNaN(buttonColumns)) {
            buttonColumns = Math.max(1, Math.min(6, buttonColumns));
            buttonColumnStyles.push(`${options.buttonColumns != null ? '--tabmenu-btn-col' : '--tabmenu-btn-col-default'}:${buttonColumns}`);
        }
        if (!isNaN(buttonColumnsMobile)) {
            buttonColumnsMobile = Math.max(1, Math.min(6, buttonColumnsMobile));
            buttonColumnStyles.push(`${options.buttonColumnsMobile != null ? '--tabmenu-btn-col-mobile' : '--tabmenu-btn-col-mobile-default'}:${buttonColumnsMobile}`);
        }
        var buttonColumnsStyle = buttonColumnStyles.length ? ` style="${buttonColumnStyles.join(';')}"` : '';

        var buttonsHtml = items.map(function(item, i) {
            var itemUid = String(item.menuUid == null ? '' : item.menuUid);
            var active = itemUid == String(currentMenuUid);
            var buttonId = 'tabmenu-btn-' + safeToken(itemUid, String(i + 1));

            return `
                <a id="${buttonId}"
                    class="tabmenu-btn${active ? ' active' : ''}"
                    href="${escapeHtml(item.url || '#')}"
                    ${active ? 'aria-current="page"' : ''}
                    data-menu-uid="${escapeHtml(itemUid)}">${escapeHtml(item.label || '')}</a>
            `;
        }).join('');

        var parentToken = safeToken(parentMenuUid, 'group');
        var contentHtml = `
            <div id="tabmenu-content-${parentToken}"
                class="tabmenu-panel active"
                data-parent-menu-uid="${escapeHtml(parentMenuUid)}"
                data-menu-uid="${escapeHtml(parentMenuUid)}">
                <div class="tabmenu-box"${editableAttr}>${commonContent}</div>
            </div>
        `;

        return `
            <section class="cl-tabmenu tabmenu-${sid}"
                data-parent-menu-uid="${escapeHtml(parentMenuUid)}"
                data-current-menu-uid="${escapeHtml(currentMenuUid)}"
                data-default-menu-uid="${escapeHtml(defaultMenuUid)}"
                data-tabmenu-mode="${tabMode}"
                data-tabmenu-design="${escapeHtml(preset.id)}"
                data-btn-sizing="${buttonSizing}"
                data-btn-style="${buttonStyle}"${buttonColumnsStyle}
                data-content-wrap="${contentWrap ? 'true' : 'false'}"${previewAttr}>
                <div class="${containerClass}">
                <div class="tabmenu-content-wrap">
                    <div class="tabmenu-content">
                        ${contentHtml}
                    </div>
                </div>
                <div class="tabmenu-list-wrap">
                    <div class="tabmenu-list" role="navigation" aria-label="${escapeHtml($.lang[LANG]['editor.tabmenu.submenu-label'])}">
                        ${buttonsHtml}
                    </div>
                </div>
                </div>
            </section>
        `;
    };
    var applyButtonLayout = function(root) {
        if (!root) return;

        applyMissingPresetOptions(root);

        var list = root.querySelector('.tabmenu-list');
        if (!list) {
            root.classList.add('tabmenu-ready');
            return;
        }

        var buttons = list.querySelectorAll('.tabmenu-btn');
        var rows = [];
        var i;

        for (i = 0; i < buttons.length; i++) {
            var top = Math.round(buttons[i].getBoundingClientRect().top);
            if (rows.indexOf(top) < 0) rows.push(top);
        }

        root.setAttribute('data-tabmenu-row-count', Math.max(1, rows.length));
        root.classList.add('tabmenu-ready');
    };

    var refresh = function(target, options) {
        options = options || {};
        var scope = target || document;
        var roots = [];
        var i;

        if (typeof scope == 'string') scope = document.querySelector(scope);
        if (!scope) return;

        if (scope.matches && scope.matches('.cl-tabmenu')) roots.push(scope);

        if (scope.querySelectorAll) {
            var descendants = scope.querySelectorAll('.cl-tabmenu');
            for (i = 0; i < descendants.length; i++) roots.push(descendants[i]);
        }

        for (i = 0; i < roots.length; i++) {
            applyButtonLayout(roots[i]);
            if (!roots[i].hasAttribute('data-tabmenu-sticky-clone')) {
                if (roots[i].hasAttribute('data-bgmedia') && typeof window.CLBackgroundVideo != 'undefined') {
                    window.CLBackgroundVideo.render(roots[i]);
                } else if (typeof window.CLBackgroundVideo != 'undefined') {
                    window.CLBackgroundVideo.renderBlur(roots[i]);
                }
            }
            if (!options.skipParallax
                && !roots[i].hasAttribute('data-tabmenu-sticky-clone')
                && typeof window.setBlockParallax == 'function') window.setBlockParallax(roots[i]);
        }

        scheduleStickyRefresh();
    };

    var stickyState = {
        frame: 0,
        timer: 0,
        backgroundTimer: 0,
        groups: [],
        bound: false,
        resizeObserver: null,
        observedBody: null,
        activePages: {},
        sectionActivePages: {},
        sectionActiveUntil: {},
        sectionActiveReleased: {},
        preservedRoot: null,
        preservedUnit: null,
        preservedStyles: [],
        preservedParentUid: ''
    };

    var getRuntimeValue = function(name) {
        if (typeof window[name] != 'undefined') return window[name];
        if (window.property && typeof window.property[name] != 'undefined') return window.property[name];
        return '';
    };

    var isOnepage = function() {
        var value = getRuntimeValue('ONE');
        return value == 1 || value === true;
    };

    var hasDetailView = function() {
        var value = getRuntimeValue('VIEW');
        return value !== '' && value !== null && typeof value != 'undefined';
    };

    var getTabMode = function(root) {
        return root && root.getAttribute('data-tabmenu-mode') == 'section' ? 'section' : 'page';
    };

    var getDocumentTop = function(element) {
        var top = 0;
        var current = element;

        while (current) {
            top += current.offsetTop || 0;
            current = current.offsetParent;
        }

        return top;
    };

    var getDirectDsgnUnit = function(element, dsgnBody) {
        var current = element;
        while (current && current.parentElement && current.parentElement !== dsgnBody) {
            current = current.parentElement;
        }
        return current || element;
    };

    var getButtonPage = function(button) {
        var page = button.getAttribute('data-page') || '';
        if (page) return page;

        var href = button.getAttribute('href') || '';
        if (!href || href == '#') return '';

        if (href.indexOf('#') > -1) page = href.split('#').pop();
        else {
            href = href.split('?')[0].replace(/\/$/, '');
            page = href.split('/').pop();
        }

        try { page = decodeURIComponent(page); } catch (e) {}
        return page;
    };

    var normalizeSectionDetailLink = function(target) {
        var anchor = target && target.closest ? target.closest('.gallery-item a[href]') : null;
        if (!anchor) return false;
        if (anchor.hasAttribute('data-gallery')
            || anchor.hasAttribute('data-user-link')
            || anchor.hasAttribute('attr-bookmark')
            || anchor.hasAttribute('attr-link')
            || anchor.hasAttribute('attr-flink')
        ) return false;

        var block = anchor.closest('.element[data-tabmenu-page]');
        if (!block) return false;

        var page = block.getAttribute('data-tabmenu-page') || '';
        var href = anchor.getAttribute('href') || '';
        if (!page || href.indexOf('/view/') < 0) return false;

        var replaced = href.replace(/(^|\/)([^\/?#]+)(\/view\/[^\/?#]+)/, function(match, prefix, currentPage, suffix) {
            return prefix + page + suffix;
        });
        if (replaced == href) return false;

        anchor.setAttribute('href', replaced);
        anchor.setAttribute('data-tabmenu-detail-page', page);
        return true;
    };

    var setGroupActivePage = function(group, page) {
        if (!group || !page) return;

        var roots = group.roots.concat(group.cloneRoot ? [group.cloneRoot] : []);
        for (var rootIndex = 0; rootIndex < roots.length; rootIndex++) {
            var root = roots[rootIndex];
            var buttons = root.querySelectorAll('.tabmenu-btn');
            var activeUid = '';

            for (var buttonIndex = 0; buttonIndex < buttons.length; buttonIndex++) {
                var buttonPage = getButtonPage(buttons[buttonIndex]);
                var active = buttonPage == page;
                buttons[buttonIndex].classList.toggle('active', active);
                if (active) {
                    buttons[buttonIndex].setAttribute('aria-current', 'page');
                    activeUid = buttons[buttonIndex].getAttribute('data-menu-uid') || '';
                } else {
                    buttons[buttonIndex].removeAttribute('aria-current');
                }
            }

            if (activeUid) root.setAttribute('data-current-menu-uid', activeUid);
        }
    };

    var getGroupCurrentPage = function(group) {
        if (!group || !group.sourceRoot) return '';

        var currentUid = group.sourceRoot.getAttribute('data-current-menu-uid') || '';
        var currentButton = currentUid
            ? group.sourceRoot.querySelector('.tabmenu-btn[data-menu-uid="' + currentUid.replace(/"/g, '\\"') + '"]')
            : null;

        if (!currentButton) currentButton = group.sourceRoot.querySelector('.tabmenu-btn.active');
        return currentButton ? getButtonPage(currentButton) : '';
    };

    var restoreStickySources = function() {
        window.clearTimeout(stickyState.backgroundTimer);
        stickyState.backgroundTimer = 0;

        var rails = document.querySelectorAll('.tabmenu-sticky-rail');
        for (var railIndex = 0; railIndex < rails.length; railIndex++) rails[railIndex].remove();

        if (document.body) {
            document.body.classList.remove('tabmenu-sticky-pinned');
            document.body.style.removeProperty('--tabmenu-config-control-offset');
        }

        var placeholders = document.querySelectorAll('.tabmenu-sticky-placeholder');
        for (var placeholderIndex = 0; placeholderIndex < placeholders.length; placeholderIndex++) {
            placeholders[placeholderIndex].classList.remove('tabmenu-sticky-placeholder');
        }

        var hiddenUnits = document.querySelectorAll('.tabmenu-onepage-duplicate-unit');
        for (var hiddenIndex = 0; hiddenIndex < hiddenUnits.length; hiddenIndex++) {
            hiddenUnits[hiddenIndex].classList.remove('tabmenu-onepage-duplicate-unit');
        }

        var hiddenPages = document.querySelectorAll('.tabmenu-onepage-page-hidden');
        for (var hiddenPageIndex = 0; hiddenPageIndex < hiddenPages.length; hiddenPageIndex++) {
            hiddenPages[hiddenPageIndex].classList.remove('tabmenu-onepage-page-hidden');
        }

        var storedPages = document.querySelectorAll('[data-tabmenu-sticky-pagename]');
        for (var pageIndex = 0; pageIndex < storedPages.length; pageIndex++) {
            storedPages[pageIndex].setAttribute('data-pagename', storedPages[pageIndex].getAttribute('data-tabmenu-sticky-pagename'));
            storedPages[pageIndex].removeAttribute('data-tabmenu-sticky-pagename');
        }

        stickyState.groups = [];
    };

    var getStickyTop = function() {
        var checkClnav = window.jQuery && jQuery.clnav && typeof jQuery.clnav.check == 'function' && jQuery.clnav.check();
        var isMobile = document.documentElement.getAttribute('data-bp') == 'mobile'
            || window.matchMedia('(max-width: 767px)').matches;
        var checkSidenav = document.body.getAttribute('data-clnav-layout') == 'sidenav'
            || (document.querySelector('header.cl-nav') && document.querySelector('header.cl-nav').getAttribute('data-layout') == 'sidenav');
        var selectors;
        var top = 0;

        if (checkClnav) {
            selectors = checkSidenav && !isMobile
                ? []
                : ['.cl-nav-section.main', '.cl-nav', '.clnav-topmobile', '.clnav-basemobile'];
        } else {
            selectors = ['.el-menu.fixed', '.el-menu.fixed-fheader', 'header.navbar.navbar-fheader', '.creatorlink-header'];
            if (isMobile) selectors.push('.el-menu .navbar-header');
        }

        for (var selectorIndex = 0; selectorIndex < selectors.length; selectorIndex++) {
            var elements = document.querySelectorAll(selectors[selectorIndex]);
            for (var elementIndex = 0; elementIndex < elements.length; elementIndex++) {
                var element = elements[elementIndex];
                var style = window.getComputedStyle(element);
                var rect = element.getBoundingClientRect();
                if (style.display == 'none' || style.visibility == 'hidden') continue;
                if (!rect.width && !rect.height) continue;
                top = Math.max(top, rect.bottom);
            }
        }

        if (checkSidenav && !isMobile) {
            var rootStyle = window.getComputedStyle(document.documentElement);
            top = Math.max(
                top,
                parseFloat(rootStyle.getPropertyValue('--dsgnbody-top')) || 0,
                parseFloat(rootStyle.getPropertyValue('--cleditor-h')) || 0
            );
        }

        return Math.max(0, top);
    };

    var findPageStart = function(dsgnBody, page) {
        var elements = dsgnBody.querySelectorAll('.element[data-pagename]');
        for (var i = 0; i < elements.length; i++) {
            if (elements[i].getAttribute('data-pagename') == page
                && !elements[i].closest('.tabmenu-onepage-duplicate-unit')
                && !elements[i].closest('.tabmenu-sticky-rail')) return elements[i];
        }
        return null;
    };

    var getOnepagePageUnits = function(dsgnBody, group, page) {
        if (!dsgnBody || !group || !page) return [];

        var directChildren = Array.prototype.slice.call(dsgnBody.children);
        var pageRootIndex = -1;
        var rootUnits = [];

        for (var rootIndex = 0; rootIndex < group.roots.length; rootIndex++) {
            var root = group.roots[rootIndex];
            var rootUnit = getDirectDsgnUnit(root, dsgnBody);
            var rootPage = group.rootPages[rootIndex] || '';

            rootUnits.push(rootUnit);
            if (rootPage == page) pageRootIndex = rootIndex;
        }

        if (pageRootIndex > -1) {
            var startIndex = directChildren.indexOf(rootUnits[pageRootIndex]) + 1;
            var endIndex = pageRootIndex + 1 < rootUnits.length
                ? directChildren.indexOf(rootUnits[pageRootIndex + 1])
                : directChildren.length;

            if (pageRootIndex + 1 >= rootUnits.length) {
                for (var boundaryIndex = startIndex; boundaryIndex < directChildren.length; boundaryIndex++) {
                    var boundaryUnit = directChildren[boundaryIndex];
                    var isFooterBoundary = boundaryUnit.matches('.el-footer, .el-footer_ctrl, .add-footer-information')
                        || boundaryUnit.querySelector('.el-footer, .el-footer_ctrl, .add-footer-information');
                    if (isFooterBoundary) {
                        endIndex = boundaryIndex;
                        break;
                    }

                    // 블럭 설정 컨트롤은 실제 블럭보다 먼저 별도 sibling으로 생성된다.
                    // 마지막 탭 페이지가 비어 있으면 다음 일반 페이지의 컨트롤까지
                    // 탭 페이지 unit으로 포함되어 숨김 처리될 수 있으므로, 연결된 다음
                    // 페이지 블럭을 먼저 확인해 그룹 경계에서 함께 제외한다.
                    if (boundaryUnit.matches('.config-element-section')) {
                        for (var nextIndex = boundaryIndex + 1; nextIndex < directChildren.length; nextIndex++) {
                            var nextUnit = directChildren[nextIndex];
                            if (nextUnit.matches('.config-element-section, .addElementButton')) continue;

                            var nextMarker = nextUnit.matches('[data-pagename]')
                                ? nextUnit
                                : nextUnit.querySelector('[data-pagename]');
                            var nextPage = nextMarker ? nextMarker.getAttribute('data-pagename') || '' : '';

                            if (nextPage && group.pages.indexOf(nextPage) < 0) endIndex = boundaryIndex;
                            break;
                        }
                        if (endIndex == boundaryIndex) break;
                    }

                    var marker = boundaryUnit.matches('[data-pagename]')
                        ? boundaryUnit
                        : boundaryUnit.querySelector('[data-pagename]');
                    var markerPage = marker ? marker.getAttribute('data-pagename') || '' : '';
                    if (markerPage && group.pages.indexOf(markerPage) < 0) {
                        endIndex = boundaryIndex;
                        break;
                    }
                }
            }

            if (startIndex > 0 && endIndex >= startIndex) return directChildren.slice(startIndex, endIndex);
        }

        var pageClass = 'link-to-' + page.replace(/ /g, '-');
        var units = [];

        for (var childIndex = 0; childIndex < directChildren.length; childIndex++) {
            var unit = directChildren[childIndex];
            if (unit.querySelector('.cl-tabmenu[data-parent-menu-uid="' + group.parentUid.replace(/"/g, '\\"') + '"]')) continue;
            if (unit.matches('.cl-tabmenu[data-parent-menu-uid="' + group.parentUid.replace(/"/g, '\\"') + '"]')) continue;

            var candidates = [unit];
            var descendants = unit.querySelectorAll('[data-pagename], .element, .elem, .addEL-wrap');
            for (var descendantIndex = 0; descendantIndex < descendants.length; descendantIndex++) {
                candidates.push(descendants[descendantIndex]);
            }

            var matchesPage = false;
            for (var candidateIndex = 0; candidateIndex < candidates.length; candidateIndex++) {
                var candidate = candidates[candidateIndex];
                if (candidate.getAttribute('data-pagename') == page || candidate.classList.contains(pageClass)) {
                    matchesPage = true;
                    break;
                }
            }
            if (matchesPage) units.push(unit);
        }

        return units;
    };

    var getPageModeInitialPage = function(group) {
        var savedPage = stickyState.activePages[group.parentUid] || '';
        if (savedPage && group.pages.indexOf(savedPage) > -1) return savedPage;

        var defaultUid = group.sourceRoot.getAttribute('data-default-menu-uid') || '';
        var defaultButton = defaultUid
            ? group.sourceRoot.querySelector('.tabmenu-btn[data-menu-uid="' + defaultUid.replace(/"/g, '\\"') + '"]')
            : null;
        var defaultPage = defaultButton ? getButtonPage(defaultButton) : '';
        return defaultPage || group.pages[0] || '';
    };

    var setOnepagePageModeActive = function(group, page) {
        if (!group || group.tabMode != 'page' || !group.onepage || group.pages.indexOf(page) < 0) return false;

        stickyState.activePages[group.parentUid] = page;
        setGroupActivePage(group, page);
        var visibilityChanged = false;

        for (var pageIndex = 0; pageIndex < group.pages.length; pageIndex++) {
            var groupPage = group.pages[pageIndex];
            var pageUnits = getOnepagePageUnits(group.dsgnBody, group, groupPage);
            for (var unitIndex = 0; unitIndex < pageUnits.length; unitIndex++) {
                var hidden = groupPage != page;
                if (pageUnits[unitIndex].classList.contains('tabmenu-onepage-page-hidden') != hidden) {
                    visibilityChanged = true;
                }
                pageUnits[unitIndex].classList.toggle('tabmenu-onepage-page-hidden', hidden);
            }
        }

        if (visibilityChanged) {
            if (typeof window.refreshBlockAOSNow == 'function') window.refreshBlockAOSNow();
            else if (typeof window.scheduleBlockAOSRefresh == 'function') window.scheduleBlockAOSRefresh(0);
        }

        return true;
    };

    var activateOnepagePage = function(page, parentUid) {
        if (!isOnepage() || !page) return false;

        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            var group = stickyState.groups[groupIndex];
            if (group.tabMode != 'page' || !group.onepage) continue;
            if (parentUid && group.parentUid != parentUid) continue;
            if (setOnepagePageModeActive(group, page)) return true;
        }

        return false;
    };

    var getOnepageNavigationGroup = function(page, parentUid) {
        page = String(page || '');
        parentUid = String(parentUid || '');
        if (!isOnepage() || !page) return null;

        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            var group = stickyState.groups[groupIndex];
            if (!group.onepage || group.pages.indexOf(page) < 0) continue;
            if (parentUid && group.parentUid != parentUid) continue;
            return group;
        }

        return null;
    };

    var activateOnepageNavigationPage = function(page, parentUid) {
        var group = getOnepageNavigationGroup(page, parentUid);
        if (!group) return false;

        if (group.tabMode == 'page') return setOnepagePageModeActive(group, page);
        if (group.tabMode == 'section') return activateSectionPage(page, group.parentUid);
        return false;
    };

    var getOnepageNavigationTarget = function(page, parentUid) {
        var group = getOnepageNavigationGroup(page, parentUid);
        if (!group) return null;

        if (group.tabMode == 'page' || group.pages[0] == page) return group.sourceRoot;

        var pageIndex = group.pages.indexOf(page);
        return group.pageStarts[pageIndex] || findPageStart(group.dsgnBody, page) || group.sourceRoot;
    };

    var captureModeChangeAnchor = function(parentUid) {
        var dsgnBody = document.querySelector('.dsgn-body');
        if (!dsgnBody) return null;

        var stickyTop = getStickyTop();
        var candidates = dsgnBody.querySelectorAll('.element[data-pagename], .cl-tabmenu[data-parent-menu-uid]');
        var anchor = null;
        var distance = Infinity;

        for (var index = 0; index < candidates.length; index++) {
            var candidate = candidates[index];
            if (candidate.closest('.tabmenu-sticky-rail')
                || candidate.closest('.tabmenu-onepage-duplicate-unit')
                || candidate.closest('.tabmenu-onepage-page-hidden')) continue;

            var style = window.getComputedStyle(candidate);
            var rect = candidate.getBoundingClientRect();
            if (style.display == 'none' || style.visibility == 'hidden' || rect.bottom <= stickyTop) continue;

            var candidateDistance = Math.abs(rect.top - stickyTop);
            if (candidateDistance >= distance) continue;
            anchor = candidate;
            distance = candidateDistance;
        }

        if (!anchor) {
            anchor = dsgnBody.querySelector('.cl-tabmenu[data-parent-menu-uid="' + parentUid.replace(/"/g, '\\"') + '"]:not([data-tabmenu-sticky-clone])');
        }

        return anchor ? {element: anchor, top: anchor.getBoundingClientRect().top} : null;
    };

    var restoreModeChangeAnchor = function(anchor) {
        if (!anchor || !anchor.element || !anchor.element.isConnected) return;
        var style = window.getComputedStyle(anchor.element);
        if (style.display == 'none' || style.visibility == 'hidden') return;

        var delta = anchor.element.getBoundingClientRect().top - anchor.top;
        if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
    };

    var refreshModeChangeLayouts = function(anchor) {
        var dsgnBody = document.querySelector('.dsgn-body');
        if (!dsgnBody) return;

        var refreshLayout = function(finalRefresh) {
            if (typeof window.jQuery != 'undefined') {
                if (typeof window.setLayoutHeight == 'function') window.setLayoutHeight();

                window.jQuery(dsgnBody).find('.element[data-msny="true"]:visible').each(function() {
                    try {
                        var $block = window.jQuery(this);
                        var $loop = $block.find('[data-loop="true"]').first();
                        if (typeof window.reloadBlockMasonry == 'function') {
                            window.reloadBlockMasonry('refresh', $block);
                        }
                        if ($loop.data('masonry')) $loop.masonry('reloadItems').masonry('layout');
                    } catch (e) {}
                });
            }

            if (typeof window.scheduleBlockAOSRefresh == 'function') window.scheduleBlockAOSRefresh(0);
            if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh == 'function') window.ScrollTrigger.refresh();
            restoreModeChangeAnchor(anchor);
            if (typeof window.syncBlockParallaxToCurrentScroll == 'function') window.syncBlockParallaxToCurrentScroll();
            scheduleStickyRefresh(finalRefresh ? 0 : 60);
        };

        window.requestAnimationFrame(function() {
            refreshLayout(false);

            if (window.jQuery && typeof window.jQuery.fn.imagesLoaded == 'function') {
                window.jQuery(dsgnBody).imagesLoaded(function() {
                    refreshLayout(true);
                });
            } else {
                window.setTimeout(function() { refreshLayout(true); }, 250);
            }
        });
    };

    var setTabMode = function(parentUid, tabMode) {
        parentUid = String(parentUid || '');
        tabMode = tabMode == 'section' ? 'section' : 'page';
        if (!parentUid) return false;

        var anchor = captureModeChangeAnchor(parentUid);
        var activePage = '';
        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            if (stickyState.groups[groupIndex].parentUid != parentUid) continue;
            activePage = stickyState.sectionActivePages[parentUid]
                || stickyState.activePages[parentUid]
                || getGroupCurrentPage(stickyState.groups[groupIndex]);
            break;
        }

        var changed = false;
        var roots = document.querySelectorAll('.cl-tabmenu[data-parent-menu-uid]:not([data-tabmenu-sticky-clone])');
        for (var rootIndex = 0; rootIndex < roots.length; rootIndex++) {
            if (roots[rootIndex].getAttribute('data-parent-menu-uid') != parentUid) continue;
            roots[rootIndex].setAttribute('data-tabmenu-mode', tabMode);
            changed = true;
        }

        if (!changed) return false;
        if (tabMode == 'page' && activePage) stickyState.activePages[parentUid] = activePage;
        else delete stickyState.activePages[parentUid];
        delete stickyState.sectionActivePages[parentUid];
        delete stickyState.sectionActiveUntil[parentUid];
        delete stickyState.sectionActiveReleased[parentUid];

        buildStickyGroups();
        refreshModeChangeLayouts(anchor);
        return true;
    };

    var activateSectionPage = function(page, parentUid) {
        page = String(page || '');
        parentUid = String(parentUid || '');
        if (!page) return false;

        var matched = false;
        var activeChanged = false;
        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            var group = stickyState.groups[groupIndex];
            if (group.tabMode != 'section' || group.pages.indexOf(page) < 0) continue;
            if (parentUid && group.parentUid != parentUid) continue;
            if (stickyState.sectionActivePages[group.parentUid] != page) activeChanged = true;
            stickyState.sectionActivePages[group.parentUid] = page;
            stickyState.sectionActiveUntil[group.parentUid] = Date.now() + 1500;
            delete stickyState.sectionActiveReleased[group.parentUid];
            setGroupActivePage(group, page);
            matched = true;
        }

        if (!matched) {
            var roots = document.querySelectorAll('.cl-tabmenu[data-tabmenu-mode="section"][data-parent-menu-uid]:not([data-tabmenu-sticky-clone])');
            for (var rootIndex = 0; rootIndex < roots.length; rootIndex++) {
                var rootParentUid = roots[rootIndex].getAttribute('data-parent-menu-uid') || '';
                if (parentUid && rootParentUid != parentUid) continue;
                var button = roots[rootIndex].querySelector('.tabmenu-btn[data-page="' + page.replace(/"/g, '\\"') + '"]');
                if (!button) continue;
                if (stickyState.sectionActivePages[rootParentUid] != page) activeChanged = true;
                stickyState.sectionActivePages[rootParentUid] = page;
                stickyState.sectionActiveUntil[rootParentUid] = Date.now() + 1500;
                delete stickyState.sectionActiveReleased[rootParentUid];
                setGroupActivePage({roots: [roots[rootIndex]], cloneRoot: null}, page);
                matched = true;
            }
        }

        if (matched && activeChanged) {
            if (typeof window.refreshBlockAOSNow == 'function') window.refreshBlockAOSNow();
            else if (typeof window.scheduleBlockAOSRefresh == 'function') window.scheduleBlockAOSRefresh(0);
        }

        return matched;
    };

    var getGroupEnd = function(dsgnBody, group, railStart) {
        if (!group.onepage) {
            var footer = document.querySelector('.el-footer');
            return footer ? getDocumentTop(footer) : getDocumentTop(dsgnBody) + dsgnBody.scrollHeight;
        }

        var childPages = group.pages;
        var childMap = {};
        var lastStart = railStart;
        var markers = dsgnBody.querySelectorAll('.element[data-pagename]');
        var markerIndex;

        for (markerIndex = 0; markerIndex < childPages.length; markerIndex++) childMap[childPages[markerIndex]] = true;
        for (markerIndex = 0; markerIndex < group.pageStarts.length; markerIndex++) {
            if (group.pageStarts[markerIndex]) lastStart = Math.max(lastStart, getDocumentTop(group.pageStarts[markerIndex]));
        }

        for (markerIndex = 0; markerIndex < markers.length; markerIndex++) {
            var marker = markers[markerIndex];
            var markerTop = getDocumentTop(marker);
            var markerPage = marker.getAttribute('data-pagename') || '';
            if (markerTop > lastStart + 1 && !childMap[markerPage]) return markerTop;
        }

        var footer = document.querySelector('.el-footer');
        if (footer && getDocumentTop(footer) > lastStart) return getDocumentTop(footer);
        return getDocumentTop(dsgnBody) + dsgnBody.scrollHeight;
    };

    var createStickyBackground = function(sourceRoot, sourceList) {
        if (!sourceRoot || !sourceList) return null;

        var hasVisibleBackgroundColor = function(style) {
            var color = style ? String(style.backgroundColor || '').replace(/\s+/g, '') : '';
            return !!color
                && color != 'transparent'
                && !/,0(?:\.0+)?\)$/.test(color)
                && !/\/0(?:\.0+)?\)$/.test(color);
        };
        var visualSource = sourceRoot;
        var pseudoStyle = null;
        var forcedBackgroundImage = '';
        var videoLayer = sourceRoot.querySelector(':scope > [data-bgvideo-layer="true"]');
        if (videoLayer) {
            var poster = videoLayer.getAttribute('data-poster-thumb') || '';
            var videoMedia = videoLayer.querySelector('.cl-bg-video[data-poster-thumb]');
            if (!poster && videoMedia) poster = videoMedia.getAttribute('data-poster-thumb') || '';
            if (poster) {
                var posterUrl = String(poster).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                var sourceRootStyle = window.getComputedStyle(sourceRoot);
                var layerColor = sourceRootStyle.getPropertyValue('--block-layer-color').trim()
                    || sourceRootStyle.getPropertyValue('--tabmenu-block-bgimg-layer-color').trim()
                    || 'transparent';
                forcedBackgroundImage = 'linear-gradient(' + layerColor + ', ' + layerColor + '), url("' + posterUrl + '")';
                visualSource = videoLayer;
            }
        }
        var sourceChildren = sourceRoot.children || [];
        for (var childIndex = 0; !forcedBackgroundImage && childIndex < sourceChildren.length; childIndex++) {
            if (sourceChildren[childIndex].matches('.parallax-layer[data-media="background"][data-mode]')) {
                visualSource = sourceChildren[childIndex];
                break;
            }
        }

        var visualStyle = window.getComputedStyle(visualSource);
        if (!forcedBackgroundImage && (!visualStyle.backgroundImage || visualStyle.backgroundImage == 'none')) {
            visualSource = sourceRoot;
            visualStyle = window.getComputedStyle(visualSource);
        }
        if (!forcedBackgroundImage && (!visualStyle.backgroundImage || visualStyle.backgroundImage == 'none')) {
            var beforeStyle = window.getComputedStyle(sourceRoot, '::before');
            var afterStyle = window.getComputedStyle(sourceRoot, '::after');
            if ((beforeStyle.backgroundImage && beforeStyle.backgroundImage != 'none') || hasVisibleBackgroundColor(beforeStyle)) {
                pseudoStyle = beforeStyle;
            } else if ((afterStyle.backgroundImage && afterStyle.backgroundImage != 'none') || hasVisibleBackgroundColor(afterStyle)) {
                pseudoStyle = afterStyle;
            }
            if (pseudoStyle) visualStyle = pseudoStyle;
        }
        if (!forcedBackgroundImage && (!visualStyle.backgroundImage || visualStyle.backgroundImage == 'none')
            && !hasVisibleBackgroundColor(visualStyle)) return null;

        var canvasBackgroundImage = forcedBackgroundImage || visualStyle.backgroundImage;
        if (!forcedBackgroundImage && canvasBackgroundImage && canvasBackgroundImage != 'none') {
            var tabmenuRootStyle = window.getComputedStyle(sourceRoot);
            var tabmenuLayerColor = tabmenuRootStyle.getPropertyValue('--block-layer-color').trim()
                || tabmenuRootStyle.getPropertyValue('--tabmenu-block-bgimg-layer-color').trim()
                || 'transparent';
            if (tabmenuLayerColor != 'transparent') {
                canvasBackgroundImage = 'linear-gradient(' + tabmenuLayerColor + ', ' + tabmenuLayerColor + '), ' + canvasBackgroundImage;
            }
        }

        var rootRect = sourceRoot.getBoundingClientRect();
        var listRect = sourceList.getBoundingClientRect();
        var visualRect = visualSource.getBoundingClientRect();
        if (pseudoStyle) {
            var pseudoWidth = parseFloat(pseudoStyle.width) || rootRect.width;
            var pseudoHeight = parseFloat(pseudoStyle.height) || rootRect.height;
            var pseudoLeft = pseudoStyle.left != 'auto'
                ? parseFloat(pseudoStyle.left) || 0
                : rootRect.width - (parseFloat(pseudoStyle.right) || 0) - pseudoWidth;
            var pseudoTop = pseudoStyle.top != 'auto'
                ? parseFloat(pseudoStyle.top) || 0
                : rootRect.height - (parseFloat(pseudoStyle.bottom) || 0) - pseudoHeight;

            visualRect = {
                left: rootRect.left + pseudoLeft,
                top: rootRect.top + pseudoTop,
                width: pseudoWidth,
                height: pseudoHeight
            };
        }
        var rootStyle = window.getComputedStyle(sourceRoot);
        var clip = document.createElement('div');
        var canvas = document.createElement('div');

        clip.className = 'tabmenu-sticky-background';
        clip.setAttribute('aria-hidden', 'true');
        clip.style.backgroundColor = rootStyle.backgroundColor;
        canvas.className = 'tabmenu-sticky-background-canvas';
        canvas.style.left = (visualRect.left - rootRect.left) + 'px';
        canvas.style.top = (visualRect.top - listRect.top) + 'px';
        canvas.style.width = visualRect.width + 'px';
        canvas.style.height = visualRect.height + 'px';
        canvas.style.backgroundColor = visualStyle.backgroundColor;
        canvas.style.backgroundImage = canvasBackgroundImage;
        canvas.style.backgroundSize = visualStyle.backgroundSize;
        canvas.style.backgroundPosition = visualStyle.backgroundPosition;
        canvas.style.backgroundRepeat = visualStyle.backgroundRepeat;
        canvas.style.backgroundAttachment = visualStyle.backgroundAttachment;
        canvas.style.backgroundOrigin = visualStyle.backgroundOrigin;
        canvas.style.backgroundClip = visualStyle.backgroundClip;
        canvas.style.backgroundBlendMode = visualStyle.backgroundBlendMode;
        var blurValue = parseFloat(window.getComputedStyle(sourceRoot).getPropertyValue('--block-bg-blur')) || 0;
        if (blurValue > 0) canvas.style.filter = 'blur(' + blurValue + 'px)';

        clip.appendChild(canvas);
        return clip;
    };

    var refreshStickyBackground = function(group) {
        if (!group || !group.cloneRoot || !group.sourceRoot || !group.sourceList) return;

        var currentBackground = group.stickyBackground || null;
        var nextBackground = createStickyBackground(group.sourceRoot, group.sourceList);

        if (nextBackground) {
            group.cloneRoot.insertBefore(nextBackground, group.cloneRoot.firstChild);
        }
        if (currentBackground && currentBackground.parentNode) currentBackground.parentNode.removeChild(currentBackground);
        group.stickyBackground = nextBackground;
    };

    var scheduleStickyBackgroundRefresh = function(delay) {
        window.clearTimeout(stickyState.backgroundTimer);
        stickyState.backgroundTimer = window.setTimeout(function() {
            stickyState.backgroundTimer = 0;
            for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
                var group = stickyState.groups[groupIndex];
                if (group.stickyPinned) refreshStickyBackground(group);
            }
            requestStickyUpdate();
        }, typeof delay == 'number' ? delay : 0);
    };

    var createStickyClone = function(sourceRoot, sourceList, group) {
        var cloneRoot = sourceRoot.cloneNode(false);
        var sourceContainer = sourceRoot.querySelector('.tabmenu-container');
        var cloneContainer = sourceContainer ? sourceContainer.cloneNode(false) : document.createElement('div');
        var cloneList = sourceList.cloneNode(true);
        var classNames = Array.prototype.slice.call(cloneRoot.classList);

        for (var classIndex = 0; classIndex < classNames.length; classIndex++) {
            if (classNames[classIndex] == 'element'
                || classNames[classIndex] == 'tabmenu-auto-block'
                || classNames[classIndex] == 'aos-init'
                || classNames[classIndex] == 'aos-animate'
                || classNames[classIndex] == '_inview'
                || /^el_/.test(classNames[classIndex])
                || /^link-to-/.test(classNames[classIndex])) cloneRoot.classList.remove(classNames[classIndex]);
        }

        cloneRoot.classList.add('tabmenu-sticky-clone');
        cloneRoot.setAttribute('data-tabmenu-sticky-clone', 'true');
        cloneRoot.removeAttribute('id');
        cloneRoot.removeAttribute('data-parallax');
        cloneRoot.removeAttribute('data-parallax-effect');
        cloneRoot.removeAttribute('data-parallax-media');
        cloneRoot.removeAttribute('data-parallax-speed');
        cloneRoot.removeAttribute('data-pagename');
        cloneRoot.removeAttribute('data-aos');
        cloneRoot.removeAttribute('data-aos-delay');
        cloneRoot.removeAttribute('data-aos-duration');
        cloneRoot.removeAttribute('data-aos-easing');
        cloneRoot.removeAttribute('data-bgmedia');
        cloneRoot.removeAttribute('data-bgmedia-runtime-background-image');
        cloneRoot.removeAttribute('data-bgmedia-runtime-background-image-value');

        var cloneIds = cloneList.querySelectorAll('[id]');
        for (var idIndex = 0; idIndex < cloneIds.length; idIndex++) cloneIds[idIndex].removeAttribute('id');

        var buttons = cloneList.querySelectorAll('.tabmenu-btn');
        for (var buttonIndex = 0; buttonIndex < buttons.length; buttonIndex++) {
            if (group.pages[buttonIndex]) buttons[buttonIndex].setAttribute('data-page', group.pages[buttonIndex]);
        }

        cloneContainer.innerHTML = '';
        cloneContainer.appendChild(cloneList);
        var cloneBackground = createStickyBackground(sourceRoot, sourceList);
        if (cloneBackground) {
            cloneRoot.appendChild(cloneBackground);
            group.stickyBackground = cloneBackground;
        }
        cloneRoot.appendChild(cloneContainer);
        return cloneRoot;
    };

    var buildStickyGroups = function() {
        window.clearTimeout(stickyState.timer);
        restoreStickySources();

        var dsgnBody = document.querySelector('.dsgn-body');
        if (!dsgnBody || hasDetailView()) return;

        var roots = dsgnBody.querySelectorAll('.cl-tabmenu[data-parent-menu-uid]:not([data-tabmenu-preview]):not([data-tabmenu-sticky-clone])');
        var groupMap = {};
        var groupOrder = [];
        var onepage = isOnepage();
        var rootIndex;

        for (rootIndex = 0; rootIndex < roots.length; rootIndex++) {
            var parentUid = roots[rootIndex].getAttribute('data-parent-menu-uid') || '';
            if (!parentUid) continue;
            if (!groupMap[parentUid]) {
                groupMap[parentUid] = {
                    parentUid: parentUid,
                    roots: [],
                    rootPages: [],
                    pages: [],
                    pageStarts: [],
                    onepage: onepage,
                    tabMode: 'page',
                    dsgnBody: dsgnBody,
                    cloneRoot: null,
                    stickyBackground: null,
                    stickyPinned: false
                };
                groupOrder.push(groupMap[parentUid]);
            }
            groupMap[parentUid].roots.push(roots[rootIndex]);
        }

        for (var groupIndex = 0; groupIndex < groupOrder.length; groupIndex++) {
            var group = groupOrder[groupIndex];
            var sourceRoot = group.roots[0];
            var sourceList = sourceRoot.querySelector('.tabmenu-list-wrap');
            var sourceButtons = sourceRoot.querySelectorAll('.tabmenu-btn');
            if (!sourceList || sourceButtons.length < 2) continue;
            group.tabMode = getTabMode(sourceRoot);
            group.sourceRoot = sourceRoot;
            group.sourceList = sourceList;

            if (!onepage
                && group.tabMode == 'section'
                && !stickyState.sectionActivePages[group.parentUid]
                && !stickyState.sectionActiveReleased[group.parentUid]
            ) {
                stickyState.sectionActivePages[group.parentUid] = getGroupCurrentPage(group);
                stickyState.sectionActiveUntil[group.parentUid] = Date.now() + 1500;
            }

            for (rootIndex = 0; rootIndex < group.roots.length; rootIndex++) {
                group.roots[rootIndex].setAttribute('data-tabmenu-mode', group.tabMode);
            }

            var uidPageMap = {};
            for (rootIndex = 0; rootIndex < group.roots.length; rootIndex++) {
                var currentUid = group.roots[rootIndex].getAttribute('data-current-menu-uid') || '';
                var currentPage = group.roots[rootIndex].getAttribute('data-pagename') || '';
                group.rootPages[rootIndex] = currentPage;
                if (currentUid && currentPage) uidPageMap[currentUid] = currentPage;
            }

            for (var buttonIndex = 0; buttonIndex < sourceButtons.length; buttonIndex++) {
                var buttonUid = sourceButtons[buttonIndex].getAttribute('data-menu-uid') || '';
                var buttonPage = getButtonPage(sourceButtons[buttonIndex]) || uidPageMap[buttonUid] || '';
                if (!buttonPage && group.roots[buttonIndex]) buttonPage = group.roots[buttonIndex].getAttribute('data-pagename') || '';
                if (!buttonPage) continue;
                group.pages.push(buttonPage);
                for (rootIndex = 0; rootIndex < group.roots.length; rootIndex++) {
                    var matchingButton = group.roots[rootIndex].querySelector('.tabmenu-btn[data-menu-uid="' + buttonUid.replace(/"/g, '\\"') + '"]');
                    if (matchingButton) matchingButton.setAttribute('data-page', buttonPage);
                }
            }
            if (group.pages.length < 2) continue;

            if (onepage) {
                for (rootIndex = 1; rootIndex < group.roots.length; rootIndex++) {
                    var duplicateRoot = group.roots[rootIndex];
                    var duplicatePage = duplicateRoot.getAttribute('data-pagename');
                    if (duplicatePage) {
                        duplicateRoot.setAttribute('data-tabmenu-sticky-pagename', duplicatePage);
                        duplicateRoot.removeAttribute('data-pagename');
                    }
                    getDirectDsgnUnit(duplicateRoot, dsgnBody).classList.add('tabmenu-onepage-duplicate-unit');
                }
            }

            for (var pageIndex = 0; pageIndex < group.pages.length; pageIndex++) {
                group.pageStarts.push(findPageStart(dsgnBody, group.pages[pageIndex]));
            }

            if (onepage && group.tabMode == 'page') {
                setOnepagePageModeActive(group, getPageModeInitialPage(group));
                stickyState.groups.push(group);
                continue;
            }

            if (group.tabMode != 'section') continue;

            var rail = document.createElement('div');
            rail.className = 'tabmenu-sticky-rail';
            rail.setAttribute('data-parent-menu-uid', group.parentUid);
            var cloneRoot = createStickyClone(sourceRoot, sourceList, group);
            rail.appendChild(cloneRoot);
            document.body.appendChild(rail);
            group.cloneRoot = cloneRoot;
            group.rail = rail;
            var bodyRect = document.body.getBoundingClientRect();
            var dsgnRect = dsgnBody.getBoundingClientRect();
            var railStart = getDocumentTop(sourceList);
            var bodyTop = bodyRect.top + window.pageYOffset;
            var groupEnd = getGroupEnd(dsgnBody, group, railStart);
            group.end = groupEnd;
            rail.style.top = Math.max(0, railStart - bodyTop) + 'px';
            rail.style.left = (dsgnRect.left - bodyRect.left) + 'px';
            rail.style.width = dsgnRect.width + 'px';
            rail.style.height = Math.max(sourceList.offsetHeight, groupEnd - railStart) + 'px';

            applyButtonLayout(cloneRoot);
            stickyState.groups.push(group);
        }

        updateStickyGroups();
        bindStickyEvents(dsgnBody);
    };

    var updateStickyGroups = function() {
        stickyState.frame = 0;
        var stickyTop = getStickyTop();
        var configControlOffset = 0;

        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            var group = stickyState.groups[groupIndex];
            if (!group.rail || !group.cloneRoot) continue;
            group.rail.style.setProperty('--tabmenu-sticky-top', stickyTop + 'px');

            var cloneRect = group.cloneRoot.getBoundingClientRect();
            var railRect = group.rail.getBoundingClientRect();
            var cloneList = group.cloneRoot.querySelector('.tabmenu-list-wrap');
            var cloneHeight = cloneList ? cloneList.offsetHeight : group.cloneRoot.offsetHeight;
            var isStickyPinned = Math.abs(cloneRect.top - stickyTop) <= 2
                && railRect.bottom > stickyTop + cloneHeight;

            if (isStickyPinned && !group.stickyPinned) refreshStickyBackground(group);
            group.stickyPinned = isStickyPinned;
            group.cloneRoot.classList.toggle('tabmenu-sticky-active', isStickyPinned);
            if (isStickyPinned) configControlOffset = Math.max(configControlOffset, cloneHeight);

            var activePage = getGroupCurrentPage(group);

            var selectedPage = stickyState.sectionActivePages[group.parentUid] || '';
            if (selectedPage && group.pages.indexOf(selectedPage) > -1) {
                activePage = selectedPage;
            } else if (group.tabMode == 'section') {
                var threshold = stickyTop + group.cloneRoot.offsetHeight + 1;
                activePage = group.pages[0];
                for (var pageIndex = 0; pageIndex < group.pageStarts.length; pageIndex++) {
                    var pageStart = group.pageStarts[pageIndex];
                    if (pageStart && pageStart.getBoundingClientRect().top <= threshold) activePage = group.pages[pageIndex];
                }
            }

            if (activePage) setGroupActivePage(group, activePage);
        }

        if (document.body) {
            document.body.classList.toggle('tabmenu-sticky-pinned', configControlOffset > 0);
            document.body.style.setProperty('--tabmenu-config-control-offset', configControlOffset + 'px');
        }
    };

    var requestStickyUpdate = function() {
        if (stickyState.frame) return;
        stickyState.frame = window.requestAnimationFrame(updateStickyGroups);
    };

    var getPageScrollOffset = function(target) {
        if (!target) return 0;

        for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
            var group = stickyState.groups[groupIndex];
            if (!group.cloneRoot || target === group.sourceRoot) continue;
            for (var pageIndex = 0; pageIndex < group.pageStarts.length; pageIndex++) {
                if (group.pageStarts[pageIndex] === target) return group.cloneRoot.offsetHeight || 0;
            }
        }
        return 0;
    };

    var bindStickyEvents = function(dsgnBody) {
        if (!stickyState.bound) {
            stickyState.bound = true;
            var siteMenuAnchorSelector = [
                '#tpl-menu.nav a',
                '.cl-moption a',
                '.cl-nav .cl-nav-item > a',
                '.cl-nav .cl-subnav-item > a',
                '.cl-nav .cl-mega-row > a',
                '.clnav-basemobile .cl-nav-item > a',
                '.clnav-basemobile .cl-subnav-item > a',
                '.clnav-topmobile .clnav-topmobile-item > a',
                '.clnav-sidemobile .cl-nav-item > a',
                '.clnav-sidemobile .cl-subnav-item > a',
                '.clnav-sidemap .cl-nav-item > a',
                '.clnav-sidemap .cl-subnav-item > a'
            ].join(',');
            var getSiteMenuAnchor = function(target) {
                return target && target.closest ? target.closest(siteMenuAnchorSelector) : null;
            };
            var isCustomSiteMenuLink = function(anchor) {
                return !anchor
                    || anchor.target == '_blank'
                    || anchor.target == 'blank'
                    || anchor.hasAttribute('attr-link')
                    || anchor.hasAttribute('data-user-link')
                    || anchor.hasAttribute('attr-bookmark')
                    || anchor.hasAttribute('attr-flink');
            };
            window.addEventListener('scroll', function() {
                var now = Date.now();
                for (var parentUid in stickyState.sectionActivePages) {
                    if (!stickyState.sectionActivePages.hasOwnProperty(parentUid)) continue;
                    if (now <= (stickyState.sectionActiveUntil[parentUid] || 0)) continue;
                    delete stickyState.sectionActivePages[parentUid];
                    delete stickyState.sectionActiveUntil[parentUid];
                    stickyState.sectionActiveReleased[parentUid] = true;
                }
                requestStickyUpdate();
            }, {passive: true});
            window.addEventListener('resize', scheduleStickyRefresh);
            if (window.visualViewport) {
                window.visualViewport.addEventListener('resize', function() {
                    scheduleStickyRefresh(80);
                }, {passive: true});
            }
            var refreshStickyAfterBlockMotion = function(e) {
                var target = e.target;
                if (!target || !target.matches
                    || !target.matches('.cl-tabmenu[data-tabmenu-mode="section"]:not([data-tabmenu-sticky-clone])')
                ) return;
                if (e.type.indexOf('transition') === 0
                    && ['transform', 'opacity'].indexOf(e.propertyName) < 0
                ) return;

                scheduleStickyBackgroundRefresh(30);
            };
            document.addEventListener('transitionend', refreshStickyAfterBlockMotion, true);
            document.addEventListener('transitioncancel', refreshStickyAfterBlockMotion, true);
            document.addEventListener('animationend', refreshStickyAfterBlockMotion, true);
            var releaseSectionActivePage = function() {
                for (var groupIndex = 0; groupIndex < stickyState.groups.length; groupIndex++) {
                    var group = stickyState.groups[groupIndex];
                    if (group.tabMode != 'section') continue;
                    delete stickyState.sectionActivePages[group.parentUid];
                    delete stickyState.sectionActiveUntil[group.parentUid];
                    stickyState.sectionActiveReleased[group.parentUid] = true;
                }
                requestStickyUpdate();
            };
            window.addEventListener('wheel', releaseSectionActivePage, {passive: true});
            window.addEventListener('touchstart', releaseSectionActivePage, {passive: true});
            window.addEventListener('keydown', function(e) {
                if ([32, 33, 34, 35, 36, 38, 40].indexOf(e.keyCode) > -1) releaseSectionActivePage();
            });
            var normalizeDetailLinkEvent = function(e) {
                normalizeSectionDetailLink(e.target);
            };
            var syncOnepagePageMenuEvent = function(e) {
                if (!isOnepage() || hasDetailView()) return;

                var anchor = getSiteMenuAnchor(e.target);
                if (isCustomSiteMenuLink(anchor) || typeof window.getSiteMenuPageByLink != 'function') return;

                var menuOptions = getRuntimeValue('MENUOPTION') || [];
                var page = window.getSiteMenuPageByLink(anchor, menuOptions);
                if (page) activateOnepageNavigationPage(page);
            };
            var moveSectionMenuEvent = function(e) {
                if (isOnepage() || hasDetailView() || !e.target || !e.target.closest) return;

                var anchor = getSiteMenuAnchor(e.target);
                if (isCustomSiteMenuLink(anchor)
                    || typeof window.getSiteMenuPageByLink != 'function'
                    || typeof window.getSiteTabmenuSectionByPage != 'function'
                ) return;

                var menuOptions = getRuntimeValue('MENUOPTION') || [];
                var page = window.getSiteMenuPageByLink(anchor, menuOptions);
                var $sectionTabmenu = window.getSiteTabmenuSectionByPage(page);
                if (!$sectionTabmenu.length) return;

                var $sectionTarget = $('.element[data-pagename]').filter(function() {
                    return String($(this).attr('data-pagename') || '') === String(page || '');
                }).first();
                if (!$sectionTarget.length) {
                    var className = 'link-to-' + page;
                    $sectionTarget = $('.element, .elem').filter(function() {
                        return String($(this).attr('class') || '').split(/\s+/).indexOf(className) > -1;
                    }).first();
                }
                if (!$sectionTarget.length) return;

                e.preventDefault();
                e.stopImmediatePropagation();
                activateSectionPage(page, $sectionTabmenu.attr('data-parent-menu-uid') || '');
                if (typeof goToElement == 'function') goToElement($sectionTarget);
                else window.scrollTo({top: getDocumentTop($sectionTarget[0]), behavior: 'smooth'});

                if (window.$ && $.clnav && typeof $.clnav.setMode == 'function') {
                    $.clnav.setMode('sidemobile-open', false);
                    $.clnav.setMode('sidemap-open', false);
                }
            };
            document.addEventListener('pointerdown', normalizeDetailLinkEvent, true);
            document.addEventListener('contextmenu', normalizeDetailLinkEvent, true);
            document.addEventListener('mouseover', normalizeDetailLinkEvent, true);
            document.addEventListener('focusin', normalizeDetailLinkEvent, true);
            document.addEventListener('click', syncOnepagePageMenuEvent, true);
            document.addEventListener('click', moveSectionMenuEvent, true);
            document.addEventListener('click', normalizeDetailLinkEvent, true);
            document.addEventListener('load', function(e) {
                if (e.target && /^(IMG|VIDEO|IFRAME)$/.test(e.target.tagName || '')) scheduleStickyRefresh();
            }, true);
        }

        if (window.ResizeObserver && stickyState.observedBody !== dsgnBody) {
            if (stickyState.resizeObserver) stickyState.resizeObserver.disconnect();
            stickyState.resizeObserver = new ResizeObserver(function() { scheduleStickyRefresh(80); });
            stickyState.resizeObserver.observe(dsgnBody);
            stickyState.observedBody = dsgnBody;
        }
    };

    function scheduleStickyRefresh(delay) {
        window.clearTimeout(stickyState.timer);
        stickyState.timer = window.setTimeout(buildStickyGroups, typeof delay == 'number' ? delay : 0);
    }

    var preparePageChange = function(page, options) {
        options = options || {};
        releasePreservedPageBlock();
        restoreStickySources();
        if (options.onepage || options.view || !page) return false;

        var roots = document.querySelectorAll('.dsgn-body .cl-tabmenu[data-parent-menu-uid]:not([data-tabmenu-sticky-clone])');
        for (var rootIndex = 0; rootIndex < roots.length; rootIndex++) {
            var buttons = roots[rootIndex].querySelectorAll('.tabmenu-btn');
            for (var buttonIndex = 0; buttonIndex < buttons.length; buttonIndex++) {
                if (getButtonPage(buttons[buttonIndex]) != page) continue;

                var dsgnBody = document.querySelector('.dsgn-body');
                var unit = getDirectDsgnUnit(roots[rootIndex], dsgnBody);
                roots[rootIndex].setAttribute('data-tabmenu-page-preserve', 'true');
                unit.setAttribute('data-tabmenu-page-preserve', 'true');
                stickyState.preservedRoot = roots[rootIndex];
                stickyState.preservedUnit = unit;
                stickyState.preservedParentUid = roots[rootIndex].getAttribute('data-parent-menu-uid') || '';
                var elementKey = roots[rootIndex].getAttribute('data-el') || '';
                var layoutStyle = elementKey ? document.getElementById(elementKey + 'css') : null;
                if (layoutStyle) {
                    layoutStyle.setAttribute('data-tabmenu-page-preserve', 'true');
                    stickyState.preservedStyles.push(layoutStyle);
                }
                if (getTabMode(roots[rootIndex]) == 'section') {
                    stickyState.sectionActivePages[stickyState.preservedParentUid] = page;
                    stickyState.sectionActiveUntil[stickyState.preservedParentUid] = Date.now() + 1500;
                    delete stickyState.sectionActiveReleased[stickyState.preservedParentUid];
                }
                setGroupActivePage({roots: [roots[rootIndex]], cloneRoot: null}, page);
                return true;
            }
        }
        return false;
    };

    var reusePreservedPageBlock = function(newRoot, page) {
        if (!stickyState.preservedRoot || !newRoot) return false;
        var parentUid = newRoot.getAttribute('data-parent-menu-uid') || '';
        if (!parentUid || parentUid != stickyState.preservedParentUid) {
            releasePreservedPageBlock();
            return false;
        }

        var newButtons = newRoot.querySelectorAll('.tabmenu-btn');
        var oldButtons = stickyState.preservedRoot.querySelectorAll('.tabmenu-btn');
        for (var index = 0; index < oldButtons.length; index++) {
            var newPage = newButtons[index] ? getButtonPage(newButtons[index]) : '';
            if (newPage) oldButtons[index].setAttribute('data-page', newPage);
        }
        setGroupActivePage({roots: [stickyState.preservedRoot], cloneRoot: null}, page);
        releasePreservedPageBlock();
        scheduleStickyRefresh();
        return true;
    };

    function releasePreservedPageBlock() {
        if (stickyState.preservedRoot) stickyState.preservedRoot.removeAttribute('data-tabmenu-page-preserve');
        if (stickyState.preservedUnit) stickyState.preservedUnit.removeAttribute('data-tabmenu-page-preserve');
        for (var styleIndex = 0; styleIndex < stickyState.preservedStyles.length; styleIndex++) {
            var style = stickyState.preservedStyles[styleIndex];
            if (!style) continue;
            style.removeAttribute('data-tabmenu-page-preserve');
            if (style.parentNode) style.parentNode.removeChild(style);
        }
        stickyState.preservedRoot = null;
        stickyState.preservedUnit = null;
        stickyState.preservedStyles = [];
        stickyState.preservedParentUid = '';
    }

    var finishPageChange = function() {
        if (!stickyState.preservedRoot) return;

        var staleUnit = stickyState.preservedUnit || stickyState.preservedRoot;
        releasePreservedPageBlock();
        if (staleUnit && staleUnit.parentNode) staleUnit.parentNode.removeChild(staleUnit);
        scheduleStickyRefresh();
    };

    var applyPreset = function(target, presetId, options) {
        var root = typeof target == 'string' ? document.querySelector(target) : target;
        var preset = getPreset(presetId);
        var i;

        if (!root || !root.matches || !root.matches('.cl-tabmenu')) return null;

        options = options || {};
        for (i = 0; i < presetRootKeys.length; i++) {
            root.style.removeProperty(presetRootKeys[i]);
        }

        root.setAttribute('data-tabmenu-design', preset.id);
        root.setAttribute('data-btn-sizing', preset.buttonSizing);
        root.setAttribute('data-btn-style', preset.buttonStyle);
        root.removeAttribute('data-theme');

        var buttonColumns = getPresetButtonColumns(preset);
        var buttonColumnsMobile = getPresetButtonColumns(preset, 'mobile');
        if (preset.buttonSizing == 'equal') {
            buttonColumns = buttonColumns || 3;
            buttonColumnsMobile = buttonColumnsMobile || 3;
            root.style.setProperty('--tabmenu-btn-col', buttonColumns);
            root.style.setProperty('--tabmenu-btn-col-mobile', buttonColumnsMobile);
        }

        var contentWrap = preset.contentWrap !== false;
        var container = root.querySelector('.tabmenu-container');
        root.setAttribute('data-content-wrap', contentWrap ? 'true' : 'false');
        if (container) container.classList.toggle('full-width', !contentWrap);

        if (options.replaceContent) {
            var content = root.querySelector('.tabmenu-box');
            if (content) content.innerHTML = preset.previewContent || '';
        }

        applyButtonLayout(root);
        root.dispatchEvent(new CustomEvent('tabmenudesignchange', {
            bubbles: true,
            detail: {preset: preset}
        }));

        return preset;
    };

    var mount = function(target, options) {
        var container = typeof target == 'string' ? document.querySelector(target) : target;
        var buttons;
        var root;
        var i;

        if (!container) return null;

        options = options || {};
        container.innerHTML = render(options);
        root = container.firstElementChild;
        applyButtonLayout(root);

        if (!options.preview) return root;

        buttons = root.querySelectorAll('.tabmenu-btn');
        for (i = 0; i < buttons.length; i++) {
            buttons[i].addEventListener('click', function(e) {
                e.preventDefault();

                var currentMenuUid = this.getAttribute('data-menu-uid') || '';
                root.setAttribute('data-current-menu-uid', currentMenuUid);

                for (var buttonIndex = 0; buttonIndex < buttons.length; buttonIndex++) {
                    var active = buttons[buttonIndex] === this;
                    buttons[buttonIndex].classList.toggle('active', active);
                    if (active) buttons[buttonIndex].setAttribute('aria-current', 'page');
                    else buttons[buttonIndex].removeAttribute('aria-current');
                }
            });
        }

        return root;
    };

    window.clTabmenu = {
        presets: presets,
        getPresets: function() { return presets.slice(); },
        getPresetRootKeys: function() { return presetRootKeys.slice(); },
        getPreset: getPreset,
        registerPreset: registerPreset,
        updatePreset: registerPreset,
        removePreset: removePreset,
        getPresetButtonColumns: getPresetButtonColumns,
        normalizeSampleContent: normalizeSampleContent,
        applySampleTextStyles: applySampleTextStyles,
        applyMissingPresetOptions: applyMissingPresetOptions,
        applyPreset: applyPreset,
        render: render,
        mount: mount,
        refresh: refresh,
        refreshSticky: scheduleStickyRefresh,
        getTabMode: getTabMode,
        setTabMode: setTabMode,
        getPageScrollOffset: getPageScrollOffset,
        activateOnepagePage: activateOnepagePage,
        activateOnepageNavigationPage: activateOnepageNavigationPage,
        getOnepageNavigationTarget: getOnepageNavigationTarget,
        activateSectionPage: activateSectionPage,
        normalizeSectionDetailLink: normalizeSectionDetailLink,
        preparePageChange: preparePageChange,
        reusePreservedPageBlock: reusePreservedPageBlock,
        releasePreservedPageBlock: releasePreservedPageBlock,
        finishPageChange: finishPageChange
    };

    if (document.readyState == 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            refresh(document);
        });
    } else {
        window.setTimeout(function() {
            refresh(document);
        }, 0);
    }
})(window, document);
