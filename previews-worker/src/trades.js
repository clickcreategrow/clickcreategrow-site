// What each trade starts from: the design, colors, stock photos and wording used before the AI answers,
// plus services that trade usually offers. Everything here is a starting guess the owner can change.
const T = (design, colors, photos, cta, items) => ({ design, colors, photos, cta, items });
export const TRADES = {
  'Restaurant or food': T('corner', ['#b3341f', '#f3c14b'], ['food-3', 'food-5', 'food-2', 'food-8', 'food-7', 'food-1'], 'Call to order', ['Starters', 'Mains', 'Sides', 'Desserts', 'Drinks']),
  'Food truck': T('corner', ['#1f7a6d', '#f7b733'], ['truck-4', 'truck-1', 'truck-5', 'food-7', 'food-3'], 'Call to order', ['Tacos and handhelds', 'Plates', 'Sides', 'Drinks', 'Private events']),
  'Bakery or cafe': T('corner', ['#7a3e22', '#f1c7b8'], ['cafe-6', 'cafe-5', 'cafe-2', 'cafe-1', 'cafe-4', 'cafe-7'], 'Call to order', ['Bread', 'Pastries', 'Cakes', 'Coffee', 'Custom orders']),
  'Barber shop': T('studio', ['#c98a3b', '#2b2420', true], ['barber-3', 'barber-2', 'barber-7', 'barber-5', 'barber-1', 'barber-4'], 'Book a chair', ['Haircuts', 'Fades', 'Beard trims', 'Hot towel shaves', 'Kids cuts']),
  'Hair or nail salon': T('linen', ['#8c3f5b', '#f0d5cf'], ['hair-3', 'hair-2', 'hair-1', 'hair-4', 'hair-6'], 'Book a visit', ['Cuts and styling', 'Color', 'Blowouts', 'Treatments', 'Nails']),
  'Beauty or spa': T('linen', ['#55705f', '#e6ddcf'], ['spa-3', 'spa-2', 'spa-1', 'spa-6', 'spa-4'], 'Book a visit', ['Facials', 'Massage', 'Body treatments', 'Waxing', 'Brows and lashes']),
  'Contractor or remodeling': T('crew', ['#d9601a', '#20303f'], ['build-8', 'build-6', 'build-4', 'build-5', 'build-7', 'build-2'], 'Get a quote', ['Kitchens', 'Bathrooms', 'Flooring', 'Additions', 'Repairs']),
  Roofing: T('crew', ['#a3271f', '#28323c'], ['roof-3', 'roof-5', 'roof-1', 'roof-2', 'roof-7', 'roof-4'], 'Get a quote', ['Roof repair', 'Roof replacement', 'Shingle roofs', 'Metal roofs', 'Inspections']),
  Plumbing: T('crew', ['#0d5c9e', '#f2b01e'], ['plumb-7', 'plumb-1', 'plumb-6', 'plumb-2', 'plumb-5'], 'Call now', ['Leak repair', 'Drain cleaning', 'Water heaters', 'Faucets and fixtures', 'Toilet repair']),
  'AC and HVAC': T('crew', ['#0b6fa4', '#ef7d2d'], ['roof-6', 'estate-4', 'build-6', 'roof-5', 'roof-2'], 'Call now', ['AC repair', 'AC installation', 'Tune-ups', 'Heating', 'Duct work']),
  Electrician: T('crew', ['#f0b51c', '#1e2a38'], ['elec-1', 'elec-5', 'elec-2', 'build-6', 'roof-4'], 'Call now', ['Panel upgrades', 'Lighting', 'Outlets and switches', 'Ceiling fans', 'Wiring repairs']),
  Cleaning: T('sunny', ['#0f8a8a', '#ffd35c'], ['clean-4', 'clean-1', 'clean-3', 'build-6', 'plumb-7'], 'Get a quote', ['House cleaning', 'Deep cleaning', 'Move-out cleaning', 'Office cleaning', 'Windows']),
  'Pressure washing': T('crew', ['#1467b8', '#f4c430'], ['roof-5', 'roof-2', 'pool-1', 'roof-7', 'roof-6'], 'Get a quote', ['Driveways', 'House washing', 'Roof washing', 'Patios and decks', 'Fences']),
  'Landscaping or lawn care': T('sunny', ['#2f6b36', '#e8d06a'], ['yard-1', 'yard-3', 'yard-4', 'yard-2', 'roof-5'], 'Get a quote', ['Mowing', 'Hedge trimming', 'Planting', 'Mulch and beds', 'Yard cleanups']),
  'Pool service': T('sunny', ['#0a7fa8', '#ffe08a'], ['pool-4', 'pool-3', 'pool-1', 'roof-6', 'pool-2'], 'Get a quote', ['Weekly cleaning', 'Water balancing', 'Filter cleaning', 'Pump repair', 'Green pool cleanup']),
  'Pest control': T('crew', ['#2d6a3e', '#e3a51a'], ['roof-2', 'yard-1', 'build-6', 'roof-7', 'clean-4'], 'Call now', ['Ants and roaches', 'Rodents', 'Mosquitoes', 'Termites', 'Inspections']),
  'Moving or junk removal': T('sunny', ['#d4501e', '#ffd9a0'], ['move-4', 'move-3', 'estate-5', 'build-7', 'move-2'], 'Get a quote', ['Local moves', 'Packing', 'Loading and unloading', 'Furniture pickup', 'Junk removal']),
  'Auto repair': T('crew', ['#c22a22', '#23282e'], ['auto-2', 'auto-3', 'auto-4', 'auto-1', 'auto-5'], 'Call the shop', ['Oil changes', 'Brakes', 'Engine diagnostics', 'Batteries', 'Suspension']),
  'Auto detailing': T('studio', ['#e23d28', '#24262b', true], ['detail-2', 'detail-6', 'detail-3', 'detail-1', 'detail-5', 'detail-4'], 'Book a detail', ['Exterior wash', 'Interior detail', 'Full detail', 'Paint correction', 'Ceramic coating']),
  Dental: T('linen', ['#1b6f86', '#dcebea'], ['dental-3', 'dental-2', 'dental-5', 'dental-4'], 'Book a visit', ['Cleanings', 'Checkups', 'Fillings', 'Whitening', 'Clear aligners']),
  'Health or wellness': T('linen', ['#4c6a8a', '#e9dfd2'], ['health-1', 'health-5', 'health-2', 'spa-2', 'spa-6'], 'Book a visit', ['Consultations', 'One-on-one sessions', 'Group sessions', 'Wellness plans', 'Follow-ups']),
  'Fitness or gym': T('studio', ['#d6e532', '#22262b', true], ['gym-3', 'gym-1', 'gym-5', 'gym-4', 'gym-2'], 'Come try it', ['Open gym', 'Personal training', 'Group classes', 'Strength', 'Conditioning']),
  'Real estate': T('frame', ['#1f3d36', '#c9a56a'], ['estate-3', 'estate-4', 'build-5', 'estate-5', 'roof-5', 'build-6'], 'Talk to us', ['Buying', 'Selling', 'Rentals', 'Home valuations', 'First-time buyers']),
  'Retail shop': T('frame', ['#a4402c', '#e9c9a5'], ['shop-3', 'shop-1', 'shop-4', 'shop-2', 'shop-5'], 'Visit the shop', ['New arrivals', 'Clothing', 'Accessories', 'Gifts', 'Special orders']),
  'Pet grooming': T('sunny', ['#3b5fb0', '#ffc94d'], ['pet-1', 'pet-4', 'pet-2', 'pet-6', 'pet-5', 'pet-3'], 'Book a groom', ['Baths', 'Full grooms', 'Nail trims', 'De-shedding', 'Puppy grooms']),
  Photography: T('frame', ['#22252a', '#c7b299'], ['photo-5', 'photo-6', 'photo-4', 'event-4', 'photo-2', 'photo-1'], 'Check a date', ['Weddings', 'Portraits', 'Families', 'Events', 'Products']),
  'Events or DJ': T('studio', ['#e0409b', '#242030', true], ['event-1', 'event-2', 'event-6', 'event-3', 'event-4', 'event-5'], 'Check a date', ['Weddings', 'Birthdays', 'Corporate events', 'Sound and lighting', 'MC']),
};
const OTHER = T('frame', ['#1f4e79', '#e7b04b'], ['work-2', 'work-3', 'work-1'], 'Get in touch', ['What we do', 'How we help', 'Custom jobs']);
// "Something else" is typed by hand, so look for a close match before using the plain default.
const HINT = [[/pizza|taco|bbq|grill|cater|food|kitchen|restaurant/i, 'Restaurant or food'], [/bak|cake|coffee|cafe/i, 'Bakery or cafe'], [/mov|haul|junk|furniture|deliver|pick ?up/i, 'Moving or junk removal'], [/clean|maid|laundr/i, 'Cleaning'], [/paint|floor|tile|drywall|handyman|carpent|cabinet|fence|concrete|window|garage|build/i, 'Contractor or remodeling'], [/tree|lawn|garden|irrigat/i, 'Landscaping or lawn care'], [/car|auto|mechanic|tire|tow/i, 'Auto repair'], [/lash|brow|makeup|skin|wax/i, 'Beauty or spa'], [/hair|braid|loc|nail/i, 'Hair or nail salon'], [/dog|cat|pet/i, 'Pet grooming'], [/yoga|train|coach|martial|box|pilates|dance/i, 'Fitness or gym'], [/therap|clinic|chiro|massage|doctor|rehab/i, 'Health or wellness'], [/party|event|music|rental/i, 'Events or DJ'], [/photo|video|film/i, 'Photography'], [/shop|store|boutique|jewel|flor/i, 'Retail shop'], [/realt|property|mortgage/i, 'Real estate']];
export function tradeFor(trade, other) {
  if (TRADES[trade]) return TRADES[trade];
  const h = HINT.find(([re]) => re.test(other || ''));
  // The wording guesses would be wrong for a typed-in trade; only borrow the look and photos.
  return h ? { ...TRADES[h[1]], items: OTHER.items, cta: 'Get in touch' } : OTHER;
}
