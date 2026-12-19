// Exact AtlasBotany label specifications matching Fix Prompt v2 (Sections 8.4, 8.5, Sets)
// Smallest variant sizes mirror src/data/*.ts.

export const LABEL_SPECS = {
  // 24 Oils (Section 8.4)
  'prickly-pear-seed': { en: 'Prickly Pear Seed Oil', ar: 'التين الشوكي', size: '30 ml', file: 'prickly-pear-seed.jpg', kind: 'bottle' },
  'cosmetic-argan': { en: 'Argan Oil', ar: 'زيت الأركان', size: '30 ml', file: 'cosmetic-argan.jpg', kind: 'bottle' },
  'damask-rose-elixir': { en: 'Damask Rose–Infused Argan Oil', ar: 'أركان · الورد الدمشقي', size: '50 ml', file: 'damask-rose-elixir.jpg', kind: 'bottle' },
  'pomegranate-seed': { en: 'Pomegranate Seed Oil', ar: 'الرمان', size: '30 ml', file: 'pomegranate-seed.jpg', kind: 'bottle' },
  'wild-rosehip': { en: 'Rosehip Oil', ar: 'ثمر الورد', size: '30 ml', file: 'wild-rosehip.jpg', kind: 'bottle' },
  'saffron-argan': { en: 'Saffron-Infused Argan Oil', ar: 'أركان · الزعفران', size: '30 ml', file: 'saffron-argan.jpg', kind: 'bottle' },
  'nigella-black-seed': { en: 'Black Seed Oil', ar: 'حبة البركة', size: '50 ml', file: 'nigella-black-seed.jpg', kind: 'bottle' },
  'rosemary-essential': { en: 'Rosemary Essential Oil', ar: 'إكليل الجبل', size: '30 ml', file: 'rosemary-essential.jpg', kind: 'bottle' },
  'sweet-almond': { en: 'Sweet Almond Oil', ar: 'اللوز الحلو', size: '100 ml', file: 'sweet-almond.jpg', kind: 'bottle' },
  'castor-cold-pressed': { en: 'Castor Seed Oil', ar: 'الخروع', size: '100 ml', file: 'castor-cold-pressed.jpg', kind: 'bottle' },
  'amla-argan-hair': { en: 'Amla-Infused Argan Hair Oil', ar: 'أركان · الأملج', size: '50 ml', file: 'amla-argan-hair.jpg', kind: 'bottle' },
  'culinary-argan': { en: 'Roasted Argan Oil', ar: 'زيت الأركان المحمص', size: '100 ml', file: 'culinary-argan.jpg', kind: 'bottle' },
  'high-phenolic-olive': { en: 'Early-Harvest Olive Oil', ar: 'زيت الزيتون', size: '250 ml', file: 'high-phenolic-olive.jpg', kind: 'bottle' },
  'organic-sesame': { en: 'Sesame Seed Oil', ar: 'السمسم', size: '100 ml', file: 'organic-sesame.jpg', kind: 'bottle' },
  'wild-walnut': { en: 'Walnut Oil', ar: 'الجوز', size: '100 ml', file: 'wild-walnut.jpg', kind: 'bottle' },
  'moroccan-neroli': { en: 'Neroli Essential Oil', ar: 'زهر النارنج', size: '15 ml', file: 'moroccan-neroli.jpg', kind: 'bottle' },
  'atlas-cedarwood': { en: 'Atlas Cedarwood Essential Oil', ar: 'أرز الأطلس', size: '30 ml', file: 'atlas-cedarwood.jpg', kind: 'bottle' },
  'organic-verbena': { en: 'Lemon Verbena Essential Oil', ar: 'اللويزة', size: '15 ml', file: 'organic-verbena.jpg', kind: 'bottle' },
  'wild-thyme-zaatar': { en: 'Wild Thyme Essential Oil', ar: 'الزعتر البري', size: '15 ml', file: 'wild-thyme-zaatar.jpg', kind: 'bottle' },
  'blue-tansy': { en: 'Blue Tansy Essential Oil', ar: 'التانسي الأزرق', size: '15 ml', file: 'blue-tansy.jpg', kind: 'bottle' },
  'eucalyptus-globulus': { en: 'Eucalyptus Essential Oil', ar: 'الكاليبتوس', size: '30 ml', file: 'eucalyptus-globulus.jpg', kind: 'bottle' },
  'wild-lavender': { en: 'Wild Lavender Essential Oil', ar: 'الخزامى البرية', size: '15 ml', file: 'wild-lavender.jpg', kind: 'bottle' },
  'organic-chamomile': { en: 'Moroccan Chamomile Essential Oil', ar: 'البابونج المغربي', size: '15 ml', file: 'organic-chamomile.jpg', kind: 'bottle' },
  'laurel-berry-leaf': { en: 'Laurel Oil', ar: 'الغار', size: '50 ml', file: 'laurel-berry-leaf.jpg', kind: 'bottle' },

  // 8 New non-oil SKUs (Section 8.5)
  'damask-rose-water': { en: 'Damask Rose Water', ar: 'ماء الورد الدمشقي', size: '100 ml', file: 'damask-rose-water.jpg', kind: 'bottle' },
  'orange-blossom-water': { en: 'Orange Blossom Water', ar: 'ماء زهر البرتقال', size: '100 ml', file: 'orange-blossom-water.jpg', kind: 'bottle' },
  'rhassoul-clay': { en: 'Rhassoul Clay', ar: 'الغاسول', size: '200 g', file: 'rhassoul-clay.jpg', kind: 'jar' },
  'beldi-black-soap': { en: 'Beldi Black Soap', ar: 'الصابون البلدي', size: '250 g', file: 'beldi-black-soap.jpg', kind: 'jar' },
  'kessa-exfoliating-glove': { en: 'Kessa Glove', ar: 'الكيسة', size: 'One size', file: 'kessa-exfoliating-glove.jpg', kind: 'tag' },
  'atlas-cedar-wood-comb': { en: 'Atlas Cedar Comb', ar: 'مشط أرز الأطلس', size: '', file: 'atlas-cedar-wood-comb.jpg', kind: 'engrave' },
  'amber-glass-dropper-bottle': { en: 'Refillable Bottle', ar: 'قارورة قابلة لإعادة التعبئة', size: '30 ml', file: 'amber-glass-dropper-bottle.jpg', kind: 'bottle' },
  'dried-damask-rosebuds': { en: 'Dried Damask Rosebuds', ar: 'براعم الورد الدمشقي', size: '50 g', file: 'dried-damask-rosebuds.jpg', kind: 'pouch' },

  // 5 Sets (Section 8.5)
  'hammam-ritual-box': { en: 'Hammam Ritual Box', ar: 'صندوق طقس الحمام', size: '4-Piece Box', file: 'hammam-ritual-box.jpg', kind: 'box' },
  'oil-discovery-set': { en: 'Oil Discovery Set', ar: 'مجموعة اكتشاف الزيوت', size: '5 × 10 ml', file: 'oil-discovery-set.jpg', kind: 'box' },
  'face-ritual-set': { en: 'Face Ritual Set', ar: 'مجموعة طقس الوجه', size: '4-Piece Set', file: 'face-ritual-set.jpg', kind: 'box' },
  'hair-ritual-set': { en: 'Hair Ritual Set', ar: 'مجموعة طقس الشعر', size: '3-Piece Set', file: 'hair-ritual-set.jpg', kind: 'box' },
  'gift-box': { en: 'Gift Box', ar: 'صندوق الهدية', size: '3-Piece Set', file: 'gift-box.jpg', kind: 'box' },
};

export const EXTRA_GALLERY_SLUGS = [
  'damask-rose-water',
  'orange-blossom-water',
  'rhassoul-clay',
  'beldi-black-soap',
  'kessa-exfoliating-glove',
  'atlas-cedar-wood-comb',
  'amber-glass-dropper-bottle',
  'dried-damask-rosebuds',
];
