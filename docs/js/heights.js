// How little height a half needs before parts of a game start to collide, measured by drawing every game at several
// sizes. Games that are not listed get the size they were drawn for (TALL in screen.js), and are made smaller as a whole.

const MEASURED = {
  297: `
    acetakesall achi airhockey airtraffic alleyroll allfives allfours allround
    alquerque amazons angleguess animalbests animals animalsounds 
    archery arrows atoms axethrow babyanimals backgammon badminton bagtoss ballblitz
    balloon balloontoss balloonwords barbecue basketball batter bearhunt beattap bees beetle 
    biathlon bigfinale bigfish biggerslice binaryrace blanket blobrun blobspread blocks boardbreak
    bobsled bocce bodyparts bomb bowling boxing boxsplit breakthrough bricks bridges
    briscola bubblegarden bubbles bubblewand bubblewrap bulls bumper burger cake callit campout cannonduel
    canoe cans capitals caprace cardgolf carrom castle catnap chainpop chairs checkers cheeses 
    chess chick chocolate chopsticks clobber code coinline coinstairs col colournames comets
    conkers continents copycat crabdash crane cratepush cribbage
    crokinole croquet crosslinks crossroads crosssums cubefour cupball cups curling currencies cutcake daisy
    daldos dama dara darts deadcentre derby discgolf discus dive
    dogfight domineer dominoes dominorun doodlepong dotlink dots 
    drawbridge dronepost drums duckshoot dunktank ecarte eggs elbowroom elements escoba euclid explorers
    factorchain fanorona featherduel fencing fetch fieldgoal fifteen
    fingerhold fire fireflies firefly fireworks firstcapture fishing fivechanges flag
    flashgrid flipthestack float flood flyingdisc flysnack foosball four fourkono fournotthree foxgeese
    freecell frogs futoshiki gale gamey gemduel germanwhist ghosts ginrummy giveaway
    go goalkeeper gofish golf gomoku goofspiel hackenbush 
    halma hammer hasami headcount helloworld hex hexapawn hiddenanimals
    higherlower highjump highstriker hoopshot hopscotch hopup hotair hotdice hotpotato hounds 
    hulahoop icebreak icecream iceslide idioms instruments inventors 
    isolation javelin jesonmor jigsaw joust juggle kaooa kayak kayles keepyup kinghill klondike knighthop
    knighttrail konane kono kubb laddertoss lander landmarks lanedash lanternhunt lanternrace lanterns
    lasca lasers lavabuckets leafsweep leapfrog 
    lighthouse lightup lineup loa logroll logsaw longdrive longjump losalamos ludo
    magnetball make24 mancala marathon marble marbles marshmallow maths maze mazerun
    measureit meetingpoint merge meteor mexico milkround mill minehunt mingmang
    minigolf missingletter moles months morabaraba morra mothlight
    musketeers mutorere 
    nextinline nightowl nim ninuki nonogram nonogramrace northcott notakto nothree
    numberhunt odd oddwordout opposites orbithop orderchaos
    oware paint pancake paperboat paperfootball paperplanes papersoccer
    parachute patolli pawnwar pegdrop pegduel pegs penalty 
    perfectcircle petalwords phutball pickfifteen pig pinball pingpong pinthetail pipes pishti
    planethop planets plumber plumpick polevault ponghauki pool popcorn potion pottery 
    puddlejump pumptrack push queen quickdraw racingkings 
    recycling redlight relay reversi rhymes rodeo 
    romannumerals ropeclimb roundtheedge rowing rps rubamazzo sackrace sailrace scopa
    scramble sea seedspit seega seesaw senet settemezzo shadeout shadowmatch shatranj sheep shisima
    shooter shovepenny sim simonsays sixstones skatepark ski skijump skip skipping
    slalom sling slotcars snailrace snailtrails snake snakes snap snowball soccer solidshapes sort sos
    spacewalk speed speedskating speedstack spellingbee spindarts splattherat 
    stack stargarden starshooter 
    steadyhand sticks sudoku sudokurace sumo supertic surakarta surfride sushi
    swap sweeper swingset synonyms tablut tag takeinline tanks teatiles tennis tetherball 
    thirtyone thumbwar tictactoe tiddlywinks tigers timestables toads togyz
    tops towers trafficlights trains trampoline trapcat tressette tsoro tuberace tubes tug
    tunneltime turtleflip umbrella untangle ur vectorrace
    velodrome viking vines volley waiter wallclimb washing water watergun weekday weighin
    wheelie whichkind wildttt wordhalves wordhuntrace words worldclocks
    worldfood worm xiangqi yote `,
  331: `
    pondrescue pinwheel warmercolder
    arm balloonorder biggestsum bottleflip bugloop catapult claw colorclash colourmix
    cornertiles dicepoker dig dinonest dodgem dominochain echopads exactchange fairshare
    garbage goatbridge grillflip handslap jaguar kites knightswap mailsort nailit neutron numberline
    onestroke paintshop palace photofinish pizzaspin primepick pumpkincart rainbowrow raincloud 
    sandcastle sevens shotput sunflower tollgate tunnelrace twinkeys typeit unitedlands untanglerace whatsgone`,
  365: `
    hanoi postround fishschool hedgetrim lasso hookaduck
    balance batting bounceguess boxrace bridgerace clearview clocktime coincount conductor cookiecutter
    countsides cowlift craterace crazyeights cubecount cutwire dialit digdown dominohunt durak
    elevator ferriswheel fishtanks fivequeens flags followthearrows foxholes fractionpie fullbus 
    gearshift geartrain goodmushrooms honey hotspring hurdles icefishing jacks kingscorner knockoutwhist lampcross
    lemonade letterhunt levellift liarsdice lingerlonger littleislands loop 
    nextdouble numbertrail offyougo oldmaid paperpile patiencerace pearldive pictureswap
    pillowfight pinata pinchfit platformstop rightkey ringgates rings rulerdrop saleprice 
    shipcaptain silentbeat skyline snakecount starsystems steppingstones sunbeam tenseconds
    thermometers thinice threejugs tilttable timegap triplejump twentyone twins 
    villageroads weightlift whichwaynow windowwash windsurf wrongwayround yut`,
  385: `
    applebob blacklady bothhands boxthem broombalance buzzwire ceilingrun compass crossrace darkmaze dicetumble
    eggspoon fakecoin fleetcount fruitsums gauge harbour horseshoes inkline 
    lawnmower leakyboat letterbyletter limbo linkrace longestrope longscarf loopbot lostluggage
    matchsticks mateinone mirrorclock mirrortrace mirrortwins missingpiece overedge pearlloop perfecttoast
    periscope photosafari pilesplit plugin pogo radarroom ringfence rocketlaunch rocketrings rubberband rush
    sandtimers shut sixteensoldiers slant snowplough spliteven starknight 
    strikeapose tangledkites tightrope turtledash wherewasit yacht zipline`,
}
/** Air between the two sides, on top of what was measured. */
const AIR = 10

export const HEIGHTS = Object.fromEntries(Object.entries(MEASURED).flatMap(([h, names]) => names.trim().split(/\s+/).map(name => [name, Number(h) + AIR])))
