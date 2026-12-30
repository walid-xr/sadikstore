const translations = new Map([
  ['Afficher plus de commandes', ['Show more orders', 'عرض المزيد من الطلبات']],
  [
    'Boutique occupée. Réessayez dans un instant.',
    [
      'The store is busy. Try again in a moment.',
      'المتجر مشغول. حاول مرة أخرى بعد قليل.',
    ],
  ],
  ['Catégories', ['Categories', 'الفئات']],
  ['Mode sombre', ['Dark mode', 'الوضع الداكن']],
  ['Mode clair', ['Light mode', 'الوضع الفاتح']],
  [
    'SADIK — Mode homme au Maroc',
    ['SADIK — Menswear in Morocco', 'صادق — أزياء رجالية في المغرب'],
  ],
  ['Administration SADIK', ['SADIK Admin', 'إدارة صادق']],
  ['Mode homme', ['Menswear', 'أزياء رجالية']],
  ['Nouvelle collection', ['New collection', 'تشكيلة جديدة']],
  [
    'Livraison partout au Maroc',
    ['Delivery across Morocco', 'التوصيل إلى جميع أنحاء المغرب'],
  ],
  ['Laâyoune, Maroc', ['Laayoune, Morocco', 'العيون، المغرب']],
  ['Menu', ['Menu', 'القائمة']],
  ['Accueil', ['Home', 'الرئيسية']],
  ['Boutique', ['Shop', 'المتجر']],
  ['Nouveautés', ['New arrivals', 'وصل حديثاً']],
  ['Contact', ['Contact', 'تواصل معنا']],
  ['Favoris', ['Favorites', 'المفضلة']],
  ['Rechercher', ['Search', 'بحث']],
  ['Panier', ['Shopping bag', 'سلة التسوق']],
  ['Découvrir la collection', ['Shop the collection', 'اكتشف التشكيلة']],
  ['Voir tout', ['View all', 'عرض الكل']],
  [
    'Afficher plus d’articles',
    ['Show more products', 'عرض المزيد من المنتجات'],
  ],
  ['Retour en haut ↑', ['Back to top ↑', 'العودة إلى الأعلى ↑']],
  ['Fermer', ['Close', 'إغلاق']],
  ['Favori', ['Favorite', 'المفضلة']],
  ['Tout', ['All', 'الكل']],
  [
    'Aucun article disponible.',
    ['No products available.', 'لا توجد منتجات متاحة.'],
  ],
  ['Photo', ['Photo', 'صورة']],
  ['Épuisé', ['Sold out', 'نفد المخزون']],
  ['épuisé', ['sold out', 'غير متوفر']],
  ['Prix sur demande', ['Ask for price', 'السعر عند الطلب']],
  ['Voir sur Instagram ↗', ['View on Instagram ↗', 'عرض على إنستغرام ↖']],
  [
    'Bonjour SADIK, pouvez-vous confirmer le prix et les tailles disponibles pour',
    [
      'Hi SADIK, can you confirm the price and available sizes for',
      'مرحباً صادق، هل يمكنكم تأكيد السعر والمقاسات المتوفرة لهذا المنتج',
    ],
  ],
  ['Tailles indiquées', ['Listed sizes', 'المقاسات المعلنة']],
  ['Tailles à confirmer', ['Check available sizes', 'المقاسات حسب التوفر']],
  ['Demander sur WhatsApp', ['Ask on WhatsApp', 'استفسر عبر واتساب']],
  ['Choisir la taille', ['Select a size', 'اختر المقاس']],
  ['Ajouter au panier', ['Add to bag', 'أضف إلى السلة']],
  ['Retirer des favoris', ['Remove from favorites', 'إزالة من المفضلة']],
  ['Ajouter aux favoris', ['Add to favorites', 'أضف إلى المفضلة']],
  [
    'Quantité maximale dans le panier',
    ['Maximum quantity already in bag', 'وصلت إلى الكمية القصوى'],
  ],
  ['Limite du panier atteinte', ['Bag limit reached', 'وصلت إلى حد السلة']],
  ['Votre panier est vide.', ['Your bag is empty.', 'سلة التسوق فارغة.']],
  ['Voir la boutique', ['View store', 'عرض المتجر']],
  ['Taille', ['Size', 'المقاس']],
  ['Diminuer', ['Decrease quantity', 'تقليل الكمية']],
  ['Augmenter', ['Increase quantity', 'زيادة الكمية']],
  ['Supprimer', ['Delete', 'حذف']],
  ['Total hors livraison', ['Total excluding delivery', 'المجموع دون التوصيل']],
  [
    'Envoyez le message préparé sur WhatsApp. La boutique vous confirmera la disponibilité et les frais de livraison.',
    [
      'Send the prepared WhatsApp message. The store will confirm availability and delivery fees.',
      'أرسل الرسالة الجاهزة عبر واتساب. سيؤكد المتجر توفر المنتجات وتكلفة التوصيل.',
    ],
  ],
  ['Commander sur WhatsApp', ['Order on WhatsApp', 'اطلب عبر واتساب']],
  ['Continuer mes achats', ['Continue shopping', 'متابعة التسوق']],
  [
    'Stock ou prix modifié. Rechargez la page pour vérifier votre panier.',
    [
      'Stock or prices changed. Reload to check your bag.',
      'تغيّر المخزون أو السعر. أعد تحميل الصفحة لمراجعة السلة.',
    ],
  ],
  [
    'Réessayez dans une minute.',
    ['Try again in a minute.', 'حاول مجدداً بعد دقيقة.'],
  ],
  [
    'Connexion impossible. Réessayez.',
    ['Could not connect. Please try again.', 'تعذر الاتصال. حاول مجدداً.'],
  ],
  [
    'Aucun favori pour le moment.',
    ['No favorites yet.', 'لم تضف أي منتج إلى المفضلة بعد.'],
  ],
  ['Recherche', ['Search', 'البحث']],
  ['Rechercher un article', ['Search products', 'ابحث عن منتج']],
  ['Aucun résultat.', ['No results found.', 'لا توجد نتائج.']],
  ['Tous les articles', ['All products', 'كل المنتجات']],
  ['Recharger la boutique', ['Reload store', 'إعادة تحميل المتجر']],
  ['DH', ['MAD', 'د.م.']],
  [
    'Bonjour SADIK, je souhaite confirmer ma commande',
    ['Hi SADIK, I’d like to confirm my order', 'مرحباً صادق، أود تأكيد طلبي'],
  ],
  [
    'Pouvez-vous confirmer la disponibilité et les frais de livraison ?',
    [
      'Can you confirm availability and delivery fees?',
      'هل يمكنكم تأكيد التوفر وتكلفة التوصيل؟',
    ],
  ],
  ['Vestes', ['Jackets', 'سترات']],
  ['Baskets', ['Sneakers', 'أحذية رياضية']],
  ['Pantalons', ['Pants', 'سراويل']],
  ['Pulls', ['Sweaters', 'كنزات']],
  ['Sweats', ['Hoodies', 'سويت شيرت']],
  ['Veste zippée', ['Zip-up jacket', 'سترة بسحّاب']],
  ['Sneakers bicolores', ['Two-tone sneakers', 'حذاء رياضي بلونين']],
  ['Pantalon en velours côtelé', ['Corduroy pants', 'سروال مخمل مضلّع']],
  ['Sneakers basses', ['Low-top sneakers', 'حذاء رياضي منخفض']],
  ['Veste double face', ['Reversible jacket', 'سترة بوجهين']],
  [
    'Coupe-vent bicolore',
    ['Two-tone windbreaker', 'سترة واقية من الرياح بلونين'],
  ],
  ['Doudoune à capuche', ['Hooded puffer jacket', 'سترة مبطنة بغطاء رأس']],
  ['Sneakers blanches', ['White sneakers', 'حذاء رياضي أبيض']],
  ['Pull en maille écru', ['Cream knit sweater', 'كنزة محبوكة كريمية']],
  [
    'Pull en maille bordeaux',
    ['Burgundy knit sweater', 'كنزة محبوكة باللون العنابي'],
  ],
  [
    'Pull en maille taupe',
    ['Taupe knit sweater', 'كنزة محبوكة بلون بني رمادي'],
  ],
  [
    'Pull en maille bleu marine',
    ['Navy knit sweater', 'كنزة محبوكة باللون الكحلي'],
  ],
  ['Pull en maille gris', ['Gray knit sweater', 'كنزة محبوكة رمادية']],
  ['Jean matcha', ['Matcha green jeans', 'جينز أخضر ماتشا']],
  ['Jean chocolat', ['Chocolate brown jeans', 'جينز بني شوكولاتة']],
  ['Hoodie gris ou noir', ['Gray or black hoodie', 'هودي رمادي أو أسود']],
  ['Pull turc', ['Turkish sweater', 'كنزة تركية']],
  ['Hoodie court imprimé', ['Printed cropped hoodie', 'هودي قصير مطبوع']],
  ['Blouson marron', ['Brown jacket', 'سترة بنية']],
  ['Hoodie court gris', ['Gray cropped hoodie', 'هودي رمادي قصير']],
  ['Pantalon chino', ['Chino pants', 'سروال تشينو']],
  ['Pull rayé', ['Striped sweater', 'كنزة مخططة']],
  [
    'Pull en maille bordeaux à col rond',
    ['Burgundy crewneck sweater', 'كنزة عنابية بياقة مستديرة'],
  ],
  ['Baskets à semelle épaisse', ['Chunky sneakers', 'حذاء رياضي بنعل سميك']],
  ['Déconnexion', ['Sign out', 'تسجيل الخروج']],
  [
    'Mot de passe incorrect. Réessayez.',
    ['Incorrect password. Try again.', 'كلمة المرور غير صحيحة. حاول مجدداً.'],
  ],
  [
    'Session expirée. Reconnectez-vous.',
    ['Session expired. Sign in again.', 'انتهت الجلسة. سجّل الدخول مجدداً.'],
  ],
  [
    'Stock insuffisant ou article modifié. Actualisez les données avant de réessayer.',
    [
      'Insufficient stock or product changed. Refresh before trying again.',
      'الكمية غير كافية أو تم تعديل المنتج. حدّث الصفحة ثم حاول مجدداً.',
    ],
  ],
  ['Patientez une minute.', ['Please wait a minute.', 'يرجى الانتظار دقيقة.']],
  [
    'Vérifiez les champs et la photo.',
    ['Check the fields and photo.', 'تحقق من الحقول والصورة.'],
  ],
  ['Administration', ['Store management', 'إدارة المتجر']],
  ['Connexion', ['Sign in', 'تسجيل الدخول']],
  ['Mot de passe', ['Password', 'كلمة المرور']],
  ['Afficher le mot de passe', ['Show password', 'إظهار كلمة المرور']],
  ['Masquer le mot de passe', ['Hide password', 'إخفاء كلمة المرور']],
  ['Se connecter', ['Sign in', 'دخول']],
  ['Session jusqu’à', ['Session ends at', 'تنتهي الجلسة في']],
  ['Ma boutique', ['My store', 'متجري']],
  ['Articles', ['Products', 'المنتجات']],
  ['Commandes', ['Orders', 'الطلبات']],
  ['Vitrine', ['Storefront', 'الواجهة']],
  ['En ligne', ['Published', 'منشور']],
  ['À compléter', ['Incomplete', 'غير مكتمل']],
  ['Stock faible', ['Low stock', 'مخزون منخفض']],
  ['En attente', ['Pending', 'قيد الانتظار']],
  [
    'Publiez un article pour configurer la vitrine.',
    [
      'Publish a product to set up the storefront.',
      'انشر منتجاً لإعداد واجهة المتجر.',
    ],
  ],
  ['Photo principale', ['Main photo', 'الصورة الرئيسية']],
  ['Photo de droite', ['Second photo', 'الصورة الثانية']],
  ['Titre de la collection', ['Collection title', 'عنوان التشكيلة']],
  ['Sur-titre', ['Subtitle', 'العنوان الفرعي']],
  ['Bandeau de livraison', ['Delivery banner', 'شريط التوصيل']],
  ['Ville et pays', ['City and country', 'المدينة والبلد']],
  [
    'WhatsApp de commande (212 suivi de 9 chiffres)',
    [
      'Order WhatsApp number (212 and 9 digits)',
      'رقم واتساب للطلبات (212 ثم 9 أرقام)',
    ],
  ],
  ['Articles à la une', ['Featured products', 'منتجات مميزة']],
  [
    'Sélectionnez jusqu’à quatre articles. Les nouveautés complètent les places libres.',
    [
      'Choose up to four products. New arrivals fill any remaining spots.',
      'اختر حتى أربعة منتجات. تُملأ الأماكن المتبقية بأحدث المنتجات.',
    ],
  ],
  ['Publier les modifications', ['Publish changes', 'نشر التغييرات']],
  ['Modifications publiées.', ['Changes published.', 'تم نشر التغييرات.']],
  ['Actualiser', ['Refresh', 'تحديث']],
  [
    'Vérifiez la référence et le montant reçus sur WhatsApp avant de confirmer.',
    [
      'Check the order reference and amount on WhatsApp before confirming.',
      'تحقق من رقم الطلب والمبلغ على واتساب قبل التأكيد.',
    ],
  ],
  ['Référence ou article', ['Reference or product', 'رقم الطلب أو المنتج']],
  ['Rechercher une commande', ['Search orders', 'ابحث عن طلب']],
  ['État', ['Status', 'الحالة']],
  ['Confirmée', ['Confirmed', 'تم التأكيد']],
  ['Annulée', ['Canceled', 'ملغى']],
  ['Aucune commande.', ['No orders.', 'لا توجد طلبات.']],
  ['État enregistré.', ['Status saved.', 'تم حفظ الحالة.']],
  ['+ Ajouter un article', ['+ Add product', '+ إضافة منتج']],
  ['Filtrer les articles', ['Filter products', 'تصفية المنتجات']],
  ['Tous', ['All', 'الكل']],
  ['Masqués', ['Hidden', 'مخفية']],
  ['Stock faible (1–3)', ['Low stock (1–3)', 'مخزون منخفض (1–3)']],
  ['Épuisés', ['Sold out', 'نفد المخزون']],
  ['Stock non suivi', ['Untracked', 'غير متتبّع']],
  ['Tailles à préciser', ['Sizes needed', 'حدّد المقاسات']],
  ['Sur demande', ['On request', 'عند الطلب']],
  ['Masqué', ['Hidden', 'مخفي']],
  ['Modifier', ['Edit', 'تعديل']],
  ['Supprimer définitivement «', ['Permanently delete “', 'هل تريد حذف «']],
  [
    '» de la boutique ? Les commandes existantes seront conservées.',
    [
      '” from the store? Existing orders will be kept.',
      '» نهائياً من المتجر؟ سيتم الاحتفاظ بالطلبات السابقة.',
    ],
  ],
  ['Article supprimé.', ['Product deleted.', 'تم حذف المنتج.']],
  ['en stock', ['in stock', 'متوفر']],
  ['suivi partiel', ['partial tracking', 'تتبّع جزئي']],
  ['Modifier l’article', ['Edit product', 'تعديل المنتج']],
  ['Nouvel article', ['New product', 'منتج جديد']],
  ['Photos', ['Photos', 'الصور']],
  ['Ajouter des photos', ['Add photos', 'إضافة صور']],
  [
    'La première photo apparaît dans le catalogue. JPEG, PNG ou WebP, 4 Mo par photo.',
    [
      'The first photo appears in the catalog. JPEG, PNG or WebP, up to 4 MB each.',
      'تظهر الصورة الأولى في المتجر. الصيغ المقبولة JPEG أو PNG أو WebP، بحد أقصى 4 ميغابايت لكل صورة.',
    ],
  ],
  ['Publication Instagram ↗', ['Instagram post ↗', 'منشور إنستغرام ↖']],
  ['Nom', ['Name', 'الاسم']],
  ['Catégorie', ['Category', 'الفئة']],
  ['Prix en DH', ['Price in MAD', 'السعر بالدرهم']],
  [
    'Tailles séparées par des virgules',
    ['Sizes separated by commas', 'المقاسات مفصولة بفواصل'],
  ],
  [
    'Sans prix ou tailles, les clients peuvent vous contacter sur WhatsApp.',
    [
      'If prices or sizes are missing, customers can ask on WhatsApp.',
      'عند غياب السعر أو المقاسات، يمكن للعملاء الاستفسار عبر واتساب.',
    ],
  ],
  ['Stock par taille', ['Stock by size', 'المخزون حسب المقاس']],
  [
    'Laissez vide pour ne pas suivre le stock. Avec 0, la taille est épuisée. Le stock baisse à la confirmation de la commande.',
    [
      'Leave blank to skip tracking. Zero means sold out. Confirming an order reduces stock.',
      'اترك الحقل فارغاً لإيقاف التتبّع. الصفر يعني نفاد المقاس. ينقص المخزون عند تأكيد الطلب.',
    ],
  ],
  ['Visible en boutique', ['Visible in store', 'عرض في المتجر']],
  ['Enregistrer', ['Save', 'حفظ']],
  ['Annuler', ['Cancel', 'إلغاء']],
  ['Supprimer cet article', ['Delete product', 'حذف المنتج']],
  ['Mettre en avant', ['Make cover', 'اجعلها رئيسية']],
  ['Principale', ['Cover', 'رئيسية']],
  ['Retirer', ['Remove', 'إزالة']],
  [
    'Choisissez trois photos maximum au total.',
    ['Choose up to three photos in total.', 'اختر ثلاث صور كحد أقصى.'],
  ],
  [
    'Vérifiez le format et la taille des photos (4 Mo maximum).',
    [
      'Check the file format and size (4 MB maximum).',
      'تحقق من صيغة الصور وحجمها (4 ميغابايت كحد أقصى).',
    ],
  ],
  [
    'Indiquez jusqu’à 12 tailles différentes, en lettres ou chiffres.',
    [
      'Enter up to 12 unique sizes using letters or numbers.',
      'أدخل حتى 12 مقاساً مختلفاً بالحروف أو الأرقام.',
    ],
  ],
  [
    'Ajoutez au moins une photo.',
    ['Add at least one photo.', 'أضف صورة واحدة على الأقل.'],
  ],
  ['Lecture impossible.', ['Cannot read file.', 'تعذرت قراءة الملف.']],
  ['Article enregistré.', ['Product saved.', 'تم حفظ المنتج.']],
])
const lang = (() => {
  const url = new URL(location.href)
  let saved
  try {
    saved = localStorage.getItem('language')
  } catch {}
  const value = url.searchParams.get('lang') || saved
  return ['ar', 'en'].includes(value) ? value : 'fr'
})()
const locale = { ar: 'ar-MA', en: 'en-GB', fr: 'fr-FR' }[lang]
const t = (key) =>
  lang === 'fr' ? key : (translations.get(key)?.[lang === 'ar' ? 1 : 0] ?? key)
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
const languagePicker = document.querySelector('#language')
const activeLanguage = languagePicker.querySelector(
  '[data-lang="' + lang + '"]',
)
const summary = languagePicker.querySelector('summary')
const label = { fr: 'Langue', ar: 'اللغة', en: 'Language' }[lang]
summary.setAttribute(
  'aria-label',
  label + ' · ' + activeLanguage.textContent.trim(),
)
summary.title = label
summary.prepend(
  activeLanguage.querySelector('img').cloneNode(),
  activeLanguage.querySelector('span').cloneNode(true),
)
activeLanguage.setAttribute('aria-current', 'true')
for (const a of languagePicker.querySelectorAll('a')) {
  const target = new URL(location.href)
  target.searchParams.set('lang', a.dataset.lang)
  a.href = target.href
}
try {
  localStorage.setItem('language', lang)
} catch {}
document.addEventListener('click', (e) => {
  if (!languagePicker.contains(e.target)) languagePicker.open = false
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && languagePicker.open) {
    languagePicker.open = false
    summary.focus()
  }
})
languagePicker.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !languagePicker.contains(e.relatedTarget))
    languagePicker.open = false
})

function translateStatic() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    const key = node.data.trim()
    if (key && translations.has(key)) node.data = node.data.replace(key, t(key))
  }
  for (const el of document.querySelectorAll('[aria-label]'))
    el.setAttribute('aria-label', t(el.getAttribute('aria-label')))
  document.title = t(document.title)
}
translateStatic()
function localizedOrder(text) {
  if (lang === 'fr') return text
  return text
    .split('\n')
    .map((line) => {
      const item = line.match(/^(\d+ × )(.+)( \([A-Z0-9]+\) — \d+) DH$/)
      if (item) return item[1] + t(item[2]) + item[3] + ' ' + t('DH')
      const total = line.match(/^Total hors livraison : (\d+) DH$/)
      if (total)
        return t('Total hors livraison') + ' : ' + total[1] + ' ' + t('DH')
      const intro = 'Bonjour SADIK, je souhaite confirmer ma commande'
      if (line.startsWith(intro)) return t(intro) + line.slice(intro.length)
      return t(line)
    })
    .join('\n')
}
