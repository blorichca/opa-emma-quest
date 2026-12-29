// Pixel-accurate definitions + Tight Mobile Game Viewports + Unlockable Stickers for Opa & Emma Quest!

export const PALETTE = [
  { id: 'red',     name: 'Red',        hex: '#EF4444' },
  { id: 'orange',  name: 'Orange',     hex: '#F97316' },
  { id: 'yellow',  name: 'Sunny',      hex: '#FACC15' },
  { id: 'lime',    name: 'Lime',       hex: '#84CC16' },
  { id: 'green',   name: 'Green',      hex: '#22C55E' },
  { id: 'teal',    name: 'Aqua',       hex: '#14B8A6' },
  { id: 'sky',     name: 'Sky Blue',   hex: '#38BDF8' },
  { id: 'blue',    name: 'Blue',       hex: '#3B82F6' },
  { id: 'purple',  name: 'Purple',     hex: '#A855F7' },
  { id: 'pink',    name: 'Pink',       hex: '#EC4899' },
  { id: 'peach',   name: 'Peach',      hex: '#FDBA74' },
  { id: 'brown',   name: 'Curl Brown', hex: '#8B5A2B' },
  { id: 'rainbow', name: 'Magic',      hex: 'rainbow' }
];

export const WORLDS = [
  { id: 1, name: 'World 1 · Sunny Meadow',  theme: 'meadow', bg: 'linear-gradient(180deg, #38BDF8 0%, #86EFAC 100%)', icon: '🌻' },
  { id: 2, name: 'World 2 · Breezy Sky',    theme: 'sky',    bg: 'linear-gradient(180deg, #60A5FA 0%, #C4B5FD 100%)', icon: '🪁' },
  { id: 3, name: 'World 3 · Rainbow Galaxy',theme: 'galaxy', bg: 'linear-gradient(180deg, #7C3AED 0%, #EC4899 100%)', icon: '🌈' }
];

