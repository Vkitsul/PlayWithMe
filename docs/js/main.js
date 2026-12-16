// Menu, game host, Cup, settings. In-game overlays are drawn twice: once for Blue,
// and once upside down for Red across the table. Games are loaded only when they are opened.

import { measure } from './screen.js'
import { C, PLAYER_COLOR } from './draw.js'
import { UI, blobSVG } from './icons.js'
import { sfx, unlock } from './sound.js'
import { store, save, record, resetStats, HATS, unlocked, nextHat } from './store.js'
import { MOOD } from './ambience.js'
import { HEIGHTS } from './heights.js'
import { formatScore, lowerIsBetter } from './solo.js'
import * as cups from './rules/cup.js'

const BLUE = 0, RED = 1
const other = pl => 1 - pl
const NAMES = ['Blue', 'Red']

/** [title, blurb, tint, file in games/ and cover in img/covers/, class]. `cup` marks the quick ones the Cup can pick. */
const game = (title, blurb, tint, file, cls, cup = false) => ({ title, blurb, tint, file, cls, cup })
/** A game for one player; `unit` says what its score counts (see solo.js). */
const solo = (title, blurb, tint, file, cls, unit = 'pts') => ({ ...game(title, blurb, tint, file, cls), solo: true, unit })

/** Action games are played at the same time; the others take turns. */
const SECTIONS = [
  ['New', [
    game('Windy Washing', 'Six things, two pegs', '#5FA8D9', 'washing', 'WindyWashing', true),
    game('Dig Down', 'A way for the marbles', '#D9A13F', 'digdown', 'DigDown', true),
    game('Sandwiches', 'What lies in between?', '#E0B04A', 'sandwiches', 'Sandwiches', true),
    game('Cut in Half', 'One straight cut', '#D98E45', 'halves', 'CutInHalf', true),
    game('Daldøs', 'Wake up, sail, take', '#A9713F', 'daldos', 'Daldos'),
    game('Call It', 'Say it, then do it', '#6A7BC9', 'callit', 'CallIt'),
    game('Host Cities', 'Games of 2012? London', '#E2793C', 'hostcities', 'HostCities', true),
    game('Same Both Ways', 'Level, radar, kayak', '#4FA3A5', 'bothways', 'SameBothWays', true),
    game('Heads and Legs', 'Rabbits and hens', '#9C7B4F', 'headslegs', 'HeadsAndLegs', true),
    game('Straight Home', 'North, east, and back', '#C77F4A', 'straighthome', 'StraightHome', true),
  ]],
  ['Solo', [
    solo('Cross Sums', 'Add up every run', '#5A62C9', 'crosssums', 'CrossSums', 'time'),
    solo('Make 24', 'Four numbers, one answer', '#C9803F', 'make24', 'Make24'),
    solo('Star Garden', 'One star per bed', '#6CB54A', 'stargarden', 'StarGarden', 'time'),
    solo('Slalom', 'Between the flags', '#4FB4FF', 'slalom', 'Slalom'),
    solo('Comet Dodge', 'Grab stars, dodge rocks', '#1C2A64', 'comets', 'CometDodge'),
    solo('Camp Out', 'A tent for every tree', '#4E9A5B', 'campout', 'CampOut', 'time'),
    solo('Shade Out', 'Shade the repeats', '#3A3456', 'shadeout', 'ShadeOut', 'time'),
    solo('Untangle', 'No strings crossed', '#6A5ACD', 'untangle', 'Untangle', 'time'),
    solo('Petal Words', 'Guess before it wilts', '#FF9EC4', 'petalwords', 'PetalWords'),
    solo('Orbit Hop', 'Planet to planet', '#1C2A64', 'orbithop', 'OrbitHop'),
    solo('Box Split', 'One number per box', '#E88FA8', 'boxsplit', 'BoxSplit', 'time'),
    solo('Futoshiki', 'Mind the signs', '#5DBB8E', 'futoshiki', 'Futoshiki', 'time'),
    solo('Peg Drop', 'Aim for the big cup', '#7A6FB8', 'pegdrop', 'PegDrop'),
    solo('Wall Climb', 'Leap from wall to wall', '#3FA35A', 'wallclimb', 'WallClimb'),
    solo('Fireworks', 'Burst them at the top', '#2C2478', 'fireworks', 'Fireworks'),
    solo('FreeCell', 'Every card face up', '#2F8F5A', 'freecell', 'FreeCell', 'time'),
    solo('Crate Push', 'Crates onto flowers', '#D98E48', 'cratepush', 'CratePush', 'moves'),
    solo('Light Up', 'Light every square', '#4A3F78', 'lightup', 'LightUp', 'time'),
    solo('Beat Tap', 'Tap on the beat', '#FF7FA8', 'beattap', 'BeatTap'),
    solo('Firefly Jar', 'Loop the fireflies', '#2E3F7A', 'fireflies', 'FireflyJar'),
    solo('Bridges', 'Join the islands', '#2FA3C9', 'bridges', 'Bridges', 'time'),
    solo('Ice Slide', 'Stop on the star', '#6FC3EA', 'iceslide', 'IceSlide', 'moves'),
    solo('Blob Run', 'Jump the spikes', '#6DB53F', 'blobrun', 'BlobRun'),
    solo('Star Shooter', 'Break the meteors', '#3A3486', 'starshooter', 'StarShooter'),
    solo('Keepy Up', 'Never let it land', '#4FA84A', 'keepyup', 'KeepyUp'),
    solo('Pyramid', 'Pairs that make 13', '#3F9F5A', 'pyramid', 'Pyramid'),
    solo('Balloon Words', 'Guess the word', '#4FB4FF', 'balloonwords', 'BalloonWords'),
    solo('Hoop Shot', 'Flick it in', '#FF8F3A', 'hoopshot', 'HoopShot'),
    solo('Knight Hop', 'Every square once', '#8A6A4A', 'knighthop', 'KnightHop', 'time'),
    solo('Jigsaw', 'Piece it together', '#E8603F', 'jigsaw', 'Jigsaw', 'time'),
    solo('Klondike', 'Build the suits', '#3F9F5A', 'klondike', 'Klondike'),
    solo('Tea Tiles', 'Match the pairs', '#E88FA8', 'teatiles', 'TeaTiles', 'time'),
    solo('Word Hunt', 'Find eight words', '#5DBB8E', 'words', 'WordHunt', 'time'),
    solo('Dot Link', 'Join every pair', '#3B3F7A', 'dotlink', 'DotLink', 'time'),
    solo('Marble Tilt', 'Roll to the star', '#B97A47', 'marble', 'MarbleTilt'),
    solo('Block Garden', 'Fill a row, clear it', '#5DB548', 'blocks', 'BlockGarden'),
    solo('Maze Run', 'Race the clock', '#3FA35A', 'mazerun', 'MazeRun'),
    solo('Fruit Merge', 'Slide, merge, grow', '#FF8F3A', 'merge', 'FruitMerge'),
    solo('Bubble Shooter', 'Pop three alike', '#4FB4FF', 'shooter', 'BubbleShooter'),
    solo('Candy Swap', 'Three in a row', '#FF5FA2', 'swap', 'CandySwap'),
    solo('Hop Up', 'Bounce ever higher', '#58C4F0', 'hopup', 'HopUp'),
    solo('Sky Stack', 'Drop it right on top', '#F2A93B', 'stack', 'SkyStack'),
    solo('Chick Cross', 'Mind the traffic', '#F5B82E', 'chick', 'ChickCross'),
    solo('Balloon Float', 'Hold to rise', '#FF7FA8', 'float', 'BalloonFloat'),
    solo('Hungry Snake', 'Eat and grow', '#3B9F5A', 'worm', 'HungrySnake'),
    solo('Golf Solitaire', 'One up or one down', '#2F8F5A', 'golf', 'GolfSolitaire'),
    solo('Color Tubes', 'One color per tube', '#8A5CC9', 'tubes', 'ColorTubes', 'moves'),
    solo('Pipe Turn', 'Water the flowers', '#1FA39A', 'plumber', 'PipeTurn', 'time'),
    solo('Flower Field', "Don't wake the bees", '#6DB53F', 'sweeper', 'FlowerField', 'time'),
    solo('Sudoku', 'Every row, every box', '#5B6FD0', 'sudoku', 'Sudoku', 'time'),
    solo('Nonogram', 'Paint by the clues', '#E86A4F', 'nonogram', 'Nonogram', 'time'),
    solo('Fifteen', 'Slide them in order', '#8A5CC9', 'fifteen', 'Fifteen', 'time'),
    solo('Lantern Flip', 'Light them all', '#3A3486', 'lanterns', 'LanternFlip', 'moves'),
    solo('Peg Solitaire', 'Jump down to one', '#B97A47', 'pegs', 'PegSolitaire', 'left'),
    solo('Code Breaker', 'Crack the colors', '#D9934B', 'code', 'CodeBreaker', 'moves'),
  ]],
  ['Arcade', [
    game('Toll Gate', 'Up for tickets, down for cheats', '#5A86C9', 'tollgate', 'TollGate', true),
    game('Wrecking Ball', 'Swing it into the crates', '#E0A030', 'wreckingball', 'WreckingBall', true),
    game('Star Systems', 'Each star in the middle', '#5B57A8', 'starsystems', 'StarSystems', true),
    game('Red Stripes', 'Hold, and let go in time', '#D9485A', 'stripes', 'RedStripes', true),
    game('Ice Cream Order', 'Three scoops, in that order', '#F08FB0', 'icecream', 'IceCreamOrder', true),
    game('Clear View', 'How far can you see?', '#4E9455', 'clearview', 'ClearView', true),
    game('Moth Light', 'It follows your lantern', '#5A4F8A', 'mothlight', 'MothLight', true),
    game('Snow Plough', 'Clear the lane for the bus', '#5B8FC9', 'snowplough', 'SnowPlough', true),
    game('Next or Double', 'White beads and black beads', '#7A6A9E', 'nextdouble', 'NextDouble', true),
    game('Lemonade Stand', 'Cheap sells, dear pays', '#E3B52F', 'lemonade', 'Lemonade', true),
    game('Goat Bridge', 'Save your strength', '#8FA3B8', 'goatbridge', 'GoatBridge', true),
    game('Pond Rescue', 'Paper boats, three at a time', '#3F9DA8', 'pondrescue', 'PondRescue', true),
    game('Over the Edge', 'How far out will it hold?', '#B9773F', 'overedge', 'OverEdge', true),
    game('Little Islands', 'Paint the sea between them', '#3D8FD9', 'littleislands', 'LittleIslands', true),
    game('Chameleon', 'Match your leaf in time', '#5BAE4E', 'chameleon', 'Chameleon', true),
    game('Radar Room', 'Where is it now?', '#1F7A62', 'radarroom', 'RadarRoom', true),
    game('Lost Luggage', 'Colour and pattern', '#D8783B', 'lostluggage', 'LostLuggage', true),
    game('Weigh the Rows', 'Make every line add up', '#8A6B3F', 'weighrows', 'WeighRows', true),
    game('Day and Night', 'All suns together, all moons too', '#5561A8', 'daynight', 'DayNight', true),
    game('Turtle Dash', 'Chase the gulls away', '#3FA7A0', 'turtledash', 'TurtleDash', true),
    game('Perfect Toast', 'As brown as the sample', '#B9793F', 'perfecttoast', 'PerfectToast', true),
    game('Fish Tanks', 'How high does the water stand?', '#3E9BD6', 'fishtanks', 'FishTanks', true),
    game('Shady Pairs', 'Two in every patch', '#5A5F9E', 'twobytwo', 'ShadyPairs', true),
    game('Band Leader', 'Be there on the beat', '#B0568F', 'conductor', 'Conductor', true),
    game('Garden Grill', 'Golden on both sides', '#C8502F', 'grillflip', 'GrillFlip', true),
    game('Sand Timers', 'Exactly nine minutes', '#4F9FD6', 'sandtimers', 'SandTimers', true),
    game('Knight Swap', 'Every knight to its star', '#8A6FC9', 'knightswap', 'KnightSwap', true),
    game('Mind the Platform', 'Brake in good time', '#D9534F', 'platformstop', 'PlatformStop', true),
    game('Rain Cloud', 'Water the buds before they wither', '#5FA8DC', 'raincloud', 'RainCloud', true),
    game('Slanted Slats', 'Lean them, but close no ring', '#8FBF4D', 'slant', 'Slant', true),
    game('Drawbridge', 'Up for boats, down for cars', '#3E93D1', 'drawbridge', 'Drawbridge', true),
    game('Beam Me Up', 'Stay above the cow', '#5B5FC7', 'cowlift', 'CowLift', true),
    game('Thermometers', 'Fill them from the bulb up', '#E0525E', 'thermometers', 'Thermometers', true),
    game('Nine Around', 'Numbers make the mosaic', '#2F7FB8', 'ninearound', 'NineAround', true),
    game('Number Neighbours', 'Equal numbers keep apart', '#6CB54A', 'neighbours', 'Neighbours', true),
    game('Round Maze', 'Turn it, and let the ball roll', '#B9783F', 'roundmaze', 'RoundMaze', true),
    game('Draw It Again', 'See it once, draw it twice', '#FF9F45', 'drawagain', 'DrawAgain', true),
    game('Reel It In', 'Round and round, but not now!', '#2F9BD1', 'reelin', 'ReelIn', true),
    game('Hidden Snake', 'Head, tail and numbers', '#5DAF5A', 'snakecount', 'SnakeCount', true),
    game('Fleet Count', 'Six ships by the numbers', '#2F7FD1', 'fleetcount', 'FleetCount', true),
    game('Jump Maze', 'The number says how far', '#E86FA4', 'jumpmaze', 'JumpMaze', true),
    game('Ring Fence', 'Let the numbers build it', '#7BC043', 'ringfence', 'RingFence', true),
    game('Village Roads', 'Join them with the least road', '#E9A23B', 'villageroads', 'VillageRoads', true),
    game('Letter by Letter', 'Seven balloons, one word', '#4C9BFF', 'letterbyletter', 'LetterByLetter', true),
    game('Moon Shot', 'Let the planets bend your way', '#5B3FA0', 'moonshot', 'MoonShot', true),
    game('Pearl Loop', 'One thread through every pearl', '#8C6FD1', 'pearlloop', 'PearlLoop', true),
    game('Domino Hunt', 'Where does each one lie?', '#B9814B', 'dominohunt', 'DominoHunt', true),
    game('Size It Up', 'Blow it up to the right size', '#33B8C9', 'sizeitup', 'SizeItUp', true),
    game('Web Spinner', 'A thread in the fly’s way', '#5DAF5A', 'webspinner', 'WebSpinner', true),
    game('Short of Ink', 'One line, all the coins', '#4C9BFF', 'inkline', 'InkLine', true),
    game('Box Them', 'Seven ladybirds, no more', '#E0465A', 'boxthem', 'BoxThem', true),
    game('Split Even', 'One fence, two equal flocks', '#7BC043', 'spliteven', 'SplitEven', true),
    game('Ink Out', 'Black out every repeat', '#5A5270', 'inkout', 'InkOut', true),
    game('Sums Across', 'Every run makes its sum', '#FFB547', 'crossrace', 'CrossRace', true),
    game('Planet Shield', 'Turn it to meet the stones', '#6CCB6F', 'planetshield', 'PlanetShield', true),
    game('Peekaboo', 'What is under the tiles?', '#E9A23B', 'peekaboo', 'Peekaboo', true),
    game('Lost in the Crowd', 'Same hat, same tie, same colour', '#6C63E0', 'wantedblob', 'WantedBlob', true),
    game('Link Race', 'Dot to dot, never across', '#2FC4C0', 'linkrace', 'LinkRace', true),
    game('Seven Stars', 'None may touch another', '#FFC24B', 'starplot', 'StarPlot', true),
    game('Balloon Sums', 'Pop the smallest first', '#4C9BFF', 'balloonorder', 'BalloonOrder', true),
    game('Sock Pairs', 'It is raining socks', '#FF8FB1', 'sockpairs', 'SockPairs', true),
    game('Echo Dive', 'A cave, a ping, and dark again', '#16708F', 'echodive', 'EchoDive', true),
    game('Fence It Off', 'One number in every box', '#7BC043', 'boxrace', 'BoxRace', true),
    game('Tune In', 'Two waves, one station', '#2F9FD0', 'tunein', 'TuneIn', true),
    game('Two Dials', 'One for sideways, one for up', '#6C63E0', 'twodials', 'TwoDials', true),
    game('Rainbow Row', 'Smooth from end to end', '#FF8FB1', 'rainbowrow', 'RainbowRow', true),
    game('Mate in One', 'White wins right now', '#B98A5E', 'mateinone', 'MateInOne', true),
    game('Twenty-Four', 'Four numbers make it', '#FFB547', 'twentyfour', 'TwentyFour', true),
    game('Bridge Race', 'Join all the islands', '#2F9FD0', 'bridgerace', 'BridgeRace', true),
    game('Bigger or Smaller', 'Every sign must be true', '#FFB547', 'futorace', 'FutoRace', true),
    game('Hot Spring', 'Not too hot, not too cold', '#5CC9C0', 'hotspring', 'HotSpring', true),
    game('Both Hands', 'A finger on each light', '#A86BF0', 'bothhands', 'BothHands', true),
    game('Straight Line', 'Draw it in the dark', '#E9A23B', 'straightline', 'StraightLine', true),
    game('Photo Finish', 'Who was first over the line?', '#E07A55', 'photofinish', 'PhotoFinish', true),
    game('Magic Square', 'Every line makes the same', '#E9A23B', 'magicsquare', 'MagicSquare', true),
    game('Camp Race', 'A tent beside every tree', '#6CCB5F', 'camprace', 'CampRace', true),
    game('Ring Towers', 'Never big on small', '#16A085', 'hanoi', 'Hanoi', true),
    game('Rocket Rings', 'Burst them in the ring', '#4F3F9E', 'rocketrings', 'RocketRings', true),
    game('Post Round', 'The shortest way to every house', '#37B26C', 'postround', 'PostRound', true),
    game('Fish School', 'Keep your eyes on yours', '#2F9FD0', 'fishschool', 'FishSchool', true),
    game('Tunnel Time', 'Where is the train now?', '#E0564A', 'tunneltime', 'TunnelTime', true),
    game('Corner Tiles', 'Cover the floor with Ls', '#FFB547', 'cornertiles', 'CornerTiles', true),
    game('Full Bus', 'Three on, two off…', '#E9A23B', 'fullbus', 'FullBus', true),
    game('Last Letter', 'Apple, egg, grape, elephant', '#D9825B', 'lastletter', 'LastLetter', true),
    game('Number Bricks', 'Each is the sum of two', '#E9A23B', 'numberbricks', 'NumberBricks', true),
    game('Mirror Twins', 'He goes left when you go right', '#37B26C', 'mirrortwins', 'MirrorTwins', true),
    game('Tangled Kites', 'Whose string is it?', '#4FB4E8', 'tangledkites', 'TangledKites', true),
    game('Stargazer', 'Join the stars from memory', '#4F3F9E', 'stargazer', 'Stargazer', true),
    game('Dark Maze', 'Remember the walls', '#3B3A5A', 'darkmaze', 'DarkMaze', true),
    game('Broom Balance', 'Keep it standing', '#FFB547', 'broombalance', 'BroomBalance', true),
    game('Where Was It?', 'The star was… here?', '#5B8DEF', 'wherewasit', 'WhereWasIt', true),
    game('Flip the Stack', 'Biggest pancake at the bottom', '#E9A23B', 'flipthestack', 'FlipTheStack', true),
    game('X Marks the Spot', 'Three north, two east…', '#D9825B', 'xmarks', 'XMarks', true),
    game('Pumpkin Cart', 'Slow down for the bumps', '#FF8A3D', 'pumpkincart', 'PumpkinCart', true),
    game('Number Machine', 'Plus four, times three…', '#5B6FD0', 'numbermachine', 'NumberMachine', true),
    game('Missing Piece', 'Which one fills the hole?', '#FF6F91', 'missingpiece', 'MissingPiece', true),
    game('Secret Message', 'The old pigpen cipher', '#6B4FB3', 'secretmessage', 'SecretMessage', true),
    game('Hedge Trim', 'Snip along the line', '#37B26C', 'hedgetrim', 'HedgeTrim', true),
    game('Sunbeam', 'Mirror, mirror, flower', '#E9A23B', 'sunbeam', 'Sunbeam', true),
    game('Word Steps', 'Cold, cord, card, ward, warm', '#5B6FD0', 'wordsteps', 'WordSteps', true),
    game('Skyline', 'How many towers do you see?', '#2F9FD0', 'skyline', 'Skyline', true),
    game('Air Traffic', 'You are cleared to land', '#37B26C', 'airtraffic', 'AirTraffic', true),
    game('Boomerang', 'Once around the fruit', '#D9825B', 'boomerang', 'Boomerang', true),
    game('Ferry Across', 'Never the fox with the hen', '#4FB4E8', 'ferryacross', 'FerryAcross', true),
    game('Shopping List', 'Eggs, soap and… what else?', '#37B26C', 'shoppinglist', 'ShoppingList', true),
    game('Number Trail', 'One to sixteen, no gaps', '#16A085', 'numbertrail', 'NumberTrail', true),
    game('Wrong Way Round', 'One is in a mirror', '#A86BF0', 'wrongwayround', 'WrongWayRound', true),
    game('Follow the Arrows', 'Where do you get out?', '#FF8A3D', 'followthearrows', 'FollowTheArrows', true),
    game('Dial It', 'Seven, two, nine… what?', '#37B26C', 'dialit', 'DialIt', true),
    game('Type It', 'Crocodile, letter by letter', '#5B6FD0', 'typeit', 'TypeIt', true),
    game('Domino Chain', 'They all fit in one line', '#E9A23B', 'dominochain', 'DominoChain', true),
    game('Sight Read', 'Notes on the line', '#A86BF0', 'sightread', 'SightRead', true),
    game('Paper Pile', 'Which one is on top?', '#FF6F91', 'paperpile', 'PaperPile', true),
    game('Good Mushrooms', 'What makes one bad?', '#E8484F', 'goodmushrooms', 'GoodMushrooms', true),
    game('Three Jugs', 'Just four litres, please', '#4FB4FF', 'threejugs', 'ThreeJugs', true),
    game('Five Queens', 'None may see another', '#A86BF0', 'fivequeens', 'FiveQueens', true),
    game('Cookie Cutter', 'Squeeze one more in', '#D9934B', 'cookiecutter', 'CookieCutter', true),
    game('Exactly', 'Seventeen taps, not one more', '#FF5A5A', 'exactly', 'Exactly', true),
    game('Book Order', 'Camel before candle', '#8A5CC9', 'bookorder', 'BookOrder', true),
    game('Loop Shift', 'Off one end, on the other', '#FF6F91', 'loopshift', 'LoopShift', true),
    game('Strike a Pose', 'Hands up, left foot out', '#E0364F', 'strikeapose', 'StrikeAPose', true),
    game('Ruler Drop', 'Catch it as it falls', '#E9A23B', 'rulerdrop', 'RulerDrop', true),
    game('Harbour', 'Let my boat out', '#2F8FC0', 'harbour', 'Harbour', true),
    game('Dot Dash', 'Short, short, long', '#3D7DD8', 'dotdash', 'DotDash', true),
    game('Star Knight', 'Two ahead, one aside', '#7A5BD0', 'starknight', 'StarKnight', true),
    game('Off You Go', 'Geese out of the yard', '#6CBF4B', 'offyougo', 'OffYouGo', true),
    game('Picture Swap', 'Mend it, square by square', '#E8603F', 'pictureswap', 'PictureSwap', true),
    game('Map Maker', 'Three colours are enough', '#16A085', 'mapmaker', 'MapMaker', true),
    game('Buzz Wire', 'Steady hands', '#FF8A3D', 'buzzwire', 'BuzzWire', true),
    game('Paint Shop', 'Mix it just the same', '#A86BF0', 'paintshop', 'PaintShop', true),
    game('Dice Tumble', 'Bring the six up', '#E0364F', 'dicetumble', 'DiceTumble', true),
    game('Rubber Band', 'Peg to peg to peg', '#37B26C', 'rubberband', 'RubberBand', true),
    game('Set the Clock', 'Twenty-five to four', '#5B8DEF', 'settheclock', 'SetTheClock', true),
    game('Puddle Jump', 'Keep your socks dry', '#4FB4FF', 'puddlejump', 'PuddleJump', true),
    game('Gong Rings', 'Strike on the circle', '#E9A23B', 'gongrings', 'GongRings', true),
    game('Penguin Slide', 'Which way to the fish?', '#5B8DEF', 'penguinslide', 'PenguinSlide', true),
    game('Fake Coin', 'One is heavier', '#B9794A', 'fakecoin', 'FakeCoin', true),
    game('Count Up', 'One to twenty and back', '#FF6FA8', 'countup', 'CountUp', true),
    game('Twins', 'Two are exactly alike', '#7BC86C', 'twins', 'Twins', true),
    game('Ladder Lines', 'Where do you come out?', '#E0364F', 'ladderlines', 'LadderLines', true),
    game('Snail Trails', 'Never touch the slime', '#37B26C', 'snailtrails', 'SnailTrails', true),
    game('Right Key', 'Look at the teeth', '#E9A23B', 'rightkey', 'RightKey', true),
    game('Bug Loop', 'Round them up, no wasps', '#FF8A3D', 'bugloop', 'BugLoop', true),
    game('Long Scarf', 'Which stripe is next?', '#FF6FA8', 'longscarf', 'LongScarf', true),
    game('Tilt Table', 'Mind the holes', '#E9A23B', 'tilttable', 'TiltTable', true),
    game('What’s Gone?', 'One thing went missing', '#16A085', 'whatsgone', 'WhatsGone', true),
    game('Chain Pop', 'One tap, many pops', '#4FB4FF', 'chainpop', 'ChainPop', true),
    game('Butterfly', 'Paint the other wing', '#A86BF0', 'butterfly', 'Butterfly', true),
    game('Stepping Stones', 'Only the table of seven', '#2F9FD0', 'steppingstones', 'SteppingStones', true),
    game('Dead Centre', 'Where is the middle?', '#E0364F', 'deadcentre', 'DeadCentre', true),
    game('Ring Gates', 'Three gaps in a row', '#5B4BC4', 'ringgates', 'RingGates', true),
    game('Crab Dash', 'Mind the gulls', '#FF8A3D', 'crabdash', 'CrabDash', true),
    game('Plug It In', 'Red to red, blue to blue', '#A86BF0', 'plugin', 'PlugIt', true),
    game('Fox Holes', 'It was here a moment ago', '#FF8A3D', 'foxholes', 'FoxHoles', true),
    game('Lantern Hunt', 'Find it in the dark', '#5B4BC4', 'lanternhunt', 'LanternHunt', true),
    game('Paper Punch', 'Fold, punch, unfold', '#E9A23B', 'paperpunch', 'PaperPunch', true),
    game('Letter Rain', 'Catch the word', '#4FB4FF', 'letterrain', 'LetterRain', true),
    game('Ceiling Run', 'Floor, ceiling, floor', '#A86BF0', 'ceilingrun', 'CeilingRun', true),
    game('Make Ten', 'Three needs seven', '#A86BF0', 'maketen', 'MakeTen', true),
    game('Milk Round', 'The shortest way home', '#37B26C', 'milkround', 'MilkRound', true),
    game('Gear Train', 'Which way round?', '#C9773C', 'geartrain', 'GearTrain', true),
    game('Bank Shot', 'Off the wall and in', '#2F6FE0', 'bankshot', 'BankShot', true),
    game('Line Up', 'Small to tall, smile!', '#FF6FA8', 'lineup', 'LineUp', true),
    game('Dino Nest', 'Keep three eggs warm', '#37B26C', 'dinonest', 'DinoNest', true),
    game('Drone Post', 'Parcels against the wind', '#4FB4FF', 'dronepost', 'DronePost', true),
    game('Cut the Wire', 'Read first, then snip', '#E0364F', 'cutwire', 'CutWire', true),
    game('Pack It', 'It all fits, somehow', '#E9A23B', 'packit', 'PackIt', true),
    game('One Stroke', 'Never lift your finger', '#A86BF0', 'onestroke', 'OneStroke', true),
    game('Domino Run', 'Stand them up, knock them down', '#E0364F', 'dominorun', 'DominoRun', true),
    game('Planet Hop', 'Let go at the right moment', '#5B4BC4', 'planethop', 'PlanetHop', true),
    game('Big Finale', 'All rockets at once', '#FF7A2F', 'bigfinale', 'BigFinale', true),
    game('Leaky Boat', 'Patch it, quick!', '#2F6FE0', 'leakyboat', 'LeakyBoat', true),
    game('Quarter Turn', 'Turn the picture in your head', '#16A085', 'quarterturn', 'QuarterTurn', true),
    game('Thin Ice', 'Remember the safe way', '#4FB4FF', 'thinice', 'ThinIce', true),
    game('Level Lift', 'Two fingers, one ball', '#E0364F', 'levellift', 'LevelLift', true),
    game('Weigh In', 'Make it level', '#E9A23B', 'weighin', 'WeighIn', true),
    game('Odd Shade', 'One is a touch lighter', '#A86BF0', 'oddshade', 'OddShade', true),
    game('Most Dots', 'No time to count', '#5A3A8A', 'mostdots', 'MostDots', true),
    game('Loop Bot', 'Three arrows, over and over', '#3F7FE0', 'loopbot', 'LoopBot', true),
    game('Lamp Cross', 'A switch for every line', '#8E6BBF', 'lampcross', 'LampCross', true),
    game('Bubble Garden', 'Mind the bees', '#37B26C', 'bubblegarden', 'BubbleGarden', true),
    game('Silent Beat', 'Keep time in the quiet', '#A86BF0', 'silentbeat', 'SilentBeat', true),
    game('Gear Shift', 'Change up at the top', '#E0364F', 'gearshift', 'GearShift', true),
    game('Doodle Pong', 'Draw your own bat', '#FF8A3D', 'doodlepong', 'DoodlePong', true),
    game('Periscope', 'Aim ahead of the ships', '#2F6FE0', 'periscope', 'Periscope', true),
    game('Pinch Fit', 'How long is the fish?', '#16A085', 'pinchfit', 'PinchFit', true),
    game('Zip Line', 'Brake at the last moment', '#37B26C', 'zipline', 'ZipLine', true),
    game('Lava Buckets', 'Match the colour', '#E0364F', 'lavabuckets', 'LavaBuckets', true),
    game('Wobbly Waiter', 'Don’t spill the drinks', '#FF8A3D', 'waiter', 'WobblyWaiter', true),
    game('Bounce Blanket', 'Two fingers, one blanket', '#37B26C', 'blanket', 'BounceBlanket', true),
    game('Crane Drop', 'Mind the swing', '#E9A23B', 'crane', 'CraneDrop', true),
    game('Beach Ball Blitz', 'Splash it over their line', '#4FB4FF', 'ballblitz', 'BeachBallBlitz', true),
    game('Twin Keys', 'Both keys at once', '#A86BF0', 'twinkeys', 'TwinKeys', true),
    game('Feather Duel', 'Puff it to their side', '#4FB4FF', 'featherduel', 'FeatherDuel', true),
    game('Magnet Ball', 'Pull it into your hole', '#E0364F', 'magnetball', 'MagnetBall', true),
    game('Elevator', 'Everyone to their floor', '#FF8A3D', 'elevator', 'Elevator', true),
    game('Tunnel Race', 'Dig round the rocks', '#8F5636', 'tunnelrace', 'TunnelRace', true),
    game('Photo Safari', 'Snap them dead centre', '#37B26C', 'photosafari', 'PhotoSafari', true),
    game('Rocket Launch', 'Cut the engine early', '#5B6CFF', 'rocketlaunch', 'RocketLaunch', true),
    game('Windsurf', 'Turn your sail to the wind', '#16A085', 'windsurf', 'Windsurf', true),
    game('Pump Track', 'Push down, ease up', '#C9773C', 'pumptrack', 'PumpTrack', true),
    game('Spider Drop', 'Catch flies, dodge wasps', '#6B5B95', 'spiderdrop', 'SpiderDrop', true),
    game('Lasso', 'Throw where it’ll be', '#C9773C', 'lasso', 'Lasso', true),
    game('Pinwheel', 'Keep it in the green', '#37B26C', 'pinwheel', 'Pinwheel', true),
    game('Snorkel', 'Dive deep, mind your breath', '#16A085', 'snorkel', 'Snorkel', true),
    game('Night Owl', 'Find it with your torch', '#3B3F8C', 'nightowl', 'NightOwl', true),
    game('Sandcastle', 'Drip it tall, not too wet', '#E9C27A', 'sandcastle', 'Sandcastle', true),
    game('Hook a Duck', 'Drop ahead of the duck', '#FFC93D', 'hookaduck', 'HookADuck', true),
    game('Splat the Rat', 'Splat it on the mat', '#8A7F8E', 'splattherat', 'SplatTheRat', true),
    game('Bubble Wand', 'Blow big, don’t pop', '#5BC0EB', 'bubblewand', 'BubbleWand', true),
    game('Paper Boat', 'Steer round the rocks', '#3E8BFF', 'paperboat', 'PaperBoat', true),
    game('Space Walk', 'Puff to the stars', '#A86BF0', 'spacewalk', 'SpaceWalk', true),
    game('Simon Says', 'Only when Simon says', '#FF8A3D', 'simonsays', 'SimonSays', true),
    game('Pillow Fight', 'Swing or block', '#B98CFF', 'pillowfight', 'PillowFight', true),
    game('Fair Share', 'Cut it in half', '#E9A06A', 'fairshare', 'FairShare', true),
    game('Lawn Mower', 'Mow round the flowers', '#4E9A3E', 'lawnmower', 'LawnMower', true),
    game('Mirror Trace', 'Left is right', '#7FC8F8', 'mirrortrace', 'MirrorTrace', true),
    game('Ferris Wheel', 'Board on time', '#FFC93D', 'ferriswheel', 'FerrisWheel', true),
    game('Jelly Jar', 'Guess the beans', '#FF8A3D', 'jellyjar', 'JellyJar', true),
    game('Umbrella', 'Keep it dry', '#4FB4FF', 'umbrella', 'Umbrella', true),
    game('Apple Bob', 'Grab it at the top', '#E0364F', 'applebob', 'AppleBob', true),
    game('Pin the Tail', 'Remember, then tap', '#9A8A7A', 'pinthetail', 'PinTheTail', true),
    game('Warmer Colder', 'Dig for the treasure', '#E9A23B', 'warmercolder', 'WarmerColder', true),
    game('Window Wash', 'Rub them shiny', '#4FB4FF', 'windowwash', 'WindowWash', true),
    game('Park It', 'Bumper on the line', '#6B6B7A', 'parkit', 'ParkIt', true),
    game('Perfect Circle', 'Round as you can', '#B98CFF', 'perfectcircle', 'PerfectCircle', true),
    game('Yo-Yo', 'Tug at the bottom', '#E0364F', 'yoyo', 'YoYo', true),
    game('Sunflower', 'Not too dry, not too wet', '#E9B23B', 'sunflower', 'Sunflower', true),
    game('Skate Park', 'Ollie on time', '#5A4A8A', 'skatepark', 'SkatePark', true),
    game('Barbecue', 'Flip it before it burns', '#C9573C', 'barbecue', 'Barbecue', true),
    game('Bubble Wrap', 'Pop them all', '#8FB8E0', 'bubblewrap', 'BubbleWrap', true),
    game('Popcorn', 'Catch the fluffy ones', '#FFC93D', 'popcorn', 'Popcorn', true),
    game('Catapult', 'Wind it, fling it', '#8A5A2B', 'catapult', 'Catapult', true),
    game('Ice Fishing', 'Wait for the real bite', '#5FA8D3', 'icefishing', 'IceFishing', true),
    game('Cannon Duel', 'Pull back, mind the wind', '#6B6B7A', 'cannonduel', 'CannonDuel', true),
    game('Hot Potato', 'Don’t hold it', '#C9935A', 'hotpotato', 'HotPotato', true),
    game('Lighthouse', 'Light up the boats', '#2D3A6B', 'lighthouse', 'Lighthouse', true),
    game('Mail Sort', 'Swipe to the right bin', '#E9A23B', 'mailsort', 'MailSort', true),
    game('Alley Roll', 'Hop it into the rings', '#E07A3F', 'alleyroll', 'AlleyRoll', true),
    game('Water Gun Race', 'Lead the duck', '#3F9FE0', 'watergun', 'WaterGunRace', true),
    game('High Striker', 'Ring the bell', '#E0364F', 'highstriker', 'HighStriker', true),
    game('Crossroads', 'Green for one road', '#5A5A6E', 'crossroads', 'Crossroads', true),
    game('Firefly Catch', 'Only the glowing ones', '#2E3A6E', 'firefly', 'FireflyCatch', true),
    game('Lava Hop', 'Stones only', '#FF5A1F', 'lavahop', 'LavaHop', true),
    game('Pour It', 'Stop at the line', '#FF9F2E', 'pourit', 'PourIt', true),
    game('Weightlift', 'Heave and hold', '#5C6370', 'weightlift', 'Weightlift', true),
    game('Pizza Spin', 'Not too fast', '#F7DDB0', 'pizzaspin', 'PizzaSpin', true),
    game('Rope Climb', 'Hand over hand', '#C98A4A', 'ropeclimb', 'RopeClimb', true),
    game('Goldfish Scoop', 'Gently does it', '#FF7A2B', 'goldfish', 'Goldfish', true),
    game('Fetch', 'Catch it slow', '#9BD37E', 'fetch', 'Fetch', true),
    game('Log Saw', 'Not too fast', '#A8632F', 'logsaw', 'LogSaw', true),
    game('Lane Dash', 'Dodge the crates', '#FF8F3A', 'lanedash', 'LaneDash', true),
    game('Cap Race', 'Stay on the track', '#9AA3B5', 'caprace', 'CapRace'),
    game('Paper Planes', 'Through the rings', '#7CC4F0', 'paperplanes', 'PaperPlanes', true),
    game('Pogo Race', 'Push off on time', '#FFB347', 'pogo', 'PogoRace', true),
    game('Tetherball', 'Wind it round', '#FFD64A', 'tetherball', 'Tetherball', true),
    game('Ladder Toss', 'Exactly 21', '#B98CFF', 'laddertoss', 'LadderToss', true),
    game('Kubb', 'Save the king for last', '#E9C99A', 'kubb', 'Kubb', true),
    game('Snowman Race', 'Roll it just right', '#DDEBF7', 'snowman', 'SnowmanRace', true),
    game('Nonogram Race', 'Read the numbers', '#F2D9AE', 'nonogramrace', 'NonogramRace', true),
    game('Hot Air Race', 'Ride the winds', '#7CC4F0', 'hotair', 'HotAirRace', true),
    game('Nail It', 'Not too hard', '#C98B4F', 'nailit', 'NailIt', true),
    game('Cup & Ball', 'Toss and catch', '#FF5A6B', 'cupball', 'CupAndBall', true),
    game('Veggie Chop', 'Never chop a stone', '#FF8F3A', 'veggiechop', 'VeggieChop', true),
    game('Juggle Off', 'Keep them up', '#B98CFF', 'juggle', 'JuggleOff', true),
    game('Derby Race', 'Roll it in the hole', '#2E6B4F', 'derby', 'DerbyRace', true),
    game('Spin Darts', 'Miss the other darts', '#A8632F', 'spindarts', 'SpinDarts'),
    game('Duck Shoot', 'Aim ahead', '#2A6FB0', 'duckshoot', 'DuckShoot', true),
    game('Musical Chairs', 'Wait for the silence', '#FFC93D', 'chairs', 'MusicalChairs', true),
    game('Dunk Tank', 'Splash them', '#7CC4F0', 'dunktank', 'DunkTank', true),
    game('Piñata', 'Whack it, grab the candy', '#FF5A6B', 'pinata', 'Pinata', true),
    game('Finger Hold', "Don't let go", '#4FB4FF', 'fingerhold', 'FingerHold', true),
    game('Balloon Toss', 'Catch it or get soaked', '#7CC4F0', 'balloontoss', 'BalloonToss', true),
    game('Hula Hoop', 'Keep it spinning', '#FF7FA8', 'hulahoop', 'HulaHoop', true),
    game('Egg & Spoon', "Steady, don't drop it", '#FFE48A', 'eggspoon', 'EggSpoon', true),
    game('Steady Hand', "Don't touch the wire", '#FFC93D', 'steadyhand', 'SteadyHand', true),
    game('Jacks', 'Grab, then catch', '#4FB4FF', 'jacks', 'Jacks', true),
    game('Arrow Rush', 'Swipe it first', '#E8603F', 'arrows', 'ArrowRush', true),
    game('Red Light', 'Run, then freeze', '#FF5A6B', 'redlight', 'RedLight', true),
    game('Speed', 'No turns, just cards', '#E8603F', 'speed', 'Speed', true),
    game('Thumb War', 'One, two, three, four…', '#E8A05A', 'thumbwar', 'ThumbWar', true),
    game('Hand Slap', 'Slap or dodge', '#E8735A', 'handslap', 'HandSlap', true),
    game('Pick-up Sticks', 'Steady now…', '#C9A13F', 'sticks', 'PickUpSticks'),
    game('Fly Snack', 'Tongues out!', '#6CB54A', 'flysnack', 'FlySnack', true),
    game('Tag', "You're it!", '#6CB54A', 'tag', 'Tag', true),
    game('Pancake Flip', 'Toss and catch', '#E9A13B', 'pancake', 'PancakeFlip', true),
    game('Color Clash', 'Does the ink match?', '#B957D9', 'colorclash', 'ColorClash', true),
    game('Water Race', 'Fill the balloon', '#3FB6E0', 'water', 'WaterRace', true),
    game('Rodeo', 'Lasso the calves', '#D98A3B', 'rodeo', 'Rodeo', true),
    game('Big Fish', 'Eat and grow', '#2FB5C9', 'bigfish', 'BigFish', true),
    game('Bumper Cars', 'Pop their balloon', '#8A5CC9', 'bumper', 'BumperCars', true),
    game('Treasure Dig', 'Dig up the gold', '#E8A93B', 'dig', 'TreasureDig', true),
    game('Kite Fight', 'Cut the string', '#4FB4FF', 'kites', 'KiteFight', true),
    game('Fire Crew', 'Put it all out', '#E8404F', 'fire', 'FireCrew', true),
    game('Busy Bees', 'Draw the flight', '#F0B64C', 'bees', 'BusyBees', true),
    game('Mirror Duel', 'Bend the beam', '#4A3AA8', 'lasers', 'MirrorDuel', true),
    game('Spinning Tops', 'Spin and clash', '#F2803B', 'tops', 'SpinningTops', true),
    game('Sushi Belt', 'Grab your order', '#A8323F', 'sushi', 'SushiBelt', true),
    game('Jungle Swing', 'Let go in time', '#3FA35A', 'vines', 'JungleSwing', true),
    game('Brick Buster', 'Break through', '#24408F', 'bricks', 'BrickBuster', true),
    game('Capture the Flag', 'Steal it, run home', '#4FAE57', 'flag', 'CaptureFlag', true),
    game('Claw Machine', 'Grab the toys', '#8A5CC9', 'claw', 'ClawMachine', true),
    game('Ghost Light', 'Light up the dark', '#4A3486', 'ghosts', 'GhostLight', true),
    game('Tank Duel', 'First to 5', '#5DA84E', 'tanks', 'TankDuel', true),
    game('Sky Duel', 'First to 7 hits', '#3F9FE8', 'dogfight', 'SkyDuel', true),
    game('Meteor Push', 'Save your planet', '#4A3A9E', 'meteor', 'MeteorPush', true),
    game('Moon Landing', 'Land softly', '#5B4FA8', 'lander', 'MoonLanding', true),
    game('Castle Siege', 'Fire over the river', '#7C9A4E', 'castle', 'CastleSiege', true),
    game('Hot Bomb', 'Pass it on!', '#E25555', 'bomb', 'HotBomb', true),
    game('Snake Duel', "Don't crash", '#3B3F7A', 'snake', 'SnakeDuel', true),
    game('Paint Party', 'Cover the floor', '#A86BF0', 'paint', 'PaintParty', true),
    game('Pinball Duel', 'Guard your gap', '#6A3FC9', 'pinball', 'PinballDuel', true),
    game('Bubble Pop', 'All your fingers', '#2FB5C9', 'bubbles', 'BubblePop', true),
    game('Sling Puck', 'Clear your side', '#C98A4B', 'sling', 'SlingPuck', true),
    game('Frog Hop', 'Cross the road', '#3FAE5A', 'frogs', 'FrogHop', true),
    game('Ice Break', 'Thin ice, two penguins', '#4FB4D8', 'icebreak', 'IceBreak', true),
    game('Egg Catch', 'Mind the rotten ones', '#E8A83A', 'eggs', 'EggCatch', true),
    game('Balloon Pump', "Don't burst it", '#FF7FA8', 'balloon', 'BalloonPump', true),
    game('Mole Mash', '30 seconds', '#8A6A3B', 'moles', 'MoleMash', true),
    game('Honey Sneak', "Don't wake the bear", '#C98A2E', 'honey', 'HoneySneak', true),
    game('Ring Toss', 'Near 1, far 3', '#F2663B', 'rings', 'RingToss', true),
    game('Quick Draw', 'Fastest tap', '#E25555', 'quickdraw', 'QuickDraw', true),
    game('Sheepdogs', 'Fill your pen', '#5DBB63', 'sheep', 'Sheepdogs', true),
    game('Tightrope', 'Keep your balance', '#E0564F', 'tightrope', 'Tightrope', true),
  ]],
  ['Sports', [
    game('Goalkeeper', 'Read the curl', '#5FA35A', 'goalkeeper', 'Goalkeeper', true),
    game('High Jump', 'Take off on the mark', '#E9A23B', 'highjump', 'HighJump', true),
    game('Race Walk', 'Quick, but never run', '#5FA35A', 'racewalk', 'RaceWalk', true),
    game('Tennis', 'Bounce, then swipe', '#C9774A', 'tennis', 'Tennis', true),
    game('Swim Race', 'Stroke, stroke, breathe', '#3FA3E0', 'swimrace', 'SwimRace', true),
    game('Triple Jump', 'Hop, step and jump', '#D0603A', 'triplejump', 'TripleJump', true),
    game('Flying Disc', 'Throw, catch, throw back', '#E9B23B', 'flyingdisc', 'FlyingDisc', true),
    game('Relay', 'Pass it late, not too late', '#E07A3F', 'relay', 'Relay', true),
    game('Marathon', 'Pace yourself', '#5FA35A', 'marathon', 'Marathon', true),
    game('Board Break', 'Let go in the gold', '#8A5A2B', 'boardbreak', 'BoardBreak', true),
    game('Batting', 'Swing on time', '#3F7FE0', 'batting', 'Batting', true),
    game('Kayak Slalom', 'Paddle through the gates', '#2F9BC9', 'kayak', 'KayakSlalom', true),
    game('Shot Put', 'Power, then angle', '#6B6B7A', 'shotput', 'ShotPut', true),
    game('Speed Skating', 'Find the rhythm', '#5FA8D3', 'speedskating', 'SpeedSkating', true),
    game('Horseshoes', 'Ring the stake', '#B8743A', 'horseshoes', 'Horseshoes', true),
    game('Pole Vault', 'Sprint, plant, push', '#E07A3F', 'polevault', 'PoleVault', true),
    game('Surf Ride', 'Stay in the pocket', '#2F9BC9', 'surfride', 'SurfRide', true),
    game('Limbo', 'How low can you go', '#E0364F', 'limbo', 'Limbo', true),
    game('Velodrome', 'Sprint, rest, slipstream', '#E0364F', 'velodrome', 'Velodrome', true),
    game('Biathlon', 'Ski, then shoot', '#5FA8D3', 'biathlon', 'Biathlon', true),
    game('Sail Race', 'Zigzag into the wind', '#2F9BC9', 'sailrace', 'SailRace', true),
    game('Discus', 'Spin and let go', '#E9A23B', 'discus', 'Discus', true),
    game('Axe Throw', 'Blade first', '#8A5A2B', 'axethrow', 'AxeThrow', true),
    game('Javelin', 'Run, raise, throw', '#E9A23B', 'javelin', 'Javelin', true),
    game('Bobsled', 'Stay in the run', '#7FB6D9', 'bobsled', 'Bobsled', true),
    game('Trampoline', 'Bounce and flip', '#E0364F', 'trampoline', 'Trampoline', true),
    game('Parachute Drop', 'Land on the target', '#FF8F3A', 'parachute', 'ParachuteDrop', true),
    game('Long Drive', 'Swing, power, aim', '#6CCB5F', 'longdrive', 'LongDrive', true),
    game('Canoe Race', 'Left, right, left', '#2F9BC9', 'canoe', 'CanoeRace', true),
    game('Badminton', 'Smash it high', '#FFFDF7', 'badminton', 'Badminton', true),
    game('Disc Golf', 'Mind the curve', '#3F8F4E', 'discgolf', 'DiscGolf', true),
    game('Ski Jump', 'Go at the lip', '#8AA7C9', 'skijump', 'SkiJump', true),
    game('Long Jump', 'Do not foul', '#C9573C', 'longjump', 'LongJump', true),
    game('Croquet', 'Hoop, hoop, peg', '#7CC46B', 'croquet', 'Croquet', true),
    game('Field Goal', 'Mind the wind', '#B5651D', 'fieldgoal', 'FieldGoal', true),
    game('Hopscotch', 'One foot, two feet', '#FFB347', 'hopscotch', 'Hopscotch', true),
    game('Wheelie', 'Front wheel up', '#E0A458', 'wheelie', 'Wheelie', true),
    game('Speed Stack', 'Up, down, again', '#4FB4FF', 'speedstack', 'SpeedStack', true),
    game('Pearl Dive', 'Mind your air', '#7CC4F0', 'pearldive', 'PearlDive', true),
    game('Snail Race', 'Slow and steady', '#8FD46B', 'snailrace', 'SnailRace', true),
    game('Swing Set', 'Pump to the top', '#FF7FA8', 'swingset', 'SwingSet', true),
    game('Sack Race', 'Left, right, hop', '#C9A06B', 'sackrace', 'SackRace', true),
    game('Can Knockdown', 'Clear the shelf', '#C9D3DB', 'cans', 'CanKnockdown', true),
    game('Paper Football', 'Hang it off the edge', '#FFFDF7', 'paperfootball', 'PaperFootball'),
    game('Leaf Sweep', 'Blow them over', '#E8603F', 'leafsweep', 'LeafSweep', true),
    game('Seed Spit', 'Far, but not too far', '#6CCB5F', 'seedspit', 'SeedSpit'),
    game('Conkers', 'Smash it in the middle', '#8A4B22', 'conkers', 'Conkers', true),
    game('Bottle Flip', 'Land it standing', '#4FB4FF', 'bottleflip', 'BottleFlip', true),
    game('Bag Toss', 'Lob it in the hole', '#E9B872', 'bagtoss', 'BagToss'),
    game('Air Hockey', 'Smash it in', '#3FA9F5', 'airhockey', 'AirHockey', true),
    game('Carrom', 'Flick into the corners', '#C98B4F', 'carrom', 'Carrom'),
    game('Tiddlywinks', 'Flip into the pot', '#E85A8A', 'tiddlywinks', 'Tiddlywinks'),
    game('Shove Penny', 'Fill every bed', '#B9803F', 'shovepenny', 'ShovePenny'),
    game('Slot Cars', 'Brake before the bends', '#E8603F', 'slotcars', 'SlotCars', true),
    game('Fencing', 'Lunge, parry, touché', '#5B6FD0', 'fencing', 'Fencing', true),
    game('Batter Up', 'Pitch and swing', '#D98E48', 'batter', 'BatterUp', true),
    game('Hurdles', 'Run and jump', '#E0704F', 'hurdles', 'Hurdles', true),
    game('Hammer Throw', 'Spin and let go', '#4FA84A', 'hammer', 'HammerThrow', true),
    game('Log Roll', 'Stay on the log', '#B97A47', 'logroll', 'LogRoll', true),
    game('High Dive', 'Spin, then straight', '#3FB4E8', 'dive', 'HighDive', true),
    game('Stone Skip', 'Tap every bounce', '#2A7FC9', 'skip', 'StoneSkip', true),
    game('Arm Wrestling', 'Hit the sweet spot', '#F2B93B', 'arm', 'ArmWrestling', true),
    game('Soccer', 'First to 5', C.green, 'soccer', 'Soccer', true),
    game('Basketball', 'One court', C.orange, 'basketball', 'Basketball', true),
    game('Beach Volley', 'First to 7', '#E8A83A', 'volley', 'BeachVolley', true),
    game('Penalty Kicks', 'Kick and save', '#2FA05A', 'penalty', 'PenaltyKicks', true),
    game('Ping Pong', 'First to 7', '#2F7FC0', 'pingpong', 'PingPong', true),
    game('Table Football', 'Slide and kick', '#37A862', 'foosball', 'TableFootball', true),
    game('Bowling', '5 frames', C.purple, 'bowling', 'Bowling', true),
    game('Mini Golf', '5 holes', '#7CC242', 'minigolf', 'MiniGolf', true),
    game('Pool', '8-ball', C.teal, 'pool', 'Pool'),
    game('Darts', '201 to zero', '#2F7D55', 'darts', 'Darts', true),
    game('Archery', 'Moving targets', '#3FA7C9', 'archery', 'Archery', true),
    game('Curling', 'Closest wins', '#6FA8D8', 'curling', 'Curling', true),
    game('Bocce', 'Closest to the jack', '#C9A25B', 'bocce', 'Bocce'),
    game('Robot Boxing', 'Punch and guard', '#F2A93B', 'boxing', 'RobotBoxing', true),
    game('Sumo', 'Push them out', '#E0A458', 'sumo', 'Sumo', true),
    game('Joust', 'Lance on the shield', '#C9475B', 'joust', 'Joust', true),
    game('Tug of War', 'Tap fast!', '#5DBB63', 'tug', 'TugOfWar', true),
    game('Ski Race', 'Mind the trees', '#5FB4E0', 'ski', 'SkiRace', true),
    game('Rowing Race', 'Left, right, left', '#3F9FD8', 'rowing', 'RowingRace', true),
    game('Jump Rope', 'Jump or duck', '#F2A93B', 'skipping', 'JumpRope', true),
    game('Turbo Loop', 'Race 5 laps', '#E8604C', 'loop', 'TurboLoop', true),
    game('Snowball Fight', 'Dodge and throw', '#5FB4E0', 'snowball', 'SnowballFight', true),
    game('Gone Fishing', 'One pond', '#2F9BC9', 'fishing', 'GoneFishing', true),
  ]],
  ['Wits', [
    game('Kitchen Chemistry', 'Salt is NaCl', '#E8894A', 'chemistry', 'KitchenChemistry', true),
    game('Head to Toe', 'A chest in an orchestra', '#B5774A', 'headtotoe', 'HeadToToe', true),
    game('Last Digit', 'Forget the rest', '#4B8FB8', 'lastdigit', 'LastDigit', true),
    game('How Old?', 'Two people, one sum', '#D96C8A', 'howold', 'HowOld', true),
    game('Which Doctor?', 'Heart, skin or teeth', '#4C9FC0', 'whichdoctor', 'WhichDoctor', true),
    game('On Board', 'Say it like a sailor', '#3A78B0', 'onboard', 'OnBoard', true),
    game('Round the Field', 'From the area to the fence', '#73A845', 'roundfield', 'RoundTheField', true),
    game('Pay Day', 'Long days pay double', '#D8A534', 'payday', 'PayDay', true),
    game('Fancy Colours', 'What is crimson?', '#B23A5E', 'colournames', 'ColourNames', true),
    game('What Goes Where?', 'A beret, a sash, an anklet', '#4E9A7B', 'wearit', 'WearIt', true),
    game('Miles to Go', 'Miles and kilometres', '#6FAE4E', 'milestogo', 'MilesToGo', true),
    game('Page to Page', 'Count the first one too', '#B5713C', 'pagetopage', 'PageToPage', true),
    game('Sports Talk', 'Who says birdie?', '#E0A030', 'sportstalk', 'SportsTalk', true),
    game('Star Pictures', 'Cygnus is a swan', '#4C5AA8', 'starpictures', 'StarPictures', true),
    game('Handshakes', 'Everyone with everyone', '#5CA9A0', 'handshakes', 'Handshakes', true),
    game('Middle Number', 'Put them in order first', '#D9B23A', 'middlenumber', 'MiddleNumber', true),
    game('Fahrenheit', 'Celsius the other way', '#D65A4A', 'fahrenheit', 'Fahrenheit', true),
    game('Mirror Lines', 'Fold it in half', '#C06FB2', 'mirrorlines', 'MirrorLines', true),
    game('Corner Sum', 'Add up the angles', '#E0913A', 'cornersum', 'CornerSum', true),
    game('Mr and Mrs', 'The stallion and his mare', '#7DA84A', 'femaleanimals', 'FemaleAnimals', true),
    game('What Does It Measure?', 'Barometer, sonar and more', '#7F8FB0', 'measures', 'Measures', true),
    game('Where Do They Work?', 'The judge, the miner, the chef', '#D98A4B', 'workplaces', 'Workplaces', true),
    game('How Many Zeros?', 'Millions written out', '#4D5B94', 'zeros', 'Zeros', true),
    game('Clock Hands', 'The angle they make', '#C7604F', 'clockhands', 'ClockHands', true),
    game('Fruit Sums', 'What is a cherry worth?', '#E25563', 'fruitsums', 'FruitSums', true),
    game('Three Views', 'From above, left or right', '#6A86D0', 'fromthefront', 'FromTheFront', true),
    game('Radio Alphabet', 'Alfa, Bravo, and then?', '#3E9C82', 'radioalphabet', 'RadioAlphabet', true),
    game('Anniversaries', 'Silver, pearl, gold', '#C98BB9', 'anniversaries', 'Anniversaries', true),
    game('Next Bus', 'How long do you wait?', '#D7574A', 'nextbus', 'NextBus', true),
    game('Hidden Spots', 'What the tower of dice hides', '#7D6BB5', 'hiddenspots', 'HiddenSpots', true),
    game('Match Numbers', 'How many does it take?', '#C9A24B', 'matchsticks', 'MatchNumbers', true),
    game('National Flowers', 'A thistle for Scotland', '#E26A9C', 'nationalflowers', 'NationalFlowers', true),
    game('Roman Names', 'Zeus is Jupiter, and Hera?', '#B58F3A', 'romannames', 'RomanNames', true),
    game('Full Tank', 'How much for the trip?', '#E8B92F', 'fuel', 'Fuel', true),
    game('How Many Legs?', 'A spider, a hen and a dog', '#7BC043', 'legs', 'Legs', true),
    game('Which Way Now?', 'Left, right, about-turn', '#4FA36B', 'whichwaynow', 'WhichWayNow', true),
    game('Deserts', 'Where is the Gobi?', '#E8A04C', 'deserts', 'Deserts', true),
    game('Root or Leaf?', 'Which part do we eat?', '#C9603E', 'plantparts', 'PlantParts', true),
    game('On the Map', 'How far is it really?', '#6C9BC4', 'mapscale', 'MapScale', true),
    game('Fold the Cube', 'What lies opposite?', '#E8A23A', 'foldcube', 'FoldCube', true),
    game('How Many Ways?', 'From the house to the star', '#7C8AA5', 'waycount', 'WayCount', true),
    game('Bones', 'What does the doctor call it?', '#5BB8A6', 'bones', 'Bones', true),
    game('Days Between', 'How long until then?', '#D9668A', 'daysbetween', 'DaysBetween', true),
    game('The Longest Rope', 'If you pulled it straight', '#C98A4B', 'longestrope', 'LongestRope', true),
    game('How Many Triangles?', 'The big ones count too', '#E86FA4', 'triangles', 'Triangles', true),
    game('Bar Chart', 'Read it off the bars', '#7BC043', 'barchart', 'BarChart', true),
    game('Greek Letters', 'Which one is theta?', '#4C7FD9', 'greekletters', 'GreekLetters', true),
    game('Who Is It?', 'Your mother’s brother is…', '#F0B23E', 'relatives', 'Relatives', true),
    game('Enough for All', 'One recipe, more guests', '#F08A5D', 'recipe', 'Recipe', true),
    game('Small Change', 'How much is on the counter?', '#FFB547', 'coincount', 'CoinCount', true),
    game('Where Will It Bounce?', 'Four gates, one ball', '#FF6B6B', 'bounceguess', 'BounceGuess', true),
    game('Mirror Clock', 'The time, back to front', '#6C5BA8', 'mirrorclock', 'MirrorClock', true),
    game('Mythical Beasts', 'Who has snakes for hair?', '#5AA469', 'mythical', 'Mythical', true),
    game('State Capitals', 'Not always the big city', '#D98E4A', 'statecapitals', 'StateCapitals', true),
    game('Part of It', 'Three quarters of sixty', '#F08A5D', 'fractionof', 'FractionOf', true),
    game('Museums', 'Where is the Uffizi?', '#D9A441', 'museums', 'Museums', true),
    game('Colours Abroad', 'Rojo, jaune, schwarz', '#E86FA4', 'coloursabroad', 'ColoursAbroad', true),
    game('Row Sums', 'One and two and three…', '#B9814B', 'rowsum', 'RowSum', true),
    game('Next Prime', 'Which one comes next?', '#3FA99A', 'nextprime', 'NextPrime', true),
    game('Airports', 'Which city is it for?', '#4C9BFF', 'airports', 'Airports', true),
    game('Pasta Words', 'What does farfalle mean?', '#F0B23E', 'pastashapes', 'PastaShapes', true),
    game('What Are the Odds?', 'How likely is it?', '#7E57C2', 'odds', 'Odds', true),
    game('Minus Times Minus', 'Two wrongs make a right', '#6CB9E8', 'minustimes', 'MinusTimes', true),
    game('Number Prefixes', 'Tri-, penta-, octo-', '#FF8A5C', 'prefixes', 'Prefixes', true),
    game('What in Space?', 'Is Titan a moon?', '#4F3F9E', 'spacewhat', 'SpaceWhat', true),
    game('Winds', 'Where does the mistral blow?', '#5CC9C0', 'winds', 'Winds', true),
    game('At the Till', 'Two prices, one sum', '#E9A23B', 'till', 'Till', true),
    game('World Firsts', 'Who was there before anyone?', '#4C9BFF', 'firsts', 'Firsts', true),
    game('National Animals', 'Whose is the unicorn?', '#37B26C', 'nationalanimals', 'NationalAnimals', true),
    game('Phrasal Verbs', 'Give up, put off, carry on', '#A86BF0', 'phrasal', 'Phrasal', true),
    game('Shorten It', 'Twelve eighteenths are…', '#FF6F91', 'shorten', 'Shorten', true),
    game('Idioms', 'Under the weather is…?', '#37B26C', 'idioms', 'Idioms', true),
    game('Music Words', 'Forte, piano, allegro', '#D9534F', 'musicwords', 'MusicWords', true),
    game('Volcanoes', 'Where does Etna smoke?', '#E8743B', 'volcanoes', 'Volcanoes', true),
    game('Best Buy', 'Three for two or four for three?', '#FFB547', 'bestbuy', 'BestBuy', true),
    game('Trees', 'Where do acorns grow?', '#37B26C', 'trees', 'Trees', true),
    game('Team Size', 'How many on the pitch?', '#5CC9C0', 'teamsize', 'TeamSize', true),
    game('Adding Fractions', 'A half and a quarter', '#FF6F91', 'addfractions', 'AddFractions', true),
    game('Box Volume', 'How many cubes fit in?', '#E9A23B', 'boxvolume', 'BoxVolume', true),
    game('Star Signs', 'Leo is the lion', '#4F3F9E', 'starsigns', 'StarSigns', true),
    game('Two Meanings', 'Flies at night, hits a ball', '#37B26C', 'twomeanings', 'TwoMeanings', true),
    game('Halfway', 'Right in the middle', '#4C9BFF', 'halfway', 'Halfway', true),
    game('Double It', 'Twice as much', '#FF6F91', 'doubleit', 'DoubleIt', true),
    game('Explorers', 'Marco Polo went to…', '#37B26C', 'explorers', 'Explorers', true),
    game('Cheeses', 'Where is feta from?', '#FFB547', 'cheeses', 'Cheeses', true),
    game('Missing Factor', 'Seven times what?', '#4C9BFF', 'missingfactor', 'MissingFactor', true),
    game('Triangle Area', 'Half of the box', '#A86BF0', 'trianglearea', 'TriangleArea', true),
    game('Un or In?', 'Unhappy, impossible', '#5B8DEF', 'unorin', 'UnOrIn', true),
    game('Moons', 'Titan goes round…', '#4F3F9E', 'moons', 'Moons', true),
    game('Round the Edge', 'How long is the fence?', '#6DB65B', 'roundtheedge', 'RoundTheEdge', true),
    game('Up to a Thousand', 'What is missing?', '#A86BF0', 'uptothousand', 'UpToAThousand', true),
    game('Festivals', 'Where is Songkran?', '#FF6F91', 'festivals', 'Festivals', true),
    game('Into Nouns', 'Decide, decision', '#A86BF0', 'intonouns', 'IntoNouns', true),
    game('Mixed Numbers', 'Seven thirds are…', '#FF8A3D', 'mixednumbers', 'MixedNumbers', true),
    game('About How Much?', 'Nearly fifty times twenty', '#2F9FD0', 'abouthowmuch', 'AboutHowMuch', true),
    game('Odd Word Out', 'Apple, pear, sock, plum', '#A86BF0', 'oddwordout', 'OddWordOut', true),
    game('Bridge Words', 'Rain, bow, tie', '#2F9FD0', 'bridgewords', 'BridgeWords', true),
    game('Brackets', 'These come first', '#4C9BFF', 'brackets', 'Brackets', true),
    game('Dart Sums', 'Treble twenty, double five', '#E0364F', 'dartsums', 'DartSums', true),
    game('Thank You', 'Who says kiitos?', '#E9A23B', 'thankyou', 'ThankYou', true),
    game('Old Names', 'Where was Constantinople?', '#2F9FD0', 'oldnames', 'OldNames', true),
    game('Divides By', 'Nothing left over', '#A86BF0', 'dividesby', 'DividesBy', true),
    game('Out of a Hundred', 'Three quarters in percent', '#D9825B', 'outofahundred', 'OutOfAHundred', true),
    game('How Many?', 'Keys on a piano?', '#A86BF0', 'howmany', 'HowMany', true),
    game('Little Words', 'Good at, afraid of…', '#FF6F91', 'littlewords', 'LittleWords', true),
    game('Hidden Animals', 'Who sits in the pigment?', '#16A085', 'hiddenanimals', 'HiddenAnimals', true),
    game('Leap Year', 'Was 1900 one?', '#4FB4E8', 'leapyear', 'LeapYear', true),
    game('Ologies', 'What is mycology about?', '#5B8DEF', 'ologies', 'Ologies', true),
    game('Big Cities', 'Where is Mumbai?', '#E0364F', 'bigcities', 'BigCities', true),
    game('Centuries', '1789 was in the…?', '#D9825B', 'centuries', 'Centuries', true),
    game('Parts of an Hour', 'Two thirds in minutes', '#E9A23B', 'hourparts', 'HourParts', true),
    game('Famous Pairs', 'Salt and…?', '#FF8A3D', 'famouspairs', 'FamousPairs', true),
    game('Animal Class', 'Is a newt a reptile?', '#2F9FD0', 'animalclass', 'AnimalClass', true),
    game('Dances', 'Where is the tango from?', '#E0364F', 'dances', 'Dances', true),
    game('Move the Point', 'Times ten, divided by ten', '#7CC4F0', 'movethepoint', 'MoveThePoint', true),
    game('Backwards', 'What is a REGIT?', '#5B4BC4', 'backwards', 'Backwards', true),
    game('No Vowels', 'RBBT, BTTL, CNDL', '#E9A23B', 'novowels', 'NoVowels', true),
    game('Gemstones', 'Which colour is jade?', '#16A085', 'gemstones', 'Gemstones', true),
    game('Digit Sum', 'Four and seven and nine', '#3D7DD8', 'digitsum', 'DigitSum', true),
    game('Count Abroad', 'How many is sieben?', '#16A085', 'countabroad', 'CountAbroad', true),
    game('Which Kind', 'Noun, verb or adverb?', '#A86BF0', 'whichkind', 'WhichKind', true),
    game('Right Tool', 'Who beats the eggs?', '#D9825B', 'righttool', 'RightTool', true),
    game('Two Unknowns', 'First a, then b', '#37B26C', 'twounknowns', 'TwoUnknowns', true),
    game('Lakes', 'Where is Lake Como?', '#2F9FD0', 'lakes', 'Lakes', true),
    game('Dog Breeds', 'Where is the corgi from?', '#B5794A', 'dogbreeds', 'DogBreeds', true),
    game('Animal Bests', 'Tallest, fastest, loudest', '#37B26C', 'animalbests', 'AnimalBests', true),
    game('Ratios', 'Two to three, eight to…?', '#E9A23B', 'ratios', 'Ratios', true),
    game('World Clocks', 'Noon here, night there', '#5B4BC4', 'worldclocks', 'WorldClocks', true),
    game('Spoken There', 'What do they speak?', '#FF6FA8', 'spokenthere', 'SpokenThere', true),
    game('Solid Shapes', 'How many corners?', '#16A085', 'solidshapes', 'SolidShapes', true),
    game('Meeting Point', 'Where do 4 and 6 meet?', '#E9A23B', 'meetingpoint', 'MeetingPoint', true),
    game('Like a Fox', 'Vulpine, feline, bovine', '#FF8A3D', 'likeafox', 'LikeAFox', true),
    game('Story Folk', 'Who lost the slipper?', '#A86BF0', 'storyfolk', 'StoryFolk', true),
    game('Which Sign', 'Twelve what three is four?', '#16A085', 'whichsign', 'WhichSign', true),
    game('All Round', 'How long is the fence?', '#37B26C', 'allround', 'AllRound', true),
    game('Islands', 'Whose is Crete?', '#2F9FD0', 'islands', 'Islands', true),
    game('Good, Better', 'And the best?', '#A86BF0', 'goodbetter', 'GoodBetter', true),
    game('Past Noon', 'When is 17:40?', '#5B4BC4', 'pastnoon', 'PastNoon', true),
    game('Share Out', 'Seventy-two by eight', '#FF6FA8', 'shareout', 'ShareOut', true),
    game('Phobias', 'Who is afraid of clowns?', '#6B5BA8', 'phobias', 'Phobias', true),
    game('Made From', 'What makes a raisin?', '#FF8A3D', 'madefrom', 'MadeFrom', true),
    game('Find X', 'Three x plus four', '#2F6FE0', 'findx', 'FindX', true),
    game('Common Factor', 'What goes into both?', '#E0364F', 'commonfactor', 'CommonFactor', true),
    game('Nationalities', 'Dutch or Danish?', '#FF6FA8', 'nationalities', 'Nationalities', true),
    game('Greek Gods', 'Who rules the sea?', '#5B8DEF', 'greekgods', 'GreekGods', true),
    game('Powers', 'Two to the fifth', '#6B5BA8', 'powers', 'Powers', true),
    game('Remainders', 'What is left over?', '#E9A23B', 'remainders', 'Remainders', true),
    game('Sports Kit', 'Who needs a puck?', '#37B26C', 'sportskit', 'SportsKit', true),
    game('Over the Pond', 'Lift or elevator?', '#E0364F', 'overthepond', 'OverThePond', true),
    game('Square Roots', 'Which number, twice?', '#16A085', 'squareroots', 'SquareRoots', true),
    game('Later On', 'Ten past nine plus fifty', '#2F6FE0', 'lateron', 'LaterOn', true),
    game('Composers', 'Who wrote Carmen?', '#E0364F', 'composers', 'Composers', true),
    game('Short Forms', 'It’s or its?', '#FFB020', 'shortforms', 'ShortForms', true),
    game('Dozens', 'Three dozen and two', '#E9A23B', 'dozens', 'Dozens', true),
    game('Units', 'Metres into centimetres', '#16A085', 'units', 'Units', true),
    game('Mountains', 'Where is Kilimanjaro?', '#5B8DEF', 'mountains', 'Mountains', true),
    game('Beginnings', 'Un-, in- or dis-?', '#FF6FA8', 'beginnings', 'Beginnings', true),
    game('Third Angle', 'Up to 180', '#16A085', 'thirdangle', 'ThirdAngle', true),
    game('How Fast', 'Kilometres and hours', '#5B4BC4', 'howfast', 'HowFast', true),
    game('Silent Letters', 'The K in knife', '#6B5BA8', 'silentletters', 'SilentLetters', true),
    game('Body Parts', 'Where is the shin?', '#FF6FA8', 'bodyparts', 'BodyParts', true),
    game('Averages', 'Level out the three', '#37B26C', 'averages', 'Averages', true),
    game('Floor Area', 'How big is the room?', '#C9773C', 'floorarea', 'FloorArea', true),
    game('Rivers', 'Which river is in Paris?', '#2F6FE0', 'rivers', 'Rivers', true),
    game('Word Halves', 'Rain plus…? Bow!', '#FF6FA8', 'wordhalves', 'WordHalves', true),
    game('Percent Of', 'A quarter of eighty', '#16A085', 'percentof', 'PercentOf', true),
    game('Find the Gap', 'Something plus seven', '#C9773C', 'findthegap', 'FindTheGap', true),
    game('Authors', 'Who wrote Dracula?', '#C9773C', 'authors', 'Authors', true),
    game('Inventors', 'Who found X-rays?', '#16A085', 'inventors', 'Inventors', true),
    game('Sound-Alikes', 'See or sea?', '#E9A23B', 'soundalikes', 'SoundAlikes', true),
    game('Below Zero', 'Mind the minus', '#4FB4FF', 'belowzero', 'BelowZero', true),
    game('Painters', 'Who painted it?', '#E9A23B', 'painters', 'Painters', true),
    game('World Food', 'Where is it from?', '#C9773C', 'worldfood', 'WorldFood', true),
    game('Animal Homes', 'A bee lives in a…?', '#5FA35A', 'animalhomes', 'AnimalHomes', true),
    game('Times First', 'Two plus three times four', '#3F7FE0', 'timesfirst', 'TimesFirst', true),
    game('Proverbs', 'Better late than…?', '#C9773C', 'proverbs', 'Proverbs', true),
    game('Currencies', 'Yen, pound or peso?', '#16A085', 'currencies', 'Currencies', true),
    game('Instruments', 'Strings, brass or wind?', '#E0364F', 'instruments', 'Instruments', true),
    game('Decimals', 'What is three quarters?', '#3F7FE0', 'decimals', 'Decimals', true),
    game('Hello World', 'Hola, ciao or aloha?', '#3F7FE0', 'helloworld', 'HelloWorld', true),
    game('Landmarks', 'Where in the world is it?', '#E9A23B', 'landmarks', 'Landmarks', true),
    game('Elements', 'Au is gold, Fe is…?', '#16A085', 'elements', 'Elements', true),
    game('Planets', 'Which one has rings?', '#5B6CFF', 'planets', 'Planets', true),
    game('Months', 'What comes after March?', '#37B26C', 'months', 'Months', true),
    game('Jobs', 'Who fixes teeth?', '#3F7FE0', 'jobs', 'Jobs', true),
    game('Animal Groups', 'A pride of lions', '#E9A23B', 'animalgroups', 'AnimalGroups', true),
    game('Recycling', 'Which bin?', '#5FA35A', 'recycling', 'Recycling', true),
    game('Half It', 'Half of 86?', '#FF8A3D', 'halfit', 'HalfIt', true),
    game('Square Numbers', 'Seven times seven', '#E0364F', 'squarenumbers', 'SquareNumbers', true),
    game('Synonyms', 'Same meaning', '#5FA35A', 'synonyms', 'Synonyms', true),
    game('Colour Mix', 'Red and yellow make…?', '#FF8A3D', 'colourmix', 'ColourMix', true),
    game('Continents', 'Where in the world?', '#3F7FE0', 'continents', 'Continents', true),
    game('Times Tables', 'Up to twelve twelves', '#E0364F', 'timestables', 'TimesTables', true),
    game('Missing Letter', 'Fill the gap', '#B98CFF', 'missingletter', 'MissingLetter', true),
    game('Flags', 'Whose flag is it?', '#E0364F', 'flags', 'Flags', true),
    game('Plurals', 'One mouse, two…?', '#37B26C', 'plurals', 'Plurals', true),
    game('Past Tense', 'Today go, yesterday…?', '#C9773C', 'pasttense', 'PastTense', true),
    game('Animal Sounds', 'Moo, oink or baa?', '#E9A23B', 'animalsounds', 'AnimalSounds', true),
    game('Rhymes', 'Cat rhymes with…?', '#FF8A3D', 'rhymes', 'Rhymes', true),
    game('Capitals', 'Name the capital city', '#5FA35A', 'capitals', 'Capitals', true),
    game('Opposites', 'Hot and…?', '#E0364F', 'opposites', 'Opposites', true),
    game('Baby Animals', 'Kitten, foal or joey?', '#E9A23B', 'babyanimals', 'BabyAnimals', true),
    game('Spelling Bee', 'Spot the right spelling', '#FFC93D', 'spellingbee', 'SpellingBee', true),
    game('Largest Fraction', 'Which is biggest?', '#3FA3A3', 'largestfraction', 'LargestFraction', true),
    game('Round It', 'Nearest ten or hundred', '#C9773C', 'roundit', 'RoundIt', true),
    game('Dice Total', 'Add up the dice', '#E8603F', 'dicetotal', 'DiceTotal', true),
    game('Biggest Sum', 'Which comes to most?', '#3FA3A3', 'biggestsum', 'BiggestSum', true),
    game('Measure It', 'Read the ruler', '#FFE48A', 'measureit', 'MeasureIt', true),
    game('Count the Sides', 'How many edges?', '#7FC8F8', 'countsides', 'CountSides', true),
    game('Fraction Pie', 'How much is filled?', '#E9A23B', 'fractionpie', 'FractionPie', true),
    game('Angle Guess', 'Count the degrees', '#3FA3A3', 'angleguess', 'AngleGuess', true),
    game('Tally Marks', 'Bundles of five', '#C9773C', 'tallymarks', 'TallyMarks', true),
    game('Sale Price', 'What do you pay?', '#E0364F', 'saleprice', 'SalePrice', true),
    game('Time Gap', 'From one clock to the other', '#B98CFF', 'timegap', 'TimeGap', true),
    game('Prime Pick', 'Only one is prime', '#3FA3A3', 'primepick', 'PrimePick', true),
    game('Weekday', 'Count the days', '#D9764A', 'weekday', 'Weekday', true),
    game('Read the Gauge', 'Mind the marks', '#C9573C', 'gauge', 'Gauge', true),
    game('Cube Count', 'Count the hidden ones too', '#E0A040', 'cubecount', 'CubeCount', true),
    game('Next in Line', 'Find the rule', '#4A7FC9', 'nextinline', 'NextInLine', true),
    game('Roman Numerals', 'XLIV is not 66', '#8A6A4A', 'romannumerals', 'RomanNumerals', true),
    game('Grid Spot', 'Find C4 first', '#6DB53F', 'gridspot', 'GridSpot', true),
    game('Yacht', 'Twelve boxes to fill', '#3FA3A3', 'yacht', 'Yacht'),
    game('Compass', 'Which way from north?', '#C9A04A', 'compass', 'Compass', true),
    game('Bigger Slice', 'More filling wins', '#D9405A', 'biggerslice', 'BiggerSlice', true),
    game('Number Line', 'Where does it go?', '#4A7FC9', 'numberline', 'NumberLine', true),
    game('Clock Time', 'Read the hands', '#B98CFF', 'clocktime', 'ClockTime', true),
    game('Exact Change', 'Pay it to the coin', '#E9A23B', 'exactchange', 'ExactChange', true),
    game('Balance Puzzle', 'Which side is heavier?', '#6B6B7A', 'balance', 'BalancePuzzle', true),
    game('Tube Race', 'Same tubes, sort first', '#8A5CC9', 'tuberace', 'TubeRace', true),
    game('Path Sum', 'Add up to the target', '#E9A23B', 'pathsum', 'PathSum', true),
    game('Echo Pads', 'Play the tune back', '#B98CFF', 'echopads', 'EchoPads', true),
    game('Shadow Match', 'Turned, not flipped', '#3A3A48', 'shadowmatch', 'ShadowMatch', true),
    game('Word Hunt Race', 'Same grid, eight words', '#5DBB8E', 'wordhuntrace', 'WordHuntRace', true),
    game('Pottery', 'Shape the spinning clay', '#C9774A', 'pottery', 'Pottery', true),
    game('Binary Race', 'Suns and moons', '#6A5ACD', 'binaryrace', 'BinaryRace', true),
    game('Crate Race', 'Every crate on a spot', '#C98A4A', 'craterace', 'CrateRace', true),
    game('Five Changes', 'Spot what is different', '#3FBF5A', 'fivechanges', 'FiveChanges', true),
    game('Untangle Race', 'Same knot, who first?', '#6A5ACD', 'untanglerace', 'UntangleRace', true),
    game('Patience Race', 'One up or one down', '#3F8F4E', 'patiencerace', 'PatienceRace', true),
    game('Twenty-One', 'Card or stand?', '#3F8F4E', 'twentyone', 'TwentyOne'),
    game('Letter Hunt', 'Guess the word', '#FFFDF7', 'letterhunt', 'LetterHunt'),
    game('Ten Seconds', 'Count in your head', '#B98CFF', 'tenseconds', 'TenSeconds', true),
    game('Coin Line', 'Take from the ends', '#FFC93D', 'coinline', 'CoinLine'),
    game('Mine Hunt', 'Dig up the mines', '#6CCB5F', 'minehunt', 'MineHunt'),
    game('Lantern Race', 'Light them all', '#3B2F5C', 'lanternrace', 'LanternRace', true),
    game('Gem Duel', 'Swap and score', '#B98CFF', 'gemduel', 'GemDuel'),
    game('Crazy Eights', 'Eights are wild', '#4FB4FF', 'crazyeights', 'CrazyEights'),
    game('Patolli', 'Beans and suns', '#F2C14E', 'patolli', 'Patolli'),
    game('Hot Dice', 'Bank or bust', '#3FA34D', 'hotdice', 'HotDice'),
    game('Dice Poker', 'Best of five dice', '#A9683A', 'dicepoker', 'DicePoker'),
    game('Turtle Flip', 'Last flip wins', '#6CCB5F', 'turtleflip', 'TurtleFlip'),
    game('Bulls & Cows', 'Crack your code', '#C98B4F', 'bulls', 'BullsAndCows', true),
    game('Morra', 'Call the total', '#FF7FA8', 'morra', 'Morra', true),
    game('Chopsticks', 'Fingers count', '#FFD8B0', 'chopsticks', 'Chopsticks'),
    game('Pile Split', 'Never even', '#9AA5B1', 'pilesplit', 'PileSplit'),
    game('Seesaw', 'Don\'t tip it', '#C98B4F', 'seesaw', 'Seesaw'),
    game('Pick Fifteen', 'Three that make 15', '#FFC93D', 'pickfifteen', 'PickFifteen'),
    game('Marshmallow Roast', 'Golden, not burnt', '#FFD68C', 'marshmallow', 'MarshmallowRoast', true),
    game('Sudoku Race', 'Same puzzle, fastest wins', '#5A62C9', 'sudokurace', 'SudokuRace', true),
    game('Beetle Drive', 'Roll the whole bug', '#6CCB5F', 'beetle', 'BeetleDrive', true),
    game('Ship, Captain & Crew', '6, 5, 4, then cargo', '#3FA9F5', 'shipcaptain', 'ShipCaptainCrew'),
    game('Tower Race', 'Move the tower first', '#FFC93D', 'towers', 'TowerRace', true),
    game('Snap!', 'Tap when they match', '#4FB4C8', 'snap', 'Snap', true),
    game('Pig Dice', 'Roll or hold?', '#F08FB0', 'pig', 'PigDice'),
    game('Flash Grid', 'Remember the squares', '#B957D9', 'flashgrid', 'FlashGrid', true),
    game('Number Hunt', 'Find it first', '#B957D9', 'numberhunt', 'NumberHunt', true),
    game('Word Scramble', 'Unjumble the word', '#4FA84A', 'scramble', 'WordScramble'),
    game('Head Count', 'How many went by?', '#6CB54A', 'headcount', 'HeadCount', true),
    game('Sim', 'No triangles!', '#E8603F', 'sim', 'Sim'),
    game('Safe Cracker', 'Feel the click', '#4FA356', 'safe', 'SafeCracker', true),
    game('Potion Mix', 'Three taps at once', '#7A4BC9', 'potion', 'PotionMix', true),
    game('Pipe Rush', 'Bring the water', '#1FA39A', 'pipes', 'PipeRush', true),
    game('Train Yard', 'Work the switches', '#5DA84B', 'trains', 'TrainYard', true),
    game('Candy Sort', 'Left or right?', '#FF7FA8', 'sort', 'CandySort', true),
    game('Slide Puzzle', 'Same shuffle', '#8A5CC9', 'slide', 'SlidePuzzle', true),
    game('Burger Rush', 'Stack the order', '#E8903A', 'burger', 'BurgerRush', true),
    game('Plate Spin', 'Keep them turning', '#FF8FB0', 'plates', 'PlateSpin', true),
    game('Cake Tower', 'Stack it high', '#FF7FA8', 'cake', 'CakeTower', true),
    game('Copycat', 'Repeat the tune', '#4A3A86', 'copycat', 'Copycat', true),
    game('Drum Duel', 'Keep the beat', '#7A5BD0', 'drums', 'DrumDuel', true),
    game('Cup Shuffle', 'Follow the ball', '#1FA39A', 'cups', 'CupShuffle', true),
    game('Maze Race', 'Find the star', '#4FA356', 'maze', 'MazeRace', true),
    game('Odd One Out', 'Spot it first', '#5B45B8', 'odd', 'OddOneOut', true),
    game('Quick Math', 'First right tap', '#2E6B52', 'maths', 'QuickMath', true),
    game('Rock Paper Scissors', 'On the beat', '#E0A458', 'rps', 'RockPaperScissors', true),
    game('Seven Rush', 'Cards, no turns', '#FF6F91', 'rush', 'SevenRush', true),
  ]],
  ['Board games', [
    game('Elbow Room', 'Not right beside me', '#63A651', 'elbowroom', 'ElbowRoom'),
    game('Dablot', 'Warriors, a prince, a king', '#7FA9C9', 'dablot', 'Dablot'),
    game('Linger Longer', 'Win a trick, get a card', '#5FA88A', 'lingerlonger', 'LingerLonger'),
    game('No Three in Line', 'One stick too many', '#C79A4B', 'nothree', 'NoThree'),
    game('Palace', 'Hand, table, then blind', '#A86FA0', 'palace', 'Palace'),
    game('Dice Chess', 'The die says who goes', '#C9564A', 'dicechess', 'DiceChess'),
    game('Take in Line', 'Leave the last acorn', '#A9743F', 'takeinline', 'TakeInLine'),
    game('Giveaway Chess', 'Lose everything to win', '#C9849B', 'giveawaychess', 'GiveawayChess'),
    game('Truc', 'Three cards and a straight face', '#A5503F', 'truc', 'Truc'),
    game('Knockout Whist', 'Seven cards, then six, then five', '#3F8F5F', 'knockoutwhist', 'KnockoutWhist'),
    game('Tapal Empat', 'Two in a row take one', '#A86B35', 'tapalempat', 'TapalEmpat'),
    game('Sixteen Soldiers', 'A square and two hills', '#A9683B', 'sixteensoldiers', 'SixteenSoldiers'),
    game('United Lands', 'Fewest separate lands win', '#4C9F70', 'unitedlands', 'UnitedLands'),
    game('Len Choa', 'The tiger and six leopards', '#E08A2E', 'lenchoa', 'LenChoa'),
    game('Los Alamos Chess', 'Small board, no bishops', '#5C7A8A', 'losalamos', 'LosAlamos'),
    game('All Fives', 'Dominoes that add up', '#2F8F6B', 'allfives', 'AllFives'),
    game('Fighting Serpents', 'Jump along the zigzag', '#C9743E', 'serpents', 'Serpents'),
    game('Kings in the Corner', 'Down you go, red on black', '#B5523B', 'kingscorner', 'KingsCorner'),
    game('Upside-Down Chess', 'One step from a queen', '#D9A93B', 'upsidedown', 'UpsideDown'),
    game('Cribbage', 'Fifteen two, fifteen four…', '#8A5A3C', 'cribbage', 'Cribbage'),
    game('Garbage', 'Ace to ten, each in its place', '#5C8FD6', 'garbage', 'Garbage'),
    game('Black Lady', 'Keep away from her', '#4A3F5C', 'blacklady', 'BlackLady'),
    game('Bid for It', 'Nine cards for nine prizes', '#E9A23B', 'goofspiel', 'Goofspiel'),
    game('Queens and Knights', 'Which side is worth more?', '#B98A5E', 'queensknights', 'QueensKnights'),
    game('Jaguar', 'One cat, fourteen dogs', '#F2A93B', 'jaguar', 'Jaguar'),
    game('All Fours', 'High, low, jack and game', '#8C5A3C', 'allfours', 'AllFours'),
    game('Carry Chess', 'Carry two, and both are yours', '#D98E4A', 'coganh', 'CarryChess'),
    game('Écarté', 'Five cards, king high', '#C2475F', 'ecarte', 'Ecarte'),
    game('Bear Hunt', 'Trap it in fewer moves', '#A8713F', 'bearhunt', 'BearHunt'),
    game('Few Discs', 'Reversi, but you want to lose them', '#339A60', 'fewdiscs', 'FewDiscs'),
    game('Sixty-Six', 'Marry the king and queen', '#B98A5E', 'sixtysix', 'SixtySix'),
    game('Pawn War', 'Only pawns, and they run', '#8C6BE0', 'pawnwar', 'PawnWar'),
    game('Durak', 'Don’t hold the last card', '#D9534F', 'durak', 'Durak'),
    game('Pretwa', 'Jump round the rings', '#C98A4B', 'pretwa', 'Pretwa'),
    game('Shatranj', 'The chess of old Persia', '#D9A05A', 'shatranj', 'Shatranj'),
    game('Watermelon Chess', 'Leave them no way out', '#3F9A55', 'watermelon', 'Watermelon'),
    game('Double Up', 'Take up to twice as many', '#16A085', 'doubleup', 'DoubleUp'),
    game('Mexico', 'Twenty-one beats them all', '#37B26C', 'mexico', 'Mexico'),
    game('Ace Takes All', 'Scopa with greedy aces', '#C94F4F', 'acetakesall', 'AceTakesAll'),
    game('Escoba', 'Fifteen sweeps the table', '#C94F4F', 'escoba', 'Escoba'),
    game('Nine Holes', 'Three men that can fly', '#B98A5E', 'nineholes', 'NineHoles'),
    game('Pişti', 'Take the pile, or just one', '#C94F4F', 'pishti', 'Pishti'),
    game('Card Golf', 'Low cards win', '#37B26C', 'cardgolf', 'CardGolf'),
    game('SOS', 'S, O and S in a row', '#5B8DEF', 'sos', 'Sos'),
    game('Picaria', 'Three in a row on thirteen', '#D9825B', 'picaria', 'Picaria'),
    game('Go Fish', 'Any sevens?', '#2F9FD0', 'gofish', 'GoFish'),
    game('Coin Stairs', 'One step down at a time', '#C9773C', 'coinstairs', 'CoinStairs'),
    game('Trap the Cat', 'Bush by bush', '#2F8F5B', 'trapcat', 'TrapCat'),
    game('German Whist', 'Win the good cards first', '#2F8F5B', 'germanwhist', 'GermanWhist'),
    game('Double Take', 'Twice as many, at most', '#37B26C', 'doubletake', 'DoubleTake'),
    game('Peg Duel', 'The last jump wins', '#B9794A', 'pegduel', 'PegDuel'),
    game('Knight’s Trail', 'Never the same square twice', '#8A5A3C', 'knighttrail', 'KnightTrail'),
    game('Thirty-One', 'Count up, never over', '#C9773C', 'thirtyone', 'ThirtyOne'),
    game('Square Take', 'One, four, nine, sixteen', '#E9A23B', 'squaretake', 'SquareTake'),
    game('Daisy', 'Pull the last petal', '#37B26C', 'daisy', 'Daisy'),
    game('Cat Nap', 'Cats sleep alone', '#FF9EC4', 'catnap', 'CatNap'),
    game('Euclid', 'Take it down to zero', '#8E6BBF', 'euclid', 'Euclid'),
    game('Plum Pick', 'Never take the last plum', '#8E44AD', 'plumpick', 'PlumPick'),
    game('Factor Chain', 'Factors and multiples', '#2F6E5A', 'factorchain', 'FactorChain'),
    game('Mak-yek', 'Sandwich or slip between', '#E9C27A', 'makyek', 'MakYek'),
    game('Gin Rummy', 'Meld, then knock', '#3F7FE0', 'ginrummy', 'GinRummy'),
    game('Snort', 'Never next to theirs', '#8CC56A', 'snort', 'Snort'),
    game('Rubamazzo', 'Steal the whole pile', '#C94F4F', 'rubamazzo', 'Rubamazzo'),
    game('Tressette', 'Follow suit, threes are high', '#C94F4F', 'tressette', 'Tressette'),
    game('Old Maid', 'Don’t keep the lone king', '#B98CFF', 'oldmaid', 'OldMaid'),
    game('Sevens', 'Build out from the sevens', '#2F7F5A', 'sevens', 'Sevens'),
    game('Tablut', 'Get the king out', '#6B8FB8', 'tablut', 'Tablut'),
    game('Higher or Lower', 'Push your luck', '#D9764A', 'higherlower', 'HigherLower'),
    game('Briscola', 'Trumps take the trick', '#2F7F5A', 'briscola', 'Briscola'),
    game('Sette e Mezzo', 'Seven and a half, not more', '#B8743A', 'settemezzo', 'SetteMezzo'),
    game('Morabaraba', 'Twelve men, diagonals too', '#A8632F', 'morabaraba', 'Morabaraba'),
    game('Scopa', 'Sweep the table', '#C94F4F', 'scopa', 'Scopa'),
    game('King of the Hill', 'Walk to the middle', '#D9A441', 'kinghill', 'KingHill'),
    game('Four Not Three', 'Three in a row loses', '#5FA35A', 'fournotthree', 'FourNotThree'),
    game('Three Checks', 'Third check wins', '#7A6BC9', 'threechecks', 'ThreeChecks'),
    game('Togyz Kumalak', 'Nine pits, one tuzdyk', '#B8743A', 'togyz', 'Togyz'),
    game('Liar’s Dice', 'Bid or call the bluff', '#C9503F', 'liarsdice', 'LiarsDice'),
    game('Racing Kings', 'No checks, just run', '#B98A5E', 'racingkings', 'RacingKings'),
    game('Giveaway Checkers', 'Lose them all to win', '#C94F4F', 'giveaway', 'Giveaway'),
    game('First Capture', 'One stone wins', '#E3B27A', 'firstcapture', 'FirstCapture'),
    game('Gale', 'Bridge your dots across', '#6A5ACD', 'gale', 'Gale'),
    game('Lau Kata Kati', 'The bow-tie board', '#C98A4B', 'laukatakati', 'LauKataKati'),
    game('Black Path', 'Do not run it off', '#24213B', 'blackpath', 'BlackPath'),
    game('Traffic Lights', 'Green, yellow, red', '#3FBF5A', 'trafficlights', 'TrafficLights'),
    game('Cutcake', 'Last cut wins', '#7A4523', 'cutcake', 'Cutcake'),
    game('Oware', 'Sow and capture', '#A8632F', 'oware', 'Oware'),
    game('Six Stones', 'Two at a time', '#EBBE7C', 'sixstones', 'SixStones'),
    game('Leapfrog', 'Make the last jump', '#C98A4A', 'leapfrog', 'Leapfrog'),
    game('Dama', 'Turkish draughts', '#D9B27C', 'dama', 'Dama'),
    game('Kaooa', 'Vulture and crows', '#F2D9AE', 'kaooa', 'Kaooa'),
    game('Isolation', 'Do not get stuck', '#7CC4F0', 'isolation', 'Isolation'),
    game('Ninuki', 'Five, or five pairs', '#EBBE7C', 'ninuki', 'Ninuki'),
    game('Three Musketeers', 'All for one', '#C9B48A', 'musketeers', 'Musketeers'),
    game('Crokinole', 'Flick for the hole', '#F2D9AE', 'crokinole', 'Crokinole'),
    game('Paper Soccer', 'Dot to dot to goal', '#FFFDF7', 'papersoccer', 'PaperSoccer'),
    game('Vector Race', 'Speed carries over', '#5C6370', 'vectorrace', 'VectorRace'),
    game('Phutball', 'Jump the men', '#E9C99A', 'phutball', 'Phutball'),
    game('Ming Mang', 'Trap and turn', '#E9C99A', 'mingmang', 'MingMang'),
    game('Four Field Kono', 'Jump your own', '#F2D9AE', 'fourkono', 'FourFieldKono'),
    game('Crosslinks', 'Plank by plank', '#E9D3A6', 'crosslinks', 'Crosslinks'),
    game('Lasca', 'Carry your prisoners', '#B97A4A', 'lasca', 'Lasca'),
    game('Game of Y', 'Join all three sides', '#C98B4F', 'gamey', 'GameOfY'),
    game('Coin Slide', 'Pocket the gold', '#3F8A66', 'coinslide', 'CoinSlide'),
    game('Cram', 'Lay the last domino', '#4B6B57', 'cram', 'Cram'),
    game('Wild Tic-Tac-Toe', 'X or O, your pick', '#FF8F3A', 'wildttt', 'WildTicTacToe'),
    game('Hexapawn', 'Three pawns each', '#C98B4F', 'hexapawn', 'Hexapawn'),
    game('Fox & Geese', 'Hunt or trap', '#FF8F3A', 'foxgeese', 'FoxGeese'),
    game('Treblecross', 'Three X in a row', '#6CCB5F', 'treblecross', 'Treblecross'),
    game('Tsoro Yematatu', 'Three on a triangle', '#E9C99A', 'tsoro', 'Tsoro'),
    game('Senet', 'Race along the S', '#C98B4F', 'senet', 'Senet'),
    game('Neutron', 'Push it home', '#3D5A9E', 'neutron', 'Neutron'),
    game('Col', 'Never next to your own', '#9BD37E', 'col', 'Col'),
    game('Yote', 'Take one, take another', '#C98B4F', 'yote', 'Yote'),
    game('Jeson Mor', 'Knights to the middle', '#B5794A', 'jesonmor', 'JesonMor'),
    game('Order & Chaos', 'Five alike, or never', '#FF8F3A', 'orderchaos', 'OrderAndChaos'),
    game('Cube Four', 'Tic-tac-toe in 3D', '#4FB4FF', 'cubefour', 'CubeFour'),
    game('Hackenbush', 'Snip the last stem', '#6CB54A', 'hackenbush', 'Hackenbush'),
    game('Pong Hau K\'i', 'Five points, four pieces', '#E8603F', 'ponghauki', 'PongHauKi'),
    game('Snakes & Ladders', 'Up and down to 100', '#6CCB5F', 'snakes', 'SnakesAndLadders'),
    game('Atom Burst', 'Chain reactions', '#2A2850', 'atoms', 'AtomBurst'),
    game('Blob Spread', 'Split, leap, convert', '#FF7FA8', 'blobspread', 'BlobSpread'),
    game('Dodgem', 'Drive off the edge', '#4A4766', 'dodgem', 'Dodgem'),
    game('Shisima', 'Three through the middle', '#7A4A26', 'shisima', 'Shisima'),
    game('Notakto', "Don't kill the last board", '#FFC93D', 'notakto', 'Notakto'),
    game('Northcott\'s Game', 'Close the gaps', '#E9C99A', 'northcott', 'Northcott'),
    game('Achi', 'Three in a row, then slide', '#C98B4F', 'achi', 'Achi'),
    game('Five Field Kono', 'Swap homes diagonally', '#8A5A30', 'kono', 'FiveFieldKono'),
    game('Kayles', 'Knock the last pin', '#E85A8A', 'kayles', 'Kayles'),
    game('Corner the Queen', 'Reach the star first', '#B98CFF', 'queen', 'CornerTheQueen'),
    game('Toads & Frogs', 'Leave them no move', '#6CB54A', 'toads', 'ToadsAndFrogs'),
    game('Hasami Shogi', 'Sandwich to capture', '#D9A441', 'hasami', 'HasamiShogi'),
    game('Mu Torere', 'Leave them stuck', '#7A4A26', 'mutorere', 'MuTorere'),
    game('Animal Chess', 'Rat beats elephant', '#5FA35A', 'animals', 'AnimalChess'),
    game('Super Tic-Tac-Toe', 'Nine boards in one', '#4F5BD5', 'supertic', 'SuperTicTacToe'),
    game('Clobber', 'Last move wins', '#E0A85A', 'clobber', 'Clobber'),
    game('Lines of Action', 'Join up your pieces', '#4F7F5A', 'loa', 'LinesOfAction'),
    game('Breakthrough', 'Reach the far row', '#B5763F', 'breakthrough', 'Breakthrough'),
    game('Amazons', 'Move, then shoot', '#3E8F6B', 'amazons', 'Amazons'),
    game('Dara', 'Make three, take one', '#7A5A9E', 'dara', 'Dara'),
    game('Alquerque', 'Jump to take', '#A8632F', 'alquerque', 'Alquerque'),
    game('Seega', 'Trap between two', '#D9893B', 'seega', 'Seega'),
    game('Hare & Hounds', 'Trap it or slip by', '#C9803F', 'hounds', 'HareHounds'),
    game('Mini Shogi', 'Drop what you take', '#A8632F', 'shogi', 'MiniShogi'),
    game('Yut Nori', 'Throw the sticks', '#D9576B', 'yut', 'YutNori'),
    game('Xiangqi', 'Chinese chess', '#C98A4B', 'xiangqi', 'Xiangqi'),
    game('Matchsticks', "Don't take the last", '#1FA39A', 'nim', 'Matchsticks'),
    game('Tigers & Goats', 'Hunt or trap', '#7CB84E', 'tigers', 'TigersGoats'),
    game('Dominoes', 'Match the ends', '#E8503F', 'dominoes', 'Dominoes'),
    game('Color Flood', 'Spread your color', '#24407F', 'flood', 'ColorFlood'),
    game('Fanorona', 'Rush and retreat', '#D9A04E', 'fanorona', 'Fanorona'),
    game('Marbles', 'Knock 5 out', '#2F9BC9', 'marbles', 'Marbles'),
    game('Surakarta', 'Capture by loop', '#D99A55', 'surakarta', 'Surakarta'),
    game('Domineering', 'Upright or sideways', '#3F8A5E', 'domineer', 'Domineering'),
    game('Game of Ur', '4,500 years old', '#27509F', 'ur', 'RoyalUr'),
    game('Konane', 'Jump or lose', '#6E6879', 'konane', 'Konane'),
    game('Shut the Box', 'Roll and flip', '#2F7D55', 'shut', 'ShutTheBox', true),
    game('Halma', 'Leap across', '#E2604C', 'halma', 'Halma'),
    game('Viking Chess', 'Save the king', '#2F9C95', 'viking', 'VikingChess'),
    game('Choco Bite', 'Mind the sour one', '#8A5230', 'chocolate', 'ChocoBite', true),
    game('Ludo', 'Bring three home', '#E8A82E', 'ludo', 'Ludo'),
    game('Go', '9 by 9', '#7A8F3A', 'go', 'Go'),
    game('Backgammon', 'Full rules', '#A9683A', 'backgammon', 'Backgammon'),
    game('Hex', 'Join your sides', '#E8A82E', 'hex', 'Hex'),
    game('Gomoku', 'Five in a line', '#C98A3B', 'gomoku', 'Gomoku'),
    game('Dice Push', 'Roll or stop?', '#3FB8C9', 'push', 'DicePush'),
    game('Checkers', 'Italian rules', '#D96C3B', 'checkers', 'Checkers'),
    game('Chess', 'Full rules', '#5B5F97', 'chess', 'Chess'),
    game('Four in a Row', 'Line up four', '#F2A93B', 'four', 'FourInARow', true),
    game('Sea Battle', 'Sink the fleet', '#2F6FB5', 'sea', 'SeaBattle'),
    game('Tic-Tac-Toe', 'First to 3', '#FF8F3A', 'tictactoe', 'TicTacToe', true),
    game('Mill', "Nine men's morris", '#C98A3B', 'mill', 'Mill'),
    game('Reversi', 'Flip them', '#349A62', 'reversi', 'Reversi'),
    game('Pairs', 'Find matches', '#A86BF0', 'pairs', 'Pairs', true),
    game('Dots & Boxes', 'Close boxes', '#3FB8C9', 'dots', 'DotsAndBoxes'),
    game('Mancala', 'Sow seeds', '#B97A4A', 'mancala', 'Mancala'),
  ]],
]
const ALL = SECTIONS.flatMap(([, games]) => games)

