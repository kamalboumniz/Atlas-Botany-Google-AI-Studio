import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { CatalogProduct, Currency, Language } from '../types.ts';
import { CATALOG_BY_ID, getStartingPriceEur } from '../data/catalog.ts';
import { CATALOG_LAST_UPDATED } from '../utils/seoSchema.ts';
import { formatPrice } from '../data/translations.ts';
import { trackEvent } from '../utils/analytics.ts';

interface BotanicalComparisonSectionProps {
  lang: Language;
  currency: Currency;
  onOpenProduct: (product: CatalogProduct) => void;
  onOpenWholesale: () => void;
}

interface ComparisonRow {
  id: string;
  pairLabel: string;
  leftId: string;
  rightId: string;
  difference: string;
  bestChoice: string;
}

interface GuideCopy {
  whyKicker: string;
  whyHeading: string;
  whyIntro: string;
  pillars: { title: string; detail: string }[];
  wholesaleCta: string;
  wholesaleNote: string;
  compKicker: string;
  compHeading: string;
  compBluf: string;
  colPair: string;
  colDifference: string;
  colBestChoice: string;
  colPrices: string;
  updatedLabel: string;
  updatedDisplay: string;
  rows: ComparisonRow[];
}

const GUIDE_COPY: Record<Language, GuideCopy> = {
  en: {
    whyKicker: 'Why AtlasBotany',
    whyHeading: 'Why choose AtlasBotany for Moroccan botanicals?',
    whyIntro:
      'AtlasBotany is an independent Moroccan botanical house offering 39 single-origin oils, hydrosols, True Aloe soothing care, hammam essentials, sets, and tools—documented honestly with exact INCI names, Moroccan harvest regions, and zero fabricated ratings or unverified labels.',
    pillars: [
      {
        title: 'Direct Regional Terroirs',
        detail: 'Sourced from Souss-Massa (argan, prickly pear & True Aloe), Kelâat M’Gouna in the Dadès Valley (damask rose), and the Moulouya Valley in the Middle Atlas (Jbel rhassoul clay).',
      },
      {
        title: '100% Single-Ingredient Clarity',
        detail: 'Every oil and floral water lists its exact botanical INCI name, plant part, and extraction method—never diluted with synthetic fragrance or undisclosed fillers.',
      },
      {
        title: 'Batch Docs & COA on Request',
        detail: 'Certificate of Analysis (COA), batch harvest details, and safety sheets are supplied on request for individual buyers, estheticians, and spa accounts.',
      },
      {
        title: 'Honest Order Inquiry Workflow',
        detail: 'Submit your retail or wholesale selection in minutes; we confirm stock, batch origin, and EU/international shipping within 24 hours.',
      },
    ],
    wholesaleCta: 'Spa & Wholesale Inquiries',
    wholesaleNote: 'Bulk liters, hammam backbar, and private-label sourcing available.',
    compKicker: 'Botanical Comparison Guide',
    compHeading: 'How do Morocco’s core botanicals compare?',
    compBluf:
      'Use the five direct comparisons below to pick the exact pressing, hydrosol, aloin-free True Aloe gel, or extraction method for your routine without guesswork.',
    colPair: 'Comparison',
    colDifference: 'Key Difference (Origin & Method)',
    colBestChoice: 'How to Choose',
    colPrices: 'Starting Price',
    updatedLabel: 'Catalog last updated',
    updatedDisplay: 'December 27, 2026',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: 'Prickly Pear Seed vs. Cosmetic Argan',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          'Prickly Pear is cold-pressed from tiny cactus seeds (ultra-light, high linoleic acid & vitamin E). Cosmetic Argan is cold-pressed from unroasted Souss-Massa kernels (silky, balanced oleic/linoleic profile).',
        bestChoice:
          'Choose Prickly Pear for delicate eye contour and mature skin; choose Cosmetic Argan as your everyday face, hair, and post-hammam oil.',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: 'Cosmetic Argan vs. Culinary Argan',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          'Cosmetic Argan uses unroasted kernels (pale gold, mild scent, external use). Culinary Argan uses gently toasted kernels (deep amber, warm roasted-hazelnut aroma, food grade).',
        bestChoice:
          'Use Cosmetic Argan on skin and hair; drizzle Culinary Argan over warm bread, salads, or amlou—never apply toasted culinary oil to sensitive facial skin.',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: 'Damask Rose vs. Orange Blossom Water',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          'Damask Rose Water is steam-distilled from Kelâat M’Gouna Rosa damascena petals (soft floral). Orange Blossom Water is distilled from bitter-orange blossoms (fresh citrus-floral).',
        bestChoice:
          'Choose Damask Rose to mist before facial oils or mix with rhassoul clay; choose Orange Blossom as a light, calming evening face or body refresher.',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: 'Botanical Macerate vs. Essential Oil',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          'A Botanical Macerate infuses whole petals/botanicals slowly into cold-pressed carrier oil (ready to apply neat). An Essential Oil is concentrated steam distillate (potent volatile compounds).',
        bestChoice:
          'Apply macerates directly (2–4 drops on damp skin); always dilute essential oils to 0.5–2% inside a carrier oil before touching skin or scalp.',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: 'True Aloe Inner-Leaf Gel vs. Damask Rose Water',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          'True Aloe Gel (Aloe barbadensis Miller, aloin-free, ~99% water rich in polysaccharides) delivers cooling humectant relief. Damask Rose Water is a light steam-distilled floral hydrosol from Kelâat M’Gouna.',
        bestChoice:
          'Choose True Aloe Gel for sunburn, minor heat, post-shave, or irritated skin (external use only); choose Damask Rose Water for daily misting before oils or mixing with rhassoul clay.',
      },
    ],
  },
  fr: {
    whyKicker: 'Pourquoi AtlasBotany',
    whyHeading: 'Pourquoi choisir AtlasBotany pour vos soins marocains ?',
    whyIntro:
      'AtlasBotany est une maison botanique marocaine indépendante proposant 39 huiles d’origine unique, hydrolats, soins à l’aloès vrai, essentiels du hammam, coffrets et accessoires—avec noms INCI exacts, terroirs vérifiables et aucune promesse exagérée.',
    pillars: [
      {
        title: 'Terroirs Marocains Précis',
        detail: 'Souss-Massa (argan, figue de barbarie & aloès vrai), Kelâat M’Gouna dans la vallée du Dadès (rose de Damas) et vallée de la Moulouya dans le Moyen Atlas (rhassoul).',
      },
      {
        title: 'Transparence INCI Intégrale',
        detail: 'Chaque huile et eau florale indique son nom INCI exact, la partie végétale et le procédé d’extraction, sans parfum synthétique ni mélange caché.',
      },
      {
        title: 'Fiches de Lot & COA sur Demande',
        detail: 'Certificats d’analyse (COA) et informations de récolte transmis sur demande aux particuliers, esthéticiennes et spas.',
      },
      {
        title: 'Réponse Directe sous 24 h',
        detail: 'Soumettez votre sélection détail ou pro ; nous confirmons le stock, l’origine du lot et la livraison UE/internationale sous 24 heures.',
      },
    ],
    wholesaleCta: 'Demandes Spas & Grossistes',
    wholesaleNote: 'Formats professionnels, cabines hammam et marque blanche disponibles.',
    compKicker: 'Guide Comparatif Botanique',
    compHeading: 'Comment comparer les essentiels botaniques du Maroc ?',
    compBluf:
      'Ces cinq comparaisons directes vous aident à choisir la bonne pression, le bon hydrolat, le gel d’aloès vrai ou le procédé adapté à votre rituel.',
    colPair: 'Comparaison',
    colDifference: 'Différence clé (Origine & Procédé)',
    colBestChoice: 'Comment choisir',
    colPrices: 'À partir de',
    updatedLabel: 'Catalogue mis à jour le',
    updatedDisplay: '27 décembre 2026',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: 'Figue de Barbarie vs. Argan Cosmétique',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          'La Figue de Barbarie est pressée à froid à partir de minuscules pépins (toucher ultra-sec, riche en vitamine E). L’Argan Cosmétique vient d’amandons non torréfiés du Souss-Massa (soyeux, polyvalent).',
        bestChoice:
          'Préférez la Figue de Barbarie pour le contour des yeux et les peaux matures ; l’Argan Cosmétique pour le visage, les cheveux et le corps au quotidien.',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: 'Argan Cosmétique vs. Argan Culinaire',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          'L’Argan Cosmétique utilise des amandons crus (doré clair, odeur douce, usage externe). L’Argan Culinaire est légèrement torréfié (ambré, note noisette grillée, qualité alimentaire).',
        bestChoice:
          'Appliquez l’Argan Cosmétique sur la peau et les cheveux ; réservez l’Argan Culinaire aux salades, pains chauds et amlou.',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: 'Eau de Rose vs. Fleur d’Oranger',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          'L’Eau de Rose est distillée à la vapeur à partir de pétales de Kelâat M’Gouna (floral doux). La Fleur d’Oranger provient du bigaradier (frais, hespéridé-floral).',
        bestChoice:
          'Utilisez la Rose avant l’huile visage ou pour délayer le rhassoul ; la Fleur d’Oranger en brume apaisante du soir.',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: 'Macérat Botanique vs. Huile Essentielle',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          'Le Macérat infuse lentement la plante dans une huile végétale (prêt à l’emploi). L’Huile Essentielle est un distillat pur très concentré en molécules aromatiques.',
        bestChoice:
          'Appliquez les macérats purs (2–4 gouttes sur peau humide) ; diluez toujours les huiles essentielles à 0,5–2 % dans une huile végétale.',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: 'Gel d’Aloès Vrai vs. Eau de Rose de Damas',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          'Le Gel d’Aloès Vrai (Aloe barbadensis Miller sans aloïne, ~99 % d’eau riche en polysaccharides) rafraîchit et calme instantanément. L’Eau de Rose est un hydrolat floral léger de Kelâat M’Gouna.',
        bestChoice:
          'Choisissez le Gel d’Aloès après soleil, rasage ou échauffement cutané (usage externe) ; l’Eau de Rose en brume quotidienne ou avec le rhassoul.',
      },
    ],
  },
  de: {
    whyKicker: 'Warum AtlasBotany',
    whyHeading: 'Warum AtlasBotany für marokkanische Naturpflege wählen?',
    whyIntro:
      'AtlasBotany ist ein unabhängiges marokkanisches Botanik-Haus mit 39 sortenreinen Ölen, Hydrolaten, Echter Aloe-Pflege, Hammam-Klassikern, Sets und Accessoires—mit klaren INCI-Angaben, echten Regionen und ohne erfundene Bewertungen.',
    pillars: [
      {
        title: 'Direkte Regionen Marokkos',
        detail: 'Souss-Massa (Argan, Kaktusfeige & Echte Aloe), Kelâat M’Gouna im Dadès-Tal (Damaszener-Rose) und Moulouya-Tal im Mittleren Atlas (Jbel-Rhassoul).',
      },
      {
        title: '100 % klare INCI-Deklaration',
        detail: 'Jedes Öl und Blütenwasser nennt exakte INCI, Pflanzenteil und Gewinnungsart – frei von synthetischen Duftstoffen.',
      },
      {
        title: 'Chargendaten & COA auf Anfrage',
        detail: 'Analysezertifikate (COA) und Chargenangaben werden auf Wunsch für Privatkunden, Kosmetikstudios und Spas bereitgestellt.',
      },
      {
        title: 'Antwort innerhalb von 24 Std.',
        detail: 'Nach Ihrer Anfrage bestätigen wir Bestand, Charge und EU-/internationalen Versand persönlich binnen 24 Stunden.',
      },
    ],
    wholesaleCta: 'Spa- & Großhandelsanfragen',
    wholesaleNote: 'Literware, Hammam-Kabinengrößen und Private-Label-Anfragen möglich.',
    compKicker: 'Botanischer Vergleich',
    compHeading: 'Wie unterscheiden sich Marokkos wichtigste Botanicals?',
    compBluf:
      'Fünf direkte Vergleiche zeigen auf einen Blick, welche Pressung, welches Hydrolat oder welches Aloe-Gel zu Ihrer Pflege passt.',
    colPair: 'Vergleich',
    colDifference: 'Wesentlicher Unterschied',
    colBestChoice: 'Empfehlung',
    colPrices: 'Ab',
    updatedLabel: 'Katalog zuletzt aktualisiert',
    updatedDisplay: '27. Dezember 2026',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: 'Kaktusfeigenkernöl vs. Kosmetisches Arganöl',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          'Kaktusfeigenkernöl wird aus winzigen Samen kaltgepresst (ultraleicht, reich an Vitamin E). Kosmetisches Arganöl stammt aus ungerösteten Kernen (seidig, vielseitig).',
        bestChoice:
          'Kaktusfeige für Augenpartie und reife Haut; Kosmetisches Arganöl als täglicher Allrounder für Gesicht, Haar und Körper.',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: 'Kosmetisches Arganöl vs. Speise-Arganöl',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          'Kosmetisches Arganöl ist ungeröstet (hellgold, mild, äußerlich). Speise-Arganöl wird sanft geröstet (tief bernsteinfarben, nussig, Lebensmittelqualität).',
        bestChoice:
          'Kosmetisches Argan für Haut und Haar; Speise-Argan kalt über Salate, Brot oder Amlou träufeln.',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: 'Damaszener-Rosenwasser vs. Orangenblütenwasser',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          'Rosenwasser aus Kelâat M’Gouna duftet sanft blumig. Orangenblütenwasser aus Bitterorangenblüten wirkt zart zitrisch-frisch.',
        bestChoice:
          'Rosenwasser vor Gesichtsölen oder zum Anrühren von Rhassoul; Orangenblütenwasser als entspannendes Abendspray.',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: 'Botanisches Mazerat vs. Ätherisches Öl',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          'Mazerate ziehen ganze Pflanzen in Trägeröl aus (sofort pur anwendbar). Ätherische Öle sind hochkonzentrierte Dampfdestillate.',
        bestChoice:
          'Mazerate direkt auf feuchte Haut geben; ätherische Öle stets auf 0,5–2 % in einem Trägeröl verdünnen.',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: 'Echtes Aloe-Vera-Gel vs. Damaszener-Rosenwasser',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          'Echtes Aloe-Blattgel (Aloe barbadensis Miller, aloinfrei, ~99 % Wasser reich an Polysacchariden) kühlt und beruhigt sofort. Rosenwasser aus Kelâat M’Gouna ist ein feines Blütenhydrolat.',
        bestChoice:
          'Aloe-Gel bei Sonnenbrand, leichter Reizung oder nach der Rasur (äußerlich); Rosenwasser täglich vor Gesichtsölen oder mit Rhassoul.',
      },
    ],
  },
  es: {
    whyKicker: 'Por qué AtlasBotany',
    whyHeading: '¿Por qué elegir AtlasBotany para botánicos de Marruecos?',
    whyIntro:
      'AtlasBotany es una casa botánica marroquí independiente con 39 aceites de origen único, hidrolatos, cuidado de Aloe vera verdadero, esenciales de hammam, cofres y accesorios—con INCI exactos, regiones reales y cero reseñas inventadas.',
    pillars: [
      {
        title: 'Terruños Marroquíes Directos',
        detail: 'Souss-Massa (argán, higo chumbo y aloe verdadero), Kelâat M’Gouna en el valle del Dadès (rosa de Damasco) y valle del Muluya en el Atlas Medio (rhassoul).',
      },
      {
        title: 'Claridad de Ingrediente Único',
        detail: 'Cada aceite e hidrolato muestra su nombre INCI exacto, parte de la planta y método de extracción sin fragancias sintéticas.',
      },
      {
        title: 'Fichas de Lote y COA bajo Pedido',
        detail: 'Certificados de análisis (COA) y documentación de cosecha disponibles bajo solicitud para clientes y spas.',
      },
      {
        title: 'Respuesta en Menos de 24 h',
        detail: 'Envía tu solicitud minorista o mayorista y confirmamos stock, lote y envío UE/internacional en 24 horas.',
      },
    ],
    wholesaleCta: 'Consultas para Spas y Mayoristas',
    wholesaleNote: 'Formatos a granel, cabina hammam y marca blanca disponibles.',
    compKicker: 'Guía Comparativa Botánica',
    compHeading: '¿Cómo se comparan los botánicos clave de Marruecos?',
    compBluf:
      'Cinco comparaciones directas para elegir el prensado, hidrolato, gel de aloe verdadero o método ideal para tu ritual diario.',
    colPair: 'Comparación',
    colDifference: 'Diferencia clave (Origen y Método)',
    colBestChoice: 'Cómo elegir',
    colPrices: 'Desde',
    updatedLabel: 'Catálogo actualizado el',
    updatedDisplay: '27 de diciembre de 2026',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: 'Higo Chumbo vs. Argán Cosmético',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          'El Higo Chumbo se prensa en frío de semillas diminutas (tacto seco, rico en vitamina E). El Argán Cosmético viene de almendras sin tostar (sedoso y equilibrado).',
        bestChoice:
          'Elige Higo Chumbo para contorno de ojos y piel madura; Argán Cosmético como aceite diario para rostro, cabello y cuerpo.',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: 'Argán Cosmético vs. Argán Culinario',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          'El Cosmético usa almendras crudas (dorado pálido, uso externo). El Culinario se tuesta suavemente (ámbar profundo, aroma a avellana, uso gastronómico).',
        bestChoice:
          'Usa el Cosmético en piel y cabello; disfruta el Culinario en crudo sobre pan tibio, ensaladas o amlou.',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: 'Agua de Rosa vs. Agua de Azahar',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          'El Agua de Rosa de Kelâat M’Gouna tiene un perfil floral suave; el Agua de Azahar de naranjo amargo aporta frescor cítrico-floral.',
        bestChoice:
          'Elige Rosa antes de aceites faciales o con arcilla rhassoul; Azahar como bruma nocturna calmante.',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: 'Macerado Botánico vs. Aceite Esencial',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          'Un Macerado infusiona flores en aceite portador (listo para aplicar). Un Aceite Esencial es un destilado al vapor muy concentrado.',
        bestChoice:
          'Aplica macerados directamente (2–4 gotas); diluye siempre los aceites esenciales al 0,5–2 % en aceite portador.',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: 'Gel de Aloe Verdadero vs. Agua de Rosa',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          'El Gel de Aloe Verdadero (Aloe barbadensis Miller sin aloína, ~99 % agua con polisacáridos) refresca y calma la piel. El Agua de Rosa de Kelâat M’Gouna es un tónico floral ligero al vapor.',
        bestChoice:
          'Elige Gel de Aloe para sol, calor leve o tras el afeitado (uso externo); Agua de Rosa como bruma diaria o con arcilla rhassoul.',
      },
    ],
  },
  zh: {
    whyKicker: '为何选择 AtlasBotany',
    whyHeading: '为什么选择 AtlasBotany 摩洛哥植物护理？',
    whyIntro:
      'AtlasBotany 是一家独立的摩洛哥植物护理品牌，提供 39 款单一产地植物油、纯露花水、真芦荟舒缓护理、摩洛哥浴护理、礼盒与自然器具——完整标注 INCI 成分与产地，不虚构评分与认证。',
    pillars: [
      {
        title: '明确产区直采',
        detail: '苏斯-马萨（阿甘、仙人掌籽与真芦荟）、达德斯山谷卡拉特姆古纳（大马士革玫瑰）以及中阿特拉斯穆卢耶河谷（摩洛哥火山泥）。',
      },
      {
        title: '100% 单一成分透明',
        detail: '每款植物油与纯露均标明准确 INCI、萃取部位与工艺，不添加人工香精或未公开稀释剂。',
      },
      {
        title: '可按需提供批次与 COA 文件',
        detail: '个人买家、美容院及水疗中心均可按需索取批次分析报告（COA）与安全使用说明。',
      },
      {
        title: '24 小时内人工回复确认',
        detail: '提交零售或批发咨询后，我们将在 24 小时内确认库存、批次来源以及欧盟/国际运费。',
      },
    ],
    wholesaleCta: '水疗与批发合作咨询',
    wholesaleNote: '支持大包装、水疗院线装及定制贴牌采购。',
    compKicker: '摩洛哥植物核心对比',
    compHeading: '摩洛哥经典植物成分该如何区分选择？',
    compBluf:
      '以下五组直白对比，帮助您快速分清压榨方式、纯露、无芦荟素真芦荟胶与精油安全用法，轻松选出适合自己的日常护理。',
    colPair: '对比组合',
    colDifference: '核心差异（产地与工艺）',
    colBestChoice: '选购建议',
    colPrices: '起价',
    updatedLabel: '目录最后更新',
    updatedDisplay: '2026年12月27日',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: '仙人掌籽油 vs. 护肤阿甘油',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          '仙人掌籽油由极细小籽粒冷榨（质地极轻薄，富含亚油酸与维E）；护肤阿甘油由未烘焙果仁冷榨（丝滑均衡）。',
        bestChoice:
          '眼周与熟龄肌首选仙人掌籽油；日常面部、秀发与浴后全身滋养首选护肤阿甘油。',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: '护肤阿甘油 vs. 食用阿甘油',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          '护肤级采用未烘焙生仁（浅金、气味清淡、外用）；食用级采用轻度烘焙果仁（深琥珀色、坚果焦香、食品级）。',
        bestChoice:
          '肌肤与头发请用护肤阿甘油；冷拌沙拉、蘸面包或制作 Amlou 请用食用阿甘油。',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: '大马士革玫瑰纯露 vs. 橙花纯露',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          '卡拉特姆古纳大马士革玫瑰纯露花香柔和平衡；苦橙花纯露带有清新淡雅的柑橘花香。',
        bestChoice:
          '涂油前打底或调和火山泥选玫瑰纯露；晚间舒缓喷雾与浴后清爽护理选橙花纯露。',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: '植物浸泡油 vs. 蒸汽蒸馏精油',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          '浸泡油是将整朵花瓣慢浸于基础油中（可直接涂抹）；蒸馏精油为高浓度挥发油，效力强烈。',
        bestChoice:
          '浸泡油可取 2–4 滴直接按压于湿润肌肤；单方精油必须按 0.5–2% 稀释于基础油后再接触皮肤。',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: '真芦荟内叶凝胶 vs. 大马士革玫瑰纯露',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          '真芦荟凝胶（Aloe barbadensis Miller，去芦荟素、含约 99% 水分与植物多糖）主打清凉舒缓保湿；卡拉特姆古纳玫瑰纯露为温和花香蒸馏水。',
        bestChoice:
          '晒后、轻微灼热、剃须后或泛红肌肤外用首选真芦荟凝胶；涂油前喷雾打底或调和火山泥选玫瑰纯露。',
      },
    ],
  },
  ar: {
    whyKicker: 'لماذا أطلس بوتاني',
    whyHeading: 'لماذا تختار أطلس بوتاني للعناية النباتية المغربية؟',
    whyIntro:
      'أطلس بوتاني دار نباتية مغربية مستقلة تقدم 39 منتجاً أحادي المصدر من الزيوت ومياه الأزهار وعناية الألوفيرا الطبية ومستلزمات الحمام والمجموعات—بأسماء INCI دقيقة ومناطق حصاد حقيقية ودون تقييمات مصطنعة.',
    pillars: [
      {
        title: 'مناطق مغربية محددة بدقة',
        detail: 'سوس ماسة (الأركان، التين الشوكي والألوفيرا الطبية)، قلعة مكونة بوادي دادس (الورد الدمشقي)، ووادي ملوية بالأطلس المتوسط (غاسول جبل غاسول).',
      },
      {
        title: 'وضوح تام في المكونات (INCI)',
        detail: 'كل زيت وماء زهر يوضح اسمه العلمي INCI وجزء النبات وطريقة الاستخلاص دون عطور صناعية أو إضافات مخفية.',
      },
      {
        title: 'وثائق الدفعة و COA عند الطلب',
        detail: 'تتوفر شهادات التحليل (COA) وتفاصيل الدفعة عند الطلب للأفراد والمنتجعات والسبا.',
      },
      {
        title: 'رد مباشر خلال 24 ساعة',
        detail: 'أرسل طلبك بالتجزئة أو الجملة وسنؤكد لك التوفر والدفعة والشحن لأوروبا والعالم خلال 24 ساعة.',
      },
    ],
    wholesaleCta: 'استفسارات السبا والجملة',
    wholesaleNote: 'تتوفر عبوات الجملة ومستلزمات الحمامات والسبا والعلامات الخاصة.',
    compKicker: 'دليل المقارنة النباتية',
    compHeading: 'كيف تفرّق بين أهم المنتجات النباتية المغربية؟',
    compBluf:
      'خمس مقارنات واضحة تساعدك على اختيار نوع العصر أو الماء الزهري أو جل الألوفيرا الطبية الأنسب لروتينك اليومي.',
    colPair: 'المقارنة',
    colDifference: 'الفرق الأساسي (المصدر والطريقة)',
    colBestChoice: 'كيف تختار',
    colPrices: 'ابتداءً من',
    updatedLabel: 'آخر تحديث للكتالوج',
    updatedDisplay: '27 ديسمبر 2026',
    rows: [
      {
        id: 'prickly-vs-argan',
        pairLabel: 'بذور التين الشوكي مقابل الأركان التجميلي',
        leftId: 'prickly-pear-seed',
        rightId: 'cosmetic-argan',
        difference:
          'بذور التين الشوكي معصورة على البارد بقوام خفيف جداً وغني بفيتامين E؛ والأركان التجميلي من حبات غير محمصة بقوام حريري متوازن.',
        bestChoice:
          'اختر التين الشوكي لمحيط العين والبشرة الناضجة؛ والأركان التجميلي كزيت يومي شامل للوجه والشعر والجسم.',
      },
      {
        id: 'cosmetic-vs-culinary-argan',
        pairLabel: 'الأركان التجميلي مقابل الأركان الغذائي',
        leftId: 'cosmetic-argan',
        rightId: 'culinary-argan',
        difference:
          'التجميلي من حبات غير محمصة (ذهبي فاتح، للاستعمال الخارجي)؛ والغذائي من حبات محمصة بلطف (كهرماني بنكهة المكسرات المحمصة، للأكل).',
        bestChoice:
          'استعمل التجميلي للبشرة والشعر؛ واستمتع بالغذائي مع الخبز الدافئ والسلطات والأملو.',
      },
      {
        id: 'rose-vs-orange-water',
        pairLabel: 'ماء الورد الدمشقي مقابل ماء الزهر',
        leftId: 'damask-rose-water',
        rightId: 'orange-blossom-water',
        difference:
          'ماء الورد مقطر من بتلات قلعة مكونة بعبير وردي ناعم؛ وماء الزهر مقطر من زهر البرتقال المر بنفحة حمضية زهرية لطيفة.',
        bestChoice:
          'اختر ماء الورد قبل زيوت الوجه أو لخلط الغاسول؛ وماء الزهر كرذاذ مسائي مهدئ ومنعش.',
      },
      {
        id: 'macerate-vs-essential',
        pairLabel: 'المنقوع النباتي مقابل الزيت العطري',
        leftId: 'damask-rose-elixir',
        rightId: 'rosemary-essential',
        difference:
          'المنقوع النباتي يُحضّر بنقع الأزهار في زيت حامل (جاهز للاستعمال المباشر)؛ والزيت العطري مقطر بالبخار شديد التركيز.',
        bestChoice:
          'ضع المنقوع مباشرة (2–4 قطرات على بشرة رطبة)؛ وخفّف الزيوت العطرية دائماً بنسبة 0.5–2% داخل زيت حامل.',
      },
      {
        id: 'aloe-vs-rose-water',
        pairLabel: 'جل الألوفيرا الطبية مقابل ماء الورد الدمشقي',
        leftId: 'aloe-vera-inner-gel',
        rightId: 'damask-rose-water',
        difference:
          'جل لب الألوفيرا (Aloe barbadensis Miller، خالٍ من الألوين وبنسبة ~99% ماء غني بالسكريات المتعددة) يبرّد ويهدّئ البشرة؛ وماء الورد مقطر زهري خفيف من قلعة مكونة.',
        bestChoice:
          'اختر جل الألوفيرا لحروق الشمس الخفيفة وتهدئة البشرة بعد الحلاقة (للاستعمال الخارجي)؛ وماء الورد للترطيب اليومي أو خلط الغاسول.',
      },
    ],
  },
};

