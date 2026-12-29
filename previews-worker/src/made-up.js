// Made-up businesses for checking the real AI by hand (see startMadeUp in index.js). Change an id to allow one more build of it.
const none = { choice: 'Pick for me', text: '' };
export const MADE_UP = {
  cars: { id: 'made-up-cars-1', business: 'Car Clean ASAP', city: 'Miami, FL', trade: 'Something else', tradeOther: 'car cleaning', about: 'We come to homes and offices. Inside and outside cleaning.', colors: none },
  yard: { id: 'made-up-yard-1', business: 'Cherry Lawn & Garden', city: 'Kendall, FL', trade: 'Landscaping or lawn care', about: 'Weekly mowing, hedges and new plants. My brother and I do the work.', colors: { choice: 'Match my logo', text: '' }, file: 'cherry.png' },
  barber: { id: 'made-up-barber-1', business: 'Ironwood Barbers', city: 'Hialeah, FL', trade: 'Barber shop', about: 'Walk-ins welcome. We speak Spanish.', colors: { choice: 'Match my logo', text: '' }, file: 'ironwood.png' },
  piano: { id: 'made-up-piano-1', business: 'Gulfside Piano Tuning', city: 'Naples, FL', trade: 'Something else', tradeOther: 'piano tuning', about: 'I tune and repair pianos at people\'s homes, schools and churches.', colors: { choice: 'I have colors in mind', text: 'navy and gold' } },
};