const $ = s => document.querySelector(s)
const canvas = $('#canvas')
const ctx = canvas.getContext('2d')
const overlay = $('#overlay')
const sheet = $('#sheet')
let scene = null
let current = null
let paused = false
let view = { scale: 1, ox: 0, oy: 0 }
let last = 0
let cup = null
/** Grows with every game opened, so a slow download never replaces a newer choice. */
let opening = 0

// MARK: Menu

function buildMenu() {
  // Snowflakes, shown in winter only.
  $('.hero').insertAdjacentHTML('beforeend', Array.from({ length: 22 }, (_, i) => `<i class="flake" style="--x:${(i * 37 + 4) % 100}%;--s:${4 + (i % 4) * 2}px;--t:${6 + (i % 5) * 1.3}s;--d:${-((i * 1.7) % 12)}s"></i>`).join(''))
  for (const [id, icon] of [['cup', UI.cup], ['random', UI.dice], ['hats', UI.hat], ['settings', UI.gear]]) {
    const b = $(`#${id}`)
    b.insertAdjacentHTML('afterbegin', icon)
    b.addEventListener('click', { cup: cupSheet, random: randomGame, hats: hatSheet, settings: settingsSheet }[id])
  }
  buildToday()
  const jump = document.createElement('nav')
  jump.className = 'jump'
  $('#sections').append(jump)
  let n = 0
  for (const [name, games] of SECTIONS) {
    const title = document.createElement('h2')
    title.className = 'section'
    title.innerHTML = `<img src="img/sections/${name.split(' ')[0].toLowerCase()}.webp" alt="" draggable="false"><span>${name}<small>${games.length} games</small></span>`
    const grid = document.createElement('div')
    grid.className = 'grid'
    $('#sections').append(title, grid)
    const chip = document.createElement('button')
    chip.innerHTML = `${name} <small>${games.length}</small>`
    chip.addEventListener('click', () => title.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))
    jump.append(chip)
    games.forEach((g, i) => grid.append(tile(g, i, n++)))
  }
}

