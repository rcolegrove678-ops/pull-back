// Everything a gift can hold. Looks only: nothing here changes how the car drives.
export const SLOTS = [['paint', 'Paint'], ['pattern', 'Pattern'], ['topper', 'Roof'], ['wheels', 'Wheels'], ['trail', 'Trail'], ['tune', 'Music']];
const I = (kind, rows) => rows.map(([id, name, v, rare]) => ({ id: kind + '-' + id, kind, name, v, rare: !!rare }));
export const ITEMS = [
  ...I('paint', [['tomato', 'Tomato', '#e23b2e'], ['lemon', 'Lemon', '#ffd21f'], ['mint', 'Mint', '#3fcf9b'], ['sky', 'Sky blue', '#45b4ff'], ['grape', 'Grape', '#7c4bc0'], ['gum', 'Bubblegum', '#ff7fb6'], ['snow', 'Snow', '#f7f7f4'], ['ink', 'Midnight', '#232a4d'], ['gold', 'Solid gold', '#f2b11b', 1], ['chrome', 'Chrome', '#cfd8e2', 1]]),
  ...I('pattern', [['flames', 'Flames'], ['dots', 'Polka dots'], ['checks', 'Checkers'], ['stars', 'Stars'], ['zigzag', 'Zigzag'], ['hearts', 'Hearts'], ['plain', 'No stripes'], ['bolt', 'Lightning', 0, 1]]),
  ...I('topper', [['duck', 'Rubber duck'], ['cone', 'Traffic cone'], ['party', 'Party hat'], ['donut', 'Donut'], ['surf', 'Surfboard'], ['cactus', 'Cactus'], ['egg', 'Fried egg'], ['prop', 'Propeller', 0, 1], ['crown', 'Crown', 0, 1], ['rocket', 'Rocket', 0, 1]]),
  ...I('wheels', [['gold', 'Gold rims', ['#20242c', '#ffc62b']], ['cookie', 'Cookies', ['#c98a4b', '#6b3f1d']], ['pink', 'Donut wheels', ['#ff8fb8', '#e8b36a']], ['lime', 'Lime rims', ['#20242c', '#8df04a']], ['cheese', 'Cheese wheels', ['#ffcf3f', '#fff0a8'], 1]]),
  ...I('trail', [['pink', 'Candy floss', ['#ff9ccb', '#ffd3e8']], ['sparks', 'Sparks', ['#ffd21f', '#ff8a1f', '#fff3b0']], ['slime', 'Slime', ['#8df04a', '#4fc43a']], ['ocean', 'Sea spray', ['#45b4ff', '#d5f1ff']], ['rainbow', 'Rainbow', ['#ff4f6b', '#ffd21f', '#3fcf9b', '#45b4ff', '#7c4bc0'], 1]]),
  ...I('tune', [['chip', 'Pocket Arcade', '#3fcf9b'], ['lofi', 'Cold Toast', '#7c6bd6'], ['swing', 'Crumbs', '#c98a4b'], ['surf', 'Table Edge', '#ff8a1f'], ['box', 'Wind-Up Waltz', '#ff7fb6'], ['disco', 'Glitter Lap', '#e23b2e', 1]]),
];
export const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
// Never a duplicate; rare things turn up a third as often.
export function pickItem(own, rnd = Math.random) {
  const left = ITEMS.filter(i => !own.includes(i.id)); if (!left.length) return null;
  let n = rnd() * left.reduce((s, i) => s + (i.rare ? 1 : 3), 0); return left.find(i => (n -= i.rare ? 1 : 3) < 0) || left[0];
}
