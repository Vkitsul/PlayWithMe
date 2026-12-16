// How little height a half needs before parts of a game start to collide, measured by drawing every game at several
// sizes. Games that are not listed get the size they were drawn for (TALL in screen.js), and are made smaller as a whole.

const MEASURED = {
  297: `
    abouthowmuch acetakesall achi addfractions airhockey airports airtraffic alleyroll allfives allfours allround
    alquerque amazons angleguess animalbests animalclass animalgroups animalhomes animals animalsounds anniversaries
    archery arrows atoms authors averages axethrow babyanimals backgammon backwards badminton bagtoss ballblitz
    balloon balloontoss balloonwords barbecue basketball batter bearhunt beattap bees beetle beginnings belowzero
    bestbuy biathlon bigcities bigfinale bigfish biggerslice binaryrace blanket blobrun blobspread blocks boardbreak
    bobsled bocce bodyparts bomb bones boomerang bothhands bothways bowling boxing boxsplit boxvolume brackets
    breakthrough bricks bridges bridgewords briscola bubblegarden bubbles bubblewand bubblewrap bulls bumper burger
    cake callit campout cannonduel canoe cans capitals caprace cardgolf carrom castle catnap ceilingrun centuries
    chainpop chairs checkers cheeses chemistry chess chick chocolate chopsticks clobber code coganh coinline
    coinstairs col colournames coloursabroad comets commonfactor composers conkers continents copycat cornersum
    countabroad crabdash cram crane cratepush cribbage crokinole croquet crosslinks crossroads crosssums cubefour
    cupball cups curling currencies cutcake dablot daisy daldos dama dances dara darts dartsums daysbetween deadcentre
    decimals derby deserts digitsum discgolf discus dive dividesby dogbreeds dogfight domineer dominoes dominorun
    doodlepong dotlink dots doubleit doubletake doubleup dozens drawbridge dronepost drums duckshoot dunktank ecarte
    eggs elbowroom elements escoba euclid explorers factorchain fahrenheit famouspairs fanorona featherduel
    femaleanimals fencing festivals fetch fieldgoal fifteen findthegap findx fingerhold fire fireflies firefly
    fireworks firstcapture firsts fishing fishschool fivechanges flag flashgrid flipthestack float flood floorarea
    flyingdisc flysnack foosball four fourkono fournotthree foxgeese foxholes fractionof freecell frogs fuel futoshiki
    gale gamey gearshift gemduel gemstones germanwhist ghosts ginrummy giveaway giveawaychess go goalkeeper gofish
    golf gomoku goodbetter goofspiel greekgods greekletters hackenbush halfit halfway halma hammer handshakes hasami
    headcount headslegs headtotoe helloworld hex hexapawn hiddenanimals higherlower highjump highstriker hoopshot
    hopscotch hopup hostcities hotair hotdice hotpotato hounds hourparts howfast howmany howold hulahoop icebreak
    icecream iceslide idioms instruments intonouns inventors islands isolation javelin jesonmor jigsaw jobs joust
    juggle kaooa kayak kayles keepyup kinghill klondike knighthop knighttrail konane kono kubb laddertoss lakes lander
    landmarks lanedash lanternhunt lanternrace lanterns largestfraction lasca lasers lasso lastdigit lateron
    laukatakati lavabuckets leafsweep leapfrog leapyear lenchoa letterrain lighthouse lightup likeafox lineup
    littlewords loa logroll logsaw longdrive longjump losalamos ludo madefrom magnetball make24 makyek mancala
    mapscale marathon marble marbles marshmallow maths maze mazerun measureit measures meetingpoint merge meteor
    mexico middlenumber milestogo milkround mill minehunt mingmang minigolf minustimes missingfactor missingletter
    mixednumbers moles months moons morabaraba morra mothlight mountains movethepoint museums musicwords musketeers
    mutorere mythical nationalanimals nationalflowers nationalities nextinline nextprime nightowl nim nineholes ninuki
    nonogram nonogramrace northcott notakto nothree novowels numberbricks numberhunt odd odds oddwordout oldnames
    ologies onboard opposites orbithop orderchaos outofahundred overthepond oware pagetopage paint painters pancake
    paperboat paperfootball paperplanes papersoccer parachute pastashapes pastnoon pasttense patolli pawnwar payday
    pegdrop pegduel pegs penalty percentof perfectcircle petalwords phobias photosafari phrasal phutball picaria
    pickfifteen pig pillowfight pinball pingpong pinthetail pipes pishti planethop planets planetshield plantparts
    plumber plumpick plurals pogo polevault pondrescue ponghauki pool popcorn potion pottery pourit powers prefixes
    pretwa proverbs puddlejump pumptrack push queen queensknights quickdraw racingkings radioalphabet ratios recipe
    recycling redlight relatives relay remainders reversi rhymes righttool rivers rocketlaunch rodeo romannames
    romannumerals ropeclimb roundfield roundit roundtheedge rowing rowsum rps rubamazzo sackrace sailrace sandcastle
    scopa scramble sea seedspit seega seesaw senet serpents settemezzo shadeout shadowmatch shareout shatranj sheep
    shisima shooter shorten shortforms shovepenny silentletters sim simonsays sixstones skatepark ski skijump skip
    skipping slalom sling slotcars snailrace snailtrails snake snakes snap snort snowball soccer sockpairs solidshapes
    sort sos soundalikes spacewalk spacewhat speed speedskating speedstack spellingbee spindarts splattherat
    spokenthere sportskit sportstalk squarenumbers squareroots squaretake stack stargarden starpictures starshooter
    starsigns statecapitals steadyhand sticks storyfolk straighthome straightline sudoku sudokurace sumo supertic
    surakarta surfride sushi swap sweeper swingset synonyms tablut tag takeinline tallymarks tanks tapalempat teamsize
    teatiles tennis tetherball thankyou thirdangle thirtyone threechecks thumbwar tictactoe tiddlywinks tigers till
    tilttable timesfirst timestables toads togyz tops towers trafficlights trains trampoline trapcat trees tressette
    trianglearea tsoro tuberace tubes tug tunneltime turtleflip twomeanings twounknowns umbrella units unorin untangle
    upsidedown uptothousand ur vectorrace velodrome viking vines volcanoes volley waiter wallclimb warmercolder
    washing water watergun watermelon wearit webspinner weekday weighin wheelie whichdoctor whichkind whichsign
    wildttt winds wordhalves wordhuntrace words workplaces worldclocks worldfood worm wreckingball xiangqi yote zeros
    zipline`,
  331: `
    arm balloonorder biggestsum blackpath bookorder bottleflip bugloop catapult claw coinslide colorclash colourmix
    cornertiles dicepoker dicetotal dig dinonest dodgem dominochain dotdash echopads exactchange exactly fairshare
    garbage goatbridge grillflip handslap jaguar kites knightswap mailsort maketen mostdots nailit neutron numberline
    oddshade onestroke paintshop palace photofinish pizzaspin postround primepick pumpkincart rainbowrow raincloud
    reelin roundmaze sevens shotput snorkel sunflower tollgate tunnelrace twinkeys typeit unitedlands untanglerace
    whatsgone`,
  365: `
    balance batting bounceguess boxrace bridgerace camprace clearview clocktime coincount conductor cookiecutter
    countsides countup cowlift craterace crazyeights cubecount cutwire daynight dialit digdown dominohunt durak
    elevator ferriswheel fishtanks fivequeens flags followthearrows fractionpie fromthefront fullbus futorace
    geartrain goodmushrooms honey hotspring hurdles icefishing jacks kingscorner knockoutwhist lampcross lastletter
    lemonade letterhunt levellift liarsdice lingerlonger littleislands loop mapmaker moonshot neighbours nextbus
    nextdouble ninearound numbermachine numbertrail offyougo oldmaid paperpile patiencerace pearldive pictureswap
    pinata pinchfit platformstop quarterturn rightkey ringgates rings rulerdrop saleprice secretmessage settheclock
    shipcaptain shoppinglist silentbeat skyline snakecount starsystems steppingstones sunbeam tenseconds thermometers
    thinice threejugs timegap treblecross triplejump tunein twentyfour twentyone twins twobytwo twodials villageroads
    weighrows weightlift whichwaynow windowwash windsurf wordsteps wrongwayround yut`,
  385: `
    applebob blacklady boxthem broombalance buzzwire compass crossrace darkmaze dicetumble drawagain echodive eggspoon
    fakecoin fewdiscs fleetcount fruitsums gauge harbour horseshoes inkline inkout jumpmaze lawnmower leakyboat
    letterbyletter limbo linkrace longestrope longscarf loopbot loopshift lostluggage magicsquare matchsticks
    mateinone mirrorclock mirrortrace mirrortwins missingpiece overedge pearlloop perfecttoast periscope pilesplit
    plugin radarroom ringfence rocketrings rubberband rush sandtimers shut sightread sixteensoldiers sizeitup slant
    snowplough spliteven stargazer starknight starplot strikeapose tangledkites tightrope turtledash veggiechop
    wherewasit yacht`,
}
/** Air between the two sides, on top of what was measured. */
const AIR = 10

export const HEIGHTS = Object.fromEntries(Object.entries(MEASURED).flatMap(([h, names]) => names.trim().split(/\s+/).map(name => [name, Number(h) + AIR])))
