// Made-up businesses for checking the real AI by hand (see startMadeUp in index.js). Change an id to allow one more build of it.
const none = { choice: 'Pick for me', text: '' };
// file: a logo in assets/made-up. photos: stock pictures sent in as if the owner had uploaded them.
export const MADE_UP = {
  burgers: { id: 'made-up-burgers-2', business: "Rico's Burgers", city: 'Miami, FL', trade: 'Restaurant or food', file: 'ricos.png' },
  marisol: { id: 'made-up-marisol-1', business: 'Casa Marisol', city: 'Hialeah, FL', trade: 'Restaurant or food' },
  lawn1: { id: 'made-up-lawn1-2', business: 'Palm & Blade', city: 'Kendall, FL', trade: 'Landscaping or lawn care' },
  lawn2: { id: 'made-up-lawn2-3', business: 'Green Acre Lawn Care', city: 'Homestead, FL', trade: 'Landscaping or lawn care' },
  gloss: { id: 'made-up-gloss-2', business: 'Gloss Bros Detailing', city: 'Doral, FL', trade: 'Auto detailing', about: 'Two brothers. We come to your house or office.', file: 'gloss.png', photos: ['detail-4', 'detail-5', 'detail-21'] },
  sofas: { id: 'made-up-sofas-2', business: 'Sofa Runners', city: 'Kendall, FL', trade: 'Something else', tradeOther: 'Furniture pickup' },
  both: { id: 'made-up-both-1', business: 'Suds & Sazón', city: 'Hialeah, FL', trade: 'Something else', tradeOther: 'restaurant and car wash' },
  scene: { id: 'made-up-scene-2', business: 'Clear Path', city: 'Miami, FL', trade: 'Something else', tradeOther: 'crime scene cleaning' },
  goats: { id: 'made-up-goats-1', business: 'Downward Goat', city: 'Homestead, FL', trade: 'Something else', tradeOther: 'goat yoga' },
  vague: { id: 'made-up-vague-1', business: 'JR & Sons', city: 'Miami, FL', trade: 'Something else', tradeOther: 'idk a bit of everything' },
  tires: { id: 'made-up-tires-1', business: 'Llantas El Rey', city: 'Hialeah, FL', trade: 'Something else', tradeOther: 'Tire shop' },
  // The two pretend customers of the change test (easy and hard).
  palmetto: { id: 'made-up-palmetto-1', business: 'TEST Palmetto Lawn Care', city: 'Kendall, FL', trade: 'Landscaping or lawn care', phone: '(305) 555-0142' },
  brisa: { id: 'made-up-brisa-1', business: 'TEST Brisa Cafe', city: 'Hialeah, FL', trade: 'Something else', tradeOther: 'Coffee shop', phone: '(305) 555-0177' },
  // The other hard customers, see test/hard-customers.md.
  irontide: { id: 'made-up-irontide-1', business: 'TEST Iron Tide Barbers', city: 'Miami, FL', trade: 'Barber shop', phone: '(305) 555-0121' },
  costaroof: { id: 'made-up-costaroof-1', business: 'TEST Costa Roof Co', city: 'Kendall, FL', trade: 'Roofing', phone: '(305) 555-0134' },
  littlepalms: { id: 'made-up-littlepalms-1', business: 'TEST Little Palms Daycare', city: 'Doral, FL', trade: 'Something else', tradeOther: 'Daycare', phone: '(305) 555-0156' },
  marisolevents: { id: 'made-up-marisolevents-1', business: 'TEST Marisol Events', city: 'Coral Gables, FL', trade: 'Something else', tradeOther: 'Wedding and party planner', phone: '(305) 555-0163' },
  twobrothers: { id: 'made-up-twobrothers-1', business: 'TEST Two Brothers Auto', city: 'Homestead, FL', trade: 'Auto repair', phone: '(305) 555-0188' },
};
