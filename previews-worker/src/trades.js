import { fitPages, kindOf } from './kinds.js';
// What each trade starts from: stock photos and wording used before the AI answers (layouts and colors are in guides.js),
// plus services that trade usually offers. Everything here is a starting guess the owner can change.
// photos: the first two open the page, the rest are for services and other sections. pics: the photo for each usual service, where one fits.
// where: 'go' when they come to the customer, 'visit' when customers come in.
const T = (photos, cta, items, pics = [], where = '') => ({ photos, cta, items, pics, where });
export const TRADES = {
  'Restaurant or food': T(['food-3', 'food-5', 'food-2', 'food-9', 'cafe-10', 'food-4', 'food-7', 'food-8', 'food-1'], 'Call to order', ['Starters', 'Mains', 'Sides', 'Desserts', 'Drinks'], ['food-9', 'food-2', '', 'cafe-10', ''], 'visit'),
  'Food truck': T(['truck-4', 'truck-1', 'truck-5', 'food-9', 'food-10', 'event-4', 'food-3', 'food-7'], 'Call to order', ['Tacos and handhelds', 'Plates', 'Sides', 'Drinks', 'Private events'], ['truck-5', 'food-9', '', '', 'event-4'], ''),
  'Bakery or cafe': T(['cafe-6', 'cafe-5', 'cafe-1', 'cafe-10', 'cafe-8', 'cafe-12', 'cafe-9', 'cafe-11', 'cafe-2', 'cafe-4', 'cafe-7'], 'Call to order', ['Bread', 'Pastries', 'Cakes', 'Coffee', 'Custom orders'], ['cafe-1', 'cafe-10', 'cafe-8', 'cafe-12', 'cafe-9'], 'visit'),
  'Barber shop': T(['barber-3', 'barber-2', 'barber-8', 'barber-5', 'barber-7', 'barber-1', 'barber-9', 'barber-4'], 'Book a chair', ['Haircuts', 'Fades', 'Beard trims', 'Hot towel shaves', 'Kids cuts'], ['barber-8', 'barber-5', 'barber-7', 'barber-1', ''], 'visit'),
  'Hair or nail salon': T(['hair-3', 'hair-8', 'hair-2', 'hair-6', 'hair-7', 'hair-10', 'hair-9', 'hair-11', 'hair-1', 'hair-4'], 'Book a visit', ['Cuts and styling', 'Color', 'Blowouts', 'Treatments', 'Nails'], ['hair-2', '', '', 'hair-6', 'hair-10'], 'visit'),
  'Beauty or spa': T(['spa-3', 'spa-2', 'spa-10', 'spa-6', 'spa-7', 'spa-9', 'spa-11', 'spa-1', 'spa-4'], 'Book a visit', ['Facials', 'Massage', 'Body treatments', 'Waxing', 'Brows and lashes'], ['spa-10', 'spa-6', 'spa-7', '', ''], 'visit'),
  'Contractor or remodeling': T(['build-8', 'build-13', 'build-9', 'plumb-10', 'build-7', 'build-14', 'build-16', 'build-12', 'build-10', 'build-11', 'build-15', 'build-17', 'build-18', 'plumb-14', 'build-6', 'build-5'], 'Get a quote', ['Kitchens', 'Bathrooms', 'Flooring', 'Additions', 'Repairs'], ['build-9', 'plumb-10', 'build-7', 'build-14', 'build-16'], 'go'),
  Roofing: T(['roof-3', 'roof-5', 'roof-1', 'roof-7', 'roof-2', 'roof-4', 'build-14', 'estate-7'], 'Get a quote', ['Roof repair', 'Roof replacement', 'Shingle roofs', 'Metal roofs', 'Inspections'], ['roof-1', '', '', '', ''], 'go'),
  Plumbing: T(['plumb-21', 'plumb-22', 'plumb-23', 'plumb-6', 'plumb-1', 'plumb-12', 'plumb-9', 'plumb-2', 'plumb-13', 'plumb-11', 'plumb-5', 'plumb-7', 'plumb-14'], 'Call now', ['Leak repair', 'Drain cleaning', 'Water heaters', 'Faucets and fixtures', 'Toilet repair'], ['plumb-23', 'plumb-9', '', 'plumb-2', ''], 'go'),
  'AC and HVAC': T(['hvac-21', 'hvac-22', 'hvac-24', 'hvac-1', 'estate-4', 'build-17', 'estate-6', 'roof-5', 'build-6', 'estate-8', 'roof-2'], 'Call now', ['AC repair', 'AC installation', 'Tune-ups', 'Heating', 'Duct work'], ['hvac-22', 'hvac-24', '', 'hvac-1', ''], 'go'),
  Electrician: T(['elec-1', 'elec-2', 'elec-5', 'elec-6', 'build-9', 'roof-4', 'elec-4', 'estate-6'], 'Call now', ['Panel upgrades', 'Lighting', 'Outlets and switches', 'Ceiling fans', 'Wiring repairs'], ['', 'elec-5', '', '', 'elec-6'], 'go'),
  Cleaning: T(['clean-21', 'clean-22', 'clean-28', 'clean-23', 'clean-24', 'clean-26', 'clean-4', 'clean-27', 'clean-7', 'clean-25', 'clean-3', 'work-1', 'clean-1', 'build-7'], 'Get a quote', ['House cleaning', 'Deep cleaning', 'Move-out cleaning', 'Office cleaning', 'Windows'], ['clean-22', 'clean-26', 'build-7', 'work-1', 'clean-1'], 'go'),
  'Pressure washing': T(['wash-6', 'wash-2', 'wash-3', 'wash-4', 'roof-5', 'roof-2', 'roof-7', 'pool-5', 'build-18', 'roof-6', 'estate-7', 'pool-1'], 'Get a quote', ['Driveways', 'House washing', 'Roof washing', 'Patios and decks', 'Fences'], ['wash-3', 'roof-7', '', 'wash-2', ''], 'go'),
  'Landscaping or lawn care': T(['yard-1', 'yard-3', 'yard-8', 'yard-9', 'yard-2', 'yard-7', 'yard-4', 'roof-5'], 'Get a quote', ['Mowing', 'Hedge trimming', 'Planting', 'Mulch and beds', 'Yard cleanups'], ['yard-8', '', 'yard-9', 'yard-2', 'yard-7'], 'go'),
  'Pool service': T(['pool-4', 'pool-3', 'pool-11', 'pool-7', 'pool-8', 'pool-10', 'pool-9', 'pool-5', 'pool-1', 'pool-12', 'pool-2', 'pool-6'], 'Get a quote', ['Weekly cleaning', 'Water balancing', 'Filter cleaning', 'Pump repair', 'Green pool cleanup'], ['pool-11', 'pool-7', 'pool-8', '', ''], 'go'),
  'Pest control': T(['roof-2', 'build-6', 'yard-7', 'roof-7', 'clean-4', 'yard-1', 'estate-6', 'build-10'], 'Call now', ['Ants and roaches', 'Rodents', 'Mosquitoes', 'Termites', 'Inspections'], ['', '', '', '', ''], 'go'),
  'Moving or junk removal': T(['move-23', 'move-22', 'move-24', 'move-7', 'move-6', 'move-4', 'move-9', 'move-8', 'move-10', 'move-3', 'move-2', 'estate-5'], 'Get a quote', ['Local moves', 'Packing', 'Loading and unloading', 'Furniture pickup', 'Junk removal'], ['move-24', 'move-3', 'move-22', 'move-8', ''], 'go'),
  'Auto repair': T(['auto-2', 'auto-3', 'auto-5', 'auto-4', 'auto-1', 'auto-7', 'auto-6', 'plumb-13', 'detail-1'], 'Call the shop', ['Oil changes', 'Brakes', 'Engine diagnostics', 'Batteries', 'Suspension'], ['auto-5', '', 'auto-4', '', ''], 'visit'),
  'Auto detailing': T(['detail-25', 'detail-33', 'detail-31', 'detail-2', 'detail-26', 'detail-22', 'detail-32', 'detail-24', 'detail-29', 'detail-27', 'detail-34', 'detail-21', 'detail-30', 'detail-28', 'detail-4', 'detail-3', 'detail-6', 'detail-1'], 'Book a detail', ['Exterior wash', 'Interior detail', 'Wheels and tires', 'Seats and leather', 'Full detail', 'Wax and shine'], ['detail-26', 'detail-22', 'detail-24', 'detail-32', 'detail-34', 'detail-31'], ''),
  Dental: T(['dental-3', 'dental-2', 'dental-4', 'dental-5', 'dental-6', 'dental-7'], 'Book a visit', ['Cleanings', 'Checkups', 'Fillings', 'Whitening', 'Clear aligners'], ['', 'dental-4', '', '', 'dental-5'], 'visit'),
  'Health or wellness': T(['health-1', 'health-5', 'health-7', 'health-2', 'spa-2', 'health-3', 'health-8', 'spa-11'], 'Book a visit', ['Consultations', 'One-on-one sessions', 'Group sessions', 'Wellness plans', 'Follow-ups'], ['health-3', '', 'health-7', 'health-2', ''], 'visit'),
  'Fitness or gym': T(['gym-3', 'gym-1', 'gym-4', 'gym-5', 'health-5', 'gym-6', 'gym-2', 'health-7'], 'Come try it', ['Open gym', 'Personal training', 'Group classes', 'Strength', 'Conditioning'], ['gym-4', 'gym-5', 'health-5', '', 'gym-6'], 'visit'),
  'Real estate': T(['estate-3', 'estate-4', 'estate-1', 'estate-7', 'estate-5', 'estate-9', 'build-5', 'estate-10', 'estate-6', 'estate-8', 'estate-2'], 'Talk to us', ['Buying', 'Selling', 'Rentals', 'Home valuations', 'First-time buyers'], ['estate-1', 'estate-7', 'estate-5', '', ''], ''),
  'Retail shop': T(['shop-3', 'shop-1', 'shop-6', 'shop-9', 'shop-7', 'shop-8', 'shop-4', 'shop-2', 'shop-5'], 'Visit the shop', ['New arrivals', 'Clothing', 'Accessories', 'Gifts', 'Special orders'], ['shop-6', 'shop-9', 'shop-7', 'shop-8', ''], 'visit'),
  'Pet grooming': T(['pet-4', 'pet-2', 'pet-1', 'pet-9', 'pet-6', 'pet-8', 'pet-7', 'pet-3', 'pet-11', 'pet-10', 'pet-5', 'pet-12', 'pet-13'], 'Book a groom', ['Baths', 'Full grooms', 'Nail trims', 'De-shedding', 'Puppy grooms'], ['pet-1', 'pet-9', '', '', 'pet-6'], 'visit'),
  Tattoo: T(['tattoo-3', 'tattoo-5', 'tattoo-4', 'tattoo-1', 'tattoo-7', 'tattoo-2', 'tattoo-8', 'tattoo-6'], 'Ask for a date', ['Custom tattoos', 'Black and gray', 'Color work', 'Cover-ups', 'Touch-ups'], ['tattoo-7', 'tattoo-1', 'tattoo-4', '', 'tattoo-2'], 'visit'),
  Childcare: T(['kids-6', 'kids-2', 'kids-1', 'kids-7', 'kids-3', 'kids-4'], 'Plan a visit', ['Toddlers', 'Preschool', 'After school', 'Art and play', 'Summer days'], ['kids-3', 'kids-1', 'kids-2', 'kids-7', ''], 'visit'),
  Florist: T(['flower-4', 'flower-3', 'flower-1', 'flower-6', 'flower-7', 'flower-5', 'flower-2', 'flower-8'], 'Order flowers', ['Bouquets', 'Weddings', 'Events', 'Sympathy flowers', 'Weekly flowers'], ['flower-4', 'flower-1', '', '', 'flower-6'], 'visit'),
  'Office services': T(['office-2', 'office-4', 'office-6', 'office-3', 'office-1', 'office-7'], 'Set up a talk', ['Consultations', 'Paperwork', 'Planning', 'Appointments', 'Ongoing help'], ['office-2', 'office-3', 'office-6', '', ''], ''),
  'Phone repair': T(['phone-3', 'phone-6', 'phone-1', 'phone-7'], 'Ask about a repair', ['Screen repair', 'Battery replacement', 'Charging ports', 'Water damage', 'Tablets'], ['phone-3', '', 'phone-1', '', ''], 'visit'),
  Tutoring: T(['tutor-3', 'tutor-1', 'tutor-2', 'tutor-4', 'tutor-6'], 'Ask about a session', ['Reading', 'Math', 'Homework help', 'Test prep', 'Study skills'], ['tutor-3', '', 'tutor-2', 'tutor-4', ''], ''),
  Boats: T(['boat-1', 'boat-6', 'boat-3', 'boat-4', 'boat-2'], 'Get in touch', ['Hull cleaning', 'Interior cleaning', 'Wax and polish', 'Engine care', 'Dock visits'], ['boat-1', '', '', '', 'boat-6'], 'go'),
  Photography: T(['photo-5', 'photo-6', 'photo-4', 'event-4', 'photo-2', 'photo-1', 'event-5', 'estate-4'], 'Check a date', ['Weddings', 'Portraits', 'Families', 'Events', 'Products'], ['photo-4', '', '', 'event-4', ''], ''),
  'Events or DJ': T(['event-1', 'event-2', 'event-6', 'event-3', 'event-4', 'event-5'], 'Check a date', ['Weddings', 'Birthdays', 'Corporate events', 'Sound and lighting', 'MC'], ['event-5', 'event-6', '', 'event-3', ''], ''),
};
// Nothing here fits: no photos at all until the AI has looked through the whole library, because a wrong photo is worse than none.
const OTHER = T([], 'Get in touch', ['What we do', 'How we help', 'Custom jobs']);
// "Something else" is typed by hand, so look for a close match. The thing they work ON comes before the kind of work,
// so "car cleaning" is a car business and "carpet cleaning" is not.
const HINT = [[/\b(boats?|yachts?|marine)\b/i, 'Boats'], [/\b(cars?|autos?|vehicles?|trucks?|rvs?)\b.*\b(wash|clean|detail|wax|polish|tint|wrap)|\b(wash|clean|detail|wax|polish|tint|wrap)\w*\b.*\b(cars?|autos?|vehicles?)\b|\b(detailing|car ?wash)/i, 'Auto detailing'], [/\b(cars?\b|auto|mechanic|tires?\b|tow(ing)?\b|transmission)/i, 'Auto repair'],
  [/\b(phones?|cell|iphones?|computers?|laptops?)\b/i, 'Phone repair'], [/\b(dogs?\b|cats?\b|pets?\b|pupp|kennel)/i, 'Pet grooming'], [/\b(pool)/i, 'Pool service'], [/\b(pressure|power) ?wash/i, 'Pressure washing'], [/\bfood truck/i, 'Food truck'], [/\b(pizz|taco|bbq|grill|cater|food|restaurant|burger|sushi|chef)/i, 'Restaurant or food'], [/\b(bak(ery|er|ing)|cakes?|coffee|cafe|dessert|cookie)/i, 'Bakery or cafe'], [/\btattoo|pierc/i, 'Tattoo'], [/\b(flor(ist|al)|flowers?)/i, 'Florist'], [/\b(day ?care|child|nanny|babysit|preschool)/i, 'Childcare'], [/\b(tutor|lessons?|teach|test prep)/i, 'Tutoring'],
  [/\b(mov(ers?|ing)|haul|junk|furniture pick)/i, 'Moving or junk removal'], [/\b(plumb|drain|septic)/i, 'Plumbing'], [/\b(hvac|air condition|a\/?c\b)/i, 'AC and HVAC'], [/\b(electric)/i, 'Electrician'], [/\broof/i, 'Roofing'], [/\b(pest|termite|extermin)/i, 'Pest control'], [/\b(tree|lawn|garden|irrigat|landscap)/i, 'Landscaping or lawn care'], [/\b(paint|floor|tile|drywall|handyman|carpent|cabinet|fenc|concrete|windows? inst|garage|build|remodel|weld)/i, 'Contractor or remodeling'], [/\b(clean|maid|janitor|laundr)/i, 'Cleaning'],
  [/\b(barber)/i, 'Barber shop'], [/\b(hair|braid|locs?\b|nails?\b)/i, 'Hair or nail salon'], [/\b(lash|brow|makeup|skin|wax|facial|spa\b)/i, 'Beauty or spa'], [/\b(dent|orthodon)/i, 'Dental'], [/\b(yoga|(personal )?train(er|ing)|martial|boxing|pilates|gym|fitness)/i, 'Fitness or gym'], [/\b(therap|clinic|chiro|massage|doctor|rehab|wellness)/i, 'Health or wellness'], [/\b(part(y|ies)|event|dj\b)/i, 'Events or DJ'], [/\b(photo|video|film)/i, 'Photography'], [/\b(realt|property|mortgage|real estate)/i, 'Real estate'], [/\b(tax|account|bookkeep|notary|law(yer)?|attorney|legal|insurance|consult|immigration|agency)/i, 'Office services'], [/\b(shop|store|boutique|jewel)/i, 'Retail shop']];
