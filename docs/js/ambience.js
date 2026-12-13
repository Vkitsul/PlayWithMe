// Little things drifting over a game's scenery: butterflies, petals, cloud shadows, bubbles... Everything is a
// pure function of time, so there is nothing to update or clean up.

import { C } from './draw.js'

/** What drifts over each game (by file name in games/). */
export const MOOD = {
  soccer: 'clouds', basketball: 'clouds', minigolf: 'butterflies', archery: 'butterflies', moles: 'butterflies',
  sumo: 'petals', tug: 'leaves', quickdraw: 'leaves', tanks: 'dust', sea: 'bubbles', snake: 'stars', fishing: 'ripples',
  bomb: 'stars', curling: 'snow', rush: 'stars', drums: 'stars', maze: 'leaves', loop: 'clouds',
  chess: 'glow', checkers: 'glow', reversi: 'glow', four: 'stars', mancala: 'leaves', dots: 'glow', tictactoe: 'stars',
  pairs: 'glow', mill: 'leaves', push: 'stars', gomoku: 'petals', pool: 'glow',
  pinball: 'stars', sheep: 'butterflies', cake: 'petals', copycat: 'stars', cups: 'glow', darts: 'dust', backgammon: 'leaves', hex: 'glow',
  volley: 'clouds', frogs: 'butterflies', penalty: 'clouds', meteor: 'stars', balloon: 'petals', ski: 'snow', ludo: 'glow', go: 'leaves', chocolate: 'butterflies',
  bubbles: 'bubbles', castle: 'clouds', skipping: 'butterflies', rowing: 'clouds', eggs: 'butterflies', icebreak: 'snow', odd: 'stars', shut: 'glow', halma: 'leaves', viking: 'glow',
  sling: 'petals', foosball: 'stars', dogfight: 'clouds', plates: 'petals', honey: 'leaves', rings: 'petals', rps: 'petals', maths: 'stars', ur: 'glow', konane: 'leaves',
  snowball: 'snow', joust: 'petals', slide: 'glow', lander: 'stars', burger: 'bubbles', tightrope: 'petals', bocce: 'butterflies', marbles: 'leaves', surakarta: 'glow', domineer: 'butterflies',
  boxing: 'stars', flag: 'butterflies', claw: 'stars', pipes: 'bubbles', ghosts: 'dust', trains: 'clouds', sort: 'petals', dominoes: 'glow', flood: 'bubbles', fanorona: 'dust',
  tops: 'dust', sushi: 'petals', safe: 'glow', vines: 'leaves', potion: 'bubbles', arm: 'stars', bricks: 'stars', xiangqi: 'petals', nim: 'glow', tigers: 'leaves',
  blocks: 'butterflies', mazerun: 'leaves', merge: 'petals', shooter: 'clouds', swap: 'petals', chick: 'butterflies', float: 'leaves', worm: 'butterflies', golf: 'glow', tubes: 'bubbles',
  plumber: 'butterflies', sweeper: 'butterflies', sudoku: 'glow', nonogram: 'glow', fifteen: 'glow', lanterns: 'stars', pegs: 'leaves', code: 'glow',
  washing: 'clouds', digdown: 'dust', sandwiches: 'bubbles', halves: 'dust', daldos: 'ripples',
  callit: 'petals', hostcities: 'dust', bothways: 'ripples', headslegs: 'butterflies', straighthome: 'dust',
  tollgate: 'dust', wreckingball: 'dust', starsystems: 'stars', elbowroom: 'butterflies', dablot: 'snow',
  lingerlonger: 'petals', chemistry: 'bubbles', headtotoe: 'dust', lastdigit: 'clouds', howold: 'petals',
  stripes: 'ripples', icecream: 'bubbles', clearview: 'butterflies', mothlight: 'glow', nothree: 'dust',
  palace: 'petals', whichdoctor: 'dust', onboard: 'ripples', roundfield: 'butterflies', payday: 'dust',
  snowplough: 'snow', nextdouble: 'petals', lemonade: 'butterflies', goatbridge: 'clouds', dicechess: 'leaves',
  takeinline: 'leaves', colournames: 'petals', wearit: 'dust', milestogo: 'dust', pagetopage: 'leaves',
  pondrescue: 'ripples', overedge: 'leaves', littleislands: 'ripples', chameleon: 'butterflies', giveawaychess: 'dust',
  truc: 'dust', sportstalk: 'dust', starpictures: 'stars', handshakes: 'leaves', middlenumber: 'butterflies',
  radarroom: 'stars', lostluggage: 'dust', weighrows: 'dust', daynight: 'stars', knockoutwhist: 'leaves',
  tapalempat: 'leaves', fahrenheit: 'snow', mirrorlines: 'petals', cornersum: 'dust', femaleanimals: 'butterflies',
  turtledash: 'clouds', perfecttoast: 'dust', fishtanks: 'bubbles', twobytwo: 'dust', sixteensoldiers: 'leaves',
  unitedlands: 'ripples', measures: 'dust', workplaces: 'clouds', zeros: 'dust', clockhands: 'clouds',
  conductor: 'petals', grillflip: 'butterflies', sandtimers: 'dust', lenchoa: 'dust', losalamos: 'dust',
  fruitsums: 'dust', fromthefront: 'dust', radioalphabet: 'clouds', anniversaries: 'petals', nextbus: 'clouds',
  knightswap: 'petals', platformstop: 'clouds', raincloud: 'butterflies', allfives: 'dust', serpents: 'dust',
  hiddenspots: 'dust', matchsticks: 'dust', nationalflowers: 'butterflies', romannames: 'leaves', fuel: 'dust',
  slant: 'butterflies', drawbridge: 'clouds', cowlift: 'glow', kingscorner: 'dust', upsidedown: 'dust',
  legs: 'leaves', whichwaynow: 'leaves', deserts: 'dust', plantparts: 'dust', mapscale: 'clouds',
  thermometers: 'snow', ninearound: 'bubbles', neighbours: 'butterflies', roundmaze: 'petals', cribbage: 'dust',
  garbage: 'dust', foldcube: 'dust', waycount: 'leaves', bones: 'dust', daysbetween: 'clouds',
  drawagain: 'petals', reelin: 'ripples', snakecount: 'leaves', blacklady: 'dust', longestrope: 'dust',
  triangles: 'petals', barchart: 'butterflies', greekletters: 'leaves', relatives: 'petals', recipe: 'dust',
  fleetcount: 'ripples', jumpmaze: 'petals', goofspiel: 'dust', queensknights: 'dust', coincount: 'glow',
  bounceguess: 'glow', mirrorclock: 'dust', mythical: 'glow', statecapitals: 'dust', fractionof: 'petals',
  ringfence: 'butterflies', villageroads: 'butterflies', letterbyletter: 'clouds', moonshot: 'stars', jaguar: 'leaves',
  allfours: 'dust', museums: 'glow', coloursabroad: 'petals', rowsum: 'dust', nextprime: 'ripples',
  pearlloop: 'ripples', dominohunt: 'dust', sizeitup: 'petals', webspinner: 'butterflies', coganh: 'leaves',
  ecarte: 'dust', airports: 'clouds', pastashapes: 'dust', odds: 'glow', minustimes: 'snow',
  inkline: 'leaves', boxthem: 'butterflies', spliteven: 'butterflies', inkout: 'leaves', crossrace: 'dust',
  bearhunt: 'leaves', prefixes: 'ripples', spacewhat: 'stars', winds: 'clouds', till: 'petals',
  planetshield: 'stars', peekaboo: 'petals', wantedblob: 'petals', linkrace: 'bubbles', starplot: 'butterflies',
  fewdiscs: 'dust', firsts: 'snow', nationalanimals: 'leaves', phrasal: 'leaves', shorten: 'petals',
  balloonorder: 'clouds', sockpairs: 'clouds', echodive: 'bubbles', boxrace: 'butterflies', sixtysix: 'dust',
  pawnwar: 'dust', idioms: 'petals', musicwords: 'glow', volcanoes: 'dust', bestbuy: 'leaves',
  tunein: 'glow', twodials: 'stars', rainbowrow: 'clouds', mateinone: 'leaves', twentyfour: 'dust',
  durak: 'dust', trees: 'leaves', teamsize: 'dust', addfractions: 'dust', boxvolume: 'clouds',
  bridgerace: 'ripples', futorace: 'leaves', hotspring: 'snow', bothhands: 'glow', straightline: 'dust',
  pretwa: 'dust', starsigns: 'stars', twomeanings: 'butterflies', halfway: 'ripples', doubleit: 'petals',
  photofinish: 'dust', magicsquare: 'glow', camprace: 'leaves', hanoi: 'butterflies', rocketrings: 'stars',
  shatranj: 'dust', explorers: 'leaves', cheeses: 'dust', missingfactor: 'clouds', trianglearea: 'bubbles',
  postround: 'butterflies', fishschool: 'bubbles', tunneltime: 'leaves', cornertiles: 'dust', fullbus: 'clouds',
  watermelon: 'petals', unorin: 'clouds', moons: 'stars', roundtheedge: 'butterflies', uptothousand: 'leaves',
  lastletter: 'leaves', numberbricks: 'dust', mirrortwins: 'butterflies', tangledkites: 'clouds', stargazer: 'stars',
  doubleup: 'butterflies', festivals: 'petals', intonouns: 'stars', mixednumbers: 'dust', abouthowmuch: 'glow',
  darkmaze: 'glow', broombalance: 'dust', wherewasit: 'dust', flipthestack: 'dust', xmarks: 'ripples',
  mexico: 'petals', oddwordout: 'glow', bridgewords: 'ripples', brackets: 'bubbles', dartsums: 'glow',
  pumpkincart: 'leaves', numbermachine: 'glow', missingpiece: 'petals', secretmessage: 'glow', hedgetrim: 'butterflies',
  acetakesall: 'petals', thankyou: 'glow', oldnames: 'ripples', dividesby: 'glow', outofahundred: 'dust',
  sunbeam: 'butterflies', wordsteps: 'dust', skyline: 'clouds', airtraffic: 'clouds', boomerang: 'dust',
  escoba: 'petals', howmany: 'bubbles', littlewords: 'glow', hiddenanimals: 'leaves', leapyear: 'ripples',
  ferryacross: 'ripples', shoppinglist: 'dust', numbertrail: 'leaves', wrongwayround: 'glow', followthearrows: 'butterflies',
  nineholes: 'petals', ologies: 'bubbles', bigcities: 'glow', centuries: 'petals', hourparts: 'leaves',
  dialit: 'glow', typeit: 'dust', dominochain: 'petals', sightread: 'stars', paperpile: 'dust',
  pishti: 'petals', famouspairs: 'glow', animalclass: 'bubbles', dances: 'stars', movethepoint: 'snow',
  goodmushrooms: 'leaves', threejugs: 'petals', fivequeens: 'petals', cookiecutter: 'dust', exactly: 'glow',
  cardgolf: 'butterflies', backwards: 'glow', novowels: 'dust', gemstones: 'stars', digitsum: 'glow',
  bookorder: 'dust', loopshift: 'glow', strikeapose: 'stars', rulerdrop: 'dust', harbour: 'ripples',
  sos: 'dust', countabroad: 'leaves', whichkind: 'glow', righttool: 'petals', twounknowns: 'glow',
  dotdash: 'ripples', starknight: 'stars', offyougo: 'butterflies', pictureswap: 'leaves', mapmaker: 'glow',
  picaria: 'dust', lakes: 'ripples', dogbreeds: 'petals', animalbests: 'leaves', ratios: 'glow',
  buzzwire: 'glow', paintshop: 'bubbles', dicetumble: 'dust', rubberband: 'glow', settheclock: 'dust',
  gofish: 'ripples', worldclocks: 'stars', spokenthere: 'glow', solidshapes: 'stars', meetingpoint: 'leaves',
  puddlejump: 'leaves', gongrings: 'petals', penguinslide: 'snow', fakecoin: 'dust', countup: 'petals',
  coinstairs: 'glow', likeafox: 'leaves', storyfolk: 'stars', whichsign: 'bubbles', allround: 'butterflies',
  twins: 'glow', ladderlines: 'glow', snailtrails: 'butterflies', rightkey: 'dust', bugloop: 'petals',
  trapcat: 'leaves', islands: 'ripples', goodbetter: 'petals', pastnoon: 'clouds', shareout: 'glow',
  longscarf: 'snow', tilttable: 'dust', whatsgone: 'petals', chainpop: 'bubbles', butterfly: 'butterflies',
  germanwhist: 'leaves', phobias: 'glow', madefrom: 'dust', findx: 'dust', commonfactor: 'glow',
  steppingstones: 'ripples', deadcentre: 'petals', ringgates: 'stars', crabdash: 'dust', plugin: 'glow',
  doubletake: 'butterflies', nationalities: 'petals', greekgods: 'clouds', powers: 'stars', remainders: 'petals',
  foxholes: 'leaves', lanternhunt: 'glow', paperpunch: 'dust', letterrain: 'clouds', ceilingrun: 'glow',
  pegduel: 'butterflies', sportskit: 'dust', overthepond: 'clouds', squareroots: 'leaves', lateron: 'dust',
  maketen: 'glow', milkround: 'butterflies', geartrain: 'dust', bankshot: 'bubbles', lineup: 'petals',
  knighttrail: 'dust', composers: 'glow', shortforms: 'petals', dozens: 'dust', units: 'bubbles',
  dinonest: 'leaves', dronepost: 'clouds', cutwire: 'glow', packit: 'dust', onestroke: 'dust',
  thirtyone: 'dust', mountains: 'snow', beginnings: 'petals', thirdangle: 'dust', howfast: 'dust',
  dominorun: 'dust', planethop: 'stars', bigfinale: 'glow', leakyboat: 'ripples', quarterturn: 'bubbles',
  squaretake: 'dust', silentletters: 'glow', bodyparts: 'dust', averages: 'bubbles', floorarea: 'dust',
  thinice: 'snow', levellift: 'glow', weighin: 'leaves', oddshade: 'glow', mostdots: 'ripples',
  daisy: 'butterflies', rivers: 'ripples', wordhalves: 'butterflies', percentof: 'glow', findthegap: 'leaves',
  loopbot: 'dust', lampcross: 'glow', bubblegarden: 'butterflies', silentbeat: 'glow', gearshift: 'dust',
  catnap: 'dust', authors: 'leaves', inventors: 'bubbles', soundalikes: 'butterflies', belowzero: 'snow',
  doodlepong: 'dust', periscope: 'bubbles', pinchfit: 'ripples', zipline: 'leaves', lavabuckets: 'glow',
  euclid: 'glow', painters: 'dust', worldfood: 'dust', animalhomes: 'leaves', timesfirst: 'leaves',
  waiter: 'dust', blanket: 'butterflies', crane: 'dust', ballblitz: 'bubbles', twinkeys: 'glow',
  plumpick: 'leaves', proverbs: 'leaves', currencies: 'glow', instruments: 'dust', decimals: 'bubbles',
  featherduel: 'clouds', magnetball: 'dust', elevator: 'clouds', tunnelrace: 'dust', photosafari: 'butterflies',
  factorchain: 'glow', helloworld: 'clouds', landmarks: 'dust', elements: 'bubbles', planets: 'stars',
  rocketlaunch: 'stars', windsurf: 'ripples', pumptrack: 'dust', spiderdrop: 'leaves', months: 'petals',
  jobs: 'clouds', animalgroups: 'butterflies', recycling: 'leaves', halfit: 'stars', squarenumbers: 'glow',
  lasso: 'dust', pinwheel: 'petals', snorkel: 'bubbles', nightowl: 'glow', sandcastle: 'dust',
  synonyms: 'leaves', colourmix: 'butterflies', continents: 'clouds', timestables: 'stars', missingletter: 'petals',
  hookaduck: 'ripples', splattherat: 'dust', bubblewand: 'bubbles', paperboat: 'leaves', spacewalk: 'stars',
  flags: 'clouds', plurals: 'petals', pasttense: 'leaves', animalsounds: 'butterflies', rhymes: 'stars',
  makyek: 'glow', ginrummy: 'glow', simonsays: 'butterflies', pillowfight: 'stars', capitals: 'clouds',
  opposites: 'stars', babyanimals: 'butterflies', spellingbee: 'petals', largestfraction: 'stars', roundit: 'dust',
  snort: 'butterflies', rubamazzo: 'glow', fairshare: 'stars', lawnmower: 'butterflies', mirrortrace: 'snow',
  ferriswheel: 'glow', dicetotal: 'stars', biggestsum: 'stars', measureit: 'dust', countsides: 'petals',
  tressette: 'glow', oldmaid: 'glow', jellyjar: 'bubbles', goalkeeper: 'leaves', umbrella: 'ripples',
  highjump: 'dust', fractionpie: 'stars', angleguess: 'stars', tallymarks: 'dust', saleprice: 'butterflies',
  racewalk: 'dust', applebob: 'bubbles', pinthetail: 'glow', warmercolder: 'dust', windowwash: 'bubbles',
  parkit: 'dust', timegap: 'stars', primepick: 'stars', weekday: 'butterflies', gauge: 'dust',
  sevens: 'glow', tennis: 'dust', swimrace: 'bubbles', perfectcircle: 'stars', yoyo: 'glow',
  sunflower: 'butterflies', cubecount: 'stars', nextinline: 'stars', romannumerals: 'petals', gridspot: 'leaves',
  tablut: 'snow', numberline: 'stars', yacht: 'glow', higherlower: 'glow', skatepark: 'dust',
  compass: 'dust', triplejump: 'dust', flyingdisc: 'leaves', biggerslice: 'petals', barbecue: 'dust',
  briscola: 'glow', settemezzo: 'glow', relay: 'dust', marathon: 'leaves', boardbreak: 'petals',
  batting: 'dust', bubblewrap: 'bubbles', clocktime: 'stars', exactchange: 'glow', balance: 'stars',
  morabaraba: 'dust', scopa: 'glow', tuberace: 'bubbles', pathsum: 'stars', catapult: 'leaves',
  popcorn: 'glow', kayak: 'ripples', shotput: 'dust', speedskating: 'snow', horseshoes: 'dust',
  kinghill: 'dust', fournotthree: 'petals', polevault: 'dust', icefishing: 'snow', cannonduel: 'leaves',
  echopads: 'stars', shadowmatch: 'dust', surfride: 'bubbles', limbo: 'glow', hotpotato: 'leaves',
  threechecks: 'dust', togyz: 'dust', liarsdice: 'glow', wordhuntrace: 'petals', lighthouse: 'stars',
  mailsort: 'dust', velodrome: 'dust', biathlon: 'snow', pottery: 'dust', alleyroll: 'glow',
  racingkings: 'dust', giveaway: 'dust', firstcapture: 'petals', binaryrace: 'stars', highstriker: 'glow',
  watergun: 'bubbles', sailrace: 'ripples', discus: 'butterflies', axethrow: 'leaves', crossroads: 'dust',
  gale: 'glow', laukatakati: 'dust', blackpath: 'glow', craterace: 'dust', fivechanges: 'butterflies',
  javelin: 'butterflies', firefly: 'stars', bobsled: 'snow', trampoline: 'glow', parachute: 'clouds',
  trafficlights: 'glow', cutcake: 'dust', oware: 'dust', sixstones: 'petals', untanglerace: 'glow',
  patiencerace: 'glow', canoe: 'ripples', lavahop: 'glow', longdrive: 'butterflies', pourit: 'bubbles',
  leapfrog: 'dust', dama: 'dust', twentyone: 'glow', letterhunt: 'petals', kaooa: 'dust',
  weightlift: 'dust', tenseconds: 'stars', goldfish: 'bubbles', pizzaspin: 'glow', ropeclimb: 'dust',
  isolation: 'clouds', coinline: 'butterflies', minehunt: 'butterflies', ninuki: 'dust', musketeers: 'leaves',
  fetch: 'butterflies', caprace: 'leaves', logsaw: 'leaves', lanedash: 'dust', lanternrace: 'stars',
  paperplanes: 'clouds', pogo: 'butterflies', badminton: 'dust', discgolf: 'leaves', tetherball: 'leaves',
  crokinole: 'dust', laddertoss: 'butterflies', skijump: 'stars', longjump: 'dust', gemduel: 'stars',
  croquet: 'butterflies', kubb: 'leaves', snowman: 'stars', fieldgoal: 'leaves', nonogramrace: 'dust',
  papersoccer: 'dust', vectorrace: 'dust', patolli: 'leaves', crazyeights: 'dust', phutball: 'butterflies',
  hopscotch: 'leaves', hotair: 'clouds', wheelie: 'dust', nailit: 'dust', cupball: 'butterflies',
  hotdice: 'dust', dicepoker: 'dust', turtleflip: 'butterflies', mingmang: 'stars', fourkono: 'leaves',
  veggiechop: 'dust', juggle: 'stars', derby: 'stars', speedstack: 'dust', pearldive: 'bubbles',
  crosslinks: 'bubbles', bulls: 'dust', chopsticks: 'dust', morra: 'leaves', pilesplit: 'bubbles',
  seesaw: 'butterflies', spindarts: 'dust', duckshoot: 'stars', snailrace: 'butterflies', swingset: 'leaves',
  lasca: 'dust', gamey: 'bubbles', coinslide: 'stars', cram: 'dust', pickfifteen: 'dust',
  sackrace: 'butterflies', cans: 'stars', paperfootball: 'dust', chairs: 'stars', dunktank: 'bubbles',
  wildttt: 'dust', hexapawn: 'dust', foxgeese: 'leaves', treblecross: 'butterflies', tsoro: 'dust',
  pinata: 'stars', fingerhold: 'clouds', leafsweep: 'leaves', balloontoss: 'bubbles', marshmallow: 'stars',
  seedspit: 'butterflies', sudokurace: 'dust', senet: 'dust', neutron: 'stars', col: 'leaves',
  hulahoop: 'stars', eggspoon: 'butterflies', beetle: 'leaves', shipcaptain: 'ripples', yote: 'dust',
  jesonmor: 'dust', orderchaos: 'petals', cubefour: 'dust', hackenbush: 'butterflies', ponghauki: 'petals',
  steadyhand: 'stars', jacks: 'bubbles', conkers: 'leaves', snakes: 'dust', atoms: 'glow',
  blobspread: 'petals', dodgem: 'clouds', shisima: 'leaves', notakto: 'dust', northcott: 'dust',
  arrows: 'glow', redlight: 'butterflies', bottleflip: 'dust', bagtoss: 'leaves', towers: 'dust',
  achi: 'leaves', kono: 'petals', kayles: 'dust', queen: 'stars', toads: 'ripples',
  airhockey: 'glow', carrom: 'dust', speed: 'stars', hasami: 'petals', mutorere: 'leaves',
  animals: 'leaves', supertic: 'stars', tiddlywinks: 'petals', thumbwar: 'dust', snap: 'glow', crosssums: 'glow', make24: 'stars', stargarden: 'butterflies', slalom: 'snow', comets: 'stars',
  handslap: 'leaves', sticks: 'butterflies', shovepenny: 'glow', pig: 'glow', clobber: 'petals', campout: 'leaves', shadeout: 'petals', untangle: 'glow', petalwords: 'petals', orbithop: 'stars',
  slotcars: 'dust', flysnack: 'ripples', fencing: 'petals', flashgrid: 'glow', loa: 'leaves', boxsplit: 'petals', futoshiki: 'leaves', pegdrop: 'stars', wallclimb: 'leaves', fireworks: 'stars',
  tag: 'butterflies', batter: 'clouds', numberhunt: 'stars', scramble: 'petals', breakthrough: 'glow', freecell: 'leaves', cratepush: 'dust', lightup: 'glow', beattap: 'stars', fireflies: 'glow',
  hurdles: 'butterflies', pancake: 'bubbles', colorclash: 'stars', headcount: 'petals', amazons: 'leaves', bridges: 'bubbles', iceslide: 'snow', blobrun: 'butterflies', starshooter: 'stars', keepyup: 'leaves',
  rodeo: 'dust', hammer: 'butterflies', water: 'bubbles', dara: 'glow', sim: 'stars', pyramid: 'leaves', balloonwords: 'clouds', hoopshot: 'stars', knighthop: 'petals', jigsaw: 'glow',
  bigfish: 'bubbles', bumper: 'stars', dig: 'butterflies', alquerque: 'glow', seega: 'dust', klondike: 'leaves', teatiles: 'petals', words: 'glow', dotlink: 'stars', marble: 'leaves',
  kites: 'clouds', logroll: 'ripples', fire: 'dust', dive: 'bubbles', skip: 'butterflies', bees: 'butterflies', lasers: 'stars', hounds: 'leaves', shogi: 'petals', yut: 'petals',
}

