// Ilustrações próprias no estilo do álbum: secretária vista de cima, café, cadernos, tulipas.
const _hand = (x, y, w, n, gap, col) => Array.from({ length: n }, (_, i) => {
  const yy = y + i * gap, ww = w * (0.7 + 0.3 * ((i * 37) % 10) / 10);
  let d = `M${x} ${yy}`;
  for (let k = 0; k < ww; k += 8) d += ` q2 -${2 + (k % 3)} 4 0 t4 0`;
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>`;
}).join('');
const _cafe = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r * 1.55}" fill="#fbf8f3" stroke="#e4dacd" stroke-width="1.5"/>
<circle cx="${cx}" cy="${cy}" r="${r * 1.12}" fill="#fffdf9" stroke="#e4dacd" stroke-width="1.5"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="#4a2f22"/><circle cx="${cx}" cy="${cy}" r="${r * 0.86}" fill="none" stroke="#a67b5b" stroke-width="${r * 0.18}" opacity=".85"/>
<path d="M${cx - r * 0.5} ${cy} q${r * 0.25} -${r * 0.45} ${r * 0.55} -${r * 0.1} t${r * 0.4} ${r * 0.2}" fill="none" stroke="#c9a27c" stroke-width="${r * 0.12}" stroke-linecap="round" opacity=".8"/>
<rect x="${cx + r * 1.1}" y="${cy - r * 0.18}" width="${r * 0.55}" height="${r * 0.36}" rx="${r * 0.18}" fill="#fffdf9" stroke="#e4dacd" stroke-width="1.5"/>`;
const _tulipa = (x, y, s, cor) => `<g transform="translate(${x} ${y}) scale(${s})">
<path d="M0 0 q-2 30 1 58" fill="none" stroke="#7c8466" stroke-width="2.5"/><path d="M1 40 q-16 -6 -20 -22 q14 4 20 18" fill="#8a9272"/>
<path d="M-10 -2 q-2 -16 10 -22 q12 6 10 22 q-10 6 -20 0z" fill="${cor}"/><path d="M0 -24 q-4 10 0 20" fill="none" stroke="#5e1218" stroke-width="1.2" opacity=".6"/>
<rect x="-12" y="34" width="26" height="30" rx="6" fill="#fff" opacity=".45" stroke="#d9cfc2"/></g>`;

window.ILUS = {
desk: `<svg viewBox="0 0 420 300" role="img" aria-label="Secretária vista de cima com portátil, caderno, café, óculos e uma tulipa" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="420" height="300" fill="#efe7dc"/>
<rect x="24" y="186" width="150" height="96" rx="2" fill="#fffdf9" transform="rotate(-6 99 234)"/><g transform="rotate(-6 99 234)">${_hand(36, 202, 120, 8, 9, '#b9aa98')}</g>
<g transform="rotate(4 230 110)"><rect x="150" y="30" width="190" height="124" rx="10" fill="#cfcbc5"/><rect x="160" y="40" width="170" height="104" rx="4" fill="#24201c"/>
${[0,1,2,3,4,5,6].map(i => `<rect x="172" y="${52 + i * 12}" width="${70 + (i * 29) % 80}" height="4" rx="2" fill="#efe8df" opacity="${i ? .35 : .8}"/>`).join('')}
<rect x="140" y="154" width="210" height="16" rx="6" fill="#bdb8b1"/></g>
<g transform="rotate(-3 250 240)"><rect x="196" y="190" width="186" height="100" rx="3" fill="#fbf8f3" stroke="#e4dacd"/><line x1="289" y1="190" x2="289" y2="290" stroke="#d9cfc2" stroke-width="2"/>
${_hand(206, 206, 72, 8, 10, '#6b5a4c')}${_hand(298, 206, 72, 6, 10, '#6b5a4c')}<path d="M300 272 q20 -8 40 0" fill="none" stroke="#7b2328" stroke-width="1.6"/></g>
<rect x="384" y="196" width="6" height="86" rx="3" fill="#1e1a17" transform="rotate(12 387 239)"/>
${_cafe(70, 80, 26)}
<g fill="none" stroke="#5a3a2a" stroke-width="5"><rect x="44" y="140" width="40" height="28" rx="12"/><rect x="96" y="140" width="40" height="28" rx="12"/><path d="M84 152 q6 -6 12 0"/></g>
${_tulipa(380, 70, 0.95, '#9e2a33')}${_tulipa(398, 82, 0.8, '#b8505a')}
</svg>`,
cp: `<svg viewBox="0 0 320 200" role="img" aria-label="Jornal dobrado e um café" xmlns="http://www.w3.org/2000/svg">
<g transform="rotate(-7 150 120)"><rect x="40" y="52" width="190" height="130" fill="#fbf8f3"/><rect x="40" y="52" width="190" height="130" fill="none" stroke="#e4dacd"/>
<text x="135" y="80" text-anchor="middle" font-family="'Times New Roman',Times,serif" font-size="22" font-weight="700" fill="#1e1a17">O POLÍTICO</text>
<line x1="52" y1="88" x2="218" y2="88" stroke="#1e1a17" stroke-width="1"/><rect x="52" y="96" width="70" height="46" fill="#d9cfc2"/>
${[0,1,2,3,4,5].map(i => `<rect x="130" y="${98 + i * 8}" width="${88 - (i % 2) * 14}" height="3" fill="#b9aa98"/>`).join('')}${[0,1,2,3].map(i => `<rect x="52" y="${150 + i * 7}" width="${166 - (i * 23) % 50}" height="3" fill="#b9aa98"/>`).join('')}</g>
${_cafe(262, 74, 20)}</svg>`,
eco: `<svg viewBox="0 0 320 200" role="img" aria-label="Dois cafés gelados com natas e um talão" xmlns="http://www.w3.org/2000/svg">
<g transform="rotate(5 70 120)"><rect x="34" y="70" width="70" height="120" fill="#fbf8f3"/>${[0,1,2,3,4,5,6,7].map(i => `<rect x="42" y="${82 + i * 11}" width="${i % 3 ? 34 : 54}" height="3" fill="#b9aa98"/><rect x="88" y="${82 + i * 11}" width="10" height="3" fill="#b9aa98"/>`).join('')}<rect x="42" y="172" width="56" height="4" fill="#1e1a17"/></g>
${[[170, 120], [250, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="44" fill="#fff" opacity=".22"/><circle cx="${x}" cy="${y}" r="38" fill="#c9a27c"/><circle cx="${x}" cy="${y}" r="30" fill="#fffdf9"/><path d="M${x - 18} ${y - 4} q8 -14 18 -6 q10 -10 18 4 q-6 14 -18 10 q-12 6 -18 -8z" fill="#f3ede4"/><circle cx="${x}" cy="${y}" r="38" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/><rect x="${x + 6}" y="${y - 58}" width="5" height="40" rx="2" fill="#1e1a17" transform="rotate(18 ${x} ${y})"/>`).join('')}
</svg>`,
soc: `<svg viewBox="0 0 320 200" role="img" aria-label="Pilha de livros e um diário aberto com uma tulipa" xmlns="http://www.w3.org/2000/svg">
<rect x="36" y="150" width="130" height="18" fill="#efe7dc"/><rect x="44" y="132" width="116" height="18" fill="#4b3428"/><rect x="40" y="114" width="122" height="18" fill="#fbf8f3"/><rect x="48" y="96" width="108" height="18" fill="#1e1a17"/>
<rect x="58" y="138" width="36" height="3" fill="#efe8df" opacity=".7"/><rect x="58" y="120" width="40" height="3" fill="#7b2328"/><rect x="62" y="102" width="30" height="3" fill="#efe8df" opacity=".7"/>
<g transform="rotate(6 250 140)"><rect x="186" y="96" width="120" height="86" fill="#fbf8f3"/><line x1="246" y1="96" x2="246" y2="182" stroke="#d9cfc2" stroke-width="2"/>${_hand(194, 110, 44, 6, 11, '#6b5a4c')}${_hand(254, 110, 44, 6, 11, '#6b5a4c')}</g>
${_tulipa(118, 40, 0.9, '#9e2a33')}</svg>`,
mat: `<svg viewBox="0 0 320 200" role="img" aria-label="Caderno quadriculado com fórmulas, lápis e calculadora" xmlns="http://www.w3.org/2000/svg">
<g transform="rotate(-5 140 120)"><rect x="40" y="48" width="180" height="140" fill="#fbf8f3"/>
<g stroke="#e4dacd" stroke-width="1">${Array.from({ length: 13 }, (_, i) => `<line x1="${40 + i * 15}" y1="48" x2="${40 + i * 15}" y2="188"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<line x1="40" y1="${48 + i * 15}" x2="220" y2="${48 + i * 15}"/>`).join('')}</g>
<text x="56" y="88" font-family="'Times New Roman',Times,serif" font-style="italic" font-size="22" fill="#1e1a17">∫ eˣ dx = eˣ + C</text>
<text x="56" y="122" font-family="'Times New Roman',Times,serif" font-style="italic" font-size="20" fill="#7b2328">f′(x) = lim (Δy/Δx)</text>
<path d="M56 160 q30 -40 60 -10 t60 -20" fill="none" stroke="#4b3428" stroke-width="2"/></g>
<rect x="238" y="70" width="56" height="88" rx="8" fill="#2b2622"/><rect x="246" y="78" width="40" height="16" rx="2" fill="#cfcbc5"/>${[0,1,2,3].map(r => [0,1,2].map(c => `<rect x="${247 + c * 14}" y="${102 + r * 13}" width="10" height="9" rx="2" fill="#efe8df" opacity=".8"/>`).join('')).join('')}
<rect x="230" y="20" width="6" height="96" rx="3" fill="#c9a27c" transform="rotate(30 233 68)"/></svg>`
};
window.FRASES = [
  ['Enquanto ensinamos, aprendemos.', 'Séneca'],
  ['Não há vento favorável para quem não sabe para onde vai.', 'Séneca'],
  ['Tudo vale a pena se a alma não é pequena.', 'Fernando Pessoa'],
  ['A sorte favorece os audazes.', 'Terêncio'],
  ['Devagar se vai ao longe.', 'provérbio'],
  ['Um tema de cada vez. Hoje só tens de fazer o de hoje.', ''],
  ['Feito é melhor do que perfeito.', ''],
  ['Vinte minutos bem usados contam mais do que duas horas a olhar para o livro.', ''],
  ['Erraste um exercício? Ótimo: agora sabes o que estudar.', ''],
  ['O exame não pede tudo. Pede o que treinaste.', ''],
  ['Descansar também faz parte do plano.', ''],
  ['Quem já fez metade, já sabe que consegue a outra metade.', '']
];
window.PARABENS = ['Menos uma.', 'Mais um tema arrumado.', 'Isto já não precisas de estudar outra vez.', 'Bom ritmo.', 'Feito. Segue para a próxima ou faz uma pausa.', 'Está a andar.'];