// The trade whose design guide and photos fit, or '' when a typed trade matches nothing we know.
// How a trade reads on the page. The form's own labels cover more than one kind of business.
export const SAY = { 'Restaurant or food': 'Restaurant', 'Bakery or cafe': 'Bakery and cafe', 'Hair or nail salon': 'Salon', 'Beauty or spa': 'Spa', 'Contractor or remodeling': 'Remodeling', 'AC and HVAC': 'AC and heating', 'Landscaping or lawn care': 'Lawn care and landscaping', 'Moving or junk removal': 'Moving and junk removal', 'Health or wellness': 'Wellness', 'Fitness or gym': 'Gym', 'Events or DJ': 'Events' };
export const tradeKey = (trade, other) => TRADES[trade] ? trade : HINT.find(([re]) => re.test(other || ''))?.[1] || '';
export function tradeFor(trade, other) {
  if (TRADES[trade]) return TRADES[trade];
  const h = tradeKey(trade, other);
  // The wording guesses would be wrong for a typed-in trade; only borrow the look and photos.
  return h ? { ...TRADES[h], items: OTHER.items, pics: [], cta: 'Get in touch', where: '' } : OTHER;
}

// The four pages of a finished site: Home and the three that fit the trade. Companies that drive to the customer get the usual set,
// places people walk into get theirs. A trade typed by hand gets the three the AI picks. For the trades here it starts from this list and changes a page when their own words point elsewhere (spec.site).
const ANYONE = ['Services', 'About', 'Contact']; // when nobody can tell what kind of business it is
const GO = ['Services', 'Service area', 'Contact'];
// Going to the customer is not a reason for a Service area page: the home page already says where they work. It stays only where
// people look for a town first, like a plumber or a pool company. For the rest, a page about the job itself is worth more.
const PAGES = {
  Cleaning: ['Services', 'What is included', 'Get a quote'], 'Moving or junk removal': ['What we take', 'How it works', 'Get a quote'], Roofing: ['Services', 'Our work', 'Get a quote'],
  'Landscaping or lawn care': ['Services', 'Service area', 'Contact'], 'Pressure washing': ['What we wash', 'Our work', 'Get a quote'], Boats: ['Services', 'How it works', 'Get a quote'],
  'Restaurant or food': ['Menu', 'Catering', 'Location & hours'], 'Food truck': ['Menu', 'Find the truck', 'Catering'], 'Bakery or cafe': ['Menu', 'Custom orders', 'Location & hours'],
  'Barber shop': ['Services & prices', 'Gallery', 'Booking'], 'Hair or nail salon': ['Services & prices', 'Gallery', 'Booking'], 'Beauty or spa': ['Treatments', 'About', 'Booking'],
  'Contractor or remodeling': ['Services', 'Our work', 'Get a quote'], 'Auto repair': ['Services', 'About', 'Location & hours'], 'Auto detailing': ['Packages', 'Gallery', 'Booking'],
  Dental: ['Services', 'New patients', 'Location & hours'], 'Health or wellness': ['Services', 'About', 'Booking'], 'Fitness or gym': ['Classes', 'Membership', 'Location & hours'],
  'Real estate': ['Buying', 'Selling', 'Contact'], 'Retail shop': ['Products', 'About', 'Location & hours'], 'Pet grooming': ['Services', 'Gallery', 'Booking'],
  Tattoo: ['Our work', 'Artists', 'Booking'], Childcare: ['Programs', 'About', 'Location & hours'], Florist: ['Flowers', 'Weddings', 'Location & hours'],
  'Office services': ['Services', 'About', 'Contact'], 'Phone repair': ['Repairs', 'How it works', 'Location & hours'], Tutoring: ['Subjects', 'About', 'Contact'],
  Photography: ['Our work', 'Packages', 'Booking'], 'Events or DJ': ['Services', 'Gallery', 'Booking'],
};
export const PAGE_NAMES = [...new Set([...GO, ...Object.values(PAGES).flat()])];
const LINES = b => { const near = b.city ? ` around ${b.city.split(',')[0]}` : ''; return {
  Home: 'The page you are looking at, with your real photos and details.', Services: 'Everything you do, with more room for each service.', 'Service area': `The towns you cover${near}, so people know you come to them.`,
  Contact: 'Every way to reach you, and a form that lands in your email.', Menu: 'Your whole menu, easy to read on a phone.', About: 'Who you are and how you got started.', 'Visit us': 'Your address, hours, parking and a map.', 'Location & hours': 'Where you are, when you are open, and a map.', 'Services & prices': 'What you do and what it costs, with the prices you give us.', 'Tires & services': 'The tires you carry and the work you do.',
  'Drinks & food': 'What you pour and what you serve.', Menus: 'Sample menus people can choose from.', Schedule: 'What is on each day, and when.', Rentals: 'Everything you rent, with photos.', 'Check a date': 'A form where people ask if their day is open.', Rooms: 'Each room, with photos.', Sites: 'Your sites and what each one has.', Rules: 'What guests should know before they come.',
  'Service times': 'When you meet each week.', Planning: 'The choices a family has, one step at a time.', 'Practice areas': 'The kinds of cases you take.', Coverage: 'What you insure, one by one.', 'What to bring': 'The papers people need, so nobody comes twice.', 'What we buy': 'What you take, and what you do not.',
  'Find the truck': `Where you park${near} and when.`, Catering: 'How to have you at a party or an event.', 'Custom orders': 'How to order for a birthday or an event, and how far ahead.', Gallery: 'Your best work, in your own photos.', 'Our work': 'Your best work, in your own photos.',
  Booking: 'A form where people ask for a day and time.', Treatments: 'Each treatment and what to expect.', Packages: 'What comes with each package, side by side.', 'New patients': 'What to bring and what a first visit is like.',
  Classes: 'Every class and who it is for.', Membership: 'The ways to join and what each one includes.', Buying: 'How you help people find and buy a home.', Selling: 'How you help people sell their home.', Products: 'What you sell, with photos.',
  'What is included': 'What you clean in each room, so nobody has to ask.', 'Get a quote': 'A short form that lands in your email.', 'What we take': 'What you pick up, and what you do not.', 'What we wash': 'Driveways, roofs, walls and the rest, one by one.', 'How it works': 'What happens from the first call to the end.',
  Artists: 'Each artist, with their own style and work.', Programs: 'Each program, by age.', Flowers: 'Your arrangements, with photos.', Weddings: 'Wedding work and how to ask for a date.', Repairs: 'What you fix, one by one.', Subjects: 'What you teach and for which grades.' }; };
