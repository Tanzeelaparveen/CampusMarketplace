/* ==========================================================================
   Campus Marketplace — LocalStorage & SessionStorage Data Layer + Seed Data
   ========================================================================== */

(function (window) {
  'use strict';

  const CMStorage = {};

  const KEYS = {
    SEED_VERSION: 'cm_seed_version_v1',
    STUDENTS: 'cm_students',
    PRODUCTS: 'cm_products',
    WISHLISTS: 'cm_wishlists',
    ORDERS: 'cm_orders',
    REPORTS: 'cm_reports',
    MESSAGES: 'cm_messages',
    NOTIFICATIONS: 'cm_notifications',
    RECENTLY_VIEWED: 'cm_recently_viewed',
    MOD_LOGS: 'cm_moderation_logs',
    STUDENT_SESSION: 'cm_student_session',
    ADMIN_SESSION: 'cm_admin_session'
  };

  CMStorage.KEYS = KEYS;

  CMStorage.CATEGORIES = [
    { name: 'Books', icon: '📚', image: 'assets/images/cat-books.jpg', desc: 'Textbooks & notes' },
    { name: 'Electronics', icon: '🎧', image: 'assets/images/cat-electronics.jpg', desc: 'Audio, keyboards & gadgets' },
    { name: 'Stationery', icon: '🧮', image: 'assets/images/cat-stationery.jpg', desc: 'Calculators & drawing kits' },
    { name: 'Clothing', icon: '🥼', image: 'assets/images/cat-clothing.jpg', desc: 'Lab coats & college wear' },
    { name: 'Accessories', icon: '🎒', image: 'assets/images/cat-accessories.jpg', desc: 'Bags, sleeves & stands' },
    { name: 'Furniture', icon: '🪑', image: 'assets/images/cat-furniture.jpg', desc: 'Study tables & hostel gear' },
    { name: 'Sports Equipment', icon: '🏸', image: 'assets/images/cat-sports.jpg', desc: 'Racquets, balls & fitness' },
    { name: 'Others', icon: '🔌', image: 'assets/images/cat-others.jpg', desc: 'Lab kits & miscellaneous' }
  ];

  CMStorage.CAMPUS_LOCATIONS = [
    { id: 'library', name: 'Central Library Porch', x: 165, y: 120, desc: 'Safe CCTV-monitored pickup bench near main entrance.' },
    { id: 'canteen', name: 'Campus Canteen Hub', x: 350, y: 155, desc: 'Popular student meetup zone beside food court.' },
    { id: 'maingate', name: 'Main Gate Security Desk', x: 255, y: 270, desc: '24/7 security guard desk for verified handovers.' },
    { id: 'academic', name: 'Academic Block A Lobby', x: 120, y: 215, desc: 'Ground floor atrium near notice board.' },
    { id: 'sports', name: 'Sports Complex Pavilion', x: 430, y: 95, desc: 'Open area next to badminton & basketball courts.' },
    { id: 'hostel', name: 'Hostels Courtyard', x: 410, y: 245, desc: 'Convenient evening pickup spot near hostel blocks.' }
  ];

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  CMStorage.getAll = readJSON;
  CMStorage.setAll = writeJSON;

  CMStorage.getStudents = () => readJSON(KEYS.STUDENTS, []);
  CMStorage.saveStudents = (list) => writeJSON(KEYS.STUDENTS, list);

  CMStorage.getProducts = () => readJSON(KEYS.PRODUCTS, []);
  CMStorage.saveProducts = (list) => writeJSON(KEYS.PRODUCTS, list);

  CMStorage.getWishlistsMap = () => readJSON(KEYS.WISHLISTS, {});
  CMStorage.saveWishlistsMap = (map) => writeJSON(KEYS.WISHLISTS, map);

  CMStorage.getOrders = () => readJSON(KEYS.ORDERS, []);
  CMStorage.saveOrders = (list) => writeJSON(KEYS.ORDERS, list);

  CMStorage.getReports = () => readJSON(KEYS.REPORTS, []);
  CMStorage.saveReports = (list) => writeJSON(KEYS.REPORTS, list);

  CMStorage.getMessages = () => readJSON(KEYS.MESSAGES, []);
  CMStorage.saveMessages = (list) => writeJSON(KEYS.MESSAGES, list);

  CMStorage.getNotifications = () => readJSON(KEYS.NOTIFICATIONS, []);
  CMStorage.saveNotifications = (list) => writeJSON(KEYS.NOTIFICATIONS, list);

  CMStorage.getRecentlyViewedMap = () => readJSON(KEYS.RECENTLY_VIEWED, {});
  CMStorage.saveRecentlyViewedMap = (map) => writeJSON(KEYS.RECENTLY_VIEWED, map);

  CMStorage.getModLogs = () => readJSON(KEYS.MOD_LOGS, []);
  CMStorage.saveModLogs = (list) => writeJSON(KEYS.MOD_LOGS, list);

  /**
   * Add a notification for a specific student.
   */
  CMStorage.addNotification = function (userId, { type, title, message, link }) {
    if (!userId) return;
    const all = CMStorage.getNotifications();
    all.unshift({
      id: CMUtils.generateId('notif'),
      userId,
      type: type || 'info',
      title: title || 'Marketplace Update',
      message: message || '',
      link: link || 'dashboard.html',
      read: false,
      createdAt: new Date().toISOString()
    });
    CMStorage.saveNotifications(all);
  };

  CMStorage.addModLog = function (action, target, details) {
    const logs = CMStorage.getModLogs();
    logs.unshift({
      id: CMUtils.generateId('mod'),
      action,
      target,
      details,
      createdAt: new Date().toISOString()
    });
    CMStorage.saveModLogs(logs.slice(0, 80));
  };

  /**
   * Seed initial realistic campus products & sample seller records ONLY once.
   * NOTE: Never creates a logged-in session; guest mode remains strictly anonymous.
   */
  CMStorage.ensureSeedData = function () {
    if (localStorage.getItem(KEYS.SEED_VERSION)) {
      // Non-destructive migration: upgrade old sample .svg paths to real .jpg photos
      // without modifying any student-uploaded (data:image/) or custom listings.
      const existingProducts = CMStorage.getProducts();
      let changed = false;
      const updated = existingProducts.map(p => {
        if (!Array.isArray(p.images)) return p;
        const nextImgs = p.images.map(src => {
          if (typeof src === 'string' && src.startsWith('assets/images/') && src.endsWith('.svg')) {
            changed = true;
            return src.slice(0, -4) + '.jpg';
          }
          return src;
        });
        return { ...p, images: nextImgs };
      });
      if (changed) CMStorage.saveProducts(updated);
      return;
    }

    const now = Date.now();
    const daysAgo = (d) => new Date(now - d * 86400000).toISOString();

    // Sample campus student sellers (never auto-logged in, never shown to guests)
    const sampleStudents = [
      {
        id: 'stu_seed_1',
        fullName: 'Aarav Kulkarni',
        email: 'aarav.k@campus.edu.in',
        studentId: 'CS2023041',
        department: 'Computer Science & Engineering',
        yearOfStudy: '3rd Year',
        phone: '9876543210',
        password: 'DemoUser@123',
        avatar: '',
        status: 'Active',
        verifiedEmail: true,
        createdAt: daysAgo(30)
      },
      {
        id: 'stu_seed_2',
        fullName: 'Priya Nair',
        email: 'priya.n@campus.edu.in',
        studentId: 'EC2024018',
        department: 'Electronics & Communication',
        yearOfStudy: '2nd Year',
        phone: '9820112233',
        password: 'DemoUser@123',
        avatar: '',
        status: 'Active',
        verifiedEmail: true,
        createdAt: daysAgo(24)
      }
    ];

    const sampleProducts = [
      {
        id: 'prod_1',
        title: 'Engineering Textbooks Bundle (CLRS, Kreyszig & Digital Logic)',
        category: 'Books',
        description: 'Complete set of 3 core engineering reference books in clean condition with minimal pencil highlights. Ideal for 2nd and 3rd year B.Tech students.',
        price: 850,
        condition: 'Like New',
        images: ['assets/images/books-1.jpg', 'assets/images/books-2.jpg', 'assets/images/books-3.jpg'],
        sellerId: 'stu_seed_1',
        sellerName: 'Aarav Kulkarni',
        sellerDept: 'Computer Science & Engineering',
        sellerYear: '3rd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 96,
          summary: 'Complete listing details, 3 clear images verified, and fair campus price range (₹700 – ₹1,100).',
          priceRange: '₹700 – ₹1,100',
          checkedAt: daysAgo(5)
        },
        featured: true,
        createdAt: daysAgo(5)
      },
      {
        id: 'prod_2',
        title: 'Casio fx-991EX ClassWiz Scientific Calculator',
        category: 'Stationery',
        description: 'Original Casio fx-991EX non-programmable scientific calculator approved for university semester exams. 552 functions, dual solar/battery power, protective slide case included.',
        price: 950,
        condition: 'Like New',
        images: ['assets/images/calc-1.jpg', 'assets/images/calc-2.jpg', 'assets/images/calc-3.jpg'],
        sellerId: 'stu_seed_2',
        sellerName: 'Priya Nair',
        sellerDept: 'Electronics & Communication',
        sellerYear: '2nd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 95,
          summary: 'Verified exam-permitted model, 3 images attached, competitive student pricing.',
          priceRange: '₹800 – ₹1,150',
          checkedAt: daysAgo(4)
        },
        featured: true,
        createdAt: daysAgo(4)
      },
      {
        id: 'prod_3',
        title: 'Sony WH-CH520 Wireless Bluetooth Headphones',
        category: 'Electronics',
        description: 'Lightweight wireless on-ear headphones with 50-hour battery life, USB-C fast charging, and crisp mic for online lectures. Used gently for 4 months.',
        price: 2799,
        condition: 'Good',
        images: ['assets/images/headphones-1.jpg', 'assets/images/headphones-2.jpg', 'assets/images/headphones-3.jpg'],
        sellerId: 'stu_seed_1',
        sellerName: 'Aarav Kulkarni',
        sellerDept: 'Computer Science & Engineering',
        sellerYear: '3rd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 94,
          summary: 'Electronics listing completeness passed. Price aligns with second-hand student benchmark.',
          priceRange: '₹2,400 – ₹3,200',
          checkedAt: daysAgo(3)
        },
        featured: true,
        createdAt: daysAgo(3)
      },
      {
        id: 'prod_4',
        title: 'Keychron K2 Mechanical Keyboard (Gateron Brown)',
        category: 'Electronics',
        description: '75% compact wireless mechanical keyboard with warm tactile Brown switches, white backlight, Mac/Windows keycaps, and braided USB-C cable.',
        price: 4999,
        condition: 'Like New',
        images: ['assets/images/keyboard-1.jpg', 'assets/images/keyboard-2.jpg', 'assets/images/keyboard-3.jpg'],
        sellerId: 'stu_seed_1',
        sellerName: 'Aarav Kulkarni',
        sellerDept: 'Computer Science & Engineering',
        sellerYear: '3rd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 97,
          summary: 'High-clarity specs and 3 multi-angle images verified.',
          priceRange: '₹4,500 – ₹5,800',
          checkedAt: daysAgo(3)
        },
        featured: true,
        createdAt: daysAgo(3)
      },
      {
        id: 'prod_5',
        title: 'Wildcraft 35L Water-Resistant Laptop Backpack',
        category: 'Accessories',
        description: 'Spacious 3-compartment campus backpack with padded 15.6-inch laptop sleeve, bottle holder, and rain cover. Zippers and straps in great condition.',
        price: 1250,
        condition: 'Good',
        images: ['assets/images/backpack-1.jpg', 'assets/images/backpack-2.jpg', 'assets/images/backpack-3.jpg'],
        sellerId: 'stu_seed_2',
        sellerName: 'Priya Nair',
        sellerDept: 'Electronics & Communication',
        sellerYear: '2nd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 92,
          summary: 'All required fields and 3 product images validated.',
          priceRange: '₹1,000 – ₹1,500',
          checkedAt: daysAgo(2)
        },
        featured: false,
        createdAt: daysAgo(2)
      },
      {
        id: 'prod_6',
        title: 'Pure Cotton Chemistry Lab Coat + Safety Goggles (Size M)',
        category: 'Clothing',
        description: 'Unused crisp white 100% cotton lab apron with 3 pockets plus anti-splash clear safety goggles. Mandatory for chemistry & biotech labs.',
        price: 480,
        condition: 'Brand New',
        images: ['assets/images/labcoat-1.jpg', 'assets/images/labcoat-2.jpg', 'assets/images/labcoat-3.jpg'],
        sellerId: 'stu_seed_2',
        sellerName: 'Priya Nair',
        sellerDept: 'Electronics & Communication',
        sellerYear: '2nd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 95,
          summary: 'Accurate size & condition details; fair campus price.',
          priceRange: '₹400 – ₹600',
          checkedAt: daysAgo(2)
        },
        featured: false,
        createdAt: daysAgo(2)
      },
      {
        id: 'prod_7',
        title: 'Ergonomic Foldable Hostel Study Table with Cup Holder',
        category: 'Furniture',
        description: 'Sturdy engineered-wood foldable bed/floor desk with tablet slot and cup holder. Ideal for hostel rooms and late-night exam prep.',
        price: 1450,
        condition: 'Good',
        images: ['assets/images/studytable-1.jpg', 'assets/images/studytable-2.jpg', 'assets/images/studytable-3.jpg'],
        sellerId: 'stu_seed_1',
        sellerName: 'Aarav Kulkarni',
        sellerDept: 'Computer Science & Engineering',
        sellerYear: '3rd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 91,
          summary: '3 views verified; matches hostel furniture pricing.',
          priceRange: '₹1,100 – ₹1,700',
          checkedAt: daysAgo(1)
        },
        featured: false,
        createdAt: daysAgo(1)
      },
      {
        id: 'prod_8',
        title: 'Yonex Graphite Badminton Racquet + Shuttlecock Tube',
        category: 'Sports Equipment',
        description: 'Lightweight carbon graphite badminton racquet with fresh grip tape, full cover, and 6 nylon shuttles. Ready for evening court matches.',
        price: 1650,
        condition: 'Like New',
        images: ['assets/images/badminton-1.jpg', 'assets/images/badminton-2.jpg', 'assets/images/badminton-3.jpg'],
        sellerId: 'stu_seed_2',
        sellerName: 'Priya Nair',
        sellerDept: 'Electronics & Communication',
        sellerYear: '2nd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 93,
          summary: 'Sports gear details and bundle contents verified.',
          priceRange: '₹1,400 – ₹1,950',
          checkedAt: daysAgo(1)
        },
        featured: false,
        createdAt: daysAgo(1)
      },
      {
        id: 'prod_9',
        title: 'Arduino Uno R3 IoT & Sensors Project Starter Kit',
        category: 'Others',
        description: 'Complete mini-project electronics kit containing Arduino Uno R3 board, 830-point breadboard, ultrasonic sensor, jumper wires, LEDs, and USB cable.',
        price: 1199,
        condition: 'Like New',
        images: ['assets/images/arduino-2.jpg', 'assets/images/arduino-2.jpg', 'assets/images/arduino-3.jpg'],
        sellerId: 'stu_seed_1',
        sellerName: 'Aarav Kulkarni',
        sellerDept: 'Computer Science & Engineering',
        sellerYear: '3rd Year',
        verificationStatus: 'Verified',
        aiReport: {
          score: 96,
          summary: 'Component list complete; ideal price for campus lab projects.',
          priceRange: '₹950 – ₹1,450',
          checkedAt: daysAgo(0)
        },
        featured: false,
        createdAt: daysAgo(0)
      }
    ];

    writeJSON(KEYS.STUDENTS, sampleStudents);
    writeJSON(KEYS.PRODUCTS, sampleProducts);
    writeJSON(KEYS.WISHLISTS, {});
    writeJSON(KEYS.ORDERS, []);
    writeJSON(KEYS.REPORTS, []);
    writeJSON(KEYS.MESSAGES, []);
    writeJSON(KEYS.NOTIFICATIONS, []);
    writeJSON(KEYS.RECENTLY_VIEWED, {});
    writeJSON(KEYS.MOD_LOGS, []);
    localStorage.setItem(KEYS.SEED_VERSION, '1');
  };

  CMStorage.ensureSeedData();
  window.CMStorage = CMStorage;
})(window);
