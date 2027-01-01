// Lettering sets. Every design has several, so the same layout doesn't always look like the same site.
// size: how much the headline font is scaled so it takes the same room as the design's first one (keeps every layout check valid).
const B = { // text fonts: files and their weights, plus a scale where the design expects a smaller face
  alegreya: ['Alegreya Sans', [['alegreya-sans-400', 400], ['alegreya-sans-700', '500 800']]], sofia: ['Sofia Sans', [['sofia-sans', '100 900']]], archivo: ['Archivo', [['archivo', '100 900', 'font-stretch:62% 125%;']]],
  mulish: ['Mulish', [['mulish', '200 900']]], familjen: ['Familjen Grotesk', [['familjen-grotesk', '400 700']]], onest: ['Onest', [['onest', '100 900']]], barlow: ['Barlow', [['barlow-400', 400], ['barlow-700', '500 800']]],
  work: ['Work Sans', [['work-sans', '100 900']]], karla: ['Karla', [['karla', '200 800']]], nunito: ['Nunito', [['nunito', '200 1000']]], rubik: ['Rubik', [['rubik', '300 900']]], chivo: ['Chivo', [['chivo', '100 900']]],
  franklin: ['Libre Franklin', [['libre-franklin', '100 900']]], albert: ['Albert Sans', [['albert-sans', '100 900']]],
};
const P = (name, file, weights, dw, body, size = 100, css = '', bodySize = 100) => ({ name, file, weights, dw, body, size, css, bodySize });
export const FONTS = {
  corner: { caprasimo: P('Caprasimo', 'caprasimo', 400, 400, 'alegreya'), young: P('Young Serif', 'young-serif', 400, 400, 'alegreya'), lilita: P('Lilita One', 'lilita-one', 400, 400, 'nunito', 112, '', 89), yeseva: P('Yeseva One', 'yeseva-one', 400, 400, 'karla', 100, '', 91) },
  crew: { sofia: P('Sofia Sans Extra Condensed', 'sofia-sans-extra-condensed', '100 900', 800, 'sofia'), anton: P('Anton', 'anton', 400, 400, 'work', 87, 'h1,h2,h1.h2{line-height:1.02}.hero h1{line-height:.98}h3{line-height:1.1}', 95), barlow: P('Barlow Condensed', 'barlow-condensed', 700, 700, 'barlow', 88), shoulders: P('Big Shoulders Display', 'big-shoulders', '100 900', 800, 'work', 94, '', 95) },
  studio: { archivo: P('Archivo', 'archivo', '100 900', 800, 'archivo'), unbounded: P('Unbounded', 'unbounded', '200 900', 700, 'archivo', 88), chivo: P('Chivo', 'chivo', '100 900', 900, 'chivo', 108, '', 97), oswald: P('Oswald', 'oswald', '200 700', 700, 'work', 112, 'h1,h2,h1.h2,.mark,.fname{text-transform:uppercase;letter-spacing:0}.hero h1{line-height:1.08}', 95), bowlby: P('Bowlby One', 'bowlby-one', 400, 400, 'archivo', 86) },
  linen: { tenor: P('Tenor Sans', 'tenor-sans', 400, 400, 'mulish'), marcellus: P('Marcellus', 'marcellus', 400, 400, 'mulish', 106), gilda: P('Gilda Display', 'gilda-display', 400, 400, 'karla', 107), belleza: P('Belleza', 'belleza', 400, 400, 'mulish', 118) },
  frame: { familjen: P('Familjen Grotesk', 'familjen-grotesk', '400 700', 600, 'familjen'), franklin: P('Libre Franklin', 'libre-franklin', '100 900', 700, 'franklin', 91, '', 93), caslon: P('Libre Caslon Text', 'libre-caslon', '400 700', 500, 'franklin', 90, '', 93), albert: P('Albert Sans', 'albert-sans', '100 900', 700, 'albert', 94, '', 95) },
  sunny: { gabarito: P('Gabarito', 'gabarito', '400 900', 700, 'onest'), rubik: P('Rubik', 'rubik', '300 900', 700, 'rubik', 89, '', 97), fredoka: P('Fredoka', 'fredoka', '300 700', 600, 'nunito', 98), nunito: P('Nunito', 'nunito', '200 1000', 900, 'nunito', 91) },
};
export const DESIGN_IDS = Object.keys(FONTS);
export const fontOf = l => { const set = FONTS[l.type || l.design] || FONTS.sunny; return set[l.font] || Object.values(set)[0]; };
const face = (family, file, weight, size, more = '') => `@font-face{font-family:"${family}";src:url(/_a/fonts/${file}.woff2) format("woff2");font-weight:${weight};font-display:swap;${size === 100 ? '' : `size-adjust:${size}%;`}${more}}`;
// The scaled copy gets its own name, so two looks can use one file at two sizes.
export const headFace = l => { const f = fontOf(l), id = `${f.name} ${l.type || l.design}`; return { id, css: face(id, f.file, f.weights, f.size, f.name === 'Archivo' ? 'font-stretch:62% 125%;' : ''), dw: f.dw }; };
export function fontCss(l) {
  const f = fontOf(l), h = headFace(l), [name, files] = B[f.body], body = `${name} text`;
  return h.css + files.map(([file, w, more]) => face(body, file, w, f.bodySize, more)).join('') + `:root{--disp:"${h.id}",sans-serif;--dw:${f.dw};--body:"${body}",sans-serif}${f.css}`;
}
