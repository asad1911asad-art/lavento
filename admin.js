// ===== 👑 لوحة تحكم LAVENTO =====
const OWNER_UID = "Yzv2EEekXqWgTgqwheN8zrP9mq93"; // حسابك إنت بس
const auth = firebase.auth();
const $ = (s) => document.querySelector(s);

// ===== 🖼️ إظهار الشاشات =====
function show(screen) {
  $("#loading").hidden = screen !== "loading";
  $("#loginBox").hidden = screen !== "login";
  $("#dashboard").hidden = screen !== "dashboard";
}

// ===== 🔑 مراقبة حالة الدخول =====
// بتشتغل لحالها: أول ما تفتح الصفحة، وبعد الدخول، وبعد الخروج
auth.onAuthStateChanged((user) => {
  if (!user) {
    show("login");
    return;
  }
  if (user.uid !== OWNER_UID) {
    auth.signOut();
    $("#loginMsg").textContent = "⛔ هذا الحساب مش صاحب المتجر";
    show("login");
    return;
  }
  show("dashboard");
  loadStats();
});

// ===== 📝 تسجيل الدخول =====
const AUTH_ERRORS = {
  "auth/invalid-credential": "❌ الإيميل أو كلمة السر غلط",
  "auth/wrong-password": "❌ كلمة السر غلط",
  "auth/user-not-found": "❌ الإيميل مش مسجّل",
  "auth/invalid-email": "❌ صيغة الإيميل غلط",
  "auth/too-many-requests": "⏳ محاولات كثيرة، استنى شوي وجرب",
  "auth/network-request-failed": "📶 في مشكلة بالإنترنت"
};

$("#loginBox").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = $("#email").value.trim();
  const password = $("#password").value;
  const btn = $("#loginBtn");

  btn.disabled = true;
  btn.textContent = "⏳ جاري الدخول...";
  $("#loginMsg").textContent = "";

  auth.signInWithEmailAndPassword(email, password)
    .then(() => {
      $("#password").value = ""; // ما نخلي كلمة السر بالخانة
    })
    .catch((err) => {
      $("#loginMsg").textContent = AUTH_ERRORS[err.code] || "❌ خطأ: " + err.code;
    })
    .finally(() => {
      btn.disabled = false;
      btn.textContent = "دخول";
    });
});

// ===== 🚪 الخروج =====
$("#logoutBtn").addEventListener("click", () => auth.signOut());

// ===== 📊 الإحصائيات =====
function loadStats() {
  $("#dashMsg").textContent = "";
  $("#visitorsCount").textContent = "⏳";

  db.collection("stats").doc("visitors").get()
    .then((snap) => {
      const visits = snap.exists ? snap.data().visits : 0;
      $("#visitorsCount").textContent = Number(visits).toLocaleString("en-US");
    })
    .catch((err) => {
      $("#visitorsCount").textContent = "—";
      $("#dashMsg").textContent = "❌ ما قدرت أجيب الأرقام: " + err.code;
    });
}

$("#refreshBtn").addEventListener("click", loadStats);

// =====================================================
// ===== 📦 إدارة المنتجات =====
// =====================================================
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

// 🔽 تعبئة قائمة الصنف بالفورم من القائمة أعلاه
$("#pCategory").innerHTML = Object.entries(CATEGORIES)
  .map(([k, c]) => `<option value="${k}">${c.icon} ${c.name}</option>`)
  .join("");

const productsRef = db.collection("products");

// ☁️ Cloudinary (رفع الصور)
const CLOUD_NAME = "ve7yfazk";
const UPLOAD_PRESET = "lavento_unsigned";
let currentImageUrl = ""; // رابط الصورة المحفوظة
let pendingFile = null;   // صورة جديدة مختارة ولسا ما انرفعت
let products = [];        // نسخة من المنتجات اللي بـ Firebase
let editingId = null;     // null = منتج جديد، غير هيك = تعديل
let stopProducts = null;  // لإيقاف المراقبة عند الخروج

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const money = (n) => `${Number(n).toLocaleString("en-US")} ₪`;

