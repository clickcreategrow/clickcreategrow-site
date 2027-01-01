// Which pages make sense for which kind of business. Jordan's rule: a restaurant never gets Services or Service area, and it must work without mistakes.
// Three layers: 1) a checked set of pages per kind (here, and PAGES in trades.js), 2) the AI may change one when the owner's words point elsewhere,
// 3) fitPages() below looks at every answer and replaces whatever cannot belong, so a wrong page never reaches a customer. Pages an owner picked are never touched.
const V = 'visit', G = 'go', VISIT = 'Location & hours';
// [what they typed, the three pages, how they meet people, serves food]. The first match wins, so the more exact ones come first.
const KINDS = [
  [/(car|auto|truck) ?(detail|clean)|detailing|car ?wash.*(mobile|to you)|mobile car ?wash/i, ['Packages', 'Gallery', 'Booking'], ''], [/furniture (pick|deliver|mov)|(couch|sofa) (pick|deliver)/i, ['What we take', 'How it works', 'Get a quote'], G],
  [/\btire|llanta|gomer/i, ['Tires & services', 'Get a quote', VISIT], V], [/\btow(ing|s)?\b|roadside|\bgrua/i, ['Services', 'Service area', 'Contact'], G], [/car ?wash/i, ['Packages', 'Gallery', VISIT], V],
  [/food truck|taco truck|ice cream truck/i, ['Menu', 'Find the truck', 'Catering'], '', 1], [/\bcater(er|ing)/i, ['Menus', 'Events', 'Get a quote'], G, 1], [/(personal|private) chef/i, ['Menus', 'How it works', 'Contact'], G, 1],
  [/tattoo|pierc/i, ['Our work', 'Artists', 'Booking'], V], [/(nail|hair|beauty) ?(salon|studio|bar|shop)?\b|salon|braid|lash|brow|makeup/i, ['Services & prices', 'Gallery', 'Booking'], ''],
  [/\bpoke\b|\brestauran/i, ['Menu', 'Catering', VISIT], V, 1], [/\b(sports? )?(bar|pub|lounge|brewery|brewpub|taproom|winery|nightclub)\b/i, ['Drinks & food', 'Events', VISIT], V, 1],
  [/bak(ery|er)|panader|cake|cupcake|donut|pastr/i, ['Menu', 'Custom orders', VISIT], V, 1], [/pizz|burger|taco|taquer|sushi|bbq|barbecue|\bdiner\b|bistro|steak|seafood|wings|arepa|empanada|ramen|noodle|deli\b|sandwich|cafeter|cuban food|eatery|grill\b/i, ['Menu', 'Catering', VISIT], V, 1], [/coffee|\bcafe\b|juice|smoothie|ice cream|frozen yogurt|boba|bubble tea|tea house/i, ['Menu', 'About', VISIT], V, 1],
  [/barber/i, ['Services & prices', 'Gallery', 'Booking'], V], [/\b(day ?)?spa\b|massage|facial|med ?spa|botox/i, ['Treatments', 'About', 'Booking'], ''],
  [/laundromat|coin laundry/i, ['Services & prices', 'How it works', VISIT], V], [/dry clean/i, ['Services & prices', 'About', VISIT], V], [/\b(church|mosque|synagogue|temple|ministry|iglesia)\b/i, ['Service times', 'About', 'Visit us'], V], [/funeral|cremat/i, ['Services', 'Planning', 'Contact'], V], [/bail bond/i, ['How it works', 'Questions', 'Contact'], ''],
  [/hotel|motel|\binn\b|bed and breakfast/i, ['Rooms', 'About', VISIT], V], [/\brv park|campground/i, ['Sites', 'Rules', VISIT], V], [/pharmacy|farmacia/i, ['Services', 'About', VISIT], V], [/veterinar|animal hospital|\bvet\b/i, ['Services', 'New patients', VISIT], V], [/dentist|orthodont/i, ['Services', 'New patients', VISIT], V], [/pawn/i, ['What we buy', 'How it works', VISIT], V],
  [/dog walk|pet sit/i, ['Services', 'How it works', 'Contact'], G], [/dog train/i, ['Programs', 'How it works', 'Contact'], ''], [/kennel|dog boarding|doggy day/i, ['Services', 'Gallery', VISIT], V], [/bounce house|party rental|tent rental|photo booth/i, ['Rentals', 'How it works', 'Check a date'], G], [/wedding plan|event plan/i, ['Services', 'Gallery', 'Contact'], ''],
  [/yoga|pilates|martial|karate|jiu|boxing|dance (studio|school)|crossfit/i, ['Classes', 'Schedule', VISIT], V], [/locksmith|cerrajer/i, ['Services', 'Service area', 'Contact'], G], [/septic|plumb|plomer/i, ['Services', 'Service area', 'Contact'], G], [/handyman|appliance repair|garage door/i, ['Services', 'Service area', 'Get a quote'], G],
  [/electrician|electricista/i, ['Services', 'Service area', 'Contact'], G], [/\bhvac\b|air condition|\ba\/?c (repair|guy|service)/i, ['Services', 'Service area', 'Contact'], G], [/\bpool (service|clean|guy|repair|care|maint)|swimming pool/i, ['Services', 'Service area', 'Contact'], G], [/\bpest|extermin|termite/i, ['Services', 'Service area', 'Contact'], G],
  [/lawn (care|mow|service|guy)|landscap|yard ?work|jardiner/i, ['Services', 'Service area', 'Contact'], G], [/roof(er|ing)|deck build/i, ['Services', 'Our work', 'Get a quote'], G], [/(house|home|office|maid|commercial|airbnb) ?clean|cleaning (lady|service|company)|maid|janitor/i, ['Services', 'What is included', 'Get a quote'], G], [/\bmovers?\b|moving (company|service)|junk (removal|haul)|\bhauling/i, ['What we take', 'How it works', 'Get a quote'], G],
  [/mechanic|auto (repair|body)|body shop|brake shop|transmission/i, ['Services', 'About', VISIT], V], [/florist|flower shop/i, ['Flowers', 'Weddings', VISIT], V], [/\brealtor|real estate agent/i, ['Buying', 'Selling', 'Contact'], ''], [/photograph(er|y)/i, ['Our work', 'Packages', 'Booking'], ''], [/(dog|pet|cat) groom/i, ['Services', 'Gallery', 'Booking'], ''], [/\bgym\b/i, ['Classes', 'Membership', VISIT], V], [/(phone|computer|laptop) repair/i, ['Repairs', 'How it works', VISIT], V], [/day ?care|preschool/i, ['Programs', 'About', VISIT], V], [/tutor/i, ['Subjects', 'About', 'Contact'], ''], [/\bdj\b/i, ['Services', 'Gallery', 'Booking'], ''],
  [/\b(law ?firm|lawyer|attorney|abogad)/i, ['Practice areas', 'About', 'Contact'], ''], [/notar/i, ['Services', 'How it works', 'Contact'], ''], [/\btax(es)?\b|bookkeep|account(ant|ing)/i, ['Services', 'What to bring', 'Contact'], ''], [/insurance/i, ['Coverage', 'About', 'Get a quote'], ''],
  [/\bpaint(er|ing)\b(?!.*(class|lesson|art))|flooring|\btile|drywall|cabinet|fenc(e|ing)|concrete|window install|remodel|weld/i, ['Services', 'Our work', 'Get a quote'], G],
];
// "Pickup and delivery" is one business; only a second trade makes it two.
const TWO_ALL = /\b(?:and|y|plus|with)\b|[,/+&]/i, SAME = /^((free|fast|same day) )?(deliver(y|ies)|pick ?ups?|install(ation|ations|s)?|repairs?|service|services|sales|maintenance|more|refinishing|hauling)$/i;
// A word that turns the kind around, such as a mobile dentist or a tattoo removal place: the AI reads those, and the check still applies.
const TWIST = /mobile|movil|from home|a domicilio|come to you|suppl(y|ier|ies)|wholesale|school|brand|broker|referral|(?<!junk |snow |trash )removal|equipment|\bstore\b(?<!tire store)|face paint|body paint|funeral flower|adult day|\bfor (dogs|cats|boats|pools)|center$|cleaner$(?<!dry cleaner)|warehouse|manufactur|factory|distribut|museum|software/i;
export const kindOf = text => { const x = String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); const parts = x.split(TWO_ALL).filter(p => p?.trim() && !SAME.test(p.trim())); const k = parts.length < 2 && (!TWIST.test(x) || /detail|car ?wash/i.test(x)) && KINDS.find(([re]) => re.test(x)); return k ? { pages: k[1], where: k[2], food: !!k[3] } : null; };