/** A different quick game is featured every day. */
function buildToday() {
  const pool = ALL.filter(g => g.cup), g = pool[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) % pool.length]
  const card = document.createElement('button')
  card.className = 'today'
  card.style.setProperty('--tint', g.tint)
  card.innerHTML = `<span class="art">${cover(g)}</span><span><small>Game of the day</small><b>${g.title}</b><em>Play</em></span>`
  card.addEventListener('click', () => launch(g, card))
  $('#sections').append(card)
}

// Lazy: the home page lists every game, so only covers near the screen are fetched and decoded.
const cover = g => `<img src="img/covers/${g.file}.webp" alt="" width="288" height="288" loading="lazy" decoding="async" draggable="false">`

/** A menu tile: the game's cover over a name plate. */
function tile(g, i, order) {
  const tile = document.createElement('button')
  tile.className = 'tile'
  tile.style.setProperty('--tint', g.tint)
  tile.style.setProperty('--tilt', i % 2 ? '1.5deg' : '-1.5deg')
  tile.style.setProperty('--in', `${Math.min(order, 12) * 35}ms`)
  tile.innerHTML = `<span class="art">${cover(g)}</span><span class="plate"><b${g.title.length > 11 ? ' class="long"' : ''}>${g.title}</b><small>${g.blurb}</small></span><i class="fresh" hidden>New</i><i class="score" hidden></i>`
  tile.addEventListener('click', () => launch(g, tile))
  g.tile = tile
  return tile
}

