// ═══════════════════════════════════════════════════════════════════════════
// KILN ASSISTANT — offline, data-grounded helper (English / Hindi / Hinglish)
// ═══════════════════════════════════════════════════════════════════════════
// Answers come ONLY from published website data: PRODUCTS (data.js),
// PINCODE_TABLE / checkPincodeDelivery (pincodeChecker.js), COUPONS and the
// published yard/delivery facts in i18n.js. Nothing invents rates, stock or
// delivery times; unknown facts are surfaced honestly with Call / WhatsApp.
//
// Optional real assistant: set <meta name="gb-chat-endpoint" content="...">.
// The endpoint receives { message, history, language } and returns { reply }.
// API keys stay on that server, never in this frontend.
//
// GBChatEngine is a pure, DOM-free module so the same answers can be unit-tested
// in Node (tests/chatbot.test.js).

(function (root) {
  'use strict';

  const TROLLEY_BRICKS = 4000;
  const PHONE = '+91 91989 23230';
  const WA_NUMBER = '919198923230';

  // ── Translation lookup ──────────────────────────────────────────────────
  function dictionary(lang) {
    const T = root.TRANSLATIONS || (typeof TRANSLATIONS !== 'undefined' ? TRANSLATIONS : null);
    if (!T) return null;
    return T[lang] || T.en || null;
  }

  function ct(key, lang, vars) {
    const dict = dictionary(lang);
    const en = dictionary('en');
    let val = (dict && dict['chatbot.' + key]) || (en && en['chatbot.' + key]) || '';
    if (vars) {
      Object.keys(vars).forEach(k => {
        val = val.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
      });
    }
    return val;
  }

  // ── Language & text normalization ───────────────────────────────────────
  const HINGLISH_WORDS = [
    'ka', 'ki', 'ke', 'kya', 'hai', 'hain', 'eent', 'eenthe', 'int', 'awwal', 'avval',
    'laal', 'lal', 'peti', 'pati', 'rate', 'bhav', 'bhaw', 'dam', 'kitna', 'kitne',
    'batao', 'batayiye', 'bataiye', 'chahiye', 'chahie', 'bhejo', 'milta', 'milte',
    'milega', 'hota', 'hoti', 'kar', 'karo', 'kijiye', 'dijiye', 'do', 'aur', 'bhi',
    'sabse', 'sasta', 'sahi', 'kaunsa', 'konse', 'kidhar', 'kahan', 'kahaan', 'pata',
    'delivery', 'trolley', 'trali', 'order', 'minimum', 'min', 'jaunpur', 'varanasi',
    'bricks', 'brick', 'pond', 'ghar', 'deewar', 'divar', 'mein', 'me', 'par', 'pe',
    'ko', 'se', 'liye', 'kaam', 'kam', 'jald', 'kab', 'sab', 'thoda', 'paisa', 'rupaye'
  ];

  function detectLanguage(text) {
    const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
    if (devanagari >= 2) return 'hi';
    const tokens = romanNormalize(text).split(/\s+/).filter(Boolean);
    const hits = tokens.filter(tok => HINGLISH_WORDS.some(w => tok === w || (tok.length > 4 && tok.startsWith(w))));
    // Two or more Hinglish markers (or one distinctive Hindi-in-Latin word) => Hinglish.
    if (hits.length >= 2 || tokens.some(tok => ['eent', 'kya', 'hai', 'kitna', 'kitne', 'batao', 'chahiye', 'awwal', 'laal', 'bhav', 'bhaw', 'dam', 'aur'].includes(tok))) {
      return 'hinglish';
    }
    return 'en';
  }

  function romanNormalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[’'"।,?!:;()[\]{}]/g, ' ')
      .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u')
      .replace(/ph/g, 'f').replace(/w/g, 'v')
      .replace(/(.)\1+/g, '$1')
      .replace(/\s+/g, ' ').trim();
  }

  function editDistance(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 3;
    const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const curr = [i];
      for (let j = 1; j <= b.length; j++) {
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length];
  }

  // ── Product resolution (with spelling tolerance) ────────────────────────
  const PRODUCT_ALIASES = [
    { id: 1, tokens: ['shiv', 'sheev', 'gradea', 'grade', 'शिव', 'ग्रेड'] },
    { id: 7, tokens: ['awwal', 'aval', 'avval', 'aawal', 'आव्वल', 'अव्वल'] },
    { id: 8, tokens: ['laalpeti', 'lalpeti', 'peti', 'pati', 'लालपेटी', 'पेटी'] },
    { id: 2, tokens: ['premiumred', 'premium', 'प्रीमियम'] },
    { id: 3, tokens: ['standard', 'स्टैंडर्ड'] },
    { id: 4, tokens: ['machine', 'wirecut', 'वायरकट', 'मशीन'] },
    { id: 5, tokens: ['firstclass', 'फर्स्टक्लास'] },
    { id: 6, tokens: ['hollow', 'होलो'] }
  ];

  function productsList() {
    return root.PRODUCTS || (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []) || [];
  }

  function productById(id) {
    return productsList().find(p => Number(p.id) === Number(id)) || null;
  }

  function productName(p, lang) {
    if (!p) return '';
    if (lang === 'hi' && p.name_hi && /[\u0900-\u097F]{2}/.test(p.name_hi)) return p.name_hi;
    return p.name;
  }

  function resolveProduct(text, context) {
    const deva = (text.match(/[\u0900-\u097F]/g) || []).length >= 2;
    const norm = romanNormalize(text);
    const compact = norm.replace(/\s+/g, '');
    const tokens = norm.split(/\s+/).filter(Boolean);
    let best = null;
    let bestScore = 99;

    for (const alias of PRODUCT_ALIASES) {
      for (const raw of alias.tokens) {
        const key = /[\u0900-\u097F]/.test(raw) ? raw : romanNormalize(raw);
        let score = 99;
        if (deva && /[\u0900-\u097F]/.test(key)) {
          score = text.toLowerCase().includes(key) ? 0 : 99;
        } else if (!/[\u0900-\u097F]/.test(key)) {
          if (compact.includes(key)) score = key.length >= 4 ? 1 : 3;
          else for (const tok of tokens) {
            const d = editDistance(tok, key);
            const allowed = key.length >= 7 ? 2 : (key.length >= 4 ? 1 : 0);
            if (d <= allowed) score = Math.min(score, d + 1);
          }
        }
        if (score < bestScore) { bestScore = score; best = alias.id; }
      }
    }
    // "" alone should only mean Shiv Eent when not explicitly another grade.
    if (bestScore <= 3 && best != null) return productById(best);
    return context && context.productId ? productById(context.productId) : null;
  }

  // ── Quantity & pincode extraction ───────────────────────────────────────
  const PINCODE_MAP = root.PINCODE_TABLE || (typeof PINCODE_TABLE !== 'undefined' ? PINCODE_TABLE : null);

  function extractPincode(text) {
    const m = String(text || '').match(/\b([1-9]\d{5})\b/);
    return m ? m[1] : '';
  }

  function extractQuantity(text, pincode) {
    const cleaned = String(text || '')
      .replace(new RegExp('\\b' + pincode + '\\b', 'g'), ' ')
      .toLowerCase();
    const trolley = cleaned.match(/(\d+)\s*(?:trolley|trolleys|trali|tralia|ट्रॉली|ट्राली)/);
    if (trolley) {
      const n = Number(trolley[1]);
      if (n > 0 && n <= 500) return n * TROLLEY_BRICKS;
    }
    // "5 hajar / 5 हज़ार / 5k" -> 5000
    const hajar = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:hajar|hazaar|hazār|हज़ार|हजार|k\b)/);
    if (hajar) {
      const n = Number(hajar[1]) * 1000;
      if (n >= 100 && n <= 10000000) return Math.round(n);
    }
    const num = cleaned.match(/(\d[\d,]*(?:\.\d+)?)/);
    if (!num) return 0;
    const n = Number(num[1].replace(/,/g, ''));
    if (!Number.isFinite(n) || n < 1 || n > 10000000) return 0;
    // A bare 6-digit number is almost certainly a pincode, not a brick count.
    if (/^\d{6}$/.test(num[1]) && !/(?:brick|pcs|pieces|eent|ईंट|टुकड़े|तुकड़े)/.test(cleaned)) return 0;
    return Math.round(n);
  }

  function formatNum(n) {
    return Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function formatRupee(n) {
    return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  // ── Intent detection (multi-label: one message can ask several things) ───
  function detectIntents(text) {
    const s = String(text || '').toLowerCase();
    const n = romanNormalize(s);
    const has = (re) => re.test(s) || re.test(n);
    const intents = {};

    intents.greeting = has(/^(?:hi|hello|hey|namaste|नमस्ते|नमस्कार|सलाम|good\s+(?:morning|afternoon|evening))\b/);
    intents.thanks = has(/\b(?:thank|thanks|धन्यवाद|शुक्रिया|shukriya)\b/);
    intents.allRates = has(/\b(?:all\s+(?:the\s+)?(?:rates|prices)|rate\s*(?:list|card)|price\s*list|सभी\s+(?:रेट|कीमत|दाम)|सब\s+(?:रेट|भाव)|पूरी\s+सूची|full\s+list)\b/);
    intents.price = has(/\b(?:rate|rates|price|prices|cost|kitna|kitne|kya\s+hai|bhav|bhaw|dam|paisa|रेट|कीमत|भाव|दाम|कितना|कितने|मूल्य|₹|rs\.?|rupee)\b/);
    intents.minOrder = has(/\b(?:minimum|min\.?\s*order|lowest|least|न्यूनतम|कम\s+से\s+कम|कितने\s+कम|सबसे\s+कम|min\s+qty)\b/);
    intents.delivery = has(/\b(?:deliver|delivery|dispatch|transport|ship|supply|trolley|trali|eta|डिलीवरी|डिलिवरी|पहुँच|पहुंच|भेज|same.?day|आज|कब\s+मिले|मिलेगा|milta|milega)\b/);
    intents.location = has(/\b(?:location|address|where|yard|factory|plant|newada|jalalpur|कहाँ|कहां|किधर|पता|स्थान|भट्ठा|कारखाना)\b/);
    intents.contact = has(/\b(?:phone|call|contact|mobile|number|manager|नंबर|फोन|कॉल|संपर्क|मैनेजर)\b/);
    intents.stock = has(/\b(?:stock|available|availability|ready|स्टॉक|स्टक|उपलब्ध|मौजूद)\b/);
    intents.spec = has(/\b(?:size|dimension|grade|quality|isi|certif|माप|आकार|गुणवत्ता|ग्रेड|आईएसआई)\b/);
    intents.discount = has(/\b(?:discount|coupon|offer|off|bulk|wholesale|छूट|कूपन|ऑफर|सस्ता|थोक|डिस्काउंट)\b/);
    intents.estimate = has(/\b(?:estimate|estimator|calculator|calculate|how\s+many|wall|boundary|house|अंदाजा|अनुमान|गणना|कैलकुलेटर|दीवार|देयार|भवन|घर|कितनी\s+ईंट)\b/);
    intents.order = has(/\b(?:order|buy|purchase|cart|whatsapp|ऑर्डर|खरीद|खरीदना|कार्ट|whatsapp)\b/);
    intents.help = has(/\b(?:help|options|what\s+can\s+you|मदद|क्या\s+कर\s+सकते|सहायता)\b/);

    // If the user only typed a product name and a quantity, treat as a price/total query.
    if (!intents.price && !intents.delivery && !intents.minOrder && !intents.order && extractQuantity(s, extractPincode(s)) >= 100) {
      intents.price = true;
    }
    return intents;
  }

  function deliveryText(lang, pincode, trolleys) {
    if (pincode && PINCODE_MAP && PINCODE_MAP[pincode]) {
      const res = typeof checkPincodeDelivery === 'function'
        ? checkPincodeDelivery(pincode, Math.max(1, Math.ceil((trolleys || TROLLEY_BRICKS) / TROLLEY_BRICKS)), 'trolley')
        : null;
      if (res && res.found) {
        let eta = res.eta;
        if (/Priority/i.test(eta)) eta = ct('eta.priority', lang);
        else if (/Same-Day/i.test(eta)) eta = ct('eta.sameDay', lang);
        else if (/Next-Day/i.test(eta)) eta = ct('eta.nextDay', lang);
        let access = res.accessNotice;
        if (/18ft/i.test(access)) access = ct('access.truck', lang);
        else if (/10ft/i.test(access)) access = ct('access.trolley', lang);
        const charge = res.charge === 0 ? ct('deliveryFree', lang) : formatRupee(res.charge);
        return ct('deliveryPincode', lang, {
          pin: pincode, area: res.area, zone: res.zone, km: res.km,
          eta: String(eta).replace(/^[^\w\u0900-\u097F]+\s*/, ''),
          charge, access: String(access)
        });
      }
    }
    if (pincode && /^\d{6}$/.test(pincode)) {
      return ct('deliveryUnknownPin', lang, { pin: pincode });
    }
    return ct('deliveryCoverage', lang);
  }

  function answer(message, context, langOverride) {
    const msg = String(message || '').trim();
    const ctx = context && typeof context === 'object' ? { ...context } : {};
    const lang = langOverride || detectLanguage(msg);
    const intents = detectIntents(msg);
    const pincode = extractPincode(msg) || ctx.pincode || '';
    if (pincode) ctx.pincode = pincode;
    const product = resolveProduct(msg, ctx);
    if (product) ctx.productId = product.id;
    const qty = extractQuantity(msg, extractPincode(msg));
    const blocks = [];

    const rateLine = (p) => ct('rateLine', lang, {
      name: productName(p, lang), rate: formatRupee(p.price)
    });
    const allRates = () => ct('rateHeader', lang) + '\n' +
      productsList().map(rateLine).join('\n');

    // 1) Price / total calculation
    if (intents.price) {
      if (intents.allRates || !product) {
        blocks.push(allRates());
      } else {
        let line = ct('rateProduct', lang, { name: productName(product, lang), rate: formatRupee(product.price) });
        if (product.trolleyPrice) {
          line += '\n' + ct('trolleyLine', lang, { price: formatRupee(product.trolleyPrice) });
        }
        blocks.push(line);
      }
      if (qty >= 1 && product) {
        const total = qty * Number(product.price);
        const trolleys = Math.max(1, Math.ceil(qty / TROLLEY_BRICKS));
        blocks.push(ct('rateTotal', lang, {
          qty: formatNum(qty), rate: formatRupee(product.price),
          total: formatRupee(total), trolleys: formatNum(trolleys)
        }));
      } else if (qty >= 1 && !product) {
        blocks.push(ct('askGradeTotal', lang, { qty: formatNum(qty) }));
      }
      blocks.push(ct('rateNote', lang));
    }

    // 2) Delivery
    if (intents.delivery) {
      blocks.push(deliveryText(lang, pincode, qty));
    }

    // 3) Minimum order
    if (intents.minOrder) {
      blocks.push(product
        ? ct('minOrder', lang, { name: productName(product, lang), n: formatNum(product.minOrder || 100) })
        : ct('minOrderAll', lang));
    }

    // 4) Yard location
    if (intents.location) {
      blocks.push(ct('location', lang));
    }

    // 5) Contact
    if (intents.contact) {
      blocks.push(ct('contact', lang));
    }

    // 6) Stock
    if (intents.stock) {
      blocks.push(product
        ? ct('stock', lang, { name: productName(product, lang), stock: product.stockText || '' })
        : ct('stockAll', lang));
    }

    // 7) Grade / size / quality
    if (intents.spec) {
      blocks.push(product
        ? ct('spec', lang, {
          name: productName(product, lang), size: product.size || '',
          cert: product.certified ? ct('certified', lang) : ct('notCertified', lang)
        })
        : ct('specAll', lang));
    }

    // 8) Discounts / coupons (published values only)
    if (intents.discount) {
      blocks.push(ct('discount', lang));
    }

    // 9) Estimator
    if (intents.estimate) {
      blocks.push(ct('estimate', lang));
    }

    // 10) Ordering
    if (intents.order && !intents.contact) {
      blocks.push(ct('order', lang));
    }

    // 11) Greetings / thanks / help
    if (intents.thanks && blocks.length === 0) {
      blocks.push(ct('thanks', lang));
    } else if (intents.greeting && blocks.length === 0) {
      blocks.push(ct('help', lang));
    } else if (intents.help && blocks.length === 0) {
      blocks.push(ct('help', lang));
    }

    if (blocks.length === 0) {
      blocks.push(ct('unknown', lang) + '\n' + ct('callOffer', lang));
    }

    const text = blocks.length > 1
      ? blocks.map((b, i) => (i + 1) + ') ' + b).join('\n\n')
      : blocks[0];

    // Contextual quick-reply suggestions in the user's language.
    const chips = [];
    if (product) {
      chips.push({ label: ct('chipProductRate', lang, { name: productName(product, lang) }), message: productName(product, 'en') + ' rate' });
      chips.push({ label: ct('chipProductDelivery', lang), message: productName(product, 'en') + ' delivery' });
      chips.push({ label: ct('chipMinOrder', lang), message: 'minimum order' });
    } else {
      chips.push({ label: ct('chipAllRates', lang), message: 'all brick rates' });
      chips.push({ label: ct('chipDelivery', lang), message: 'delivery coverage' });
      chips.push({ label: ct('chipMinOrder', lang), message: 'minimum order' });
    }
    chips.push({ label: ct('chipManager', lang), message: 'call manager' });

    return { text, lang, context: ctx, intents: Object.keys(intents).filter(k => intents[k]), chips };
  }

  const engine = {
    answer, detectLanguage, resolveProduct, extractQuantity, extractPincode,
    detectIntents, deliveryText, formatNum, formatRupee, productName, ct,
    TROLLEY_BRICKS, PHONE, WA_NUMBER
  };
  root.GBChatEngine = engine;
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
})(typeof window !== 'undefined' ? window : globalThis);

