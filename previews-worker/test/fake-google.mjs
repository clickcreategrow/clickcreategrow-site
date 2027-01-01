// A stand-in for Google Places so the live-info screens can be tested without a key. Made-up business and people.
import http from 'node:http';
const pics = ['plumb-6', 'plumb-1', 'plumb-7', 'plumb-5'], by = i => ({ displayName: i < 3 ? 'Marlin Plumbing' : 'A Customer', uri: 'https://maps.google.com/x', photoUri: '' });
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), out = (o, c = 200) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); };
  if (!q.headers['x-goog-api-key']) return out({ error: 'key' }, 403);
  if (u.pathname.endsWith(':autocomplete')) return out({ suggestions: [{ placePrediction: { placeId: 'FAKE_place_0001', types: ['plumber'], structuredFormat: { mainText: { text: 'Marlin Plumbing' }, secondaryText: { text: 'Hialeah, FL, USA' } } } }] });
  const m = /photos\/(\d)\/media/.exec(u.pathname);
  if (m) return out({ photoUri: `https://lh3.googleusercontent.com/fake/${pics[m[1]]}.webp` });
  if (!q.headers['x-goog-fieldmask']) return out({ error: 'mask' }, 400);
  out({ displayName: { text: 'Marlin Plumbing' }, formattedAddress: '100 Sample St, Hialeah, FL 33010', nationalPhoneNumber: '(305) 555-0142', rating: 4.6, userRatingCount: 38, googleMapsUri: 'https://maps.google.com/?cid=1',
    regularOpeningHours: { weekdayDescriptions: ['Monday: 8:00 AM – 5:00 PM', 'Tuesday: 8:00 AM – 5:00 PM', 'Wednesday: 8:00 AM – 5:00 PM', 'Thursday: 8:00 AM – 5:00 PM', 'Friday: 8:00 AM – 5:00 PM', 'Saturday: Closed', 'Sunday: Closed'] },
    photos: pics.map((_, i) => ({ name: `places/FAKE_place_0001/photos/${i}`, widthPx: 1600, heightPx: 1067, authorAttributions: [by(i)], googleMapsUri: 'https://maps.google.com/p' })),
    reviews: ['Sample review text used only for testing this layout.', 'Another sample review. It is a little longer so we can see how the text wraps when someone writes more than a line or two about their visit.', 'Third sample.'].map((t, i) => ({ rating: 5 - i, relativePublishTimeDescription: `${i + 2} weeks ago`, text: { text: t }, googleMapsUri: 'https://maps.google.com/r', authorAttribution: { displayName: `Test Person ${i + 1}`, uri: 'https://maps.google.com/u' } })) });
}).listen(8799, () => console.log('fake Google on 8799'));
