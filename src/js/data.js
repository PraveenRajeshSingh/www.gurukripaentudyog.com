// ══════════════════════════════════════════
// PRODUCT DATA
// Only rates, grades, sizes, trolley totals and images already published on this site.
// Unverified ratings, review counts, certification and strength/use claims are omitted.
// ══════════════════════════════════════════
const PRODUCTS = [
    {
        id: 1, name: 'Shiv Eent', name_hi: 'शिव ईंट',
        category: 'shiv-eent', price: 12, mrp: 14, oldPrice: 14, unit: 'per piece',
        desc: 'Clay brick grade listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: '', grade_hi: '', size: '9 × 4.5 × 3 in',
        trolleyPrice: 48000, dispatch: 'scheduled', newest: 8,
        img: 'src/assets/images/brick-product-3.jpg', imageWebp: 'src/assets/images/brick-product-3.webp',
        images: [{"src":"src/assets/images/brick-product-3.jpg","webp":"src/assets/images/brick-product-3.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    },
    {
        id: 7, name: 'Awwal Bricks', name_hi: 'आव्वल ईंट',
        category: 'awwal', price: 7.05, mrp: 8.10, oldPrice: 8.10, unit: 'per piece',
        desc: 'Awwal grade clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध आव्वल ग्रेड की मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Awwal', grade_hi: 'आव्वल', size: '9 × 4.5 × 3 in',
        trolleyPrice: 28200, dispatch: 'scheduled', newest: 6,
        img: 'src/assets/images/brick-product-1.jpg', imageWebp: 'src/assets/images/brick-product-1.webp',
        images: [{"src":"src/assets/images/brick-product-1.jpg","webp":"src/assets/images/brick-product-1.webp"}],
        features: ['Clay brick product', 'Size as listed', '₹28,200 per trolley (4,000 bricks)'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', '₹28,200 प्रति ट्रॉली (4,000 ईंट)']
    },
    {
        id: 8, name: 'Laal Peti Bricks', name_hi: 'लाल पेटी ईंट',
        category: 'laal-peti', price: 6.25, mrp: 7.20, oldPrice: 7.20, unit: 'per piece',
        desc: 'Laal Peti grade clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध लाल पेटी ग्रेड की मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Laal Peti', grade_hi: 'लाल पेटी', size: '9 × 4.5 × 3 in',
        trolleyPrice: 25000, dispatch: 'scheduled', newest: 5,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        images: [{"src":"src/assets/images/brick-product-2.jpg","webp":"src/assets/images/brick-product-2.webp"}],
        features: ['Clay brick product', 'Size as listed', '₹25,000 per trolley (4,000 bricks)'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', '₹25,000 प्रति ट्रॉली (4,000 ईंट)']
    },
    {
        id: 2, name: 'Premium Red Bricks', name_hi: 'प्रीमियम लाल ईंट',
        category: 'premium', price: 10, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Red clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध लाल मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Premium Red', grade_hi: 'प्रीमियम लाल', size: '9 × 4.5 × 3 in',
        trolleyPrice: 40000, dispatch: 'scheduled', newest: 4,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        images: [{"src":"src/assets/images/brick-product-2.jpg","webp":"src/assets/images/brick-product-2.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    },
    {
        id: 3, name: 'Standard Bricks', name_hi: 'स्टैंडर्ड ईंट',
        category: 'standard', price: 8, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Standard grade clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध स्टैंडर्ड ग्रेड की मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Standard', grade_hi: 'स्टैंडर्ड', size: '9 × 4.5 × 3 in',
        trolleyPrice: 32000, dispatch: 'scheduled', newest: 3,
        img: 'src/assets/images/brick-product-standard.jpg', imageWebp: 'src/assets/images/brick-product-standard.webp',
        images: [{"src":"src/assets/images/brick-product-standard.jpg","webp":"src/assets/images/brick-product-standard.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    },
    {
        id: 4, name: 'Machine Made Wirecut', name_hi: 'मशीन मेड वायरकट',
        category: 'machine-made', price: 11, mrp: 13, oldPrice: 13, unit: 'per piece',
        desc: 'Wirecut clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध वायरकट मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'low-stock', stockText: 'Limited Stock', minOrder: 100,
        grade: 'Machine Wirecut', grade_hi: 'मशीन वायरकट', size: '9 × 4.5 × 3 in',
        trolleyPrice: 44000, dispatch: 'scheduled', newest: 7,
        img: 'src/assets/images/brick-product-1.jpg', imageWebp: 'src/assets/images/brick-product-1.webp',
        images: [{"src":"src/assets/images/brick-product-1.jpg","webp":"src/assets/images/brick-product-1.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    },
    {
        id: 5, name: 'First Class Red Bricks', name_hi: 'फर्स्ट क्लास लाल ईंट',
        category: 'premium', price: 10, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Red clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध लाल मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'First Class', grade_hi: 'फर्स्ट क्लास', size: '9 × 4.5 × 3 in',
        trolleyPrice: 40000, dispatch: 'scheduled', newest: 2,
        img: 'src/assets/images/brick-product-3.jpg', imageWebp: 'src/assets/images/brick-product-3.webp',
        images: [{"src":"src/assets/images/brick-product-3.jpg","webp":"src/assets/images/brick-product-3.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    },
    {
        id: 6, name: 'Standard Hollow Bricks', name_hi: 'स्टैंडर्ड हॉलो ईंट',
        category: 'standard', price: 9, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Hollow clay brick listed in our catalog. Confirm size, availability and suitability with the yard before ordering.',
        desc_hi: 'हमारी सूची में उपलब्ध हॉलो मिट्टी की ईंट। ऑर्डर से पहले आकार, उपलब्धता और उपयोग की पुष्टि करें।',
        badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Standard Hollow', grade_hi: 'स्टैंडर्ड हॉलो', size: '9 × 4.5 × 3 in',
        trolleyPrice: 36000, dispatch: 'scheduled', newest: 1,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        images: [{"src":"src/assets/images/brick-product-2.jpg","webp":"src/assets/images/brick-product-2.webp"}],
        features: ['Clay brick product', 'Size as listed', 'Confirm details before order'],
        features_hi: ['मिट्टी की ईंट उत्पाद', 'सूची के अनुसार आकार', 'ऑर्डर से पहले विवरण पुष्टि करें']
    }
];

// ══════════════════════════════════════════
// COUPONS (existing published codes)
// ══════════════════════════════════════════
const COUPONS = {
    GURU10:     { pct: 10, label: '10% off' },
    BRICK50:    { flat: 50, label: '\u20b950 off' },
    FIRSTORDER: { pct: 15, label: '15% off for first order' }
};

// Unverified partner/vendor lists are intentionally omitted.
const VENDORS = [];

// Unverified canned chat answers are intentionally omitted; data-grounded replies
// are generated by src/js/chatbot.js from PRODUCTS and PINCODE_TABLE only.
const CHAT_RESPONSES = {};
