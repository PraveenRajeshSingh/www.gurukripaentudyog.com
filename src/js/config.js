// ══════════════════════════════════════════════════════════════════
// SINGLE SOURCE OF TRUTH — business facts, published rates & policies
// Gurukripa Bricks Industry
//
// Every value tagged TODO(owner) is carried over from the existing site
// but has NOT been verified with the owner. Confirm or correct it before
// publishing. Do not invent missing values.
// ══════════════════════════════════════════════════════════════════
const GB_CONFIG = {
    business: {
        // TODO(owner): choose the one official business name to display everywhere.
        // Standardised to the name already used in the site title and SEO tags.
        name: 'Gurukripa Bricks Industry',
        nameHi: 'गुरुकृपा ईंट उद्योग',
        shortName: 'Gurukripa Bricks',
        monogram: 'GBI',
        phone: '+91 91989 23230',
        phoneDigits: '919198923230',
        whatsapp: '919198923230',
        email: 'info@gurukripaentudyog.com',
        address: {
            line1: 'Newada, Jalalpur', // TODO(owner): confirm full street/village address
            line2: 'Jaunpur, Uttar Pradesh 222001', // TODO(owner): confirm PIN code
            locality: 'Jaunpur',
            region: 'Uttar Pradesh',
            postalCode: '222001',
            country: 'IN'
        },
        // TODO(owner): confirm kiln coordinates match the actual yard.
        geo: { latitude: 25.6041031, longitude: 82.7939421 },
        // TODO(owner): confirm working days and hours.
        hours: {
            days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '08:00',
            closes: '18:00',
            displayEn: 'Mon–Sat | 8:00 AM – 6:00 PM',
            displayHi: 'सोम–शनि | सुबह 8:00 – शाम 6:00'
        },
        // P2-13: www.gurukripaentudyog.com currently returns NXDOMAIN.
        // This is the URL that actually serves the deployed www/ bundle.
        // TODO(owner): switch to https://www.gurukripaentudyog.com/ once its DNS/CNAME points here.
        siteUrl: 'https://praveenrajeshsingh.github.io/www.gurukripaentudyog.com/',
        ogImage: 'https://praveenrajeshsingh.github.io/www.gurukripaentudyog.com/src/assets/images/redbrick1.jpg',
        // TODO(owner): confirm GSTIN and UPI ID before displaying them on invoices or payment copy.
        gstin: null,
        upiId: null,
        facebook: 'https://www.facebook.com/profile.php?id=100080293837397',
        instagram: 'https://www.instagram.com/prem_narayan_singh'
    },

    pricing: {
        // TODO(owner): confirm every published indicative rate (INR per piece).
        grades: {
            shivEent: 12,
            premiumRed: 10,
            standard: 8,
            awwal: 7.05,
            laalPeti: 6.25,
            machineMade: 11,
            firstClass: 10,
            standardHollow: 9,
            boundary: 7.05
        },
        // TODO(owner): confirm the standard trolley brick count.
        trolleyBricks: 4000,
        // TODO(mason): confirm ~4.75 bricks per sq ft per 4.5 in thickness incl. 5% wastage for 9x4.5x3 in bricks.
        bricksPerSqFtPer45In: 4.75,
        // TODO(owner): confirm free-delivery threshold in INR.
        freeDeliveryThreshold: 5000,
        // TODO(owner): confirm GST rate and CGST/SGST split for clay bricks.
        gstRate: 5,
        cgstRate: 2.5,
        sgstRate: 2.5,
        // TODO(owner): confirm unloading labour charge per trolley.
        unloadingPerTrolley: 500,
        // TODO(owner): confirm delivery rate (INR per km per trolley).
        deliveryRatePerKmPerTrolley: 2.5,
        // TODO(owner): confirm all coupon codes, discounts and validity.
        coupons: {
            GURU10:     { pct: 10, label: '10% off' },
            BRICK50:    { flat: 50, label: '₹50 off' },
            FIRSTORDER: { pct: 15, label: '15% off for first order' }
        },
        // Optional ISO date string (e.g. '2026-12-27'). Hidden when null.
        ratesUpdatedOn: null
    },

    delivery: {
        // TODO(owner): confirm delivery timeline / serviceable radius.
        estimatedTiming: null,
        // TODO(owner): confirm the breakage / transit-damage policy in writing.
        breakagePolicy: 'TODO(owner): confirm breakage and transit-damage terms before publishing.',
        breakagePct: null,
        rules: 'Delivery availability, load size, unload arrangement and timing are confirmed by the yard on call or WhatsApp after your enquiry.'
    },

    order: {
        // No server accepts or confirms orders on this static site.
        serverAccepted: false,
        minOrderQty: null, // TODO(owner): set minimum order quantity in pieces, or leave null
        confirmationMessage: 'Send your order on WhatsApp to confirm. The yard will check stock, rate and delivery, then confirm with you.',
        pendingLabel: 'Awaiting yard confirmation on WhatsApp',
        paymentNote: 'No online card payment is taken on this website. Payment terms are confirmed with the yard.'
    },

    auth: {
        // Sign In / Sign Up and Google login stay hidden until a real auth
        // server (gb-api-base) and OAuth client ID are configured.
        enabled: false,
        guestCartAndWishlist: true
    },

    // P1-9: Claims carried over from the old copy that need documentary proof
    // from the owner before they can be published as fact.
    claimsRequiringProof: [
        'IS:1077 / BIS compliance (certificate or test report)',
        'Average compressive strength exceeding 10.5 N/mm² (lab test report)',
        'Water absorption below 15% after 24 hours cold immersion (lab test report)',
        'Own fleet of 12 power tractor-trolleys (vehicle/fleet record)',
        'Operating since 1998 (business registration or establishment proof)',
        'GST registration / GSTIN and 5% GST rate (registration & tax invoice)',
        'UPI ID gurukripa@upi (confirm with yard before displaying)',
        'Free delivery above ₹5,000 and ₹2.5/km/trolley freight (rate card)',
        '3%–5% transit breakage allowance (written policy)',
        'Double-fired kiln cycle and ringing-sound quality claims (process proof)',
        'Kiln coordinates 25.6041031, 82.7939421 and Mon–Sat 8 AM–6 PM hours',
        'Coupon codes GURU10, BRICK50, FIRSTORDER and published grade rates'
    ],

    // Overrides for legacy i18n strings that carried unproven claims, fake
    // security/confirmation copy or inconsistent names. Applied once by
    // config-overrides.js so src/js/i18n.js stays untouched.
    i18nOverrides: {
        en: {
            'topbar.ops': 'Contact the Yard',
            'about.yearsLabel': 'Newada, Jalalpur',
            'footer.prodShiv': 'Shiv Eent',
            'footer.brandSub': 'Clay bricks · Newada, Jalalpur',
            'cart.secure': 'No online card payment on this site · confirm on WhatsApp',
            'cart.cgst': 'CGST (2.5%):',
            'cart.sgst': 'SGST (2.5%):',
            'cart.freeThreshold': 'Free delivery threshold (indicative):',
            'bulk.trust1': 'Rate confirmed by call/WhatsApp',
            'bulk.productShiv': 'Shiv Eent',
            'bulk.productAwwal': 'Awwal Bricks (indicative rate on request)',
            'bulk.productLaal': 'Laal Peti (indicative rate on request)',
            'checkout.step1': 'Send order on WhatsApp',
            'checkout.step1Sub': 'Your prefilled message is sent to the yard to confirm',
            'checkout.recording': 'Preparing your WhatsApp message…',
            'checkout.recordingSub': 'Sending opens WhatsApp with your items, quantity, site and pincode. No order is confirmed until the yard replies.',
            'checkout.upiCopied': 'UPI ID is not published on this site. Confirm payment with the yard.',
            'checkout.orderPlaced': 'Order message prepared for WhatsApp confirmation.',
            'checkout.onlineUnavailableTitle': 'Online payment unavailable',
            'checkout.onlineUnavailableBody': 'No online card/UPI checkout is connected. Send your order on WhatsApp or call the yard.',
            'doc.description': 'Gurukripa Bricks Industry — clay brick catalog and estimator for Newada, Jalalpur, Jaunpur (UP). Confirm rate, stock and delivery by call or WhatsApp.',
            'catalog.whatsapp': 'Get rate on WhatsApp',
            'mobile.profile': 'My Enquiries'
        },
        hi: {
            'topbar.ops': 'भट्ठा से संपर्क करें',
            'about.yearsLabel': 'नवादा, जलालपुर',
            'footer.prodShiv': 'शिव ईंट',
            'cart.secure': 'इस साइट पर ऑनलाइन कार्ड भुगतान नहीं · व्हाट्सएप पर पुष्टि करें',
            'cart.cgst': 'CGST (2.5%):',
            'cart.sgst': 'SGST (2.5%):',
            'cart.freeThreshold': 'मुफ्त डिलीवरी सीमा (अनुमानित):',
            'bulk.trust1': 'कॉल/व्हाट्सएप पर रेट पुष्टि',
            'bulk.productShiv': 'शिव ईंट',
            'bulk.productAwwal': 'आव्वल ईंट (अनुमानित रेट पूछें)',
            'bulk.productLaal': 'लाल पेटी (अनुमानित रेट पूछें)',
            'checkout.step1': 'व्हाट्सएप पर ऑर्डर भेजें',
            'checkout.step1Sub': 'पूर्व-भरा संदेश पुष्टि के लिए भट्ठे को भेजा जाएगा',
            'checkout.recording': 'आपका व्हाट्सएप संदेश तैयार हो रहा है…',
            'checkout.recordingSub': 'व्हाट्सएप खुलने पर आपकी वस्तुएँ, मात्रा, स्थान और पिनकोड शामिल होंगे। भट्ठे की पुष्टि तक ऑर्डर पक्का नहीं होता।',
            'checkout.upiCopied': 'इस साइट पर UPI ID प्रकाशित नहीं है। भुगतान भट्ठे से पुष्टि करें।',
            'checkout.orderPlaced': 'व्हाट्सएप पुष्टि के लिए संदेश तैयार है।',
            'checkout.onlineUnavailableTitle': 'ऑनलाइन भुगतान उपलब्ध नहीं',
            'checkout.onlineUnavailableBody': 'कार्ड/UPI ऑनलाइन भुगतान कनेक्टेड नहीं है। व्हाट्सएप पर ऑर्डर भेजें या भट्ठे को कॉल करें।',
            'catalog.whatsapp': 'व्हाट्सएप पर रेट पाएँ',
            'mobile.profile': 'मेरे अनुरोध'
        }
    },

    // Build LocalBusiness JSON-LD from the single source of truth (P2-14).
    localBusinessLD: function () {
        const b = this.business;
        return {
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: b.name,
            alternateName: b.nameHi,
            url: b.siteUrl,
            logo: b.siteUrl + 'src/assets/images/logo-new.svg',
            image: b.ogImage,
            description: 'Clay brick kiln in Newada, Jalalpur, Jaunpur, Uttar Pradesh. Contact by phone or WhatsApp for product details and orders.',
            telephone: b.phone,
            email: b.email,
            address: {
                '@type': 'PostalAddress',
                streetAddress: b.address.line1,
                addressLocality: b.address.locality,
                addressRegion: b.address.region,
                postalCode: b.address.postalCode,
                addressCountry: b.address.country
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: String(b.geo.latitude),
                longitude: String(b.geo.longitude)
            },
            openingHoursSpecification: [{
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: b.hours.days,
                opens: b.hours.opens,
                closes: b.hours.closes
            }],
            sameAs: [b.facebook, b.instagram, 'https://wa.me/' + b.whatsapp],
            currenciesAccepted: 'INR',
            contactPoint: {
                '@type': 'ContactPoint',
                telephone: b.phone,
                contactType: 'sales',
                availableLanguage: ['hi', 'en']
            }
        };
    },

    // Compute live Open / Closed status in India Standard Time (Asia/Kolkata).
    getOpenStatus: function (now) {
        const h = this.business.hours;
        if (!h || !Array.isArray(h.days) || !h.opens || !h.closes) return null;
        try {
            const d = now || new Date();
            const fmt = new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Kolkata',
                weekday: 'long',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            });
            const parts = fmt.formatToParts(d);
            const weekday = parts.find(p => p.type === 'weekday')?.value || '';
            const hh = Number(parts.find(p => p.type === 'hour')?.value || 0) % 24;
            const mm = Number(parts.find(p => p.type === 'minute')?.value || 0);
            const mins = hh * 60 + mm;
            const [oh, om] = h.opens.split(':').map(Number);
            const [ch, cm] = h.closes.split(':').map(Number);
            const openMins = oh * 60 + om;
            const closeMins = ch * 60 + cm;
            const isOpenDay = h.days.includes(weekday);
            const isOpen = isOpenDay && mins >= openMins && mins < closeMins;
            return { isOpen, opens: h.opens, closes: h.closes, displayEn: h.displayEn, displayHi: h.displayHi };
        } catch (_e) {
            return null;
        }
    },

    // Apply config to SEO tags, JSON-LD and any [data-gb-bind] placeholders.
    apply: function () {
        const b = this.business;
        const p = this.pricing;
        const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

        // Hero live metadata (real data from config.js only)
        const minRateEl = document.getElementById('heroMinRate');
        if (minRateEl && p.grades) {
            const vals = Object.values(p.grades).filter(v => Number.isFinite(Number(v)) && Number(v) > 0);
            if (vals.length) {
                const min = Math.min(...vals);
                const isHi = document.documentElement.lang === 'hi';
                minRateEl.textContent = isHi ? `₹${min} / ईंट से शुरू` : `From ₹${min} / pc`;
            }
        }
        const statusEl = document.getElementById('heroOpenStatus');
        if (statusEl) {
            const st = this.getOpenStatus();
            if (st) {
                const isHi = document.documentElement.lang === 'hi';
                statusEl.hidden = false;
                statusEl.classList.toggle('is-open', st.isOpen);
                statusEl.classList.toggle('is-closed', !st.isOpen);
                statusEl.textContent = st.isOpen
                    ? (isHi ? `अभी खुला है · ${st.closes} बजे तक` : `Open now · closes ${st.closes} IST`)
                    : (isHi ? `अभी बंद है · ${st.opens} बजे खुलेगा` : `Closed · opens ${st.opens} IST`);
            } else {
                statusEl.hidden = true;
            }
        }
        const updatedEl = document.getElementById('heroRatesUpdated');
        if (updatedEl) {
            if (p.ratesUpdatedOn) {
                const isHi = document.documentElement.lang === 'hi';
                updatedEl.hidden = false;
                updatedEl.textContent = isHi ? `रेट अपडेट: ${p.ratesUpdatedOn}` : `Rates updated on ${p.ratesUpdatedOn}`;
            } else {
                updatedEl.hidden = true;
            }
        }
        const values = {
            'business.name': b.name,
            'business.nameHi': b.nameHi,
            'business.phone': b.phone,
            'business.email': b.email,
            'business.address': b.address.line1 + ', ' + b.address.line2,
            'business.hours': b.hours.displayEn,
            'business.pincode': b.address.postalCode,
            'pricing.freeThreshold': inr(p.freeDeliveryThreshold),
            'pricing.trolleyBricks': p.trolleyBricks.toLocaleString('en-IN'),
            'pricing.gstRate': p.gstRate + '%',
            'pricing.cgstRate': p.cgstRate + '%',
            'pricing.sgstRate': p.sgstRate + '%',
            'pricing.gradeShiv': inr(p.grades.shivEent),
            'pricing.gradeAwwal': inr(p.grades.awwal),
            'pricing.gradeLaalPeti': inr(p.grades.laalPeti),
            'pricing.gradePremium': inr(p.grades.premiumRed),
            'pricing.gradeStandard': inr(p.grades.standard),
            'delivery.rules': this.delivery.rules,
            'delivery.breakage': this.delivery.breakagePolicy,
            'order.paymentNote': this.order.paymentNote
        };

        document.querySelectorAll('[data-gb-bind]').forEach((el) => {
            const val = values[el.getAttribute('data-gb-bind')];
            if (val !== undefined) el.textContent = val;
        });

        const ld = document.getElementById('gbLocalBusinessLd');
        if (ld) ld.textContent = JSON.stringify(this.localBusinessLD(), null, 2);

        const canonical = document.querySelector('link[rel="canonical"]');
        if (canonical) canonical.href = b.siteUrl;
        ['meta[property="og:url"]', 'meta[name="twitter:url"]'].forEach((sel) => {
            const m = document.querySelector(sel);
            if (m) m.content = b.siteUrl;
        });
        ['meta[property="og:image"]', 'meta[name="twitter:image"]'].forEach((sel) => {
            const m = document.querySelector(sel);
            if (m) m.content = b.ogImage;
        });

        // Populate calculator / RFQ rate options from the same rate table.
        const gradeOptions = [
            ['awwal', 'Awwal (आव्वल)', p.grades.awwal],
            ['laal-peti', 'Laal Peti (लाल पेटी)', p.grades.laalPeti],
            ['shiv-eent', 'Shiv Eent', p.grades.shivEent],
            ['premium', 'Premium Red', p.grades.premiumRed],
            ['standard', 'Standard', p.grades.standard]
        ];
        const fillSelect = (id, list, selectedVal) => {
            const sel = document.getElementById(id);
            if (!sel) return;
            const prev = selectedVal !== undefined ? String(selectedVal) : sel.value;
            sel.innerHTML = list.map(([value, label, rate]) =>
                `<option value="${rate}">${label} — ${inr(rate)}/pc</option>`
            ).join('');
            if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
        };
        fillSelect('calcBrickType', gradeOptions, p.grades.shivEent);
        fillSelect('houseBrickRate', [
            ['shiv-eent', 'Shiv Eent', p.grades.shivEent],
            ['awwal', 'Awwal', p.grades.awwal],
            ['laal-peti', 'Laal Peti', p.grades.laalPeti]
        ], p.grades.awwal);
        const boundRate = document.getElementById('boundHintRate');
        if (boundRate) boundRate.textContent = inr(p.grades.boundary) + '/pc';
        ['calcRate', 'houseRate'].forEach((id) => {
            const el = document.getElementById(id);
            if (el && !el.dataset.userEdited) {
                el.value = id === 'calcRate' ? p.grades.shivEent : p.grades.awwal;
            }
        });
    }
};

if (typeof window !== 'undefined') {
    window.GB_CONFIG = GB_CONFIG;
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => { try { GB_CONFIG.apply(); } catch (_e) {} });
        } else {
            try { GB_CONFIG.apply(); } catch (_e) {}
        }
    }
}
