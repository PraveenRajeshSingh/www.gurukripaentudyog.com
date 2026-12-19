// ══════════════════════════════════════════
// PRODUCT DATA
// ══════════════════════════════════════════
const PRODUCTS = [
    { id: 1,  name: 'Shiv Eent Grade-A', name_hi: 'शिव ईंट ग्रेड-A',                category: 'shiv-eent',   price: 12, mrp: 14, oldPrice: 14,   unit: 'per piece', desc: 'Ultra-premium Grade-A brick with double-fired durability. Best for load-bearing walls.', desc_hi: 'दोगुनी आग से पकी उच्च गुणवत्ता वाली ग्रेड-A ईंट। भार धारण करने वाली दीवारों के लिए सर्वोत्तम।',                                                                                    rating: 5,   reviews: 89,  badge: 'Best Seller', badgeKey: 'catalog.badge.bestSeller', badgeClass: '',      stock: 'in-stock',  stockText: 'In Stock (10k+)', minOrder: 100, grade: 'Grade-A', grade_hi: 'ग्रेड-A', size: '9 × 4.5 × 3 in', trolleyPrice: 48000, dispatch: 'same-day', certified: true, newest: 8, img: 'src/assets/images/brick-product-3.jpg', imageWebp: 'src/assets/images/brick-product-3.webp', features: ['Double-fired process', 'Weather resistant', 'Uniform 230\xd7110\xd770mm', 'ISI certified'], features_hi: ['दोगुनी आग प्रक्रिया', 'मौसम प्रतिरोधी', 'समान 230 × 110 × 70 mm', 'ISI प्रमाणित'] },
    {
        id: 7, name: 'Awwal Bricks', name_hi: 'आव्वल ईंट',
        category: 'awwal', price: 7.05, mrp: 8.10, oldPrice: 8.10, unit: 'per piece',
        desc: 'High-quality Awwal bricks known for strength and durability. Ideal for heavy-duty construction — large buildings, factories and load-bearing walls.',
        desc_hi: 'मजबूती और टिकाऊपन के लिए जानी जाने वाली उच्च गुणवत्ता की आव्वल ईंट। बड़े भवन, कारखाने और भार धारण करने वाली दीवारों के लिए आदर्श।',
        rating: 4.9, reviews: 78, badge: 'Heavy Duty', badgeKey: 'catalog.badge.heavyDuty',
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Awwal Heavy-Duty', grade_hi: 'आव्वल हेवी-ड्यूटी', size: '9 × 4.5 × 3 in',
        trolleyPrice: 28200, dispatch: 'same-day', certified: true, newest: 6,
        img: 'src/assets/images/brick-product-1.jpg', imageWebp: 'src/assets/images/brick-product-1.webp',
        features: ['Strong & durable', 'Heavy structure ready', 'Long-lasting performance', '₹28,200 per trolley (4,000 bricks)'],
        features_hi: ['मजबूत और टिकाऊ', 'भारी संरचना के लिए', 'लंबे समय तक प्रदर्शन', '₹28,200 प्रति ट्रॉली (4,000 ईंट)']
    },
    {
        id: 8, name: 'Laal Peti Bricks', name_hi: 'लाल पेटी ईंट',
        category: 'laal-peti', price: 6.25, mrp: 7.20, oldPrice: 7.20, unit: 'per piece',
        desc: 'Commonly used for general construction — homes, boundary walls and commercial buildings. Made using natural clay at an affordable price.',
        desc_hi: 'घर, बाउंड्री वॉल और कमर्शियल भवनों के लिए प्रयोग होने वाली लाल पेटी ईंट। प्राकृतिक मिट्टी से बनी और किफायती।',
        rating: 4.5, reviews: 134, badge: 'Popular', badgeKey: 'catalog.badge.popular',
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Laal Peti', grade_hi: 'लाल पेटी', size: '9 × 4.5 × 3 in',
        trolleyPrice: 25000, dispatch: 'same-day', certified: true, newest: 5,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        features: ['Affordable & widely available', 'Natural clay construction', 'Suitable for most projects', '₹25,000 per trolley (4,000 bricks)'],
        features_hi: ['किफायती और आसानी से उपलब्ध', 'प्राकृतिक मिट्टी निर्माण', 'अधिकांश परियोजनाओं के लिए', '₹25,000 प्रति ट्रॉली (4,000 ईंट)']
    },
    {
        id: 2, name: 'Premium Red Bricks', name_hi: 'प्रीमियम लाल ईंट',
        category: 'premium', price: 10, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Premium quality red clay bricks with high compressive strength, ideal for structural walls.',
        desc_hi: 'उच्च संपीडन शक्ति वाली प्रीमियम लाल मिट्टी की ईंट, संरचनात्मक दीवारों के लिए आदर्श।',
        rating: 4.8, reviews: 64, badge: 'Popular', badgeKey: 'catalog.badge.popular',
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Premium Red', grade_hi: 'प्रीमियम लाल', size: '9 × 4.5 × 3 in',
        trolleyPrice: 40000, dispatch: 'same-day', certified: true, newest: 4,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        features: ['High compressive strength', 'Excellent thermal insulation', 'Smooth finish', 'Bulk discounts available'],
        features_hi: ['उच्च संपीडन शक्ति', 'बेहतरीन तापीय इन्सुलेशन', 'चिकनी सतह', 'थोक छूट उपलब्ध']
    },
    {
        id: 3, name: 'Standard Bricks', name_hi: 'स्टैंडर्ड ईंट',
        category: 'standard', price: 8, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Reliable standard bricks for everyday construction. Best value for residential projects.',
        desc_hi: 'रोजमर्रा के निर्माण के लिए भरोसेमंद स्टैंडर्ड ईंट। आवासीय परियोजनाओं के लिए सबसे अच्छा विकल्प।',
        rating: 4.5, reviews: 112, badge: 'Value Pick', badgeKey: 'catalog.badge.valuePick',
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Standard', grade_hi: 'स्टैंडर्ड', size: '9 × 4.5 × 3 in',
        trolleyPrice: 32000, dispatch: 'same-day', certified: false, newest: 3,
        img: 'src/assets/images/brick-product-standard.jpg', imageWebp: 'src/assets/images/brick-product-standard.webp',
        features: ['Cost-effective', 'Well-burnt clay', 'Standard dimensions', 'Suitable for all walls'],
        features_hi: ['किफायती', 'अच्छी तरह पकी मिट्टी', 'स्टैंडर्ड माप', 'सभी दीवारों के लिए उपयुक्त']
    },
    {
        id: 4, name: 'Machine Made Wirecut', name_hi: 'मशीन मेड वायरकट',
        category: 'machine-made', price: 11, mrp: 13, oldPrice: 13, unit: 'per piece',
        desc: 'Precision machine-made wirecut bricks with perfect uniform size for modern construction.',
        desc_hi: 'आधुनिक निर्माण के लिए सटीक मशीन से बनी वायरकट ईंट, बिल्कुल समान आकार के साथ।',
        rating: 4.9, reviews: 43, badge: 'New', badgeKey: 'catalog.badge.new',
        stock: 'low-stock', stockText: 'Limited Stock', minOrder: 100,
        grade: 'Machine Wirecut', grade_hi: 'मशीन वायरकट', size: '9 × 4.5 × 3 in',
        trolleyPrice: 44000, dispatch: 'scheduled', certified: true, newest: 7,
        img: 'src/assets/images/brick-product-1.jpg', imageWebp: 'src/assets/images/brick-product-1.webp',
        features: ['Machine precision', 'Zero size variation', 'Sharp edges', 'Perfect for exposed brickwork'],
        features_hi: ['मशीन सटीकता', 'आकार में कोई अंतर नहीं', 'तीखे किनारे', 'खुली ईंट की दीवार के लिए आदर्श']
    },
    {
        id: 5, name: 'First Class Red Bricks', name_hi: 'फर्स्ट क्लास लाल ईंट',
        category: 'premium', price: 10, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'First-class quality bricks that pass all IS standards for residential and commercial use.',
        desc_hi: 'आवासीय और कमर्शियल उपयोग के लिए IS मानकों के अनुरूप फर्स्ट क्लास ईंट।',
        rating: 4.7, reviews: 55, badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'First Class', grade_hi: 'फर्स्ट क्लास', size: '9 × 4.5 × 3 in',
        trolleyPrice: 40000, dispatch: 'same-day', certified: true, newest: 2,
        img: 'src/assets/images/brick-product-3.jpg', imageWebp: 'src/assets/images/brick-product-3.webp',
        features: ['IS standard compliant', 'Heavy-duty strength', 'Consistent color', 'Large project ready'],
        features_hi: ['IS मानक अनुरूप', 'हेवी-ड्यूटी मजबूती', 'समान रंग', 'बड़ी परियोजना के लिए तैयार']
    },
    {
        id: 6, name: 'Standard Hollow Bricks', name_hi: 'स्टैंडर्ड हॉलो ईंट',
        category: 'standard', price: 9, mrp: null, oldPrice: null, unit: 'per piece',
        desc: 'Lightweight hollow bricks for partition walls, offering better thermal and sound insulation.',
        desc_hi: 'पार्टीशन दीवारों के लिए हल्की हॉलो ईंट, बेहतर तापीय और ध्वनि इन्सुलेशन के साथ।',
        rating: 4.4, reviews: 38, badge: null, badgeKey: null,
        stock: 'in-stock', stockText: 'In Stock', minOrder: 100,
        grade: 'Standard Hollow', grade_hi: 'स्टैंडर्ड हॉलो', size: '9 × 4.5 × 3 in',
        trolleyPrice: 36000, dispatch: 'same-day', certified: false, newest: 1,
        img: 'src/assets/images/brick-product-2.jpg', imageWebp: 'src/assets/images/brick-product-2.webp',
        features: ['Lightweight design', 'Better insulation', 'Easy to handle', 'Faster construction'],
        features_hi: ['हल्का डिज़ाइन', 'बेहतर इन्सुलेशन', 'आसानी से संभालने योग्य', 'तेज़ निर्माण']
    }
];

