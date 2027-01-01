// Automatic checks on AI-written copy. Anything that sounds like a fact must come from the owner.
const CLAIMS = [
  /\b(licen[sc]ed|insured|bonded|certified|accredited|registered|board[- ]certified)\b/i,
  /\b(award|awards|award-winning|voted|top[- ]rated|five[- ]star|5[- ]star|#\s?1|number one|best in|the best|leading|premier|most trusted)\b/i,
  /\b(guarantee[ds]?|warranty|warranties|money[- ]back|risk[- ]free|satisfaction)\b/i,
  /(?<!\b(?:are|is|feel|be|you're|time) )\bfree\b|\b(no charge|discounts?|lowest|cheapest|affordable|financing|insurance)\b/i,
  /\b(24\/7|24[- ]hours?|around the clock|same[- ]day|next[- ]day|emergency|open (late|daily|early|weekends)|walk-?ins?|within (an|the) hour)\b/i,
  /\b(family[- ](owned|run)|locally[- ]owned|veteran[- ]owned|woman[- ]owned|second[- ]generation|generations?)\b/i,
  /\b(since|years? of|years|decades?|established|founded|experienced?|expert|experts|veteran)\b/i,
  /\b(our (customers|clients|patients|guests) (say|love|trust)|testimonials?|reviews? (say|from)|trusted by|hundreds|thousands|dozens)\b/i,
  /\b(organic|non[- ]toxic|eco[- ]friendly|locally sourced|farm[- ]to[- ]table|gluten[- ]free|vegan|halal|kosher|homemade|handmade|made from scratch|secret recipe|imported|authentic|traditional)\b/i,
  /\b(wood[- ]fired|coal[- ]fired|state[- ]of[- ]the[- ]art|patented|exclusive|delivery|delivers?|catering|online ordering|parking)\b/i,
];
const SLOP = /\b(elevate|elevating|unlock|unleash|seamless(ly)?|effortless(ly)?|bespoke|curated|nestled|vibrant|passionate|cutting[- ]edge|world[- ]class|next[- ]level|game[- ]chang\w*|tapestry|testament|look no further|one[- ]stop|whether you're|in today's|say goodbye|ready to|experience the|where \w+ meets|more than just|not just|isn't just|we've got you covered|peace of mind|top[- ]notch|high[- ]quality|exceptional|unparalleled|transform\w*|journey|craft(ed|ing)? with care)\b/i;
const PENDING = /\b(deserves? to be told|this page is the place|until then|coming soon|check back|(will|can) be added (here|soon|later)|still being written|more (details|photos|information) (soon|later|to come)|to be announced)\b/i; // a page never talks about what is not on it yet
const NUM = /\d+|\b(two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand|million)\b/gi;

const norm = s => String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[-\s]+/g, ' ');
// Everything the owner told us, in one string. Claims are allowed only when they appear here.
export const knownText = (brief, site) => norm([brief.business, brief.city, brief.trade, brief.about, brief.pages.join(' '), ...brief.media.map(m => m.note), site?.text, site?.title, site?.desc].join(' | '));

export function problems(text, known) {
  const out = [];
  for (const re of CLAIMS) {
    const m = new RegExp(re, 'gi'); let x;
    while ((x = m.exec(text))) if (!known.includes(norm(x[0]))) out.push(`"${x[0]}" is a claim the owner never made`);
  }
  for (const m of text.matchAll(NUM)) if (!new RegExp(/\d/.test(m[0]) ? `(?<!\\d)${m[0]}(?!\\d)` : `\\b${m[0]}\\b`, 'i').test(known)) out.push(`the number "${m[0]}" did not come from the owner`);
  const s = SLOP.exec(text); if (s && !known.includes(norm(s[0]))) out.push(`"${s[0]}" sounds like a template`);
  const w = PENDING.exec(text); if (w && !known.includes(norm(w[0]))) out.push(`"${w[0]}" tells visitors something is missing`);
  if (/https?:|www\.|@|\$/.test(text)) out.push('links, emails and prices are not allowed');
  return [...new Set(out)];
}
// House style that code can fix without asking the AI again.
export const tidy = (s, max) => {
  let t = String(s ?? '').replace(/[<>*_#`{}]/g, '').replace(/\s*[—–]\s*/g, ', ').replace(/!+/g, '.').replace(/\s+/g, ' ').trim();
  if (max && t.length > max) { t = t.slice(0, max + 1); const dot = t.lastIndexOf('. '); t = dot > max * 0.5 ? t.slice(0, dot + 1) : t.slice(0, t.lastIndexOf(' ')).replace(/[,;:\s]+$/, ''); }
  return t;
};
