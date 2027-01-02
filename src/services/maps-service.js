'use strict';
// ══════════════════════════════════════════
// GOOGLE MAPS PLATFORM & LOGISTICS ENGINE
// Geocoding helpers, distance, serviceability & map mount
// Canonical kiln coords = Google Place "Guru Kripa Eant Udyog, Newada, Jalalpur"
// ══════════════════════════════════════════

window.GurukripaMaps = window.GurukripaMaps || {};

(function(exports) {
    // Verified Place coordinates (contact embed / Get Directions share this pair)
    const BHATTA_COORDS = { lat: 25.6041031, lng: 82.7939421 };
    const BHATTA_ADDRESS = 'Newada, Jalalpur-Chavri Road, Jalalpur, Jaunpur (UP) — 222001';
    const PLACE_URL = 'https://www.google.com/maps/place/Guru+Kripa+Eant+Udyog,+Newada,+Jalalpur,+Jaunpur/@25.6041079,82.7913672,17z/data=!3m1!4b1!4m6!3m5!1s0x39902fb80ba0141f:0x8383316b344c0741!8m2!3d25.6041031!4d82.7939421!16s%2Fg%2F11j48jlhtf';
    // Google Place ID for "Guru Kripa Eant Udyog, Newada, Jalalpur, Jaunpur".
    // Derived from the FTID in PLACE_URL (0x39902fb80ba0141f:0x8383316b344c0741).
    // This identifier is the only Place detail stored locally; photos are fetched
    // live through the official Maps JavaScript API / Places API (New).
    const PLACE_ID = 'ChIJHxSgC7gvkDkRQQdMNGsxg4M';
    // Short share link for the business listing ("View on Google Maps").
    const SHORT_PLACE_URL = 'https://maps.app.goo.gl/9CujHsBqmR2Fcc2MA?g_st=ac';
    const EMBED_URL = 'https://maps.google.com/maps?q=25.6041031,82.7939421&z=16&output=embed';
    const DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1&destination=25.6041031,82.7939421';
    const MAX_SERVICEABLE_KM = 120;

    exports.BhattaCoords = BHATTA_COORDS;
    exports.BhattaAddress = BHATTA_ADDRESS;
    exports.PlaceUrl = PLACE_URL;
    exports.PlaceId = PLACE_ID;
    exports.ShortPlaceUrl = SHORT_PLACE_URL;
    exports.EmbedUrl = EMBED_URL;
    exports.DirectionsUrl = DIRECTIONS_URL;
    exports.MaxServiceableKm = MAX_SERVICEABLE_KM;

    exports.calculateDistanceKm = function(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(R * c * 10) / 10;
    };

    exports.calculateTransportCharge = function(distanceKm, trolleyCount = 1) {
        if (distanceKm <= 10) return 500 * trolleyCount;
        const perKmCharge = Math.round((distanceKm - 10) * 25);
        return (500 + perKmCharge) * trolleyCount;
    };

    exports.checkServiceability = function(cityNameOrPincode) {
        const query = (cityNameOrPincode || '').toLowerCase().trim();
        const primaryZones = [
            'jaunpur', '222001', '222002', 'jalalpur', 'trilochan', 'kerakat',
            'badlapur', 'machhalishahar', 'mariahu', 'shahganj', 'saidpur',
            'varanasi', '221001', '221002', 'mughalsarai', 'sultanpur', 'azamgarh'
        ];
        const isServiceable = primaryZones.some(zone => query.includes(zone));
        return {
            serviceable: isServiceable,
            estimatedDays: query.includes('jaunpur') || query.includes('222001') || query.includes('jalalpur')
                ? 'Same-Day Dispatch (under 12 hrs)'
                : 'Scheduled (24-48 hrs)',
            baseZone: isServiceable ? 'Eastern UP Core Kiln Grid' : 'Extended Zone (Requires Custom Freight Quote)'
        };
    };

    /** Embed iframe (no API key). Used when Maps JS SDK is not configured. */
    exports.renderEmbedFallback = function(mapEl, options) {
        if (!mapEl) return;
        const title = (options && options.title) || 'Gurukripa Bricks — Newada Yard';
        const note = (options && options.note) || 'Yard location on Google Maps. Live trolley GPS is not available on this site.';
        mapEl.innerHTML =
            '<div class="gb-map-fallback">' +
              '<div class="gb-map-fallback__frame-wrap">' +
                '<iframe class="gb-map-fallback__frame" src="' + EMBED_URL + '" title="' + title.replace(/"/g, '') + '" ' +
                  'loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>' +
              '</div>' +
              '<div class="gb-map-fallback__meta">' +
                '<strong>' + title + '</strong>' +
                '<span>' + BHATTA_ADDRESS + '</span>' +
                '<span class="gb-map-fallback__note">' + note + '</span>' +
                '<div class="gb-map-fallback__actions">' +
                  '<a class="btn btn-primary btn-sm" href="' + DIRECTIONS_URL + '" target="_blank" rel="noopener">Get Directions</a>' +
                  '<a class="btn btn-outline btn-sm" href="' + PLACE_URL + '" target="_blank" rel="noopener">Open in Google Maps</a>' +
                '</div>' +
              '</div>' +
            '</div>';
    };

    exports.initMapElement = function(elementId, initialMarkerCoords, options) {
        options = options || {};
        const mapEl = document.getElementById(elementId);
        if (!mapEl) return null;

        const center = initialMarkerCoords || BHATTA_COORDS;

        if (typeof google !== 'undefined' && google.maps) {
            const map = new google.maps.Map(mapEl, {
                center: center,
                zoom: options.zoom || 15,
                mapTypeControl: false,
                streetViewControl: false,
                styles: [
                    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
                    { featureType: 'transit', stylers: [{ visibility: 'simplified' }] }
                ]
            });
            const marker = new google.maps.Marker({
                position: center,
                map: map,
                title: options.title || 'Gurukripa Bricks Kiln — Newada, Jalalpur'
            });
            return { map, marker };
        }

        exports.renderEmbedFallback(mapEl, options);
        return null;
    };
})(window.GurukripaMaps);