function refreshMenu() {
  const hour = new Date().getHours()
  $('#menu').classList.toggle('night', hour >= 20 || hour < 6)
  $('#menu').classList.toggle('winter', [11, 0, 1].includes(new Date().getMonth()))
  $('#mascotBlue').innerHTML = blobSVG(BLUE, { look: 1 })
  $('#mascotRed').innerHTML = blobSVG(RED, { look: -1 })
  $('#winsBlue').textContent = store.wins[BLUE]
  $('#winsRed').textContent = store.wins[RED]
  for (const g of ALL) {
    if (g.solo) {
      const b = best(g), badge = g.tile.querySelector('.score')
      badge.hidden = b === undefined
      g.tile.querySelector('.fresh').hidden = b !== undefined
      if (b !== undefined) badge.innerHTML = `<span style="color:${C.yellow}">★</span> ${formatScore(b, g.unit)}`
      continue
    }
    const w = store.games[g.title], badge = g.tile.querySelector('.score')
    badge.hidden = !w
    g.tile.querySelector('.fresh').hidden = !!w || !SECTIONS[0][1].includes(g)
    if (w) badge.innerHTML = `<span style="color:${C.blue}">${w[BLUE]}</span>:<span style="color:${C.red}">${w[RED]}</span>`
  }
}

