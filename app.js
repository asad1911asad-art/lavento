// ===== 🔥 البيانات من Firebase =====
// بتتعبّى تلقائياً من Firestore (شوف آخر الملف)
let PRODUCTS = [];
let CATEGORY_VISIBILITY = {};
let productsLoaded = false;
let currentCat = null; // الصنف المفتوح هلق

// ===== ⚙️ إعدادات =====
const WHATSAPP_PAY = "970592242810";
const CATEGORIES = {
  makeup: { name: "مستحضرات التجميل", icon: "💄" },
  skincare: { name: "العناية بالبشرة", icon: "🧴" },
  haircare: { name: "العناية بالشعر", icon: "💇‍♀️" },
  perfumes: { name: "العطور", icon: "🌸" },
  eyewear: { name: "النظارات", icon: "🕶️" },
  clothes: { name: "الملابس", icon: "👕" },
  shoes: { name: "الأحذية", icon: "👟" },
  bags: { name: "الحقائب", icon: "👜" },
  watches: { name: "الساعات", icon: "⌚" },
  jewelry: { name: "المجوهرات", icon: "💍" },
  home: { name: "المنزل والمطبخ", icon: "🏠" },
  gifts: { name: "الهدايا", icon: "🎁" },
  electronics: { name: "الإلكترونيات", icon: "🎧" },
  kids: { name: "الأطفال والألعاب", icon: "🧸" },
  personal: { name: "العناية الشخصية", icon: "🧼" },
  phones: { name: "الهواتف", icon: "📱" },
  appliances: { name: "الأجهزة الكهربائية", icon: "🔌" },
  accessories: { name: "الإكسسوارات", icon: "💎" }
};

// 🗂️ بناء شبكة الأصناف (مربعات) من القائمة أعلاه
const catGrid = document.querySelector("#catGrid");
catGrid.innerHTML = "";
Object.entries(CATEGORIES).forEach(([key, c]) => {
  const a = document.createElement("a");
  a.href = "#";
  a.className = "cat-link";
  a.dataset.cat = key;
  a.innerHTML = `<span class="cat-icon">${c.icon}</span><span class="cat-name">${c.name}</span>`;
  catGrid.append(a);
});

// ===== 🧰 أدوات صغيرة =====
const $ = (s) => document.querySelector(s);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const money = (n) => `${Number(n).toLocaleString("en-US")} ₪`;

function discountPercent(p) {
  if (p.oldPrice && p.oldPrice > p.price) {
    return Math.round((1 - p.price / p.oldPrice) * 100);
  }
  return 0;
}

const isCatVisible = (cat) => CATEGORY_VISIBILITY[cat] !== false;
const isAvailable = (p) => p.active !== false && p.stock > 0;
const visibleProducts = () => PRODUCTS.filter((p) => isCatVisible(p.category));

// صور Cloudinary بنسخة خفيفة وسريعة
function optimizeImage(url) {
  if (!url || !url.includes("/upload/")) return url;
  return url.replace("/upload/", "/upload/f_auto,q_auto,w_600/");
}

// توحيد الأحرف العربية للبحث (أ إ آ ← ا ، ة ← ه ، ى ← ي)
function normalize(s) {
  return String(s).toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2000);
}

// ===== 🖼️ الصفحات (Views) =====
const views = {
  home: $("#view-home"),
  category: $("#view-category"),
  search: $("#view-search"),
  cart: $("#view-cart")
};

function showView(name) {
  for (const key in views) views[key].hidden = key !== name;
  window.scrollTo(0, 0);
}

function setNav(tab) {
  document.querySelectorAll(".nav-item").forEach((n) =>
    n.classList.toggle("active", n.dataset.tab === tab)
  );
}

function setActiveCat(cat) {
  document.querySelectorAll(".cat-link").forEach((l) =>
    l.classList.toggle("active", l.dataset.cat === cat)
  );
}

