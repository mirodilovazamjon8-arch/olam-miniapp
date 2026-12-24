// Olam JOBS — tarjima arxitekturasi. Kalit = o‘zbekcha (lotin) matn. Hozir faqat o‘zbek tili faol.
// Rus/ingliz tilini qo‘shish: quyidagi RU/EN obyektlariga 'o‘zbekcha matn': 'tarjima' juftlarini kiriting —
// t() avtomatik ishlatadi, topilmagan matn o‘zbekcha ko‘rinadi.
const RU = {};
const EN = {};
const DICTS = { ru: RU, en: EN };
export function tr(lang, s) {
  if (lang === 'uz') return s;
  return DICTS[lang]?.[s] || s;
}