function leaveScene() {
  if (!scene) return
  scene.onFinish = null
  scene.dispose()
  scene = null
}

function showMenu() {
  opening++
  cup = null
  leaveScene()
  overlay.hidden = true
  $('#game').hidden = true
  $('#menu').hidden = false
  refreshMenu()
  keepAwake(false)
}

function randomGame() {
  const pool = ALL.filter(g => g.cup && g !== current)
  launch(pool[Math.floor(Math.random() * pool.length)])
}

// MARK: Sheets over the menu

function openSheet(title, body) {
  sheet.innerHTML = `<div class="card" role="dialog" aria-label="${title}"><h2>${title}</h2>${body}<button class="pill" data-close>Done</button></div>`
  sheet.hidden = false
}

sheet.addEventListener('click', e => {
  if (e.target !== sheet && !e.target.closest('[data-close]')) return
  sheet.hidden = true
  refreshMenu()
})

function message(title, text) { openSheet(title, `<p>${text}</p>`) }

function cupSheet() {
  openSheet('The Cup', `
    <img class="banner" src="img/cup.jpg" alt="">
    <p>Random quick games, one after the other. Draws don't count.</p>
    <div class="choices">${[2, 3, 5].map(n => `<button class="pill white" data-cup="${n}">First to ${n}</button>`).join('')}</div>
    <p class="cups"><span style="color:${C.blue}">${store.cups[BLUE]}</span> cups won <span style="color:${C.red}">${store.cups[RED]}</span></p>`)
  sheet.querySelectorAll('[data-cup]').forEach(b => b.addEventListener('click', () => {
    sheet.hidden = true
    cup = cups.create(+b.dataset.cup, ALL.filter(g => g.cup))
    cupNext()
  }))
}