// ══════════════════════════════════════════
// COUPONS
// ══════════════════════════════════════════
const COUPONS = {
    GURU10:     { pct: 10, label: '10% off' },
    BRICK50:    { flat: 50, label: '\u20b950 off' },
    FIRSTORDER: { pct: 15, label: '15% off for first order' }
};

// ══════════════════════════════════════════
// VENDOR / PARTNER DATA
// ══════════════════════════════════════════
const VENDORS = [
    {
        type: 'dealer',
        name: 'Singh Construction Materials',
        location: 'Jaunpur City, UP',
        desc: 'Premier authorized dealer for all Gurukripa brick grades. Long-term partnership.',
        contact: '+91 94150 12345',
        since: '2016',
        icon: '🏪'
    },
    {
        type: 'dealer',
        name: 'Varanasi Building Depot',
        location: 'Lanka, Varanasi, UP',
        desc: 'Authorized distributor serving Varanasi district with same-day stock availability.',
        contact: '+91 98390 56789',
        since: '2018',
        icon: '🏬'
    },
    {
        type: 'energy',
        name: 'Shyam Coal & Fuel Suppliers',
        location: 'Jalalpur, Jaunpur, UP',
        desc: 'Primary kiln energy partner supplying premium-grade coal for our double-fired process.',
        contact: '+91 94510 33210',
        since: '2010',
        icon: '\u26a1'
    },
    {
        type: 'energy',
        name: 'UP Biomass Energy Pvt. Ltd.',
        location: 'Sultanpur, UP',
        desc: 'Biomass fuel supplier supporting eco-friendly kiln operations across seasonal demand.',
        contact: '+91 99190 77002',
        since: '2020',
        icon: '\ud83c\udf3f'
    },
    {
        type: 'logistics',
        name: 'Ramesh Transport Co.',
        location: 'Jaunpur–Varanasi Highway',
        desc: 'Fleet of 12 trolley trucks ensuring same-day delivery across Jaunpur & Varanasi districts.',
        contact: '+91 98765 43210',
        since: '2012',
        icon: '\ud83d\ude9b'
    },
    {
        type: 'logistics',
        name: 'Patel Logistics Fleet',
        location: 'Shahganj, Jaunpur, UP',
        desc: 'Heavy logistics partner for bulk institutional orders across Eastern UP.',
        contact: '+91 97730 11223',
        since: '2019',
        icon: '\ud83d\ude9a'
    },
    {
        type: 'govt',
        name: 'Jaunpur PWD (Public Works Dept)',
        location: 'Jaunpur District, UP',
        desc: 'Government approved supplier for public infrastructure, roads and municipal building projects.',
        contact: 'Govt. Tender',
        since: '2015',
        icon: '\ud83c\udfdb\ufe0f'
    },
    {
        type: 'govt',
        name: 'UP Housing Board Projects',
        location: 'Uttar Pradesh',
        desc: 'Empaneled supplier for affordable housing schemes under PMAY across Jaunpur zone.',
        contact: 'Official Tender',
        since: '2021',
        icon: '\ud83c\udfe0'
    }
];