// ===== 👀 مراقبة المنتجات لحظياً =====
// أي تغيير بـ Firebase بينعكس على القائمة فوراً
function watchProducts() {
  if (stopProducts) return;
  stopProducts = productsRef.orderBy("createdAt", "desc").onSnapshot(
    (snap) => {
      products = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderProducts();
            syncCatalog();
    },
    (err) => {
      $("#productsList").textContent = "❌ ما قدرت أجيب المنتجات: " + err.code;
    }
  );
}

function renderProducts() {
  const list = $("#productsList");
  list.innerHTML = "";
  $("#productsCount").textContent = products.length;

  if (!products.length) {
    list.append(el("p", "status", "ما في منتجات لسا، اضغط ➕ منتج جديد"));
    return;
  }

  products.forEach((p) => {
    const item = el("div", "admin-item" + (p.active ? "" : " off"));

    // الاسم + الحالة
    const top = el("div", "item-top");
    const cat = CATEGORIES[p.category] || { icon: "🛍️", name: "?" };
    const head = el("div", "item-head");
    if (p.imageUrl) {
      const img = el("img", "thumb");
      img.src = p.imageUrl.replace("/upload/", "/upload/f_auto,q_auto,w_120/");
      img.alt = "";
      head.append(img);
    } else {
      head.append(el("span", "thumb", cat.icon));
    }
    head.append(el("strong", null, p.name));
    top.append(head);
    let tag;
    if (!p.active) tag = el("span", "tag tag-off", "ملغي");
    else if (p.stock <= 0) tag = el("span", "tag tag-out", "نفدت الكمية");
    else tag = el("span", "tag tag-on", "مفعّل");
    top.append(tag);

    // السعر والكمية
    const meta = el("div", "item-meta");
    const priceBox = el("span", null, "💵 " + money(p.price) + " ");
    if (p.oldPrice) priceBox.append(el("del", null, money(p.oldPrice)));
    meta.append(priceBox, el("span", null, `📦 الكمية: ${p.stock}`), el("span", null, cat.name));

    // الأزرار
    const actions = el("div", "item-actions");
    const editBtn = el("button", "btn btn-outline", "✏️ تعديل");
    editBtn.onclick = () => openForm(p);
    const toggleBtn = el("button", "btn btn-outline", p.active ? "🔴 إلغاء" : "🟢 تفعيل");
    toggleBtn.onclick = () => toggleActive(p);
    const delBtn = el("button", "btn btn-danger", "🗑️ حذف");
    delBtn.onclick = () => deleteProduct(p);
    actions.append(editBtn, toggleBtn, delBtn);

    item.append(top, meta, actions);
    list.append(item);
  });
}

// ===== 📝 فورم الإضافة / التعديل =====
function openForm(p) {
  editingId = p ? p.id : null;
  $("#formTitle").textContent = p ? "✏️ تعديل منتج" : "➕ منتج جديد";
  $("#pName").value = p ? p.name : "";
  $("#pCategory").value = p ? p.category : "phones";
  $("#pDesc").value = p ? p.description || "" : "";
  $("#pPrice").value = p ? p.price : "";
  $("#pOldPrice").value = p && p.oldPrice ? p.oldPrice : "";
  $("#pStock").value = p ? p.stock : "";
  $("#pActive").checked = p ? p.active : true;
  $("#pImage").value = "";
  pendingFile = null;
  currentImageUrl = p && p.imageUrl ? p.imageUrl : "";
  showPreview(currentImageUrl);
  $("#formMsg").textContent = "";
  $("#productForm").hidden = false;
  $("#productForm").scrollIntoView({ behavior: "smooth" });
}

function closeForm() {
  editingId = null;
  pendingFile = null;
  currentImageUrl = "";
  showPreview("");
  $("#productForm").hidden = true;
  $("#productForm").reset();
}

// ===== 🖼️ الصور =====
function showPreview(src) {
  $("#imgPreviewBox").hidden = !src;
  $("#imgPreview").src = src || "";
}

