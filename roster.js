// Fighters in the order they appear on the select screen image, left to right, top to bottom.
// Rows 1-6 hold 13 fighters each; row 7 holds 5, starting in the third column.
const ROSTER = [
  "Mario", "Donkey Kong", "Link", "Samus", "Dark Samus", "Yoshi", "Kirby", "Fox", "Pikachu", "Luigi", "Ness", "Captain Falcon", "Jigglypuff",
  "Peach", "Daisy", "Bowser", "Ice Climbers", "Sheik", "Zelda", "Dr. Mario", "Pichu", "Falco", "Marth", "Lucina", "Young Link", "Ganondorf",
  "Mewtwo", "Roy", "Chrom", "Mr. Game & Watch", "Meta Knight", "Pit", "Dark Pit", "Zero Suit Samus", "Wario", "Snake", "Ike", "Pokémon Trainer", "Diddy Kong",
  "Lucas", "Sonic", "King Dedede", "Olimar", "Lucario", "R.O.B.", "Toon Link", "Wolf", "Villager", "Mega Man", "Wii Fit Trainer", "Rosalina & Luma", "Little Mac",
  "Greninja", "Palutena", "Pac-Man", "Robin", "Shulk", "Bowser Jr.", "Duck Hunt", "Ryu", "Ken", "Cloud", "Corrin", "Bayonetta", "Inkling",
  "Ridley", "Simon", "Richter", "King K. Rool", "Isabelle", "Incineroar", "Piranha Plant", "Joker", "Hero", "Banjo & Kazooie", "Terry", "Byleth", "Min Min",
  "Steve", "Sephiroth", "Pyra & Mythra", "Kazuya", "Sora",
];

// Tile geometry, in pixels of assets/select-screen.png (measured from the image's gutters).
const BOARD = {
  image: "assets/select-screen.png",
  width: 2832,
  height: 869,
  cols: [[3, 214], [221, 432], [439, 650], [656, 868], [874, 1086], [1092, 1303], [1310, 1521],
         [1528, 1739], [1745, 1957], [1963, 2175], [2181, 2393], [2399, 2610], [2617, 2828]],
  rows: [[3, 120], [127, 244], [251, 368], [375, 493], [499, 617], [623, 741], [747, 865]],
  perRow: 13,
  lastRowStartCol: 2,
};

function slugify(name) {
  return name
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Grid cell of the i-th fighter.
function cellFor(i) {
  const full = BOARD.perRow * (BOARD.rows.length - 1);
  if (i < full) return { row: Math.floor(i / BOARD.perRow), col: i % BOARD.perRow };
  return { row: BOARD.rows.length - 1, col: BOARD.lastRowStartCol + (i - full) };
}