function hatSheet() {
  const open = new Set(unlocked(store.plays).map(h => h.id)), next = nextHat(store.plays)
  const row = pl => `<div class="hats" style="--c:${PLAYER_COLOR[pl]}">${HATS.map(h => open.has(h.id)
    ? `<button class="hat${store.hats[pl] === h.id ? ' on' : ''}" data-pl="${pl}" data-hat="${h.id}" aria-label="${NAMES[pl]}: ${h.name}" aria-pressed="${store.hats[pl] === h.id}">${blobSVG(pl, { hat: h.id })}</button>`
    : `<span class="hat locked" aria-label="Locked: ${h.name}"><b>${h.at}</b><small>games</small></span>`).join('')}</div>`
  openSheet('Wardrobe', `${row(BLUE)}${row(RED)}<p>${next ? `Next: ${next.name}, after ${next.at - store.plays} more game${next.at - store.plays === 1 ? '' : 's'}` : 'Every hat is yours!'}</p>`)
  sheet.querySelectorAll('[data-hat]').forEach(b => b.addEventListener('click', () => {
    store.hats[+b.dataset.pl] = b.dataset.hat
    save()
    sfx('pop')
    hatSheet()
  }))
}

function settingsSheet() {
  const toggle = (key, name) => `<button class="option" data-toggle="${key}" aria-pressed="${store[key]}"><span>${name}</span><i class="switch${store[key] ? ' on' : ''}"></i></button>`
  const favorite = Object.entries(store.games).filter(([title]) => ALL.some(g => g.title === title)).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1])[0]
  openSheet('Settings', `
    ${toggle('sound', 'Sounds')}${toggle('vibration', 'Vibration')}
    <div class="option"><span>3D quality</span><span class="seg">${[['high', 'High'], ['low', 'Light'], ['off', 'No shadows']].map(([v, n]) => `<button data-shadows="${v}" class="${store.shadows === v ? 'on' : ''}" aria-pressed="${store.shadows === v}">${n}</button>`).join('')}</span></div>
    <p>${store.plays} game${store.plays === 1 ? '' : 's'} played${favorite ? ` · most fought over: ${favorite[0]}` : ''}</p>
    <button class="plain" data-reset>Erase scores</button>`)
  sheet.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    store[b.dataset.toggle] = !store[b.dataset.toggle]
    save()
    settingsSheet()
    sfx('pop')
  }))
  sheet.querySelectorAll('[data-shadows]').forEach(b => b.addEventListener('click', () => {
    store.shadows = b.dataset.shadows
    save()
    settingsSheet()
  }))
  const reset = sheet.querySelector('[data-reset]')
  reset.addEventListener('click', () => {
    if (!reset.dataset.sure) {
      reset.dataset.sure = '1'
      reset.textContent = 'Tap again to erase all scores'
      return
    }
    resetStats(store)
    save()
    settingsSheet()
  })
}

