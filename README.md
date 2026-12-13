# Play With Me

A two-player party game for one phone. Lay the phone flat between you: Blue plays from the bottom half,
Red from the top half (everything on Red's side is drawn upside down so it faces them). Both players
touch the screen at the same time; every finger is tracked on its own. A Solo section has 25 more games for one
player, each keeping your best score.

**Play it:** https://vkitsul.github.io/PlayWithMe/

There are two versions:

- **Web app** (`docs/`), the main one, with all 935 games (880 for two, 55 solo): plain JavaScript and canvas, no build step,
  served by GitHub Pages. On iPhone open it in Safari and use *Share → Add to Home Screen* to play full
  screen and offline.
- **Native iOS app** (`PlayWithMe.xcodeproj`, `Sources/`): SwiftUI + SpriteKit, with the first four games only.

## Games

| Game | How it plays | Win |
|---|---|---|
| Soccer | Air-hockey style: drag your blob around your half, knock the ball into the far goal | First to 5 goals |
| Basketball | One court seen from above, one ball, a hoop in each half. You can pick the ball up only in your half and only when it's on the floor; pull back and let go to shoot an arc at the hoop in the other half. Rim, backboard and 3-pointers; an 8-second shot clock | Most points in 60 s |
| Bowling | In 3D: each lane seen from behind its bowler. Both bowl at once on their own lane. Touch to place the ball, flick towards the pins | Best total after 5 frames (strike +10, spare +5) |
| Pool | Simplified 8-ball, taking turns on one table. Pull back anywhere in your half and let go | Pot your 7 balls, then the black |
| Mini Golf | Both putt the same hole at once, each in their half. Walls, bumpers, sand and water | Fewest strokes over 5 holes |
| Seven Rush | An original card game with no turns: play a card that makes seven with a pile, or the same critter and higher. A seven also sends a card to your opponent | First to run out of cards |
| Dice Push | An original push-your-luck dice game: pick a face to push its lane's token, then roll again or stop before a roll leaves you nothing | First to 3 of 6 lanes |
| Checkers | Italian rules: men can't take kings, captures are compulsory with the Italian priority rules | Opponent has no moves |
| Chess | Full rules: castling, en passant, promotion, mate, stalemate, 50-move rule, repetition, insufficient material | Checkmate |
| Four in a Row | 7 columns of 6, discs drop to the bottom. The board lies sideways so it reads the same from both ends | Four in a line |
| Ping Pong | Slide your paddle; where the ball hits sets its angle, and it speeds up | First to 7 |
| Sumo | Drag like a joystick to push the other blob out of the ring | First to 3 rounds |
| Snake Duel | Trails never fade; tap the left or right of your half to turn | First to 3 rounds |
| Tug of War | Every tap pulls the rope your way, any number of fingers | First to 2 rounds |
| Quick Draw | Wait for TAP!, then tap first; too soon gives the point away | First to 3 |
| Tic-Tac-Toe | Three in a row; the starter alternates | First to 3 rounds |
| Reversi | Standard rules, legal moves shown, automatic pass | Most discs |
| Pairs | Turn two cards; a pair is yours and you go again | Most pairs |
| Dots & Boxes | 6×6 dots; closing a box earns another line | Most boxes |
| Mancala | Kalah rules: 6 pits of 4 seeds, extra turn in your store, captures | Most seeds |
| Sea Battle | Classic 10×10 grid, fleet of 5, 4, 3, 3, 2, one shot per turn. Fleets are random (shuffle until you like it) and secret: you see yours only while holding the grid or the Fleet button | Sink the whole enemy fleet |
| Paint Party | Run around with a joystick under your finger and paint the floor your color; a paint can doubles your brush | Biggest area after 40 s |
| Tank Duel | Drag to drive, tap to fire; shells bounce off walls and crates, and can hit you too | First to 5 hits |
| Hot Bomb | Swipe the bomb to the other half before its hidden fuse runs out | First to 3 rounds |
| Mole Mash | The same moles pop up for both: 1 point, gold 3, hedgehogs -2 | Most points in 30 s |
| Archery | Slide to aim, lift to shoot; targets slide along the middle, a bull's-eye pays double | Most points in 40 s |
| Mill | Nine men's morris: place, slide, fly with three men left | Opponent has two men, or no move |
| Turbo Loop | Toy cars on a figure-of-eight track: hold to speed up, let go before the bends or you fly off | First to 5 laps |
| Gone Fishing | One pond for both: slide along your pier, hold to lower the hook, let go to reel in. Boots cost points | Most points in 45 s |
| Drum Duel | The same random beat rolls to both players; tap each drum on time, streaks multiply | Most points after 30 s |
| Maze Race | Both run the same random maze, each in their half | First to 3 stars |
| Curling | Flick stones at the house in the middle of the ice; the closest ones score | Best score after 2 ends of 4 stones each |
| Gomoku | 11×11 lines, slide to aim and lift to place | Five in a line |
| Pinball Duel | One table, two flippers each, and a slope on both sides; an extra ball drops in now and then | First to 5 |
| Sheepdogs | Nine sheep in one meadow: drag to run your dog behind them and drive them into your own pen | Most sheep in your pen after 75 s |
| Cake Tower | Tap to drop the sliding layers; whatever hangs over falls off, a miss knocks three layers down | Tallest cake after 40 s |
| Copycat | The same tune lights up for both; repeat it. It grows by one note a round and mistakes cost hearts | Opponent runs out of hearts |
| Cup Shuffle | Follow the ball under the moving cups, then both pick: the first right pick is worth 2, the second 1 | First to 10 |
| Darts | Both throw at once at their own board; the aim sways less the longer you hold, then your arm gets tired | From 201 to exactly zero |
| Backgammon | Standard rules without the doubling cube | All 15 checkers home and off |
| Hex | 9×9 cells, with the swap rule for the second player | Join your two sides |
| Beach Volley | Run under the ball and it is hit back towards where you push; near the net, push forward to smash | First to 7 |
| Frog Hop | Cross the same road and river from both ends: tap to hop ahead, swipe to hop sideways or back | First to 5 flies |
| Penalty Kicks | One flicks the ball (a bent flick bends the shot) while the other keeps goal | Best of five kicks, then sudden death |
| Meteor Push | Slide your rocket and hold to fire: every hit pushes a meteor away from your planet | Opponent loses 5 hearts |
| Balloon Pump | Hold to pump and let go before the hidden limit; the biggest whole balloon wins, close to the limit counts double | First to 6 |
| Ski Race | Both ski the same slope: gates speed you up, missed gates and trees slow you down | First to the finish |
| Choco Bite | Chomp: a bite takes a square and everything beyond it; the last square is sour | First to 3 |
| Ludo | Small cross board, three pawns each, one already out | All three pawns home |
| Go | 9×9, area scoring, 6.5 extra points for the second player. Stones are counted as they stand, so capture dead ones before passing | Biggest area after two passes |
| Bubble Pop | Pop your bubbles with any number of fingers: big ones split, gold ones count three, puffer fish cost three; popping the other player's fish sends them a puffer | Most points in 40 seconds |
| Castle Siege | Pull back and let go: cannonballs fly in an arc over the river and the wind drifts them | Knock down all five towers, or have more standing after 90 seconds |
| Jump Rope | One rope turns around the middle: jump over the low rope, duck under the high bar | Opponent loses 3 hearts |
| Rowing Race | Two oars, two thumbs: each oar turns the boat the other way; avoid rocks, catch stars | First to the finish |
| Egg Catch | Slide a basket under the hens: gold eggs count three, rotten ones cost two, feathers shrink the other basket | Most points in 45 seconds |
| Ice Break | Two penguins on ice that cracks and sinks behind them | First to 3 |
| Odd One Out | Both see the same crowd: tap the one that is different; a wrong tap freezes you | First to 7 |
| Shut the Box | Roll in turn and shut tiles that add up to the roll | Smaller sum left, first to 2 rounds |
| Halma | 7×9 board, ten pieces each, chains of leaps | Fill the far camp |
| Viking Chess | Brandub, 7×7: king and four guards against eight attackers; the sides swap at every rematch | King to a corner, or king trapped |
| Sling Puck | Pull your discs back into the elastic band and shoot them through the gap, with any number of fingers | Clear your half first; 2 rounds |
| Table Football | One finger slides your rods, a tap kicks | First to 5 goals |
| Sky Duel | Two planes that shoot by themselves: hold left or right to turn, fly off an edge and come back on the other; the purple balloon is a triple shot | First to 7 hits |
| Plate Spin | Tap the slow plates, leave the fast ones; six in the green send a gust to the other side | Opponent breaks 3 plates |
| Honey Sneak | Hold to tiptoe to the honey and back, let go before the bear opens its eyes | First to 3 pots |
| Ring Toss | Flick rings onto pegs: near ones are worth 1, the far ones 3, the moving gold one 5 | Most points in 45 seconds |
| Rock Paper Scissors | Both choose on "Shoot!"; picks made earlier do not count and the beat speeds up | First to 5 |
| Quick Math | The same sum for both, four answers; a wrong tap freezes you | First to 7 |
| Game of Ur | The traditional race of twenty squares, five pieces each, four pyramid dice | All five pieces off |
| Konane | Hawaiian checkers on 6×6: after one stone off each, only jumps | Opponent cannot jump |
| Snowball Fight | Slide to dodge behind your snow walls, flick forward to throw | First to 7 hits |
| Joust | Drag to keep your swaying lance on the other shield as you gallop; the middle is worth 3 | First to 9 points |
| Slide Puzzle | The same shuffled picture for both, tap the tiles next to the gap | First to 2 pictures |
| Moon Landing | Hold left or right for that rocket, both to climb; touch down slowly on the pad | First to 5 pads |
| Burger Rush | The same order for both, stacked from the bottom up; a wrong ingredient costs a moment | First to 5 burgers |
| Tightrope | Hold left or right to lean, straighter is faster, mind the gusts | First across 3 times |
| Bocce | Flick your balls towards the jack; the farther side throws next | First to 4 points |
| Marbles | Knock marbles out of the ring; a hit gives another shot, two per turn | First to 5 of 9 |
| Surakarta | Step one square any way, capture only by riding at least one corner loop | Capture all, or more pieces after 40 quiet moves |
| Domineering | One side lays dominoes upright, the other sideways | Opponent has no room |
| Robot Boxing | Tap a side to punch with that glove, hold both to guard | Best of 3 knockouts |
| Capture the Flag | Steal the other flag and run it home; tag runners on your side | First to 3 |
| Claw Machine | Two taps aim the claw over the shared pit of toys | Most points in 60 s |
| Pipe Rush | Turn the same broken pipes until the water gets across | First to 3 |
| Ghost Light | Find the ghosts in the dark with your torch, leave the cats alone | First to 10 |
| Train Yard | Set the switches so that every train reaches its color | Most trains in 60 s |
| Candy Sort | Send each candy to its jar; the jars keep changing | First to 30 |
| Dominoes | Match an open end of the line, draw when stuck | Empty hand, or fewer pips |
| Color Flood | Pick a color and swallow every square it touches | Bigger land |
| Fanorona | Capture whole rows by rushing at them or backing away | Takes all the pieces |
| Spinning Tops | Rub to wind your top up, drag to steer, flick to ram | Still spinning when the other topples or flies out, three times |
| Sushi Belt | One belt passes both players: tap the plates on your order | First to 5 orders |
| Safe Cracker | Turn the dial, watch the lamps and hold still on the spot | First to open 3 safes |
| Jungle Swing | Tap to let go of a vine and fly to the next one | First across the river |
| Potion Mix | Hold three taps at once and stop each at its line | The closer mix, four times |
| Arm Wrestling | Tap when the marker is in the green; a miss costs you | Pins the other arm twice |
| Brick Buster | Break through the wall and send a ball past the other paddle | First to 7 |
| Xiangqi | Chinese chess, with cannons, elephants and a river | Checkmate, or leave no move |
| Matchsticks | Take any number of sticks from one row | Never takes the last one, two rounds |
| Tigers & Goats | Four tigers hunt, twenty goats crowd them in; sides swap | Tigers eat five, goats block all four |
| Kite Fight | Drag your kite across the other string to slash it | First to 3 snapped strings |
| Log Roll | Tap left or right to step and spin the log under the other | First to 3 |
| Fire Crew | Hold and drag to aim the hose; flames spread, the tank refills | First to 2 saved houses |
| High Dive | Hold to tuck and spin, let go to enter straight | Most points after 5 dives |
| Stone Skip | Stop the needle to throw, tap on every bounce | Longest total of 3 throws |
| Busy Bees | Draw your bee's flight, bring nectar home, avoid spiders | Most nectar in 60 s |
| Mirror Duel | Tap your mirrors to lead your beam into the other crystal | First to 2 |
| Hare & Hounds | Three hounds never step back, one hare slips past; sides swap | First to 2 hunts |
| Mini Shogi | Japanese chess on 5×5; drop what you capture | Checkmate |
| Yut Nori | Throw four sticks; corners are shortcuts, catch and ride together | Four pieces home |
| Big Fish | One pond: drag to swim, eat smaller fish, bite your rival when clearly bigger; jellyfish and a big grump hurt | First to 60, or bigger after 60 s |
| Bumper Cars | Drag to drive round the rink and bump the balloon tied behind the other car | First to 5 pops |
| Treasure Dig | The same beach for both, turned to face each player; empty holes show how close the nearest chest is, crabs pinch | First to dig up both chests, 3 rounds |
| Alquerque | The Moorish ancestor of checkers: step forward or sideways along the lines, jumps are compulsory and chain | Take them all or leave no move |
| Seega | From Egypt: place two stones a turn, then step and trap stones between two of yours; the middle is safe | Down to one stone loses |
| Rodeo | Pull back and let go to throw your lasso into the shared pen; every calf inside the loop is yours, the golden calf counts twice | First to 7 |
| Hammer Throw | Circle your finger round your thrower faster and faster, then let go; the hammer flies off along the swing, outside the lines is a foul | Longest of three throws |
| Water Race | A fairground water gun each: hold and slide to spray your duck along its rail; ducks speed up and duck under | First full balloon |
| Dara | From Nigeria: place twelve stones without three in a row, then step to make exactly three and take any stone | Opponent down to two stones, or stuck |
| Sim | Six dots, fifteen lines: drag dot to dot in your color, and whoever closes a triangle of their own color loses | First to 2 rounds |
| Hurdles | Tap left and right feet in turn to sprint, jump each hurdle on time | First over the line after 100 m |
| Pancake Flip | Flick the pan to toss the pancake, tap to catch it flat side down: more flips, more points | Most points in 40 s |
| Color Clash | A color word appears: tap only when its ink matches the word, a wrong tap freezes you | First to 7 |
| Head Count | Critters parade past, then answer how many of one kind went by | First to 10 |
| Amazons | Move a queen like in chess, then shoot an arrow that blocks a square for good | The player who can't move loses |
| Tag | Drag to run round the bushes; touch the other blob to pass on "it" | Less time as "it" after 60 s |
| Batter Up | Take turns: flick to pitch fast, slow or wide, tap to swing on time | Most runs after four turns |
| Number Hunt | The same 25 numbers on both halves: tap the one called before your rival | Most numbers found |
| Word Scramble | Tap the jumbled letters in order to spell the word | First to 5 |
| Breakthrough | Pawns step forward, straight or slanting, and take slanting | First pawn on the far row |
| Slot Cars | Hold to speed round a toy track, let go before the bends or fly off | First to five laps |
| Fly Snack | Frogs flick their tongues at flies and golden bugs, wasps sting | First to 15 |
| Fencing | Step back, parry or lunge; a parry in time turns the thrust into your touch | First to five touches |
| Flash Grid | Squares light up, then tap them all from memory, one wrong tap and you sit out | First to five rounds |
| Lines of Action | Move as many squares as there are pieces on the line, join all yours | First to link every piece |
| Hand Slap | Keep a finger down; the slapper drags forward, the dodger lifts away, pulling back from a feint is a flinch | First to five |
| Pick-up Sticks | Tap a stick with nothing lying on it to keep it; a wobble ends your turn | Most points |
| Shove Penny | Flick coins into four beds, clear of the lines, until every bed has two marks | Fill every bed, or most marks after eight rounds |
| Pig Dice | Roll to grow your pot, hold to bank it, a 1 loses the pot | First to 50 |
| Clobber | The board starts full; move onto a next-door enemy stone to take it | Last player able to move |
| Animal Chess | Eight animals each; bigger takes smaller, but the rat takes the elephant; lions and tigers leap the lake | Reach the other den, or take every animal |
| Super Tic-Tac-Toe | Nine small boards; where you play sends the other player to that board | Three small boards in a row |
| Tiddlywinks | Pull back and flick your winks into the pot; land on another wink to pin it | Pot all four first, or most after 25 shots |
| Thumb War | Steer your thumb around the ring, tap to slam down on the other one | First to three pins |
| Snap! | Cards flip in turn; tap your side when the top two match, a wrong snap freezes you | First to five snaps |
| Air Hockey | Drag your mallet around your half and hit the puck into the other goal | First to seven |
| Carrom | Slide the striker along your line and flick it to knock your coins into the corner pockets | First to clear all nine coins |
| Speed | No turns: play cards one higher or lower onto the middle piles as fast as you can | First to run out of cards |
| Hasami Shogi | Slide pieces like rooks and sandwich enemy pieces between two of yours | First to take five |
| Mu Torere | Four pieces each on an eight-pointed star; move into the empty spot and leave the other player stuck | Last player able to move |
| Arrow Rush | An arrow pops up; swipe the way it points (or the other way if it is red) before the other player | First to seven |
| Red Light | Tap to run toward the middle on green; tapping on red sends you back | First to the line |
| Bottle Flip | Flick up to toss your bottle; the right strength lands it standing, a half turn lands it on the cap | First to seven points |
| Bag Toss | Pull back and lob bean bags at your board: three in the hole, one on the board | Most points after eight bags each |
| Tower Race | Move the same tower of discs to the last peg, never a big disc on a small one | First to finish |
| Achi | Place four pieces on a 3 by 3 board, then slide them along the lines | Three in a row |
| Five Field Kono | Step diagonally with no captures and take over the other player's home spots | Fill their home first |
| Kayles | Knock down one pin, or two side by side | Take the last pin |
| Corner the Queen | Move the shared queen straight or diagonally toward the star corner | Put her on the star |
| Toads & Frogs | Step ahead into the empty square or hop over one enemy | Last player able to move |
| Steady Hand | Slide the ring along a wavy wire without touching it; a touch sends you back to the last flag | First to the end |
| Jacks | Toss the ball, grab jacks while it is up, then catch it; a missed catch spills them | First to bank ten |
| Conkers | Take turns; tap when your swinging conker passes the middle to crack the other one | Six cracks break a conker |
| Snakes & Ladders | Roll and move; ladders climb, snakes slide down, a roll past 100 bounces back | Land on 100 |
| Atom Burst | Add atoms; a full cell bursts into its neighbors and takes them over, setting off chains | Wipe out the other color |
| Blob Spread | Split into a square next door or leap two away; touching enemy blobs change color | More blobs when nobody can move |
| Dodgem | Blue drives up, Red drives right, three cars each; never leave the other player without a move | First to get every car off |
| Shisima | Three pieces each on an octagon; step along the lines | Three in a row through the middle |
| Notakto | Crosses only, on three boards; three in a row kills a board | Don't kill the last board |
| Northcott's Game | One piece each in six lanes; slide toward the other piece, back away at most five times | Last player able to move |
| Hula Hoop | Circle your finger around your blob; keep the spin inside the moving green band | Last hoop up |
| Egg & Spoon | Drag up your side to walk; rush or wave sideways and the egg falls | First to the finish |
| Beetle Drive | Tap to roll and draw a beetle part by part: body first, head before eyes and feelers | First finished beetle |
| Ship, Captain & Crew | Three rolls of five dice; keep a 6, then a 5, then a 4, and the other two are your cargo | First to three rounds |
| Yote | Place, step, or jump an enemy to take it; every capture takes one more piece of your choice | Take every enemy piece |
| Jeson Mor | Nine knights each, moving and taking like chess knights | Land on the middle, then leave it |
| Order & Chaos | Both place X or O on a 6 by 6 board; Order wants five alike in a row, Chaos wants none | Five alike, or a full board |
| Cube Four | Tic-tac-toe in a 4 by 4 by 4 cube shown as four layers | Four in a line, any direction |
| Hackenbush | Snip a stem; anything cut off from the ground falls | Snip the last stem |
| Pong Hau K'i | Two pieces each on five points joined by lines | Last player able to move |
| Piñata | Whack it while it swings over your side, then tap the candy that spills | Most candy |
| Finger Hold | Keep your finger on your pad while it wanders faster and faster | Last finger on |
| Leaf Sweep | Swipe to blow the leaves onto the other side | Fewer leaves when time is up |
| Balloon Toss | Move your hands under the water balloon, then swipe to throw it back | The other player drops it |
| Marshmallow Roast | Hold to roast, let go to pull out, serve when golden | Most points from five |
| Seed Spit | Hold to puff up, let go to spit; past the edge is out | Longest spit of three |
| Sudoku Race | The same 4 by 4 sudoku on both sides | First to three solved |
| Senet | Throw four sticks and race five pieces along the S; swap with lone enemies | Bear off all five |
| Neutron | Slide the shared neutron, then one of your pieces, as far as they go | Neutron on your own row |
| Col | Color a square, never next to your own color | Color the last square |
| Sack Race | Tap left and right in turn to hop; the same foot twice trips you | First to the ribbon |
| Can Knockdown | Swipe to throw at six cans on a sliding shelf | First to clear the shelf |
| Paper Football | Flick a paper triangle toward the far edge; hanging over it scores 3 | Most points from five |
| Musical Chairs | When the music stops, tap the chair; too soon and you sit out | First to three chairs |
| Dunk Tank | Throw at the sliding target beside the other player to dunk them | First to three dunks |
| Wild Tic-Tac-Toe | Place an X or an O each turn | Complete any line of three |
| Hexapawn | Three pawns each on a 3 by 3 board | Reach the far row or leave them stuck |
| Fox & Geese | One fox against thirteen geese on a cross board | Fox: take four · geese: trap the fox |
| Treblecross | Both place X on one row | Make three X in a row |
| Tsoro Yematatu | Three pieces each on a seven-point triangle; step or jump | Three in a line |
| Seesaw | Set each weight (1 to 3) on a balanced plank, two to a slot | Whoever tips it loses |
| Spin Darts | Take turns throwing darts into a spinning log | Whoever hits a dart loses |
| Duck Shoot | Squirt water at tin ducks riding past; aim ahead; gold 3, skunks −2 | Most points in 45 s |
| Snail Race | Tap a steady beat; too fast and your snail hides | First to the lettuce |
| Swing Set | Tap as the swing stops at each end to pump higher | First as high as the bar |
| Lasca | Draughts on 7 by 7 where jumped pieces are carried under the jumper | Leave them no move |
| Game of Y | Place stones on a triangle of hexagons | One group touching all three sides |
| Coin Slide | Slide coins toward the purse, never over another | Drop in the gold coin |
| Cram | Lay dominoes either way round | Lay the last domino |
| Pick Fifteen | Take numbers 1 to 9 in turn | Three of yours that make 15 |
| Veggie Chop | Swipe through vegetables; golden pumpkins are 3, stones cost 2 | Most points in 40 s |
| Juggle Off | Tap falling balls to bump them up; more balls join | Last one with hearts |
| Derby Race | Flick balls into holes worth 1, 2 or 3 to move your horse | First horse home |
| Speed Stack | Tap three cup groups left to right to stack, then unstack, twice | First done |
| Pearl Dive | Hold to dive, steer, let go to rise; pearls count at the surface | Most pearls banked |
| Crosslinks | Lay planks between your posts; Blue joins bottom to top, Red side to side | Join your sides |
| Bulls & Cows | Each cracks their own four-digit code from bulls and cows | First to crack it |
| Chopsticks | Add your fingers to their hands or pass one across; five is out | Knock out both hands |
| Morra | Show 0 to 5 fingers and call the total at the same time | First to five points |
| Pile Split | Split a heap into two different sizes | Make the last split |
| Hopscotch | Tap one pad for a single box, both pads for a double; up and back twice | First one home |
| Hot Air Race | Hold to rise, let go to sink; each height has its own wind | Most soft landings on the pad |
| Wheelie | Hold to pull the front wheel up; too far and you tip | Most metres with the wheel up |
| Nail It | Tap on a swinging power meter; the very top bends the nail | First to drive in five nails |
| Cup & Ball | Flick to toss, slide the cup under the ball | Most points from catches |
| Hot Dice | Roll six dice, set aside scorers, roll on or bank | First to 4000 |
| Dice Poker | Up to three rolls of five dice, holding the ones you like | First to three rounds |
| Turtle Flip | Turn a turtle onto its back, and maybe one nearer the pond | Make the last move |
| Ming Mang | Rook moves; trap enemy lines between two of yours to turn them | Leave them no move |
| Four Field Kono | Step, or jump one of your own onto an enemy to take it | Leave them no move |
| Croquet | Flick your ball through two hoops in order, then hit the peg | First to the peg |
| Kubb | Flick batons at four blocks, then the king; the king too early loses | Topple the king |
| Snowman Race | Rub to roll each snowball, stack it once it fills the ring | First snowman done |
| Field Goal | Flick the ball through the posts against the wind; goals narrow them | Most goals |
| Nonogram Race | Fill the same picture puzzles from their row and column numbers | First to two pictures |
| Paper Soccer | Draw the ball dot to dot; land on a used dot to go again | Score in their goal |
| Vector Race | Keep your speed, change it one step a turn, stay on the track | First round the infield |
| Patolli | Throw five beans, race three stones round the cross | All three home first |
| Crazy Eights | Match suit or rank; eights are wild | Empty your hand first |
| Phutball | Place a man, or jump the ball over men and take them | Ball onto their goal line |
| Paper Planes | Hold to climb, let go to dive, fly through the rings | Most rings |
| Pogo Race | Tap as the pogo lands to bounce higher; mid-air taps wobble | First to the finish |
| Badminton | Tap the shuttle on your side before it lands; high hits smash | First to seven |
| Disc Golf | Flick the disc at the basket; it curves and trees block | Fewest throws over three holes |
| Tetherball | Tap the ball in your half to wind the rope your way | Wind it round the pole |
| Crokinole | Take turns flicking discs at the round board; centre hole 20 | Most points over three rounds |
| Ladder Toss | Flick bolas at three rungs worth 1, 2 and 3 | Exactly 21 |
| Ski Jump | Hold to crouch, let go at the lip, tap to land | Longest total of three |
| Long Jump | Tap to sprint, hold to set the angle, let go before the board | Best of three |
| Gem Duel | Swap gems on a shared board to clear lines of three | Most gems in eight turns |
| Isolation | Slide like a queen; the square you leave falls away | Leave them no move |
| Coin Line | Take a coin from either end of the line | Bigger total |
| Mine Hunt | Open squares on a shared minefield; a mine is yours and you go again | First to ten mines |
| Ninuki | Place stones; two trapped between yours are taken | Five in a row or five pairs |
| Three Musketeers | Three musketeers must take guards; guards step to empty squares | Musketeers: no guard to take; guards: line them up |
| Fetch | Drag your dog about, flick the disc into their half, catch it once it slows | First to seven |
| Cap Race | Flick your bottle cap round a winding track; off the track goes back | First round the lap |
| Log Saw | Drag back and forth to saw; too fast and the saw sticks | Three logs first |
| Lane Dash | Tap left or right to change lanes and dodge crates on a road that speeds up | Last runner left |
| Lantern Race | Tapping a lantern switches it and its neighbours | Three puzzles first |
| Leapfrog | Jump any pebble over the next one and take it | Make the last jump |
| Dama | Turkish draughts: step forward or sideways, take by jumping, kings fly | Take or block every piece |
| Twenty-One | Every card face up; take a card or stand, over 21 is bust | First to five rounds |
| Letter Hunt | Pick letters of a shared hidden word; a hit scores per copy and goes again | Most points over three words |
| Kaooa | Seven crows against a vulture on a five-pointed star | Vulture: four crows; crows: trap it |
| Weightlift | Tap to heave the bar up, then tap the rising side to hold it level | Three lifts first |
| Ten Seconds | Tap when you think ten seconds have gone; the clock hides after three | First to three rounds |
| Goldfish Scoop | Dip the paper scoop ahead of a fish and lift; the paper soaks through | Most fish in 45 seconds |
| Pizza Spin | Circle your finger to stretch the dough; too fast and it tears | Three pizzas first |
| Rope Climb | Tap left and right in turn; the same side twice slips | First to the top |
| Traffic Lights | Place a green, or turn a green yellow or a yellow red | Three in a row of one colour |
| Cutcake | Blue cuts pieces top to bottom, Red side to side | Last to cut |
| Oware | Sow seeds round twelve pits; 2s and 3s on their side are taken | 25 seeds |
| Six Stones | Place two stones a turn | Six in a row |
| Untangle Race | Drag the knots of the same web until no strings cross | First untangled |
| Patience Race | Move cards one up or one down onto the pile, same deal for both | First to clear the columns |
| Canoe Race | Stroke left or right to steer round the rocks | First to the finish |
| Lava Hop | Tap the stones of the next row; lava stuns | First across |
| Long Drive | Three-tap swing: start, power, aim | Longest three drives |
| Pour It | Hold to pour, let go at the line | Best five glasses |
| Gale | Bridge two of your dots; a bridge blocks the one across it | Link your two edges |
| Lau Kata Kati | Step along the bow-tie lines, jump to take (compulsory, in chains) | Take them all |
| Black Path | Lay a tile where the path points; it runs on through | Do not run it off the board |
| Crate Race | Push crates onto their spots, same warehouse for both | First with every crate home |
| Five Changes | Find the five differences between two pictures | First to five |
| Javelin | Tap to run, hold to raise, let go before the line | Best of three throws |
| Firefly Catch | Tap the glowing fireflies on your side | First to fifteen |
| Bobsled | Hold left or right to stay in the middle of the run | First to the bottom |
| Trampoline | Tap as you land to go higher, tap in the air to flip | Most points in 40 seconds |
| Parachute Drop | Steer through the wind onto the target | Closest over three jumps |
| Racing Kings | Chess without pawns; no move may give check | First king to the far row |
| Giveaway Checkers | Italian checkers backwards; captures still compulsory | Lose all your pieces |
| First Capture | Go on a 9 by 9 board | Take one stone |
| Binary Race | Fill the same grid with suns and moons by the rules | First to finish |
| High Striker | Hold to lift the mallet, let go at the top of the gauge | Best five swings |
| Water Gun Race | Squirt the sliding duck; the water lands a moment late | First balloon to burst |
| Sail Race | Tack up the channel; no sailing into the wind | First to the finish |
| Discus | Draw circles to spin, let go heading down the field | Best of three throws |
| Axe Throw | Flick so the spinning axe lands blade first | Most points in five throws |
| Crossroads | Switch the green between two roads without crashes | Most cars in 45 seconds |
| Three Checks | Chess where giving check for the third time also wins | Checkmate or three checks |
| Togyz Kumalak | Nine pits each; take even piles, claim a tuzdyk with a three | 82 stones |
| Liar’s Dice | Bid on both cups together, ones wild, or call the last bid a lie | Last with dice |
| Word Hunt Race | The same grid for both; drag across each hidden word | First to find all eight |
| Lighthouse | Swing the beam to turn boats away from the rocks | Saved minus wrecked in 45 seconds |
| Mail Sort | Swipe each letter to the bin of its colour | First to sort 25 |
| Velodrome | Sprint, rest your legs and ride in the slipstream | First over three laps |
| Biathlon | Ski with alternate taps, then shoot five targets; misses add loops | First to the finish |
| Pottery | Press the spinning clay to match the model pot | Closest match in 25 seconds |
| Alley Roll | Flick the ball off the ramp into the rings and cups | Most points in nine balls |
| King of the Hill | Chess where a king on one of the four middle squares wins | Checkmate or the hill |
| Four Not Three | Place stones on a hexagon; three in a line loses | Four in a line |
| Pole Vault | Tap to sprint, then push off with the gauge at the top | Highest clear |
| Ice Fishing | Tap only on a real bite, not a nibble | First to six fish |
| Cannon Duel | Pull back to aim and shoot across, minding the wind | Knock out all five blocks |
| Echo Pads | Play back the tune of lit pads; it grows each round | Last with hearts |
| Shadow Match | Pick the shadow that is the shape turned, not flipped | First to seven |
| Surf Ride | Carve left and right to stay in the wave's pocket | Most points in 40 seconds |
| Limbo | Hold to lean back under the bar without running out of strength | Last one standing |
| Hot Potato | Grab the potato and swipe it over before it bursts | Last with hearts |
| Morabaraba | The mill board with diagonals and twelve men each | Leave them two men or no move |
| Scopa | Italian cards: take by value or by sum, sweep the table | First to 11 |
| Tube Race | The same colour tubes for both; pour to sort them | First to sort all |
| Path Sum | Drag through neighbouring digits that add up to the target | First to five |
| Catapult | Hold to wind, let go to fling at the tower | Most hits in five throws |
| Popcorn | Catch the white popcorn, dodge the burnt pieces | Most points in 40 seconds |
| Kayak Slalom | Paddle left and right through every gate | Lowest time with penalties |
| Shot Put | Lock the power, then the angle | Longest of three throws |
| Speed Skating | Push left and right in rhythm | First over 500 metres |
| Horseshoes | Flick the shoe round the stake | Most points in six shoes |
| Briscola | Italian cards: trumps take the trick, else the higher card of the suit led | Over 60 points |
| Sette e Mezzo | Take cards to get close to seven and a half; faces count a half | First to three hands |
| Relay | Tap to run, swipe to pass the baton late in the zone | First team home |
| Marathon | Hold to run fast, let go to rest, drink at the stations | First over 42 km |
| Board Break | Hold to focus, let go in the gold band | Last to break the boards |
| Batting | Swing as the pitch reaches the plate | Most runs in ten pitches |
| Bubble Wrap | The same sheet for both; pop every bubble | First to pop them all |
| Clock Time | Tap the time the clock shows | First to seven |
| Exact Change | Pay the exact price in coins | First to five |
| Balance Puzzle | Two level scales tell you how the third one tips | First to five |
| Tablut | The king slips out to any edge; the attackers try to trap him | King out, or king taken |
| Yacht | Five dice, three rolls, twelve boxes to fill once each | Highest total |
| Higher or Lower | Guess the next card; bank the pot before a wrong guess | First to 15 |
| Skate Park | Ollie over the boxes; at the top of the jump is a kickflip | Most points |
| Compass | North is turned; say which way the needle points | First to seven |
| Triple Jump | Take off at the board, tap on each landing | Best of three jumps |
| Flying Disc | Swipe to throw, tap to catch in your half | First to seven |
| Bigger Slice | Tap the pie with more filling | First to seven |
| Number Line | Tap where the number goes on the line | First to five |
| Barbecue | Turn the sausages and serve them golden | Most points in 45 seconds |
| Sevens | Italian cards: build each suit up and down from its seven | First to empty your hand |
| Tennis | Let it bounce, then swipe it back into their court | First to seven |
| Swim Race | Left, right, left, right, and breathe in time | First over 50 metres |
| Perfect Circle | Draw a circle round the dot in one stroke | Roundest over three |
| Yo-Yo | Tug it at the bottom, throw it as it comes back | Most points in 40 seconds |
| Sunflower | Water it, but keep the soil in the green band | Tallest after 40 seconds |
| Cube Count | Count the cubes, hidden ones too | First to seven |
| Next in Line | Find the rule, tap the next number | First to seven |
| Roman Numerals | Read the numeral, tap its value | First to seven |
| Grid Spot | Tap the square that is called, like C4 | First to ten |
| Race Walk | Tap left and right to walk, but never run | First over 100 metres |
| Apple Bob | Tap the apples when they bob up to the top | First to ten |
| Pin the Tail | Remember the star, then tap it in the dark | Closest over five rounds |
| Warmer Colder | Dig, and follow warmer and colder to the treasure | First to find three |
| Window Wash | Rub every window shiny, pigeons or not | First to finish |
| Park It | Hold to drive, let go to brake on the line | Closest over three cars |
| Time Gap | How long from one clock to the other | First to seven |
| Prime Pick | Tap the one prime number | First to seven |
| Weekday | Which day is it, so many days on or back | First to seven |
| Read the Gauge | Read the needle, minding the marks | First to seven |
| Tressette | Italian cards, no trumps: follow suit, threes are high | Most points |
| Old Maid | Draw from their hand, pairs go away | Don’t keep the lone king, best of three |
| Jelly Jar | Slide to guess the beans, then lock it | Closest over five jars |
| Goalkeeper | Drag your keeper to save the curling shots | Most saves of twenty |
| Umbrella | Hold the umbrella upwind of your blob | Drier after 40 seconds |
| High Jump | Tap to take off on the mark; the bar keeps rising | Last one over |
| Fraction Pie | How much of the pie is filled | First to seven |
| Angle Guess | How many degrees is the angle | First to seven |
| Tally Marks | Count the marks in bundles of five | First to seven |
| Sale Price | The price after the discount | First to seven |
| Snort | Put animals in fields, never next to theirs | Last one with a field |
| Rubamazzo | Italian cards: match their top card to steal their pile | The bigger pile |
| Fair Share | One straight cut through a lumpy cake | Closest to halves over five |
| Lawn Mower | Steer the mower round the flowerbeds | Most lawn mown in 45 seconds |
| Mirror Trace | Lead the dot along the path, left and right swapped | First to the end |
| Ferris Wheel | Board riders as empty cars reach you | Most riders in 40 seconds |
| Dice Total | Add up the dice | First to seven |
| Biggest Sum | Tap the sum that comes to the most | First to seven |
| Measure It | Read the ribbon's length off the ruler | First to seven |
| Count the Sides | How many straight sides | First to seven |
| Mak-yek | Slide like a rook; sandwich one, or slip between two to take both | First to take ten |
| Gin Rummy | Italian cards: draw, discard, meld sets and runs, knock | First to 50 |
| Simon Says | Tap the colour only when Simon says so | First to seven |
| Pillow Fight | Swing or block, reading their wind-up | First to five bonks |
| Capitals | Name the capital city | First to seven |
| Opposites | Tap the opposite word | First to seven |
| Baby Animals | Kitten, foal or joey? | First to seven |
| Spelling Bee | Tap the word spelled right | First to seven |
| Largest Fraction | Tap the biggest fraction | First to seven |
| Round It | Round to the nearest ten or hundred | First to seven |
| Hook a Duck | Drop the hook ahead of a duck; golden ducks score 3 | Most points in 40 s |
| Splat the Rat | Splat the rat as it shoots out of the pipe; first splat 2, second 1 | Most points after ten rats |
| Bubble Wand | Hold to blow, let go before it pops; it wobbles when close | Biggest total of five bubbles |
| Paper Boat | Drag to steer your boat round the rocks | First to the end |
| Space Walk | Tap to puff towards your finger; you keep drifting | First to ten stars |
| Flags | Which country flies this flag? | First to seven |
| Plurals | One mouse, two…? | First to seven |
| Past Tense | Today I go, yesterday I…? | First to seven |
| Animal Sounds | Tap the sound the animal makes | First to seven |
| Rhymes | Tap the word that rhymes | First to seven |
| Lasso | Hold to swing, throw where the calf will be | First to five calves |
| Pinwheel | Rub to spin it, keep the speed in the moving green band | First to fill the meter |
| Snorkel | Hold to dive for shells, come up before your breath runs out | Most points in 45 s |
| Night Owl | Drag your torch to find the owl; its eyes glint now and then | First to seven owls |
| Sandcastle | Hold to drip sand; too wet and it slumps | Tallest tower in 30 s |
| Synonyms | Tap the word that means the same | First to seven |
| Colour Mix | Which colour do the two paints make? | First to seven |
| Continents | Which continent is the country in? | First to seven |
| Times Tables | Times tables up to twelve | First to seven |
| Missing Letter | Tap the letter that fills the gap | First to seven |
| Rocket Launch | Hold to fire, let go so it coasts to a stop on the orbit line | Smallest total miss over five launches |
| Windsurf | Slide to turn your sail into the changing wind | First to the finish |
| Pump Track | Hold going down a hump, let go going up | First to the end |
| Spider Drop | Hold to drop, let go to climb; catch flies, dodge wasps | First to eight flies |
| Months | Which month comes before or after? | First to seven |
| Jobs | Who does that job? | First to seven |
| Animal Groups | A pride of lions, a pack of…? | First to seven |
| Recycling | Tap the right bin | First to seven |
| Half It | Tap half of the number | First to seven |
| Square Numbers | A number times itself | First to seven |
| Feather Duel | Tap beside the feather to puff it away from you | First to five |
| Magnet Ball | Hold to switch on your magnet and pull the steel ball into your own hole | First to five |
| Elevator | Send your lift to the floors; everyone wants the floor of their colour | First to bring 25 home |
| Tunnel Race | Dig left, right or down; rock takes five taps, so go round it | First to the bottom |
| Photo Safari | Aim the camera and let go when an animal is dead centre | Most points from eight pictures |
| Factor Chain | Take a factor or a multiple of the last number | Leave them nothing to take |
| Hello World | Which hello belongs to the language? | First to seven |
| Landmarks | Which country is it in? | First to seven |
| Elements | Which element has this symbol? | First to seven |
| Planets | Which planet fits? | First to seven |
| Wobbly Waiter | Slide the tray across smoothly; jerk it and the drinks spill | First to five trays |
| Bounce Blanket | Stretch a blanket between two fingers and bounce the balls into the basket | First to six |
| Crane Drop | Slide the crane, mind the swing, tap to drop the crate on the truck | First to six crates |
| Beach Ball Blitz | Tap to splash the beach ball over their line | First to three |
| Twin Keys | Hold both lit keys at the same moment | First to clear twenty pairs |
| Plum Pick | Take plums side by side from one row or column | Don't take the last one |
| Proverbs | Finish the proverb | First to seven |
| Currencies | Which money is used there? | First to seven |
| Instruments | Strings, woodwind, brass or percussion? | First to seven |
| Decimals | The fraction as a decimal | First to seven |
| Doodle Pong | Draw a short line; the ball bounces off it once | First to five |
| Periscope | Drag to look round, tap to fire, aim ahead of the ships | First to eight ships |
| Pinch Fit | Two fingers as far apart as the fish is long | Most points from ten fish |
| Zip Line | Hold to brake; crash if you arrive too fast | First down four wires |
| Lava Buckets | Tap the buckets to match the colours of the rocks | Most points in 45 s |
| Euclid | Take the small number, or a multiple of it, off the big one | First to three rounds |
| Painters | Who painted it? | First to seven |
| World Food | Where does the dish come from? | First to seven |
| Animal Homes | Where does the animal live? | First to seven |
| Times First | Multiply first, then add or take away | First to seven |
| Loop Bot | Give the robot three arrows; it repeats them until it reaches the star | First to five |
| Lamp Cross | Each switch turns a whole row or column of lamps round; light them all | First through six boards |
| Bubble Garden | Hold to blow up bubbles, but no bee may touch one while it grows | Most garden covered in 35 s |
| Silent Beat | Four clicks, then tap the next four beats in silence | Most points from five rounds |
| Gear Shift | Tap to change up just before the needle hits the top | First to three races |
| Cat Nap | Lay a cat where it touches no other cat | Leave them no cushion |
| Authors | Who wrote it? | First to seven |
| Inventors | Who was it? | First to seven |
| Sound-Alikes | The right one of words that sound the same | First to seven |
| Below Zero | Sums with minus numbers | First to seven |
| Thin Ice | Remember the safe way over the ice, then slide along it | First to five |
| Level Lift | A finger lifts each end of the bar; roll the ball into the lit hole | First to three |
| Weigh In | Put stones on the seesaw until it is level with the crate | First to five |
| Odd Shade | Tap the tile that is a touch lighter | First through fourteen boards |
| Most Dots | Tap the patch with the most dots, no time to count | First to seven |
| Daisy | Pull one petal, or two side by side | Pull the last one |
| Rivers | Which river flows through the city? | First to seven |
| Word Halves | Which half makes one word? | First to seven |
| Percent Of | The part of the number | First to seven |
| Find the Gap | Which number belongs where the ? is | First to seven |
| Domino Run | Tap to stand dominoes under a hand that never keeps its pace | Longest rows over three rounds |
| Planet Hop | Let go of one planet to fly to the next | First over ten hops |
| Big Finale | Light five rockets so that all burst at the same moment | Most points from four rounds |
| Leaky Boat | Hold a finger on each hole until it is patched | Last boat afloat |
| Quarter Turn | Fill in the picture as it looks after a quarter turn | First to five |
| Square Take | Take 1, 4, 9, 16, 25 or 36 from the pile | Take the last one, first to three |
| Silent Letters | Which letter do you not hear? | First to seven |
| Body Parts | Where does it belong? | First to seven |
| Averages | The average of three numbers | First to seven |
| Floor Area | How many square metres? | First to seven |
| Dino Nest | Drag the dinosaur from egg to egg to keep all three warm | First to hatch all three |
| Drone Post | Lead a swinging drone from the depot to the lit roof | First to five parcels |
| Cut the Wire | Read the advice and cut the one wire it fits | First to seven |
| Pack It | Drag five pieces into the suitcase, no turning | First to three |
| One Stroke | Draw the figure without lifting your finger or repeating a line | First to five |
| Thirty-One | Add one to six, each only four times, never over 31 | Make the last move, first to three |
| Mountains | Where does the mountain stand? | First to seven |
| Beginnings | Which beginning turns the word round? | First to seven |
| Third Angle | The missing angle of a triangle | First to seven |
| How Fast | Kilometres and hours into km/h | First to seven |
| Make Ten | Tap two numbers that add up to ten | First to clear two boards |
| Milk Round | Call at seven houses and come home by the shortest way | First to three |
| Gear Train | Which way does the last wheel turn? | First to seven, wrong costs a point |
| Bank Shot | Bounce the ball round the board into the target | First to hit five |
| Line Up | Swap two at a time until they stand from small to tall | First to three |
| Knight’s Trail | One knight for both, never on the same square twice | Leave it no jump |
| Composers | Who wrote the music? | First to seven |
| Short Forms | The right short form: it’s or its? | First to seven |
| Dozens | Dozens, scores, pairs and weeks | First to seven |
| Units | Big units into small ones | First to seven |
| Fox Holes | After each look the fox moves one hole; work out where | First to catch six |
| Lantern Hunt | Search the dark with a lantern and remember what you passed | First to find eight |
| Paper Punch | Where are the holes when the sheet is unfolded? | First to five |
| Letter Rain | Catch the falling letters of the word in order | First to three words |
| Ceiling Run | Tap to change between floor and ceiling, mind the thorns | First to three rounds |
| Peg Duel | Jump a peg over its neighbour and take it | Leave them no jump |
| Sports Kit | Which sport needs it? | First to seven |
| Over the Pond | British words into American ones | First to seven |
| Square Roots | Which number times itself? | First to seven |
| Later On | What time will it be? | First to seven |
| Stepping Stones | Step only on the numbers of one times table | First across the lake |
| Dead Centre | Tap the exact middle of a line, ring or box | First to five |
| Ring Gates | Shoot a marble out through the gaps of three turning rings | First to escape five times |
| Crab Dash | Drag the crab away from the shadows of the gulls | Last crab, first to three rounds |
| Plug It In | Drag every plug to its own socket | First through four boards |
| Double Take | Take at most twice what they just took; the last one wins | First to three |
| Nationalities | What are the people of a country called? | First to seven |
| Greek Gods | Who looks after it in the old Greek stories? | First to seven |
| Powers | Small powers of small numbers | First to seven |
| Remainders | How many are left over? | First to seven |
| Long Scarf | Find the pattern and knit the next stripe | First through four scarves |
| Tilt Table | Tilt the table and roll past the holes to the flag | First through five tables |
| What’s Gone? | Remember the tray: which thing was taken away? | First to five |
| Chain Pop | One tap a round; set off the longest chain of bubbles | First to three rounds |
| Butterfly | Paint the empty wing to mirror the other | First to finish four |
| German Whist | Win good cards from the stock, then tricks with them | Most of the last ten tricks |
| Phobias | What is somebody with this fear afraid of? | First to seven |
| Made From | What is it made from? | First to seven |
| Find X | Small equations | First to seven |
| Common Factor | The biggest number that divides both | First to seven |
| Twins | Find the two monsters that are exactly alike | First to find five pairs |
| Ladder Lines | Follow the rungs: where do you come out? | First to five |
| Snail Trails | Steer a snail, never touch a trail or the edge | Last one gliding, first to three |
| Right Key | Which key has the teeth of the lock? | First to seven |
| Bug Loop | Draw loops round the ladybirds, without the wasps | Most points in 40 seconds |
| Trap the Cat | One walks the cat, one plants bushes, then swap | The cat that gets away soonest |
| Islands | Which country does the island belong to? | First to seven |
| Good, Better | Good, better, best: find the missing word | First to seven |
| Past Noon | Afternoon times on the 24-hour clock | First to seven |
| Share Out | Divisions without a remainder | First to seven |
| Puddle Jump | Hold longer to jump further, and land dry | First past fifteen puddles |
| Gong Rings | Strike when the ring meets the golden circle | Most points in twelve rings |
| Penguin Slide | Slide over the ice until something stops you, to the fish | First through four rinks |
| Fake Coin | Weigh nine coins and find the heavy one | First to find three |
| Count Up | Tap one to twenty in order, then back | First to finish |
| Coin Stairs | Move any number of coins one step down | Make the last move |
| Like a Fox | Vulpine, feline, bovine: which animal? | First to seven |
| Story Folk | Who was it in the story? | First to seven |
| Which Sign | Plus, minus, times or divided by? | First to seven |
| All Round | How much fence goes round the field? | First to seven |
| Buzz Wire | Guide the ring along the wire without touching it | First past three wires |
| Paint Shop | Mix red, green and blue light to match the sample | First to four |
| Dice Tumble | Roll a die over the board to the asked number | First to five |
| Rubber Band | Stretch bands from peg to peg to copy the picture | First to five |
| Set the Clock | Turn the hands to the time in words | First to five |
| Go Fish | Ask for the cards you need, or go fish | Most of the ten books |
| World Clocks | Noon in London: what time is it there? | First to seven |
| Spoken There | Which language do they speak? | First to seven |
| Solid Shapes | Faces, edges and corners | First to seven |
| Meeting Point | The first number two tables share | First to seven |
| Dot Dash | Short and long presses to send the signal | First to send six |
| Star Knight | Hop like a chess knight onto the stars | First to seven |
| Off You Go | Send the geese off in the right order | First to empty three yards |
| Picture Swap | Swap squares until the picture is whole | First to mend three |
| Map Maker | Three colours, no two neighbours alike | First to finish three maps |
| Picaria | Three pieces on a Zuni board of thirteen points | Three in a row |
| Lakes | In which country is the lake? | First to seven |
| Dog Breeds | Where does the breed come from? | First to seven |
| Animal Bests | Which animal holds the record? | First to seven |
| Ratios | Two to three is like eight to what? | First to seven |
| Book Order | Tap the books in alphabetical order | First to fill three shelves |
| Loop Shift | Roll rows and columns round to make the picture | First to five |
| Strike a Pose | Drag hands and feet to copy the dancer | First to copy six |
| Ruler Drop | Catch the falling ruler, never too early | First to five |
| Harbour | Move the boats aside and get yours out | First out of three |
| SOS | Write S or O, spell S-O-S in a row | Most points on a full board |
| Count Abroad | Numbers in five languages | First to seven |
| Which Kind | Noun, verb, adjective or adverb? | First to seven |
| Right Tool | Which tool does the job? | First to seven |
| Two Unknowns | Find a, then b | First to seven |
| Good Mushrooms | Find out what makes a mushroom bad, pick the others | First through three woods |
| Three Jugs | Pour until a jug holds just the asked litres | First to three |
| Five Queens | Place queens that cannot see each other | First to finish three boards |
| Cookie Cutter | Fit as many cookies as you can in the dough | Most after three rounds |
| Exactly | Tap just as many times as the number says | First to finish five |
| Card Golf | Swap your cards for lower ones | Lowest after three deals |
| Backwards | Read the word from the back | First to seven |
| No Vowels | Which word lost its vowels? | First to seven |
| Gemstones | Which colour is the stone? | First to seven |
| Digit Sum | Add up the digits | First to seven |
| Dial It | Remember a number and dial it | First to make five calls |
| Type It | Type words on a small keyboard | First to type six |
| Domino Chain | Lay all the dominoes in one chain | First to lay three |
| Sight Read | Play the notes on the lines | First to play four bars |
| Paper Pile | Take the sheets off from the top | First to clear three piles |
| Pişti | Match the top card to take the pile | First to 31 |
| Famous Pairs | Salt and…? | First to seven |
| Animal Class | Bird, mammal, reptile, fish…? | First to seven |
| Dances | Where does the dance come from? | First to seven |
| Move the Point | Times or divided by ten and a hundred | First to seven |
| Ferry Across | Take everybody over, never an eater with its meal | First to finish three |
| Shopping List | Remember the list and tap everything on it | First to shop four times |
| Number Trail | One trail through every square, in step with the numbers | First to finish three |
| Wrong Way Round | Find the one letter that is mirrored | First to find seven |
| Follow the Arrows | Follow the way in your head to where it leaves the board | First to finish six |
| Nine Holes | Three pieces that may move to any empty hole | Three in a row or column |
| Ologies | What is the science about? | First to seven |
| Big Cities | In which country is the city? | First to seven |
| Centuries | In which century was the year? | First to seven |
| Parts of an Hour | Fractions of an hour in minutes | First to seven |
| Sunbeam | Turn the mirrors and lead the light to the flower | First to light four |
| Word Steps | Change one word into another, a letter at a time | First to finish five |
| Skyline | One house of each height, the edge tells how many you see | First to build three |
| Air Traffic | Draw the way of every plane to the runway of its colour | First to land ten |
| Boomerang | Throw it in a round that brings back the fruit | First to fifteen |
| Escoba | Take table cards that make fifteen with yours | First to 11 |
| How Many? | Strings, legs, keys and days | First to seven |
| Little Words | At, of, on or to? | First to seven |
| Hidden Animals | Which animal hides in the word? | First to seven |
| Leap Year | Which of the years is one? | First to seven |
| Pumpkin Cart | Hold to drive, brake for the bumps | First to bring fifteen home |
| Number Machine | Press the buttons until you reach the goal | First to solve five |
| Missing Piece | Find the piece that fills the hole | First to mend six |
| Secret Message | Read the pigpen cipher, tap the letters | First to read five |
| Hedge Trim | Keep the shears on the dotted line | The neater hedge after 24 seconds |
| Ace Takes All | Scopa with aces that sweep the table | First to 11 |
| Thank You | In which language is it thank you? | First to seven |
| Old Names | What is the place called today? | First to seven |
| Divides By | Which number leaves nothing over? | First to seven |
| Out of a Hundred | Fractions in percent | First to seven |
| Dark Maze | Remember the walls, walk to the star in the dark | First through three mazes |
| Broom Balance | Keep the broom standing on your hand | First to three rounds |
| Where Was It? | Remember the cards, find the one asked for | First to answer twelve |
| Flip the Stack | Turn pancakes over until they lie by size | First to sort four |
| X Marks the Spot | Follow the compass directions in your head | First to dig up six |
| Mexico | Throw two dice, keep or throw again | Five lives each |
| Odd Word Out | Which word does not belong? | First to seven |
| Bridge Words | One word that ends the first and begins the second | First to seven |
| Brackets | What stands in brackets comes first | First to seven |
| Dart Sums | Add up two darts | First to seven |
| Last Letter | Chain words by their last and first letters | First to make three chains |
| Number Bricks | Each brick is the sum of the two below it | First to finish four walls |
| Mirror Twins | Two move at once, one the other way round | First to finish four gardens |
| Tangled Kites | Follow the string to the right hand | First to sort out seven |
| Stargazer | Remember the picture in the stars | First to find four |
| Double Up | Take up to twice as many pebbles as were just taken | First to three rounds |
| Festivals | Which country celebrates it? | First to seven |
| Into Nouns | Turn the verb into its noun | First to seven |
| Mixed Numbers | Fractions bigger than one | First to seven |
| About How Much? | Round, then multiply | First to seven |
| Post Round | Find the shortest way to every house and home | First to three rounds |
| Fish School | Keep your eyes on the fish that shone | First through four schools |
| Tunnel Time | Tap when the hidden train is under the flag | First to five |
| Corner Tiles | Cover the floor with L-shaped tiles | First to cover three floors |
| Full Bus | Count who gets on and off | First to finish five rides |
| Watermelon Chess | Leave the other pieces no free point | Fewer than three pieces loses |
| Un or In? | The beginning that makes the opposite | First to seven |
| Moons | Which planet does the moon go round? | First to seven |
| Round the Edge | How long is the fence round the field? | First to seven |
| Up to a Thousand | What is missing to a thousand? | First to seven |
| Photo Finish | Spot the runner who was first over the line | First to five |
| Magic Square | Every row, column and diagonal makes the same | First to finish three |
| Camp Race | Pitch a tent beside every tree | First to finish the camp |
| Ring Towers | Move the rings, never a bigger on a smaller | First through two towers |
| Rocket Rings | Tap each rocket inside its ring | First to thirty points |
| Shatranj | The old Persian chess, with elephants and ministers | Checkmate, or the last king alone |
| Explorers | Where did the famous journey go? | First to seven |
| Cheeses | Where does the cheese come from? | First to seven |
| Missing Factor | Find the hole in the times table | First to seven |
| Triangle Area | Half of the box round it | First to seven |
| Bridge Race | Join the islands with as many bridges as they say | First to finish two seas |
| Bigger or Smaller | One to five in every line, and true signs | First to finish the grid |
| Hot Spring | Keep the bath just right with hot and cold jugs | First to twenty seconds |
| Both Hands | Follow two lights with a finger on each | First to fifteen seconds |
| Straight Line | Draw a line between two posts in the dark | Most points in five lines |
| Pretwa | Jump the other men on a round board | Take them all |
| Star Signs | What does the star sign show? | First to seven |
| Two Meanings | Find the word that means both | First to seven |
| Halfway | The number in the middle of two others | First to seven |
| Double It | Twice as much | First to seven |
| Tune In | Slide until your wave lies on the other one | First to six stations |
| Two Dials | One dial goes sideways, one up and down | First to draw through eight stars |
| Rainbow Row | Swap squares until each ribbon is smooth | First with three ribbons |
| Mate in One | Find the one move that is checkmate | First to four |
| Twenty-Four | Make 24 with all four numbers | First to solve three |
| Durak | Beat the card or take it all | The last one with cards loses |
| Trees | Which tree does it come from? | First to seven |
| Team Size | How many of a team play at once? | First to seven |
| Adding Fractions | Add two fractions | First to seven |
| Box Volume | How many cubes fill the box? | First to seven |
| Balloon Sums | Pop the balloons from the smallest sum up | First through three skies |
| Sock Pairs | Catch a sock, then the one like it | First to ten pairs |
| Echo Dive | Steer through a cave you only see for a moment | First one through |
| Fence It Off | Cut the field into boxes of the right size | First to fence it all |
| Sixty-Six | Take tricks and marry kings and queens | First to 66 points |
| Pawn War | Chess with only kings and pawns | First pawn to the far row |
| Idioms | What does the saying mean? | First to seven |
| Music Words | What does the music sheet want? | First to seven |
| Volcanoes | Where is the volcano? | First to seven |
| Best Buy | Which offer costs the least for each? | First to seven |
| Planet Shield | Turn the shield to stop the stones | Hold out longer |
| Peekaboo | Guess the picture while its tiles drop off | First to seven |
| Lost in the Crowd | Find the one on the poster | First to seven |
| Link Race | Join the twins without crossing a line | First through three boards |
| Seven Stars | One star in every row, column and bed | First to plant all seven |
| Few Discs | Reversi the wrong way round | Fewest discs |
| World Firsts | Who was the first? | First to seven |
| National Animals | Which country has it as its animal? | First to seven |
| Phrasal Verbs | One word that says the same | First to seven |
| Shorten It | The same fraction with smaller numbers | First to seven |
| Short of Ink | One line through as many coins as the ink allows | Most after five sheets |
| Box Them | Draw a box round exactly that many ladybirds | First to seven |
| Split Even | One fence with equal flocks on both sides | First to seven |
| Ink Out | Black out the repeats in every line | First one done |
| Sums Across | Fill every run so that it makes its sum | First to finish |
| Bear Hunt | Trap the bear, then swap sides | Trap it in fewer moves |
| Number Prefixes | How many does the word begin with? | First to seven |
| What in Space? | Star, moon, comet or galaxy? | First to seven |
| Winds | Where does the wind blow? | First to seven |
| At the Till | Add two prices | First to seven |
| Pearl Loop | One closed thread: turn on black pearls, go straight on white ones | First to close the loop |
| Domino Hunt | Find where every domino lies | First through both boxes |
| Size It Up | Blow a balloon up to the size you remember | Most after seven rings |
| Web Spinner | Draw a thread in the flies' way | Most flies in 40 seconds |
| Carry Chess | Step between two enemies and both change sides | Own all sixteen |
| Écarté | Follow suit, beat it or trump | First to five |
| Airports | Which city does it serve? | First to seven |
| Pasta Words | What does the pasta's name mean? | First to seven |
| What Are the Odds? | How likely is it? | First to seven |
| Minus Times Minus | Times with minus signs | First to seven |
| Ring Fence | One closed fence that fits all the numbers | First to close it |
| Village Roads | Join all the houses with the least road | First to three |
| Letter by Letter | Guess the word with seven balloons | First to three |
| Moon Shot | Fly past the planets to the star | First to five |
| Jaguar | One jaguar against fourteen dogs, then swap | More dogs taken |
| All Fours | High, low, jack and game | First to seven |
| Museums | Which city is it in? | First to seven |
| Colours Abroad | Which colour is the word? | First to seven |
| Row Sums | Add up a row of numbers | First to seven |
| Next Prime | Which prime comes next? | First to seven |
| Fleet Count | Find six ships from the numbers at the edge | First to find the fleet |
| Jump Maze | Jump as far as the number under your feet says | First through three boards |
| Bid for It | Nine secret bids for nine prizes | Most points |
| Queens and Knights | Chess with two queens against seven knights | Checkmate |
| Small Change | How much are the coins worth? | First to seven |
| Where Will It Bounce? | Which gate does the ball reach? | First to seven |
| Mirror Clock | Read the clock in the mirror | First to seven |
| Mythical Beasts | Which creature is it? | First to seven |
| State Capitals | The capitals of the states of the USA | First to seven |
| Part of It | A fraction of a number | First to seven |
| Draw It Again | Draw a line from memory | Most after six lines |
| Reel It In | Turn the reel, but stop when the fish fights | First to land three |
| Hidden Snake | Find the snake from the numbers at the edge | First to find it |
| Black Lady | Take no hearts and not the queen of spades | Twenty points lose |
| The Longest Rope | Which rope is the longest? | First to seven |
| How Many Triangles? | Count them all, big ones too | First to seven |
| Bar Chart | Read the answer off the bars | First to seven |
| Greek Letters | What is the letter called? | First to seven |
| Who Is It? | Your mother's brother is your… | First to seven |
| Enough for All | Scale a recipe | First to seven |
| Thermometers | Fill them so that the numbers at the edge fit | First to get all right |
| Nine Around | Find the dark squares from the numbers | First to finish the mosaic |
| Number Neighbours | One to n in every garden, equal numbers apart | First through two boards |
| Round Maze | Turn the maze and let the ball roll out | First out of five |
| Cribbage | Fifteens, pairs and runs | First to 61 |
| Garbage | Put ace to ten in their places | First to win two deals |
| Fold the Cube | Which picture ends up opposite? | First to seven |
| How Many Ways? | Count the ways across town | First to seven |
| Bones | What does the doctor call it? | First to seven |
| Days Between | How many days until then? | First to seven |
| Slanted Slats | Lean every slat, close no ring | First to finish |
| Drawbridge | Up for boats, down for cars | Most through in 45 seconds |
| Beam Me Up | Lift sheep, cows and rabbits into your saucer | Most points in 45 seconds |
| Kings in the Corner | Down in turns of red and black | First to win two deals |
| Upside-Down Chess | Chess from the far side of the board | Checkmate |
| How Many Legs? | Count the legs of all the animals | First to seven |
| Which Way Now? | Follow the turns | First to seven |
| Deserts | In which country is it? | First to seven |
| Root or Leaf? | Which part of the plant is it? | First to seven |
| On the Map | From the map scale to the real distance | First to seven |
| Knight Swap | Hop every knight to a star of its colour | First through three boards |
| Mind the Platform | Speed up, then brake in good time | First to six stops |
| Rain Cloud | Water the buds and fetch more | Most blooms in 45 seconds |
| All Fives | Dominoes whose open ends add up to fives | First to 100 |
| Fighting Serpents | Jump the other side's men on a zigzag board | Take them all |
| Hidden Spots | What the tower of dice hides | First to seven |
| Match Numbers | Which number takes so many matches? | First to seven |
| National Flowers | Which country does it stand for? | First to seven |
| Roman Names | What did the Romans call Zeus? | First to seven |
| Full Tank | Litres for the trip | First to seven |
| Band Leader | Be at the right place when the beat falls | Most points in 45 seconds |
| Garden Grill | Turn the vegetables while they are golden | Most points in 45 seconds |
| Sand Timers | Two glasses, and an egg that needs exactly so many minutes | First through three eggs |
| Len Choa | One tiger against six leopards, then swap | More leopards taken, or the tiger free for longer |
| Los Alamos Chess | Chess on six by six squares without bishops | Checkmate |
| Fruit Sums | Find out what each fruit is worth | First to seven |
| Three Views | Squares seen from above, left or right | First to seven |
| Radio Alphabet | The word pilots say for a letter | First to seven |
| Anniversaries | How many years for a silver wedding? | First to seven |
| Next Bus | How long until the next one? | First to seven |
| Turtle Dash | Chase the gulls away from the little turtles | Most turtles home in 45 seconds |
| Perfect Toast | Tap when your slice is as brown as the sample | First to five |
| Fish Tanks | Fill the tanks so that the numbers come right | First through three boards |
| Shady Pairs | Two shaded squares in every patch, each touching one other | First through two boards |
| Sixteen Soldiers | Jump the other side's men on a square with two hills | Take them all |
| United Lands | Take the fields of an island in turn | Fewer separate lands |
| What Does It Measure? | Barometer, sonar and more | First to seven |
| Where Do They Work? | The judge, the miner, the chef | First to seven |
| How Many Zeros? | Millions and billions written out | First to seven |
| Clock Hands | The angle between the hands | First to seven |
| Radar Room | Planes light up only as the beam passes | Most planes in 45 seconds |
| Lost Luggage | Take the cases that match your ticket | Most cases in 45 seconds |
| Weigh the Rows | Shade squares until every line weighs its number | First through three boards |
| Day and Night | All suns joined, all moons joined, no block of four | First through two boards |
| Knockout Whist | Seven hands, each a card shorter | Most hands |
| Tapal Empat | Two in a row take the one beside them | Leave one man |
| Fahrenheit | Celsius to Fahrenheit | First to seven |
| Mirror Lines | How many ways does it fold in half? | First to seven |
| Corner Sum | The angles of a pentagon and others | First to seven |
| Mr and Mrs | The stallion and his mare | First to seven |
| Pond Rescue | Row paper boats to the jetty, three at a time | Most points in 45 seconds |
| Over the Edge | Five planks, as far out over the edge as they hold | Farthest reach over three rounds |
| Little Islands | Paint the sea round islands of the given size | First through two boards |
| Chameleon | Take the colour and pattern of your leaf | Seen least in 40 seconds |
| Giveaway Chess | If you can take, you must | Lose all your pieces |
| Truc | Three cards, and a raise you may not believe | First to 12 |
| Sports Talk | Birdie, scrum, deuce | First to seven |
| Star Pictures | What the Latin names of the stars show | First to seven |
| Handshakes | Everybody shakes hands with everybody | First to seven |
| Middle Number | Which one is in the middle, in order? | First to seven |
| Snow Plough | Clear the lane of the next bus | Most buses in 45 seconds |
| Next or Double | Beads show numbers next to each other, or doubles | First to fill it right |
| Lemonade Stand | Secret prices, and two in three buy the cheaper | Most money in seven days |
| Goat Bridge | Spend strength in secret to push a plank | Push the goat off |
| Dice Chess | The die says which piece has to move | Take the king |
| Take in Line | Any acorns side by side in a row | Leave the last one |
| Fancy Colours | Crimson, azure, jade | First to seven |
| What Goes Where? | A beret, a sash, an anklet | First to seven |
| Miles to Go | Miles and kilometres | First to seven |
| Page to Page | How many pages, both ends counted? | First to seven |
| Red Stripes | Hold to paint, from edge to edge of each stripe | Most points at the top |
| Ice Cream Order | Catch three scoops in the right order | Most cones in 50 seconds |
| Clear View | Plant hedges so that each number sees that many squares | First through two |
| Moth Light | Your moth flies after the lantern | First to twenty flowers |
| No Three in Line | Put in a stick, at no slope three in line | Make them do it |
| Palace | Play as high or higher, from hand, table, then blind | First out of cards |
| Which Doctor? | Who looks after what | First to seven |
| On Board | What sailors call it | First to seven |
| Round the Field | From the area of a square to its fence | First to seven |
| Pay Day | Hours after the fifth count double | First to seven |
| Toll Gate | Lift the barrier for tickets, drop it for cheats | Most points in 45 seconds |
| Wrecking Ball | Swing the ball of your crane into the crates | First to fifteen |
| Star Systems | Every star is the exact middle of its patch | First through two |
| Elbow Room | Blankets, never two side by side | Find the last place |
| Dablot | Warriors, a prince and a king of the Sámi | Take them all |
| Linger Longer | Win a trick, draw a card | First to two hands |
| Kitchen Chemistry | What a chemist writes for it | First to seven |
| Head to Toe | A part of the body hides in the word | First to seven |
| Last Digit | What does the product end in? | First to seven |
| How Old? | Two ages from their sum | First to seven |
| Windy Washing | Two pairs of pegs for six things on the line | Most gusts in 45 seconds |
| Dig Down | Dig marbles a way through the rock | First to fill four buckets |
| Sandwiches | Numbers say what lies between the 1 and the 5 | First to fill it right |
| Cut in Half | One straight cut through a strange pie | First to five |
| Daldøs | Danish fleets, woken by a one | Take seven men |
| Call It | Say how many tricks, then take them | Most points in six hands |
| Host Cities | Where the Summer Games were | First to seven |
| Same Both Ways | Find the palindrome | First to seven |
| Heads and Legs | How many are rabbits? | First to seven |
| Straight Home | The short way back | First to seven |

## Solo games

The whole screen is yours; each game remembers your best.

| Game | How it plays | Best |
|---|---|---|
| Block Garden | Drag pieces onto an 8×8 bed; full rows and columns clear, combos pay more | Points |
| Maze Run | Swipe through growing mazes, every star adds time | Points |
| Fruit Merge | Slide the board; two equal fruits make a bigger one | Points |
| Bubble Shooter | Aim and bounce bubbles, three of a color pop, loose ones fall | Points |
| Candy Swap | Swap neighbours to line up three, 30 moves | Points |
| Hop Up | Bounce from cloud to cloud, steer with a finger | Height |
| Sky Stack | Drop the swinging block; what hangs over is cut off | Floors |
| Chick Cross | Hop across roads and rivers | Steps |
| Balloon Float | Hold to rise through the gaps in the branches | Gaps |
| Hungry Snake | Swipe to turn, eat to grow | Points |
| Golf Solitaire | Clear cards one higher or one lower than the pile | Points |
| Color Tubes | Pour until every tube holds one color; every deal can be solved | Fewest moves |
| Pipe Turn | Turn pipes until the water reaches every flower | Time |
| Flower Field | Open the field without waking the 18 bees; hold to flag | Time |
| Sudoku | Classic 9×9 with one answer and three mistakes allowed | Time |
| Nonogram | Paint the picture from the row and column clues | Time |
| Fifteen | The sliding puzzle, 1 to 15 in order | Time |
| Lantern Flip | A tap flips a lantern and its neighbours; light them all | Fewest taps |
| Peg Solitaire | Jump pegs on the 33-hole cross until one is left | Fewest left |
| Code Breaker | Guess four hidden colors in ten tries | Fewest guesses |
| Klondike | The classic patience; tap a card and it goes where it fits best, three times through the deck | Points |
| Tea Tiles | Clear pairs of free tiles from a stacked pile; every deal can be cleared, a shuffle costs 15 s | Time |
| Word Hunt | Eight words of a theme hidden across, down or slanting | Time |
| Dot Link | Join each pair of dots and fill every square, three boards | Time |
| Marble Tilt | Hold and slide to tilt the wooden maze, roll to the star past the holes; three marbles | Points |
| Pyramid | The patience of pairs: take away two open cards that make 13, kings alone; three times through the deck | Points |
| Balloon Words | Guess the word letter by letter; each wrong letter pops a balloon holding the blob up, a solved word brings one back | Points |
| Hoop Shot | Flick the ball up into the hoop; streaks score 3, a clean swish one more, and the hoop starts sliding | Points in 60 s |
| Knight Hop | Hop like a chess knight and visit all 36 squares exactly once; Undo takes hops back | Time |
| Jigsaw | Twenty pieces of one of four pictures: drag each to its place on the board | Time |
| Bridges | Join numbered islands with straight bridges, one or two per pair, none crossing | Time |
| Ice Slide | Swipe to slide on ice until a rock stops you, and stop right on the star in five ponds | Moves |
| Blob Run | Tap to jump and double jump over spikes and gaps as the run speeds up | Points |
| Star Shooter | Drag to steer a saucer that fires by itself, split rocks and grab stars for triple shot | Points |
| Keepy Up | Tap under the ball to keep it in the air, off-center kicks send it sideways, wind comes later | Points |
| FreeCell | Every card face up in eight columns, four free cells: build the suits from the ace | Time |
| Crate Push | Push every crate onto a flower spot in six yards | Steps |
| Light Up | Place lanterns to light every square, none shining on another, numbers count neighbours | Time |
| Beat Tap | Tap each lane as a drummer lands on the line, five misses end the show | Points |
| Firefly Jar | Draw loops around fireflies, more in one loop scores more, keep the bees out | Points |
| Box Split | Draw boxes so each holds one number equal to its size | Time |
| Futoshiki | Fill 1 to 5 once in every row and column, keeping every sign true | Time |
| Peg Drop | Drop ten balls through the pegs into the cups, golden pegs and a sliding x2 cup | Points |
| Wall Climb | Leap between two jungle walls, dodge thorns and birds, grab berries | Points |
| Fireworks | Tap rockets at the top of their climb, bursts chain into nearby rockets | Points |
| Camp Out | A tent beside every tree, tents never touch, edge numbers count the tents | Time |
| Shade Out | Shade squares so no number repeats; shaded squares never touch and the white stay joined | Time |
| Untangle | Drag the knots until no strings cross | Time |
| Petal Words | Guess the word letter by letter; each wrong letter blows a petal away | Points |
| Orbit Hop | Let go of one planet's orbit at the right moment to be caught by the next | Points |
| Cross Sums | Fill the white squares with 1 to 9 so every run adds up to its clue, no repeats | Time |
| Make 24 | Combine four numbers with + − × ÷ to reach 24, as many hands as you can in two minutes | Points |
| Star Garden | One star in every row, column and flower bed, and no two stars touching | Time |
| Slalom | Hold left or right to carve between the flags; three missed gates end the run | Points |
| Comet Dodge | Fly your blob around to grab stars while comets streak past; one hit ends the run | Points |

## Around the games

- **Cup**: random quick games one after the other, first to 2, 3 or 5 wins.
- **Random**: opens any quick game.
- **Game of the day**: one game picked by the date, at the top of the menu.
- Board games lie on illustrated tables (picnic, café, beach, playroom, tea house), action games are played on illustrated grounds (meadow, desert, sea, stage, sky, carnival, forest, dojo, snow, space, kitchen, courtyard, gym, haunted house, candy land, arcade, railway, jungle, laboratory, night festival, vault, garden, western town, lake, city, pool), and fans cheer at both ends. Celebrated points fly to the scoreboards as stars.
- Turn-based games start with a coin toss. The menu has six sections, each under its own illustrated banner, and new games wear a ribbon until you have played them.
- Every game has an illustrated cover, shown on its tile and in the VS intro; the deciding moment plays in slow motion and a crown drops on the winner, who takes the top step of the podium. The menu turns to night after 8 pm and to snow from December to February, northern lights included. Good news comes on a ribbon in your color. Three points in a row set your scoreboard on fire.
- **Hats**: playing unlocks hats for the two mascots, worn in the menu and in the 3D games.
- **Settings**: sounds (all synthesized, no audio files), vibration, 3D quality, erase scores.
- Every game has its own ambience, impact sparks and puffs; the turn-based ones have mascots that hop, doze and cheer; tap yours to pull a face at your opponent. *No shadows* in Settings turns the ambience off too.
- Scores are saved on the phone, games pause when you leave the app, and the screen stays on while playing.

Seven Rush and Dice Push are our own designs; the board games are traditional ones.

## Web app

Serve the `docs/` folder with any static server and open it, for example:

```sh
npx serve docs
```

Rules check for the web version:

```sh
node Tools/rules.test.mjs
```

3D: every game is drawn in a cartoon 3D style with [Three.js](https://threejs.org) (MIT, vendored in
`docs/vendor/three/`, no build step) through `docs/js/three-kit.js`: toon shading, ink outlines, toy-like models
(balls, pucks, blobs with faces, cards, dice). Logic and physics stay 2D; only the drawing is 3D.
`View3D` uses the game's 2D background as the floor with a top-down camera placed so floor points stay exactly where
they were in 2D (touches and 2D text still line up). Bowling instead shows each lane from behind its bowler.

Code map: `docs/js/engine.js` (split field, touch routing, countdown, effects), `docs/js/physics.js`
(circles and walls), `docs/js/stick.js` (joysticks), `docs/js/ambience.js` (floating leaves, petals, snow…), `docs/js/sound.js`, `docs/js/store.js` (saved scores, settings
and hats), `docs/js/icons.js`, `docs/js/dice3.js` (3D dice shared by Dice Push and Backgammon), `docs/js/draw.js` (colors and shapes), `docs/js/solo.js` (shared base, score
formats and drawing helpers for the solo games), `docs/js/games/*.js` (one file per game;
`board.js` is the shared base for chess and checkers), `docs/js/rules.js` and `docs/js/rules/*.js`
(rules with no UI for the turn-based games). The rules test also runs chess perft
counts against known positions, checks that tube deals can be solved, that every sudoku has one answer, that Dot Link and Tea Tiles deals have an answer, that random Alquerque and Seega games end, and checks that every script and cover is in `sw.js`'s offline list. `window.playWithMe.step(n)` advances a game by
`n` frames from the console, for testing without a visible window.

## iOS app

Open `PlayWithMe.xcodeproj` in Xcode and run on an iPhone, or build without a simulator:

```sh
xcodebuild -project PlayWithMe.xcodeproj -scheme PlayWithMe -destination 'generic/platform=iOS Simulator' build
```

Rules check (pool turns, bowling scoring), no Xcode needed:

```sh
Tools/check.sh
```

### iOS code map

- `Sources/App` – SwiftUI: menu, game host with pause and result screens, blob mascot.
- `Sources/Kit/GameScene.swift` – base SpriteKit scene: split field, touch routing per half, countdown, pop-up text, confetti.
  Each half has *local* coordinates (x from the player's left, y from their edge); `scenePoint` mirrors them for Red.
- `Sources/Games` – one scene per game. All graphics are drawn in code with `SKShapeNode`.
- `Sources/Model` – rules with no UI, compiled on their own by `Tools/check.sh`.

The app icon, the menu and Cup illustrations, the game covers, the tables and the grounds were generated in Figma.