// ===== 🃏 كرت المنتج =====
function productCard(p) {
  const available = isAvailable(p);
  const disc = discountPercent(p);
  const card = el("article", "product-card" + (available ? "" : " sold-out"));

  // الصورة + الشارات
  const media = el("div", "product-media");
  if (p.imageUrl) {
    const img = el("img");
    img.src = optimizeImage(p.imageUrl);
    img.alt = p.name;
    img.loading = "lazy";
    media.append(img);
  } else {
    media.append(el("span", "no-img", CATEGORIES[p.category]?.icon || "🛍️"));
  }
  if (disc) media.append(el("span", "discount-badge", `-${disc}%`));
  if (!available) media.append(el("span", "soldout-badge", "نفدت الكمية"));

  // الاسم والوصف والسعر
  const body = el("div", "product-body");
  body.append(el("h3", "product-name", p.name));
  if (p.description) body.append(el("p", "product-desc", p.description));

  const prices = el("div", "prices");
  prices.append(el("span", "price", money(p.price)));
  if (disc) prices.append(el("del", "old-price", money(p.oldPrice)));
  body.append(prices);

  // الأزرار
  const actions = el("div", "actions");
  if (available) {
    const buy = el("button", "btn btn-gold", "⚡ اشترِ الآن");
    buy.onclick = () => openCheckout([{ product: p, qty: 1 }], false);
    const add = el("button", "btn btn-outline", "🛒 أضف للسلة");
    add.onclick = () => addToCart(p);
    actions.append(buy, add);
  } else {
    const off = el("button", "btn btn-gold", "❌ نفدت الكمية");
    off.disabled = true;
    actions.append(off);
  }
  body.append(actions);

  card.append(media, body);
  return card;
}

function renderGrid(container, list, emptyMsg) {
  container.innerHTML = "";
  if (!list.length) {
    container.append(el("p", "status", emptyMsg));
    return;
  }
  list.forEach((p) => container.append(productCard(p)));
}

// ===== 🗂️ الأصناف =====
function openCategory(cat) {
  currentCat = cat;
  setActiveCat(cat);
  setNav("home");
  $("#categoryTitle").textContent = `${CATEGORIES[cat].icon} ${CATEGORIES[cat].name}`;
  const list = visibleProducts().filter((p) => p.category === cat);
  const empty = productsLoaded ? "لا توجد منتجات بهذا الصنف بعد 🛍️" : "⏳ جاري تحميل المنتجات...";
  renderGrid($("#categoryGrid"), list, empty);
  showView("category");
}

// إخفاء الأصناف اللي صاحب المتجر مسكّرها
function applyCategoryVisibility() {
  document.querySelectorAll(".cat-link").forEach((link) => {
    link.hidden = !isCatVisible(link.dataset.cat);
  });
}

document.querySelectorAll(".cat-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    openCategory(link.dataset.cat);
  });
});

$("#backBtn").addEventListener("click", goHome);

function goHome() {
  currentCat = null;
  setActiveCat(null);
  setNav("home");
  showView("home");
}

// ===== 🔍 البحث =====
const searchInput = $("#searchInput");
const searchGrid = $("#searchGrid");

function runSearch() {
  const q = normalize(searchInput.value);
  if (!q) {
    renderGrid(searchGrid, [], "اكتب اسم المنتج للبحث 🔍");
    return;
  }
  const results = visibleProducts().filter((p) =>
    normalize(`${p.name} ${p.description || ""}`).includes(q)
  );
  renderGrid(searchGrid, results, "ما لقينا منتجات بهالاسم 😕");
}
searchInput.addEventListener("input", runSearch);

// ===== 🛒 السلة =====
let cart = loadCart(); // [{ id, qty }]

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("lavento_cart")) || [];
  } catch (e) {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem("lavento_cart", JSON.stringify(cart));
  } catch (e) { /* التخزين مش متاح */ }
  updateBadge();
}

