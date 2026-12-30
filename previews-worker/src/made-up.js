// Made-up businesses for checking the real AI by hand (see startMadeUp in index.js). Change an id to allow one more build of it.
const none = { choice: 'Pick for me', text: '' };
// file: a logo in assets/made-up. photos: stock pictures sent in as if the owner had uploaded them.
export const MADE_UP = {
  burgers: { id: 'made-up-burgers-2', business: "Rico's Burgers", city: 'Miami, FL', trade: 'Restaurant or food', file: 'ricos.png' },
  marisol: { id: 'made-up-marisol-1', business: 'Casa Marisol', city: 'Hialeah, FL', trade: 'Restaurant or food' },
  lawn1: { id: 'made-up-lawn1-1', business: 'Palm & Blade', city: 'Kendall, FL', trade: 'Landscaping or lawn care' },
  lawn2: { id: 'made-up-lawn2-1', business: 'Green Acre Lawn Care', city: 'Homestead, FL', trade: 'Landscaping or lawn care' },
  gloss: { id: 'made-up-gloss-1', business: 'Gloss Bros Detailing', city: 'Doral, FL', trade: 'Auto detailing', about: 'Two brothers. We come to your house or office.', file: 'gloss.png', photos: ['detail-4', 'detail-5', 'detail-21'] },
  tires: { id: 'made-up-tires-1', business: 'Llantas El Rey', city: 'Hialeah, FL', trade: 'Something else', tradeOther: 'Tire shop' },
};
// Trades that are on none of our lists, to see which pages the AI gives them (/test/pages).
export const ODD_TRADES = ['Personal trainer', 'Tire shop', 'Church', 'Notary', 'Mobile notary', 'Wedding DJ', 'Tattoo artist', 'Taco truck', 'Dog walker', 'Piano tuner', 'Locksmith', 'Towing', 'Mobile mechanic', 'Car wash', 'Used car dealer', 'Pawn shop', 'Vape shop', 'Smoothie bar', 'Private chef', 'Wedding cakes', 'Immigration lawyer', 'Tax preparer', 'Insurance agent', 'Travel agent', 'Psychic', 'Therapist', 'Chiropractor', 'Home health aide', 'Funeral home', 'Daycare at home', 'Karate school', 'Dance studio', 'Swim lessons', 'Music producer', 'Rapper', 'Author', 'Bounce house rentals', 'Party bus', 'Fishing charters', 'Airbnb host', 'Laundromat', 'Seamstress', 'Jeweler', 'Welder', '3D printing', 'Beekeeper', 'Nonprofit food bank', 'Youth soccer league', 'I do a little bit of everything', 'JR Enterprises'];