export const ACTIVITIES = [
  {
    id: 'act-01',
    stageNum: 1,
    bookNumber: 1,
    pageNumber: 4,
    worldId: 1,
    level: 1,
    category: 'Path Runner',
    icon: '🚗',
    title: 'Follow the Path',
    shortPrompt: 'Slide each glowing orb home!',
    voicePrompt: 'Stage 1! Slide each glowing star along the dotted path to help everyone get home!',
    image: 'assets/pages/act-01-follow-path.png',
    viewport: { left: 9.5, top: 28.5, width: 80.5, height: 61.5 },
    sticker: { id: 'stk-driver', emoji: '🏎️', name: 'Beep-Beep Racer' },
    type: 'trace-paths',
    virtualBarriers: [
      [[8.0, 27.6], [90.8, 27.6]]
    ],
    paths: [
      {
        id: 'car',
        label: 'Red Car',
        color: '#EF4444',
        points: [[38.5, 40.9], [44.5, 40.9], [50.8, 40.9], [57.0, 40.9], [63.2, 40.9]]
      },
      {
        id: 'bird',
        label: 'Blue Bird',
        color: '#3B82F6',
        points: [[33.8, 53.7], [36.5, 52.0], [39.0, 51.4], [43.5, 53.4], [47.8, 55.4], [52.2, 53.4], [56.8, 51.4], [60.2, 52.4], [63.0, 54.1]]
      },
      {
        id: 'train',
        label: 'Choo-Choo Train',
        color: '#22C55E',
        points: [[36.5, 68.9], [39.3, 68.9], [39.3, 70.4], [43.4, 70.4], [43.4, 66.8], [46.5, 66.8], [49.5, 66.8], [49.5, 68.7], [52.5, 68.7], [52.5, 64.9], [55.8, 64.9], [59.2, 64.9], [59.2, 67.8], [61.2, 67.8]]
      },
      {
        id: 'puppy',
        label: 'Happy Puppy',
        color: '#A855F7',
        points: [[33.6, 83.6], [36.6, 81.6], [39.5, 79.7], [42.0, 81.7], [44.4, 83.6], [46.8, 81.6], [49.2, 79.7], [51.6, 81.6], [53.9, 83.4], [56.0, 81.5], [58.0, 79.7], [60.3, 81.3], [62.5, 82.8]]
      }
    ]
  },
  {
    id: 'act-04',
    stageNum: 2,
    bookNumber: 4,
    pageNumber: 7,
    worldId: 1,
    level: 1,
    category: 'Twin Zap',
    icon: '🍎',
    title: 'Matching Twins',
    shortPrompt: 'Zip a laser line between matching twins!',
    voicePrompt: 'Stage 2! Drag a rainbow beam to connect each cute picture with its twin!',
    image: 'assets/pages/act-04-matching-pairs.png',
    viewport: { left: 10.0, top: 30.8, width: 80.0, height: 61.2 },
    sticker: { id: 'stk-twins', emoji: '🌟', name: 'Twin Matcher' },
    type: 'match-lines',
    virtualBarriers: [
      [[8.6, 29.8], [91.2, 29.8]]
    ],
    leftNodes: [
      { id: 'fish',  label: 'Fish',  x: 38.6, y: 38.1, iconX: 29.5, iconY: 37.8, match: 'fish',  color: '#38BDF8' },
      { id: 'apple', label: 'Apple', x: 38.6, y: 49.5, iconX: 29.5, iconY: 49.3, match: 'apple', color: '#EF4444' },
      { id: 'heart', label: 'Heart', x: 38.6, y: 60.8, iconX: 29.5, iconY: 60.6, match: 'heart', color: '#EC4899' },
      { id: 'star',  label: 'Star',  x: 38.6, y: 72.1, iconX: 29.5, iconY: 72.0, match: 'star',  color: '#F59E0B' },
      { id: 'ball',  label: 'Ball',  x: 38.6, y: 83.5, iconX: 29.5, iconY: 83.3, match: 'ball',  color: '#A855F7' }
    ],
    rightNodes: [
      { id: 'apple', label: 'Apple', x: 63.0, y: 38.4, iconX: 71.8, iconY: 38.2 },
      { id: 'heart', label: 'Heart', x: 63.0, y: 49.8, iconX: 71.8, iconY: 49.5 },
      { id: 'ball',  label: 'Ball',  x: 63.0, y: 61.1, iconX: 71.8, iconY: 60.9 },
      { id: 'fish',  label: 'Fish',  x: 63.0, y: 72.4, iconX: 71.8, iconY: 72.2 },
      { id: 'star',  label: 'Star',  x: 63.0, y: 83.8, iconX: 71.8, iconY: 83.6 }
    ]
  },
  {
    id: 'act-06',
    stageNum: 3,
    bookNumber: 6,
    pageNumber: 9,
    worldId: 1,
    level: 1,
    category: 'Eagle Eye',
    icon: '🔍',
    title: 'Spot the Odd One!',
    shortPrompt: 'Tap the sneaky different picture in each row!',
    voicePrompt: 'Stage 3! Use your detective eyes and tap the picture that is different in each row!',
    image: 'assets/pages/act-06-different.png',
    viewport: { left: 10.0, top: 22.4, width: 80.0, height: 60.8 },
    sticker: { id: 'stk-detective', emoji: '🕵️‍♀️', name: 'Super Detective' },
    type: 'spot-different',
    virtualBarriers: [
      [[8.8, 21.6], [91.2, 21.6]]
    ],
    rows: [
      {
        id: 'apples',
        y: 32.0,
        cols: [29.3, 43.1, 56.8, 70.6],
        rx: 6.4,
        ry: 5.5,
        answerCol: 1,
        hint: 'Chomp! One apple has a bite!'
      },
      {
        id: 'mushrooms',
        y: 46.2,
        cols: [29.3, 43.1, 56.8, 70.6],
        rx: 6.4,
        ry: 5.5,
        answerCol: 3,
        hint: 'Look for stripes on a mushroom!'
      },
      {
        id: 'snails',
        y: 60.2,
        cols: [29.3, 43.1, 56.8, 70.6],
        rx: 6.6,
        ry: 5.2,
        answerCol: 0,
        hint: 'One snail has hearts on its shell!'
      },
      {
        id: 'fish',
        y: 73.8,
        cols: [29.3, 43.1, 56.8, 70.6],
        rx: 6.5,
        ry: 4.8,
        answerCol: 2,
        hint: 'One fish is swimming the other way!'
      }
    ]
  },
  {
    id: 'act-09',
    stageNum: 4,
    bookNumber: 9,
    pageNumber: 12,
    worldId: 1,
    level: 1,
    category: 'Toy Counter',
    icon: '🧸',
    title: 'Count the Toys!',
    shortPrompt: 'Tap toys to count, then hit the number button below!',
    voicePrompt: 'Stage 4! Tap the toys to count out loud, then tap each box and press the matching number button!',
    image: 'assets/pages/act-09-count-toys.png',
    viewport: { left: 9.8, top: 32.8, width: 79.5, height: 57.2 },
    sticker: { id: 'stk-robot', emoji: '🤖', name: 'Toy Box Boss' },
    type: 'count-boxes',
    virtualBarriers: [
      [[8.5, 31.8], [90.2, 31.8]]
    ],
    groups: [
      {
        id: 'cars',
        label: 'Cars',
        answer: 3,
        box: { x: 34.7, y: 56.4, w: 12.6, h: 6.6 },
        items: [[34.3, 41.4], [28.6, 48.0], [40.1, 48.0]]
      },
      {
        id: 'blocks',
        label: 'Blocks',
        answer: 5,
        box: { x: 66.4, y: 56.4, w: 12.6, h: 6.6 },
        items: [[63.2, 41.5], [71.0, 41.5], [59.5, 47.4], [67.1, 47.4], [74.8, 47.4]]
      },
      {
        id: 'balls',
        label: 'Balls',
        answer: 4,
        box: { x: 24.4, y: 83.1, w: 12.6, h: 6.6 },
        items: [[21.4, 67.1], [29.8, 67.1], [21.4, 73.5], [29.8, 73.5]]
      },
      {
        id: 'robots',
        label: 'Robots',
        answer: 2,
        box: { x: 48.6, y: 83.1, w: 12.6, h: 6.6 },
        items: [[44.6, 70.2], [55.8, 70.2]]
      },
      {
        id: 'bear',
        label: 'Teddy',
        answer: 1,
        box: { x: 73.7, y: 83.1, w: 12.6, h: 6.6 },
        items: [[75.8, 70.4]]
      }
    ]
  },
  {
    id: 'act-15',
    stageNum: 5,
    bookNumber: 15,
    pageNumber: 18,
    worldId: 1,
    level: 1,
    category: 'Paint Splash',
    icon: '🦋',
    title: 'Magic Garden Paint',
    shortPrompt: 'Splash 6 bright colors onto the garden!',
    voicePrompt: 'Stage 5! Tap colors in your paint tray to splash magic colors onto the butterflies, flowers, snail, and ladybug!',
    image: 'assets/pages/act-15-color-garden.png',
    viewport: { left: 7.5, top: 22.0, width: 84.8, height: 63.2 },
    sticker: { id: 'stk-butterfly', emoji: '🦋', name: 'Garden Artist' },
    type: 'free-coloring',
    defaultMode: 'color',
    goalRegions: 6,
    virtualBarriers: [
      [[6.5, 21.0], [93.2, 21.0]],
      [[14.2, 68.5], [14.2, 82.0]],
      [[14.2, 82.0], [87.4, 82.0]],
      [[87.4, 70.5], [87.4, 82.0]]
    ]
  },
  {
    id: 'act-16',
    stageNum: 6,
    bookNumber: 16,
    pageNumber: 19,
    worldId: 1,
    level: 1,
    category: 'Maze Dash',
    icon: '🎒',
    title: 'Backpack Maze Dash',
    shortPrompt: 'Steer Opa’s Comet Star through the maze!',
    voicePrompt: 'Stage 6! Drag the glowing comet star through the maze hallways to grab Emma’s backpack!',
    image: 'assets/pages/act-16-maze-backpack.png',
    viewport: { left: 8.2, top: 22.0, width: 84.6, height: 63.5 },
    sticker: { id: 'stk-backpack', emoji: '🎒', name: 'Maze Champion' },
    type: 'maze',
    start: { x: 45.0, y: 40.0, r: 4.0 },
    goal:  { x: 80.0, y: 75.5, r: 4.8 },
    bounds: { minX: 20.0, maxX: 88.0, minY: 26.5, maxY: 84.5 },
    virtualBarriers: [
      [[7.2, 21.0], [93.8, 21.0]],
      [[22.7, 44.1], [22.7, 27.8]],
      [[22.7, 27.8], [43.6, 27.8]],
      [[22.7, 76.2], [22.7, 85.0]]
    ]
  },
  {
    id: 'act-25',
    stageNum: 7,
    bookNumber: 25,
    pageNumber: 28,
    worldId: 2,
    level: 2,
    category: 'Sort Blitz',
    icon: '🧺',
    title: 'Super Sorter Blitz',
    shortPrompt: 'Fling or tap every item into Toys, Fruits, or School!',
    voicePrompt: 'Stage 7! Drag or tap each item into Toys, Fruits, or School!',
    image: 'assets/pages/act-25-sort-collection.png',
    viewport: { left: 7.5, top: 32.2, width: 83.5, height: 58.6 },
    sticker: { id: 'stk-sorter', emoji: '🏆', name: 'Turbo Sorter' },
    type: 'sort-buckets',
    virtualBarriers: [
      [[6.0, 31.0], [92.2, 31.0]]
    ],
    buckets: [
      { id: 'toys',   label: 'Toys',   x: 15.6, y: 36.2, w: 18.3, h: 19.1, cx: 24.8, cy: 52.0, color: '#3B82F6' },
      { id: 'fruits', label: 'Fruits', x: 40.0, y: 36.2, w: 18.2, h: 19.1, cx: 49.1, cy: 52.0, color: '#EF4444' },
      { id: 'school', label: 'School', x: 65.1, y: 36.2, w: 18.2, h: 19.1, cx: 74.2, cy: 52.0, color: '#F59E0B' }
    ],
    items: [
      { id: 'bear',       label: 'Teddy Bear', x: 29.7, y: 64.8, bucket: 'toys' },
      { id: 'apple',      label: 'Apple',      x: 43.2, y: 64.6, bucket: 'fruits' },
      { id: 'car',        label: 'Toy Car',    x: 56.9, y: 64.8, bucket: 'toys' },
      { id: 'pencil',     label: 'Pencil',     x: 70.6, y: 64.6, bucket: 'school' },
      { id: 'banana',     label: 'Banana',     x: 29.5, y: 73.9, bucket: 'fruits' },
      { id: 'scissors',   label: 'Scissors',   x: 43.1, y: 74.0, bucket: 'school' },
      { id: 'ball',       label: 'Beach Ball', x: 55.6, y: 74.1, bucket: 'toys' },
      { id: 'notebook',   label: 'Notebook',   x: 69.2, y: 73.7, bucket: 'school' },
      { id: 'blocks',     label: 'Blocks',     x: 29.8, y: 83.1, bucket: 'toys' },
      { id: 'strawberry', label: 'Strawberry', x: 42.7, y: 83.2, bucket: 'fruits' },
      { id: 'pear',       label: 'Pear',       x: 54.8, y: 83.4, bucket: 'fruits' },
      { id: 'crayons',    label: 'Crayons',    x: 68.5, y: 83.1, bucket: 'school' }
    ]
  },
  {
    id: 'act-30',
    stageNum: 8,
    bookNumber: 30,
    pageNumber: 33,
    worldId: 2,
    level: 2,
    category: 'Number Splash',
    icon: '🪁',
    title: 'Kite Color Quest',
    shortPrompt: 'Tap a numbered paint pot below, then splash matching numbers!',
    voicePrompt: 'Stage 8! Pick a numbered paint pot at the bottom and tap the matching numbers on Emma and her kite!',
    image: 'assets/pages/act-30-color-by-number.png',
    viewport: { left: 12.5, top: 26.4, width: 75.0, height: 62.0 },
    sticker: { id: 'stk-kite', emoji: '🪁', name: 'Sky Kite Flyer' },
    type: 'color-by-key',
    virtualBarriers: [
      [[12.0, 25.8], [88.0, 25.8]],
      [[15.2, 84.8], [15.2, 88.2]],
      [[15.2, 88.2], [84.6, 88.2]],
      [[84.6, 84.8], [84.6, 88.2]]
    ],
    colorKey: [
      { key: '1', short: '1', label: 'Red',    hex: '#EF4444' },
      { key: '2', short: '2', label: 'Blue',   hex: '#38BDF8' },
      { key: '3', short: '3', label: 'Yellow', hex: '#FACC15' },
      { key: '4', short: '4', label: 'Green',  hex: '#22C55E' },
      { key: '5', short: '5', label: 'Orange', hex: '#F97316' }
    ],
    regions: [
      { id: 'kite-tl',  key: '3', label: 'Kite Top-Left',     seeds: [[67.0, 35.2]], badge: [68.8, 34.7] },
      { id: 'kite-tr',  key: '1', label: 'Kite Top-Right',    seeds: [[75.2, 34.5]], badge: [73.1, 34.3] },
      { id: 'kite-bl',  key: '1', label: 'Kite Bottom-Left',  seeds: [[69.2, 39.2]], badge: [70.4, 41.3] },
      { id: 'kite-br',  key: '3', label: 'Kite Bottom-Right', seeds: [[75.2, 38.8]], badge: [74.4, 37.9] },
      { id: 'bow-1',    key: '5', label: 'Top Kite Bow',      seeds: [[71.0, 47.0], [75.6, 46.1], [73.4, 46.7]], badge: [71.3, 47.7] },
      { id: 'bow-2',    key: '5', label: 'Middle Kite Bow',   seeds: [[74.2, 50.2], [79.1, 49.5], [76.9, 50.1]], badge: [74.8, 50.8] },
      { id: 'bow-3',    key: '5', label: 'Bottom Kite Bow',   seeds: [[76.4, 54.1], [81.0, 53.7], [79.1, 54.2]], badge: [77.0, 54.6] },
      { id: 'cloud-1',  key: '2', label: 'Big Cloud',         seeds: [[33.5, 38.0]], badge: [29.4, 38.0] },
      { id: 'cloud-2',  key: '2', label: 'Middle Cloud',      seeds: [[48.0, 42.5]], badge: [51.6, 42.6] },
      { id: 'cloud-3',  key: '2', label: 'Little Cloud',      seeds: [[65.5, 60.2]], badge: [68.6, 60.3] },
      { id: 'shirt',    key: '4', label: 'Emma’s Shirt',      seeds: [[35.5, 67.5]], badge: [38.0, 68.3] },
      { id: 'shoe-l',   key: '1', label: 'Back Sneaker',      seeds: [[21.4, 75.5]], badge: [22.3, 76.0] },
      { id: 'shoe-r',   key: '1', label: 'Front Sneaker',     seeds: [[43.4, 82.5]], badge: [44.5, 83.4] },
      { id: 'grass',    key: '4', label: 'Green Grass',       seeds: [[55.0, 86.2]], badge: [24.0, 86.3] }
    ]
  },
  {
    id: 'act-41',
    stageNum: 9,
    bookNumber: 41,
    pageNumber: 44,
    worldId: 3,
    level: 3,
    category: 'Rainbow Math',
    icon: '🌈',
    title: 'Rainbow Sum Blast',
    shortPrompt: 'Solve the sum & splash the matching rainbow paint!',
    voicePrompt: 'Stage 9! Solve each addition problem and splash the matching rainbow color onto Opa and Emma!',
    image: 'assets/pages/act-41-color-by-sum.png',
    viewport: { left: 8.5, top: 27.5, width: 82.0, height: 64.5 },
    sticker: { id: 'stk-rainbow', emoji: '🌈', name: 'Math Magician' },
    type: 'color-by-sum',
    virtualBarriers: [
      [[7.8, 24.5], [91.2, 24.5]],
      [[11.3, 89.9], [11.3, 92.2]],
      [[11.3, 92.2], [87.0, 92.2]],
      [[87.0, 90.1], [87.0, 92.2]]
    ],
    colorKey: [
      { key: '5',  short: '5',  label: 'Red',    hex: '#EF4444' },
      { key: '7',  short: '7',  label: 'Orange', hex: '#F97316' },
      { key: '9',  short: '9',  label: 'Yellow', hex: '#FACC15' },
      { key: '11', short: '11', label: 'Green',  hex: '#22C55E' },
      { key: '13', short: '13', label: 'Blue',   hex: '#38BDF8' },
      { key: '15', short: '15', label: 'Purple', hex: '#A855F7' }
    ],
    regions: [
      { id: 'rb-1',  expr: '2 + 3',  answer: 5,  key: '5',  seeds: [[34.8, 38.0]], eqPos: [54.0, 34.5] },
      { id: 'rb-2',  expr: '4 + 3',  answer: 7,  key: '7',  seeds: [[37.5, 40.2]], eqPos: [54.0, 37.8] },
      { id: 'rb-3',  expr: '6 + 3',  answer: 9,  key: '9',  seeds: [[39.0, 42.4]], eqPos: [54.0, 40.5] },
      { id: 'rb-4',  expr: '8 + 3',  answer: 11, key: '11', seeds: [[40.5, 45.2]], eqPos: [54.0, 43.8] },
      { id: 'rb-5',  expr: '10 + 3', answer: 13, key: '13', seeds: [[42.0, 48.0]], eqPos: [54.6, 46.9] },
      { id: 'sun',   expr: '5 + 4',  answer: 9,  key: '9',  seeds: [[76.8, 34.5], [71.8, 31.6], [78.0, 30.8], [83.2, 33.1], [84.6, 37.4], [82.1, 41.2], [77.0, 42.6], [68.8, 35.1]], eqPos: [76.8, 38.8] },
      { id: 'shirt', expr: '9 + 4',  answer: 13, key: '13', seeds: [[37.0, 71.2]], eqPos: [41.6, 73.5] },
      { id: 'opa',   expr: '7 + 8',  answer: 15, key: '15', seeds: [[60.5, 80.8], [54.4, 78.2], [66.8, 78.5], [52.6, 80.8], [71.6, 80.8]], eqPos: [64.8, 79.4] },
      { id: 'grass', expr: '7 + 4',  answer: 11, key: '11', seeds: [[47.0, 88.0]], eqPos: [82.8, 88.9] }
    ]
  },
  {
    id: 'act-49',
    stageNum: 10,
    bookNumber: 49,
    pageNumber: 52,
    worldId: 3,
    level: 3,
    category: 'Boss Puzzle',
    icon: '🧩',
    title: 'Cosmic Picture Sudoku',
    shortPrompt: 'Stamp Sun, Moon, Heart & Star — one per row & column!',
    voicePrompt: 'Boss Stage 10! Pick a stamp below and fill the grid so every row and column has one sun, moon, heart, and star!',
    image: 'assets/pages/act-49-picture-sudoku.png',
    viewport: { left: 15.5, top: 32.5, width: 67.5, height: 51.0 },
    sticker: { id: 'stk-sudoku', emoji: '👑', name: 'Galaxy Brain Boss' },
    type: 'picture-sudoku',
    virtualBarriers: [
      [[15.0, 22.5], [85.0, 22.5]]
    ],
    stampCrops: {
      sun:   { label: 'Sun',   x: 27.2, y: 24.4, w: 8.8, h: 7.2 },
      moon:  { label: 'Moon',  x: 39.5, y: 24.4, w: 8.0, h: 7.2 },
      heart: { label: 'Heart', x: 50.7, y: 24.7, w: 9.2, h: 6.9 },
      star:  { label: 'Star',  x: 62.4, y: 24.4, w: 8.8, h: 7.2 }
    },
    gridBox: { left: 18.6, top: 34.3, colW: 15.3, rowH: 11.825 },
    initialGrid: [
      ['star',  'heart', null,   'sun'],
      [null,    'sun',   'star', null],
      ['heart', null,    null,   'moon'],
      [null,    'moon',  'heart', null]
    ]
  },
  {
    id: 'meet-bonus',
    stageNum: 0,
    bookNumber: 0,
    pageNumber: 2,
    worldId: 0,
    level: 0,
    category: 'Art Studio',
    icon: '🎨',
    title: 'Color Opa & Emma!',
    shortPrompt: 'Give Opa & Emma your favorite colors!',
    voicePrompt: 'Welcome to the Art Pad! Color Opa and Emma with the Magic Bucket or Neat Crayon!',
    image: 'assets/pages/page-02-meet.png',
    viewport: { left: 9.5, top: 23.0, width: 81.0, height: 56.0 },
    sticker: { id: 'stk-artist', emoji: '🎨', name: 'Master Painter' },
    type: 'free-coloring',
    defaultMode: 'color',
    goalRegions: 5,
    virtualBarriers: [
      [[8.0, 22.0], [92.0, 22.0]]
    ]
  }
];