function updateBadge() {
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  const badge = $("#cartBadge");
  badge.textContent = count;
  badge.hidden = count === 0;
}

function addToCart(p) {
  const item = cart.find((i) => i.id === p.id);
  const current = item ? item.qty : 0;
  if (current >= p.stock) {
    toast("⚠️ وصلت للكمية المتوفرة");
    return;
  }
  if (item) item.qty++;
  else cart.push({ id: p.id, qty: 1 });
  saveCart();
  toast("✅ انضاف للسلة");
}

// نحوّل السلة لمنتجات حقيقية، ونشيل الي انحذف أو نفد
function cartLines() {
  return cart
    .map((i) => ({ product: PRODUCTS.find((p) => p.id === i.id), qty: i.qty }))
    .filter((l) => l.product && isAvailable(l.product) && isCatVisible(l.product.category));
}

const linesTotal = (lines) => lines.reduce((s, l) => s + l.product.price * l.qty, 0);

function changeQty(id, delta) {
  const item = cart.find((i) => i.id === id);
  const p = PRODUCTS.find((x) => x.id === id);
  if (!item) return;
  item.qty += delta;
  if (p && item.qty > p.stock) {
    item.qty = p.stock;
    toast("⚠️ وصلت للكمية المتوفرة");
  }
  if (item.qty <= 0) cart = cart.filter((i) => i.id !== id);
  saveCart();
  renderCart();
}

function renderCart() {
  const list = $("#cartList");
  const lines = cartLines();
  list.innerHTML = "";

  if (!lines.length) {
    list.append(el("p", "status", "سلتك فاضية 🛒"));
    $("#cartTotal").textContent = money(0);
    $("#checkoutBtn").disabled = true;
    return;
  }

  lines.forEach(({ product: p, qty }) => {
    const row = el("div", "cart-row");

    const info = el("div", "cart-info");
    info.append(el("strong", null, p.name), el("small", null, money(p.price)));

    const qtyBox = el("div", "qty");
    const plus = el("button", "qty-btn", "+");
    const minus = el("button", "qty-btn", "−");
    plus.onclick = () => changeQty(p.id, +1);
    minus.onclick = () => changeQty(p.id, -1);
    qtyBox.append(plus, el("span", "qty-num", qty), minus);

    row.append(info, qtyBox, el("span", "cart-sub", money(p.price * qty)));
    list.append(row);
  });

  $("#cartTotal").textContent = money(linesTotal(lines));
  $("#checkoutBtn").disabled = false;
}

$("#checkoutBtn").addEventListener("click", () => openCheckout(cartLines(), true));

// ===== 📝 إتمام الطلب =====
let checkoutLines = [];
let checkoutFromCart = false;

function openCheckout(lines, fromCart) {
  if (!lines.length) return;
  checkoutLines = lines;
  checkoutFromCart = fromCart;

  const sum = $("#orderSummary");
  sum.innerHTML = "";
  lines.forEach(({ product: p, qty }) =>
    sum.append(el("div", null, `${p.name} — ${qty} × ${money(p.price)}`))
  );
  sum.append(el("div", "sum-total", `💵 الإجمالي: ${money(linesTotal(lines))}`));

  $("#checkoutModal").hidden = false;
}

function closeCheckout() {
  $("#checkoutModal").hidden = true;
}

$("#closeModal").addEventListener("click", closeCheckout);
$("#checkoutModal").addEventListener("click", (e) => {
  if (e.target.id === "checkoutModal") closeCheckout(); // ضغط على الخلفية
});

