/* Offline support: network first so updates show up at once, cache as the fallback. */
const VERSION = 'pwm-v59'
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/main.js', 'js/engine.js', 'js/screen.js', 'js/physics.js',
  'js/draw.js', 'js/rules.js', 'js/games/soccer.js', 'js/games/basketball.js', 'js/games/bowling.js', 'js/games/pool.js',
  'js/games/board.js', 'js/games/chess.js', 'js/games/checkers.js', 'js/games/rush.js', 'js/games/push.js', 'js/games/minigolf.js',
  'js/games/four.js', 'js/games/sea.js', 'js/games/pingpong.js', 'js/games/sumo.js', 'js/games/snake.js', 'js/games/tug.js',
  'js/games/quickdraw.js', 'js/games/tictactoe.js', 'js/games/reversi.js', 'js/games/pairs.js', 'js/games/dots.js', 'js/games/mancala.js',
  'js/rules/chess.js', 'js/rules/checkers.js', 'js/rules/rush.js', 'js/rules/push.js', 'js/rules/four.js', 'js/rules/sea.js',
  'js/rules/reversi.js', 'js/rules/dots.js', 'js/rules/mancala.js', 'js/rules/tictactoe.js',
  'js/store.js', 'js/sound.js', 'js/icons.js', 'js/critters.js', 'js/stick.js', 'js/rules/mill.js', 'js/rules/cup.js',
  'js/games/paint.js', 'js/games/tanks.js', 'js/games/bomb.js', 'js/games/moles.js', 'js/games/archery.js', 'js/games/mill.js', 'img/menu.jpg', 'img/cup.jpg', 'js/ambience.js',
  'js/games/loop.js', 'js/games/fishing.js', 'js/games/drums.js', 'js/games/curling.js', 'js/games/maze.js', 'js/games/gomoku.js',
  'js/rules/loop.js', 'js/rules/drums.js', 'js/rules/curling.js', 'js/rules/maze.js', 'js/rules/gomoku.js',
  'js/dice3.js', 'js/games/pinball.js', 'js/games/sheep.js', 'js/games/cake.js', 'js/games/copycat.js', 'js/games/cups.js', 'js/games/darts.js', 'js/games/backgammon.js', 'js/games/hex.js', 'js/rules/cake.js', 'js/rules/darts.js', 'js/rules/hex.js', 'js/rules/backgammon.js',
  'js/games/volley.js', 'js/games/frogs.js', 'js/games/penalty.js', 'js/games/meteor.js', 'js/games/balloon.js', 'js/games/ski.js', 'js/games/chocolate.js', 'js/games/ludo.js', 'js/games/go.js', 'js/rules/ludo.js', 'js/rules/go.js', 'js/rules/chocolate.js', 'js/rules/penalty.js',
  'js/games/bubbles.js', 'js/games/castle.js', 'js/games/skipping.js', 'js/games/rowing.js', 'js/games/eggs.js', 'js/games/icebreak.js', 'js/games/odd.js', 'js/games/shut.js', 'js/games/halma.js', 'js/games/viking.js', 'js/rules/shut.js', 'js/rules/halma.js', 'js/rules/viking.js',
  'js/games/sling.js', 'js/games/foosball.js', 'js/games/dogfight.js', 'js/games/plates.js', 'js/games/honey.js', 'js/games/rings.js', 'js/games/rps.js', 'js/games/maths.js', 'js/games/ur.js', 'js/games/konane.js', 'js/rules/ur.js', 'js/rules/konane.js',
  'js/games/kites.js', 'js/games/logroll.js', 'js/games/fire.js', 'js/games/dive.js', 'js/games/skip.js', 'js/games/bees.js', 'js/games/lasers.js', 'js/games/hounds.js', 'js/games/shogi.js', 'js/games/yut.js', 'js/rules/hounds.js', 'js/rules/shogi.js', 'js/rules/yut.js',
  'img/grounds/garden.webp', 'img/grounds/western.webp', 'img/grounds/lake.webp', 'img/grounds/city.webp', 'img/grounds/pool.webp', 'img/sections/new.webp', 'img/sections/arcade.webp', 'img/sections/sports.webp', 'img/sections/wits.webp', 'img/sections/board.webp',
  'js/games/tops.js', 'js/games/sushi.js', 'js/games/safe.js', 'js/games/vines.js', 'js/games/potion.js', 'js/games/arm.js', 'js/games/bricks.js', 'js/games/xiangqi.js', 'js/games/nim.js', 'js/games/tigers.js', 'js/rules/xiangqi.js', 'js/rules/nim.js', 'js/rules/tigers.js',
  'img/grounds/jungle.webp', 'img/grounds/lab.webp', 'img/grounds/festival.webp', 'img/grounds/vault.webp', 'img/tables/tea.webp',
  'js/games/boxing.js', 'js/games/flag.js', 'js/games/claw.js', 'js/games/pipes.js', 'js/games/ghosts.js', 'js/games/trains.js', 'js/games/sort.js', 'js/games/dominoes.js', 'js/games/flood.js', 'js/games/fanorona.js', 'js/rules/pipes.js', 'js/rules/dominoes.js', 'js/rules/flood.js', 'js/rules/fanorona.js',
  'js/games/snowball.js', 'js/games/joust.js', 'js/games/slide.js', 'js/games/lander.js', 'js/games/burger.js', 'js/games/tightrope.js', 'js/games/bocce.js', 'js/games/marbles.js', 'js/games/surakarta.js', 'js/games/domineer.js', 'js/rules/bocce.js', 'js/rules/surakarta.js', 'js/rules/domineer.js',
  'img/menu-winter-night.jpg', 'img/grounds/gym.webp', 'img/grounds/haunted.webp', 'img/grounds/candy.webp', 'img/grounds/arcade.webp', 'img/grounds/railway.webp',
  'img/menu-winter.jpg', 'img/grounds/snow.webp', 'img/grounds/space.webp', 'img/grounds/kitchen.webp', 'img/grounds/courtyard.webp',
  'img/menu-night.jpg', 'img/grounds/sky.webp', 'img/grounds/carnival.webp', 'img/grounds/forest.webp', 'img/grounds/dojo.webp',
  'img/grounds/meadow.webp', 'img/grounds/desert.webp', 'img/grounds/sea.webp', 'img/grounds/stage.webp',
  'img/tables/picnic.webp', 'img/tables/cafe.webp', 'img/tables/beach.webp', 'img/tables/room.webp',
  'js/games/bigfish.js', 'js/games/bumper.js', 'js/games/dig.js', 'js/games/alquerque.js', 'js/games/seega.js', 'js/games/klondike.js', 'js/games/teatiles.js', 'js/games/words.js', 'js/games/dotlink.js', 'js/games/marble.js', 'js/rules/alquerque.js', 'js/rules/seega.js',
  'js/games/rodeo.js', 'js/games/hammer.js', 'js/games/water.js', 'js/games/dara.js', 'js/games/sim.js', 'js/games/pyramid.js', 'js/games/balloonwords.js', 'js/games/hoopshot.js', 'js/games/knighthop.js', 'js/games/jigsaw.js', 'js/rules/dara.js', 'js/rules/sim.js',
  'js/games/handslap.js', 'js/games/sticks.js', 'js/games/shovepenny.js', 'js/games/pig.js', 'js/games/clobber.js', 'js/games/campout.js', 'js/games/shadeout.js', 'js/games/untangle.js', 'js/games/petalwords.js', 'js/games/orbithop.js', 'js/rules/clobber.js',
  'js/games/hookaduck.js', 'js/games/splattherat.js', 'js/games/bubblewand.js', 'js/games/paperboat.js', 'js/games/spacewalk.js', 'js/games/flags.js', 'js/games/plurals.js', 'js/games/pasttense.js', 'js/games/animalsounds.js', 'js/games/rhymes.js',
  'js/games/makyek.js', 'js/rules/makyek.js', 'js/games/ginrummy.js', 'js/rules/ginrummy.js', 'js/games/simonsays.js', 'js/games/pillowfight.js', 'js/games/wordquiz.js', 'js/games/numberquiz.js', 'js/games/capitals.js', 'js/games/opposites.js', 'js/games/babyanimals.js', 'js/games/spellingbee.js', 'js/games/largestfraction.js', 'js/games/roundit.js',
  'js/games/snort.js', 'js/rules/snort.js', 'js/games/rubamazzo.js', 'js/rules/rubamazzo.js', 'js/games/fairshare.js', 'js/games/lawnmower.js', 'js/games/mirrortrace.js', 'js/games/ferriswheel.js', 'js/games/dicetotal.js', 'js/games/biggestsum.js', 'js/games/measureit.js', 'js/games/countsides.js',
  'js/games/tressette.js', 'js/rules/tressette.js', 'js/games/oldmaid.js', 'js/rules/oldmaid.js', 'js/games/jellyjar.js', 'js/games/goalkeeper.js', 'js/games/umbrella.js', 'js/games/highjump.js', 'js/games/fractionpie.js', 'js/games/angleguess.js', 'js/games/tallymarks.js', 'js/games/saleprice.js',
  'js/games/racewalk.js', 'js/games/applebob.js', 'js/games/pinthetail.js', 'js/games/warmercolder.js', 'js/games/windowwash.js', 'js/games/parkit.js', 'js/games/timegap.js', 'js/games/primepick.js', 'js/games/weekday.js', 'js/games/gauge.js',
  'js/games/sevens.js', 'js/games/tennis.js', 'js/games/swimrace.js', 'js/games/perfectcircle.js', 'js/games/yoyo.js', 'js/games/sunflower.js', 'js/games/cubecount.js', 'js/games/nextinline.js', 'js/games/romannumerals.js', 'js/games/gridspot.js',
  'js/rules/sevens.js',
  'js/games/tablut.js', 'js/games/yacht.js', 'js/games/higherlower.js', 'js/games/skatepark.js', 'js/games/compass.js', 'js/games/triplejump.js', 'js/games/flyingdisc.js', 'js/games/biggerslice.js', 'js/games/numberline.js', 'js/games/barbecue.js',
  'js/rules/tablut.js', 'js/rules/yacht.js',
  'js/games/briscola.js', 'js/games/settemezzo.js', 'js/games/relay.js', 'js/games/marathon.js', 'js/games/boardbreak.js', 'js/games/batting.js', 'js/games/bubblewrap.js', 'js/games/clocktime.js', 'js/games/exactchange.js', 'js/games/balance.js',
  'js/rules/briscola.js', 'js/rules/settemezzo.js',
  'js/games/morabaraba.js', 'js/games/scopa.js', 'js/games/tuberace.js', 'js/games/pathsum.js', 'js/games/catapult.js', 'js/games/popcorn.js', 'js/games/kayak.js', 'js/games/shotput.js', 'js/games/speedskating.js', 'js/games/horseshoes.js',
  'js/rules/morabaraba.js', 'js/rules/scopa.js',
  'js/games/kinghill.js', 'js/games/fournotthree.js', 'js/games/polevault.js', 'js/games/icefishing.js', 'js/games/cannonduel.js', 'js/games/echopads.js', 'js/games/shadowmatch.js', 'js/games/surfride.js', 'js/games/limbo.js', 'js/games/hotpotato.js',
  'js/rules/fournotthree.js',
  'js/games/threechecks.js', 'js/games/togyz.js', 'js/games/liarsdice.js', 'js/games/wordhuntrace.js', 'js/games/lighthouse.js', 'js/games/mailsort.js', 'js/games/velodrome.js', 'js/games/biathlon.js', 'js/games/pottery.js', 'js/games/alleyroll.js',
  'js/rules/togyz.js', 'js/rules/liarsdice.js',
  'js/games/racingkings.js', 'js/games/giveaway.js', 'js/games/firstcapture.js', 'js/games/binaryrace.js', 'js/games/highstriker.js', 'js/games/watergun.js', 'js/games/sailrace.js', 'js/games/discus.js', 'js/games/axethrow.js', 'js/games/crossroads.js',
  'js/rules/racingkings.js',
  'js/games/gale.js', 'js/games/laukatakati.js', 'js/games/blackpath.js', 'js/games/craterace.js', 'js/games/fivechanges.js', 'js/games/javelin.js', 'js/games/firefly.js', 'js/games/bobsled.js', 'js/games/trampoline.js', 'js/games/parachute.js',
  'js/rules/gale.js', 'js/rules/laukatakati.js', 'js/rules/blackpath.js',
  'js/games/trafficlights.js', 'js/games/cutcake.js', 'js/games/oware.js', 'js/games/sixstones.js', 'js/games/untanglerace.js', 'js/games/patiencerace.js', 'js/games/canoe.js', 'js/games/lavahop.js', 'js/games/longdrive.js', 'js/games/pourit.js',
  'js/rules/trafficlights.js', 'js/rules/cutcake.js', 'js/rules/oware.js', 'js/rules/sixstones.js',
  'js/games/leapfrog.js', 'js/games/dama.js', 'js/games/twentyone.js', 'js/games/letterhunt.js', 'js/games/kaooa.js', 'js/games/weightlift.js', 'js/games/tenseconds.js', 'js/games/goldfish.js', 'js/games/pizzaspin.js', 'js/games/ropeclimb.js',
  'js/rules/leapfrog.js', 'js/rules/dama.js', 'js/rules/twentyone.js', 'js/rules/letterhunt.js', 'js/rules/kaooa.js',
  'js/games/isolation.js', 'js/games/coinline.js', 'js/games/minehunt.js', 'js/games/ninuki.js', 'js/games/musketeers.js', 'js/games/fetch.js', 'js/games/caprace.js', 'js/games/logsaw.js', 'js/games/lanedash.js', 'js/games/lanternrace.js',
  'js/rules/isolation.js', 'js/rules/coinline.js', 'js/rules/minehunt.js', 'js/rules/ninuki.js', 'js/rules/musketeers.js',
  'js/games/paperplanes.js', 'js/games/pogo.js', 'js/games/badminton.js', 'js/games/discgolf.js', 'js/games/tetherball.js', 'js/games/crokinole.js', 'js/games/laddertoss.js', 'js/games/skijump.js', 'js/games/longjump.js', 'js/games/gemduel.js',
  'js/rules/gemduel.js',
  'js/games/croquet.js', 'js/games/kubb.js', 'js/games/snowman.js', 'js/games/fieldgoal.js', 'js/games/nonogramrace.js', 'js/games/nonogram.js', 'js/games/papersoccer.js', 'js/games/vectorrace.js', 'js/games/patolli.js', 'js/games/crazyeights.js', 'js/games/phutball.js',
  'js/rules/papersoccer.js', 'js/rules/vectorrace.js', 'js/rules/patolli.js', 'js/rules/crazyeights.js', 'js/rules/phutball.js',
  'js/games/hopscotch.js', 'js/games/hotair.js', 'js/games/wheelie.js', 'js/games/nailit.js', 'js/games/cupball.js', 'js/games/hotdice.js', 'js/games/dicepoker.js', 'js/games/turtleflip.js', 'js/games/mingmang.js', 'js/games/fourkono.js',
  'js/rules/hotdice.js', 'js/rules/dicepoker.js', 'js/rules/turtleflip.js', 'js/rules/mingmang.js', 'js/rules/fourkono.js',
  'js/games/veggiechop.js', 'js/games/juggle.js', 'js/games/derby.js', 'js/games/speedstack.js', 'js/games/pearldive.js', 'js/games/crosslinks.js', 'js/games/bulls.js', 'js/games/chopsticks.js', 'js/games/morra.js', 'js/games/pilesplit.js',
  'js/rules/crosslinks.js', 'js/rules/chopsticks.js', 'js/rules/pilesplit.js',
  'js/games/seesaw.js', 'js/games/spindarts.js', 'js/games/duckshoot.js', 'js/games/snailrace.js', 'js/games/swingset.js', 'js/games/lasca.js', 'js/games/gamey.js', 'js/games/coinslide.js', 'js/games/cram.js', 'js/games/pickfifteen.js', 'js/games/fifteen.js',
  'js/rules/lasca.js', 'js/rules/gamey.js', 'js/rules/coinslide.js', 'js/rules/cram.js', 'js/rules/fifteen.js', 'js/rules/seesaw.js',
  'js/games/sackrace.js', 'js/games/cans.js', 'js/games/paperfootball.js', 'js/games/chairs.js', 'js/games/dunktank.js', 'js/games/wildttt.js', 'js/games/hexapawn.js', 'js/games/foxgeese.js', 'js/games/treblecross.js', 'js/games/tsoro.js',
  'js/rules/wildttt.js', 'js/rules/hexapawn.js', 'js/rules/foxgeese.js', 'js/rules/treblecross.js', 'js/rules/tsoro.js',
  'js/games/pinata.js', 'js/games/fingerhold.js', 'js/games/leafsweep.js', 'js/games/balloontoss.js', 'js/games/marshmallow.js', 'js/games/seedspit.js', 'js/games/sudokurace.js', 'js/games/senet.js', 'js/games/neutron.js', 'js/games/col.js',
  'js/rules/senet.js', 'js/rules/neutron.js', 'js/rules/col.js', 'js/rules/sudoku4.js',
  'js/games/hulahoop.js', 'js/games/eggspoon.js', 'js/games/beetle.js', 'js/games/shipcaptain.js', 'js/games/yote.js', 'js/games/jesonmor.js', 'js/games/orderchaos.js', 'js/games/cubefour.js', 'js/games/hackenbush.js', 'js/games/ponghauki.js',
  'js/rules/yote.js', 'js/rules/jesonmor.js', 'js/rules/orderchaos.js', 'js/rules/cubefour.js', 'js/rules/hackenbush.js', 'js/rules/ponghauki.js',
  'js/games/steadyhand.js', 'js/games/jacks.js', 'js/games/conkers.js', 'js/games/snakes.js', 'js/games/atoms.js', 'js/games/blobspread.js', 'js/games/dodgem.js', 'js/games/shisima.js', 'js/games/notakto.js', 'js/games/northcott.js',
  'js/rules/snakes.js', 'js/rules/atoms.js', 'js/rules/blobspread.js', 'js/rules/dodgem.js', 'js/rules/shisima.js', 'js/rules/notakto.js', 'js/rules/northcott.js',
  'js/games/turnboard.js', 'js/games/arrows.js', 'js/games/redlight.js', 'js/games/bottleflip.js', 'js/games/bagtoss.js', 'js/games/towers.js', 'js/games/achi.js', 'js/games/kono.js', 'js/games/kayles.js', 'js/games/queen.js', 'js/games/toads.js',
  'js/rules/achi.js', 'js/rules/kono.js', 'js/rules/kayles.js', 'js/rules/queen.js', 'js/rules/toads.js',
  'js/games/airhockey.js', 'js/games/carrom.js', 'js/games/speed.js', 'js/games/hasami.js', 'js/games/mutorere.js', 'js/rules/hasami.js', 'js/rules/mutorere.js',
  'js/games/animals.js', 'js/games/supertic.js', 'js/games/tiddlywinks.js', 'js/games/thumbwar.js', 'js/games/snap.js', 'js/games/crosssums.js', 'js/games/make24.js', 'js/games/stargarden.js', 'js/games/slalom.js', 'js/games/comets.js', 'js/rules/animals.js', 'js/rules/supertic.js',
  'js/games/slotcars.js', 'js/games/flysnack.js', 'js/games/fencing.js', 'js/games/flashgrid.js', 'js/games/loa.js', 'js/games/boxsplit.js', 'js/games/futoshiki.js', 'js/games/pegdrop.js', 'js/games/wallclimb.js', 'js/games/fireworks.js', 'js/rules/loa.js',
  'js/games/tag.js', 'js/games/batter.js', 'js/games/numberhunt.js', 'js/games/scramble.js', 'js/games/breakthrough.js', 'js/games/freecell.js', 'js/games/cratepush.js', 'js/games/lightup.js', 'js/games/beattap.js', 'js/games/fireflies.js', 'js/rules/breakthrough.js',
  'js/games/hurdles.js', 'js/games/pancake.js', 'js/games/colorclash.js', 'js/games/headcount.js', 'js/games/amazons.js', 'js/games/bridges.js', 'js/games/iceslide.js', 'js/games/blobrun.js', 'js/games/starshooter.js', 'js/games/keepyup.js', 'js/rules/amazons.js',
  'img/jigsaw/1.webp', 'img/jigsaw/2.webp', 'img/jigsaw/3.webp', 'img/jigsaw/4.webp',
  'js/solo.js', 'img/sections/solo.webp', 'js/games/blocks.js', 'js/games/mazerun.js', 'js/games/merge.js', 'js/games/shooter.js', 'js/games/swap.js', 'js/games/hopup.js', 'js/games/stack.js', 'js/games/chick.js', 'js/games/float.js', 'js/games/worm.js', 'js/games/golf.js', 'js/games/tubes.js', 'js/games/plumber.js', 'js/games/sweeper.js', 'js/games/sudoku.js', 'js/games/nonogram.js', 'js/games/fifteen.js', 'js/games/lanterns.js', 'js/games/pegs.js', 'js/games/code.js',
  ...['hookaduck', 'splattherat', 'bubblewand', 'paperboat', 'spacewalk', 'flags', 'plurals', 'pasttense', 'animalsounds', 'rhymes', 'makyek', 'ginrummy', 'simonsays', 'pillowfight', 'capitals', 'opposites', 'babyanimals', 'spellingbee', 'largestfraction', 'roundit', 'snort', 'rubamazzo', 'fairshare', 'lawnmower', 'mirrortrace', 'ferriswheel', 'dicetotal', 'biggestsum', 'measureit', 'countsides', 'tressette', 'oldmaid', 'jellyjar', 'goalkeeper', 'umbrella', 'highjump', 'fractionpie', 'angleguess', 'tallymarks', 'saleprice', 'racewalk', 'applebob', 'pinthetail', 'warmercolder', 'windowwash', 'parkit', 'timegap', 'primepick', 'weekday', 'gauge', 'sevens', 'tennis', 'swimrace', 'perfectcircle', 'yoyo', 'sunflower', 'cubecount', 'nextinline', 'romannumerals', 'gridspot', 'tablut', 'yacht', 'higherlower', 'skatepark', 'compass', 'triplejump', 'flyingdisc', 'biggerslice', 'numberline', 'barbecue', 'briscola', 'settemezzo', 'relay', 'marathon', 'boardbreak', 'batting', 'bubblewrap', 'clocktime', 'exactchange', 'balance', 'morabaraba', 'scopa', 'tuberace', 'pathsum', 'catapult', 'popcorn', 'kayak', 'shotput', 'speedskating', 'horseshoes', 'kinghill', 'fournotthree', 'polevault', 'icefishing', 'cannonduel', 'echopads', 'shadowmatch', 'surfride', 'limbo', 'hotpotato', 'threechecks', 'togyz', 'liarsdice', 'wordhuntrace', 'lighthouse', 'mailsort', 'velodrome', 'biathlon', 'pottery', 'alleyroll', 'racingkings', 'giveaway', 'firstcapture', 'binaryrace', 'highstriker', 'watergun', 'sailrace', 'discus', 'axethrow', 'crossroads', 'gale', 'laukatakati', 'blackpath', 'craterace', 'fivechanges', 'javelin', 'firefly', 'bobsled', 'trampoline', 'parachute', 'trafficlights', 'cutcake', 'oware', 'sixstones', 'untanglerace', 'patiencerace', 'canoe', 'lavahop', 'longdrive', 'pourit', 'leapfrog', 'dama', 'twentyone', 'letterhunt', 'kaooa', 'weightlift', 'tenseconds', 'goldfish', 'pizzaspin', 'ropeclimb', 'isolation', 'coinline', 'minehunt', 'ninuki', 'musketeers', 'fetch', 'caprace', 'logsaw', 'lanedash', 'lanternrace', 'paperplanes', 'pogo', 'badminton', 'discgolf', 'tetherball', 'crokinole', 'laddertoss', 'skijump', 'longjump', 'gemduel', 'croquet', 'kubb', 'snowman', 'fieldgoal', 'nonogramrace', 'papersoccer', 'vectorrace', 'patolli', 'crazyeights', 'phutball', 'hopscotch', 'hotair', 'wheelie', 'nailit', 'cupball', 'hotdice', 'dicepoker', 'turtleflip', 'mingmang', 'fourkono', 'veggiechop', 'juggle', 'derby', 'speedstack', 'pearldive', 'crosslinks', 'bulls', 'chopsticks', 'morra', 'pilesplit', 'seesaw', 'spindarts', 'duckshoot', 'snailrace', 'swingset', 'lasca', 'gamey', 'coinslide', 'cram', 'pickfifteen', 'sackrace', 'cans', 'paperfootball', 'chairs', 'dunktank', 'wildttt', 'hexapawn', 'foxgeese', 'treblecross', 'tsoro', 'pinata', 'fingerhold', 'leafsweep', 'balloontoss', 'marshmallow', 'seedspit', 'sudokurace', 'senet', 'neutron', 'col', 'hulahoop', 'eggspoon', 'beetle', 'shipcaptain', 'yote', 'jesonmor', 'orderchaos', 'cubefour', 'hackenbush', 'ponghauki', 'steadyhand', 'jacks', 'conkers', 'snakes', 'atoms', 'blobspread', 'dodgem', 'shisima', 'notakto', 'northcott', 'arrows', 'redlight', 'bottleflip', 'bagtoss', 'towers', 'achi', 'kono', 'kayles', 'queen', 'toads', 'airhockey', 'carrom', 'speed', 'hasami', 'mutorere', 'animals', 'supertic', 'tiddlywinks', 'thumbwar', 'snap', 'crosssums', 'make24', 'stargarden', 'slalom', 'comets', 'handslap', 'sticks', 'shovepenny', 'pig', 'clobber', 'campout', 'shadeout', 'untangle', 'petalwords', 'orbithop', 'slotcars', 'flysnack', 'fencing', 'flashgrid', 'loa', 'boxsplit', 'futoshiki', 'pegdrop', 'wallclimb', 'fireworks', 'tag', 'batter', 'numberhunt', 'scramble', 'breakthrough', 'freecell', 'cratepush', 'lightup', 'beattap', 'fireflies', 'hurdles', 'pancake', 'colorclash', 'headcount', 'amazons', 'bridges', 'iceslide', 'blobrun', 'starshooter', 'keepyup', 'rodeo', 'hammer', 'water', 'dara', 'sim', 'pyramid', 'balloonwords', 'hoopshot', 'knighthop', 'jigsaw', 'bigfish', 'bumper', 'dig', 'alquerque', 'seega', 'klondike', 'teatiles', 'words', 'dotlink', 'marble', 'blocks', 'mazerun', 'merge', 'shooter', 'swap', 'hopup', 'stack', 'chick', 'float', 'worm', 'golf', 'tubes', 'plumber', 'sweeper', 'sudoku', 'nonogram', 'fifteen', 'lanterns', 'pegs', 'code', 'kites', 'logroll', 'fire', 'dive', 'skip', 'bees', 'lasers', 'hounds', 'shogi', 'yut', 'tops', 'sushi', 'safe', 'vines', 'potion', 'arm', 'bricks', 'xiangqi', 'nim', 'tigers', 'boxing', 'flag', 'claw', 'pipes', 'ghosts', 'trains', 'sort', 'dominoes', 'flood', 'fanorona', 'snowball', 'joust', 'slide', 'lander', 'burger', 'tightrope', 'bocce', 'marbles', 'surakarta', 'domineer', 'sling', 'foosball', 'dogfight', 'plates', 'honey', 'rings', 'rps', 'maths', 'ur', 'konane', 'bubbles', 'castle', 'skipping', 'rowing', 'eggs', 'icebreak', 'odd', 'shut', 'halma', 'viking', 'volley', 'frogs', 'penalty', 'meteor', 'balloon', 'ski', 'chocolate', 'ludo', 'go', 'pinball', 'sheep', 'cake', 'copycat', 'cups', 'darts', 'backgammon', 'hex', 'loop', 'fishing', 'drums', 'maze', 'paint', 'tanks', 'bomb', 'moles', 'archery', 'rush', 'soccer', 'basketball', 'bowling', 'minigolf', 'pingpong', 'sumo', 'snake', 'tug', 'quickdraw', 'curling', 'gomoku', 'pool', 'push', 'checkers', 'chess', 'four', 'sea', 'tictactoe', 'mill', 'reversi', 'pairs', 'dots', 'mancala'].map(g => `img/covers/${g}.webp`),
  'js/three-kit.js', 'vendor/three/three.module.js', 'vendor/three/three.core.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png']

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  event.respondWith(fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone()
      caches.open(VERSION).then(c => c.put(req, copy))
    }
    return res
  }).catch(() => caches.match(req)))
})
