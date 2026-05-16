// ── Pixel art sprite system ──────────────────────────────────────────
// Each sprite is defined as an array of strings (1 char = 1 pixel)
// A shared palette maps characters to hex colors

const P: Record<string, string> = {
  '.': '',
  // Greens
  a: '#2a6a22', b: '#3a8a2a', c: '#4aaa3a', d: '#6ac05a',
  // Browns
  e: '#3a2818', f: '#5a4828', g: '#7a6848', h: '#9a8868',
  // Stone
  i: '#585858', j: '#787878', k: '#989898',
  // Water
  l: '#2868a8', m: '#3080c0', n: '#58a0d8',
  // Snow
  o: '#c0c8d0', p: '#d8e0e8', q: '#eef4fa',
  // Sand
  r: '#b0a060', s: '#c8b878', t: '#d8c890',
  // Skin & character
  u: '#e0b880', v: '#f0d0a0',
  w: '#3878c0', x: '#2860a0',
  y: '#c85020', z: '#884028',
  // Specials
  A: '#c83040', B: '#181818', C: '#f0f0f0', D: '#f0c020',
  E: '#e08010', F: '#c04010', G: '#e060a0', H: '#e0c030',
  I: '#8040b0', J: '#101010', K: '#b0b0b0', L: '#d0a870',
  // Extra
  M: '#80c850', N: '#50a030', O: '#a07030', P: '#d09050',
  Q: '#607848', R: '#408060', S: '#c8a050', T: '#a88040',
  U: '#60d060', V: '#d06040',
}

function renderSprite(data: string[]): HTMLCanvasElement {
  const h = data.length
  const w = Math.max(...data.map((r) => r.length))
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')!
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < data[row].length; col++) {
      const color = P[data[row][col]]
      if (color) {
        ctx.fillStyle = color
        ctx.fillRect(col, row, 1, 1)
      }
    }
  }
  return cv
}

// ── Sprite data ─────────────────────────────────────────────────────

// Pine tree 14x20
const PINE = [
  '......bb......',
  '.....bbbb.....',
  '....abbbba....',
  '...aabbbbaa...',
  '..aaabbbbaaa..',
  '.aaaabbbbaaaa.',
  '..aabbbbbbaa..',
  '...abbbbbba...',
  '..aabbbbbbaa..',
  '.aaabbbbbbaa..',
  'aaaabbbbbbaaa.',
  '.aaabbbbbbaa..',
  '..aabbbbbba...',
  '.aaabbbbbbaa..',
  'aaaabbbbbbaaaa',
  '.aaabbbbbbaa..',
  '......ff......',
  '......ff......',
  '......ff......',
  '......ff......',
]

// Oak tree 14x18
const OAK = [
  '....cccc......',
  '...ccddcc.....',
  '..ccdddddcc...',
  '.ccddddddcc..',
  'ccdddddddcc..',
  'cdddddddddc..',
  'cdddddddddc..',
  '.cdddddddc...',
  '..cdddddc....',
  '.ccdddddcc...',
  'ccdddddddc...',
  'cdddddddddc..',
  '.cdddddddc...',
  '..ccddddcc...',
  '......ff......',
  '......ff......',
  '......ff......',
  '......ff......',
]

// Birch tree 10x18
const BIRCH = [
  '...cddc...',
  '..cdddc...',
  '.cdddddc..',
  'cddddddc..',
  '.cdddddc..',
  '..cdddc...',
  '.cdddddc..',
  'cddddddc..',
  '.cdddddc..',
  '..cddc....',
  '...hCh....',
  '...ChC....',
  '...hCh....',
  '...ChC....',
  '...hCh....',
  '...ChC....',
  '...hCh....',
  '...hh.....',
]

// Snow pine 14x20
const SNOW_PINE = [
  '......pq......',
  '.....pqqp.....',
  '....bpqqpb....',
  '...aabpqpba...',
  '..aaabbpbbaa..',
  '.aaapbbbbpaa..',
  '..aabbbbbbpa..',
  '...apbbbbpa...',
  '..aabbbbbbaa..',
  '.aaapbbbbbpa..',
  'aaapbbbbbbbpa.',
  '.aaabbbbbbaa..',
  '..aapbbbpba...',
  '.aaabbbbbbaa..',
  'aaapbbbbbbpaaa',
  '.aaabbbbbbaa..',
  '......ff......',
  '......ff......',
  '......ff......',
  '......ff......',
]

// Bush 10x7
const BUSH = [
  '..bbcc....',
  '.bcccccb..',
  'bcccccccc.',
  'bcccccccb.',
  '.bccccccb.',
  '..bcccb...',
  '...bb.....',
]

// Rock 8x6
const ROCK = [
  '..ijj...',
  '.ijkkj..',
  'ijkkkji.',
  'jkkkjji.',
  '.ijjji..',
  '..ii....',
]