// رقم طلب قصير وسهل (بدون حروف بتتلخبط زي O و 0)
function makeOrderId() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function buildMessage(orderId, lines, c) {
  let m = `🛍️ طلب جديد من LAVENTO\nرقم الطلب: #${orderId}\n\n`;
  lines.forEach(({ product: p, qty }, i) => {
    m += `${i + 1}) ${p.name}\n`;
    if (p.description) m += `   📝 ${p.description}\n`;
    m += `   🔢 ${qty} × ${money(p.price)} = ${money(p.price * qty)}\n\n`;
  });
  m += `━━━━━━━━━━\n💵 الإجمالي: ${money(linesTotal(lines))}\n`;
  m += `💳 الدفع: مباشر مع الموظف\n\n`;
  m += `👤 الاسم: ${c.name}\n📞 الجوال: ${c.phone}\n📍 العنوان: ${c.address}`;
  return m;
}

$("#checkoutForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');

  const customer = {
    name: $("#custName").value.trim(),
    phone: $("#custPhone").value.trim(),
    address: $("#custAddress").value.trim()
  };

  if (customer.phone.replace(/\D/g, "").length < 9) {
    toast("⚠️ رقم الجوال غير صحيح");
    return;
  }

  const lines = checkoutLines;
  const orderId = makeOrderId();
  const msg = buildMessage(orderId, lines, customer);
  const waUrl = `https://wa.me/${WHATSAPP_PAY}?text=${encodeURIComponent(msg)}`;

  // 🧾 الطلب اللي بينحفظ بـ Firebase
  const order = {
    orderId: orderId,
    items: lines.map(({ product: p, qty }) => ({
      productId: p.id,
      name: p.name,
      description: p.description || "",
      price: p.price,
      qty: qty
    })),
    total: linesTotal(lines),
    customer: customer,
    status: "pending", // جديد ← بيستنى تأكيدك
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  btn.disabled = true;
  btn.textContent = "⏳ جاري إرسال الطلب...";

  // 1️⃣ نحفظ الطلب أول (ونستنى 6 ثواني كحد أقصى عشان النت الضعيف)
  const save = db.collection("orders").add(order);
  const wait = new Promise((resolve) => setTimeout(resolve, 6000));

  Promise.race([save, wait])
    .catch(() => { /* حتى لو فشل الحفظ، ما بنضيّع الطلب: الواتساب بيفتح */ })
    .then(() => {
      if (checkoutFromCart) {
        cart = [];
        saveCart();
        renderCart();
      }
      closeCheckout();
      form.reset();
      btn.disabled = false;
      btn.textContent = "💬 إرسال الطلب على واتساب";
      toast(`✅ تم تسجيل طلبك #${orderId}`);

      // 2️⃣ بعدين نفتح الواتساب
      window.location.href = waUrl;
    });
});

// ===== 📱 الشريط السفلي =====
document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const tab = item.dataset.tab;
    currentCat = null;
    setNav(tab);
    setActiveCat(null);
    if (tab === "home") showView("home");
    if (tab === "search") {
      showView("search");
      runSearch();
      searchInput.focus();
    }
    if (tab === "cart") {
      renderCart();
      showView("cart");
    }
  });
});

// ===== 🚀 البداية =====
updateBadge();

// ===== 📊 عدّاد الزوار =====
// ===== 📍 من وين اجا الزائر؟ (?src=instagram ...) =====
const SOURCES = ["instagram", "facebook", "tiktok", "whatsapp", "telegram", "youtube", "twitter", "snapchat", "qr"];

function detectSource() {
  let src = "";
  try { src = (new URLSearchParams(location.search).get("src") || "").toLowerCase().trim(); } catch (e) {}
  if (src === "ig" || src === "insta") src = "instagram";
  if (src === "fb") src = "facebook";
  if (src === "tt") src = "tiktok";
  if (src === "wa") src = "whatsapp";
  if (src) return SOURCES.includes(src) ? src : "other";
  // بدون علامة: نحاول من الموقع اللي جاب الزائر (مش دايماً بيتوفر)
  let host = "";
  try { host = new URL(document.referrer).hostname; } catch (e) {}
  if (/instagram/.test(host)) return "instagram";
  if (/facebook|fb\.com|fb\.me/.test(host)) return "facebook";
  if (/tiktok/.test(host)) return "tiktok";
  if (/whatsapp|wa\.me/.test(host)) return "whatsapp";
  if (/t\.me|telegram/.test(host)) return "telegram";
  if (/youtube|youtu\.be/.test(host)) return "youtube";
  if (/twitter|t\.co|x\.com/.test(host)) return "twitter";
  return "direct";
}

