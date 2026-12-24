// Olam HALAL — interfeys matnlari: [o‘zbekcha, русский, English, العربية]
export const DICT = {
  nav_home: ['Bosh sahifa', 'Главная', 'Home', 'الرئيسية'],
  nav_scan: ['Skaner', 'Сканер', 'Scanner', 'الماسح'],
  nav_boycott: ['Boykot', 'Бойкот', 'Boycott', 'المقاطعة'],
  nav_history: ['Tarix', 'История', 'History', 'السجل'],
  nav_profile: ['Profil', 'Профиль', 'Profile', 'الملف'],
  back: ['Orqaga', 'Назад', 'Back', 'رجوع'],
  close: ['Yopish', 'Закрыть', 'Close', 'إغلاق'],
  cancel: ['Bekor qilish', 'Отмена', 'Cancel', 'إلغاء'],
  ok: ['OK', 'OK', 'OK', 'حسنًا'],
  retry: ['Qayta urinish', 'Повторить', 'Try again', 'إعادة المحاولة'],
  search: ['Qidiruv', 'Поиск', 'Search', 'بحث'],
  find: ['Izlash', 'Найти', 'Search', 'ابحث'],
  check: ['Tekshirish', 'Проверить', 'Check', 'تحقق'],
  send: ['Yuborish', 'Отправить', 'Send', 'إرسال'],
  delete: ['O‘chirish', 'Удалить', 'Delete', 'حذف'],
  all: ['Hammasi', 'Все', 'All', 'الكل'],
  link: ['havola', 'ссылка', 'link', 'رابط'],
  ago_now: ['hozirgina', 'только что', 'just now', 'الآن'],
  ago_min: ['{n} daqiqa oldin', '{n} мин назад', '{n} min ago', 'قبل {n} د'],
  ago_h: ['{n} soat oldin', '{n} ч назад', '{n} h ago', 'قبل {n} س'],
  err_title: ['Xatolik', 'Ошибка', 'Error', 'خطأ'],
  err_net: [
    'Internet aloqasi yo‘q. Ulanishni tekshiring.',
    'Нет подключения к интернету.',
    'No internet connection.',
    'لا يوجد اتصال بالإنترنت.'
  ],
  err_auth: [
    'Hisobni tasdiqlab bo‘lmadi. Olam ilovasini Telegram’da qayta oching.',
    'Не удалось подтвердить аккаунт. Откройте Olam в Telegram заново.',
    'Could not verify your account. Reopen Olam in Telegram.',
    'تعذر التحقق من الحساب. أعد فتح Olam في تيليجرام.'
  ],
  err_rate: [
    'Juda ko‘p so‘rov. Birozdan keyin urinib ko‘ring.',
    'Слишком много запросов. Попробуйте позже.',
    'Too many requests. Try again shortly.',
    'طلبات كثيرة جدًا. حاول بعد قليل.'
  ],
  err_server: ['Serverda xatolik', 'Ошибка сервера', 'Server error', 'خطأ في الخادم'],
  err_upstream: [
    'Mahsulot bazalari hozir javob bermayapti. Birozdan keyin qayta urinib ko‘ring.',
    'Базы продуктов сейчас не отвечают. Попробуйте позже.',
    'Product databases are not responding. Try again later.',
    'قواعد بيانات المنتجات لا تستجيب حاليًا. حاول لاحقًا.'
  ],
  offline: ['Oflayn rejim', 'Офлайн', 'Offline', 'غير متصل'],
  offline_cached: [
    'Internet yo‘q — {d} dagi saqlangan natija ko‘rsatilmoqda.',
    'Нет интернета — показан сохранённый результат от {d}.',
    'Offline — showing the saved result from {d}.',
    'لا يوجد اتصال — تُعرض النتيجة المحفوظة بتاريخ {d}.'
  ],
  offline_hist: [
    'Internet yo‘q — qurilmada saqlangan tarix.',
    'Нет интернета — история, сохранённая на устройстве.',
    'Offline — history saved on this device.',
    'لا يوجد اتصال — السجل المحفوظ على الجهاز.'
  ],
  gate_txt: [
    'Olam HALAL Telegram orqali ochiladi: skan tarixingiz hisobingizga xavfsiz bog‘lanadi.',
    'Olam HALAL открывается через Telegram: история сканирования надёжно привязана к аккаунту.',
    'Olam HALAL opens inside Telegram so your scan history is securely tied to your account.',
    'يُفتح Olam HALAL عبر تيليجرام لربط سجل المسح بحسابك بأمان.'
  ],
  open_tg: ['Telegram’da ochish', 'Открыть в Telegram', 'Open in Telegram', 'افتح في تيليجرام'],
  home_site: ['Olam bosh sahifasi', 'Главная Olam', 'Olam home', 'صفحة Olam الرئيسية'],
  hello: [
    'Assalomu alaykum, {name}',
    'Ассаламу алейкум, {name}',
    'Assalamu alaikum, {name}',
    'السلام عليكم، {name}'
  ],
  home_title: [
    'Mahsulotni tekshiring: halollik va boykot',
    'Проверьте продукт: халяль и бойкот',
    'Check a product: halal and boycott',
    'افحص المنتج: الحلال والمقاطعة'
  ],
  scan_now: ['SKANERLASH', 'СКАНИРОВАТЬ', 'SCAN', 'امسح'],
  scan_sub: ['Shtrix-kod yoki QR', 'Штрихкод или QR', 'Barcode or QR', 'باركود أو QR'],
  q_ocr: ['Tarkibni suratga olish', 'Сфотографировать состав', 'Photograph ingredients', 'تصوير المكونات'],
  q_search: ['Nom bo‘yicha qidirish', 'Поиск по названию', 'Search by name', 'البحث بالاسم'],
  q_code: ['Kodni kiritish', 'Ввести код', 'Enter code', 'إدخال الرمز'],
  q_text: ['Tarkibni yozish', 'Ввести состав', 'Type ingredients', 'كتابة المكونات'],
  recent: ['Oxirgi skanlar', 'Недавние', 'Recent scans', 'آخر عمليات المسح'],
  recent_empty: [
    'Hali skan qilinmagan. Birinchi mahsulotni skanerlang.',
    'Пока пусто. Отсканируйте первый продукт.',
    'Nothing yet. Scan your first product.',
    'لا شيء بعد. امسح أول منتج.'
  ],
  boycott_list: ['Boykot ro‘yxati', 'Список бойкота', 'Boycott list', 'قائمة المقاطعة'],
  boycott_home_sub: [
    'BDS rasmiy ro‘yxati — har yozuv manba havolasi va sanasi bilan',
    'Официальный список BDS — со ссылкой и датой',
    'Official BDS list — each entry with source link and date',
    'قائمة BDS الرسمية — مع الرابط والتاريخ'
  ],
  alternatives: ['Halol muqobillar', 'Халяль-альтернативы', 'Halal alternatives', 'بدائل حلال'],
  alt_home_sub: [
    'Shubhali, harom yoki boykotdagi mahsulot sahifasida taklif qilinadi. Har biri alohida tekshiriladi.',
    'Предлагаются на странице сомнительного, харам или бойкотируемого продукта. Каждая проверяется отдельно.',
    'Offered on the page of doubtful, haram or boycotted products. Each one is checked separately.',
    'تُقترح في صفحة المنتج المشكوك فيه أو الحرام أو المقاطَع. يُفحص كل بديل على حدة.'
  ],
  ingr_db: ['Ingredientlar bazasi', 'База ингредиентов', 'Ingredient database', 'قاعدة المكونات'],
  ingr_db_sub: [
    'E-kodlar, jelatin, spirt, fermentlar — manbalar bilan',
    'E-коды, желатин, спирт, ферменты — с источниками',
    'E-codes, gelatin, alcohol, enzymes — with sources',
    'رموز E والجيلاتين والكحول والإنزيمات — مع المصادر'
  ],
  news: ['Rasmiy yangiliklar', 'Официальные новости', 'Official news', 'أخبار رسمية'],
  news_empty: ['Yangiliklar topilmadi.', 'Новостей нет.', 'No news.', 'لا توجد أخبار.'],
  disclaimer: [
    'Bu ma’lumot faqat tanishish uchun va diniy hukm (fatvo) emas. Natija mahsulot ma’lumotlari va rasmiy qarorlarga tayangan ingredientlar bazasidan avtomatik chiqariladi. Shubha bo‘lsa, ishonchli olim yoki rasmiy sertifikatlash idorasiga murojaat qiling.',
    'Информация носит ознакомительный характер и не является религиозным решением (фетвой). Результат автоматически формируется из данных о продукте и базы ингредиентов, основанной на официальных решениях. При сомнениях обратитесь к учёному или официальному органу сертификации.',
    'For information only — this is not a religious ruling (fatwa). Results are generated automatically from product data and an ingredient database based on official decisions. When in doubt, consult a trusted scholar or an official certification body.',
    'هذه المعلومات للاطلاع فقط وليست حكمًا شرعيًا (فتوى). تُستخرج النتيجة آليًا من بيانات المنتج وقاعدة مكونات مبنية على قرارات رسمية. عند الشك راجع عالمًا موثوقًا أو جهة اعتماد رسمية.'
  ],
  enter_code: ['Shtrix-kodni kiriting', 'Введите штрихкод', 'Enter the barcode', 'أدخل الباركود'],
  enter_code_sub: [
    'Qadoqdagi raqamlar (8–14 ta).',
    'Цифры на упаковке (8–14).',
    'The digits on the pack (8–14).',
    'الأرقام على العبوة (8–14).'
  ],
  code_bad: [
    'Kod 6–14 ta raqamdan iborat bo‘lishi kerak.',
    'Код должен содержать 6–14 цифр.',
    'The code must be 6–14 digits.',
    'يجب أن يتكون الرمز من 6–14 رقمًا.'
  ],
  code_checksum: [
    'Diqqat: kodning nazorat raqami mos emas — raqamlarni tekshiring.',
    'Внимание: контрольная цифра не совпадает — проверьте цифры.',
    'Note: the check digit does not match — please verify the digits.',
    'تنبيه: رقم التحقق غير مطابق — تحقق من الأرقام.'
  ],
  scan_title: [
    'Shtrix-kodni ramkaga joylang',
    'Наведите на штрихкод',
    'Point at the barcode',
    'وجّه الكاميرا إلى الباركود'
  ],
  scan_starting: ['Kamera ishga tushmoqda…', 'Запуск камеры…', 'Starting camera…', 'جارٍ تشغيل الكاميرا…'],
  scan_hint: [
    'EAN-13, EAN-8, UPC-A, UPC-E yoki QR kodni ramka ichida ushlab turing',
    'Держите EAN-13, EAN-8, UPC-A, UPC-E или QR в рамке',
    'Hold the EAN-13, EAN-8, UPC-A, UPC-E or QR code inside the frame',
    'ضع رمز EAN-13 أو EAN-8 أو UPC-A أو UPC-E أو QR داخل الإطار'
  ],
  torch: ['Chiroq', 'Фонарик', 'Flashlight', 'الكشاف'],
  from_photo: ['Rasmdan', 'Из фото', 'From photo', 'من صورة'],
  decoding: ['Rasm o‘qilmoqda…', 'Читаем фото…', 'Reading photo…', 'جارٍ قراءة الصورة…'],
  photo_no_code: [
    'Rasmda shtrix-kod topilmadi. Yaqinroqdan, yorug‘ joyda suratga oling.',
    'Штрихкод на фото не найден. Снимите ближе и при хорошем свете.',
    'No barcode found in the photo. Take it closer, in good light.',
    'لم يُعثر على باركود في الصورة. صوّر عن قرب في إضاءة جيدة.'
  ],
  take_photo: ['Suratga olish', 'Сделать фото', 'Take photo', 'التقاط صورة'],
  gallery: ['Galereya', 'Галерея', 'Gallery', 'المعرض'],
  cam_denied: [
    'Kameraga ruxsat berilmagan',
    'Нет доступа к камере',
    'Camera access denied',
    'تم رفض الوصول إلى الكاميرا'
  ],
  cam_denied_sub: [
    'Telegram sozlamalarida kameraga ruxsat bering yoki surat orqali skanerlang.',
    'Разрешите камеру в настройках Telegram или сканируйте по фото.',
    'Allow camera access in Telegram settings, or scan from a photo.',
    'اسمح بالكاميرا في إعدادات تيليجرام أو امسح من صورة.'
  ],
  cam_none: ['Kamera topilmadi', 'Камера не найдена', 'No camera found', 'لم يتم العثور على كاميرا'],
  cam_none_sub: [
    'Surat yuklang yoki kodni qo‘lda kiriting.',
    'Загрузите фото или введите код вручную.',
    'Upload a photo or enter the code manually.',
    'حمّل صورة أو أدخل الرمز يدويًا.'
  ],
  cam_lib: ['Skaner yuklanmadi', 'Сканер не загрузился', 'Scanner failed to load', 'تعذر تحميل الماسح'],
  cam_lib_sub: [
    'Internetni tekshiring va qayta urinib ko‘ring.',
    'Проверьте интернет и повторите.',
    'Check your connection and try again.',
    'تحقق من الاتصال وأعد المحاولة.'
  ],
  cam_fail: [
    'Kamerani ochib bo‘lmadi',
    'Не удалось открыть камеру',
    'Could not open the camera',
    'تعذر فتح الكاميرا'
  ],
  cam_fail_sub: [
    'Kamera boshqa ilovada band bo‘lishi mumkin. Surat orqali skanerlang.',
    'Камера может быть занята. Сканируйте по фото.',
    'The camera may be busy. Scan from a photo instead.',
    'قد تكون الكاميرا مشغولة. امسح من صورة.'
  ],
  qr_title: ['QR kod', 'QR-код', 'QR code', 'رمز QR'],
  qr_not_product: [
    'Bu QR kodda mahsulot shtrix-kodi yo‘q.',
    'В этом QR нет штрихкода продукта.',
    'This QR code does not contain a product barcode.',
    'لا يحتوي رمز QR هذا على باركود منتج.'
  ],
  qr_link_warn: [
    'Noma’lum havolalarni ochishda ehtiyot bo‘ling.',
    'Будьте осторожны с неизвестными ссылками.',
    'Be careful opening unknown links.',
    'احذر من فتح الروابط غير المعروفة.'
  ],
  open_link: ['Havolani ochish', 'Открыть ссылку', 'Open link', 'فتح الرابط'],
  scan_again: ['Yana skanerlash', 'Сканировать ещё', 'Scan again', 'امسح مجددًا'],
  product: ['Mahsulot', 'Продукт', 'Product', 'المنتج'],
  checking: [
    'Mahsulot bazalari va manbalar tekshirilmoqda…',
    'Проверяем базы продуктов и источники…',
    'Checking product databases and sources…',
    'جارٍ فحص قواعد المنتجات والمصادر…'
  ],
  nf_title: ['Mahsulot topilmadi', 'Продукт не найден', 'Product not found', 'لم يُعثر على المنتج'],
  nf_sub: [
    'Bu shtrix-kod ochiq bazalarda ham, bizning bazada ham yo‘q. Quyidagi usullardan birini tanlang.',
    'Этого штрихкода нет ни в открытых базах, ни в нашей. Выберите вариант ниже.',
    'This barcode is not in the open databases or ours. Choose an option below.',
    'هذا الباركود غير موجود في القواعد المفتوحة ولا في قاعدتنا. اختر أحد الخيارات.'
  ],
  nf_add: ['Mahsulotni qo‘shish', 'Добавить продукт', 'Add the product', 'إضافة المنتج'],
  nf_add_sub: [
    'Rasm, nom va tarkibni yuboring',
    'Отправьте фото, название и состав',
    'Send a photo, name and ingredients',
    'أرسل صورة واسمًا ومكونات'
  ],
  nf_ocr_sub: [
    'Yorliqdagi tarkibni o‘qib tahlil qilamiz',
    'Распознаем и проверим состав с этикетки',
    'We read and analyse the label ingredients',
    'نقرأ مكونات الملصق ونحللها'
  ],
  nf_search_sub: [
    'Mahsulot nomini yozing',
    'Введите название продукта',
    'Type the product name',
    'اكتب اسم المنتج'
  ],
  nf_recode: ['Kodni qayta kiritish', 'Ввести код заново', 'Re-enter the code', 'إعادة إدخال الرمز'],
  nf_recode_sub: [
    'Raqamlar noto‘g‘ri o‘qilgan bo‘lishi mumkin',
    'Цифры могли считаться неверно',
    'The digits may have been misread',
    'ربما قُرئت الأرقام خطأ'
  ],
  nf_text_sub: [
    'Tarkibni o‘zingiz yozing',
    'Введите состав вручную',
    'Type the ingredients yourself',
    'اكتب المكونات بنفسك'
  ],
  nf_sources: [
    'Tekshirilgan bazalar: Open Food Facts, Open Beauty Facts, Open Products Facts va Olam HALAL.',
    'Проверены: Open Food Facts, Open Beauty Facts, Open Products Facts и Olam HALAL.',
    'Checked: Open Food Facts, Open Beauty Facts, Open Products Facts and Olam HALAL.',
    'تم الفحص في: Open Food Facts وOpen Beauty Facts وOpen Products Facts وOlam HALAL.'
  ],
  nf_short: ['Topilmadi', 'Не найден', 'Not found', 'غير موجود'],
  no_name: ['Nomsiz mahsulot', 'Без названия', 'Unnamed product', 'منتج بلا اسم'],
  text_analysis: ['Tarkib tahlili', 'Анализ состава', 'Ingredient analysis', 'تحليل المكونات'],
  text_no_code: [
    'Bu tahlilda shtrix-kod yo‘q.',
    'У этого анализа нет штрихкода.',
    'This analysis has no barcode.',
    'لا يوجد باركود لهذا التحليل.'
  ],
  unverified: ['Tekshirilmagan', 'Не проверено', 'Unverified', 'غير موثّق'],
  halal_status: ['Halollik holati', 'Халяль-статус', 'Halal status', 'حالة الحلال'],
  boycott_status: ['Boykot holati', 'Статус бойкота', 'Boycott status', 'حالة المقاطعة'],
  two_checks: [
    'Halollik va boykot — ikki alohida tekshiruv. Biri ikkinchisiga ta’sir qilmaydi.',
    'Халяль и бойкот — две отдельные проверки, не влияющие друг на друга.',
    'Halal and boycott are two separate checks; neither affects the other.',
    'الحلال والمقاطعة فحصان منفصلان لا يؤثر أحدهما في الآخر.'
  ],
  st_halal: ['Halol', 'Халяль', 'Halal', 'حلال'],
  st_haram: ['Harom', 'Харам', 'Haram', 'حرام'],
  st_doubt: ['Shubhali', 'Сомнительно', 'Doubtful', 'مشتبه'],
  st_unknown: ['Ma’lumot yetarli emas', 'Недостаточно данных', 'Not enough data', 'بيانات غير كافية'],
  b_official: [
    'Rasmiy boykot maqsadi',
    'Официальная цель бойкота',
    'Official boycott target',
    'هدف مقاطعة رسمي'
  ],
  b_rec: ['Tashkilot tavsiyasi', 'Рекомендация организации', 'Organisation recommendation', 'توصية منظمة'],
  b_nf: [
    'Tekshirilgan manbalarda topilmadi',
    'Не найдено в проверенных источниках',
    'Not found in checked sources',
    'غير موجود في المصادر المفحوصة'
  ],
  b_nd: ['Ma’lumot yetarli emas', 'Недостаточно данных', 'Not enough data', 'بيانات غير كافية'],
  b_nf_sub: [
    'Mahsulot brendi va ishlab chiqaruvchisi tekshirilgan boykot ro‘yxatlarida va hujjatlashtirilgan aloqalarda topilmadi. Bu “boykot yo‘q” degani emas — faqat bizdagi rasmiy manbalarda yo‘q.',
    'Бренд и производитель не найдены в проверенных списках и задокументированных связях. Это не значит «бойкота нет» — только то, что его нет в наших официальных источниках.',
    'The brand and manufacturer were not found in the checked boycott lists or documented relationships. This does not mean “no boycott” — only that it is not in our official sources.',
    'لم تُعثر العلامة والشركة المصنعة في قوائم المقاطعة المفحوصة ولا في العلاقات الموثقة. هذا لا يعني عدم وجود مقاطعة، بل أنها غير موجودة في مصادرنا الرسمية.'
  ],
  b_nd_sub: [
    'Brend yoki ishlab chiqaruvchi noma’lum — boykotni tekshirib bo‘lmaydi (Tekshirilmagan).',
    'Бренд или производитель неизвестен — бойкот проверить нельзя (Не проверено).',
    'Brand or manufacturer unknown — the boycott check cannot be made (Unverified).',
    'العلامة أو المصنّع غير معروف — لا يمكن فحص المقاطعة (غير موثّق).'
  ],
  b_checked_names: ['Tekshirilgan nomlar', 'Проверенные названия', 'Names checked', 'الأسماء المفحوصة'],
  b_checked_src: ['Manba', 'Источник', 'Source', 'المصدر'],
  r_haram: [
    'Tarkibida harom deb belgilangan modda bor.',
    'В составе есть вещество, отмеченное как харам.',
    'The ingredients include a substance marked haram.',
    'تحتوي المكونات على مادة مصنفة حرامًا.'
  ],
  r_alcohol_cat: [
    'Mahsulot spirtli ichimliklar toifasida.',
    'Продукт относится к алкогольным напиткам.',
    'The product is in an alcoholic beverage category.',
    'المنتج ضمن فئة المشروبات الكحولية.'
  ],
  r_no_ingr: [
    'Tarkib ma’lumoti yo‘q — baholab bo‘lmaydi. Yorliqni suratga oling.',
    'Нет данных о составе — оценить нельзя. Сфотографируйте этикетку.',
    'No ingredient data — cannot assess. Photograph the label.',
    'لا توجد بيانات مكونات — لا يمكن التقييم. صوّر الملصق.'
  ],
  r_meat: [
    'Go‘sht mahsuloti: shar’iy so‘yilganini faqat halol sertifikati tasdiqlaydi.',
    'Мясной продукт: убой по шариату подтверждает только халяль-сертификат.',
    'Meat product: only a halal certificate confirms Shariah slaughter.',
    'منتج لحوم: الذبح الشرعي يثبته فقط شهادة حلال.'
  ],
  r_doubt: [
    'Kelib chiqishi noma’lum yoki tashkilotlar fikri farqli modda bor.',
    'Есть вещество неясного происхождения или с разными мнениями организаций.',
    'There is a substance of unknown origin or with differing institutional views.',
    'توجد مادة مجهولة المصدر أو اختلفت فيها الهيئات.'
  ],
  r_alcfree: [
    'Spirtsiz deb belgilangan ichimlik — oz miqdorda spirt qolishi mumkin.',
    'Безалкогольный напиток — может содержать следы спирта.',
    'Labelled alcohol-free — may contain traces of alcohol.',
    'مشروب موصوف بأنه خالٍ من الكحول — قد يحتوي على آثار منه.'
  ],
  r_unknown: [
    '{n} ta modda bazamizda yo‘q — to‘liq baholab bo‘lmaydi. Noma’lum kelib chiqish avtomatik harom degani emas.',
    '{n} веществ нет в нашей базе — полная оценка невозможна. Неизвестное происхождение не означает харам.',
    '{n} ingredient(s) not in our database — full assessment impossible. Unknown origin does not mean haram.',
    '{n} مادة غير موجودة في قاعدتنا — لا يمكن التقييم الكامل. المصدر المجهول لا يعني الحرمة تلقائيًا.'
  ],
  r_ok: [
    'Barcha moddalar bazada aniqlandi; harom yoki shubhali modda topilmadi.',
    'Все вещества найдены в базе; харам или сомнительных нет.',
    'All ingredients identified; no haram or doubtful ones found.',
    'تم التعرف على جميع المكونات؛ لا يوجد حرام أو مشتبه.'
  ],
  r_label: [
    'Qadoqda “halal” belgisi qayd etilgan (tekshirilmagan).',
    'На упаковке отмечен знак «халяль» (не проверено).',
    'A “halal” label is recorded on the pack (unverified).',
    'سُجلت علامة “حلال” على العبوة (غير موثّقة).'
  ],
  ctx_cosmetic: [
    'Kosmetika sifatida baholandi (IIFA 225: kosmetikada spirt ruxsat).',
    'Оценено как косметика (IIFA 225: спирт в косметике допустим).',
    'Assessed as cosmetics (IIFA 225: alcohol allowed in cosmetics).',
    'قُيّم كمستحضر تجميل (IIFA 225: الكحول جائز في التجميل).'
  ],
  ctx_medicine: [
    'Dori/qo‘shimcha sifatida baholandi (muqobil bo‘lmasa ba’zi istisnolar bor).',
    'Оценено как лекарство/добавка (есть исключения при отсутствии альтернативы).',
    'Assessed as medicine/supplement (exceptions apply when no alternative exists).',
    'قُيّم كدواء/مكمل (توجد استثناءات عند عدم وجود بديل).'
  ],
  certificate: ['Halol sertifikati', 'Халяль-сертификат', 'Halal certificate', 'شهادة الحلال'],
  cert_none: [
    'Tasdiqlangan sertifikat ma’lumoti yo‘q.',
    'Нет данных о подтверждённом сертификате.',
    'No verified certificate data.',
    'لا توجد بيانات شهادة موثّقة.'
  ],
  cert_label: [
    'Open Food Facts’da “halal” belgisi qayd etilgan, lekin sertifikat raqami va idorasi tekshirilmagan.',
    'В Open Food Facts отмечен знак «халяль», но номер и орган сертификата не проверены.',
    'A “halal” label is recorded in Open Food Facts, but the certificate number and body are not verified.',
    'سُجلت علامة “حلال” في Open Food Facts لكن رقم الشهادة والجهة غير موثّقين.'
  ],
  attention: [
    'E’tibor talab qiladigan moddalar',
    'Вещества, требующие внимания',
    'Ingredients needing attention',
    'مكونات تحتاج انتباهًا'
  ],
  not_in_db: ['Bazada yo‘q', 'Нет в базе', 'Not in database', 'غير موجود في القاعدة'],
  not_in_db_sub: [
    'Bu moddalar aniqlanmadi. Ular harom degani emas.',
    'Эти вещества не распознаны. Это не значит харам.',
    'These were not identified. That does not make them haram.',
    'لم يتم التعرف على هذه المواد، وهذا لا يعني أنها حرام.'
  ],
  full_ingr: ['To‘liq tarkib', 'Полный состав', 'Full ingredients', 'المكونات كاملة'],
  ingr_analysis: ['Tarkib tahlili', 'Анализ состава', 'Ingredient analysis', 'تحليل المكونات'],
  no_ingr_text: [
    'Bu mahsulot uchun tarkib matni yo‘q.',
    'Для этого продукта нет состава.',
    'No ingredient text for this product.',
    'لا يوجد نص مكونات لهذا المنتج.'
  ],
  raw_text: ['Asl tarkib matni', 'Исходный текст состава', 'Original ingredient text', 'نص المكونات الأصلي'],
  product_info: ['Mahsulot ma’lumoti', 'Информация о продукте', 'Product information', 'معلومات المنتج'],
  brand: ['Brend', 'Бренд', 'Brand', 'العلامة'],
  brands: ['Brendlar', 'Бренды', 'Brands', 'العلامات'],
  manufacturer: ['Ishlab chiqaruvchi', 'Производитель', 'Manufacturer', 'الشركة المصنعة'],
  made_in: ['Ishlab chiqarilgan joy', 'Место производства', 'Made in', 'بلد الصنع'],
  sold_in: ['Sotiladigan davlatlar', 'Страны продажи', 'Sold in', 'يُباع في'],
  barcode: ['Shtrix-kod', 'Штрихкод', 'Barcode', 'الباركود'],
  updated: ['Yangilangan', 'Обновлено', 'Updated', 'آخر تحديث'],
  alt_note: [
    'Muqobillar Open Food Facts’dagi shu toifadagi “halal” belgili mahsulotlardan olinadi va har biri alohida tahlil qilinadi. Boykotdagi yoki harom chiqqanlari ko‘rsatilmaydi.',
    'Альтернативы берутся из Open Food Facts (та же категория, знак «халяль») и каждая анализируется отдельно. Бойкотируемые и харам не показываются.',
    'Alternatives come from Open Food Facts products in the same category with a “halal” label; each is analysed separately. Boycotted or haram results are hidden.',
    'تُؤخذ البدائل من منتجات Open Food Facts في الفئة نفسها بعلامة “حلال” ويُحلل كل منها على حدة. لا تُعرض المنتجات المقاطعة أو الحرام.'
  ],
  alt_load: ['Muqobillarni ko‘rish', 'Показать альтернативы', 'Show alternatives', 'عرض البدائل'],
  alt_found: ['Toifa: {cat}', 'Категория: {cat}', 'Category: {cat}', 'الفئة: {cat}'],
  alt_label_note: [
    '“Halal” belgisi Open Food Facts foydalanuvchilari ma’lumoti — sertifikat tekshirilmagan. Mahsulotni ochib to‘liq natijani ko‘ring.',
    'Знак «халяль» — данные пользователей Open Food Facts, сертификат не проверен. Откройте продукт для полной проверки.',
    'The “halal” label is Open Food Facts user data — certificates are not verified. Open the product for the full result.',
    'علامة “حلال” من بيانات مستخدمي Open Food Facts — الشهادة غير موثّقة. افتح المنتج لرؤية النتيجة كاملة.'
  ],
  alt_none: [
    'Bu toifada mos muqobil topilmadi.',
    'Подходящих альтернатив не найдено.',
    'No suitable alternatives found.',
    'لم يُعثر على بدائل مناسبة.'
  ],
  alt_no_cat: [
    'Mahsulot toifasi noma’lum — muqobil izlab bo‘lmaydi.',
    'Категория неизвестна — альтернативы не найти.',
    'Product category unknown — cannot search alternatives.',
    'فئة المنتج غير معروفة — لا يمكن البحث عن بدائل.'
  ],
  sources: ['Manbalar', 'Источники', 'Sources', 'المصادر'],
  src_product: ['Mahsulot ma’lumoti', 'Данные о продукте', 'Product data', 'بيانات المنتج'],
  src_user: [
    'Foydalanuvchi qo‘shgan ma’lumot',
    'Данные пользователя',
    'User-submitted data',
    'بيانات أرسلها مستخدم'
  ],
  src_user_sub: [
    'Tekshirilmagan. Qadoqdagi ma’lumot bilan solishtiring.',
    'Не проверено. Сверьте с упаковкой.',
    'Unverified. Compare with the pack.',
    'غير موثّقة. قارنها بالعبوة.'
  ],
  rel_src: [
    'Kompaniya aloqasi manbasi',
    'Источник связи компаний',
    'Company relationship source',
    'مصدر علاقة الشركة'
  ],
  checked: ['tekshirilgan', 'проверено', 'checked', 'تاريخ الفحص'],
  report_err: ['Xatoni xabar qilish', 'Сообщить об ошибке', 'Report an error', 'الإبلاغ عن خطأ'],
  report_sub: [
    'Xabaringiz “tekshirilmagan” sifatida saqlanadi va natijani avtomatik o‘zgartirmaydi.',
    'Сообщение сохраняется как «не проверено» и не меняет результат автоматически.',
    'Your report is stored as “unverified” and does not change the result automatically.',
    'يُحفظ بلاغك كـ“غير موثّق” ولا يغيّر النتيجة تلقائيًا.'
  ],
  rk_wrong: [
    'Mahsulot ma’lumoti noto‘g‘ri',
    'Неверные данные о продукте',
    'Wrong product data',
    'بيانات منتج خاطئة'
  ],
  rk_cert: ['Sertifikat ma’lumoti', 'Данные о сертификате', 'Certificate information', 'معلومات الشهادة'],
  rk_other: ['Boshqa', 'Другое', 'Other', 'أخرى'],
  report_ph: [
    'Nima noto‘g‘ri? (kamida 3 ta belgi)',
    'Что не так? (минимум 3 символа)',
    'What is wrong? (min 3 characters)',
    'ما الخطأ؟ (3 أحرف على الأقل)'
  ],
  report_ok: [
    'Rahmat! Xabar saqlandi.',
    'Спасибо! Сообщение сохранено.',
    'Thank you! Report saved.',
    'شكرًا! تم حفظ البلاغ.'
  ],
  function: ['Vazifasi', 'Назначение', 'Function', 'الوظيفة'],
  origin: ['Kelib chiqishi', 'Происхождение', 'Origin', 'المصدر'],
  impact: ['Halollikka ta’siri', 'Влияние на халяль', 'Halal impact', 'الأثر على الحلال'],
  note: ['Izoh', 'Примечание', 'Note', 'ملاحظة'],
  no_ruling_found: [
    'Bu modda bo‘yicha bizning manbalarda aniq qaror topilmadi.',
    'По этому веществу в наших источниках нет решения.',
    'No specific ruling on this substance was found in our sources.',
    'لم يُعثر في مصادرنا على قرار محدد بشأن هذه المادة.'
  ],
  official_src: ['Rasmiy manba', 'Официальный источник', 'Official source', 'المصدر الرسمي'],
  organization: ['Tashkilot', 'Организация', 'Organisation', 'المنظمة'],
  products: ['Mahsulotlar', 'Продукты', 'Products', 'المنتجات'],
  reason: ['Sabab', 'Причина', 'Reason', 'السبب'],
  published: ['E’lon qilingan', 'Опубликовано', 'Published', 'تاريخ النشر'],
  grassroots: [
    'xalq boykoti — BDS boshlamagan, lekin qo‘llab-quvvatlaydi',
    'народный бойкот — не инициирован BDS, но поддерживается',
    'grassroots boycott — not initiated by BDS but supported',
    'مقاطعة شعبية — لم تطلقها BDS لكنها تدعمها'
  ],
  grassroots_s: ['Xalq boykoti', 'Народный бойкот', 'Grassroots', 'مقاطعة شعبية'],
  org_doc: ['Tashkilot hujjati', 'Документ организации', 'Organisation document', 'وثيقة المنظمة'],
  org_site: ['Rasmiy sayt', 'Официальный сайт', 'Official site', 'الموقع الرسمي'],
  via_brand: [
    '“{brand}” brendi {parent} kompaniyasiga tegishli',
    'Бренд «{brand}» принадлежит {parent}',
    'The “{brand}” brand belongs to {parent}',
    'علامة “{brand}” تابعة لشركة {parent}'
  ],
  v_allow: ['Ruxsat', 'Допустимо', 'Permitted', 'جائز'],
  v_forbid: ['Taqiq', 'Запрещено', 'Forbidden', 'ممنوع'],
  v_cond: ['Shartli', 'Условно', 'Conditional', 'مشروط'],
  v_differ: ['Farqli fikr', 'Иное мнение', 'Differing view', 'رأي مختلف'],
  o_plant: ['O‘simlik / sintetik', 'Растительное / синтетическое', 'Plant / synthetic', 'نباتي / صناعي'],
  o_animal: ['Hayvon', 'Животное', 'Animal', 'حيواني'],
  o_insect: ['Hasharot', 'Насекомые', 'Insect', 'حشرات'],
  o_mineral: ['Mineral', 'Минеральное', 'Mineral', 'معدني'],
  o_synthetic: ['Sintetik', 'Синтетическое', 'Synthetic', 'صناعي'],
  o_microbial: ['Mikrobial', 'Микробное', 'Microbial', 'ميكروبي'],
  o_mixed: [
    'O‘simlik, hayvon yoki sintetik bo‘lishi mumkin',
    'Может быть растительным, животным или синтетическим',
    'May be plant, animal or synthetic',
    'قد يكون نباتيًا أو حيوانيًا أو صناعيًا'
  ],
  o_alcohol: ['Spirt / bijg‘ish', 'Спирт / брожение', 'Alcohol / fermentation', 'كحول / تخمير'],
  n_cosmetic_alcohol: [
    'Kosmetikada: IIFA 225 (Q17) bo‘yicha ruxsat.',
    'В косметике: допустимо по IIFA 225 (Q17).',
    'In cosmetics: permitted per IIFA 225 (Q17).',
    'في التجميل: جائز وفق IIFA 225 (س17).'
  ],
  n_medicine_alcohol: [
    'Dorida: muqobil bo‘lmasa ruxsat (IIFA 210).',
    'В лекарствах: допустимо при отсутствии альтернативы (IIFA 210).',
    'In medicine: allowed when no alternative exists (IIFA 210).',
    'في الدواء: جائز عند عدم وجود بديل (IIFA 210).'
  ],
  n_alcohol_free_claim: [
    '“Spirtsiz” deb ko‘rsatilgan — tarkibda oz spirt qolishi mumkin.',
    'Указано «без спирта» — возможны следы спирта.',
    'Stated “alcohol-free” — traces may remain.',
    'موصوف بأنه “خالٍ من الكحول” — قد تبقى آثار.'
  ],
  n_plant_stated: [
    'Yorliqda o‘simlik manbali deb ko‘rsatilgan.',
    'На этикетке указано растительное происхождение.',
    'The label states plant origin.',
    'يذكر الملصق أنه نباتي المصدر.'
  ],
  n_vegan_label: [
    'Mahsulot “vegan” deb belgilangan (Open Food Facts).',
    'Продукт отмечен как «веган» (Open Food Facts).',
    'Product labelled “vegan” (Open Food Facts).',
    'المنتج موسوم “نباتي صرف” (Open Food Facts).'
  ],
  n_vegetarian_label: [
    'Mahsulot “vegetarian” deb belgilangan (Open Food Facts).',
    'Продукт отмечен как «вегетарианский» (Open Food Facts).',
    'Product labelled “vegetarian” (Open Food Facts).',
    'المنتج موسوم “نباتي” (Open Food Facts).'
  ],
  n_halal_stated: [
    'Yorliqda “halol” deb ko‘rsatilgan (tekshirilmagan).',
    'На этикетке указано «халяль» (не проверено).',
    'The label states “halal” (unverified).',
    'يذكر الملصق “حلال” (غير موثّق).'
  ],
  pt_food: ['Oziq-ovqat / ichimlik', 'Еда / напитки', 'Food / drinks', 'طعام / مشروبات'],
  pt_cosmetic: ['Kosmetika', 'Косметика', 'Cosmetics', 'مستحضرات تجميل'],
  pt_medicine: ['Dori / vitamin', 'Лекарство / витамины', 'Medicine / vitamins', 'دواء / فيتامينات'],
  pt_hygiene: ['Gigiyena', 'Гигиена', 'Hygiene', 'النظافة الشخصية'],
  pt_household: ['Maishiy kimyo', 'Бытовая химия', 'Household', 'منتجات منزلية'],
  pt_clothing: ['Kiyim', 'Одежда', 'Clothing', 'ملابس'],
  pt_other: ['Boshqa', 'Другое', 'Other', 'أخرى'],
  ptype: ['Mahsulot turi', 'Тип продукта', 'Product type', 'نوع المنتج'],
  ocr_sub: [
    'Yorliqdagi “Tarkibi / Состав / Ingredients / المكونات” qismini yaqindan, tekis va yorug‘ joyda suratga oling.',
    'Сфотографируйте блок «Состав» крупно, ровно и при хорошем свете.',
    'Photograph the “Ingredients” block close up, flat and in good light.',
    'صوّر قسم “المكونات” عن قرب وبشكل مستوٍ وفي إضاءة جيدة.'
  ],
  label_lang: ['Yorliq tili', 'Язык этикетки', 'Label language', 'لغة الملصق'],
  ocr_privacy: [
    'Rasm serverga yuborilmaydi: matn qurilmangizda aniqlanadi. Birinchi marta til modeli (1–3 MB) yuklanadi.',
    'Фото не отправляется на сервер: текст распознаётся на устройстве. В первый раз загружается языковая модель (1–3 МБ).',
    'The photo is not uploaded: text is recognised on your device. The first time, a language model (1–3 MB) is downloaded.',
    'لا تُرسل الصورة إلى الخادم: يُستخرج النص على جهازك. في المرة الأولى يُنزَّل نموذج اللغة (1–3 ميغابايت).'
  ],
  ocr_loading: ['Model yuklanmoqda…', 'Загрузка модели…', 'Loading model…', 'جارٍ تحميل النموذج…'],
  ocr_reading: ['Matn o‘qilmoqda…', 'Распознавание текста…', 'Reading text…', 'جارٍ قراءة النص…'],
  ocr_done: [
    'Tayyor. Matnni tekshirib, xatolarini tuzating.',
    'Готово. Проверьте и исправьте текст.',
    'Done. Check and correct the text.',
    'تم. راجع النص وصحح الأخطاء.'
  ],
  ocr_fail: [
    'Matnni o‘qib bo‘lmadi. Internetni tekshiring yoki tarkibni qo‘lda yozing.',
    'Не удалось распознать. Проверьте интернет или введите вручную.',
    'Recognition failed. Check your connection or type the ingredients.',
    'فشل التعرف. تحقق من الاتصال أو اكتب المكونات يدويًا.'
  ],
  ocr_empty: [
    'Matn topilmadi. Yaqinroqdan suratga oling.',
    'Текст не найден. Снимите ближе.',
    'No text found. Take the photo closer.',
    'لم يُعثر على نص. صوّر عن قرب.'
  ],
  ocr_conf: ['Aniqlik: {n}%', 'Точность: {n}%', 'Confidence: {n}%', 'الدقة: {n}%'],
  recognized: [
    'Aniqlangan matn (tahrirlash mumkin)',
    'Распознанный текст (можно править)',
    'Recognised text (editable)',
    'النص المستخرج (قابل للتعديل)'
  ],
  analyze: ['Tahlil qilish', 'Проанализировать', 'Analyse', 'حلّل'],
  need_text: [
    'Tarkib matnini kiriting.',
    'Введите текст состава.',
    'Enter the ingredient text.',
    'أدخل نص المكونات.'
  ],
  text_sub: [
    'Tarkibni vergul bilan ajratib yozing. O‘zbek, rus, ingliz va arab tillari qo‘llab-quvvatlanadi.',
    'Перечислите состав через запятую. Поддерживаются узбекский, русский, английский и арабский.',
    'List the ingredients separated by commas. Uzbek, Russian, English and Arabic are supported.',
    'اكتب المكونات مفصولة بفواصل. تدعم الأوزبكية والروسية والإنجليزية والعربية.'
  ],
  text_ph: [
    'Masalan: shakar, bug‘doy uni, jelatin, E471, tuz',
    'Например: сахар, мука, желатин, E471, соль',
    'e.g. sugar, wheat flour, gelatin, E471, salt',
    'مثال: سكر، دقيق القمح، جيلاتين، E471، ملح'
  ],
  ingredients: ['Tarkibi', 'Состав', 'Ingredients', 'المكونات'],
  name: ['Nomi', 'Название', 'Name', 'الاسم'],
  name_opt: ['Nomi (ixtiyoriy)', 'Название (необязательно)', 'Name (optional)', 'الاسم (اختياري)'],
  brand_opt: ['Brend (ixtiyoriy)', 'Бренд (необязательно)', 'Brand (optional)', 'العلامة (اختياري)'],
  brand_opt_sub: [
    'Brend kiritilsa, boykot ham alohida tekshiriladi.',
    'Если указать бренд, бойкот проверится отдельно.',
    'If you enter a brand, the boycott is checked separately.',
    'إذا أدخلت العلامة، تُفحص المقاطعة بشكل منفصل.'
  ],
  result: ['Natija', 'Результат', 'Result', 'النتيجة'],
  manual_banner: [
    'Natija siz kiritgan matn bo‘yicha. Matndagi xatolar natijaga ta’sir qiladi.',
    'Результат по введённому тексту. Ошибки в тексте влияют на результат.',
    'Result based on the text you entered. Errors in the text affect the result.',
    'النتيجة مبنية على النص المُدخل، والأخطاء فيه تؤثر في النتيجة.'
  ],
  search_ph: [
    'Mahsulot nomi yoki shtrix-kod',
    'Название или штрихкод',
    'Product name or barcode',
    'اسم المنتج أو الباركود'
  ],
  search_hint: [
    'Kamida 2 ta belgi kiriting.',
    'Введите минимум 2 символа.',
    'Enter at least 2 characters.',
    'أدخل حرفين على الأقل.'
  ],
  search_none: ['Hech narsa topilmadi', 'Ничего не найдено', 'Nothing found', 'لم يُعثر على شيء'],
  search_none_sub: [
    'Boshqa nom bilan urinib ko‘ring yoki tarkibni o‘zingiz kiriting.',
    'Попробуйте другое название или введите состав.',
    'Try another name or enter the ingredients.',
    'جرّب اسمًا آخر أو أدخل المكونات.'
  ],
  search_src: [
    'Qidiruv: Open Food Facts va Olam HALAL bazasi.',
    'Поиск: Open Food Facts и база Olam HALAL.',
    'Search: Open Food Facts and the Olam HALAL database.',
    'البحث: Open Food Facts وقاعدة Olam HALAL.'
  ],
  document: ['Hujjat', 'Документ', 'Document', 'الوثيقة'],
  brand_check: ['Brendni tekshirish', 'Проверить бренд', 'Check a brand', 'افحص علامة'],
  brand_ph: ['Brend yoki kompaniya nomi', 'Бренд или компания', 'Brand or company', 'العلامة أو الشركة'],
  lg_official: [
    'Tashkilotning asosiy iste’molchi boykoti ro‘yxatida',
    'В основном потребительском списке организации',
    'In the organisation’s main consumer boycott list',
    'في قائمة المقاطعة الاستهلاكية الرئيسية للمنظمة'
  ],
  lg_recommendation: [
    'Tashkilot qo‘llaydigan yoki bosim kampaniyasi',
    'Поддерживаемая организацией или кампания давления',
    'Supported by the organisation or a pressure campaign',
    'حملة تدعمها المنظمة أو حملة ضغط'
  ],
  lg_not_found: [
    'Tekshirilgan rasmiy manbalarda yo‘q',
    'Нет в проверенных официальных источниках',
    'Not in the checked official sources',
    'غير موجود في المصادر الرسمية المفحوصة'
  ],
  lg_no_data: [
    'Brend noma’lum — tekshirilmagan',
    'Бренд неизвестен — не проверено',
    'Brand unknown — unverified',
    'العلامة غير معروفة — غير موثّق'
  ],
  not_auto: [
    'Bu chaqiriq mahsulotlarga avtomatik qo‘llanmaydi: Olam HALAL faqat mamlakat bo‘yicha belgi qo‘ymaydi.',
    'Этот призыв не применяется автоматически: Olam HALAL не отмечает товары только по стране.',
    'This call is not applied automatically: Olam HALAL never flags products by country alone.',
    'لا يُطبق هذا النداء تلقائيًا: لا يصنّف Olam HALAL المنتجات حسب البلد فقط.'
  ],
  relations: [
    'Hujjatlashtirilgan aloqalar',
    'Задокументированные связи',
    'Documented relationships',
    'علاقات موثقة'
  ],
  relations_sub: [
    'Faqat rasmiy manbada ko‘rsatilgan kompaniya–brend aloqalari.',
    'Только связи компания–бренд из официальных источников.',
    'Only company–brand links shown in an official source.',
    'فقط روابط الشركة والعلامة الواردة في مصدر رسمي.'
  ],
  rk_brand_owner: ['Brend egasi', 'Владелец бренда', 'Brand owner', 'مالك العلامة'],
  rk_subsidiary: ['Sho‘ba kompaniya', 'Дочерняя компания', 'Subsidiary', 'شركة تابعة'],
  rk_corporate_split: ['Bo‘lingan kompaniya', 'Разделённая компания', 'Corporate split', 'شركة منقسمة'],
  boycott_disc: [
    'Ijtimoiy tarmoqlardagi da’volar, hujjatsiz aloqalar va faqat mamlakat bo‘yicha boykotlar ishlatilmaydi. Har bir natija manbaga bog‘langan.',
    'Не используются заявления из соцсетей, недокументированные связи и бойкот только по стране. Каждый результат связан с источником.',
    'Social-media claims, undocumented links and country-only boycotts are never used. Every result links to its source.',
    'لا تُستخدم ادعاءات وسائل التواصل ولا الروابط غير الموثقة ولا المقاطعة حسب البلد فقط. كل نتيجة مرتبطة بمصدرها.'
  ],
  hf_all: ['Hammasi', 'Все', 'All', 'الكل'],
  hf_halal: ['Halol', 'Халяль', 'Halal', 'حلال'],
  hf_doubt: ['Shubhali', 'Сомнительно', 'Doubtful', 'مشتبه'],
  hf_haram: ['Harom', 'Харам', 'Haram', 'حرام'],
  hf_boycott: ['Boykot', 'Бойкот', 'Boycott', 'مقاطعة'],
  m_barcode: ['Skaner', 'Сканер', 'Scan', 'مسح'],
  m_manual: ['Qo‘lda kod', 'Код вручную', 'Manual code', 'رمز يدوي'],
  m_search: ['Qidiruv', 'Поиск', 'Search', 'بحث'],
  m_history: ['Tarix', 'История', 'History', 'السجل'],
  m_ocr: ['Surat (OCR)', 'Фото (OCR)', 'Photo (OCR)', 'صورة (OCR)'],
  m_text: ['Matn', 'Текст', 'Text', 'نص'],
  hist_empty: ['Tarix bo‘sh', 'История пуста', 'History is empty', 'السجل فارغ'],
  clear_hist: ['Tarixni tozalash', 'Очистить историю', 'Clear history', 'مسح السجل'],
  clear_hist_q: [
    'Barcha skan tarixi o‘chirilsinmi?',
    'Удалить всю историю?',
    'Delete the entire scan history?',
    'حذف سجل المسح بالكامل؟'
  ],
  scans_total: ['{n} ta skan', '{n} сканирований', '{n} scans', '{n} عملية مسح'],
  language: ['Til', 'Язык', 'Language', 'اللغة'],
  sources_page: ['Manbalar va qarorlar', 'Источники и решения', 'Sources and rulings', 'المصادر والقرارات'],
  sources_page_sub: [
    '{n} ta rasmiy qaror va matn',
    '{n} официальных решений и текстов',
    '{n} official rulings and texts',
    '{n} قرارًا ونصًا رسميًا'
  ],
  ingr_count: ['{n} ta yozuv', '{n} записей', '{n} entries', '{n} مدخلًا'],
  boy_count: ['{n} ta yozuv', '{n} записей', '{n} entries', '{n} مدخلًا'],
  about: ['Qanday ishlaydi', 'Как это работает', 'How it works', 'كيف يعمل'],
  about_sub: [
    'Holatlar, manbalar va cheklovlar',
    'Статусы, источники и ограничения',
    'Statuses, sources and limits',
    'الحالات والمصادر والقيود'
  ],
  privacy: ['Maxfiylik', 'Конфиденциальность', 'Privacy', 'الخصوصية'],
  privacy_txt: [
    'Har so‘rov Telegram imzosi bilan serverda tekshiriladi. Skan tarixingizni faqat siz ko‘rasiz. OCR rasmlari qurilmadan chiqmaydi.',
    'Каждый запрос проверяется на сервере по подписи Telegram. Историю видите только вы. Фото для OCR не покидают устройство.',
    'Every request is verified on the server with your Telegram signature. Only you see your history. OCR photos never leave your device.',
    'يُتحقق من كل طلب على الخادم بتوقيع تيليجرام. لا يرى سجلك سواك. صور OCR لا تغادر جهازك.'
  ],
  delete_data: ['Ma’lumotlarimni o‘chirish', 'Удалить мои данные', 'Delete my data', 'حذف بياناتي'],
  delete_data_q: [
    'Tarix, yuborgan ma’lumotlar va profil o‘chirilsinmi?',
    'Удалить историю, отправленные данные и профиль?',
    'Delete your history, submissions and profile?',
    'حذف السجل والبيانات المرسلة والملف؟'
  ],
  deleted: ['O‘chirildi', 'Удалено', 'Deleted', 'تم الحذف'],
  db_checked: ['baza tekshirilgan', 'база проверена', 'database checked', 'تاريخ فحص القاعدة'],
  sources_intro: [
    'Har bir qaror o‘z tashkiloti nomi bilan alohida ko‘rsatiladi. Bitta tashkilot fikri hammaning ijmo’i sifatida berilmaydi. Olam HALAL fatvo chiqarmaydi.',
    'Каждое решение показано отдельно с названием организации. Мнение одной организации не выдаётся за общее согласие. Olam HALAL не выносит фетв.',
    'Each ruling is shown separately under its institution. One institution’s view is never presented as consensus. Olam HALAL issues no fatwas.',
    'يُعرض كل قرار منفصلًا باسم جهته. لا يُقدَّم رأي جهة واحدة على أنه إجماع. لا يصدر Olam HALAL فتاوى.'
  ],
  data_sources: ['Ma’lumot manbalari', 'Источники данных', 'Data sources', 'مصادر البيانات'],
  src_api: ['Rasmiy API', 'Официальный API', 'Official API', 'واجهة رسمية'],
  src_manual: ['Qo‘lda tekshiriladi', 'Проверяется вручную', 'Checked manually', 'يُفحص يدويًا'],
  last_ok: ['oxirgi muvaffaqiyat', 'последний успех', 'last success', 'آخر نجاح'],
  last_err: [
    'oxirgi urinishda xato',
    'ошибка при последней попытке',
    'last attempt failed',
    'فشلت المحاولة الأخيرة'
  ],
  sources_disc: [
    'Saytlar cheklovlari chetlab o‘tilmaydi: faqat rasmiy API, RSS lenta yoki qo‘lda tekshirilgan rasmiy hujjatlar ishlatiladi.',
    'Ограничения сайтов не обходятся: только официальные API, RSS или вручную проверенные документы.',
    'Site restrictions are never bypassed: only official APIs, RSS feeds or manually checked official documents are used.',
    'لا يُتجاوز أي قيد للمواقع: تُستخدم فقط الواجهات الرسمية وخلاصات RSS أو الوثائق الرسمية المفحوصة يدويًا.'
  ],
  ingr_ph: [
    'Nomi yoki E-kod (masalan E471)',
    'Название или E-код (например E471)',
    'Name or E-code (e.g. E471)',
    'الاسم أو رمز E (مثل E471)'
  ],
  ingr_intro: [
    'O‘simlik/hayvon/sintetik bo‘lishi mumkin bo‘lgan moddalarga manbasi ma’lum bo‘lmaguncha qat’iy hukm berilmaydi.',
    'Веществам, которые могут быть растительными, животными или синтетическими, не даётся строгая оценка без известного источника.',
    'Substances that may be plant, animal or synthetic get no firm verdict until their source is known.',
    'المواد التي قد تكون نباتية أو حيوانية أو صناعية لا يُعطى لها حكم قاطع حتى يُعرف مصدرها.'
  ],
  ingr_none: [
    'Bazada bunday modda yo‘q.',
    'В базе такого вещества нет.',
    'No such substance in the database.',
    'لا توجد هذه المادة في القاعدة.'
  ],
  add_sub: [
    'Ma’lumotingiz “tekshirilmagan” belgisi bilan saqlanadi va darhol tahlil qilinadi.',
    'Данные сохраняются с отметкой «не проверено» и сразу анализируются.',
    'Your data is saved marked “unverified” and analysed right away.',
    'تُحفظ بياناتك بعلامة “غير موثّق” وتُحلَّل فورًا.'
  ],
  photo: ['Mahsulot rasmi', 'Фото продукта', 'Product photo', 'صورة المنتج'],
  add_photo: ['Rasm qo‘shish', 'Добавить фото', 'Add photo', 'إضافة صورة'],
  photo_ok: ['Rasm tayyor ✓', 'Фото готово ✓', 'Photo ready ✓', 'الصورة جاهزة ✓'],
  photo_bad: [
    'Rasmni o‘qib bo‘lmadi yoki juda katta.',
    'Не удалось прочитать фото или оно слишком большое.',
    'Could not read the photo or it is too large.',
    'تعذر قراءة الصورة أو أنها كبيرة جدًا.'
  ],
  note_opt: ['Izoh (ixtiyoriy)', 'Комментарий (необязательно)', 'Note (optional)', 'ملاحظة (اختياري)'],
  add_unverified: [
    'Boshqa foydalanuvchilarga ham “Tekshirilmagan” belgisi bilan ko‘rinadi. Fatvo, sertifikat va boykot ma’lumotlarini foydalanuvchilar e’lon qila olmaydi.',
    'Другим пользователям видно с отметкой «Не проверено». Пользователи не могут публиковать фетвы, сертификаты и бойкоты.',
    'Other users see it marked “Unverified”. Users cannot publish fatwas, certificates or boycotts.',
    'يراه المستخدمون الآخرون بعلامة “غير موثّق”. لا يمكن للمستخدمين نشر فتاوى أو شهادات أو مقاطعات.'
  ],
  add_need: [
    'Nom, tarkib yoki rasmdan kamida bittasini kiriting.',
    'Укажите название, состав или фото.',
    'Enter at least a name, ingredients or a photo.',
    'أدخل الاسم أو المكونات أو صورة على الأقل.'
  ],
  add_ok: ['Saqlandi. Rahmat!', 'Сохранено. Спасибо!', 'Saved. Thank you!', 'تم الحفظ. شكرًا!'],
  about_h1: ['Olam HALAL nima?', 'Что такое Olam HALAL?', 'What is Olam HALAL?', 'ما هو Olam HALAL؟'],
  about_p1: [
    'Oziq-ovqat, ichimlik, shirinlik, kosmetika, dori va vitamin, kiyim, maishiy kimyo va gigiyena mahsulotlarini skanerlab, ikki mustaqil tekshiruv beradi: halollik va boykot. Mahsulot ma’lumotlari Open Food Facts, Open Beauty Facts va Open Products Facts ochiq bazalaridan (ODbL) olinadi.',
    'Сканирует еду, напитки, сладости, косметику, лекарства и витамины, одежду, бытовую химию и гигиену и даёт две независимые проверки: халяль и бойкот. Данные о продуктах — из открытых баз Open Food Facts, Open Beauty Facts и Open Products Facts (ODbL).',
    'Scans food, drinks, sweets, cosmetics, medicine and vitamins, clothing, household and hygiene products and gives two independent checks: halal and boycott. Product data comes from the open Open Food Facts, Open Beauty Facts and Open Products Facts databases (ODbL).',
    'يمسح الأطعمة والمشروبات والحلويات ومستحضرات التجميل والأدوية والفيتامينات والملابس والمنتجات المنزلية ومنتجات النظافة، ويقدم فحصين مستقلين: الحلال والمقاطعة. بيانات المنتجات من قواعد Open Food Facts وOpen Beauty Facts وOpen Products Facts المفتوحة (ODbL).'
  ],
  about_h2: ['Halollik holatlari', 'Статусы халяль', 'Halal statuses', 'حالات الحلال'],
  lgh_halal: [
    'Barcha moddalar aniqlandi, harom/shubhali yo‘q',
    'Все вещества известны, харам/сомнительных нет',
    'All ingredients known, none haram/doubtful',
    'كل المكونات معروفة ولا حرام/مشتبه'
  ],
  lgh_haram: [
    'Harom deb belgilangan modda bor',
    'Есть вещество, отмеченное харам',
    'Contains a substance marked haram',
    'تحتوي على مادة مصنفة حرامًا'
  ],
  lgh_doubt: [
    'Kelib chiqishi noma’lum yoki fikrlar farqli',
    'Неясное происхождение или разные мнения',
    'Unknown origin or differing views',
    'مصدر مجهول أو آراء مختلفة'
  ],
  lgh_unknown: [
    'Tarkib yo‘q yoki moddalar bazada yo‘q',
    'Нет состава или веществ нет в базе',
    'No ingredients or substances not in database',
    'لا مكونات أو مواد غير موجودة في القاعدة'
  ],
  about_p2: [
    'Holat ingredientlar bazasidan avtomatik chiqariladi. Bazadagi har bir hukm rasmiy qarorga (IIFA, IOMS, MUI va boshqalar) havola, raqam va sana bilan bog‘langan. Sun’iy intellekt hukm chiqarmaydi. Fatvo, sertifikat va ingredient bazasi — alohida tushunchalar.',
    'Статус выводится автоматически из базы ингредиентов. Каждая оценка связана с официальным решением (IIFA, IOMS, MUI и др.) — ссылка, номер, дата. ИИ не выносит решений. Фетва, сертификат и база ингредиентов — разные понятия.',
    'The status is derived automatically from the ingredient database. Each assessment links to an official decision (IIFA, IOMS, MUI etc.) with link, number and date. AI issues no rulings. Fatwa, certificate and ingredient database are separate concepts.',
    'تُستخرج الحالة آليًا من قاعدة المكونات. كل تقييم مرتبط بقرار رسمي (IIFA وIOMS وMUI وغيرها) مع الرابط والرقم والتاريخ. الذكاء الاصطناعي لا يصدر أحكامًا. الفتوى والشهادة وقاعدة المكونات مفاهيم منفصلة.'
  ],
  about_h3: ['Boykot holatlari', 'Статусы бойкота', 'Boycott statuses', 'حالات المقاطعة'],
  about_p3: [
    'Boshlang‘ich manba — BDS harakatining rasmiy qo‘llanmasi. Boshqa tashkilotlar alohida manba sifatida qo‘shilishi mumkin. Faqat hujjatlashtirilgan kompaniya–brend aloqalari ishlatiladi.',
    'Исходный источник — официальное руководство движения BDS. Другие организации добавляются как отдельные источники. Используются только задокументированные связи компания–бренд.',
    'The starting source is the official BDS movement guide. Other organisations can be added as separate sources. Only documented company–brand links are used.',
    'المصدر الأولي هو الدليل الرسمي لحركة BDS. يمكن إضافة منظمات أخرى كمصادر منفصلة. تُستخدم فقط روابط الشركة والعلامة الموثقة.'
  ],
  about_h4: ['Cheklovlar', 'Ограничения', 'Limitations', 'القيود'],
  about_p4: [
    'Ochiq bazalardagi ma’lumot foydalanuvchilar tomonidan kiritiladi va xato bo‘lishi mumkin. Yorliqdagi tarkib bilan solishtiring. Qadoqdagi “halal” belgisi tasdiqlangan sertifikat emas. Kelib chiqishi noma’lum modda avtomatik harom hisoblanmaydi.',
    'Данные открытых баз вводят пользователи, возможны ошибки. Сверяйте с этикеткой. Знак «халяль» на упаковке — не подтверждённый сертификат. Вещество неизвестного происхождения не считается харамом автоматически.',
    'Open database data is entered by users and may contain errors. Compare with the label. A “halal” label on the pack is not a verified certificate. A substance of unknown origin is not automatically haram.',
    'بيانات القواعد المفتوحة يدخلها مستخدمون وقد تحتوي أخطاء. قارنها بالملصق. علامة “حلال” على العبوة ليست شهادة موثّقة. المادة المجهولة المصدر ليست حرامًا تلقائيًا.'
  ]
};