const COUNT = { clouds: 3, butterflies: 3, petals: 9, leaves: 6, dust: 10, bubbles: 12, stars: 16, snow: 22, glow: 10, ripples: 8 }
const TAU = Math.PI * 2
/** A fixed "random" number from 0 to 1 for particle `i`. */
const seed = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return v - Math.floor(v)
}
const wrap = (v, size) => ((v % size) + size) % size

export function drawAmbience(ctx, kind, w, h, t) {
  const n = COUNT[kind] ?? 0
  for (let i = 0; i < n; i++) {
    const a = seed(i, 1), b = seed(i, 2), c = seed(i, 3)
    ctx.save()
    DRAW[kind](ctx, w, h, t, a, b, c, i)
    ctx.restore()
  }
}

const dot = (ctx, x, y, r) => {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

const DRAW = {
  // Soft shadows of clouds passing overhead.
  clouds(ctx, w, h, t, a, b, c) {
    const x = wrap(a * (w + 300) + t * (9 + c * 6), w + 300) - 150, y = b * h
    ctx.fillStyle = 'rgba(20,20,60,0.075)'
    ctx.beginPath()
    for (const [dx, dy, r] of [[0, 0, 46], [50, 10, 36], [-48, 12, 34], [16, -26, 36], [-22, -18, 30]]) {
      ctx.moveTo(x + dx + r, y + dy)
      ctx.arc(x + dx, y + dy, r, 0, TAU)
    }
    ctx.fill()
  },
  butterflies(ctx, w, h, t, a, b, c, i) {
    const x = w * (0.5 + 0.52 * Math.sin(t * (0.16 + c * 0.1) + a * TAU)), y = h * (0.5 + 0.46 * Math.sin(t * (0.21 + a * 0.1) + b * TAU)) + Math.sin(t * 5 + i) * 6
    ctx.translate(x, y)
    ctx.rotate(Math.sin(t * 0.7 + i * 2) * 1.4)
    const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + i))
    ctx.fillStyle = ['#FF9EB8', '#FFC93D', '#9AD0FF'][i % 3]
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 1.6
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(s * 5.5 * flap, -3, 5.5 * flap, 6.5, s * 0.5, 0, TAU)
      ctx.ellipse(s * 4 * flap, 5, 4 * flap, 4.5, 0, 0, TAU)
      ctx.fill()
      ctx.stroke()
    }
    ctx.fillStyle = C.ink
    ctx.fillRect(-1.2, -6, 2.4, 13)
  },
  petals(ctx, w, h, t, a, b, c, i) { flutter(ctx, w, h, t, a, b, c, i, ['#FFB7CE', '#FFD3E0'], 5, 3) },
  leaves(ctx, w, h, t, a, b, c, i) { flutter(ctx, w, h, t, a, b, c, i, ['#E98B3A', '#F2B64A', '#7DBB5A'], 7, 3.4) },
  dust(ctx, w, h, t, a, b, c) {
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t + a * TAU)
    ctx.fillStyle = '#FFF3D0'
    dot(ctx, wrap(a * w + t * (18 + c * 20), w), b * h + Math.sin(t * 0.8 + c * TAU) * 14, 1.5 + c * 2)
  },
  bubbles(ctx, w, h, t, a, b, c) {
    // From the middle outwards, so neither player sees them "fall".
    const k = wrap(b + t * (0.04 + c * 0.04), 1), dir = a < 0.5 ? -1 : 1
    ctx.globalAlpha = 0.5 * Math.sin(k * Math.PI)
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(wrap(a * 7.3, 1) * w + Math.sin(t * 1.6 + c * TAU) * 8, h / 2 + dir * k * h * 0.5, 2.5 + c * 5, 0, TAU)
    ctx.stroke()
  },
  stars(ctx, w, h, t, a, b, c) {
    const s = Math.max(0, Math.sin(t * (0.8 + c) + a * TAU)) * (2.5 + c * 3)
    ctx.translate(a * w, b * h)
    ctx.globalAlpha = 0.5
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    for (let k = 0; k < 8; k++) ctx.lineTo(Math.cos(k * Math.PI / 4) * (k % 2 ? s * 0.35 : s), Math.sin(k * Math.PI / 4) * (k % 2 ? s * 0.35 : s))
    ctx.closePath()
    ctx.fill()
  },
  snow(ctx, w, h, t, a, b, c) {
    ctx.globalAlpha = 0.75
    ctx.fillStyle = '#FFFFFF'
    dot(ctx, wrap(a * w + t * (14 + c * 12) + Math.sin(t + b * TAU) * 10, w), wrap(b * h + Math.sin(t * 0.5 + a * TAU) * 30, h), 1.4 + c * 2.2)
  },
  glow(ctx, w, h, t, a, b, c) {
    ctx.globalAlpha = 0.1 + 0.1 * Math.sin(t * 0.9 + a * TAU)
    ctx.fillStyle = '#FFF6D8'
    dot(ctx, a * w + Math.sin(t * 0.3 + b * TAU) * 16, b * h + Math.cos(t * 0.26 + c * TAU) * 16, 2 + c * 4)
  },
  ripples(ctx, w, h, t, a, b, c) {
    const k = wrap(c + t * 0.22, 1)
    ctx.globalAlpha = 0.4 * (1 - k)
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(a * w, h * (0.2 + b * 0.6), 4 + k * 22, 2 + k * 12, 0, 0, TAU)
    ctx.stroke()
  },
}

function flutter(ctx, w, h, t, a, b, c, i, colors, rx, ry) {
  ctx.translate(wrap(a * w + t * (12 + c * 12), w + 20) - 10, b * h + Math.sin(t * 0.7 + c * TAU) * 26)
  ctx.rotate(t * (0.6 + c) + i)
  ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + i)))
  ctx.globalAlpha = 0.85
  ctx.fillStyle = colors[i % colors.length]
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU)
  ctx.fill()
}