// ══════════════════════════════════════════
// CHAT RESPONSES
// ══════════════════════════════════════════
const CHAT_RESPONSES = {
    'brick prices': 'Our brick prices:\n\u2022 Laal Peti Bricks: \u20b96.25/piece\n\u2022 Awwal Bricks: \u20b97.05/piece\n\u2022 Standard Bricks: \u20b98/piece\n\u2022 Premium Red Bricks: \u20b910/piece\n\u2022 Machine Made: \u20b911/piece\n\u2022 Shiv Eent Grade-A: \u20b912/piece\n\nBulk orders get special discounts! \ud83d\udcde Call: +91 91989 23230',
    'delivery info': 'We deliver to Jaunpur, Varanasi, Jalalpur, Trilochan and 15+ cities. Same-day delivery available for orders placed before 12 PM in Jaunpur district. \ud83d\ude9b',
    'place order': 'To place an order:\n1. Browse our Products section\n2. Add bricks to cart\n3. Proceed to checkout\nOr simply call \ud83d\udcde +91 91989 23230 or WhatsApp us directly!',
    'quality': 'All our bricks are Grade-A certified and ISI compliant. Double-fired process ensures maximum durability and weather resistance. \ud83c\udfc6',
    'contact': 'You can reach us at:\n\ud83d\udcde +91 91989 23230\n\u2709\ufe0f info@gurukripaentudyog.com\n\ud83d\udccd Jaunpur\u2013Varanasi Highway, UP\n\u23f0 Mon\u2013Sat, 8AM\u20136PM',
    'discount': 'We offer bulk discounts up to 15% for large orders! Use coupon codes:\n\u2022 GURU10 \u2014 10% off\n\u2022 FIRSTORDER \u2014 15% off first order\n\u2022 BRICK50 \u2014 \u20b950 flat off',
};