// Big rock 12x8
const BIG_ROCK = [
  '...ijjjj....',
  '..ijkkkji...',
  '.ijkkkkkji..',
  'ijkkkkkkji..',
  'jkkkkkjjii..',
  '.ijkkkjji...',
  '..ijjjii....',
  '...iii......',
]

// Log 12x5
const LOG = [
  '...gggggg...',
  '..fggggggg..',
  '.ffgggggggf.',
  '..fggggggg..',
  '...ffffff...',
]

// Flower (pink) 5x5
const FLOWER_PINK = [
  '.G.G.',
  'GGGGG',
  '.GHG.',
  'GGGGG',
  '.G.G.',
]

// Flower (yellow) 5x5
const FLOWER_YELLOW = [
  '.H.H.',
  'HHDHH',
  '.HDH.',
  'HHDHH',
  '.H.H.',
]

// Flower (purple) 5x5
const FLOWER_PURPLE = [
  '.I.I.',
  'IIIII',
  '.IHI.',
  'IIIII',
  '.I.I.',
]

// Mushroom 6x6
const MUSHROOM = [
  '..AA..',
  '.ACCA.',
  'AACCAA',
  '..hh..',
  '..hh..',
  '.hhhh.',
]

// Berry bush 8x7
const BERRY = [
  '.bbcc...',
  'bcAcccb.',
  'bccAcccb',
  '.bccAccb',
  '..bAcb..',
  '...bb...',
  '...ff...',
]

// Snow mound 10x5
const SNOW_MOUND = [
  '...pqqp...',
  '..pqqqqp..',
  '.pqqqqqqp.',
  'pqqqqqqqqp',
  '.pppppppp.',
]

// Icicle rock 10x8
const ICICLE_ROCK = [
  '..nmmn....',
  '.ijkkji...',
  'ijkkkji...',
  'jkkkkji...',
  '.ijkji....',
  '..iji.....',
  '...n......',
  '...m......',
]

// Campfire 14x12, frame 1
const CAMPFIRE1 = [
  '......D.......',
  '.....DED......',
  '....EDEDE.....',
  '...DEDEDF.....',
  '....DEDF......',
  '.....DF.......',
  '..ffffffff....',
  '.fffffffffff..',
  '.fgfgfgfgfgf..',
  '..ggfgfgfgg...',
  '...gggggg.....',
  '....eeee......',
]

// Campfire frame 2
const CAMPFIRE2 = [
  '.....DE.......',
  '....EDED......',
  '...FDEDED.....',
  '....DEDED.....',
  '.....DED......',
  '....EDF.......',
  '..ffffffff....',
  '.fffffffffff..',
  '.fgfgfgfgfgf..',
  '..ggfgfgfgg...',
  '...gggggg.....',
  '....eeee......',
]

// Tent 20x14
const TENT = [
  '.......AAA..........',
  '......AAAAA.........',
  '.....AAAAAAA........',
  '....AAAAAAAAA.......',
  '...AAAAAAAAAAA......',
  '..AAAAAAAAAAAAA.....',
  '.AAAAAAAAAAAAAAA....',
  'AAAAAABBBBAAAAAA....',
  'AAAAABBBBBBAAAAA....',
  'AAAABBBBBBBBAAAA....',
  'AAABBBBBBBBBBAAA....',
  'AABBBBBBBBBBBBAA....',
  'ABBBBBBBBBBBBBBA....',
  'gggggggggggggggggggg',
]

// Player facing down (idle) 10x14
const PLAYER_DOWN = [
  '..zzzzzz..',
  '.zzzzzzzz.',
  '.zzvvvvzz.',
  '.zvvvvvvz.',
  '.vBvvvBvv.',
  '.vvvvvvvv.',
  '..vvLLvv..',
  '..wwwwww..',
  '.wwwwwwww.',
  '.wwwwwwww.',
  '..wwwwww..',
  '..xx..xx..',
  '..xx..xx..',
  '..JJ..JJ..',
]

// Player facing down (walk frame) 10x14
const PLAYER_DOWN_W = [
  '..zzzzzz..',
  '.zzzzzzzz.',
  '.zzvvvvzz.',
  '.zvvvvvvz.',
  '.vBvvvBvv.',
  '.vvvvvvvv.',
  '..vvLLvv..',
  '..wwwwww..',
  '.wwwwwwww.',
  '.wwwwwwww.',
  '..wwwwww..',
  '.xx....xx.',
  '.xx....xx.',
  '.JJ....JJ.',
]