// What else they can pick from, for any trade. Prices and answers come from the owner once they sign up, so nothing here is made up.
const IDEAS = ['Services', 'About', 'Gallery', 'Booking', 'Contact', 'Prices', 'Questions', 'How it works', 'Events'];
const SAME = { Prices: /pric|rates|fees|cost/, Questions: /faq|question/, Gallery: /photo|portfolio|galler|our work|projects|before/, Events: /schedule|shows/ }; // two names for one page
const MORE_LINES = { FAQ: 'Answers to what people ask you most.', Pricing: 'What things cost, so people know before they call.', Prices: 'What things cost, so people know before they call.', Questions: 'Answers to what people ask you most.', Events: 'What is coming up, with dates.', 'How it works': 'What happens from the first call to the end.' };
export const PLAN_PAGES = 4, MAX_EXTRA = 6;
export const extraCount = tabs => Math.max(0, (tabs?.length || 0) - (PLAN_PAGES - 1));
export const pageIdeas = (b, spec, tabs) => { const on = new Set(sitePages(b, spec, tabs).map(p => p.name.toLowerCase())), at = b.where || { come_in: 'visit', we_go: 'go' }[spec?.site?.customers];
  return [...new Set([...sitePages(b, spec).slice(1).map(p => p.name), ...(spec?.site?.more || []), ...(b.menu ? ['Catering'] : []), ...IDEAS.filter(x => !(b.menu && /^(Services|Booking|How it works)$/.test(x)) && ![...on, ...(spec?.site?.more || []).map(m => m.toLowerCase())].some(o => SAME[x]?.test(o))), ...(at === 'visit' ? ['Location & hours'] : b.menu ? [] : ['Service area'])])].filter(x => !on.has(x.toLowerCase())).slice(0, 10); };