function countSource() {
  const key = detectSource();
  const ref = db.collection("sources").doc(key);
  ref.update({ n: firebase.firestore.FieldValue.increment(1) }).catch((err) => {
    // أول زيارة من هالمصدر: ننشئ العدّاد
    if (err && err.code === "not-found") ref.set({ n: 1 }).catch(() => {});
  });
}

function countVisit() {
  if (typeof db === "undefined") {
    toast("⚠️ Firebase مش متصل");
    return;
  }

  // 👑 صاحب المتجر (دخل اللوحة من هالجهاز) ما بينعدّ
  try {
    if (localStorage.getItem("lavento_owner")) return;
  } catch (e) { /* مش مشكلة */ }

  // نفس الزائر بنفس الجلسة ما ينعدّ مرتين
  try {
    if (sessionStorage.getItem("lavento_visited")) return;
  } catch (e) { /* مش مشكلة */ }

  db.collection("stats").doc("visitors")
    .update({ visits: firebase.firestore.FieldValue.increment(1) })
    .then(() => {
      try { sessionStorage.setItem("lavento_visited", "1"); } catch (e) {}
      countSource();
    })
    .catch(() => { /* ما بنزعج الزبون بأخطاء العدّاد */ });
}

countVisit();

// ===== 🔄 إعادة رسم الصفحة المفتوحة لما تتغير البيانات =====
function refreshCurrentView() {
  if (!views.category.hidden && currentCat) {
    if (isCatVisible(currentCat)) openCategory(currentCat);
    else goHome(); // الصنف انخفى وهو مفتوح
  }
  if (!views.search.hidden) runSearch();
  if (!views.cart.hidden) renderCart();
}

// ===== 📦 المنتجات من الكتالوج (ملف واحد = قراءة وحدة) =====
db.collection("settings").doc("catalog").onSnapshot(
  (snap) => {
    PRODUCTS = snap.exists ? snap.data().items || [] : [];
    productsLoaded = true;

    // تنظيف السلة: نشيل المنتجات المحذوفة، والكمية ما تزيد عن المتوفر
    cart = cart
      .filter((i) => PRODUCTS.some((p) => p.id === i.id))
      .map((i) => {
        const p = PRODUCTS.find((x) => x.id === i.id);
        return { id: i.id, qty: Math.min(i.qty, Math.max(p.stock, 0)) };
      })
      .filter((i) => i.qty > 0);
    saveCart();

    refreshCurrentView();
  },
  () => toast("⚠️ ما قدرنا نحمّل المنتجات، تأكد من الإنترنت")
);

// ===== 🗂️ إعدادات الأصناف من Firestore (لحظياً) =====
db.collection("settings").doc("categories").onSnapshot(
  (snap) => {
    CATEGORY_VISIBILITY = snap.exists ? snap.data() : {};
    applyCategoryVisibility();
    refreshCurrentView();
  },
  () => { /* إذا فشل، كل الأصناف بتضل ظاهرة */ }
);

// 📞 تحويل الأرقام العربية (٠١٢) لإنجليزية (012) وشيل أي شي مش رقم
$("#custPhone").addEventListener("input", (e) => {
  e.target.value = e.target.value
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/\D/g, "")
    .slice(0, 10);
});

// ===== 🏠 بنر الرئيسية: الأزرار =====
document.querySelector("#heroShop").addEventListener("click", () => {
  document.querySelector("#catGridTitle").scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelector("#heroSearch").addEventListener("click", () => {
  document.querySelector('.nav-item[data-tab="search"]').click();
});