export const BotanicalComparisonSection: React.FC<BotanicalComparisonSectionProps> = ({
  lang,
  currency,
  onOpenProduct,
  onOpenWholesale,
}) => {
  const copy = GUIDE_COPY[lang];

  return (
    <section
      id="botanical-guide"
      className="scroll-mt-44 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-6 space-y-10"
    >
      {/* Part 1: Why AtlasBotany / Sourcing & Batch Transparency + Spa & Wholesale CTA */}
      <article className="bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_12px_32px_-20px_rgba(24,29,21,0.14)] p-6 sm:p-9 lg:p-11">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E3E9DD]">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#74562B] font-semibold">
              {copy.whyKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] leading-tight">
              {copy.whyHeading}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#3F483A] leading-relaxed">
              {copy.whyIntro}
            </p>
          </div>
          <div className="shrink-0 space-y-2">
            <button
              type="button"
              data-analytics-event="cta_click"
              onClick={() => {
                trackEvent('cta_click', { cta_name: 'spa_wholesale_inquiry', location: 'botanical_guide', lang });
                onOpenWholesale();
              }}
              className="group inline-flex items-center gap-2 px-6 py-3.5 bg-[#23301B] text-[#FDFCF9] hover:bg-[#151C12] text-xs uppercase tracking-[0.15em] font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap"
            >
              <span>{copy.wholesaleCta}</span>
              <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" />
            </button>
            <p className="text-[11px] text-[#5D6656]">{copy.wholesaleNote}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
          {copy.pillars.map((pillar, idx) => (
            <div key={pillar.title} className="space-y-1.5">
              <p className="font-mono text-[11px] text-[#8B6B3E] tabular-nums">0{idx + 1}</p>
              <h3 className="font-display text-xl font-medium text-[#181D15] leading-snug">
                {pillar.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-[#485042] leading-relaxed">
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>
      </article>

      {/* Part 2: 5-Pair Direct Botanical Comparison Table */}
      <article className="bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_12px_32px_-20px_rgba(24,29,21,0.14)] p-6 sm:p-9 lg:p-11">
        <div className="max-w-3xl space-y-2.5 mb-8">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#74562B] font-semibold">
            {copy.compKicker}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] leading-tight">
            {copy.compHeading}
          </h2>
          <p className="text-sm sm:text-[15px] text-[#3F483A] leading-relaxed">
            {copy.compBluf}
          </p>
        </div>

        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full min-w-[720px] border-collapse text-start">
            <thead>
              <tr className="border-y border-[#BAC6B0] bg-[#EEF2EA]/85 text-[11px] uppercase tracking-[0.14em] text-[#23301B]">
                <th scope="col" className="py-3 px-3.5 text-start font-semibold w-[24%]">
                  {copy.colPair}
                </th>
                <th scope="col" className="py-3 px-3.5 text-start font-semibold w-[33%]">
                  {copy.colDifference}
                </th>
                <th scope="col" className="py-3 px-3.5 text-start font-semibold w-[29%]">
                  {copy.colBestChoice}
                </th>
                <th scope="col" className="py-3 px-3.5 text-end font-semibold w-[14%]">
                  {copy.colPrices}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E9DD] text-xs sm:text-[13px]">
              {copy.rows.map((row) => {
                const leftProd = CATALOG_BY_ID[row.leftId];
                const rightProd = CATALOG_BY_ID[row.rightId];
                return (
                  <tr key={row.id} className="hover:bg-[#F4F7F1] transition-colors">
                    <th scope="row" className="py-4 px-3.5 text-start font-normal align-top">
                      <div className="font-display text-base sm:text-lg font-medium text-[#181D15] leading-snug mb-2">
                        {row.pairLabel}
                      </div>
                      <div className="flex flex-col gap-1">
                        {leftProd && (
                          <button
                            type="button"
                            onClick={() => {
                              trackEvent('select_comparison_product', { product_id: leftProd.id, comparison_id: row.id, lang });
                              onOpenProduct(leftProd);
                            }}
                            className="text-start text-[11px] text-[#23301B] hover:text-[#74562B] underline underline-offset-4 cursor-pointer"
                          >
                            No.{leftProd.number} {leftProd.name[lang]}
                          </button>
                        )}
                        {rightProd && (
                          <button
                            type="button"
                            onClick={() => {
                              trackEvent('select_comparison_product', { product_id: rightProd.id, comparison_id: row.id, lang });
                              onOpenProduct(rightProd);
                            }}
                            className="text-start text-[11px] text-[#23301B] hover:text-[#74562B] underline underline-offset-4 cursor-pointer"
                          >
                            No.{rightProd.number} {rightProd.name[lang]}
                          </button>
                        )}
                      </div>
                    </th>
                    <td className="py-4 px-3.5 text-[#3F483A] leading-relaxed align-top">
                      {row.difference}
                    </td>
                    <td className="py-4 px-3.5 text-[#181D15] leading-relaxed align-top">
                      {row.bestChoice}
                    </td>
                    <td className="py-4 px-3.5 text-end font-mono text-[#181D15] tabular-nums align-top whitespace-nowrap">
                      <div className="space-y-1">
                        {leftProd && (
                          <div>
                            <bdi dir="ltr">{formatPrice(getStartingPriceEur(leftProd), currency, lang)}</bdi>
                          </div>
                        )}
                        {rightProd && (
                          <div className="text-[#5D6656]">
                            <bdi dir="ltr">{formatPrice(getStartingPriceEur(rightProd), currency, lang)}</bdi>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 pt-4 border-t border-[#E3E9DD] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5D6656]">
          <span>
            {copy.updatedLabel}:{' '}
            <time dateTime={CATALOG_LAST_UPDATED} className="font-mono text-[#23301B] font-medium">
              {copy.updatedDisplay}
            </time>
          </span>
          <span className="font-mono uppercase tracking-[0.1em] text-[#74562B]">
            AtlasBotany · 39 SKUs · Morocco
          </span>
        </div>
      </article>
    </section>
  );
};