// One change to the pages they picked: swap one, add one, or take an added one off. Returns the new list, or a word for what is wrong.
export function changePages(b, spec, tabs, { op, i, name } = {}) {
  const now = sitePages(b, spec, tabs).slice(1), n = Number.isInteger(i) && i >= 0 && i < now.length ? i : -1;
  if (op === 'drop') return now.length > PLAN_PAGES - 1 && n >= 0 ? now.filter((_, k) => k !== n) : 'bad';
  const x = String(name ?? '').normalize('NFC').replace(/[^\p{L}\p{N} &'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 24).trim(); if (x.length < 2 || (op !== 'add' && (op !== 'swap' || n < 0))) return 'bad';
  if (/^home$/i.test(x) || now.some((p, k) => k !== (op === 'swap' ? n : -1) && p.name.toLowerCase() === x.toLowerCase())) return 'twice';
  if (op === 'add' && now.length >= PLAN_PAGES - 1 + MAX_EXTRA) return 'full';
  const page = { name: x[0].toUpperCase() + x.slice(1) }; return op === 'add' ? [...now, page] : now.map((p, k) => k === n ? page : p);
}
// The checked set for this kind of business, or null when what they typed is not one we know.
export const usualPages = b => b.typed ? kindOf(b.trade)?.pages || null : PAGES[b.tradeKey] || GO;
// Every answer from the AI goes through here before anyone sees it.
export const goodPages = (b, pages, customers) => { const k = b.typed ? kindOf(b.trade) : null, food = b.menu || !!k?.food || /^(Food truck)$/.test(b.tradeKey);
  return fitPages(pages, { usual: usualPages(b), food, where: b.typed ? k?.where || { come_in: 'visit', we_go: 'go' }[customers] || '' : b.where, said: `${b.business} ${b.about} ${b.typed ? b.trade : ''}` }); };
// [{ name, line }], Home first. tabs: the ones the owner picked, if they changed any.
export function sitePages(b, spec, tabs) {
  const lines = { ...MORE_LINES, ...LINES(b) }, own = tabs?.length ? tabs.map(t => ({ name: t.name, line: spec?.site?.pages?.find(p => p.name === t.name)?.line || '' })) : spec?.site?.pages?.length === 3 ? spec.site.pages : (usualPages(b) || ANYONE).map(name => ({ name, line: '' }));
  return [{ name: 'Home', line: '' }, ...own].map(p => ({ name: p.name, line: p.line || lines[p.name] || `Everything about ${p.name.toLowerCase()}, in one place.` }));
}
// What the list of services is called on their page. Not every trade has "services".
export const listName = b => b.menu ? 'Menu' : (PAGES[b.typed ? '' : b.tradeKey] || []).find(p => /^(Treatments|Packages|Repairs|Programs|Classes|Products|Flowers|Subjects)$/.test(p)) || 'Services';
// Nobody needs three steps to walk into a restaurant or a shop.
export const walkIn = b => b.menu || b.tradeKey === 'Retail shop';

// Which of our page layouts a page name gets: the list, the form, the story, the photos, the address, the towns, or 'own' for one written for it.
export const pageKind = name => { const n = String(name).toLowerCase(); return /^(services|menu|menus|treatments|packages|repairs|programs|classes|products|flowers|subjects|drinks & food|rentals|prices|pricing|rates|what we (take|wash|clean|fix|do)|tires|(tires|services|treatments|classes|packages) (&|and) (services|prices|pricing))$/.test(n) ? 'list'
  : /^(contact( us)?|get a quote|free quote|booking|book\b.*|check a date|request .*)$/.test(n) ? 'reach' : /^about/.test(n) ? 'about' : /^(gallery|photos|our work|projects|portfolio|before (&|and) after)$/.test(n) ? 'gallery' : /visit us|location|^find (us|the truck)|where we are/.test(n) ? 'place' : /service area|where we work/.test(n) ? 'towns' : 'own'; };
// What is on a locked page, line by line, for the box that opens when they press it. Only things the page will really have.
export function pageParts(b, spec, name, tabs) {
  const n = name.toLowerCase(), items = spec?.services?.items || [], line = sitePages(b, spec, tabs).find(p => p.name === name)?.line || '';
  if (/^(services|menu|treatments|packages|repairs|programs|classes|products|flowers|subjects|drinks & food|menus|rentals|what we (take|wash|clean|fix)|tires|(tires|services) & (services|prices))$/.test(n)) return items.slice(0, 5).map(x => x.name + (x.points?.length ? `: ${x.points.slice(0, 3).map(p => /^.[a-z ]/.test(p) && !/^[a-z]/.test(p) ? p[0].toLowerCase() + p.slice(1) : p).join(', ')}` : ''));
  if (/service area|where we/.test(n)) return [...(b.near?.close?.length ? [`Your towns by name, such as ${[b.near.city, ...b.near.close.slice(0, 2)].join(', ')}`] : ['Your towns by name']), 'A map of where you work', 'A button to ask if you come to them'];
  if (/^(contact|get a quote|booking|book |check a date)/.test(n)) return [/book|date/.test(n) ? 'A form to ask for a day and time' : 'A form that lands in your email', ...(b.phone ? ['Your phone number, one tap to call'] : []), 'Your hours'];
  if (/visit us|location|find/.test(n)) return ['Your address and a map', 'Your hours', 'Parking and how to get there'];
  if (/^(gallery|our work|projects|portfolio)/.test(n)) return ['Your own photos, as many as you like', 'A short line under each one'];
  if (/^about/.test(n)) return ['Your story, in your words', 'A photo of you or your team'];
  if (/^catering/.test(n)) return ['The dishes you cater', 'How many people you can feed', 'A form to ask about a date'];
  if (/^(custom orders)/.test(n)) return ['What people can order', 'How far ahead to order', 'A form to tell you what they want'];
  if (/^(prices|pricing)/.test(n)) return ['Your prices, the way you give them to us', 'What each price includes'];
  if (/^(questions|faq)/.test(n)) return (spec?.tips?.items || []).slice(0, 4).map(x => x.q);
  if (/^(events|schedule)/.test(n)) return ['Dates and times', 'What each one is', 'How to join or ask'];
  if (/^how it works/.test(n)) return (spec?.steps?.items || []).map(x => x.name);
  return [line];
}