// Player facing up 10x14
const PLAYER_UP = [
  '..zzzzzz..',
  '.zzzzzzzz.',
  '.zzzzzzzz.',
  '.zzzzzzzz.',
  '.zzzzzzzz.',
  '.zvvvvvvz.',
  '..vvvvvv..',
  '..wwwwww..',
  '.wwwwwwww.',
  '.wwwwwwww.',
  '..wwwwww..',
  '..xx..xx..',
  '..xx..xx..',
  '..JJ..JJ..',
]

// Player facing left 10x14
const PLAYER_LEFT = [
  '.zzzzzz...',
  'zzzzzzzz..',
  'zzvvvvzz..',
  'zvvvvvvz..',
  'Bvvvvvvz..',
  '.vvvLvv...',
  '..wwwww...',
  '.wwwwwww..',
  '.wwwwwww..',
  '..wwwww...',
  '..xx.xx...',
  '..xx.xx...',
  '..JJ.JJ...',
]

// Player sitting (zen mode, side view) 12x10
const PLAYER_SIT = [
  '..zzzzzz....',
  '.zzzzzzzz...',
  '.zzvvvvzz...',
  '.vvBvvBvz...',
  '..vvvvvv....',
  '..wwwwww....',
  '.wwwwwwww...',
  '.wwwwwwxx...',
  '..xxxxxxxx..',
  '..JJ....JJ..',
]

// Stick (collectible) 8x4
const STICK = [
  '......fg',
  '....fg..',
  '..fg....',
  'fg......',
]

// Stone (collectible) 6x4
const STONE = [
  '..jj..',
  '.jkkj.',
  'jkkkj.',
  '.jjj..',
]

// Crystal 6x8
const CRYSTAL = [
  '..mm..',
  '.mnmm.',
  '.mnnm.',
  'mnnnnm',
  'mnnnnm',
  '.mnnm.',
  '..mm..',
  '..ii..',
]

// Old book 6x5
const OLD_BOOK = [
  '.fAAf.',
  'fAAAAf',
  'fAhhAf',
  'fAAAAf',
  '.ffff.',
]

// Figurine 4x7
const FIGURINE = [
  '.HH.',
  'HDDH',
  '.HH.',
  '.ww.',
  '.ww.',
  '.xx.',
  '.JJ.',
]

// Feather 3x8
const FEATHER = [
  '..C',
  '.CC',
  '.CC',
  'CCC',
  '.CC',
  '.Cf',
  '.f.',
  '.f.',
]

// Tall grass 6x5
const TALL_GRASS = [
  '.b..b.',
  'bc.bcb',
  'bccbcb',
  '.bcbc.',
  '..bb..',
]

// Reed 4x10
const REED = [
  '.hh.',
  '.hh.',
  '.gg.',
  '.gg.',
  '.gg.',
  '.ff.',
  '.ff.',
  '.ff.',
  '.ff.',
  '.ee.',
]

// Dead tree 10x16
const DEAD_TREE = [
  '..ff......',
  '..ff.ff...',
  '..ff.ff...',
  '.fff.ff...',
  '.fffffff..',
  '..fffff...',
  '...fff....',
  '..ffff....',
  '.ffff.....',
  '..fff.....',
  '...ff.....',
  '...ff.....',
  '...ff.....',
  '...ff.....',
  '...ff.....',
  '...ff.....',
]

// Fern 8x5
const FERN = [
  '..Mb.M..',
  '.MbbMb..',
  'MbbMbMb.',
  '.MbbMb..',
  '..bb....',
]

// Player with guitar 14x12
const PLAYER_GUITAR = [
  '..zzzzzz......',
  '.zzzzzzzz.....',
  '.zzvvvvzz.....',
  '.vvBvvBvz.....',
  '..vvvvvv......',
  '..wwEEww......',
  '.wwEEEEww.....',
  '.wwEEggww.....',
  '..wwggww......',
  '..xxggxx......',
  '..xx..xx......',
  '..JJ..JJ......',
]

// Player cooking 12x12
const PLAYER_COOK = [
  '..zzzzzz....',
  '.zzzzzzzz...',
  '.zzvvvvzz...',
  '.vvBvvBvz...',
  '..vvvLvv....',
  '..wwwwww.ii.',
  '.wwwwwwwwii.',
  '.wwwwwwwiii.',
  '..wwwwwwii..',
  '..xx..xxii..',
  '..xx..xx....',
  '..JJ..JJ....',
]

// Player reading book 12x12
const PLAYER_READ = [
  '..zzzzzz....',
  '.zzzzzzzz...',
  '.zzvvvvzz...',
  '.zvBvvBvz...',
  '..vvvvvv....',
  '..wwAAww....',
  '.wwAAAAww...',
  '.wwAhhAww...',
  '..wwAAww....',
  '..xx..xx....',
  '..xx..xx....',
  '..JJ..JJ....',
]