$("#pImage").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    $("#formMsg").textContent = "⚠️ لازم تختار صورة";
    e.target.value = "";
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    $("#formMsg").textContent = "⚠️ الصورة كبيرة كثير (أكثر من 15 ميجا)";
    e.target.value = "";
    return;
  }
  $("#formMsg").textContent = "";
  pendingFile = file;
  showPreview(URL.createObjectURL(file));
});

$("#removeImgBtn").addEventListener("click", () => {
  pendingFile = null;
  currentImageUrl = "";
  $("#pImage").value = "";
  showPreview("");
});

// تصغير الصورة على الجوال قبل الرفع (أسرع بكثير على النت الضعيف)
function compressImage(file, maxSize = 1200, quality = 0.85) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file); // إذا ما قدر يصغّرها، بنرفع الأصلية
    };
    img.src = url;
  });
}

// رفع الصورة لـ Cloudinary وبيرجع رابطها
function uploadImage(file) {
  return compressImage(file).then((blob) => {
    const form = new FormData();
    form.append("file", blob);
    form.append("upload_preset", UPLOAD_PRESET);
    return fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: "POST",
      body: form
    });
  })
    .then((res) => res.json())
    .then((data) => {
      if (!data.secure_url) throw new Error(data.error ? data.error.message : "upload");
      return data.secure_url;
    });
}

$("#newProductBtn").addEventListener("click", () => openForm(null));
$("#cancelBtn").addEventListener("click", closeForm);

$("#productForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = $("#formMsg");

  const price = Number($("#pPrice").value);
  const oldPriceRaw = $("#pOldPrice").value.trim();
  const oldPrice = oldPriceRaw ? Number(oldPriceRaw) : null;
  const stock = Number($("#pStock").value);

  // ✅ فحص البيانات قبل الحفظ
  if (!(price > 0)) return (msg.textContent = "⚠️ السعر لازم يكون أكبر من صفر");
  if (oldPrice !== null && oldPrice <= price)
    return (msg.textContent = "⚠️ السعر قبل الخصم لازم يكون أكبر من السعر الحالي");
  if (!Number.isInteger(stock) || stock < 0)
    return (msg.textContent = "⚠️ الكمية لازم تكون رقم صحيح (0 أو أكثر)");

  const data = {
    name: $("#pName").value.trim(),
    category: $("#pCategory").value,
    description: $("#pDesc").value.trim(),
    price: price,
    oldPrice: oldPrice,
    stock: stock,
    active: $("#pActive").checked,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  const btn = $("#saveBtn");
  btn.disabled = true;

  // 1️⃣ إذا في صورة جديدة: نرفعها أول
  let imageJob;
  if (pendingFile) {
    btn.textContent = "⏳ جاري رفع الصورة...";
    imageJob = uploadImage(pendingFile);
  } else {
    imageJob = Promise.resolve(currentImageUrl);
  }

  imageJob
    .catch((err) => {
      throw { code: "صورة: " + err.message };
    })
    // 2️⃣ بعدين نحفظ المنتج مع رابط الصورة
    .then((imageUrl) => {
      btn.textContent = "⏳ جاري الحفظ...";
      data.imageUrl = imageUrl || "";
      if (editingId) return productsRef.doc(editingId).update(data);
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      return productsRef.add(data);
    })
    .then(() => closeForm())
    .catch((err) => (msg.textContent = "❌ ما انحفظ: " + (err.code || err.message)))
    .finally(() => {
      btn.disabled = false;
      btn.textContent = "💾 حفظ المنتج";
    });
});

