// Made-up businesses for checking the real AI by hand (see startMadeUp in index.js). Change an id to allow one more build of it.
const none = { choice: 'Pick for me', text: '' };
// file: a logo in assets/made-up. photos: stock pictures sent in as if the owner had uploaded them.
export const MADE_UP = {
  burgers: { id: 'made-up-burgers-2', business: "Rico's Burgers", city: 'Miami, FL', trade: 'Restaurant or food', file: 'ricos.png' },
  marisol: { id: 'made-up-marisol-1', business: 'Casa Marisol', city: 'Hialeah, FL', trade: 'Restaurant or food' },
  lawn1: { id: 'made-up-lawn1-1', business: 'Palm & Blade', city: 'Kendall, FL', trade: 'Landscaping or lawn care' },
  lawn2: { id: 'made-up-lawn2-1', business: 'Green Acre Lawn Care', city: 'Homestead, FL', trade: 'Landscaping or lawn care' },
  gloss: { id: 'made-up-gloss-1', business: 'Gloss Bros Detailing', city: 'Doral, FL', trade: 'Auto detailing', about: 'Two brothers. We come to your house or office.', file: 'gloss.png', photos: ['detail-4', 'detail-5', 'detail-21'] },
  sofas: { id: 'made-up-sofas-1', business: 'Sofa Runners', city: 'Kendall, FL', trade: 'Something else', tradeOther: 'Furniture pickup' },
  tires: { id: 'made-up-tires-1', business: 'Llantas El Rey', city: 'Hialeah, FL', trade: 'Something else', tradeOther: 'Tire shop' },
};
// Trades that are on none of our lists, to see which pages the AI gives them (/test/pages).
export const ODD_TRADES = ['Furniture pickup', 'Sofa pickup and delivery', 'Junk hauling', 'Local movers', 'Courier', 'Mobile notary', 'Dog walker', 'Piano tuner', 'Locksmith', 'Towing', 'Mobile mechanic', 'House cleaning', 'Carpet cleaning', 'Window cleaning', 'Gutter cleaning', 'Handyman', 'House painter', 'Fence installer', 'Appliance repair', 'Garage door repair', 'Pool cleaning', 'Lawn mowing', 'Tree removal', 'Exterminator', 'Mobile dog groomer', 'Private chef', 'Bounce house rentals', 'Home health aide', 'Knife sharpening', 'Mobile IV therapy', 'Dumpster rental', 'Solar installer', 'Christmas light installer', 'Personal trainer', 'Tire shop', 'JR Enterprises'];
