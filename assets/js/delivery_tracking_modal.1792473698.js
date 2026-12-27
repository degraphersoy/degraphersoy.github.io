(function(window, $) {
    if (!$ || window.showDeliveryTrackingModal) {
        return;
    }

    var TRACKING_FAIL_MESSAGE = '배송 정보를 조회할 수 없습니다. 택배사/송장번호를 확인해 주세요.';

    function trackingEscapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function trackingLang(key, fallback) {
        if (typeof LANG != 'undefined' && $.lang && $.lang[LANG] && typeof $.lang[LANG][key] != 'undefined') {
            return $.lang[LANG][key];
        }
        return fallback;
    }

    function trackingCompanyName(code, fallback) {
        return trackingLang('shopping.delivery.' + code, fallback || code);
    }

    function trackingEndpoint(options) {
        if (options.endpoint) {
            return options.endpoint;
        }

        var href = window.location.href;
        var path = window.location.pathname || '';
        if (href.indexOf('_admin') > -1 || href.indexOf('/adm/') > -1) {
            return '/_admin/shopping/deliveryTrackingDetail';
        }
        if (path === '/shopping' || path.indexOf('/shopping/') === 0) {
            return '/shopping/deliveryTrackingDetail';
        }
        return '/_delivery_tracking_detail';
    }

    function trackingProductHtml(options) {
        var productTitle = $.trim(String(options.product_title || ''));
        var productImg = $.trim(String(options.product_img || ''));
        var optionName = $.trim(String(options.option_name || ''));

        if (!productTitle && !productImg && !optionName) {
            return '';
        }

        var html = '<div class="cancel-product-title">배송조회 상품<span class="more-text" style="display:none;"></span></div>';
        html += '<table class="table product-table delivery-tracking-product-table">';
        html += '<tr class="cl-s-product-jumbotron clearfix">';
        html += '<td>';
        if (productImg) {
            html += '<div class="cl-s-product-thumb"><img src="' + trackingEscapeHtml(productImg) + '" alt="' + trackingEscapeHtml(productTitle) + '" /></div>';
        }
        html += '<div class="cl-s-product-info' + (productImg ? '' : ' no-thumb') + '">';
        if (productTitle) {
            html += '<h5 class="cl-s-product-title">' + trackingEscapeHtml(productTitle) + '</h5>';
        }
        if (optionName) {
            html += '<div class="option-str"><span class="option-name">' + trackingEscapeHtml(optionName) + '</span></div>';
        }
        html += '</div>';
        html += '</td>';
        html += '</tr>';
        html += '</table>';
        return html;
    }

    function trackingBaseHtml(options, resultHtml) {
        var deliveryCompany = $.trim(String(options.delivery_company || ''));
        var deliveryNumber = $.trim(String(options.delivery_number || ''));
        var companyName = trackingCompanyName(deliveryCompany, options.company || deliveryCompany);

        var productHtml = trackingProductHtml(options);
        var html = productHtml;
        html += '<div class="order-cancel-content delivery-tracking-info-wrap' + (productHtml ? '' : ' no-product') + '">';
        html += '<div class="cancel-info-box">';
        html += '<div class="cancel-info">';
        html += '<span class="cancel-info-title">택배사</span>';
        html += '<span class="cancel-info-price delivery-company">' + trackingEscapeHtml(companyName) + '</span>';
        html += '</div>';
        html += '<div class="cancel-info">';
        html += '<span class="cancel-info-title">운송장번호</span>';
        html += '<span class="cancel-info-price delivery-number">' + trackingEscapeHtml(deliveryNumber) + '</span>';
        html += '</div>';
        html += '</div>';
        html += '</div>';
        html += '<div class="order-cancel-content delivery-tracking-result-wrap">';
        html += '<div class="delivery-tracking-result">' + resultHtml + '</div>';
        html += '</div>';
        return html;
    }

    function trackingLoadingHtml() {
        return '<div class="tracking-empty">배송 정보를 조회 중입니다.</div>';
    }

    function trackingFailHtml(msg) {
        return '<div class="tracking-empty">' + trackingEscapeHtml(msg || TRACKING_FAIL_MESSAGE) + '</div>';
    }

    function trackingEventHtml(event) {
        var status = event.status_name || event.status_code || '';
        var description = event.description || '';
        var locationName = event.location || '';
        var time = event.time || event.time_raw || '';

        var html = '<li class="tracking-event">';
        html += '<div class="tracking-event-dot"></div>';
        html += '<div class="tracking-event-body">';
        html += '<div class="tracking-event-head">';
        html += '<span class="tracking-event-status">' + trackingEscapeHtml(status) + '</span>';
        html += '<span class="tracking-event-time">' + trackingEscapeHtml(time) + '</span>';
        html += '</div>';
        if (locationName) {
            html += '<div class="tracking-event-location">' + trackingEscapeHtml(locationName) + '</div>';
        }
        if (description) {
            html += '<div class="tracking-event-desc">' + trackingEscapeHtml(description) + '</div>';
        }
        html += '</div></li>';
        return html;
    }

    function trackingResultHtml(data) {
        if (!data || data.result != 'Y') {
            return trackingFailHtml(data && data.msg ? data.msg : TRACKING_FAIL_MESSAGE);
        }

        var lastEvent = data.last_event || {};
        var events = $.isArray(data.events) ? data.events : [];
        var currentStatus = lastEvent.status_name || lastEvent.status_code || '';
        var currentDescription = lastEvent.description || '';
        var currentLocation = lastEvent.location || '';
        var currentTime = lastEvent.time || lastEvent.time_raw || '';

        if (!currentStatus && !currentDescription && events.length === 0) {
            return trackingFailHtml(TRACKING_FAIL_MESSAGE);
        }

        var html = '<div class="tracking-current">';
        html += '<div class="tracking-current-title">현재 상태</div>';
        html += '<div class="tracking-current-status">' + trackingEscapeHtml(currentStatus || '-') + '</div>';
        if (currentDescription) {
            html += '<div class="tracking-current-desc">' + trackingEscapeHtml(currentDescription) + '</div>';
        }
        if (currentLocation || currentTime) {
            html += '<div class="tracking-current-meta">' + trackingEscapeHtml([currentLocation, currentTime].filter(function(v) { return !!v; }).join(' · ')) + '</div>';
        }
        html += '</div>';

        if (events.length > 0) {
            html += '<div class="tracking-history-title">배송 이력</div>';
            html += '<ul class="tracking-events">';
            $.each(events, function(i, event) {
                html += trackingEventHtml(event || {});
            });
            html += '</ul>';
        }

        return html;
    }

    window.showDeliveryTrackingModal = function(options) {
        options = options || {};

        if ($.trim(String(options.delivery_company || '')) === 'etc') {
            alert(TRACKING_FAIL_MESSAGE);
            return false;
        }

        if ($.trim(String(options.delivery_company || '')) === '' || $.trim(String(options.delivery_number || '')) === '') {
            alert(TRACKING_FAIL_MESSAGE);
            return false;
        }

        var modalTarget = options.context ? $(options.context) : $(document.body);
        if (typeof modalTarget.showModalFlat != 'function') {
            alert(TRACKING_FAIL_MESSAGE);
            return false;
        }

        var modal = modalTarget.showModalFlat('배송조회', trackingBaseHtml(options, trackingLoadingHtml()), true, false, function() {
            modal.modal('hide');
        }, 'close', '', 'cl-s-order-returnexchange cl-s-order-cancel cl-modal cl-s-btn cover cl-close-btn modal-delivery-tracking', '', '', function() {});
        modal.find('.modal-footer').each(function() {
            this.style.setProperty('margin', '40px 0 0', 'important');
            this.style.setProperty('margin-bottom', '0', 'important');
        });
        modal.find('.modal-footer .close-button-dialog').css({
            'margin-bottom': '0',
            'background': '#4789e7',
            'background-color': '#4789e7',
            'background-image': 'none',
            'border-color': '#4789e7',
            'text-shadow': 'none',
            'color': '#fff'
        });

        $.ajax({
            url: trackingEndpoint(options),
            type: 'post',
            dataType: 'json',
            data: {
                order_group: options.order_group || '',
                delivery_company: options.delivery_company || '',
                delivery_number: options.delivery_number || ''
            },
            success: function(data) {
                var deliveryCount = parseInt((data && data.delivery_count) ? data.delivery_count : 0, 10);
                if (deliveryCount > 1) {
                    modal.find('.more-text').text('외 ' + (deliveryCount - 1) + ' 건').show();
                }
                modal.find('.delivery-tracking-result').html(trackingResultHtml(data));
            },
            error: function() {
                modal.find('.delivery-tracking-result').html(trackingFailHtml(TRACKING_FAIL_MESSAGE));
            }
        });

        return false;
    };
})(window, window.jQuery);