// MARK: Game host

/** The room there is, also handed to the style sheet. */
let room = { w: 0, h: 0, top: 0, bottom: 0 }
function survey() {
  room = measure()
  const style = document.documentElement.style
  style.setProperty('--full', `${room.h}px`)
  style.setProperty('--top', `${room.top}px`)
  style.setProperty('--bottom', `${room.bottom}px`)
  // Both players keep the same distance from their edge, so the middle of the game is the middle of the screen.
  style.setProperty('--edge', `${Math.max(room.top, room.bottom)}px`)
}

let wiping = false
const pause_ = ms => new Promise(r => setTimeout(r, ms))

/** Opens a game behind a circle of its own color that grows from what was tapped and then opens up again. */
async function launch(g, from = null) {
  if (wiping) return
  wiping = true
  const wipe = $('#wipe'), r = from?.getBoundingClientRect()
  wipe.style.setProperty('--tint', g.tint)
  wipe.style.setProperty('--x', `${r ? r.left + r.width / 2 : innerWidth / 2}px`)
  wipe.style.setProperty('--y', `${r ? r.top + r.height / 2 : innerHeight / 2}px`)
  // Both players see the game's cover and who they are up against.
  wipe.innerHTML = g.solo
    ? `<div class="one"><span class="art">${cover(g)}</span><b>${g.title}</b><span class="versus"><span class="mascot">${blobSVG(BLUE, { look: 1 })}</span></span>${best(g) === undefined ? '' : `<em>Best ${formatScore(best(g), g.unit)}</em>`}</div>`
    : [RED, BLUE].map(pl => `<div><span class="art">${cover(g)}</span><b>${g.title}</b>
    <span class="versus"><span class="mascot">${blobSVG(pl, { look: 1 })}</span><i>VS</i><span class="mascot late">${blobSVG(other(pl), { look: -1 })}</span></span></div>`).join('')
  wipe.className = 'in'
  wipe.hidden = false
  // Loads behind the curtain, which stays long enough to be read.
  const read = pause_(1150)
  await pause_(420)
  try {
    await startGame(g, read)
  } finally {
    wipe.className = 'out'
    await pause_(360)
    wipe.hidden = true
    wiping = false
  }
}