const ACT = /^(contact|get a quote|check a date|book\b|book |booking|ask |schedule a|reserv)/i, PLACE = /^(visit|locat|find |direction|hours|parking|where we are|plan (a|your) visit)/i, AREA = /\barea\b|where we (go|work|deliver)|towns|coverage map|neighborhoods we/i;
// Two names for one page: only the first stays.
const SENSE = [['act', ACT], ['place', PLACE], ['area', AREA], ['pics', /gallery|our work|portfolio|projects|photos/i], ['list', /^(our )?services( & prices)?$|^what we (do|offer)$/i], ['who', /^(about|our story|who we are|our team|meet the team)/i], ['cost', /^(prices|pricing|rates|price list|fees)$/i], ['menu', /^(our |the |full )?menus?$/i]], sense = n => SENSE.find(([, re]) => re.test(n))?.[0] || n.toLowerCase();
const NEVER = /^(home|shop|store|online store|cart|checkout|log ?in|sign ?(in|up)|my account|account|portal|pay( online| bill)?|payments?|blog|news|reviews?|testimonials?|careers|jobs)$/i;
const COMMON = ['about', 'gallery', 'our work', 'questions', 'prices', 'how it works', 'contact', 'get a quote', 'booking', 'location & hours', 'visit us', 'service area', 'events'];
const words = s => (String(s || '').toLowerCase().match(/[\p{L}]{4,}/gu) || []).map(w => w.replace(/(ies|es|s)$/, ''));