// ===== 🔴🟢 إلغاء / تفعيل =====
function toggleActive(p) {
  productsRef.doc(p.id)
    .update({ active: !p.active, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
    .catch((err) => alert("❌ ما زبط: " + err.code));
}

// ===== 🗑️ حذف =====
function deleteProduct(p) {
  if (!confirm(`متأكد بدك تحذف "${p.name}"؟ ما في رجعة 🗑️`)) return;
  productsRef.doc(p.id).delete().catch((err) => alert("❌ ما انحذف: " + err.code));
}

// =====================================================
// ===== 🗂️ إظهار / إخفاء الأصناف =====
// =====================================================
const catSettingsRef = db.collection("settings").doc("categories");

function loadCategories() {
  catSettingsRef.get()
    .then((snap) => renderCatToggles(snap.exists ? snap.data() : {}))
    .catch((err) => ($("#catMsg").textContent = "❌ " + err.code));
}

function renderCatToggles(visibility) {
  const box = $("#catToggles");
  box.innerHTML = "";

  Object.keys(CATEGORIES).forEach((key) => {
    const row = el("label", "cat-toggle");
    row.append(el("span", null, `${CATEGORIES[key].icon} ${CATEGORIES[key].name}`));

    const sw = el("span", "switch");
    const input = el("input");
    input.type = "checkbox";
    input.checked = visibility[key] !== false; // الافتراضي: ظاهر
    input.onchange = () => {
      $("#catMsg").textContent = "";
      catSettingsRef.set({ [key]: input.checked }, { merge: true })
        .catch((err) => {
          input.checked = !input.checked; // رجّعه زي ما كان
          $("#catMsg").textContent = "❌ ما انحفظ: " + err.code;
        });
    };
    sw.append(input, el("span", "slider"));
    row.append(sw);
    box.append(row);
  });
}

// ===== 🔗 ربطها بالدخول والخروج =====
auth.onAuthStateChanged((user) => {
  if (user && user.uid === OWNER_UID) {
    watchProducts();
    loadCategories();
  } else if (stopProducts) {
    stopProducts();
    stopProducts = null;
  }
});

// =====================================================
// ===== 🧾 الطلبات =====
// =====================================================
const ordersRef = db.collection("orders");
let orders = [];
let ordersFilter = "pending";
let stopOrders = null;

const STATUS = {
  pending: { label: "جديد", cls: "tag-pending" },
  confirmed: { label: "مؤكد", cls: "tag-on" },
  cancelled: { label: "ملغي", cls: "tag-off" }
};

function formatDate(ts) {
  if (!ts || !ts.toDate) return "الآن";
  const d = ts.toDate();
  return d.toLocaleDateString("en-GB") + " " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// ===== 👀 مراقبة الطلبات لحظياً =====
function watchOrders() {
  if (stopOrders) return;
  stopOrders = ordersRef.orderBy("createdAt", "desc").limit(200).onSnapshot(
    (snap) => {
      orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderOrders();
      updateOrderStats();
    },
    (err) => {
      $("#ordersList").textContent = "❌ ما قدرت أجيب الطلبات: " + err.code;
    }
  );
}

// ===== 📊 أرقام الطلبات =====
function updateOrderStats() {
  const confirmed = orders.filter((o) => o.status === "confirmed");
  const pending = orders.filter((o) => o.status === "pending");
  const sales = confirmed.reduce((s, o) => s + (o.total || 0), 0);
  $("#buyersCount").textContent = confirmed.length;
  $("#pendingCount").textContent = pending.length;
  $("#salesTotal").textContent = money(sales);
  updateOrdersBadge();
}

// ===== 🔘 فلتر الطلبات =====
document.querySelectorAll(".filter-btn").forEach((b) => {
  b.addEventListener("click", () => {
    ordersFilter = b.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach((x) =>
      x.classList.toggle("active", x === b)
    );
    renderOrders();
  });
});

// ===== 🧾 عرض الطلبات =====
function renderOrders() {
  const list = $("#ordersList");
  list.innerHTML = "";
  const shown = ordersFilter === "all" ? orders : orders.filter((o) => o.status === ordersFilter);

  if (!shown.length) {
    list.append(el("p", "status", "ما في طلبات هون 🧾"));
    return;
  }

  shown.forEach((o) => {
    const item = el("div", "admin-item" + (o.status === "cancelled" ? " off" : ""));

    // رقم الطلب + الحالة
    const top = el("div", "item-top");
    const st = STATUS[o.status] || STATUS.pending;
    top.append(el("strong", null, `#${o.orderId}`), el("span", "tag " + st.cls, st.label));

    // التاريخ
    const meta = el("div", "item-meta");
    meta.append(el("span", null, "🕒 " + formatDate(o.createdAt)));

    // المنتجات
    const itemsBox = el("div", "order-items");
    (o.items || []).forEach((it) => {
      let line = `• ${it.name} — ${it.qty} × ${money(it.price)}`;
      if (it.description) line += ` (${it.description})`;
      itemsBox.append(el("div", null, line));
    });
    itemsBox.append(el("div", "order-total", "💵 الإجمالي: " + money(o.total || 0)));

    // الزبون
    const c = o.customer || {};
    const cust = el("div", "order-customer");
    cust.append(el("span", null, "👤 " + (c.name || "")));
    const phoneLine = el("span", null, "📞 ");
    const tel = el("a", null, c.phone || "");
    tel.href = "tel:" + (c.phone || "").replace(/[^\d+]/g, "");
    phoneLine.append(tel);
    cust.append(phoneLine, el("span", null, "📍 " + (c.address || "")));

    item.append(top, meta, itemsBox, cust);

    // الأزرار حسب الحالة
    const actions = el("div", "order-actions");
    if (o.status === "pending") {
      const ok = el("button", "btn btn-gold", "✅ تأكيد الطلب");
      ok.onclick = () => confirmOrder(o, ok);
      const no = el("button", "btn btn-danger", "❌ إلغاء");
      no.onclick = () => cancelOrder(o);
      actions.append(ok, no);
    } else if (o.status === "confirmed") {
      const back = el("button", "btn btn-danger", "↩️ إلغاء وإرجاع الكمية");
      back.onclick = () => returnOrder(o, back);
      actions.append(back);
    }
    if (actions.children.length) item.append(actions);

    list.append(item);
  });
}

// ===== ✅ تأكيد الطلب + إنقاص الكمية =====
// Transaction: يا بيصير كل شي مع بعض، يا ما بيصير ولا شي
function confirmOrder(o, btn) {
  if (!confirm(`تأكيد الطلب #${o.orderId}؟ الكمية رح تنقص من المخزون 📦`)) return;
  btn.disabled = true;
  btn.textContent = "⏳...";

  db.runTransaction(async (t) => {
    const items = o.items || [];
    const refs = items.map((it) => productsRef.doc(it.productId));
    const snaps = [];
    for (const r of refs) snaps.push(await t.get(r)); // القراءة أول

    // نفحص الكمية لكل منتج
    snaps.forEach((s, i) => {
      if (!s.exists) return; // منتج انحذف: بنتجاهله
      const stock = s.data().stock || 0;
      if (stock < items[i].qty) {
        throw new Error(`الكمية مش كافية من "${items[i].name}" (المتوفر ${stock})`);
      }
    });

    // بعدين الكتابة
    snaps.forEach((s, i) => {
      if (!s.exists) return;
      t.update(refs[i], {
        stock: s.data().stock - items[i].qty,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    t.update(ordersRef.doc(o.id), {
      status: "confirmed",
      confirmedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  })
    .catch((err) => {
      alert("❌ ما تأكد الطلب: " + (err.message || err.code));
      btn.disabled = false;
      btn.textContent = "✅ تأكيد الطلب";
    });
}

// ===== ❌ إلغاء طلب جديد =====
function cancelOrder(o) {
  if (!confirm(`إلغاء الطلب #${o.orderId}؟`)) return;
  ordersRef.doc(o.id)
    .update({ status: "cancelled", cancelledAt: firebase.firestore.FieldValue.serverTimestamp() })
    .catch((err) => alert("❌ ما زبط: " + err.code));
}

// ===== ↩️ إلغاء طلب مؤكد + إرجاع الكمية للمخزون =====
function returnOrder(o, btn) {
  if (!confirm(`إلغاء الطلب المؤكد #${o.orderId} وإرجاع الكمية للمخزون؟`)) return;
  btn.disabled = true;

  db.runTransaction(async (t) => {
    const items = o.items || [];
    const refs = items.map((it) => productsRef.doc(it.productId));
    const snaps = [];
    for (const r of refs) snaps.push(await t.get(r));

    snaps.forEach((s, i) => {
      if (!s.exists) return;
      t.update(refs[i], {
        stock: (s.data().stock || 0) + items[i].qty,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    t.update(ordersRef.doc(o.id), {
      "auth/invalid-email"
        ? "❌ الإيميل مكتوب غلط"status: "cancelled",
      cancelledAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  })
    .catch((err) => {
      alert("❌ ما زبط: " + (err.message || err.code));
      btn.disabled = false;
    });
}

// ===== 🔗 ربطها بالدخول والخروج =====
auth.onAuthStateChanged((user) => {
  if (user && user.uid === OWNER_UID) {
    watchOrders();
  } else if (stopOrders) {
    stopOrders();
    stopOrders = null;
  }
});

// =====================================================
// ===== 🗂️ التنقل بين أقسام اللوحة =====
// =====================================================
function showPanel(name) {
  document.querySelectorAll(".panel-view").forEach((v) => {
    v.hidden = v.dataset.view !== name;
  });
  document.querySelectorAll(".side-link[data-panel]").forEach((l) => {
    l.classList.toggle("active", l.dataset.panel === name);
  });
  window.scrollTo(0, 0);
}
document.querySelectorAll(".side-link[data-panel]").forEach((l) => {
  l.addEventListener("click", () => showPanel(l.dataset.panel));
});

// 🔴 رقم الطلبات الجديدة على زر "الطلبات" بالقائمة
function updateOrdersBadge() {
  const pending = orders.filter((o) => o.status === "pending").length;
  $("#ordersBadge").textContent = pending;
  $("#ordersBadge").hidden = pending === 0;
}
// 🔑 نسيت كلمة السر
$("#forgotBtn").addEventListener("click", () => {
  const email = $("#email").value.trim().toLowerCase();
  const msg = $("#loginMsg");
  if (!email) {
    msg.textContent = "✍️ اكتب إيميلك فوق أول، وبعدين اضغط نسيت كلمة السر";
    return;
  }
  msg.textContent = "⏳ جاري الإرسال...";
  auth
    .sendPasswordResetEmail(email)
    .then(() => {
      msg.textContent = "📧 بعتنالك رابط على " + email + " — افتح إيميلك (وشوف الـ Spam كمان)";
    })
    .catch((err) => {
            msg.textContent = err.code === "auth/invalid-email"
        ? "❌ الإيميل مكتوب غلط"
        : "❌ ما زبط: " + (err.message || err.code);
    });
});
// =====================================================
// ===== 📚 الكتالوج: ملف واحد فيه كل المنتجات =====
// =====================================================
// المتجر بيقرأ هاد الملف بس (قراءة وحدة لكل زائر بدل قراءة لكل منتج)
const catalogRef = db.collection("settings").doc("catalog");
let lastCatalog = "";

function syncCatalog() {
  const items = products.map((p) => ({
    id: p.id,
    name: p.name || "",
    category: p.category || "",
    description: p.description || "",
    price: p.price || 0,
    oldPrice: p.oldPrice ?? null,
    stock: p.stock || 0,
    active: p.active !== false,
    imageUrl: p.imageUrl || ""
  }));
  const json = JSON.stringify(items);
  if (json === lastCatalog) return; // ما في تغيير، ما بنكتب
  lastCatalog = json;
  catalogRef
    .set({ items: items, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
    .catch((err) => {
      lastCatalog = "";
      alert("⚠️ ما قدرت أحدّث الكتالوج: " + (err.message || err.code));
    });
}
// =====================================================
// ===== 👁️ زياراتك إنت ما بتنعدّ + تصفير العدّاد =====
// =====================================================
auth.onAuthStateChanged((user) => {
  try {
    if (user && user.uid === OWNER_UID) localStorage.setItem("lavento_owner", "1");
  } catch (e) { /* مش مشكلة */ }
});

$("#resetVisitsBtn").addEventListener("click", () => {
  if (!confirm("متأكد بدك تصفّر عدّاد الزوار؟ ما بينرجع.")) return;
  db.collection("stats").doc("visitors")
    .set({ visits: 0 })
    .then(() => loadStats())
    .catch((err) => alert("❌ ما زبط: " + (err.message || err.code)));
});