async function startGame(g, ready = null) {
  const mine = ++opening
  let Game
  try {
    Game = (await import(`./games/${g.file}.js`))[g.cls]
  } catch {
    if (mine !== opening) return
    showMenu()
    message('Not available', 'This game could not be loaded. Check the connection and try again.')
    return
  }
  await ready
  if (mine !== opening) return
  current = g
  leaveScene()
  $('#menu').hidden = true
  $('#game').hidden = false
  overlay.hidden = true
  paused = false
  scene = new Game()
  scene.mood = MOOD[g.file]
  scene.minHalf = HEIGHTS[g.file]
  scene.best = best(g)
  $('#game').classList.toggle('solo', !!g.solo)
  survey()
  // Under a notch the pause buttons go below the status bar, which takes no taps, so the field leaves room for them.
  const pad = room.top > 44 ? 36 : 0
  scene.start(room.w, room.h, { top: room.top + pad, bottom: room.bottom + pad }, devicePixelRatio || 1)
  // iOS may show the page background below a window that stops short of the screen: make it the ground the game ends on.
  const [cr, cg, cb] = scene.bg.getContext('2d').getImageData(scene.bg.width >> 1, scene.bg.height - 1, 1, 1).data
  document.documentElement.style.setProperty('--under', `rgb(${cr},${cg},${cb})`)
  scene.onFinish = finished
  resize()
  keepAwake(true)
}

const best = g => store.best[g.title]

/** A run alone is over: a new best is celebrated. `score` is null when the run failed. */
function soloFinished(score) {
  const g = current, before = unlocked(store.plays).length, old = best(g)
  store.plays++
  const fresh = unlocked(store.plays).slice(before)
  const record = score !== null && (old === undefined || (lowerIsBetter(g.unit) ? score < old : score > old))
  if (record) store.best[g.title] = score
  save()
  const gift = fresh.length ? `<div class="gift">New hat: ${fresh.map(h => h.name).join(', ')}</div>` : ''
  const party = record ? `<div class="rays"></div>${Array.from({ length: 22 }, (_, i) => `<i class="bit" style="--x:${(i * 37) % 100}%;--d:${(i * 0.23) % 2.2}s;--c:${[C.yellow, C.blue, C.red, '#8FE0A8', '#fff'][i % 5]};--r:${(i * 67) % 360}deg"></i>`).join('')}` : ''
  const title = score === null ? 'TRY AGAIN!' : record ? 'NEW BEST!' : 'WELL DONE!'
  showOverlay(() => `${party}<span class="art">${cover(g)}</span><div class="title">${title}</div>
    <div class="cupscore"><b style="color:${C.yellow}">${formatScore(score, g.unit)}</b><small>${record || best(g) === undefined ? 'your best' : `best ${formatScore(best(g), g.unit)}`}</small></div>${gift}
    <div class="row"><button class="pill" data-act="rematch">Play again</button><button class="pill white" data-act="menu">Menu</button></div>`)
}

function finished(winner) {
  if (current.solo) return soloFinished(winner)
  const before = unlocked(store.plays).length
  record(store, current.title, winner)
  const fresh = unlocked(store.plays).slice(before)
  if (cup && cups.result(cup, winner) !== null) store.cups[cup.champion]++
  save()
  const champion = cup?.champion ?? null
  const gift = fresh.length ? `<div class="gift">New hat: ${fresh.map(h => h.name).join(', ')}</div>` : ''
  showOverlay(pl => {
    const w = champion ?? winner, won = w === pl
    const title = champion !== null ? (champion === pl ? 'CUP CHAMPION!' : 'NEXT TIME!') : winner === null ? 'DRAW!' : winner === pl ? 'YOU WIN!' : 'SO CLOSE!'
    const score = cup ? cupScore(pl) : ''
    const buttons = !cup || champion !== null
      ? `<button class="pill" data-act="${cup ? 'newcup' : 'rematch'}">${cup ? 'New cup' : 'Rematch'}</button>${cup ? '' : '<button class="pill mint" data-act="random">Random</button>'}<button class="pill white" data-act="menu">Menu</button>`
      : '<button class="pill" data-act="cupnext">Next game</button>'
    const party = won ? `<div class="rays"></div>${Array.from({ length: 22 }, (_, i) => `<i class="bit" style="--x:${(i * 37) % 100}%;--d:${(i * 0.23) % 2.2}s;--c:${[C.yellow, C.blue, C.red, '#8FE0A8', '#fff'][i % 5]};--r:${(i * 67) % 360}deg"></i>`).join('')}` : ''
    const art = champion === pl ? '<img class="trophy" src="img/cup.jpg" alt="">' : podium(pl, w)
    return `${party}${art}
      <div class="title${title.length > 10 ? ' small' : ''}">${title}</div>${score}${gift}<div class="row">${buttons}</div>`
  })
}

// MARK: Cup

function cupScore(pl) {
  return `<div class="cupscore"><b style="color:${PLAYER_COLOR[pl]}">${cup.score[pl]}</b> : <b style="color:${PLAYER_COLOR[other(pl)]}">${cup.score[other(pl)]}</b><small>first to ${cup.target}</small></div>`
}

/** Both mascots on their steps, the player's own one on the left; a draw puts them on the same height. */
function podium(pl, winner) {
  return `<div class="podium">${[pl, other(pl)].map(who => {
    const won = winner === who
    const crown = won && store.hats[who] !== 'crown' ? '<svg class="prize" viewBox="0 0 24 20"><path d="M2 17h20l1.5-12-6 5L12 2 6.5 10l-6-5z"/></svg>' : ''
    return `<div class="stand${won ? ' first' : winner === null ? ' even' : ''}"><div class="mascot${won ? ' dance' : ''}">${crown}${blobSVG(who, { mood: winner === other(who) ? 'sad' : 'happy' })}</div><i>${won ? 1 : winner === null ? '=' : 2}</i></div>`
  }).join('')}</div>`
}

/** Announces the next game of the Cup, then starts it on a tap. */
function cupNext() {
  const g = cups.next(cup)
  opening++
  leaveScene()
  current = g
  $('#menu').hidden = true
  $('#game').hidden = false
  showOverlay(pl => `<div class="kicker">Game ${cup.round}</div><span class="art">${cover(g)}</span><div class="title${g.title.length > 10 ? ' small' : ''}">${g.title}</div>${cupScore(pl)}
    <div class="row"><button class="pill" data-act="rematch">Play</button><button class="pill white" data-act="menu">Quit</button></div>`)
}

function showOverlay(half) {
  overlay.querySelector('.top').innerHTML = half(RED)
  overlay.querySelector('.bottom').innerHTML = half(BLUE)
  overlay.hidden = false
}

function pause() {
  if (!scene || paused || !overlay.hidden) return
  paused = true
  const hint = scene.hint
  showOverlay(pl => `
    <div class="title">PAUSED</div>${hint ? `<p class="how">${hint}</p>` : ''}${cup ? cupScore(pl) : ''}
    <div class="row"><button class="pill" data-act="resume">Resume</button>${cup ? '' : '<button class="pill mint" data-act="rematch">Restart</button>'}<button class="pill white" data-act="menu">${cup ? 'Quit' : 'Menu'}</button></div>`)
}

overlay.addEventListener('click', e => {
  const act = e.target.closest('[data-act]')?.dataset.act
  if (!act) return
  sfx('pop')
  if (wiping) return
  if (act === 'rematch') launch(current)
  else if (act === 'random') randomGame()
  else if (act === 'cupnext') cupNext()
  else if (act === 'newcup') {
    cup = cups.create(cup.target, cup.pool)
    cupNext()
  } else if (act === 'menu') showMenu()
  else if (act === 'resume') {
    paused = false
    overlay.hidden = true
  }
})
for (const b of document.querySelectorAll('.pause')) b.addEventListener('click', pause)

// MARK: Phone manners: pause when the app is left, keep the screen on while playing.

let lock = null
async function keepAwake(on) {
  try {
    if (on) lock = await navigator.wakeLock?.request('screen')
    else {
      await lock?.release()
      lock = null
    }
  } catch { /* not allowed right now: the screen just follows the phone's own timer */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
  else if (scene) keepAwake(true)
})
// Audio may only start from a touch, and iOS stops it again after a call or a lock.
document.addEventListener('pointerdown', unlock, { capture: true })
$('#menu').addEventListener('click', e => { if (e.target.closest('button')) sfx('pop') })

/** The game keeps the size it started with; if the window changes, it is scaled to fit. */
function resize() {
  survey()
  const dpr = devicePixelRatio || 1
  canvas.width = Math.round(room.w * dpr)
  canvas.height = Math.round(room.h * dpr)
  if (!scene) return
  const s = Math.min(room.w / scene.w, room.h / scene.h)
  view = { scale: s, ox: (room.w - scene.w * s) / 2, oy: (room.h - scene.h * s) / 2 }
  // One pause button in each player's bottom-left corner, in the margin outside the field.
  const edge = scene.field.y * s
  const [blue, red] = document.querySelectorAll('.pause')
  blue.style.left = `${view.ox + 14}px`
  // Under a notch the corner belongs to the clock and the battery, so the buttons come down just below it.
  const down = room.top > 44 ? room.top + 4 : Math.max(edge / 2 - 18, edge - 30)
  blue.style.top = `${view.oy + scene.h * s - down - 36}px`
  red.style.left = `${view.ox + scene.w * s - 50}px`
  red.style.top = `${view.oy + down}px`
}
addEventListener('resize', resize)
// iOS settles the safe areas only after the first paint, and again when the app comes back.
addEventListener('pageshow', resize)
addEventListener('load', () => setTimeout(resize, 300))

function paint() {
  const dpr = devicePixelRatio || 1
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = C.ink
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.ox, dpr * view.oy)
  scene.render(ctx)
}

function loop(t) {
  // Asked for first: one bad frame must not freeze the game.
  requestAnimationFrame(loop)
  const dt = Math.min((t - last) / 1000, 1 / 30)
  last = t
  if (scene) {
    if (!paused) scene.frame(dt)
    paint()
  }
}

// Test hook: drives games from a script, since animation frames stop while the page is hidden.
window.playWithMe = {
  get scene() { return scene },
  get cup() { return cup },
  titles: ALL.map(g => g.title),
  store,
  open: async title => {
    await startGame(ALL.find(g => g.title === title))
    return scene
  },
  step(frames = 1, dt = 1 / 60) {
    for (let i = 0; i < frames && scene; i++) scene.frame(dt)
    if (scene) paint()
  },
}

// MARK: Touch: every finger is tracked on its own, so both players can play at once.

function forward(method) {
  return e => {
    e.preventDefault()
    // Fingers lifted during a pause still count, or they would stay pressed after it.
    if (!scene || (paused && method !== 'pointerUp')) return
    const x = (e.clientX - view.ox) / view.scale, y = (e.clientY - view.oy) / view.scale
    scene[method](e.pointerId, x, y, e.timeStamp / 1000)
  }
}
canvas.addEventListener('pointerdown', forward('pointerDown'))
canvas.addEventListener('pointermove', forward('pointerMove'))
canvas.addEventListener('pointerup', forward('pointerUp'))
canvas.addEventListener('pointercancel', forward('pointerUp'))
// iOS Safari ignores user-scalable=no; this stops pinch-zoom from hijacking a two-finger game.
document.addEventListener('gesturestart', e => e.preventDefault())

buildMenu()
showMenu()
requestAnimationFrame(loop)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')
