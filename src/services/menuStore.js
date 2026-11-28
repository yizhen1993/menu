const fs = require('fs');
const path = require('path');

function getDataFile() {
  const dir = path.resolve(process.cwd(), process.env.DATA_DIR || './data');
  return path.join(dir, 'menu-store.json');
}

function slugify(text) {
  return String(text || 'merchant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || `store-${Date.now()}`;
}

function makeId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildStarterCatalog(cuisine = 'Cafe & Kopitiam', name = 'New Merchant') {
  const mods = [
    {
      id: 'mod-size',
      name: 'Portion / Cup Size',
      required: true,
      multiSelect: false,
      maxSelect: 1,
      options: [
        { id: 'opt-reg', label: 'Regular', priceDelta: 0, available: true },
        { id: 'opt-lrg', label: 'Large Upsize', priceDelta: 3.0, available: true }
      ]
    },
    {
      id: 'mod-temp',
      name: 'Temperature & Sugar',
      required: false,
      multiSelect: false,
      maxSelect: 1,
      options: [
        { id: 'opt-iced-std', label: 'Iced (Normal Sugar)', priceDelta: 1.0, available: true },
        { id: 'opt-iced-less', label: 'Iced (Less Sugar)', priceDelta: 1.0, available: true },
        { id: 'opt-hot', label: 'Hot Brew', priceDelta: 0, available: true }
      ]
    },
    {
      id: 'mod-addons',
      name: 'Extra Toppings & Sides',
      required: false,
      multiSelect: true,
      maxSelect: 3,
      options: [
        { id: 'opt-egg', label: 'Soft-Boiled Onsen Egg', priceDelta: 2.5, available: true },
        { id: 'opt-cheese', label: 'Whipped Cheese Foam', priceDelta: 3.5, available: true },
        { id: 'opt-wedges', label: 'Crispy Side Fries', priceDelta: 5.5, available: true }
      ]
    }
  ];

  const categories = [
    { id: 'cat-sig', name: 'Chef Signatures', icon: '🔥', description: `Must-try house favorites at ${name}`, sortOrder: 1, scheduleId: 'all-day', active: true },
    { id: 'cat-mains', name: 'Hot Mains & Bowls', icon: '🍲', description: 'Cooked fresh to order', sortOrder: 2, scheduleId: 'lunch', active: true },
    { id: 'cat-drinks', name: 'Specialty Drinks', icon: '☕', description: 'Barista brewed & iced refreshers', sortOrder: 3, scheduleId: 'all-day', active: true },
    { id: 'cat-desserts', name: 'Toast & Desserts', icon: '🥐', description: 'Sweet pairings & bakery bites', sortOrder: 4, scheduleId: 'breakfast', active: true }
  ];

  const items = [
    {
      id: makeId('item'),
      categoryId: 'cat-sig',
      name: `${name.split(' ')[0]} Signature Platter`,
      price: 18.9,
      compareAtPrice: 22.9,
      description: `House-favorite ${cuisine} platter prepared fresh with aromatic herbs & house sauce.`,
      emoji: '🍛',
      imageUrl: '',
      tags: ['Popular', 'Halal'],
      modifierGroupIds: ['mod-size', 'mod-addons'],
      available: true,
      stockCount: 45,
      sortOrder: 1
    },
    {
      id: makeId('item'),
      categoryId: 'cat-drinks',
      name: 'Artisan Iced Latte',
      price: 10.9,
      compareAtPrice: null,
      description: 'Double ristretto espresso poured over velvety chilled milk.',
      emoji: '🧋',
      imageUrl: '',
      tags: ['Popular', 'Veg'],
      modifierGroupIds: ['mod-size', 'mod-temp', 'mod-addons'],
      available: true,
      stockCount: 80,
      sortOrder: 2
    },
    {
      id: makeId('item'),
      categoryId: 'cat-desserts',
      name: 'Crispy Kaya Butter Croissant',
      price: 8.5,
      compareAtPrice: 9.9,
      description: 'Flaky golden butter pastry filled with pandan kaya & sea-salt butter.',
      emoji: '🥐',
      imageUrl: '',
      tags: ['Veg', 'Halal'],
      modifierGroupIds: ['mod-addons'],
      available: true,
      stockCount: 30,
      sortOrder: 3
    }
  ];

  const vouchers = [
    { id: makeId('vch'), code: 'WELCOME10', title: '10% Off First QR Order', discountType: 'percent', value: 10, minSpend: 15, active: true },
    { id: makeId('vch'), code: 'SAVE5', title: 'RM5 Instant Rebate (Min RM35)', discountType: 'fixed', value: 5, minSpend: 35, active: true }
  ];

  const schedules = [
    { id: 'all-day', name: 'All-Day Classics', start: '00:00', end: '23:59', active: true },
    { id: 'breakfast', name: 'Breakfast & Kopi', start: '07:00', end: '11:30', active: true },
    { id: 'lunch', name: 'Lunch Power Bowls', start: '11:30', end: '15:30', active: true }
  ];

  return { mods, categories, items, vouchers, schedules };
}

function seedMerchants() {
  const now = Date.now();
  const kopitiamMods = [
    {
      id: 'mod-kopi-temp',
      name: 'Brew Temperature',
      required: true,
      multiSelect: false,
      maxSelect: 1,
      options: [
        { id: 'hot', label: 'Hot (Panas)', priceDelta: 0, available: true },
        { id: 'iced', label: 'Iced (Peng)', priceDelta: 1.2, available: true }
      ]
    },
    {
      id: 'mod-kopi-sweet',
      name: 'Sweetness & Milk',
      required: false,
      multiSelect: false,
      maxSelect: 1,
      options: [
        { id: 'std', label: 'Classic Nanyang', priceDelta: 0, available: true },
        { id: 'siew-dai', label: 'Siew Dai (Less Sweet)', priceDelta: 0, available: true },
        { id: 'kosong', label: 'Kosong (Zero Sugar)', priceDelta: 0, available: true },
        { id: 'c', label: 'Kopi C (Evaporated Milk)', priceDelta: 0.8, available: true }
      ]
    },
    {
      id: 'mod-nasi-addon',
      name: 'Nanyang Add-Ons',
      required: false,
      multiSelect: true,
      maxSelect: 4,
      options: [
        { id: 'egg-half', label: '2 Half-Boiled Kampung Eggs', priceDelta: 3.5, available: true },
        { id: 'ayam', label: 'Extra Crispy Berempah Wing', priceDelta: 6.5, available: true },
        { id: 'sambal', label: 'Extra House Sambal', priceDelta: 1.5, available: true },
        { id: 'soup', label: 'Clear Herbal Chicken Soup', priceDelta: 2.5, available: true }
      ]
    }
  ];

  const m1 = {
    id: 'm-kopipeng',
    slug: 'kopipeng-kopitiam',
    name: 'KopiPeng Heritage Kopitiam',
    tagline: 'Charcoal-roasted Nanyang kopi, crispy kaya toast & Hainanese classics',
    cuisine: 'Malaysian Kopitiam',
    city: 'Kuala Lumpur · Bangsar South',
    currency: 'RM',
    accentColor: '#FF5A1F',
    logoEmoji: '☕',
    plan: 'Enterprise',
    status: 'active',
    rating: 4.9,
    prepTimeMin: 10,
    tableCount: 14,
    serviceChargePct: 10,
    taxPct: 6,
    deliveryFee: 5.0,
    openHours: '07:30 - 22:00',
    channels: { dineIn: true, pickup: true, delivery: true },
    payments: ['DuitNow QR', 'Touch \'n Go eWallet', 'Visa / Mastercard', 'Pay at Counter'],
    features: { qrOrdering: true, kds: true, loyalty: true, aiAssistant: true, vouchers: true, scheduler: true },
    schedules: [
      { id: 'all-day', name: 'All-Day Heritage', start: '00:00', end: '23:59', active: true },
      { id: 'breakfast', name: 'Morning Toast Bar', start: '07:30', end: '11:30', active: true },
      { id: 'lunch', name: 'Wok & Rice Hours', start: '11:00', end: '21:30', active: true }
    ],
    categories: [
      { id: 'cat-toast', name: 'Charcoal Kaya Toast & Eggs', icon: '🍞', description: 'Morning staples grilled over charcoal', sortOrder: 1, scheduleId: 'breakfast', active: true },
      { id: 'cat-rice', name: 'Rice & Curry Laksa', icon: '🍛', description: 'Hearty Nanyang mains cooked fresh', sortOrder: 2, scheduleId: 'lunch', active: true },
      { id: 'cat-kopi', name: 'KopiPeng Brew Bar', icon: '☕', description: 'Signature Hainanese coffee & teh tarik', sortOrder: 3, scheduleId: 'all-day', active: true },
      { id: 'cat-bites', name: 'Snacks & Kuih', icon: '🥟', description: 'Crispy teatime sharing plates', sortOrder: 4, scheduleId: 'all-day', active: true }
    ],
    modifierGroups: kopitiamMods,
    items: [
      {
        id: 'item-kp-1', categoryId: 'cat-toast', name: 'Signature Kaya Butter Toast Set',
        price: 9.9, compareAtPrice: 11.9,
        description: 'Crisp toasted Hainanese bread layered with house pandan kaya & cold salted butter, served with 2 soft-boiled eggs.',
        emoji: '🍞', imageUrl: '', tags: ['Popular', 'Halal', 'Veg'],
        modifierGroupIds: ['mod-nasi-addon'], available: true, stockCount: 60, sortOrder: 1
      },
      {
        id: 'item-kp-2', categoryId: 'cat-rice', name: 'Nasi Lemak Ayam Berempah',
        price: 16.9, compareAtPrice: 19.5,
        description: 'Fragrant coconut pandan rice, spiced crispy chicken thigh, anchovies, roasted peanuts & sweet spicy sambal.',
        emoji: '🍗', imageUrl: '', tags: ['Popular', 'Spicy', 'Halal'],
        modifierGroupIds: ['mod-nasi-addon'], available: true, stockCount: 42, sortOrder: 2
      },
      {
        id: 'item-kp-3', categoryId: 'cat-rice', name: 'Nyonya Curry Laksa Mee',
        price: 15.5, compareAtPrice: null,
        description: 'Rich coconut curry broth simmered 4 hours with tau pok, cockles, shredded chicken & boiled egg.',
        emoji: '🍜', imageUrl: '', tags: ['Spicy', 'Halal'],
        modifierGroupIds: ['mod-nasi-addon'], available: true, stockCount: 34, sortOrder: 3
      },
      {
        id: 'item-kp-4', categoryId: 'cat-kopi', name: 'KopiPeng Signature Peng',
        price: 6.5, compareAtPrice: null,
        description: 'Velvety Nanyang dark-roast espresso sweetened with condensed milk and shaken over crushed ice.',
        emoji: '🧋', imageUrl: '', tags: ['Popular', 'Halal', 'Veg'],
        modifierGroupIds: ['mod-kopi-temp', 'mod-kopi-sweet'], available: true, stockCount: 120, sortOrder: 4
      },
      {
        id: 'item-kp-5', categoryId: 'cat-kopi', name: 'Uji Matcha Espresso Dirty',
        price: 12.9, compareAtPrice: 14.5,
        description: 'Ceremonial Kyoto matcha layered over chilled oat milk and topped with a caramelised kopi shot.',
        emoji: '🍵', imageUrl: '', tags: ['Halal', 'Veg'],
        modifierGroupIds: ['mod-kopi-temp', 'mod-kopi-sweet'], available: true, stockCount: 40, sortOrder: 5
      },
      {
        id: 'item-kp-6', categoryId: 'cat-bites', name: 'Golden Curry Puff Trio',
        price: 8.5, compareAtPrice: null,
        description: 'Flaky spiral pastry stuffed with curried potato, caramelised onion & diced egg.',
        emoji: '🥟', imageUrl: '', tags: ['Halal', 'Spicy'],
        modifierGroupIds: ['mod-nasi-addon'], available: true, stockCount: 28, sortOrder: 6
      }
    ],
    vouchers: [
      { id: 'vch-kp-1', code: 'KOPI10', title: '10% Off All QR Dine-In Orders', discountType: 'percent', value: 10, minSpend: 15, active: true },
      { id: 'vch-kp-2', code: 'TEATIME5', title: 'RM5 Off Orders Above RM30', discountType: 'fixed', value: 5, minSpend: 30, active: true }
    ],
    members: [
      { id: 'mem-1', phone: '0123456789', name: 'Jason Tan', points: 420, tier: 'Gold', visits: 14, totalSpent: 486.5 },
      { id: 'mem-2', phone: '0198882211', name: 'Mei Ling', points: 185, tier: 'Silver', visits: 6, totalSpent: 198.0 }
    ],
    orders: [
      {
        id: 'ord-seed-1', orderNo: '#KP-1041', channel: 'dine-in', tableNo: 'T03',
        customerName: 'Jason Tan', customerPhone: '0123456789', paymentMethod: 'DuitNow QR',
        items: [
          {
            itemId: 'item-kp-2', name: 'Nasi Lemak Ayam Berempah', qty: 1, unitPrice: 16.9,
            modifiers: [{ groupName: 'Nanyang Add-Ons', label: 'Extra House Sambal', priceDelta: 1.5 }],
            note: 'Less rice please', lineTotal: 18.4
          },
          {
            itemId: 'item-kp-4', name: 'KopiPeng Signature Peng', qty: 2, unitPrice: 6.5,
            modifiers: [{ groupName: 'Brew Temperature', label: 'Iced (Peng)', priceDelta: 1.2 }],
            note: '', lineTotal: 15.4
          }
        ],
        voucherCode: '', discount: 0, subtotal: 33.8, serviceCharge: 3.38, tax: 2.03, deliveryFee: 0, total: 39.21,
        status: 'preparing', earnedPoints: 39, createdAt: now - 4 * 60000, updatedAt: now - 2 * 60000
      },
      {
        id: 'ord-seed-2', orderNo: '#KP-1042', channel: 'pickup', tableNo: 'Pickup',
        customerName: 'Mei Ling', customerPhone: '0198882211', paymentMethod: 'Touch \'n Go eWallet',
        items: [
          {
            itemId: 'item-kp-1', name: 'Signature Kaya Butter Toast Set', qty: 2, unitPrice: 9.9,
            modifiers: [], note: 'Extra crispy toast', lineTotal: 19.8
          }
        ],
        voucherCode: 'KOPI10', discount: 1.98, subtotal: 19.8, serviceCharge: 0, tax: 1.07, deliveryFee: 0, total: 18.89,
        status: 'ready', earnedPoints: 18, createdAt: now - 9 * 60000, updatedAt: now - 1 * 60000
      }
    ],
    createdAt: now - 86400000 * 14
  };

  const sakuraCat = buildStarterCatalog('Japanese Ramen & Matcha', 'Sakura Ramen Bar');
  sakuraCat.categories = [
    { id: 'cat-ramen', name: 'Slow-Simmered Ramen', icon: '🍜', description: '18-hour pork & kombu broths', sortOrder: 1, scheduleId: 'all-day', active: true },
    { id: 'cat-don', name: 'Aburi Donburi', icon: '🍚', description: 'Torch-seared rice bowls', sortOrder: 2, scheduleId: 'lunch', active: true },
    { id: 'cat-matcha', name: 'Kyoto Matcha & Sake', icon: '🍵', description: 'Whisked Uji green tea drinks', sortOrder: 3, scheduleId: 'all-day', active: true }
  ];
  sakuraCat.mods = [
    {
      id: 'mod-firmness', name: 'Noodle Firmness', required: true, multiSelect: false, maxSelect: 1,
      options: [
        { id: 'hard', label: 'Katame (Firm)', priceDelta: 0, available: true },
        { id: 'normal', label: 'Futsu (Standard)', priceDelta: 0, available: true },
        { id: 'soft', label: 'Yawarakame (Soft)', priceDelta: 0, available: true }
      ]
    },
    {
      id: 'mod-ramen-extra', name: 'Ramen Toppings', required: false, multiSelect: true, maxSelect: 4,
      options: [
        { id: 'ajitama', label: 'Ajitama Ramen Egg', priceDelta: 3.5, available: true },
        { id: 'chashu', label: '2pc Aburi Chashu', priceDelta: 7.0, available: true },
        { id: 'nori', label: 'Crispy Roasted Nori (4pc)', priceDelta: 2.0, available: true }
      ]
    }
  ];
  sakuraCat.items = [
    {
      id: 'item-sk-1', categoryId: 'cat-ramen', name: 'Black Garlic Tonkotsu Ramen',
      price: 26.9, compareAtPrice: 29.9,
      description: 'Creamy Hakata pork bone broth finished with charred garlic mayu oil, chashu & springy noodles.',
      emoji: '🍜', imageUrl: '', tags: ['Popular'],
      modifierGroupIds: ['mod-firmness', 'mod-ramen-extra'], available: true, stockCount: 38, sortOrder: 1
    },
    {
      id: 'item-sk-2', categoryId: 'cat-don', name: 'Mentaiko Salmon Aburi Don',
      price: 29.5, compareAtPrice: null,
      description: 'Flame-torched Norwegian salmon glazed in savory mentaiko cream over Koshihikari sushi rice.',
      emoji: '🍣', imageUrl: '', tags: ['Popular'],
      modifierGroupIds: ['mod-ramen-extra'], available: true, stockCount: 25, sortOrder: 2
    },
    {
      id: 'item-sk-3', categoryId: 'cat-matcha', name: 'Iced Strawberry Matcha Cloud',
      price: 14.5, compareAtPrice: null,
      description: 'Crushed Japanese strawberry compote, oat milk & whisked Uji matcha foam.',
      emoji: '🍓', imageUrl: '', tags: ['Popular', 'Veg'],
      modifierGroupIds: [], available: true, stockCount: 55, sortOrder: 3
    }
  ];

  const m2 = {
    id: 'm-sakura',
    slug: 'sakura-ramen',
    name: 'Sakura Ramen & Matcha Bar',
    tagline: 'Slow-simmered Hakata ramen, aburi donburi & ceremonial Uji matcha',
    cuisine: 'Japanese Ramen',
    city: 'Penang · George Town',
    currency: 'RM',
    accentColor: '#E11D48',
    logoEmoji: '🍜',
    plan: 'Pro',
    status: 'active',
    rating: 4.8,
    prepTimeMin: 14,
    tableCount: 10,
    serviceChargePct: 10,
    taxPct: 6,
    deliveryFee: 6.0,
    openHours: '11:00 - 23:00',
    channels: { dineIn: true, pickup: true, delivery: true },
    payments: ['DuitNow QR', 'GrabPay', 'Visa / Mastercard', 'Pay at Counter'],
    features: { qrOrdering: true, kds: true, loyalty: true, aiAssistant: true, vouchers: true, scheduler: true },
    schedules: sakuraCat.schedules,
    categories: sakuraCat.categories,
    modifierGroups: sakuraCat.mods,
    items: sakuraCat.items,
    vouchers: sakuraCat.vouchers,
    members: [],
    orders: [],
    createdAt: now - 86400000 * 9
  };

  const burgerCat = buildStarterCatalog('Craft Smash Burgers', 'Flame & Crumb');
  burgerCat.categories = [
    { id: 'cat-burgers', name: 'Wagyu Smash Burgers', icon: '🍔', description: 'Lacy-edge double seared patties', sortOrder: 1, scheduleId: 'all-day', active: true },
    { id: 'cat-sides', name: 'Loaded Fries & Shakes', icon: '🍟', description: 'Truffle fries & spun shakes', sortOrder: 2, scheduleId: 'all-day', active: true }
  ];
  burgerCat.items = [
    {
      id: 'item-fc-1', categoryId: 'cat-burgers', name: 'Truffle Double Wagyu Smash',
      price: 28.0, compareAtPrice: 32.0,
      description: 'Two seared Australian Wagyu beef patties, aged cheddar, black truffle aioli & brioche bun.',
      emoji: '🍔', imageUrl: '', tags: ['Popular', 'Halal'],
      modifierGroupIds: ['mod-size', 'mod-addons'], available: true, stockCount: 30, sortOrder: 1
    },
    {
      id: 'item-fc-2', categoryId: 'cat-sides', name: 'Parmesan Truffle Shoestring Fries',
      price: 13.5, compareAtPrice: null,
      description: 'Crisp shoestring fries tossed in white truffle oil & grated parmesan.',
      emoji: '🍟', imageUrl: '', tags: ['Veg', 'Halal'],
      modifierGroupIds: ['mod-addons'], available: true, stockCount: 50, sortOrder: 2
    }
  ];

  const m3 = {
    id: 'm-flame',
    slug: 'flame-burgers',
    name: 'Flame & Crumb Smash Burgers',
    tagline: 'Lacy Wagyu smash burgers, brioche buns & truffle shoestring fries',
    cuisine: 'Craft Burgers',
    city: 'Johor Bahru · Mount Austin',
    currency: 'RM',
    accentColor: '#D97706',
    logoEmoji: '🍔',
    plan: 'Starter',
    status: 'active',
    rating: 4.9,
    prepTimeMin: 12,
    tableCount: 8,
    serviceChargePct: 0,
    taxPct: 6,
    deliveryFee: 5.5,
    openHours: '11:30 - 23:30',
    channels: { dineIn: true, pickup: true, delivery: true },
    payments: ['DuitNow QR', 'Card', 'Pay at Counter'],
    features: { qrOrdering: true, kds: true, loyalty: true, aiAssistant: true, vouchers: true, scheduler: true },
    schedules: burgerCat.schedules,
    categories: burgerCat.categories,
    modifierGroups: burgerCat.mods,
    items: burgerCat.items,
    vouchers: burgerCat.vouchers,
    members: [],
    orders: [],
    createdAt: now - 86400000 * 4
  };

  return [m1, m2, m3];
}

class MenuStore {
  constructor() {
    this.merchants = [];
    this.loadFromDisk();
  }

  loadFromDisk() {
    const file = getDataFile();
    try {
      if (fs.existsSync(file)) {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (Array.isArray(raw.merchants) && raw.merchants.length > 0) {
          this.merchants = raw.merchants;
          return;
        }
      }
    } catch (err) {
      console.warn('[menuStore] Failed reading disk snapshot, seeding defaults:', err.message);
    }
    this.merchants = seedMerchants();
    this.saveToDisk();
  }

  saveToDisk() {
    const file = getDataFile();
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ merchants: this.merchants }, null, 2));
    } catch (err) {
      console.warn('[menuStore] Failed saving store:', err.message);
    }
  }

  listMerchantsSummary() {
    return this.merchants.map((m) => {
      const orders = m.orders || [];
      const paidOrders = orders.filter((o) => o.status !== 'cancelled');
      const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      return {
        id: m.id,
        slug: m.slug,
        name: m.name,
        tagline: m.tagline,
        cuisine: m.cuisine,
        city: m.city,
        currency: m.currency,
        accentColor: m.accentColor,
        logoEmoji: m.logoEmoji,
        plan: m.plan,
        status: m.status,
        rating: m.rating,
        tableCount: m.tableCount,
        itemCount: (m.items || []).length,
        categoryCount: (m.categories || []).length,
        orderCount: orders.length,
        activeOrderCount: orders.filter((o) => ['pending', 'preparing', 'ready'].includes(o.status)).length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        features: m.features,
        channels: m.channels,
        createdAt: m.createdAt
      };
    });
  }

  getMerchantBySlugOrId(slugOrId) {
    const key = String(slugOrId || '').trim().toLowerCase();
    return this.merchants.find((m) => m.slug.toLowerCase() === key || m.id.toLowerCase() === key) || null;
  }

  createMerchant(payload = {}) {
    const name = String(payload.name || '').trim().slice(0, 64);
    if (!name) throw new Error('Merchant name is required');
    let baseSlug = slugify(payload.slug || name);
    let slug = baseSlug;
    let n = 2;
    while (this.merchants.some((m) => m.slug === slug)) {
      slug = `${baseSlug}-${n++}`;
    }

    const cuisine = String(payload.cuisine || 'Cafe & Bistro').trim().slice(0, 48);
    const starter = buildStarterCatalog(cuisine, name);
    const merchant = {
      id: makeId('m'),
      slug,
      name,
      tagline: String(payload.tagline || `Freshly prepared ${cuisine} & QR self-ordering`).trim().slice(0, 120),
      cuisine,
      city: String(payload.city || 'Kuala Lumpur').trim().slice(0, 60),
      currency: String(payload.currency || 'RM').trim().slice(0, 6) || 'RM',
      accentColor: /^#[0-9a-f]{6}$/i.test(String(payload.accentColor || '')) ? payload.accentColor : '#FF5A1F',
      logoEmoji: String(payload.logoEmoji || '🍽️').trim().slice(0, 6) || '🍽️',
      plan: ['Starter', 'Pro', 'Enterprise'].includes(payload.plan) ? payload.plan : 'Pro',
      status: 'active',
      rating: 4.9,
      prepTimeMin: Math.max(3, Math.min(60, Number(payload.prepTimeMin) || 12)),
      tableCount: Math.max(1, Math.min(60, Number(payload.tableCount) || 10)),
      serviceChargePct: Math.max(0, Math.min(20, Number(payload.serviceChargePct ?? 10))),
      taxPct: Math.max(0, Math.min(20, Number(payload.taxPct ?? 6))),
      deliveryFee: Math.max(0, Number(payload.deliveryFee ?? 5.0)),
      openHours: String(payload.openHours || '09:00 - 22:00').slice(0, 32),
      channels: {
        dineIn: payload.channels?.dineIn !== false,
        pickup: payload.channels?.pickup !== false,
        delivery: payload.channels?.delivery !== false
      },
      payments: ['DuitNow QR', 'eWallet', 'Card', 'Pay at Counter'],
      features: {
        qrOrdering: true,
        kds: true,
        loyalty: true,
        aiAssistant: true,
        vouchers: true,
        scheduler: true,
        ...(payload.features || {})
      },
      schedules: starter.schedules,
      categories: starter.categories,
      modifierGroups: starter.mods,
      items: starter.items,
      vouchers: starter.vouchers,
      members: [],
      orders: [],
      createdAt: Date.now()
    };

    this.merchants.unshift(merchant);
    this.saveToDisk();
    return merchant;
  }

  updateMerchantMeta(slugOrId, patch = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    const textFields = ['name', 'tagline', 'cuisine', 'city', 'currency', 'accentColor', 'logoEmoji', 'openHours'];
    for (const f of textFields) {
      if (typeof patch[f] === 'string' && patch[f].trim()) {
        m[f] = patch[f].trim().slice(0, 120);
      }
    }
    if (['Starter', 'Pro', 'Enterprise'].includes(patch.plan)) m.plan = patch.plan;
    if (['active', 'suspended'].includes(patch.status)) m.status = patch.status;
    if (Number.isFinite(Number(patch.tableCount))) m.tableCount = Math.max(1, Math.min(99, Number(patch.tableCount)));
    if (Number.isFinite(Number(patch.prepTimeMin))) m.prepTimeMin = Math.max(1, Math.min(120, Number(patch.prepTimeMin)));
    if (Number.isFinite(Number(patch.serviceChargePct))) m.serviceChargePct = Math.max(0, Math.min(25, Number(patch.serviceChargePct)));
    if (Number.isFinite(Number(patch.taxPct))) m.taxPct = Math.max(0, Math.min(25, Number(patch.taxPct)));
    if (Number.isFinite(Number(patch.deliveryFee))) m.deliveryFee = Math.max(0, Number(patch.deliveryFee));
    if (patch.channels && typeof patch.channels === 'object') m.channels = { ...m.channels, ...patch.channels };
    if (patch.features && typeof patch.features === 'object') m.features = { ...m.features, ...patch.features };
    if (Array.isArray(patch.payments) && patch.payments.length > 0) m.payments = patch.payments.slice(0, 8);
    if (Array.isArray(patch.schedules)) m.schedules = patch.schedules;
    this.saveToDisk();
    return m;
  }

  deleteMerchant(slugOrId) {
    const idx = this.merchants.findIndex((m) => m.slug === slugOrId || m.id === slugOrId);
    if (idx === -1) return false;
    this.merchants.splice(idx, 1);
    this.saveToDisk();
    return true;
  }

  // Categories CRUD
  upsertCategory(slugOrId, catData = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    if (catData.id) {
      const existing = m.categories.find((c) => c.id === catData.id);
      if (existing) {
        if (typeof catData.name === 'string' && catData.name.trim()) existing.name = catData.name.trim().slice(0, 48);
        if (typeof catData.icon === 'string') existing.icon = catData.icon.trim().slice(0, 6) || '🍽️';
        if (typeof catData.description === 'string') existing.description = catData.description.trim().slice(0, 100);
        if (typeof catData.scheduleId === 'string') existing.scheduleId = catData.scheduleId;
        if (typeof catData.active === 'boolean') existing.active = catData.active;
        if (Number.isFinite(Number(catData.sortOrder))) existing.sortOrder = Number(catData.sortOrder);
        this.saveToDisk();
        return existing;
      }
    }
    const created = {
      id: makeId('cat'),
      name: String(catData.name || 'New Category').trim().slice(0, 48),
      icon: String(catData.icon || '🍽️').trim().slice(0, 6),
      description: String(catData.description || '').trim().slice(0, 100),
      scheduleId: String(catData.scheduleId || 'all-day'),
      sortOrder: m.categories.length + 1,
      active: catData.active !== false
    };
    m.categories.push(created);
    this.saveToDisk();
    return created;
  }

  deleteCategory(slugOrId, catId) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return false;
    m.categories = m.categories.filter((c) => c.id !== catId);
    this.saveToDisk();
    return true;
  }

  // Modifier Groups CRUD
  upsertModifierGroup(slugOrId, modData = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    const cleanOpts = Array.isArray(modData.options)
      ? modData.options.filter((o) => o && String(o.label || '').trim()).map((o) => ({
          id: o.id || makeId('opt'),
          label: String(o.label).trim().slice(0, 40),
          priceDelta: Number(o.priceDelta) || 0,
          available: o.available !== false
        }))
      : [];

    if (modData.id) {
      const existing = m.modifierGroups.find((g) => g.id === modData.id);
      if (existing) {
        if (typeof modData.name === 'string' && modData.name.trim()) existing.name = modData.name.trim().slice(0, 48);
        if (typeof modData.required === 'boolean') existing.required = modData.required;
        if (typeof modData.multiSelect === 'boolean') existing.multiSelect = modData.multiSelect;
        if (cleanOpts.length > 0) existing.options = cleanOpts;
        this.saveToDisk();
        return existing;
      }
    }

    const created = {
      id: makeId('mod'),
      name: String(modData.name || 'Custom Choices').trim().slice(0, 48),
      required: Boolean(modData.required),
      multiSelect: Boolean(modData.multiSelect),
      maxSelect: Math.max(1, Number(modData.maxSelect) || 3),
      options: cleanOpts.length ? cleanOpts : [{ id: makeId('opt'), label: 'Standard', priceDelta: 0, available: true }]
    };
    m.modifierGroups.push(created);
    this.saveToDisk();
    return created;
  }

  deleteModifierGroup(slugOrId, modId) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return false;
    m.modifierGroups = m.modifierGroups.filter((g) => g.id !== modId);
    m.items.forEach((it) => {
      it.modifierGroupIds = (it.modifierGroupIds || []).filter((id) => id !== modId);
    });
    this.saveToDisk();
    return true;
  }

  // Menu Items CRUD
  upsertItem(slugOrId, itemData = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    if (itemData.id) {
      const existing = m.items.find((i) => i.id === itemData.id);
      if (existing) {
        if (typeof itemData.name === 'string' && itemData.name.trim()) existing.name = itemData.name.trim().slice(0, 64);
        if (typeof itemData.categoryId === 'string') existing.categoryId = itemData.categoryId;
        if (Number.isFinite(Number(itemData.price))) existing.price = Math.max(0, Number(itemData.price));
        if (itemData.compareAtPrice === null || itemData.compareAtPrice === '') existing.compareAtPrice = null;
        else if (Number.isFinite(Number(itemData.compareAtPrice))) existing.compareAtPrice = Math.max(0, Number(itemData.compareAtPrice));
        if (typeof itemData.description === 'string') existing.description = itemData.description.trim().slice(0, 200);
        if (typeof itemData.emoji === 'string') existing.emoji = itemData.emoji.trim().slice(0, 6) || '🍽️';
        if (typeof itemData.imageUrl === 'string') existing.imageUrl = itemData.imageUrl.trim().slice(0, 300);
        if (Array.isArray(itemData.tags)) existing.tags = itemData.tags.slice(0, 5);
        if (Array.isArray(itemData.modifierGroupIds)) existing.modifierGroupIds = itemData.modifierGroupIds;
        if (typeof itemData.available === 'boolean') existing.available = itemData.available;
        if (Number.isFinite(Number(itemData.stockCount))) existing.stockCount = Math.max(0, Number(itemData.stockCount));
        this.saveToDisk();
        return existing;
      }
    }

    const created = {
      id: makeId('item'),
      categoryId: String(itemData.categoryId || m.categories[0]?.id || 'cat-sig'),
      name: String(itemData.name || 'New Dish').trim().slice(0, 64),
      price: Math.max(0, Number(itemData.price) || 12.0),
      compareAtPrice: itemData.compareAtPrice ? Math.max(0, Number(itemData.compareAtPrice)) : null,
      description: String(itemData.description || 'Prepared fresh to order in our kitchen.').trim().slice(0, 200),
      emoji: String(itemData.emoji || '🍽️').trim().slice(0, 6) || '🍽️',
      imageUrl: String(itemData.imageUrl || '').trim().slice(0, 300),
      tags: Array.isArray(itemData.tags) ? itemData.tags.slice(0, 5) : [],
      modifierGroupIds: Array.isArray(itemData.modifierGroupIds) ? itemData.modifierGroupIds : [],
      available: itemData.available !== false,
      stockCount: Math.max(0, Number(itemData.stockCount ?? 50)),
      sortOrder: m.items.length + 1
    };
    m.items.push(created);
    this.saveToDisk();
    return created;
  }

  deleteItem(slugOrId, itemId) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return false;
    m.items = m.items.filter((i) => i.id !== itemId);
    this.saveToDisk();
    return true;
  }

  // Vouchers CRUD
  upsertVoucher(slugOrId, vData = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    if (vData.id) {
      const ex = m.vouchers.find((v) => v.id === vData.id);
      if (ex) {
        if (typeof vData.code === 'string' && vData.code.trim()) ex.code = vData.code.trim().toUpperCase().slice(0, 16);
        if (typeof vData.title === 'string') ex.title = vData.title.trim().slice(0, 64);
        if (['percent', 'fixed'].includes(vData.discountType)) ex.discountType = vData.discountType;
        if (Number.isFinite(Number(vData.value))) ex.value = Math.max(0, Number(vData.value));
        if (Number.isFinite(Number(vData.minSpend))) ex.minSpend = Math.max(0, Number(vData.minSpend));
        if (typeof vData.active === 'boolean') ex.active = vData.active;
        this.saveToDisk();
        return ex;
      }
    }
    const created = {
      id: makeId('vch'),
      code: String(vData.code || 'PROMO10').trim().toUpperCase().slice(0, 16),
      title: String(vData.title || 'Special Store Promotion').trim().slice(0, 64),
      discountType: vData.discountType === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(1, Number(vData.value) || 10),
      minSpend: Math.max(0, Number(vData.minSpend) || 0),
      active: vData.active !== false
    };
    m.vouchers.push(created);
    this.saveToDisk();
    return created;
  }

  deleteVoucher(slugOrId, voucherId) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return false;
    m.vouchers = m.vouchers.filter((v) => v.id !== voucherId);
    this.saveToDisk();
    return true;
  }

  // Checkout / Order Placement + Inventory + CRM Loyalty Points
  placeOrder(slugOrId, payload = {}) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) throw new Error('Merchant not found');
    if (m.status !== 'active') throw new Error('Merchant storefront is currently paused');

    const cartItems = Array.isArray(payload.items) ? payload.items : [];
    if (cartItems.length === 0) throw new Error('Cart cannot be empty');

    const resolvedItems = [];
    let subtotal = 0;

    for (const reqLine of cartItems) {
      const dbItem = m.items.find((i) => i.id === reqLine.itemId);
      if (!dbItem) throw new Error(`Menu item not found: ${reqLine.itemId}`);
      if (!dbItem.available || dbItem.stockCount <= 0) {
        throw new Error(`"${dbItem.name}" is currently sold out`);
      }
      const qty = Math.max(1, Math.min(50, Number(reqLine.qty) || 1));

      // Resolve modifier price deltas securely on server
      const chosenMods = [];
      let modSum = 0;
      const reqMods = Array.isArray(reqLine.modifierOptionIds) ? reqLine.modifierOptionIds : [];
      for (const gid of dbItem.modifierGroupIds || []) {
        const grp = m.modifierGroups.find((g) => g.id === gid);
        if (!grp) continue;
        for (const opt of grp.options || []) {
          if (reqMods.includes(opt.id) && opt.available !== false) {
            chosenMods.push({ groupName: grp.name, label: opt.label, priceDelta: Number(opt.priceDelta) || 0 });
            modSum += Number(opt.priceDelta) || 0;
          }
        }
      }

      const unitTotal = dbItem.price + modSum;
      const lineTotal = Number((unitTotal * qty).toFixed(2));
      subtotal += lineTotal;

      // Inventory deduction
      dbItem.stockCount = Math.max(0, (dbItem.stockCount ?? 50) - qty);
      if (dbItem.stockCount === 0) dbItem.available = false;

      resolvedItems.push({
        itemId: dbItem.id,
        name: dbItem.name,
        emoji: dbItem.emoji,
        qty,
        unitPrice: dbItem.price,
        modifiers: chosenMods,
        note: String(reqLine.note || '').trim().slice(0, 120),
        lineTotal
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const channel = ['dine-in', 'pickup', 'delivery'].includes(payload.channel) ? payload.channel : 'dine-in';

    let discount = 0;
    let appliedVoucher = '';
    const rawCode = String(payload.voucherCode || '').trim().toUpperCase();
    if (rawCode) {
      const v = m.vouchers.find((x) => x.active && x.code === rawCode);
      if (v && subtotal >= (v.minSpend || 0)) {
        appliedVoucher = v.code;
        discount = v.discountType === 'percent'
          ? Number(((subtotal * v.value) / 100).toFixed(2))
          : Number(Math.min(subtotal, v.value).toFixed(2));
      }
    }

    const netAfterDisc = Math.max(0, subtotal - discount);
    const serviceCharge = channel === 'dine-in'
      ? Number(((netAfterDisc * (m.serviceChargePct || 0)) / 100).toFixed(2))
      : 0;
    const tax = Number((((netAfterDisc + serviceCharge) * (m.taxPct || 0)) / 100).toFixed(2));
    const deliveryFee = channel === 'delivery' ? Number((m.deliveryFee || 0).toFixed(2)) : 0;
    const total = Number((netAfterDisc + serviceCharge + tax + deliveryFee).toFixed(2));

    const earnedPoints = Math.max(1, Math.floor(total));
    const custPhone = String(payload.customerPhone || '').trim().slice(0, 24);
    const custName = String(payload.customerName || 'Walk-In Guest').trim().slice(0, 48) || 'Walk-In Guest';

    if (custPhone) {
      let mem = m.members.find((x) => x.phone === custPhone);
      if (!mem) {
        mem = { id: makeId('mem'), phone: custPhone, name: custName, points: 0, tier: 'Bronze', visits: 0, totalSpent: 0 };
        m.members.push(mem);
      }
      mem.points += earnedPoints;
      mem.visits += 1;
      mem.totalSpent = Number((mem.totalSpent + total).toFixed(2));
      mem.tier = mem.points >= 400 ? 'Gold' : mem.points >= 150 ? 'Silver' : 'Bronze';
    }

    const prefix = m.name.replace(/[^A-Z]/gi, '').slice(0, 2).toUpperCase() || 'FM';
    const order = {
      id: makeId('ord'),
      orderNo: `#${prefix}-${1001 + m.orders.length}`,
      channel,
      tableNo: channel === 'dine-in' ? String(payload.tableNo || 'T01').slice(0, 10) : (channel === 'pickup' ? 'Pickup' : 'Delivery'),
      customerName: custName,
      customerPhone: custPhone,
      deliveryAddress: channel === 'delivery' ? String(payload.deliveryAddress || '').trim().slice(0, 180) : '',
      paymentMethod: String(payload.paymentMethod || m.payments[0] || 'DuitNow QR').slice(0, 40),
      items: resolvedItems,
      voucherCode: appliedVoucher,
      discount,
      subtotal,
      serviceCharge,
      tax,
      deliveryFee,
      total,
      status: 'pending',
      earnedPoints,
      rating: null,
      reviewText: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    m.orders.unshift(order);
    if (m.orders.length > 200) m.orders.length = 200;
    this.saveToDisk();
    return order;
  }

  updateOrderStatus(slugOrId, orderId, nextStatus) {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    const ord = m.orders.find((o) => o.id === orderId);
    if (!ord) return null;
    if (!['pending', 'preparing', 'ready', 'completed', 'cancelled'].includes(nextStatus)) return null;
    ord.status = nextStatus;
    ord.updatedAt = Date.now();
    this.saveToDisk();
    return ord;
  }

  addOrderReview(slugOrId, orderId, rating, reviewText = '') {
    const m = this.getMerchantBySlugOrId(slugOrId);
    if (!m) return null;
    const ord = m.orders.find((o) => o.id === orderId);
    if (!ord) return null;
    ord.rating = Math.max(1, Math.min(5, Number(rating) || 5));
    ord.reviewText = String(reviewText || '').trim().slice(0, 200);
    // Recompute merchant rating smoothly
    const rated = m.orders.filter((o) => o.rating);
    if (rated.length > 0) {
      const avg = (4.9 * 4 + rated.reduce((s, o) => s + o.rating, 0)) / (4 + rated.length);
      m.rating = Number(avg.toFixed(1));
    }
    this.saveToDisk();
    return ord;
  }
}

module.exports = new MenuStore();