// pages: what the AI chose. usual: the checked set for this kind, or null. where: 'visit', 'go' or ''. known: we have a set for exactly this trade.
export function fitPages(pages, { usual, where, food, said = '' }) {
  const has = re => usual?.some(n => re.test(n)), own = new Set(words(said));
  const ok = n => !NEVER.test(n)
    && !(AREA.test(n) && !(where === 'go' || has(AREA))) && !(AREA.test(n) && (food || where === 'visit'))
    && !(PLACE.test(n) && where === 'go' && !has(PLACE))
    && !(food && /^(our )?services|^get a quote$|^how it works$/i.test(n) && !usual?.includes(n))
    && !(usual && !food && /\bmenus?\b/i.test(n))
    && !(usual && !usual.includes(n) && !ACT.test(n) && !COMMON.includes(n.toLowerCase()) && !words(n).some(w => own.has(w)));
  const out = [], add = p => { if (out.length < 3 && ok(p.name) && !out.some(q => sense(q.name) === sense(p.name))) out.push(p); }, by = name => ({ name, line: '' });
  const spare = [...(usual || []), ...(food ? ['Menu', 'About', 'Location & hours'] : where === 'visit' ? ['Services', 'About', 'Location & hours'] : where === 'go' ? ['Services', 'How it works', 'Contact'] : ['Services', 'About', 'Contact']), 'Gallery', 'Questions'].map(by);
  if (food && !pages.some(p => /menu|food|drink/i.test(p.name))) add(spare.find(p => /menu|food|drink/i.test(p.name)) || by('Menu'));
  pages.forEach(add); spare.forEach(add);
  // Somewhere to act: a way to reach them or to walk in.
  if (!out.some(p => ['act', 'place'].includes(sense(p.name)))) out[2] = spare.find(p => ['act', 'place'].includes(sense(p.name)) && ok(p.name));
  return out;
}
