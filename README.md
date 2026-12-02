# 🛍️ LAVENTO | لافينتو

متجر إلكتروني متعدد الأصناف مع لوحة تحكم كاملة لصاحب المتجر، مبني بـ HTML/CSS/JavaScript وFirebase، وتم تطويره بالكامل من الموبايل.

An Arabic (RTL) multi-category e-commerce store with a full owner dashboard, built with vanilla JavaScript and Firebase, developed entirely on a phone.

🔗 **المتجر الحي | Live store:** https://asad1911asad-art.github.io/lavento/

---

## ✨ مميزات المتجر | Storefront

- 18 صنف مع قائمة جانبية قابلة للتمرير | 18 categories with a scrollable sidebar
- بحث عن المنتجات وسلة مشتريات تُحفظ على الجهاز | Product search and a persistent cart
- سعر قبل الخصم مشطوب مع نسبة الخصم | Struck-through old price with discount badge
- المخزون لحظي، والمنتج ينتهي تلقائياً عند نفاد الكمية | Live stock; sold-out products are disabled automatically
- إتمام الطلب عبر واتساب برسالة جاهزة فيها تفاصيل الطلب | WhatsApp checkout with a pre-filled order message
- شخصية ترحيبية متحركة وتصميم بنفسجي وذهبي | Animated welcome character, purple and gold theme

## 👑 لوحة التحكم | Admin dashboard

- تسجيل دخول لصاحب المتجر فقط (Firebase Authentication) | Owner-only login
- أقسام منفصلة: الرئيسية، الطلبات، المنتجات، الأصناف | Separate sections: overview, orders, products, categories
- إحصائيات: الزوار، الطلبات المؤكدة والجديدة، المبيعات | Analytics: visitors, confirmed and pending orders, sales
- إدارة الطلبات: تأكيد (ينقص المخزون)، إلغاء، إرجاع (يرجّع المخزون) باستخدام Firestore Transactions | Order management with transactional stock updates
- إضافة وتعديل وحذف المنتجات مع رفع الصور | Product CRUD with image upload
- إظهار وإخفاء الأصناف عن الزبائن | Show or hide categories
- لا يتم احتساب زيارات صاحب المتجر | Owner visits are excluded from analytics

## 🧰 التقنيات | Tech stack

| الجزء | الأداة |
|---|---|
| الواجهة | HTML, CSS, JavaScript (بدون مكتبات) |
| قاعدة البيانات | Firebase Firestore (تحديث لحظي) |
| تسجيل الدخول | Firebase Authentication |
| الصور | Cloudinary (ضغط في المتصفح قبل الرفع + تحسين تلقائي) |
| الاستضافة | GitHub Pages |

## ⚙️ قرارات تقنية | Engineering notes

- **الكتالوج:** كل المنتجات بوثيقة واحدة، فالزائر يقرأ مرة واحدة بدل قراءة لكل منتج، لتبقى الاستضافة ضمن الحدود المجانية | **Catalog document:** one read per visit instead of one per product, keeping Firestore reads low
- **قواعد الأمان:** القراءة عامة للمنتجات، والكتابة لصاحب المتجر فقط، والزبون يقدر يرسل طلب فقط بشروط تحقق صارمة (حالة الطلب، الحدود، رقم الجوال، وقت السيرفر) | **Security rules:** public reads, owner-only writes, strictly validated order creation
- **المخزون:** التأكيد والإرجاع داخل Transaction لمنع البيع الزائد | **Stock safety:** confirm and return run in transactions to prevent overselling

## 📁 هيكل المشروع | Structure

| الملف | الوظيفة |
|---|---|
| index.html, style.css, app.js | المتجر |
| admin.html, admin.js | لوحة التحكم |
| firebase-config.js | إعدادات Firebase |

## 👨‍💻 المطوّر | Author

**Abdallah** (عبدالله) | Computer Science student, Gaza
GitHub: [@asad1911asad-art](https://github.com/asad1911asad-art)

## 📄 الرخصة | License

MIT