// Player star gazing (lying back) 14x6
const PLAYER_STARGAZE = [
  '..........zzzz',
  '.........zzzzz',
  'JJxxxxxxwwvvzz',
  'JJxxxxxxwwvvzz',
  '........wwBvBv',
  '........wwvvvv',
]

// Herb item 5x5
const HERB = [
  '..M..',
  '.MMM.',
  'MMUMM',
  '.MMM.',
  '..f..',
]

// Clay item 6x4
const CLAY = [
  '..OO..',
  '.OPPO.',
  'OPPPO.',
  '.OOO..',
]

// Berry item 5x5
const BERRY_ITEM = [
  '..b..',
  '.bAb.',
  'bAAAb',
  '.bAb.',
  '..b..',
]

// Bench 16x8
const BENCH = [
  '................',
  '.ffffffffffff..',
  '.gggggggggggg..',
  '.ffffffffffff..',
  '..ff......ff...',
  '..ff......ff...',
  '..ff......ff...',
  '..ee......ee...',
]

// Lantern 4x8
const LANTERN = [
  '.BB.',
  '.ii.',
  'iDDi',
  'iEEi',
  'iDDi',
  '.ii.',
  '.ii.',
  '.ii.',
]

// Stew pot 8x7
const STEW_POT = [
  '..iDi...',
  '..iDi...',
  '.iiiiii.',
  'iihhhhii',
  'ihhhhhhi',
  '.iiiiii.',
  '..eeee..',
]

// Hammock 18x8
const HAMMOCK = [
  'ff..............ff',
  '.ff............ff.',
  '..fCCCCCCCCCCff..',
  '..fCCCCCCCCCCf...',
  '...fCCCCCCCCf....',
  '...fCCCCCCCCf....',
  '....fCCCCCCf.....',
  '....ffffffff.....',
]

// ── Sprite cache ────────────────────────────────────────────────────
const spriteCache = new Map<string, HTMLCanvasElement>()

const SPRITE_MAP: Record<string, string[][]> = {
  pine: [PINE],
  oak: [OAK],
  birch: [BIRCH],
  snow_pine: [SNOW_PINE],
  bush: [BUSH],
  rock: [ROCK],
  big_rock: [BIG_ROCK],
  log: [LOG],
  flower_pink: [FLOWER_PINK],
  flower_yellow: [FLOWER_YELLOW],
  flower_purple: [FLOWER_PURPLE],
  mushroom: [MUSHROOM],
  berry: [BERRY],
  snow_mound: [SNOW_MOUND],
  icicle_rock: [ICICLE_ROCK],
  campfire: [CAMPFIRE1, CAMPFIRE2],
  tent: [TENT],
  player_down: [PLAYER_DOWN, PLAYER_DOWN_W],
  player_up: [PLAYER_UP],
  player_left: [PLAYER_LEFT],
  player_sit: [PLAYER_SIT],
  player_guitar: [PLAYER_GUITAR],
  player_cook: [PLAYER_COOK],
  player_read: [PLAYER_READ],
  player_stargaze: [PLAYER_STARGAZE],
  stick: [STICK],
  stone: [STONE],
  flower: [FLOWER_PINK],
  crystal: [CRYSTAL],
  old_book: [OLD_BOOK],
  figurine: [FIGURINE],
  feather: [FEATHER],
  tall_grass: [TALL_GRASS],
  reed: [REED],
  dead_tree: [DEAD_TREE],
  fern: [FERN],
  herb: [HERB],
  clay: [CLAY],
  berry_item: [BERRY_ITEM],
  bench: [BENCH],
  lantern: [LANTERN],
  stew_pot: [STEW_POT],
  hammock: [HAMMOCK],
}

export function getSprite(name: string, frame: number = 0): HTMLCanvasElement {
  const frames = SPRITE_MAP[name]
  if (!frames) {
    // Fallback: 4x4 magenta square
    const key = `_missing_${name}`
    if (!spriteCache.has(key)) {
      const cv = document.createElement('canvas')
      cv.width = 4; cv.height = 4
      const ctx = cv.getContext('2d')!
      ctx.fillStyle = '#ff00ff'
      ctx.fillRect(0, 0, 4, 4)
      spriteCache.set(key, cv)
    }
    return spriteCache.get(key)!
  }

  const fi = frame % frames.length
  const key = `${name}_${fi}`
  if (!spriteCache.has(key)) {
    spriteCache.set(key, renderSprite(frames[fi]))
  }
  return spriteCache.get(key)!
}

// ── Object sprite dimensions (for sorting / placement) ──────────────
export function getSpriteSize(name: string): { w: number; h: number } {
  const frames = SPRITE_MAP[name]
  if (!frames || !frames[0]) return { w: 8, h: 8 }
  return { w: Math.max(...frames[0].map((r) => r.length)), h: frames[0].length }
}