// ═══════════════════════════════════════════════════════════════════════════
// BROWSER UI LAYER
// ═══════════════════════════════════════════════════════════════════════════
if (typeof document !== 'undefined') {
  const chatEl = (id) => document.getElementById(id);

  const GBChat = {
    history: [],
    context: {},
    pending: false,
    minimized: false,
    endpoint: (function () {
      const meta = document.querySelector('meta[name="gb-chat-endpoint"]');
      return meta ? (meta.getAttribute('content') || '').trim() : '';
    })(),
    language: function () {
      return (document.documentElement.getAttribute('lang') || 'en').toLowerCase().startsWith('hi') ? 'hi' : 'en';
    }
  };
  window.GBChat = GBChat;

  function chatT(key, lang, vars) {
    const val = GBChatEngine.ct(key, lang || GBChat.language(), vars);
    return val || (typeof t === 'function' ? t('chat.' + key, vars) : key);
  }

  function toggleChatbot(force) {
    const box = chatEl('chatbotBox');
    const wrap = chatEl('chatbotWrap');
    if (!box || !wrap) return;
    const willOpen = typeof force === 'boolean' ? force : !box.classList.contains('open');
    GBChat.minimized = false;
    box.classList.remove('minimized');
    if (willOpen && typeof closeAllPopups === 'function') closeAllPopups('chatbotWrap');
    box.classList.toggle('open', willOpen);
    wrap.classList.toggle('open', willOpen);
    wrap.setAttribute('aria-hidden', String(!willOpen));
    document.body.classList.toggle('gb-chat-open', willOpen);
    if (willOpen) {
      if (typeof overlayLock === 'function') overlayLock();
      if (navigator.vibrate) { try { navigator.vibrate(30); } catch (_) {} }
      if (typeof renderChatQuickReplies === 'function') renderChatQuickReplies();
      setTimeout(() => chatEl('chatInput')?.focus({ preventScroll: true }), 200);
    } else if (typeof overlayUnlock === 'function') {
      overlayUnlock();
    }
  }

  function minimizeChatbot() {
    const box = chatEl('chatbotBox');
    if (box) box.classList.add('minimized');
    GBChat.minimized = true;
    const btn = box?.querySelector('[data-chat-minimize]');
    if (btn) {
      btn.setAttribute('aria-label', chatT('restore', GBChat.language()));
      btn.setAttribute('title', chatT('restore', GBChat.language()));
      btn.setAttribute('data-chat-minimize', 'restore');
      const glyph = btn.querySelector('[data-min-icon]');
      if (glyph) glyph.textContent = '+';
    }
  }

  function restoreChatbot() {
    const box = chatEl('chatbotBox');
    if (box) box.classList.remove('minimized');
    GBChat.minimized = false;
    const btn = box?.querySelector('[data-chat-minimize]');
    if (btn) {
      btn.setAttribute('aria-label', chatT('minimize', GBChat.language()));
      btn.setAttribute('title', chatT('minimize', GBChat.language()));
      btn.setAttribute('data-chat-minimize', 'minimize');
      const glyph = btn.querySelector('[data-min-icon]');
      if (glyph) glyph.textContent = '−';
    }
    setTimeout(() => chatEl('chatInput')?.focus({ preventScroll: true }), 60);
  }

  function toggleChatMinimize() {
    if (GBChat.minimized) restoreChatbot(); else minimizeChatbot();
  }

  function openWhatsAppBhattaManager() {
    const lang = GBChat.language();
    const who = typeof user !== 'undefined' && user && user.name ? '\n' + user.name : '';
    const msg = chatT('waManager', lang, { who });
    const url = 'https://wa.me/' + GBChatEngine.WA_NUMBER + '?text=' + encodeURIComponent(msg);
    window.open(url, '_blank', 'noopener');
  }

  function appendChatMsg(text, role) {
    const box = chatEl('chatMessages');
    if (!box) return;
    const div = document.createElement('div');
    div.className = 'chat-msg ' + (role === 'user' ? 'user' : 'bot');
    div.style.whiteSpace = 'pre-line';
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function clearChat() {
    const box = chatEl('chatMessages');
    if (box) box.innerHTML = '';
    GBChat.history = [];
    GBChat.context = {};
    GBChat.pending = false;
    appendChatMsg(typeof t === 'function' ? t('chat.greeting') : 'Namaste! How can I help you today?', 'bot');
    renderChatQuickReplies();
    setSendEnabled(true);
    chatEl('chatInput')?.focus({ preventScroll: true });
  }

  function renderChatQuickReplies(chips) {
    const row = document.querySelector('#chatbotBox .chatbot-chips');
    if (!row) return;
    const lang = GBChat.language();
    const base = [
      { label: chatT('chipAllRates', lang), message: 'all brick rates' },
      { label: chatT('chipDelivery', lang), message: 'delivery coverage' },
      { label: chatT('chipEstimate', lang), message: 'calculate wall bricks' },
      { label: chatT('chipManager', lang), action: 'wa' }
    ];
    const list = (chips && chips.length ? chips : base).slice(0, 4);
    row.innerHTML = '';
    list.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chat-chip' + (item.action === 'wa' ? ' chat-chip--wa' : '');
      b.textContent = item.label;
      b.setAttribute('aria-label', item.label);
      b.addEventListener('click', () => {
        if (item.action === 'wa') openWhatsAppBhattaManager();
        else sendChatChip(item.message);
      });
      row.appendChild(b);
    });
  }

  function setSendEnabled(on) {
    const btn = chatEl('chatSendBtn');
    const input = chatEl('chatInput');
    if (btn) btn.disabled = !on;
    if (input) input.setAttribute('aria-busy', String(!on));
  }

  function showTyping() {
    removeTyping();
    const box = chatEl('chatMessages');
    if (!box) return;
    const div = document.createElement('div');
    div.id = 'chatTyping';
    div.className = 'chat-typing';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML = '<div class="chat-dot"></div><div class="chat-dot"></div><div class="chat-dot"></div>';
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function removeTyping() { chatEl('chatTyping')?.remove(); }

  function finishTurn(reply, chips, lang) {
    GBChat.history.push({ role: 'assistant', content: reply });
    GBChat.pending = false;
    setSendEnabled(true);
    renderChatQuickReplies(chips);
    removeTyping();
  }

  function showChatError(text, lang) {
    const box = chatEl('chatMessages');
    if (box) {
      const div = document.createElement('div');
      div.className = 'chat-msg bot chat-msg--error';
      div.setAttribute('role', 'alert');
      div.textContent = text;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    }
    GBChat.pending = false;
    setSendEnabled(true);
    removeTyping();
  }

  async function replyFromBackend(msg, lang) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(GBChat.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, history: GBChat.history.slice(-10), language: lang }),
        signal: controller.signal
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const reply = (data.reply || data.message || data.choices?.[0]?.message?.content || '').trim();
      if (!reply) {
        showChatError(chatT('emptyReply', lang), lang);
        return;
      }
      appendChatMsg(reply, 'bot');
      finishTurn(reply, null, lang);
    } catch (err) {
      showChatError(err.name === 'AbortError' ? chatT('timeoutError', lang) : chatT('reachError', lang), lang);
    } finally {
      clearTimeout(timer);
    }
  }

  function sendChat() {
    const input = chatEl('chatInput');
    const msg = (input?.value || '').trim();
    if (!msg || GBChat.pending) return;
    if (input) input.value = '';
    if (typeof toggleChatbot === 'function' && !chatEl('chatbotBox')?.classList.contains('open')) toggleChatbot(true);
    appendChatMsg(msg, 'user');
    GBChat.history.push({ role: 'user', content: msg });
    GBChat.pending = true;
    setSendEnabled(false);
    showTyping();

    const lang = GBChatEngine.detectLanguage(msg);
    if (GBChat.endpoint) {
      replyFromBackend(msg, lang);
      return;
    }
    setTimeout(() => {
      removeTyping();
      const res = GBChatEngine.answer(msg, GBChat.context, lang);
      appendChatMsg(res.text, 'bot');
      finishTurn(res.text, res.chips, res.lang);
    }, 380);
  }

  function sendChatChip(text) {
    if (typeof toggleChatbot === 'function') toggleChatbot(true);
    const input = chatEl('chatInput');
    if (input) input.value = text;
    sendChat();
  }

  function refreshChatbotLanguage() {
    const lang = GBChat.language();
    const wrap = chatEl('chatbotWrap');
    if (wrap) wrap.setAttribute('aria-label', typeof t === 'function' ? t('chat.title') : 'Kiln Assistant');
    const minBtn = document.querySelector('[data-chat-minimize]');
    if (minBtn) {
      const key = GBChat.minimized ? 'restore' : 'minimize';
      minBtn.setAttribute('aria-label', chatT(key, lang));
      minBtn.setAttribute('title', chatT(key, lang));
    }
    const sendBtn = chatEl('chatSendBtn');
    if (sendBtn) {
      sendBtn.setAttribute('aria-label', typeof t === 'function' ? t('chat.sendAria') : 'Send message');
      sendBtn.setAttribute('title', typeof t === 'function' ? t('chat.sendAria') : 'Send message');
    }
    renderChatQuickReplies();
  }

  window.toggleChatbot = toggleChatbot;
  window.minimizeChatbot = minimizeChatbot;
  window.restoreChatbot = restoreChatbot;
  window.toggleChatMinimize = toggleChatMinimize;
  window.clearChat = clearChat;
  window.sendChat = sendChat;
  window.sendChatChip = sendChatChip;
  window.openWhatsAppBhattaManager = openWhatsAppBhattaManager;
  window.refreshChatbotLanguage = refreshChatbotLanguage;

  // Keep the greeting in sync on initial load and when the site language changes.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      const msg = chatEl('chatMessages')?.querySelector('.chat-msg.bot');
      if (msg && typeof t === 'function') msg.textContent = t('chat.greeting');
      refreshChatbotLanguage();
    });
  } else {
    refreshChatbotLanguage();
  }
}
