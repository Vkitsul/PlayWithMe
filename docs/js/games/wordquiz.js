// Word quizzes on the Clock Time scene: a prompt and four answers, one right. Capitals, Opposites, Baby Animals and
// Animal Sounds take their wrong answers from the other entries of their list; Spelling Bee, Plurals and Past Tense
// from made-up wrong forms that are not words; Rhymes from other rhyming families. So there is only one right one.

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const CAPITALS = [['France', 'Paris'], ['Italy', 'Rome'], ['Spain', 'Madrid'], ['Germany', 'Berlin'], ['Portugal', 'Lisbon'], ['Greece', 'Athens'], ['Austria', 'Vienna'], ['Hungary', 'Budapest'], ['Poland', 'Warsaw'], ['Ireland', 'Dublin'], ['Norway', 'Oslo'], ['Sweden', 'Stockholm'], ['Finland', 'Helsinki'], ['Denmark', 'Copenhagen'], ['Russia', 'Moscow'], ['Ukraine', 'Kyiv'], ['Egypt', 'Cairo'], ['Kenya', 'Nairobi'], ['Japan', 'Tokyo'], ['China', 'Beijing'], ['India', 'New Delhi'], ['Thailand', 'Bangkok'], ['Peru', 'Lima'], ['Chile', 'Santiago'], ['Cuba', 'Havana'], ['Canada', 'Ottawa'], ['Australia', 'Canberra'], ['Turkey', 'Ankara'], ['Belgium', 'Brussels'], ['the Netherlands', 'Amsterdam'], ['Switzerland', 'Bern'], ['Czechia', 'Prague'], ['Iceland', 'Reykjavik'], ['Morocco', 'Rabat'], ['Nigeria', 'Abuja'], ['Ghana', 'Accra'], ['Vietnam', 'Hanoi'], ['South Korea', 'Seoul'], ['Indonesia', 'Jakarta'], ['the Philippines', 'Manila'], ['Iran', 'Tehran'], ['Iraq', 'Baghdad'], ['Brazil', 'Brasília'], ['Colombia', 'Bogotá'], ['Venezuela', 'Caracas'], ['Romania', 'Bucharest'], ['Bulgaria', 'Sofia'], ['Serbia', 'Belgrade'], ['Croatia', 'Zagreb'], ['New Zealand', 'Wellington'], ['Pakistan', 'Islamabad'], ['Saudi Arabia', 'Riyadh'], ['the UK', 'London'], ['the USA', 'Washington']]

export const OPPOSITES = [['hot', 'cold'], ['tall', 'short'], ['early', 'late'], ['full', 'empty'], ['wet', 'dry'], ['loud', 'quiet'], ['heavy', 'light'], ['push', 'pull'], ['win', 'lose'], ['rich', 'poor'], ['thick', 'thin'], ['day', 'night'], ['first', 'last'], ['inside', 'outside'], ['above', 'below'], ['always', 'never'], ['buy', 'sell'], ['laugh', 'cry'], ['open', 'closed'], ['clean', 'dirty'], ['asleep', 'awake'], ['smooth', 'rough'], ['friend', 'enemy'], ['give', 'take'], ['wide', 'narrow'], ['deep', 'shallow'], ['tight', 'loose'], ['true', 'false'], ['north', 'south'], ['east', 'west']]

export const BABIES = [['cat', 'kitten'], ['dog', 'puppy'], ['cow', 'calf'], ['horse', 'foal'], ['sheep', 'lamb'], ['goat', 'kid'], ['pig', 'piglet'], ['duck', 'duckling'], ['frog', 'tadpole'], ['kangaroo', 'joey'], ['bear', 'cub'], ['swan', 'cygnet'], ['owl', 'owlet'], ['goose', 'gosling'], ['eagle', 'eaglet']]

export const SPELLING = [['necessary', 'necesary', 'neccessary', 'necessery'], ['separate', 'seperate', 'separete', 'saperate'], ['definitely', 'definately', 'definitly', 'defenitely'], ['receive', 'recieve', 'receve', 'receeve'], ['believe', 'beleive', 'belive', 'beleave'], ['friend', 'freind', 'frend', 'friand'], ['weird', 'wierd', 'weerd', 'wiered'], ['tomorrow', 'tommorow', 'tomorow', 'tommorrow'], ['beautiful', 'beautifull', 'beutiful', 'beatiful'], ['library', 'libary', 'liberry', 'librery'], ['February', 'Febuary', 'Februery', 'Febrary'], ['Wednesday', 'Wensday', 'Wednesdey', 'Wedensday'], ['calendar', 'calender', 'calandar', 'calander'], ['island', 'iland', 'ilsand', 'islend'], ['knowledge', 'knowlege', 'nowledge', 'knowledg'], ['rhythm', 'rythm', 'rhythym', 'rythym'], ['truly', 'truely', 'truley', 'trully'], ['argument', 'arguement', 'argumant', 'arguemant'], ['government', 'goverment', 'govermant', 'governmant'], ['address', 'adress', 'addres', 'adresss'], ['across', 'accross', 'acros', 'acrross'], ['until', 'untill', 'untile', 'untel'], ['foreign', 'foriegn', 'foreing', 'forein'], ['science', 'sciense', 'sience', 'scence'], ['ceiling', 'cieling', 'celing', 'ceilling'], ['occasion', 'ocassion', 'occassion', 'ocasion'], ['restaurant', 'restaraunt', 'resturant', 'restaurent']]

export const PLURALS = [['child', 'children', 'childs', 'childrens', 'childen'], ['mouse', 'mice', 'mices', 'meese', 'mousen'], ['foot', 'feet', 'foots', 'feets', 'footes'], ['tooth', 'teeth', 'tooths', 'teeths', 'toothes'], ['goose', 'geese', 'gooses', 'geeses', 'goosen'], ['man', 'men', 'mans', 'mens', 'mannen'], ['woman', 'women', 'womans', 'womens', 'womanes'], ['sheep', 'sheep', 'sheeps', 'sheepes', 'shoop'], ['deer', 'deer', 'deers', 'deeres', 'deeren'], ['ox', 'oxen', 'oxes', 'oxs', 'oxxes'], ['leaf', 'leaves', 'leafes', 'leavs', 'leafies'], ['knife', 'knives', 'knifs', 'knivs', 'knifees'], ['wolf', 'wolves', 'wolfes', 'wolvs', 'wolfies'], ['half', 'halves', 'halfs', 'halfes', 'halvs'], ['baby', 'babies', 'babys', 'babyes', 'babbies'], ['box', 'boxes', 'boxs', 'boxen', 'boxies'], ['potato', 'potatoes', 'potatos', 'potatoies', 'potatoez'], ['city', 'cities', 'citys', 'cityes', 'citties'], ['party', 'parties', 'partys', 'partyes', 'partties'], ['life', 'lives', 'lifes', 'lifs', 'livs'], ['loaf', 'loaves', 'loafes', 'loavs', 'loafies'], ['shelf', 'shelves', 'shelfs', 'shelfes', 'shelvs'], ['cherry', 'cherries', 'cherrys', 'cherryes', 'cheries']]

export const PAST = [['go', 'went', 'goed', 'wented', 'goned'], ['eat', 'ate', 'eated', 'ated', 'eaded'], ['run', 'ran', 'runned', 'ranned', 'runed'], ['swim', 'swam', 'swimmed', 'swammed', 'swimed'], ['buy', 'bought', 'buyed', 'boughted', 'baught'], ['bring', 'brought', 'bringed', 'brang', 'broughted'], ['think', 'thought', 'thinked', 'thoughted', 'thinkt'], ['catch', 'caught', 'catched', 'caughted', 'cought'], ['teach', 'taught', 'teached', 'taughted', 'tought'], ['fly', 'flew', 'flyed', 'flewed', 'flyd'], ['sing', 'sang', 'singged', 'sanged', 'sunged'], ['drink', 'drank', 'drinked', 'dranked', 'drunked'], ['write', 'wrote', 'writed', 'wroted', 'writted'], ['break', 'broke', 'breaked', 'broked', 'brokened'], ['take', 'took', 'taked', 'tooked', 'tooken'], ['sleep', 'slept', 'sleeped', 'slepted', 'sleept'], ['give', 'gave', 'gived', 'gaved', 'gaven'], ['find', 'found', 'finded', 'fownd', 'fanded'], ['make', 'made', 'maked', 'maded', 'makeded'], ['fall', 'fell', 'falled', 'fellen', 'falt'], ['know', 'knew', 'knowed', 'knewed', 'knowd'], ['tell', 'told', 'telled', 'tolded', 'tald'], ['hold', 'held', 'holded', 'helded', 'hild'], ['feel', 'felt', 'feeled', 'feelt', 'felded']]

export const SOUNDS = [['cow', 'moo'], ['pig', 'oink'], ['sheep', 'baa'], ['horse', 'neigh'], ['dog', 'woof'], ['cat', 'meow'], ['duck', 'quack'], ['snake', 'hiss'], ['lion', 'roar'], ['bee', 'buzz'], ['owl', 'hoot'], ['hen', 'cluck'], ['frog', 'ribbit'], ['mouse', 'squeak'], ['wolf', 'howl'], ['donkey', 'hee-haw'], ['turkey', 'gobble'], ['elephant', 'trumpet'], ['bird', 'tweet']]

/** Pairs with the same meaning; no two pairs mean the same thing. */
export const SYNONYMS = [['big', 'large'], ['tiny', 'small'], ['glad', 'happy'], ['fast', 'quick'], ['begin', 'start'], ['end', 'finish'], ['clever', 'smart'], ['afraid', 'scared'], ['yell', 'shout'], ['wealthy', 'rich'], ['silent', 'quiet'], ['simple', 'easy'], ['difficult', 'hard'], ['pick', 'choose'], ['gift', 'present'], ['shut', 'close'], ['speak', 'talk'], ['leap', 'jump'], ['chilly', 'cold'], ['damp', 'wet'], ['rush', 'hurry'], ['sleepy', 'tired'], ['correct', 'right'], ['enormous', 'huge'], ['cry', 'weep'], ['grin', 'smile']]

export const CONTINENTS = [['Kenya', 'Africa'], ['Egypt', 'Africa'], ['Nigeria', 'Africa'], ['Morocco', 'Africa'], ['Ghana', 'Africa'], ['Ethiopia', 'Africa'], ['Japan', 'Asia'], ['India', 'Asia'], ['Thailand', 'Asia'], ['Vietnam', 'Asia'], ['Nepal', 'Asia'], ['Mongolia', 'Asia'], ['France', 'Europe'], ['Poland', 'Europe'], ['Norway', 'Europe'], ['Portugal', 'Europe'], ['Greece', 'Europe'], ['Ireland', 'Europe'], ['Canada', 'N. America'], ['Mexico', 'N. America'], ['Cuba', 'N. America'], ['Jamaica', 'N. America'], ['Panama', 'N. America'], ['Brazil', 'S. America'], ['Peru', 'S. America'], ['Chile', 'S. America'], ['Argentina', 'S. America'], ['Colombia', 'S. America'], ['Australia', 'Oceania'], ['New Zealand', 'Oceania'], ['Fiji', 'Oceania'], ['Samoa', 'Oceania']]

/** Words with one letter missing; only the right letter makes a word. */
export const MISSING = [['banana', 1], ['elephant', 2], ['giraffe', 1], ['rabbit', 1], ['monkey', 1], ['pencil', 1], ['window', 1], ['garden', 1], ['yellow', 1], ['purple', 1], ['orange', 0], ['school', 4], ['castle', 1], ['rocket', 4], ['button', 1], ['candle', 1], ['dragon', 4], ['jungle', 5], ['planet', 2], ['turtle', 1], ['spider', 2], ['tomato', 1], ['carrot', 1], ['kitten', 1], ['basket', 1], ['pirate', 1], ['wizard', 1], ['pocket', 4], ['dinner', 1], ['lemon', 1]]

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const JOBS = [['fixes teeth', 'Dentist'], ['flies planes', 'Pilot'], ['bakes bread', 'Baker'], ['grows crops', 'Farmer'], ['teaches a class', 'Teacher'], ['treats sick pets', 'Vet'], ['fixes leaky pipes', 'Plumber'], ['cuts hair', 'Barber'], ['cooks in a restaurant', 'Chef'], ['builds houses', 'Builder'], ['sells flowers', 'Florist'], ['nurses the sick', 'Nurse'], ['writes books', 'Author'], ['fixes cars', 'Mechanic'], ['runs a library', 'Librarian'], ['makes things of wood', 'Carpenter'], ['studies the stars', 'Astronomer'], ['flies into space', 'Astronaut'], ['sells meat', 'Butcher']]

/** Group names that belong to one animal only (no "pod" of whales, which can also be a school). */
export const GROUPS = [['lions', 'pride'], ['wolves', 'pack'], ['fish', 'school'], ['geese', 'gaggle'], ['crows', 'murder'], ['owls', 'parliament'], ['puppies', 'litter'], ['monkeys', 'troop'], ['cows', 'herd'], ['ants', 'colony']]

export const BINS = [['a newspaper', 'Paper'], ['a cardboard box', 'Paper'], ['a cereal box', 'Paper'], ['a magazine', 'Paper'], ['a water bottle', 'Plastic'], ['a yoghurt pot', 'Plastic'], ['a shampoo bottle', 'Plastic'], ['a jam jar', 'Glass'], ['a glass bottle', 'Glass'], ['a drink can', 'Metal'], ['a food tin', 'Metal'], ['a foil tray', 'Metal'], ['an apple core', 'Compost'], ['a banana peel', 'Compost'], ['tea leaves', 'Compost'], ['eggshells', 'Compost']]

export const HELLOS = [['Spanish', 'Hola'], ['French', 'Bonjour'], ['Italian', 'Ciao'], ['German', 'Hallo'], ['Portuguese', 'Olá'], ['Japanese', 'Konnichiwa'], ['Chinese', 'Nǐ hǎo'], ['Hindi', 'Namaste'], ['Swahili', 'Jambo'], ['Hawaiian', 'Aloha'], ['Polish', 'Cześć'], ['Swedish', 'Hej'], ['Finnish', 'Moi'], ['Turkish', 'Merhaba'], ['Russian', 'Privet'], ['Greek', 'Yia sou'], ['Korean', 'Annyeong'], ['Hebrew', 'Shalom'], ['Hungarian', 'Szia']]

export const LANDMARKS = [['the Eiffel Tower', 'France'], ['the Colosseum', 'Italy'], ['the Great Pyramid', 'Egypt'], ['the Taj Mahal', 'India'], ['Machu Picchu', 'Peru'], ['Big Ben', 'the UK'], ['the Statue of Liberty', 'the USA'], ['Petra', 'Jordan'], ['Angkor Wat', 'Cambodia'], ['Mount Fuji', 'Japan'], ['the Acropolis', 'Greece'], ['the Sagrada Família', 'Spain'], ['Uluru', 'Australia'], ['the Brandenburg Gate', 'Germany'], ['Christ the Redeemer', 'Brazil'], ['Chichén Itzá', 'Mexico'], ['the Great Wall', 'China'], ['Mount Kilimanjaro', 'Tanzania'], ['Hagia Sophia', 'Turkey'], ['the Atomium', 'Belgium'], ['the Little Mermaid', 'Denmark']]

export const ELEMENTS = [['Au', 'Gold'], ['Ag', 'Silver'], ['Fe', 'Iron'], ['H', 'Hydrogen'], ['O', 'Oxygen'], ['C', 'Carbon'], ['N', 'Nitrogen'], ['Cu', 'Copper'], ['He', 'Helium'], ['Na', 'Sodium'], ['K', 'Potassium'], ['Pb', 'Lead'], ['Sn', 'Tin'], ['Hg', 'Mercury'], ['Ca', 'Calcium'], ['Cl', 'Chlorine'], ['Ne', 'Neon'], ['Zn', 'Zinc'], ['Ni', 'Nickel'], ['Al', 'Aluminium'], ['Si', 'Silicon'], ['W', 'Tungsten'], ['U', 'Uranium']]

export const PLANETS = [['is closest to the Sun', 'Mercury'], ['is the smallest', 'Mercury'], ['has the shortest year', 'Mercury'], ['is the hottest', 'Venus'], ['is nearest to Earth’s size', 'Venus'], ['is our home', 'Earth'], ['is covered in oceans', 'Earth'], ['is called the Red Planet', 'Mars'], ['has the tallest volcano', 'Mars'], ['is the biggest', 'Jupiter'], ['has a Great Red Spot', 'Jupiter'], ['has the widest rings', 'Saturn'], ['has a moon called Titan', 'Saturn'], ['spins on its side', 'Uranus'], ['is furthest from the Sun', 'Neptune'], ['has the longest year', 'Neptune']]

/** [the start of the proverb, its last word, three words that are wrong]. */
export const PROVERBS = [['Better late than…', 'never', 'early', 'sorry', 'always'], ['Practice makes…', 'perfect', 'noise', 'progress', 'money'], ['Actions speak louder than…', 'words', 'thunder', 'drums', 'thoughts'], ['The early bird catches the…', 'worm', 'bus', 'fish', 'sun'], ['Every cloud has a silver…', 'lining', 'spoon', 'ring', 'edge'], ['When in Rome, do as the…', 'Romans do', 'Greeks do', 'kings do', 'cats do'], ['A picture is worth a thousand…', 'words', 'coins', 'smiles', 'frames'], ['Two heads are better than…', 'one', 'three', 'none', 'four'], ['Birds of a feather flock…', 'together', 'south', 'at dawn', 'quietly'], ['Don’t judge a book by its…', 'cover', 'pages', 'title', 'price'], ['All that glitters is not…', 'gold', 'silver', 'new', 'lost'], ['The grass is always…', 'greener', 'taller', 'wetter', 'softer'], ['Where there’s smoke, there’s…', 'fire', 'fog', 'a cook', 'ash'], ['Too many cooks spoil the…', 'broth', 'cake', 'party', 'kitchen'], ['Rome wasn’t built in a…', 'day', 'week', 'year', 'hurry'], ['Look before you…', 'leap', 'eat', 'sleep', 'run'], ['An apple a day keeps the doctor…', 'away', 'happy', 'busy', 'near'], ['Honesty is the best…', 'policy', 'gift', 'game', 'reward'], ['A stitch in time saves…', 'nine', 'ten', 'money', 'five'], ['Curiosity killed the…', 'cat', 'dog', 'mouse', 'fun']]

export const CURRENCIES = [['Japan', 'Yen'], ['the UK', 'Pound'], ['the USA', 'Dollar'], ['Italy', 'Euro'], ['France', 'Euro'], ['Switzerland', 'Franc'], ['India', 'Rupee'], ['China', 'Yuan'], ['South Korea', 'Won'], ['Mexico', 'Peso'], ['Brazil', 'Real'], ['Poland', 'Złoty'], ['Sweden', 'Krona'], ['Turkey', 'Lira'], ['Thailand', 'Baht'], ['South Africa', 'Rand'], ['Israel', 'Shekel'], ['Ukraine', 'Hryvnia'], ['Vietnam', 'Dong'], ['Hungary', 'Forint'], ['Kenya', 'Shilling'], ['Morocco', 'Dirham']]

export const INSTRUMENTS = [['a violin', 'Strings'], ['a cello', 'Strings'], ['a guitar', 'Strings'], ['a harp', 'Strings'], ['a double bass', 'Strings'], ['a ukulele', 'Strings'], ['a flute', 'Woodwind'], ['a clarinet', 'Woodwind'], ['an oboe', 'Woodwind'], ['a saxophone', 'Woodwind'], ['a bassoon', 'Woodwind'], ['a piccolo', 'Woodwind'], ['a trumpet', 'Brass'], ['a trombone', 'Brass'], ['a tuba', 'Brass'], ['a French horn', 'Brass'], ['a bugle', 'Brass'], ['a drum', 'Percussion'], ['a xylophone', 'Percussion'], ['a tambourine', 'Percussion'], ['a triangle', 'Percussion'], ['a gong', 'Percussion'], ['a pair of cymbals', 'Percussion']]

export const PAINTERS = [['the Mona Lisa', 'Leonardo'], ['the Last Supper', 'Leonardo'], ['The Starry Night', 'Van Gogh'], ['Sunflowers', 'Van Gogh'], ['The Scream', 'Munch'], ['Water Lilies', 'Monet'], ['Impression, Sunrise', 'Monet'], ['Guernica', 'Picasso'], ['The Night Watch', 'Rembrandt'], ['The Birth of Venus', 'Botticelli'], ['Girl with a Pearl Earring', 'Vermeer'], ['The Milkmaid', 'Vermeer'], ['The Kiss', 'Klimt'], ['The Great Wave', 'Hokusai'], ['The Two Fridas', 'Kahlo'], ['Las Meninas', 'Velázquez'], ['The Card Players', 'Cézanne'], ['The Sleeping Gypsy', 'Rousseau'], ['Liberty Leading the People', 'Delacroix'], ['The Fighting Temeraire', 'Turner']]

export const FOODS = [['sushi', 'Japan'], ['paella', 'Spain'], ['tacos', 'Mexico'], ['pizza', 'Italy'], ['kimchi', 'Korea'], ['moussaka', 'Greece'], ['goulash', 'Hungary'], ['borscht', 'Ukraine'], ['fondue', 'the Alps'], ['pad thai', 'Thailand'], ['pho', 'Vietnam'], ['croissants', 'France'], ['haggis', 'Scotland'], ['pierogi', 'Poland'], ['poutine', 'Canada'], ['bratwurst', 'Germany'], ['feijoada', 'Brazil'], ['ceviche', 'Peru'], ['tagine', 'Morocco'], ['baklava', 'Turkey'], ['waffles', 'Belgium'], ['pavlova', 'Australia'], ['gravlax', 'Sweden'], ['tandoori chicken', 'India'], ['dim sum', 'China'], ['nasi goreng', 'Indonesia']]

/** One home each, and no animal that could live in another one on the list. */
export const HOMES = [['bee', 'Hive'], ['spider', 'Web'], ['rabbit', 'Burrow'], ['eagle', 'Nest'], ['horse', 'Stable'], ['dog', 'Kennel'], ['lion', 'Den'], ['beaver', 'Lodge'], ['pig', 'Sty'], ['chicken', 'Coop'], ['goldfish', 'Bowl'], ['badger', 'Sett'], ['snail', 'Shell'], ['otter', 'Holt'], ['hare', 'Form'], ['squirrel', 'Drey']]

export const AUTHORS = [['Pride and Prejudice', 'Austen'], ['Oliver Twist', 'Dickens'], ['A Christmas Carol', 'Dickens'], ['Frankenstein', 'Shelley'], ['Dracula', 'Stoker'], ['Don Quixote', 'Cervantes'], ['War and Peace', 'Tolstoy'], ['Les Misérables', 'Hugo'], ['The Divine Comedy', 'Dante'], ['Treasure Island', 'Stevenson'], ['Moby-Dick', 'Melville'], ['The Odyssey', 'Homer'], ['Robinson Crusoe', 'Defoe'], ['Faust', 'Goethe'], ['The Time Machine', 'Wells'], ['Jane Eyre', 'Brontë'], ['The Three Musketeers', 'Dumas'], ['Gulliver’s Travels', 'Swift'], ['Tom Sawyer', 'Twain'], ['The Jungle Book', 'Kipling'], ['The Little Mermaid', 'Andersen'], ['The Metamorphosis', 'Kafka']]

export const INVENTORS = [['invented dynamite', 'Nobel'], ['patented the telephone', 'Bell'], ['discovered penicillin', 'Fleming'], ['sent the first radio messages', 'Marconi'], ['printed books in Europe first', 'Gutenberg'], ['built the first battery', 'Volta'], ['made a raised alphabet to touch', 'Braille'], ['discovered radium', 'Curie'], ['explained gravity with an apple', 'Newton'], ['wrote that E = mc²', 'Einstein'], ['wrote about evolution', 'Darwin'], ['saw Jupiter’s moons first', 'Galileo'], ['heated milk to make it safe', 'Pasteur'], ['built better steam engines', 'Watt'], ['found X-rays', 'Röntgen'], ['made a code of dots and dashes', 'Morse'], ['shouted “Eureka!” in the bath', 'Archimedes'], ['ordered the elements in a table', 'Mendeleev']]

/** [the sentence, the right word, words that sound or look like it]. */
export const ALIKE = [['We swim in the …', 'sea', 'see', 'seat', 'seal'], ['The … shines by day', 'sun', 'son', 'soon', 'sum'], ['I can … you singing', 'hear', 'here', 'hair', 'heir'], ['They lost … keys', 'their', 'there', 'they’re', 'them'], ['A … has four legs', 'deer', 'dear', 'dare', 'door'], ['We sleep at …', 'night', 'knight', 'neat', 'nine'], ['Bread needs …', 'flour', 'flower', 'floor', 'flow'], ['The ship has a white …', 'sail', 'sale', 'sell', 'seal'], ['Please … your name', 'write', 'right', 'rite', 'wrote'], ['We … the race!', 'won', 'one', 'own', 'want'], ['The wind … all night', 'blew', 'blue', 'blow', 'blown'], ['A … of cake', 'piece', 'peace', 'peas', 'pies'], ['I … the answer', 'knew', 'new', 'now', 'gnu'], ['The … ate a carrot', 'hare', 'hair', 'hear', 'heir'], ['Walk … the door', 'through', 'threw', 'tough', 'though'], ['Seven days make a …', 'week', 'weak', 'wake', 'work'], ['He has … shoes', 'two', 'too', 'to', 'tow'], ['We … some apples', 'buy', 'by', 'bye', 'boy'], ['The … of the story', 'tale', 'tail', 'tell', 'tall'], ['Stop! Use the …', 'brake', 'break', 'brick', 'bake']]

/** A city and the river it stands on; no two rivers in one city. */
export const RIVERS = [['London', 'Thames'], ['Paris', 'Seine'], ['Rome', 'Tiber'], ['Cairo', 'Nile'], ['Vienna', 'Danube'], ['Budapest', 'Danube'], ['Florence', 'Arno'], ['Cologne', 'Rhine'], ['Prague', 'Vltava'], ['Warsaw', 'Vistula'], ['Kyiv', 'Dnipro'], ['Lisbon', 'Tagus'], ['Baghdad', 'Tigris'], ['Shanghai', 'Yangtze'], ['Dublin', 'Liffey'], ['Hamburg', 'Elbe'], ['Berlin', 'Spree'], ['Moscow', 'Moskva'], ['Seoul', 'Han'], ['Turin', 'Po'], ['Varanasi', 'Ganges'], ['Bordeaux', 'Garonne']]

/** [first half, its other half, three that make no word with it]. */
export const HALVES = [['rain', 'bow', 'cup', 'fish', 'ball'], ['butter', 'fly', 'bow', 'man', 'house'], ['foot', 'ball', 'fly', 'cake', 'flower'], ['sun', 'flower', 'fly', 'cake', 'ball'], ['snow', 'man', 'house', 'cup', 'fly'], ['tooth', 'brush', 'board', 'light', 'cup'], ['key', 'board', 'fly', 'cake', 'melon'], ['cup', 'cake', 'man', 'fly', 'ball'], ['light', 'house', 'cake', 'fly', 'bow'], ['sea', 'horse', 'cup', 'cake', 'brow'], ['pan', 'cake', 'fly', 'man', 'house'], ['dragon', 'fly', 'cake', 'ball', 'light'], ['moon', 'light', 'brush', 'fly', 'cup'], ['basket', 'ball', 'fly', 'cake', 'bow'], ['tea', 'pot', 'fly', 'man', 'brow'], ['straw', 'berry', 'ball', 'light', 'fish'], ['pine', 'apple', 'berry', 'ball', 'fly'], ['star', 'fish', 'cup', 'cake', 'brush'], ['earth', 'quake', 'cup', 'bow', 'house'], ['jelly', 'fish', 'light', 'fly', 'cup'], ['water', 'melon', 'apple', 'cake', 'bow'], ['eye', 'brow', 'cake', 'house', 'fish']]

/** [word, the letter nobody hears, three that are heard]. */
export const SILENT = [['knife', 'K', 'N', 'I', 'F'], ['lamb', 'B', 'L', 'A', 'M'], ['comb', 'B', 'C', 'O', 'M'], ['wrist', 'W', 'R', 'I', 'S'], ['gnome', 'G', 'N', 'O', 'M'], ['castle', 'T', 'C', 'S', 'L'], ['island', 'S', 'L', 'N', 'D'], ['walk', 'L', 'W', 'A', 'K'], ['autumn', 'N', 'T', 'U', 'M'], ['listen', 'T', 'L', 'I', 'S'], ['hour', 'H', 'O', 'U', 'R'], ['salmon', 'L', 'S', 'M', 'N'], ['doubt', 'B', 'D', 'U', 'T'], ['knot', 'K', 'N', 'O', 'T'], ['ghost', 'H', 'G', 'O', 'S'], ['receipt', 'P', 'R', 'C', 'T'], ['half', 'L', 'H', 'A', 'F'], ['whistle', 'T', 'W', 'S', 'L'], ['scissors', 'C', 'S', 'I', 'R'], ['rhyme', 'H', 'R', 'Y', 'M'], ['thumb', 'B', 'T', 'U', 'M'], ['sword', 'W', 'S', 'O', 'R'], ['answer', 'W', 'A', 'N', 'S'], ['cupboard', 'P', 'C', 'U', 'B']]

/** A part of the body and what it belongs to. */
export const BODY = [['elbow', 'Arm'], ['knee', 'Leg'], ['shin', 'Leg'], ['calf', 'Leg'], ['heel', 'Foot'], ['toe', 'Foot'], ['arch', 'Foot'], ['thumb', 'Hand'], ['palm', 'Hand'], ['knuckle', 'Hand'], ['iris', 'Eye'], ['pupil', 'Eye'], ['retina', 'Eye'], ['eardrum', 'Ear'], ['cochlea', 'Ear'], ['nostril', 'Nose'], ['tonsil', 'Mouth'], ['tongue', 'Mouth'], ['molar', 'Mouth'], ['aorta', 'Heart'], ['cerebellum', 'Brain']]

/** A mountain and its country; none that stands on a border with another one in the list. */
export const MOUNTAINS = [['Everest', 'Nepal'], ['Fuji', 'Japan'], ['Kilimanjaro', 'Tanzania'], ['Etna', 'Italy'], ['Vesuvius', 'Italy'], ['Olympus', 'Greece'], ['Ararat', 'Turkey'], ['Elbrus', 'Russia'], ['Denali', 'USA'], ['Aconcagua', 'Argentina'], ['Teide', 'Spain'], ['Ben Nevis', 'Scotland'], ['Hoverla', 'Ukraine'], ['Musala', 'Bulgaria'], ['Triglav', 'Slovenia'], ['Logan', 'Canada'], ['Kosciuszko', 'Australia'], ['Sinai', 'Egypt'], ['Toubkal', 'Morocco'], ['Zugspitze', 'Germany'], ['Snowdon', 'Wales'], ['Hekla', 'Iceland'], ['Cotopaxi', 'Ecuador'], ['Huascarán', 'Peru']]

/** [rest of the word, the beginning that turns it round, three that make no word]. */
export const BEGINNINGS = [['happy', 'un', 'in', 'dis', 'im'], ['possible', 'im', 'un', 'in', 'dis'], ['visible', 'in', 'un', 'im', 'dis'], ['regular', 'ir', 'un', 'in', 'dis'], ['legal', 'il', 'un', 'in', 'dis'], ['agree', 'dis', 'un', 'in', 'mis'], ['honest', 'dis', 'un', 'in', 'im'], ['correct', 'in', 'un', 'dis', 'im'], ['polite', 'im', 'un', 'in', 'dis'], ['lucky', 'un', 'in', 'dis', 'il'], ['patient', 'im', 'un', 'in', 'dis'], ['logical', 'il', 'un', 'in', 'dis'], ['fair', 'un', 'in', 'dis', 'im'], ['perfect', 'im', 'un', 'in', 'dis'], ['complete', 'in', 'un', 'dis', 'im'], ['responsible', 'ir', 'un', 'in', 'dis'], ['obey', 'dis', 'un', 'in', 'im'], ['kind', 'un', 'in', 'dis', 'im'], ['appear', 'dis', 'un', 'in', 'im'], ['mature', 'im', 'un', 'in', 'dis'], ['literate', 'il', 'un', 'in', 'dis'], ['safe', 'un', 'in', 'dis', 'im'], ['sense', 'non', 'un', 'dis', 'im'], ['like', 'dis', 'in', 'im', 'ir']]

/** A piece of music and who wrote it. */
export const COMPOSERS = [['The Four Seasons', 'Vivaldi'], ['Moonlight Sonata', 'Beethoven'], ['Für Elise', 'Beethoven'], ['The Magic Flute', 'Mozart'], ['Messiah', 'Handel'], ['Boléro', 'Ravel'], ['Clair de lune', 'Debussy'], ['Carmen', 'Bizet'], ['Aida', 'Verdi'], ['La traviata', 'Verdi'], ['Tosca', 'Puccini'], ['The Planets', 'Holst'], ['Peer Gynt', 'Grieg'], ['The Blue Danube', 'Strauss'], ['Ride of the Valkyries', 'Wagner'], ['The Barber of Seville', 'Rossini'], ['Rhapsody in Blue', 'Gershwin'], ['Brandenburg Concertos', 'Bach'], ['The Minute Waltz', 'Chopin'], ['The New World Symphony', 'Dvořák'], ['Peter and the Wolf', 'Prokofiev'], ['The Firebird', 'Stravinsky'], ['The Surprise Symphony', 'Haydn']]

/** [two words, the short form, three that are spelt wrong or mean something else]. */
export const SHORT = [['do not', "don't", "do'nt", 'dont', "din't"], ['it is', "it's", 'its', "its'", "i'ts"], ['they are', "they're", 'their', 'there', "theyr'e"], ['you are', "you're", 'your', "your'e", 'yore'], ['will not', "won't", "willn't", "wo'nt", 'wont'], ['we are', "we're", 'were', "wer'e", 'where'], ['cannot', "can't", "ca'nt", 'cant', "cann't"], ['I am', "I'm", "Im'", 'Im', "I'am"], ['who is', "who's", 'whose', "whos'", 'whos'], ['she will', "she'll", 'shell', "shel'l", "she'l"], ['I have', "I've", "Iv'e", 'Ive', "I'have"], ['is not', "isn't", "is'nt", 'isnt', "in't"], ['let us', "let's", 'lets', "lets'", "le'ts"], ['we will', "we'll", 'well', "wel'l", 'weal'], ['did not', "didn't", "did'nt", 'didnt', "don't"], ['should not', "shouldn't", "should'nt", 'shouldnt', "shan't"], ['that is', "that's", 'thats', "thats'", "tha'ts"], ['he would', "he'd", 'heed', "hed'", 'hed'], ['I would', "I'd", 'Id', "Id'", "I'ld"], ['were not', "weren't", "were'nt", "wasn't", 'werent'], ['there is', "there's", 'theirs', 'theres', "theres'"], ['has not', "hasn't", "has'nt", 'hasnt', "haven't"]]

/** A piece of kit and the one sport here that needs it. */
export const KIT = [['a puck', 'Hockey'], ['a shuttlecock', 'Badminton'], ['a wicket', 'Cricket'], ['a cue', 'Snooker'], ['an épée', 'Fencing'], ['a saddle', 'Riding'], ['a putter', 'Golf'], ['an oar', 'Rowing'], ['a pommel horse', 'Gymnastics'], ['a pitcher’s mitt', 'Baseball'], ['a black belt', 'Judo'], ['a quiver', 'Archery'], ['crampons', 'Climbing'], ['ten pins', 'Bowling'], ['a scrum', 'Rugby'], ['a broom and stones', 'Curling'], ['a spinnaker', 'Sailing'], ['a slam dunk', 'Basketball'], ['a javelin', 'Athletics'], ['a boxing ring', 'Boxing'], ['a service line', 'Tennis']]

/** What the British say, and what Americans say. */
export const POND = [['lift', 'elevator'], ['flat', 'apartment'], ['biscuit', 'cookie'], ['lorry', 'truck'], ['holiday', 'vacation'], ['autumn', 'fall'], ['petrol', 'gas'], ['pavement', 'sidewalk'], ['trousers', 'pants'], ['queue', 'line'], ['rubbish', 'trash'], ['torch', 'flashlight'], ['nappy', 'diaper'], ['crisps', 'chips'], ['sweets', 'candy'], ['tap', 'faucet'], ['car boot', 'trunk'], ['car bonnet', 'hood'], ['jumper', 'sweater'], ['football', 'soccer'], ['cooker', 'stove'], ['postcode', 'zip code'], ['aubergine', 'eggplant'], ['ladybird', 'ladybug']]

/** A country and what its people are called. */
export const NATIONS = [['Denmark', 'Danish'], ['the Netherlands', 'Dutch'], ['Switzerland', 'Swiss'], ['Poland', 'Polish'], ['Wales', 'Welsh'], ['France', 'French'], ['Greece', 'Greek'], ['Finland', 'Finnish'], ['Turkey', 'Turkish'], ['Spain', 'Spanish'], ['Portugal', 'Portuguese'], ['Norway', 'Norwegian'], ['Iceland', 'Icelandic'], ['Thailand', 'Thai'], ['Peru', 'Peruvian'], ['Ireland', 'Irish'], ['Sweden', 'Swedish'], ['Iraq', 'Iraqi'], ['Cyprus', 'Cypriot'], ['Malta', 'Maltese'], ['Ukraine', 'Ukrainian'], ['Japan', 'Japanese'], ['Argentina', 'Argentine'], ['the Philippines', 'Filipino']]

/** What somebody in the old Greek stories is the god or goddess of. */
export const GODS = [['the sea', 'Poseidon'], ['thunder', 'Zeus'], ['war', 'Ares'], ['love', 'Aphrodite'], ['wisdom', 'Athena'], ['music', 'Apollo'], ['the hunt', 'Artemis'], ['wine', 'Dionysus'], ['messages', 'Hermes'], ['the forge', 'Hephaestus'], ['the underworld', 'Hades'], ['the harvest', 'Demeter'], ['marriage', 'Hera'], ['victory', 'Nike'], ['sleep', 'Hypnos'], ['the rainbow', 'Iris'], ['the hearth', 'Hestia']]

/** A fear, and what is feared. */
export const FEARS = [['Arachnophobia', 'spiders'], ['Acrophobia', 'heights'], ['Cynophobia', 'dogs'], ['Ailurophobia', 'cats'], ['Aquaphobia', 'water'], ['Pyrophobia', 'fire'], ['Ornithophobia', 'birds'], ['Ophidiophobia', 'snakes'], ['Astraphobia', 'thunder'], ['Haemophobia', 'blood'], ['Trypanophobia', 'needles'], ['Coulrophobia', 'clowns'], ['Mysophobia', 'germs'], ['Equinophobia', 'horses'], ['Aerophobia', 'flying'], ['Nyctophobia', 'the dark'], ['Apiphobia', 'bees'], ['Bibliophobia', 'books'], ['Musophobia', 'mice'], ['Ichthyophobia', 'fish'], ['Ranidaphobia', 'frogs'], ['Gephyrophobia', 'bridges'], ['Pediophobia', 'dolls'], ['Arithmophobia', 'numbers']]

/** A thing, and what it is made from. */
export const MADE = [['raisins', 'grapes'], ['prunes', 'plums'], ['chips', 'potatoes'], ['tofu', 'soya beans'], ['cider', 'apples'], ['popcorn', 'maize'], ['hummus', 'chickpeas'], ['glass', 'sand'], ['linen', 'flax'], ['marzipan', 'almonds'], ['chocolate', 'cocoa'], ['sake', 'rice'], ['butter', 'milk'], ['ketchup', 'tomatoes'], ['gherkins', 'cucumbers'], ['sauerkraut', 'cabbage'], ['porridge', 'oats'], ['an omelette', 'eggs'], ['guacamole', 'avocados'], ['paper', 'wood'], ['bricks', 'clay'], ['steel', 'iron'], ['pasta', 'wheat'], ['tahini', 'sesame']]

/** An island, and the country it belongs to. */
export const ISLANDS = [['Sicily', 'Italy'], ['Crete', 'Greece'], ['Corsica', 'France'], ['Majorca', 'Spain'], ['Honshu', 'Japan'], ['Bali', 'Indonesia'], ['Tasmania', 'Australia'], ['Zanzibar', 'Tanzania'], ['Skye', 'Scotland'], ['Anglesey', 'Wales'], ['Gotland', 'Sweden'], ['Funen', 'Denmark'], ['Baffin Island', 'Canada'], ['Phuket', 'Thailand'], ['Madeira', 'Portugal'], ['Svalbard', 'Norway'], ['Easter Island', 'Chile'], ['Saaremaa', 'Estonia'], ['Krk', 'Croatia'], ['Penang', 'Malaysia'], ['Oahu', 'the USA'], ['Hainan', 'China'], ['the Galápagos', 'Ecuador'], ['Cozumel', 'Mexico']]

/** Two degrees of a word, the third one, and three that are wrong. */
export const DEGREES = [['good, better', 'best', 'goodest', 'bettest', 'most good'], ['bad, worse', 'worst', 'baddest', 'worsest', 'most bad'], ['far, further', 'furthest', 'farrest', 'furtherst', 'most far'], ['little, less', 'least', 'lessest', 'littlest', 'lest'], ['many, more', 'most', 'manyest', 'morest', 'much'], ['happy, …, happiest', 'happier', 'happyer', 'more happy', 'happyier'], ['big, …, biggest', 'bigger', 'biger', 'more big', 'biggier'], ['thin, …, thinnest', 'thinner', 'thiner', 'more thin', 'thinnier'], ['dry, …, driest', 'drier', 'dryier', 'more dry', 'drer'], ['hot, hotter', 'hottest', 'hotest', 'most hot', 'hottiest'], ['nice, nicer', 'nicest', 'niceest', 'most nice', 'nicerest'], ['busy, busier', 'busiest', 'busyest', 'most busy', 'busierst'], ['wet, …, wettest', 'wetter', 'weter', 'more wet', 'wettier'], ['large, …, largest', 'larger', 'largeer', 'more large', 'largier'], ['easy, easier', 'easiest', 'easyest', 'most easy', 'easierest'], ['late, …, latest', 'later', 'lateer', 'more late', 'latter'], ['sad, sadder', 'saddest', 'sadest', 'most sad', 'saddiest'], ['funny, …, funniest', 'funnier', 'funnyer', 'more funny', 'funier']]

/** A learned word, and the animal it is about. */
export const LIKE = [['Feline', 'cat'], ['Canine', 'dog'], ['Bovine', 'cow'], ['Equine', 'horse'], ['Ursine', 'bear'], ['Lupine', 'wolf'], ['Vulpine', 'fox'], ['Aquiline', 'eagle'], ['Porcine', 'pig'], ['Leonine', 'lion'], ['Ovine', 'sheep'], ['Simian', 'ape'], ['Avian', 'bird'], ['Piscine', 'fish'], ['Serpentine', 'snake'], ['Murine', 'mouse'], ['Corvine', 'crow'], ['Apian', 'bee'], ['Cervine', 'deer'], ['Caprine', 'goat'], ['Leporine', 'hare']]

/** Who did what in old stories. */
export const FOLK = [['lost a glass slipper', 'Cinderella'], ['climbed a beanstalk', 'Jack'], ['let down her hair', 'Rapunzel'], ['had a growing nose', 'Pinocchio'], ['never grew up', 'Peter Pan'], ['rubbed a magic lamp', 'Aladdin'], ['met forty thieves', 'Ali Baba'], ['ate the bears’ porridge', 'Goldilocks'], ['bit a poisoned apple', 'Snow White'], ['made seven voyages', 'Sinbad'], ['robbed the rich', 'Robin Hood'], ['pulled a sword from a stone', 'Arthur'], ['chased a white whale', 'Ahab'], ['fought windmills', 'Quixote'], ['lived on a lonely island', 'Crusoe'], ['followed a white rabbit', 'Alice'], ['lived in 221B Baker Street', 'Holmes'], ['was raised by wolves', 'Mowgli'], ['disliked Christmas', 'Scrooge'], ['drank a potion to be Hyde', 'Jekyll'], ['loved Juliet', 'Romeo'], ['went round the world in 80 days', 'Fogg']]

/** A city, and its time in winter when it is noon in London. */
export const CLOCKS = [['New York', '7 am'], ['Los Angeles', '4 am'], ['Chicago', '6 am'], ['Denver', '5 am'], ['Honolulu', '2 am'], ['Anchorage', '3 am'], ['Rio', '9 am'], ['Paris', '1 pm'], ['Rome', '1 pm'], ['Athens', '2 pm'], ['Cairo', '2 pm'], ['Nairobi', '3 pm'], ['Moscow', '3 pm'], ['Dubai', '4 pm'], ['Karachi', '5 pm'], ['Delhi', '5:30 pm'], ['Dhaka', '6 pm'], ['Bangkok', '7 pm'], ['Beijing', '8 pm'], ['Singapore', '8 pm'], ['Tokyo', '9 pm'], ['Sydney', '11 pm']]

/** A country and the language most people speak there. */
export const SPOKEN = [['Brazil', 'Portuguese'], ['Austria', 'German'], ['Egypt', 'Arabic'], ['Mexico', 'Spanish'], ['Iran', 'Persian'], ['Israel', 'Hebrew'], ['Australia', 'English'], ['Cyprus', 'Greek'], ['Ethiopia', 'Amharic'], ['Argentina', 'Spanish'], ['Angola', 'Portuguese'], ['Bangladesh', 'Bengali'], ['Iceland', 'Icelandic'], ['Japan', 'Japanese'], ['Hungary', 'Hungarian'], ['Vietnam', 'Vietnamese'], ['Turkey', 'Turkish'], ['Poland', 'Polish'], ['Romania', 'Romanian'], ['Czechia', 'Czech'], ['Finland', 'Finnish'], ['Nepal', 'Nepali'], ['Thailand', 'Thai'], ['Morocco', 'Arabic'], ['Jamaica', 'English'], ['Monaco', 'French']]

/** Faces, edges and corners of solid shapes; the wrong ones are the other counts of the same shape or near them. */
export const SOLIDS = [['Faces of a cube?', '6', '8', '12', '4'], ['Edges of a cube?', '12', '8', '6', '10'], ['Corners of a cube?', '8', '6', '12', '4'], ['Faces: square pyramid?', '5', '4', '8', '6'], ['Edges: square pyramid?', '8', '5', '10', '6'], ['Corners: square pyramid?', '5', '4', '8', '6'], ['Faces: triangular prism?', '5', '3', '6', '9'], ['Edges: triangular prism?', '9', '6', '5', '12'], ['Corners: triangular prism?', '6', '3', '5', '9'], ['Faces of a tetrahedron?', '4', '3', '6', '5'], ['Edges of a tetrahedron?', '6', '4', '8', '3'], ['Faces of an octahedron?', '8', '6', '12', '10'], ['Edges of an octahedron?', '12', '8', '6', '16'], ['Corners of an octahedron?', '6', '8', '12', '5'], ['Faces: hexagonal prism?', '8', '6', '7', '12'], ['Corners: hexagonal prism?', '12', '6', '8', '18'], ['Edges: hexagonal prism?', '18', '12', '8', '6'], ['Faces of a dodecahedron?', '12', '10', '20', '8'], ['Pips on a die?', '21', '18', '24', '20']]

/** A lake, and the country it lies in. */
export const LAKES = [['Lake Como', 'Italy'], ['Lake Garda', 'Italy'], ['Loch Ness', 'Scotland'], ['Windermere', 'England'], ['Lake Baikal', 'Russia'], ['Lake Balaton', 'Hungary'], ['Lake Bled', 'Slovenia'], ['Lake Inari', 'Finland'], ['Lake Vänern', 'Sweden'], ['Lake Nakuru', 'Kenya'], ['Lake Annecy', 'France'], ['Lake Tana', 'Ethiopia'], ['Lake Nasser', 'Egypt'], ['Lake Toba', 'Indonesia'], ['Lake Biwa', 'Japan'], ['Lake Van', 'Turkey'], ['Inle Lake', 'Myanmar'], ['Lake Atitlán', 'Guatemala'], ['Lake Volta', 'Ghana'], ['Lake Eyre', 'Australia'], ['Lake Winnipeg', 'Canada'], ['Lake Tahoe', 'the USA'], ['Mývatn', 'Iceland'], ['Chiemsee', 'Germany'], ['Qinghai Lake', 'China'], ['Lake Hallstatt', 'Austria']]

/** A breed of dog, and the country it comes from. */
export const DOGS = [['Dachshund', 'Germany'], ['Rottweiler', 'Germany'], ['Boxer', 'Germany'], ['Chihuahua', 'Mexico'], ['Akita', 'Japan'], ['Shiba', 'Japan'], ['Shar Pei', 'China'], ['Corgi', 'Wales'], ['Samoyed', 'Russia'], ['Borzoi', 'Russia'], ['Dalmatian', 'Croatia'], ['Komondor', 'Hungary'], ['Vizsla', 'Hungary'], ['Briard', 'France'], ['Beagle', 'England'], ['Bulldog', 'England'], ['Westie', 'Scotland'], ['Kerry Blue', 'Ireland'], ['Basenji', 'Congo'], ['Lhasa Apso', 'Tibet'], ['Malinois', 'Belgium'], ['Schipperke', 'Belgium'], ['Keeshond', 'Holland'], ['Cane Corso', 'Italy'], ['Elkhound', 'Norway'], ['Kangal', 'Turkey'], ['Kelpie', 'Australia'], ['Newfoundland', 'Canada'], ['Jindo', 'Korea']]

/** A record, and the animal that holds it. */
export const BESTS = [['Fastest on land', 'cheetah'], ['Tallest of all', 'giraffe'], ['Biggest ever', 'blue whale'], ['Heaviest on land', 'elephant'], ['Biggest bird', 'ostrich'], ['Fastest in a dive', 'falcon'], ['Slowest mammal', 'sloth'], ['Biggest cat', 'tiger'], ['Biggest ape', 'gorilla'], ['Biggest rodent', 'capybara'], ['Biggest deer', 'moose'], ['Longest snake', 'python'], ['Mammal with real wings', 'bat'], ['Mammal that lays eggs', 'platypus'], ['Widest wings', 'albatross'], ['Biggest reptile', 'crocodile'], ['Loudest insect', 'cicada'], ['Has three hearts', 'octopus'], ['Biggest eyes', 'squid'], ['Best at building dams', 'beaver'], ['Biggest bear', 'polar bear'], ['Biggest penguin', 'emperor']]

/** A number in another language. */
export const COUNTS = [['French: deux', '2'], ['French: trois', '3'], ['French: quatre', '4'], ['French: cinq', '5'], ['French: sept', '7'], ['French: huit', '8'], ['French: neuf', '9'], ['French: dix', '10'], ['Spanish: uno', '1'], ['Spanish: dos', '2'], ['Spanish: cuatro', '4'], ['Spanish: cinco', '5'], ['Spanish: siete', '7'], ['Spanish: ocho', '8'], ['Spanish: nueve', '9'], ['Spanish: diez', '10'], ['German: eins', '1'], ['German: zwei', '2'], ['German: drei', '3'], ['German: vier', '4'], ['German: fünf', '5'], ['German: sechs', '6'], ['German: sieben', '7'], ['German: acht', '8'], ['German: neun', '9'], ['German: zehn', '10'], ['Italian: due', '2'], ['Italian: tre', '3'], ['Italian: quattro', '4'], ['Italian: cinque', '5'], ['Italian: sei', '6'], ['Italian: sette', '7'], ['Italian: otto', '8'], ['Italian: nove', '9'], ['Italian: dieci', '10'], ['Japanese: ichi', '1'], ['Japanese: ni', '2'], ['Japanese: san', '3'], ['Japanese: roku', '6'], ['Japanese: hachi', '8']]

/** Words that can only be one kind of word. */
export const KINDS = [['kitchen', 'noun'], ['happiness', 'noun'], ['elephant', 'noun'], ['freedom', 'noun'], ['teacher', 'noun'], ['mountain', 'noun'], ['friendship', 'noun'], ['arrive', 'verb'], ['forget', 'verb'], ['believe', 'verb'], ['decide', 'verb'], ['explain', 'verb'], ['belong', 'verb'], ['become', 'verb'], ['happy', 'adjective'], ['huge', 'adjective'], ['lazy', 'adjective'], ['beautiful', 'adjective'], ['hungry', 'adjective'], ['angry', 'adjective'], ['delicious', 'adjective'], ['quickly', 'adverb'], ['always', 'adverb'], ['never', 'adverb'], ['carefully', 'adverb'], ['soon', 'adverb'], ['often', 'adverb'], ['slowly', 'adverb']]

/** A job about the house, and the tool for it. */
export const TOOLS = [['Cuts wood', 'saw'], ['Drives in nails', 'hammer'], ['Turns bolts', 'spanner'], ['Digs the garden', 'spade'], ['Sweeps the floor', 'broom'], ['Cuts paper', 'scissors'], ['Sews on buttons', 'needle'], ['Shows the north', 'compass'], ['Shows faraway stars', 'telescope'], ['Shows tiny things', 'microscope'], ['Drains the pasta', 'colander'], ['Beats the eggs', 'whisk'], ['Smooths a shirt', 'iron'], ['Gathers leaves', 'rake'], ['Opens wine', 'corkscrew'], ['Shaves wood smooth', 'plane'], ['Serves the soup', 'ladle'], ['Weighs the flour', 'scales'], ['Carts the bricks', 'barrow'], ['Lifts a car', 'jack'], ['Puts air in a tyre', 'pump']]

/** Plain words by length, to be read backwards or without their vowels. */
export const PLAIN = ['tiger horse bread chair apple house river lemon piano sheep', 'garden rabbit window bottle candle monkey orange pencil spider yellow', 'blanket chicken kitchen dolphin picture rainbow teacher balloon husband lantern'].map(s => s.split(' '))

/** A gem, and its colour. */
export const GEMS = [['Ruby', 'red'], ['Emerald', 'green'], ['Sapphire', 'blue'], ['Amethyst', 'purple'], ['Citrine', 'yellow'], ['Amber', 'orange'], ['Onyx', 'black'], ['Pearl', 'white'], ['Jade', 'green'], ['Garnet', 'red'], ['Peridot', 'green'], ['Rose quartz', 'pink'], ['Lapis lazuli', 'blue'], ['Aquamarine', 'blue'], ['Obsidian', 'black'], ['Moonstone', 'white'], ['Malachite', 'green'], ['Jet', 'black']]

/** Things that always come in twos. */
export const FAMOUS = [['Salt', 'pepper'], ['Fish', 'chips'], ['Bread', 'butter'], ['Thunder', 'lightning'], ['Knife', 'fork'], ['Romeo', 'Juliet'], ['Adam', 'Eve'], ['Hansel', 'Gretel'], ['Needle', 'thread'], ['Lock', 'key'], ['Bow', 'arrow'], ['Hammer', 'nail'], ['Cup', 'saucer'], ['Socks', 'shoes'], ['Sun', 'moon'], ['Bucket', 'spade'], ['Bacon', 'eggs'], ['Horse', 'cart'], ['Pen', 'paper'], ['Bat', 'ball'], ['Cat', 'mouse'], ['Antony', 'Cleopatra'], ['Beauty', 'the Beast']]

/** An animal, and the class it belongs to. */
export const CLASSES = [['penguin', 'bird'], ['ostrich', 'bird'], ['parrot', 'bird'], ['owl', 'bird'], ['flamingo', 'bird'], ['whale', 'mammal'], ['bat', 'mammal'], ['dolphin', 'mammal'], ['hedgehog', 'mammal'], ['kangaroo', 'mammal'], ['tortoise', 'reptile'], ['gecko', 'reptile'], ['crocodile', 'reptile'], ['cobra', 'reptile'], ['iguana', 'reptile'], ['frog', 'amphibian'], ['newt', 'amphibian'], ['toad', 'amphibian'], ['salamander', 'amphibian'], ['ladybird', 'insect'], ['ant', 'insect'], ['cricket', 'insect'], ['wasp', 'insect'], ['dragonfly', 'insect'], ['seahorse', 'fish'], ['shark', 'fish'], ['eel', 'fish'], ['tuna', 'fish'], ['ray', 'fish']]

/** A dance, and the country it comes from. */
export const DANCES = [['Tango', 'Argentina'], ['Flamenco', 'Spain'], ['Waltz', 'Austria'], ['Samba', 'Brazil'], ['Polka', 'Czechia'], ['Hula', 'Hawaii'], ['Salsa', 'Cuba'], ['Highland fling', 'Scotland'], ['Sirtaki', 'Greece'], ['Can-can', 'France'], ['Tarantella', 'Italy'], ['Bhangra', 'India'], ['Csárdás', 'Hungary'], ['Hopak', 'Ukraine'], ['Jig', 'Ireland'], ['Morris dance', 'England'], ['Kabuki', 'Japan'], ['Mazurka', 'Poland']]

/** A science, and what it is about. */
export const OLOGIES = [['Geology', 'rocks'], ['Botany', 'plants'], ['Astronomy', 'stars'], ['Cardiology', 'the heart'], ['Dermatology', 'the skin'], ['Entomology', 'insects'], ['Ornithology', 'birds'], ['Meteorology', 'weather'], ['Seismology', 'quakes'], ['Volcanology', 'volcanoes'], ['Neurology', 'nerves'], ['Mycology', 'fungi'], ['Etymology', 'words'], ['Ichthyology', 'fish'], ['Ophthalmology', 'the eyes'], ['Hydrology', 'water'], ['Oenology', 'wine'], ['Cetology', 'whales'], ['Horology', 'clocks'], ['Criminology', 'crime'], ['Herpetology', 'reptiles']]

/** A big city that is not the capital, and its country. */
export const CITIES = [['Sydney', 'Australia'], ['Milan', 'Italy'], ['Barcelona', 'Spain'], ['Istanbul', 'Turkey'], ['Munich', 'Germany'], ['Lyon', 'France'], ['Kraków', 'Poland'], ['Shanghai', 'China'], ['Mumbai', 'India'], ['Osaka', 'Japan'], ['Casablanca', 'Morocco'], ['Toronto', 'Canada'], ['Chicago', 'the USA'], ['São Paulo', 'Brazil'], ['Porto', 'Portugal'], ['Antwerp', 'Belgium'], ['Gothenburg', 'Sweden'], ['Bergen', 'Norway'], ['Karachi', 'Pakistan'], ['Lagos', 'Nigeria'], ['Alexandria', 'Egypt'], ['Cancún', 'Mexico'], ['Medellín', 'Colombia'], ['Salzburg', 'Austria'], ['Thessaloniki', 'Greece'], ['Da Nang', 'Vietnam'], ['Busan', 'Korea']]

/** Things that always come in the same number. */
export const NUMBERS = [['Legs of a spider', 8], ['Legs of a bee', 6], ['Strings of a violin', 4], ['Strings of a guitar', 6], ['Players in a football team', 11], ['Players in a basketball team', 5], ['Days in a leap year', 366], ['Minutes in an hour', 60], ['Hours in a day', 24], ['Hours in two days', 48],
  ['Letters from A to Z', 26], ['Cards in a full pack', 52], ['Squares on a chessboard', 64], ['Keys on a piano', 88], ['Planets around the Sun', 8], ['Colours of the rainbow', 7], ['Olympic rings', 5], ['Teeth of a grown-up', 32], ['Bones of a grown-up', 206], ['Months with 31 days', 7],
  ['Signs of the zodiac', 12], ['Holes of a golf course', 18], ['Bowling pins', 10], ['Pips on a die', 21], ['Arms of an octopus', 8], ['Stars on the US flag', 50], ['Stripes on the US flag', 13], ['Degrees in a circle', 360], ['Sides of a stop sign', 8], ['Chambers of the heart', 4], ['Faces of a cube', 6], ['Edges of a cube', 12], ['Cents in a dollar', 100], ['Weeks in a year', 52]]

/** How many? The wrong ones are the nearest numbers of other things. */
export function howManyQuestion(random = Math.random) {
  const [q, n] = NUMBERS[Math.floor(random() * NUMBERS.length)], near = [...new Set(NUMBERS.map(p => p[1]))].filter(m => m !== n).sort((a, b) => Math.abs(Math.log(a / n)) - Math.abs(Math.log(b / n))).slice(0, 5)
  return { text: `${q}?`, ...four(`${n}`, near.map(String), random) }
}

/** A gap, the little word that goes in it, and three that never do. */
export const LITTLE = [['good … maths', 'at', 'of', 'on', 'to'], ['afraid … spiders', 'of', 'from', 'at', 'on'], ['depend … you', 'on', 'of', 'from', 'at'], ['listen … music', 'to', 'at', 'of', 'on'], ['interested … art', 'in', 'at', 'of', 'to'], ['proud … you', 'of', 'on', 'at', 'from'], ['belong … me', 'to', 'of', 'at', 'on'], ['laugh … a joke', 'at', 'of', 'to', 'on'],
  ['full … water', 'of', 'from', 'at', 'on'], ['famous … its cheese', 'for', 'at', 'of', 'to'], ['agree … you', 'with', 'of', 'at', 'from'], ['born … May', 'in', 'on', 'at', 'to'], ['born … a Monday', 'on', 'in', 'at', 'of'], ['wake up … seven', 'at', 'in', 'on', 'of'], ['filled … sand', 'with', 'from', 'of', 'at'], ['similar … mine', 'to', 'of', 'on', 'at'],
  ['capable … winning', 'of', 'to', 'at', 'on'], ['escape … prison', 'from', 'of', 'at', 'on'], ['concentrate … work', 'on', 'of', 'to', 'for'], ['believe … magic', 'in', 'at', 'to', 'from'], ['jealous … him', 'of', 'at', 'to', 'on'], ['thank you … coming', 'for', 'at', 'to', 'of'], ['allergic … nuts', 'to', 'of', 'at', 'on'], ['addicted … chess', 'to', 'of', 'at', 'on'],
  ['happy … the result', 'with', 'from', 'of', 'in'], ['insist … paying', 'on', 'of', 'at', 'for'], ['married … a chef', 'to', 'of', 'at', 'on'], ['tired … waiting', 'of', 'at', 'on', 'to'], ['take care … the cat', 'of', 'at', 'to', 'on'], ['wait … your turn', 'for', 'at', 'to', 'of']]

/** A word, and the animal that hides in it. */
export const HIDING = [['scatter', 'cat'], ['pigment', 'pig'], ['grape', 'ape'], ['crowded', 'crow'], ['bowling', 'owl'], ['beard', 'bear'], ['pleasant', 'ant'], ['beetroot', 'bee'], ['goatee', 'goat'], ['foxglove', 'fox'], ['hence', 'hen'], ['combat', 'bat'], ['million', 'lion'], ['camellia', 'camel'],
  ['dogma', 'dog'], ['pirate', 'rat'], ['jewel', 'ewe'], ['sealing', 'seal'], ['molecule', 'mole'], ['steel', 'eel'], ['toadstool', 'toad'], ['shared', 'hare'], ['program', 'ram'], ['cowboy', 'cow'], ['swanky', 'swan'], ['mothball', 'moth'], ['emulate', 'emu'], ['boxer', 'ox']]

/** Which animal hides in it; the other three are nowhere in the word. */
export function hidingQuestion(random = Math.random) {
  const [w, a] = HIDING[Math.floor(random() * HIDING.length)]
  return { text: `Who hides in “${w}”?`, ...four(a, HIDING.map(h => h[1]).filter(x => !w.includes(x)), random) }
}

/** A language, and how it says thank you. */
export const THANKS = [['Gracias', 'Spanish'], ['Merci', 'French'], ['Danke', 'German'], ['Grazie', 'Italian'], ['Obrigado', 'Portuguese'], ['Arigatō', 'Japanese'], ['Spasibo', 'Russian'], ['Xièxie', 'Chinese'], ['Gamsahamnida', 'Korean'], ['Efcharistó', 'Greek'], ['Tack', 'Swedish'], ['Kiitos', 'Finnish'], ['Dziękuję', 'Polish'], ['Děkuji', 'Czech'], ['Köszönöm', 'Hungarian'],
  ['Teşekkürler', 'Turkish'], ['Shukran', 'Arabic'], ['Toda', 'Hebrew'], ['Dhanyavaad', 'Hindi'], ['Asante', 'Swahili'], ['Mahalo', 'Hawaiian'], ['Diolch', 'Welsh'], ['Dank je wel', 'Dutch'], ['Terima kasih', 'Indonesian'], ['Cảm ơn', 'Vietnamese'], ['Mulțumesc', 'Romanian'], ['Hvala', 'Croatian'], ['Dyakuyu', 'Ukrainian'], ['Takk', 'Norwegian']]

/** A place under its old name, and what it is called now. */
export const OLD_NAMES = [['Constantinople', 'Istanbul'], ['Siam', 'Thailand'], ['Persia', 'Iran'], ['Ceylon', 'Sri Lanka'], ['Burma', 'Myanmar'], ['Bombay', 'Mumbai'], ['Rangoon', 'Yangon'], ['New Amsterdam', 'New York'], ['Edo', 'Tokyo'], ['Peking', 'Beijing'], ['Madras', 'Chennai'], ['Calcutta', 'Kolkata'], ['Rhodesia', 'Zimbabwe'], ['Zaire', 'DR Congo'], ['Abyssinia', 'Ethiopia'],
  ['Formosa', 'Taiwan'], ['Gold Coast', 'Ghana'], ['Christiania', 'Oslo'], ['Batavia', 'Jakarta'], ['Dahomey', 'Benin'], ['Lutetia', 'Paris'], ['Londinium', 'London'], ['Bechuanaland', 'Botswana'], ['Mesopotamia', 'Iraq'], ['Swaziland', 'Eswatini'], ['Danzig', 'Gdańsk'], ['Pressburg', 'Bratislava'], ['Smyrna', 'İzmir'], ['Caledonia', 'Scotland'], ['Gaul', 'France'], ['Cathay', 'China']]

/** Families of words; none fits in two of them. */
export const FAMILIES = [['apple', 'pear', 'grape', 'peach', 'plum', 'cherry'], ['carrot', 'onion', 'potato', 'leek', 'spinach', 'celery'], ['dog', 'horse', 'lion', 'goat', 'rabbit', 'camel'], ['red', 'blue', 'green', 'yellow', 'purple', 'black'], ['hammer', 'saw', 'pliers', 'spanner', 'drill', 'chisel'], ['piano', 'violin', 'flute', 'guitar', 'trumpet', 'harp'],
  ['shirt', 'sock', 'scarf', 'jacket', 'skirt', 'glove'], ['tennis', 'judo', 'rowing', 'hockey', 'golf', 'boxing'], ['milk', 'coffee', 'lemonade', 'tea', 'juice', 'water'], ['table', 'chair', 'sofa', 'shelf', 'wardrobe', 'stool'], ['car', 'bus', 'tram', 'lorry', 'taxi', 'bicycle'], ['nose', 'elbow', 'knee', 'ear', 'shoulder', 'thumb'], ['rain', 'snow', 'fog', 'hail', 'thunder', 'wind'], ['baker', 'doctor', 'teacher', 'plumber', 'lawyer', 'farmer'], ['oak', 'birch', 'willow', 'maple', 'beech', 'fir'], ['tulip', 'daisy', 'poppy', 'lily', 'daffodil', 'orchid']]

/** Three words of one family and one that is not. */
export function oddWordQuestion(random = Math.random) {
  const [home, away] = shuffle([...FAMILIES], random), [x] = shuffle([...away], random)
  return { text: 'Which one does not belong?', ...four(x, home, random) }
}

/** Two halves, and the word that fits behind the first and before the second. */
export const BRIDGES = [['rain … tie', 'bow'], ['foot … room', 'ball'], ['sun … pot', 'flower'], ['news … clip', 'paper'], ['snow … kind', 'man'], ['book … hole', 'worm'], ['fire … shop', 'work'], ['butter … wheel', 'fly'], ['hand … pipe', 'bag'], ['sea … shoe', 'horse'], ['moon … house', 'light'], ['tea … hole', 'pot'], ['out … bell', 'door'], ['birth … dream', 'day'], ['back … stick', 'yard'], ['finger … polish', 'nail'], ['apple … chart', 'pie'], ['gold … bowl', 'fish'], ['arm … lift', 'chair'], ['ear … road', 'ring'], ['cross … side', 'road'], ['black … game', 'board'], ['neck … up', 'line'], ['drum … insect', 'stick'], ['water … out', 'fall']]

/** A feast, and the country that is famous for it. */
export const FEASTS = [['Diwali', 'India'], ['Oktoberfest', 'Germany'], ['Day of the Dead', 'Mexico'], ['Hogmanay', 'Scotland'], ['Saint Patrick’s Day', 'Ireland'], ['Bastille Day', 'France'], ['Songkran', 'Thailand'], ['Carnival of Rio', 'Brazil'], ['Palio of Siena', 'Italy'], ['La Tomatina', 'Spain'], ['Naadam', 'Mongolia'], ['Hanami', 'Japan'], ['Chuseok', 'Korea'], ['Inti Raymi', 'Peru'], ['Nowruz', 'Iran'], ['Australia Day', 'Australia'], ['Saint Lucia’s Day', 'Sweden'], ['Fourth of July', 'the USA'], ['Dragon Boat Festival', 'China'], ['Eisteddfod', 'Wales'], ['Canada Day', 'Canada']]

/** A verb, its noun, and three nouns that do not exist. */
export const NOUNS = [['decide', 'decision', 'decidement', 'decidation', 'decisance'], ['arrive', 'arrival', 'arrivement', 'arrivation', 'arrivance'], ['grow', 'growth', 'growance', 'growment', 'growal'], ['choose', 'choice', 'choosal', 'choosement', 'choosance'], ['lose', 'loss', 'losal', 'losement', 'lossure'], ['behave', 'behaviour', 'behavement', 'behaval', 'behavance'], ['marry', 'marriage', 'marriment', 'marrial', 'marriance'],
  ['fail', 'failure', 'failment', 'failance', 'failage'], ['deny', 'denial', 'denyment', 'denyage', 'denience'], ['obey', 'obedience', 'obeyment', 'obeyal', 'obeyage'], ['move', 'movement', 'movation', 'moval', 'movance'], ['argue', 'argument', 'arguance', 'arguation', 'argual'], ['refuse', 'refusal', 'refusement', 'refusage', 'refusance'], ['pay', 'payment', 'payal', 'payance', 'payage'],
  ['advise', 'advice', 'advisal', 'advisage', 'advisance'], ['compare', 'comparison', 'comparal', 'comparance', 'comparment'], ['laugh', 'laughter', 'laughment', 'laughance', 'laughage'], ['know', 'knowledge', 'knowment', 'knowance', 'knowage'], ['appear', 'appearance', 'appearal', 'appearment', 'appearion'], ['weigh', 'weight', 'weighment', 'weighance', 'weighal'], ['think', 'thought', 'thinkment', 'thinkance', 'thinkage'],
  ['sell', 'sale', 'sellment', 'sellance', 'sellage'], ['prove', 'proof', 'provement', 'proval', 'provance'], ['live', 'life', 'livement', 'lival', 'livance'], ['die', 'death', 'diement', 'dieance', 'dieage'], ['fly', 'flight', 'flyment', 'flyance', 'flyage']]

/** A word, and what makes it its opposite. */
export const PREFIXES = [['possible', 'im-'], ['polite', 'im-'], ['patient', 'im-'], ['mature', 'im-'], ['perfect', 'im-'], ['visible', 'in-'], ['correct', 'in-'], ['complete', 'in-'], ['capable', 'in-'], ['dependent', 'in-'], ['happy', 'un-'], ['fair', 'un-'], ['lucky', 'un-'], ['kind', 'un-'], ['usual', 'un-'], ['known', 'un-'], ['agree', 'dis-'], ['honest', 'dis-'], ['obey', 'dis-'], ['appear', 'dis-'], ['loyal', 'dis-'], ['legal', 'il-'], ['logical', 'il-'], ['legible', 'il-'], ['literate', 'il-'], ['regular', 'ir-'], ['rational', 'ir-'], ['responsible', 'ir-'], ['relevant', 'ir-'], ['resistible', 'ir-']]

/** A moon, and the planet it goes round. */
export const MOONS = [['Titan', 'Saturn'], ['Enceladus', 'Saturn'], ['Rhea', 'Saturn'], ['Mimas', 'Saturn'], ['Iapetus', 'Saturn'], ['Europa', 'Jupiter'], ['Ganymede', 'Jupiter'], ['Callisto', 'Jupiter'], ['Io', 'Jupiter'], ['Phobos', 'Mars'], ['Deimos', 'Mars'], ['Triton', 'Neptune'], ['Nereid', 'Neptune'], ['Proteus', 'Neptune'], ['Titania', 'Uranus'], ['Oberon', 'Uranus'], ['Miranda', 'Uranus'], ['Ariel', 'Uranus'], ['Umbriel', 'Uranus'], ['Charon', 'Pluto'], ['Hydra', 'Pluto'], ['Our Moon', 'Earth']]

/** An explorer, and where the journey went that made the name famous. */
export const JOURNEYS = [['Marco Polo', 'China'], ['Vasco da Gama', 'India'], ['Roald Amundsen', 'South Pole'], ['James Cook', 'Australia'], ['Jacques Cartier', 'Canada'], ['Hernán Cortés', 'Mexico'], ['Francisco Pizarro', 'Peru'], ['Neil Armstrong', 'the Moon'], ['Yuri Gagarin', 'orbit'], ['Edmund Hillary', 'Everest'], ['Tenzing Norgay', 'Everest'], ['Erik the Red', 'Greenland'], ['David Livingstone', 'Africa'], ['Robert Scott', 'South Pole'], ['Buzz Aldrin', 'the Moon'], ['Leif Erikson', 'Vinland'], ['Howard Carter', 'Egypt'], ['Hiram Bingham', 'Peru']]

/** A cheese, and where it comes from. */
export const CHEESES = [['Brie', 'France'], ['Camembert', 'France'], ['Roquefort', 'France'], ['Mozzarella', 'Italy'], ['Gorgonzola', 'Italy'], ['Parmesan', 'Italy'], ['Pecorino', 'Italy'], ['Gouda', 'Holland'], ['Edam', 'Holland'], ['Feta', 'Greece'], ['Cheddar', 'England'], ['Stilton', 'England'], ['Manchego', 'Spain'], ['Halloumi', 'Cyprus'], ['Havarti', 'Denmark'], ['Paneer', 'India'], ['Oscypek', 'Poland'], ['Caerphilly', 'Wales'], ['Limburger', 'Belgium'], ['Oaxaca', 'Mexico'], ['Brunost', 'Norway']]

/** A star sign, and what it shows. */
export const SIGNS = [['Leo', 'lion'], ['Aries', 'ram'], ['Taurus', 'bull'], ['Gemini', 'twins'], ['Cancer', 'crab'], ['Virgo', 'maiden'], ['Libra', 'scales'], ['Scorpio', 'scorpion'], ['Sagittarius', 'archer'], ['Capricorn', 'goat'], ['Pisces', 'two fish'], ['Aquarius', 'water jug']]

/** Two meanings, and the one word that has both. */
export const DOUBLES = [['flies at night · hits a ball', 'bat'], ['round your finger · what a bell does', 'ring'], ['money is kept there · side of a river', 'bank'], ['on a tree · what a dog does', 'bark'], ['after winter · jumps up again', 'spring'], ['in a kitchen · goes under water', 'sink'], ['strikes a fire · a game of tennis', 'match'], ['writes with ink · sheep live in it', 'pen'], ['a big bird · lifts heavy things', 'crane'], ['shines in the sky · plays in a film', 'star'], ['a sea animal · closes a letter', 'seal'], ['on your hand · a tropical tree', 'palm'], ['not heavy · not dark', 'light'], ['on your wrist · to look at', 'watch'], ['part of a book · a servant at court', 'page'], ['a kind of music · a big stone', 'rock'], ['a letter needs one · to bang your foot', 'stamp'], ['a brown, sweet fruit · a day of the year', 'date'], ['a long nose · a big old box', 'trunk'], ['a young cow · part of your leg', 'calf'], ['crosses a river · a game of cards', 'bridge']]

/** Something from a tree, and the tree. */
export const TREES = [['Acorns', 'oak'], ['Conkers', 'chestnut'], ['Dates', 'palm'], ['Pancake syrup', 'maple'], ['Chocolate', 'cacao'], ['Cricket bats', 'willow'], ['A koala’s lunch', 'eucalyptus'], ['The tallest of all', 'redwood'], ['Red berries, prickly leaves', 'holly'], ['White, peeling bark', 'birch'], ['On the flag of Lebanon', 'cedar'], ['Pink blossom in Japan', 'cherry'], ['Silkworms eat its leaves', 'mulberry'], ['Pesto needs its nuts', 'pine'], ['Bottle stoppers', 'cork'], ['A fat trunk in Africa', 'baobab']]

/** A sport, and how many of a team play at once. */
export const TEAMS = [['Football', '11'], ['Cricket', '11'], ['Basketball', '5'], ['Futsal', '5'], ['Volleyball', '6'], ['Ice hockey', '6'], ['Handball', '7'], ['Netball', '7'], ['Water polo', '7'], ['Baseball', '9'], ['Rugby union', '15'], ['Rugby league', '13'], ['Curling', '4'], ['Polo on horses', '4'], ['Tug of war', '8'], ['Beach volleyball', '2']]

/** A saying, and what it means. */
export const IDIOMS = [['A piece of cake', 'easy'], ['Under the weather', 'ill'], ['Once in a blue moon', 'rarely'], ['It costs an arm and a leg', 'expensive'], ['Raining cats and dogs', 'pouring'], ['Pulling your leg', 'joking'], ['On cloud nine', 'very happy'], ['In hot water', 'in trouble'], ['Spill the beans', 'tell all'], ['Break a leg!', 'good luck'], ['Hit the hay', 'go to bed'], ['Two left feet', 'bad dancer'], ['Hold your horses', 'wait'], ['Fit as a fiddle', 'healthy'], ['Zip your lip', 'be quiet'], ['In a nutshell', 'briefly'], ['See eye to eye', 'agree'], ['Lose your marbles', 'go mad'], ['Getting cold feet', 'scared'], ['All ears', 'listening']]

/** A word on the music sheet, and what to do. */
export const SCORES = [['Forte', 'loud'], ['Piano', 'quiet'], ['Fortissimo', 'very loud'], ['Pianissimo', 'very quiet'], ['Allegro', 'fast'], ['Adagio', 'slow'], ['Crescendo', 'get louder'], ['Diminuendo', 'get softer'], ['Accelerando', 'speed up'], ['Ritardando', 'slow down'], ['Legato', 'smooth'], ['Staccato', 'short'], ['Fine', 'the end'], ['Tutti', 'everyone'], ['Solo', 'one alone'], ['Dolce', 'sweetly'], ['Con fuoco', 'with fire'], ['Andante', 'walking']]

/** A volcano, and where it is. */
export const VOLCANOES = [['Etna', 'Italy'], ['Vesuvius', 'Italy'], ['Stromboli', 'Italy'], ['Fuji', 'Japan'], ['Krakatoa', 'Indonesia'], ['Tambora', 'Indonesia'], ['Kilauea', 'Hawaii'], ['Mauna Loa', 'Hawaii'], ['Popocatépetl', 'Mexico'], ['Cotopaxi', 'Ecuador'], ['Hekla', 'Iceland'], ['Eyjafjallajökull', 'Iceland'], ['Teide', 'Spain'], ['Santorini', 'Greece'], ['Nyiragongo', 'Congo'], ['Erebus', 'Antarctica'], ['Villarrica', 'Chile'], ['Arenal', 'Costa Rica'], ['Elbrus', 'Russia']]

/** Something done for the first time, and who did it. */
export const FIRSTS = [['On the Moon', 'Armstrong'], ['In space', 'Gagarin'], ['Woman in space', 'Tereshkova'], ['Up Everest, with Tenzing', 'Hillary'], ['At the South Pole', 'Amundsen'], ['Flight with an engine', 'Wright'], ['Alone over the Atlantic by plane', 'Lindbergh'], ['Woman to fly the Atlantic alone', 'Earhart'], ['Woman with a Nobel Prize', 'Curie'], ['Telephone patent', 'Bell'], ['Printed books in Europe', 'Gutenberg'], ['Vaccine', 'Jenner'], ['Faster than sound', 'Yeager'], ['President of the USA', 'Washington'], ['Mile in under four minutes', 'Bannister'], ['Computer programmer', 'Lovelace'], ['Dog round the Earth', 'Laika'], ['Cloned sheep', 'Dolly']]

/** An animal, and the country that has it as its own. */
export const NATIONAL = [['Kangaroo', 'Australia'], ['Giant panda', 'China'], ['Bald eagle', 'USA'], ['Tiger', 'India'], ['Beaver', 'Canada'], ['Unicorn', 'Scotland'], ['Elephant', 'Thailand'], ['Komodo dragon', 'Indonesia'], ['Vicuña', 'Peru'], ['Quetzal', 'Guatemala'], ['Rooster', 'France'], ['Red dragon', 'Wales'], ['Bear', 'Russia'], ['Markhor goat', 'Pakistan'], ['Oryx', 'Qatar'], ['Takin', 'Bhutan'], ['Bull', 'Spain'], ['Dodo', 'Mauritius']]

/** Two or three little words, and one that says the same. */
export const PHRASES = [['Give up', 'quit'], ['Put off', 'postpone'], ['Turn down', 'refuse'], ['Find out', 'discover'], ['Carry on', 'continue'], ['Call off', 'cancel'], ['Set off', 'leave'], ['Get up', 'rise'], ['Look up to', 'admire'], ['Make up', 'invent'], ['Show up', 'arrive'], ['Put up with', 'tolerate'], ['Throw away', 'discard'], ['Go over', 'review'], ['Point out', 'mention'], ['Hold on', 'wait'], ['Let down', 'disappoint'], ['Look after', 'care for'], ['Hand out', 'distribute'], ['Cheer up', 'be happier']]

/** The beginning of a word, and how many it means. */
export const COUNTING = [['Mono-', '1'], ['Bi-', '2'], ['Tri-', '3'], ['Quad-', '4'], ['Penta-', '5'], ['Hexa-', '6'], ['Hepta-', '7'], ['Octo-', '8'], ['Nona-', '9'], ['Deca-', '10'], ['Dodeca-', '12'], ['Icosa-', '20'], ['Cent-', '100'], ['Kilo-', '1000'], ['Mega-', 'a million'], ['Semi-', 'half']]

/** Something up there, and what it is. */
export const SPACE = [['The Sun', 'star'], ['Sirius', 'star'], ['The Milky Way', 'galaxy'], ['Andromeda', 'galaxy'], ['Saturn', 'planet'], ['Pluto', 'dwarf'], ['Europa', 'moon'], ['Titan', 'moon'], ['Halley', 'comet'], ['Hubble', 'telescope'], ['Sputnik', 'satellite'], ['Curiosity', 'rover'], ['Saturn V', 'rocket'], ['Vesta', 'asteroid'], ['The Perseids', 'meteors'], ['Orion', 'star group'], ['Gagarin', 'astronaut']]

/** A wind with a name, and where it blows. */
export const WINDS = [['Mistral', 'France'], ['Bora', 'Croatia'], ['Meltemi', 'Greece'], ['Föhn', 'the Alps'], ['Chinook', 'Canada'], ['Santa Ana', 'California'], ['Levanter', 'Gibraltar'], ['Zonda', 'Argentina'], ['Haboob', 'Sudan'], ['Khamsin', 'Egypt'], ['Harmattan', 'Nigeria'], ['Tramontana', 'Italy'], ['Shamal', 'Iraq'], ['Buran', 'Siberia']]

/** An airport, and its city. */
export const AIRPORTS = [['Heathrow', 'London'], ['Schiphol', 'Amsterdam'], ['JFK', 'New York'], ["O'Hare", 'Chicago'], ['Narita', 'Tokyo'], ['Changi', 'Singapore'], ['Barajas', 'Madrid'], ['El Prat', 'Barcelona'], ['Fiumicino', 'Rome'], ['Malpensa', 'Milan'], ['Arlanda', 'Stockholm'], ['Kastrup', 'Copenhagen'], ['Orly', 'Paris'], ['Incheon', 'Seoul'], ['Boryspil', 'Kyiv'], ['Logan', 'Boston']]

/** A pasta, and what its name means. */
export const PASTA = [['Farfalle', 'butterfly'], ['Penne', 'quills'], ['Orecchiette', 'ears'], ['Linguine', 'tongues'], ['Conchiglie', 'shells'], ['Vermicelli', 'worms'], ['Spaghetti', 'strings'], ['Ditalini', 'thimbles'], ['Stelline', 'stars'], ['Rotelle', 'wheels'], ['Capellini', 'hair'], ['Campanelle', 'bells'], ['Lumache', 'snails'], ['Radiatori', 'radiators'], ['Anelli', 'rings'], ['Gemelli', 'twins']]

/** Something that may happen, and how likely it is. */
export const CHANCES = [['A coin: heads', '1/2'], ['One die: a six', '1/6'], ['One die: not a six', '5/6'], ['One die: five or six', '1/3'], ['A card: a heart', '1/4'], ['A card: an ace', '1/13'], ['A card: the queen of hearts', '1/52'], ['A card: not a spade', '3/4'], ['Two coins: both heads', '1/4'], ['Three coins: all heads', '1/8'], ['Two coins: at least one head', '3/4'], ['Two dice: a double', '1/6'], ['Two dice: seven', '1/6'], ['Two dice: twelve', '1/36'], ['Two dice: three', '1/18'], ['A day: at the weekend', '2/7'], ['A month: it has a J', '1/4']]

/** A museum, and its city. */
export const MUSEUMS = [['the Louvre', 'Paris'], ['the Prado', 'Madrid'], ['the Uffizi', 'Florence'], ['the Rijksmuseum', 'Amsterdam'], ['the Tate Modern', 'London'], ['the Smithsonian', 'Washington'], ['the Acropolis Museum', 'Athens'], ['the Pergamon', 'Berlin'], ['the Vasa Museum', 'Stockholm'], ['the Belvedere', 'Vienna'], ['Topkapı Palace', 'Istanbul'], ['the Brera gallery', 'Milan'], ['the Atomium', 'Brussels'], ['the Munch Museum', 'Oslo'], ['the Joan Miró Foundation', 'Barcelona']]

/** A colour in another language. */
export const COLOURS = [['Spanish: rojo', 'red'], ['Spanish: verde', 'green'], ['Spanish: negro', 'black'], ['Spanish: naranja', 'orange'], ['French: bleu', 'blue'], ['French: jaune', 'yellow'], ['French: blanc', 'white'], ['French: gris', 'grey'], ['Italian: rosso', 'red'], ['Italian: giallo', 'yellow'], ['Italian: viola', 'purple'], ['Italian: marrone', 'brown'], ['German: gelb', 'yellow'], ['German: schwarz', 'black'], ['German: grün', 'green'], ['German: weiß', 'white'], ['German: braun', 'brown'], ['Portuguese: azul', 'blue'], ['Dutch: roze', 'pink'], ['Swedish: röd', 'red']]

/** A beast out of the old stories. */
export const BEASTS = [['Half man, half horse', 'centaur'], ['A horse with a horn', 'unicorn'], ['A horse with wings', 'Pegasus'], ['Born again from its ashes', 'phoenix'], ['Half woman, half fish', 'mermaid'], ['A dog with three heads', 'Cerberus'], ['A man with a bull’s head', 'minotaur'], ['Snakes for hair', 'Medusa'], ['A giant with one eye', 'Cyclops'], ['Half eagle, half lion', 'griffin'], ['It breathes fire', 'dragon'], ['Arms that pull ships down', 'kraken'], ['It lives under a bridge', 'troll'], ['A man at the full moon', 'werewolf'], ['Half goat, plays the pipes', 'faun'], ['Cut off a head, two grow', 'hydra']]

/** A state of the USA, and its capital. */
export const STATES = [['Texas', 'Austin'], ['California', 'Sacramento'], ['Colorado', 'Denver'], ['Massachusetts', 'Boston'], ['Georgia', 'Atlanta'], ['Arizona', 'Phoenix'], ['Hawaii', 'Honolulu'], ['New York State', 'Albany'], ['Ohio', 'Columbus'], ['Tennessee', 'Nashville'], ['Washington State', 'Olympia'], ['Oregon', 'Salem'], ['Virginia', 'Richmond'], ['Alaska', 'Juneau'], ['Idaho', 'Boise'], ['Minnesota', 'St Paul'], ['Wisconsin', 'Madison'], ['New Mexico', 'Santa Fe']]

/** A Greek letter, and its name. */
export const GREEK = [['α', 'alpha'], ['β', 'beta'], ['γ', 'gamma'], ['δ', 'delta'], ['ε', 'epsilon'], ['θ', 'theta'], ['λ', 'lambda'], ['μ', 'mu'], ['π', 'pi'], ['ρ', 'rho'], ['σ', 'sigma'], ['τ', 'tau'], ['φ', 'phi'], ['χ', 'chi'], ['ψ', 'psi'], ['ω', 'omega'], ['Δ', 'delta'], ['Σ', 'sigma'], ['Ω', 'omega'], ['Λ', 'lambda']]

/** Somebody in the family, the long way round. */
export const RELATIVES = [['Your mother’s brother', 'uncle'], ['Your father’s sister', 'aunt'], ['Your uncle’s child', 'cousin'], ['Your brother’s son', 'nephew'], ['Your sister’s daughter', 'niece'], ['Your father’s mother', 'grandma'], ['Your mother’s father', 'grandpa'], ['Your son’s son', 'grandson'], ['Your parents’ son, not you', 'brother'], ['Your father’s daughter, not you', 'sister'], ['Your grandpa’s wife', 'grandma'], ['Your aunt’s husband', 'uncle'], ['Your cousin’s mother', 'aunt'], ['Your niece’s brother', 'nephew'], ['Your aunt’s daughter', 'cousin']]

/** A bone in plain words, and its name at the doctor's. */
export const BONES = [['thigh bone', 'femur'], ['kneecap', 'patella'], ['shin bone', 'tibia'], ['jaw bone', 'mandible'], ['collarbone', 'clavicle'], ['shoulder blade', 'scapula'], ['upper arm bone', 'humerus'], ['breastbone', 'sternum'], ['tailbone', 'coccyx'], ['hip bones', 'pelvis'], ['skull', 'cranium'], ['heel bone', 'calcaneus'], ['bone beside the shin', 'fibula'], ['forearm, on the little finger side', 'ulna'], ['forearm, on the thumb side', 'radius']]

/** A desert, and a country it lies in. */
export const DESERTS = [['Atacama', 'Chile'], ['Gobi', 'Mongolia'], ['Namib', 'Namibia'], ['Kalahari', 'Botswana'], ['Mojave', 'the USA'], ['Thar', 'India'], ['Negev', 'Israel'], ['Great Sandy', 'Australia'], ['Taklamakan', 'China'], ['Tabernas', 'Spain'], ['Lut', 'Iran'], ['Nubian', 'Sudan'], ['Danakil', 'Ethiopia'], ['Patagonian', 'Argentina'], ['Chihuahuan', 'Mexico'], ['Wadi Rum', 'Jordan']]

/** Something from the kitchen, and the part of the plant it is. */
export const PARTS = [['Cinnamon', 'bark'], ['Ginger', 'root'], ['Saffron', 'flower'], ['Cloves', 'flower bud'], ['Nutmeg', 'seed'], ['Vanilla', 'pod'], ['Mustard', 'seed'], ['Cardamom', 'pod'], ['Cumin', 'seed'], ['Paprika', 'fruit'], ['Basil', 'leaf'], ['Bay', 'leaf'], ['A carrot', 'root'], ['A beetroot', 'root'], ['Lettuce', 'leaf'], ['Spinach', 'leaf'], ['Celery', 'stalk'], ['Rhubarb', 'stalk'], ['Broccoli', 'flower bud'], ['Capers', 'flower bud'], ['An onion', 'bulb'], ['Garlic', 'bulb'], ['A potato', 'tuber'], ['An aubergine', 'fruit'], ['A courgette', 'fruit'], ['Sunflower oil', 'seed']]

/** A flower, and the country it stands for. */
export const FLOWERS = [['The tulip', 'Holland'], ['The rose', 'England'], ['The thistle', 'Scotland'], ['The shamrock', 'Ireland'], ['The daffodil', 'Wales'], ['Cherry blossom', 'Japan'], ['The lotus', 'India'], ['The maple leaf', 'Canada'], ['The sunflower', 'Ukraine'], ['The wattle', 'Australia'], ['The silver fern', 'N. Zealand'], ['The protea', 'S. Africa'], ['The cedar', 'Lebanon'], ['The dahlia', 'Mexico'], ['The fleur-de-lis', 'France'], ['The orchid', 'Singapore']]

/** A Greek god or hero, and the Roman name. */
export const ROMANS = [['Zeus', 'Jupiter'], ['Hera', 'Juno'], ['Ares', 'Mars'], ['Aphrodite', 'Venus'], ['Hermes', 'Mercury'], ['Poseidon', 'Neptune'], ['Hades', 'Pluto'], ['Athena', 'Minerva'], ['Artemis', 'Diana'], ['Dionysus', 'Bacchus'], ['Demeter', 'Ceres'], ['Eros', 'Cupid'], ['Hephaestus', 'Vulcan'], ['Heracles', 'Hercules'], ['Odysseus', 'Ulysses'], ['Hestia', 'Vesta'], ['Nike', 'Victoria'], ['Kronos', 'Saturn']]

/** The radio alphabet: the letter, its word, and three words that only sound the part. */
export const RADIO = [['A', 'Alfa', 'Apple', 'Action', 'Anchor'], ['B', 'Bravo', 'Baker', 'Beta', 'Boston'], ['C', 'Charlie', 'Cobra', 'Captain', 'Canada'], ['D', 'Delta', 'Dog', 'Denver', 'Diamond'], ['E', 'Echo', 'Easy', 'Eagle', 'Edison'], ['F', 'Foxtrot', 'Falcon', 'Fox', 'Florida'], ['G', 'Golf', 'Gamma', 'George', 'Gold'], ['H', 'Hotel', 'Harbour', 'Henry', 'Havana'], ['I', 'India', 'Italy', 'Item', 'Iris'], ['J', 'Juliett', 'Jupiter', 'Jazz', 'Johnny'], ['K', 'Kilo', 'King', 'Karate', 'Kappa'], ['L', 'Lima', 'Lion', 'London', 'Lambda'], ['M', 'Mike', 'Metro', 'Mother', 'Madrid'], ['N', 'November', 'Nancy', 'North', 'Nectar'], ['O', 'Oscar', 'Omega', 'Ocean', 'Orange'], ['P', 'Papa', 'Peter', 'Paris', 'Polo'], ['Q', 'Quebec', 'Queen', 'Quartz', 'Quick'], ['R', 'Romeo', 'Roger', 'Robot', 'Rodeo'], ['S', 'Sierra', 'Sugar', 'Samba', 'Sigma'], ['T', 'Tango', 'Tiger', 'Tokyo', 'Titan'], ['U', 'Uniform', 'Uncle', 'Union', 'Utah'], ['V', 'Victor', 'Viking', 'Vega', 'Victory'], ['X', 'X-ray', 'Xenon', 'Xylophone', 'Xerxes'], ['Y', 'Yankee', 'Yellow', 'Yoga', 'York'], ['Z', 'Zulu', 'Zebra', 'Zero', 'Zeta']]

/** A wedding anniversary, and after how many years it comes. */
export const ANNIVERSARIES = [['Paper', '1 year'], ['Cotton', '2 years'], ['Leather', '3 years'], ['Wooden', '5 years'], ['Tin', '10 years'], ['Crystal', '15 years'], ['China', '20 years'], ['Silver', '25 years'], ['Pearl', '30 years'], ['Coral', '35 years'], ['Ruby', '40 years'], ['Sapphire', '45 years'], ['Golden', '50 years'], ['Emerald', '55 years'], ['Diamond', '60 years']]

/** An instrument, and what it measures. */
export const MEASURES = [['A thermometer', 'heat'], ['A barometer', 'pressure'], ['A compass', 'direction'], ['A protractor', 'angles'], ['A stopwatch', 'time'], ['A kitchen scale', 'weight'], ['An altimeter', 'height'], ['A hygrometer', 'humidity'], ['A seismograph', 'quakes'], ['An anemometer', 'wind'], ['A light meter', 'brightness'], ['A pedometer', 'steps'], ['An ammeter', 'current'], ['A voltmeter', 'voltage'], ['A rain gauge', 'rainfall'], ['A measuring jug', 'volume'], ['A Geiger counter', 'radiation'], ['A sonar', 'depth']]

/** Who works where. */
export const WORKPLACES = [['A baker', 'bakery'], ['A judge', 'court'], ['A surgeon', 'hospital'], ['A pilot', 'cockpit'], ['A chemist', 'laboratory'], ['A monk', 'monastery'], ['A miner', 'pit'], ['A curator', 'museum'], ['A sailor', 'ship'], ['An actor', 'theatre'], ['A blacksmith', 'forge'], ['A clown', 'circus'], ['A professor', 'university'], ['A jockey', 'racecourse'], ['A mechanic', 'garage'], ['A lumberjack', 'forest'], ['A lifeguard', 'beach'], ['A gladiator', 'arena'], ['A beekeeper', 'apiary'], ['A barista', 'café'], ['A chef', 'kitchen'], ['A shepherd', 'pasture'], ['A milkmaid', 'dairy']]

/** Mr and Mrs among the animals. */
export const COUPLES = [['Stallion', 'Mare'], ['Bull', 'Cow'], ['Ram', 'Ewe'], ['Stag', 'Hind'], ['Rooster', 'Hen'], ['Drake', 'Duck'], ['Gander', 'Goose'], ['Boar', 'Sow'], ['Fox', 'Vixen'], ['Billy Goat', 'Nanny Goat'], ['Peacock', 'Peahen'], ['Swan Cob', 'Pen'], ['Drone', 'Queen Bee'], ['Donkey Jack', 'Jenny'], ['Tiger', 'Tigress'], ['Lion', 'Lioness'], ['Hare Buck', 'Doe'], ['Tomcat', 'Molly']]

/** Words from the commentary, and the sport they belong to. */
export const SPORT_TALK = [['birdie', 'Golf'], ['bogey', 'Golf'], ['slam dunk', 'Basketball'], ['free throw', 'Basketball'], ['deuce', 'Tennis'], ['tie-break', 'Tennis'], ['scrum', 'Rugby'], ['line-out', 'Rugby'], ['wicket', 'Cricket'], ['googly', 'Cricket'], ['home run', 'Baseball'], ['shortstop', 'Baseball'], ['uppercut', 'Boxing'], ['southpaw', 'Boxing'], ['touché', 'Fencing'], ['parry', 'Fencing'], ['puck drop', 'Ice Hockey'], ['power play', 'Ice Hockey'], ['peloton', 'Cycling'], ['yellow jersey', 'Cycling'], ['butterfly', 'Swimming'], ['tumble turn', 'Swimming'], ['corner kick', 'Football'], ['offside trap', 'Football'], ['bullseye', 'Darts'], ['gutter ball', 'Bowling'], ['sweeping the ice', 'Curling'], ['spinnaker', 'Sailing'], ['coxswain', 'Rowing']]

/** The Latin names on the star map. */
export const STAR_PICTURES = [['Cygnus', 'Swan'], ['Aquila', 'Eagle'], ['Lepus', 'Hare'], ['Corvus', 'Crow'], ['Delphinus', 'Dolphin'], ['Draco', 'Dragon'], ['Lupus', 'Wolf'], ['Canis Major', 'Great Dog'], ['Ursa Major', 'Great Bear'], ['Lyra', 'Lyre'], ['Cetus', 'Whale'], ['Crux', 'Cross'], ['Serpens', 'Snake'], ['Pavo', 'Peacock'], ['Grus', 'Crane'], ['Vulpecula', 'Little Fox'], ['Columba', 'Dove'], ['Corona', 'Crown'], ['Musca', 'Fly'], ['Crater', 'Cup'], ['Sagitta', 'Arrow'], ['Scutum', 'Shield']]

/** Grand names for plain colours. */
export const COLOUR_NAMES = [['Crimson', 'Red'], ['Scarlet', 'Red'], ['Azure', 'Blue'], ['Cobalt', 'Blue'], ['Emerald', 'Green'], ['Jade', 'Green'], ['Ivory', 'White'], ['Alabaster', 'White'], ['Ebony', 'Black'], ['Jet', 'Black'], ['Lilac', 'Purple'], ['Mauve', 'Purple'], ['Tan', 'Brown'], ['Chestnut', 'Brown'], ['Umber', 'Brown'], ['Salmon', 'Pink'], ['Fuchsia', 'Pink'], ['Charcoal', 'Grey'], ['Slate', 'Grey'], ['Canary', 'Yellow'], ['Saffron', 'Yellow'], ['Tangerine', 'Orange']]

/** What to wear, and where. */
export const WEAR = [['a beret', 'Head'], ['a bonnet', 'Head'], ['mittens', 'Hands'], ['gauntlets', 'Hands'], ['sandals', 'Feet'], ['clogs', 'Feet'], ['a sash', 'Waist'], ['a cummerbund', 'Waist'], ['a necklace', 'Neck'], ['a cravat', 'Neck'], ['a bracelet', 'Wrist'], ['a monocle', 'Eye'], ['a signet ring', 'Finger'], ['an anklet', 'Ankle'], ['a cape', 'Shoulders'], ['a shawl', 'Shoulders'], ['earmuffs', 'Ears'], ['a breastplate', 'Chest'], ['gaiters', 'Shins'], ['a thimble', 'Fingertip']]

/** Who looks after what. */
export const DOCTORS = [['a cardiologist', 'Heart'], ['a dermatologist', 'Skin'], ['a dentist', 'Teeth'], ['an optician', 'Eyes'], ['a podiatrist', 'Feet'], ['a neurologist', 'Nerves'], ['a paediatrician', 'Children'], ['a vet', 'Animals'], ['a haematologist', 'Blood'], ['a nephrologist', 'Kidneys'], ['an audiologist', 'Hearing'], ['a hepatologist', 'Liver'], ['a pulmonologist', 'Lungs'], ['an orthopaedist', 'Bones'], ['a psychiatrist', 'Mind'], ['a rheumatologist', 'Joints']]

/** Sailors have their own words. */
export const ON_BOARD = [['bow', 'Front'], ['stern', 'Back'], ['port', 'Left'], ['starboard', 'Right'], ['galley', 'Kitchen'], ['deck', 'Floor'], ['cabin', 'Room'], ['berth', 'Bed'], ['porthole', 'Window'], ['helm', 'Wheel'], ['ensign', 'Flag'], ['bulkhead', 'Wall'], ['sheet', 'Rope'], ['mess', 'Canteen'], ['brig', 'Prison'], ['crow’s nest', 'Lookout'], ['tender', 'Small boat'], ['skipper', 'Captain']]

/** Things from the kitchen, the bathroom and the garage, and what a chemist writes on the jar. */
export const FORMULAS = [['Water', 'H₂O'], ['Table salt', 'NaCl'], ['Sugar', 'C₁₂H₂₂O₁₁'], ['Carbon dioxide', 'CO₂'], ['Chalk', 'CaCO₃'], ['Sand', 'SiO₂'], ['Rust', 'Fe₂O₃'], ['Laughing gas', 'N₂O'], ['Ammonia', 'NH₃'], ['Natural gas', 'CH₄'], ['Bleach', 'NaClO'], ['Ozone', 'O₃'], ['Carbon monoxide', 'CO'], ['Quicklime', 'CaO'],
  ['Fool’s gold', 'FeS₂'], ['Battery acid', 'H₂SO₄'], ['Stomach acid', 'HCl'], ['Epsom salt', 'MgSO₄'], ['Propane', 'C₃H₈'], ['Caustic soda', 'NaOH'], ['Hydrogen peroxide', 'H₂O₂'], ['Baking soda', 'NaHCO₃'], ['Vinegar', 'CH₃COOH']]

/** A word, and the part of the body that hides in it. */
export const BODY_IN = [['orchestra', 'chest'], ['beard', 'ear'], ['championship', 'hip'], ['slippery', 'lip'], ['charming', 'arm'], ['sunshine', 'shin'], ['wheelbarrow', 'heel'], ['machine', 'chin'], ['handsome', 'hand'], ['kneel', 'knee'], ['scribe', 'rib'], ['browse', 'brow'], ['plunge', 'lung'], ['necklace', 'neck'], ['football', 'foot'],
  ['potatoes', 'toe'], ['legend', 'leg'], ['palmistry', 'palm'], ['backpack', 'back'], ['skinny', 'skin'], ['nailbiter', 'nail'], ['footage', 'foot'], ['pearl', 'ear'], ['college', 'leg'], ['farmer', 'arm'], ['tulip', 'lip'], ['trombone', 'bone'], ['urchin', 'chin']]

/** Which part of the body hides in it; the other three are nowhere in the word. */
export function bodyQuestion(random = Math.random) {
  const [w, a] = BODY_IN[Math.floor(random() * BODY_IN.length)]
  return { text: `What hides in “${w}”?`, ...four(a, [...new Set(BODY_IN.map(h => h[1]))].filter(x => !w.includes(x)), random) }
}

/** The Summer Games, and the city that held them. */
export const HOSTS = [['2024', 'Paris'], ['2020', 'Tokyo'], ['2016', 'Rio'], ['2012', 'London'], ['2008', 'Beijing'], ['2004', 'Athens'], ['2000', 'Sydney'], ['1996', 'Atlanta'], ['1992', 'Barcelona'], ['1988', 'Seoul'], ['1980', 'Moscow'], ['1976', 'Montreal'], ['1972', 'Munich'], ['1960', 'Rome'], ['1956', 'Melbourne'], ['1952', 'Helsinki'], ['1936', 'Berlin'], ['1928', 'Amsterdam'], ['1920', 'Antwerp'], ['1912', 'Stockholm']]

/** Words that read the same from both ends, and words that only nearly do. */
export const BOTH_WAYS = ['level', 'radar', 'kayak', 'civic', 'rotor', 'refer', 'madam', 'noon', 'deed', 'stats', 'tenet', 'solos', 'rotator', 'racecar', 'minim', 'sagas', 'redder', 'reviver', 'peep', 'toot', 'shahs', 'eve', 'gag']
export const ONE_WAY = ['lever', 'rival', 'melon', 'label', 'motor', 'tower', 'doodle', 'banana', 'tomato', 'reader', 'cocoa', 'sister', 'papaya', 'onion', 'added', 'tests', 'erase', 'dresses', 'river', 'tooth', 'noodle', 'deeds', 'reverse', 'salsa', 'rapper', 'cacao', 'simmer', 'evening']

/** Which of the four reads the same backwards? */
export function bothWaysQuestion(random = Math.random) {
  return { text: 'Same from both ends?', ...four(BOTH_WAYS[Math.floor(random() * BOTH_WAYS.length)], ONE_WAY, random) }
}

/** Words that rhyme with each other and with no word of another family. */
export const RHYMES = [['cat', 'hat', 'bat', 'mat', 'rat'], ['cake', 'lake', 'snake', 'rake', 'bake'], ['night', 'light', 'bright', 'fight', 'right'], ['bell', 'shell', 'well', 'smell', 'spell'], ['king', 'ring', 'sing', 'wing', 'swing'], ['clock', 'rock', 'sock', 'lock', 'block'], ['tree', 'bee', 'knee', 'free', 'three'], ['bug', 'rug', 'hug', 'mug', 'jug'], ['moon', 'spoon', 'soon', 'noon', 'balloon'], ['rain', 'train', 'chain', 'brain', 'plain'], ['pan', 'van', 'fan', 'man', 'can'], ['dog', 'frog', 'log', 'fog', 'jog']]

const shuffle = (a, random) => a.sort(() => random() - 0.5)

/** Four choices with the right one at a random place. */
function four(right, wrong, random) {
  const answer = Math.floor(random() * 4), choices = shuffle([...wrong], random).slice(0, 3)
  choices.splice(answer, 0, right)
  return { choices, answer }
}

/** A prompt from a list of [prompt, answer] pairs, wrong answers from the other pairs. */
export function pairQuestion(list, ask, random = Math.random) {
  const [q, a] = list[Math.floor(random() * list.length)]
  return { text: ask(q), ...four(a, [...new Set(list.map(p => p[1]))].filter(x => x !== a), random) }
}

/** A prompt from a list of [word, right form, ...wrong forms]. */
export function formQuestion(list, ask, random = Math.random) {
  const [w, right, ...wrong] = list[Math.floor(random() * list.length)]
  return { text: ask(w), ...four(right, wrong, random) }
}

/** One of the plain words, changed by `twist`, and three more of the same length. */
export function plainQuestion(twist, random = Math.random) {
  const words = PLAIN[Math.floor(random() * PLAIN.length)], w = words[Math.floor(random() * words.length)]
  return { text: twist(w).toUpperCase(), ...four(w, words.filter(v => v !== w), random) }
}

export function rhymeQuestion(random = Math.random) {
  const families = shuffle([...RHYMES], random), [w, right] = shuffle([...families[0]], random)
  return { text: `What rhymes with “${w}”?`, ...four(right, families.slice(1, 4).map(f => f[Math.floor(random() * f.length)]), random) }
}

/** A country's continent; the four answers are four different continents. */
export function continentQuestion(random = Math.random) {
  const [c, right] = CONTINENTS[Math.floor(random() * CONTINENTS.length)]
  return { text: `Where is ${c}?`, ...four(right, [...new Set(CONTINENTS.map(p => p[1]))].filter(x => x !== right), random) }
}

export function missingQuestion(random = Math.random) {
  const [word, at] = MISSING[Math.floor(random() * MISSING.length)], right = word[at].toUpperCase()
  const text = [...word.toUpperCase()].map((ch, i) => (i === at ? '_' : ch)).join(' ')
  return { text, ...four(right, [...'AEIOU'].filter(v => v !== right), random) }
}

export function monthQuestion(random = Math.random) {
  const k = Math.floor(random() * 12), after = random() < 0.5, right = MONTHS[(k + (after ? 1 : 11)) % 12]
  return { text: `Which month comes ${after ? 'after' : 'before'} ${MONTHS[k]}?`, ...four(right, MONTHS.filter(m => m !== right && m !== MONTHS[k]), random) }
}

/** The bin for a thing; the four answers are four different bins. */
export function binQuestion(random = Math.random) {
  const [thing, right] = BINS[Math.floor(random() * BINS.length)]
  return { text: `Which bin for ${thing}?`, ...four(right, [...new Set(BINS.map(b => b[1]))].filter(b => b !== right), random) }
}

export function spellingQuestion(random = Math.random) {
  const [right, ...wrong] = SPELLING[Math.floor(random() * SPELLING.length)]
  return { text: 'Which is spelled right?', ...four(right, wrong, random) }
}

export class Capitals extends ClockTime {
  get hint() { return 'Tap the capital city · first to seven' }
  ask() { return pairQuestion(CAPITALS, c => `Capital of ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
  prompt(ctx, pl, a) {
    const p = this.sp(this.W / 2, 280, pl)
    label(ctx, this.q.text, p.x, p.y, Math.min(28, Math.floor(620 / this.q.text.length)), { angle: a, fill: C.yellow })
  }
}

export class Opposites extends Capitals {
  get hint() { return 'Tap the opposite word · first to seven' }
  ask() { return pairQuestion(OPPOSITES, w => `The opposite of “${w}”?`) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class BabyAnimals extends Capitals {
  get hint() { return 'What do we call the baby? · first to seven' }
  ask() { return pairQuestion(BABIES, w => `A baby ${w} is a…`) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class SpellingBee extends Capitals {
  get hint() { return 'Tap the word that is spelled right · first to seven' }
  ask() { return spellingQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class Plurals extends Capitals {
  get hint() { return 'One child, two…? Tap the right plural · first to seven' }
  ask() { return formQuestion(PLURALS, w => `One ${w}, two…?`) }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class PastTense extends Capitals {
  get hint() { return 'Today I go, yesterday I…? · first to seven' }
  ask() { return formQuestion(PAST, w => `Today I ${w}, yesterday I…`) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class AnimalSounds extends Capitals {
  get hint() { return 'Tap the sound the animal makes · first to seven' }
  ask() { return pairQuestion(SOUNDS, w => `What does ${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w} say?`) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class Rhymes extends Capitals {
  get hint() { return 'Tap the word that rhymes · first to seven' }
  ask() { return rhymeQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class Synonyms extends Capitals {
  get hint() { return 'Tap the word that means the same · first to seven' }
  ask() { return pairQuestion(SYNONYMS, w => `Same meaning as “${w}”?`) }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class Continents extends Capitals {
  get hint() { return 'Which continent is the country in? · first to seven' }
  ask() { return continentQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class MissingLetter extends Capitals {
  get hint() { return 'Tap the letter that fills the gap · first to seven' }
  ask() { return missingQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class Months extends Capitals {
  get hint() { return 'Which month comes before or after? · first to seven' }
  ask() { return monthQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class Jobs extends Capitals {
  get hint() { return 'Who does that job? · first to seven' }
  ask() { return pairQuestion(JOBS, w => `Who ${w}?`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class AnimalGroups extends Capitals {
  get hint() { return 'A pride of lions, a pack of…? · first to seven' }
  ask() { return pairQuestion(GROUPS, w => `A group of ${w} is a…`) }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class Recycling extends Capitals {
  get hint() { return 'Tap the right bin · first to seven' }
  ask() { return binQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class HelloWorld extends Capitals {
  get hint() { return 'Tap the way to say hello · first to seven' }
  ask() { return pairQuestion(HELLOS, l => `Hello in ${l}?`) }
}

export class Landmarks extends Capitals {
  get hint() { return 'Which country is it in? · first to seven' }
  ask() { return pairQuestion(LANDMARKS, l => `Where is ${l}?`) }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class Elements extends Capitals {
  get hint() { return 'Which element has this symbol? · first to seven' }
  ask() { return pairQuestion(ELEMENTS, e => `Which element is ${e}?`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class Planets extends Capitals {
  get hint() { return 'Tap the planet · first to seven' }
  ask() { return pairQuestion(PLANETS, p => `Which planet ${p}?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class Proverbs extends Capitals {
  get hint() { return 'Finish the proverb · first to seven' }
  ask() { return formQuestion(PROVERBS, p => p) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class Currencies extends Capitals {
  get hint() { return 'Which money do they use there? · first to seven' }
  ask() { return pairQuestion(CURRENCIES, c => `Which money is used in ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class Instruments extends Capitals {
  get hint() { return 'Which family is it in? · first to seven' }
  ask() { return pairQuestion(INSTRUMENTS, i => `Which family is ${i} in?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class Painters extends Capitals {
  get hint() { return 'Who painted it? · first to seven' }
  ask() { return pairQuestion(PAINTERS, p => `Who painted ${p}?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class WorldFood extends Capitals {
  get hint() { return 'Where does the dish come from? · first to seven' }
  ask() { return pairQuestion(FOODS, f => `The home of ${f}?`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class AnimalHomes extends Capitals {
  get hint() { return 'Where does the animal live? · first to seven' }
  ask() { return pairQuestion(HOMES, a => `${'aeiou'.includes(a[0]) ? 'An' : 'A'} ${a} lives in a…`) }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class Authors extends Capitals {
  get hint() { return 'Who wrote it? · first to seven' }
  ask() { return pairQuestion(AUTHORS, b => `Who wrote ${b}?`) }
  drawStatic(ctx) { this.ground(ctx, 'haunted') }
}

export class Inventors extends Capitals {
  get hint() { return 'Who was it? · first to seven' }
  ask() { return pairQuestion(INVENTORS, i => `Who ${i}?`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class SoundAlikes extends Capitals {
  get hint() { return 'Which word is spelled right here? · first to seven' }
  ask() { return formQuestion(ALIKE, s => s) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class Rivers extends Capitals {
  get hint() { return 'Which river flows through the city? · first to seven' }
  ask() { return pairQuestion(RIVERS, c => `Which river is in ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}

export class WordHalves extends Capitals {
  get hint() { return 'Which half makes one word? · first to seven' }
  ask() { return formQuestion(HALVES, w => `${w} + …?`) }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class SilentLetters extends Capitals {
  get hint() { return 'Which letter do you not hear? · first to seven' }
  ask() { return formQuestion(SILENT, w => `Silent in “${w}”?`) }
  drawStatic(ctx) { this.ground(ctx, 'haunted') }
}

export class BodyParts extends Capitals {
  get hint() { return 'Where does it belong? · first to seven' }
  ask() { return pairQuestion(BODY, w => `Where is the ${w}?`) }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class Mountains extends Capitals {
  get hint() { return 'In which country does the mountain stand? · first to seven' }
  ask() { return pairQuestion(MOUNTAINS, m => `Where is ${m}?`) }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class Beginnings extends Capitals {
  get hint() { return 'Which beginning turns the word round? · first to seven' }
  ask() { return formQuestion(BEGINNINGS, w => `Not: … + ${w}`) }
  drawStatic(ctx) { this.ground(ctx, 'dojo') }
}

export class Composers extends Capitals {
  get hint() { return 'Who wrote the music? · first to seven' }
  ask() { return pairQuestion(COMPOSERS, c => `${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class ShortForms extends Capitals {
  get hint() { return 'Which is the right short form? · first to seven' }
  ask() { return formQuestion(SHORT, w => `${w} = …?`) }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class SportsKit extends Capitals {
  get hint() { return 'Which sport needs it? · first to seven' }
  ask() { return pairQuestion(KIT, k => `Which has ${k}?`) }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class OverThePond extends Capitals {
  get hint() { return 'The British word is given: what do Americans say? · first to seven' }
  ask() { return pairQuestion(POND, w => `UK ${w} = US …?`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class Nationalities extends Capitals {
  get hint() { return 'What are they called? · first to seven' }
  ask() { return pairQuestion(NATIONS, c => `From ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'carnival') }
}

export class GreekGods extends Capitals {
  get hint() { return 'Who looks after it in the old Greek stories? · first to seven' }
  ask() { return pairQuestion(GODS, g => `Who rules ${g}?`) }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class Phobias extends Capitals {
  get hint() { return 'What is somebody with this fear afraid of? · first to seven' }
  ask() { return pairQuestion(FEARS, f => `${f}?`) }
  drawStatic(ctx) { this.ground(ctx, 'haunted') }
}

export class MadeFrom extends Capitals {
  get hint() { return 'What is it made from? · first to seven' }
  ask() { return pairQuestion(MADE, m => `What makes ${m}?`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class Islands extends Capitals {
  get hint() { return 'Which country does the island belong to? · first to seven' }
  ask() { return pairQuestion(ISLANDS, i => `${i} is in…?`) }
  drawStatic(ctx) { this.ground(ctx, 'sea') }
}

export class GoodBetter extends Capitals {
  get hint() { return 'Good, better, best: find the missing word · first to seven' }
  ask() { return formQuestion(DEGREES, d => (d.includes('…') ? d : `${d}, …?`)) }
  drawStatic(ctx) { this.ground(ctx, 'dojo') }
}

export class LikeAFox extends Capitals {
  get hint() { return 'Which animal is the word about? · first to seven' }
  ask() { return pairQuestion(LIKE, w => `${w}: like a…?`) }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class StoryFolk extends Capitals {
  get hint() { return 'Who was it in the story? · first to seven' }
  ask() { return pairQuestion(FOLK, f => `Who ${f}?`) }
  drawStatic(ctx) { this.tabletop(ctx, 'room') }
}

export class WorldClocks extends Capitals {
  get hint() { return 'It is winter and noon in London: what time is it there? · first to seven' }
  ask() { return pairQuestion(CLOCKS, c => `Noon in London. ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class SpokenThere extends Capitals {
  get hint() { return 'What do most people speak there? · first to seven' }
  ask() { return pairQuestion(SPOKEN, c => `${c} speaks…?`) }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class SolidShapes extends Capitals {
  get hint() { return 'Count in your head: faces, edges or corners · first to seven' }
  ask() { return formQuestion(SOLIDS, q => q) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class Lakes extends Capitals {
  get hint() { return 'In which country is the lake? · first to seven' }
  ask() { return pairQuestion(LAKES, l => `Where is ${l}?`) }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}

export class DogBreeds extends Capitals {
  get hint() { return 'Where does the breed come from? · first to seven' }
  ask() { return pairQuestion(DOGS, d => `${d}: from…?`) }
  drawStatic(ctx) { this.ground(ctx, 'garden') }
}

export class AnimalBests extends Capitals {
  get hint() { return 'Which animal holds the record? · first to seven' }
  ask() { return pairQuestion(BESTS, r => `${r}?`) }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class CountAbroad extends Capitals {
  get hint() { return 'Which number is it? · first to seven' }
  ask() { return pairQuestion(COUNTS, w => `${w} = ?`) }
  drawStatic(ctx) { this.ground(ctx, 'railway') }
}

export class WhichKind extends Capitals {
  get hint() { return 'Noun, verb, adjective or adverb? · first to seven' }
  ask() { return pairQuestion(KINDS, w => `“${w}” is…?`) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class RightTool extends Capitals {
  get hint() { return 'Which tool does the job? · first to seven' }
  ask() { return pairQuestion(TOOLS, t => `${t}?`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class Backwards extends Capitals {
  get hint() { return 'The word is written backwards · first to seven' }
  ask() { return plainQuestion(w => [...w].reverse().join('')) }
  drawStatic(ctx) { this.ground(ctx, 'haunted') }
}

export class NoVowels extends Capitals {
  get hint() { return 'The vowels are gone: which word was it? · first to seven' }
  ask() { return plainQuestion(w => w.replace(/[aeiou]/g, '')) }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class Gemstones extends Capitals {
  get hint() { return 'Which colour is the stone? · first to seven' }
  ask() { return pairQuestion(GEMS, g => `${g} is…?`) }
  drawStatic(ctx) { this.ground(ctx, 'vault') }
}

export class FamousPairs extends Capitals {
  get hint() { return 'What goes with it? · first to seven' }
  ask() { return pairQuestion(FAMOUS, w => `${w} and…?`) }
  drawStatic(ctx) { this.ground(ctx, 'carnival') }
}

export class AnimalClass extends Capitals {
  get hint() { return 'Bird, mammal, reptile, fish…? · first to seven' }
  ask() { return pairQuestion(CLASSES, w => `What is a ${w}?`.replace(/a ([aeiou])/, 'an $1')) }
  drawStatic(ctx) { this.ground(ctx, 'pool') }
}

export class Dances extends Capitals {
  get hint() { return 'Where does the dance come from? · first to seven' }
  ask() { return pairQuestion(DANCES, d => `${d}: from…?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class Ologies extends Capitals {
  get hint() { return 'What is the science about? · first to seven' }
  ask() { return pairQuestion(OLOGIES, o => `${o} is about…?`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class BigCities extends Capitals {
  get hint() { return 'In which country is the city? · first to seven' }
  ask() { return pairQuestion(CITIES, c => `Where is ${c}?`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class HowMany extends Capitals {
  get hint() { return 'How many are there? · first to seven' }
  ask() { return howManyQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class LittleWords extends Capitals {
  get hint() { return 'At, of, on or to? Fill the gap · first to seven' }
  ask() { return formQuestion(LITTLE, t => t) }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class HiddenAnimals extends Capitals {
  get hint() { return 'An animal hides in the word, letter by letter · first to seven' }
  ask() { return hidingQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class ThankYou extends Capitals {
  get hint() { return 'In which language is it thank you? · first to seven' }
  ask() { return pairQuestion(THANKS, t => `${t}!`) }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class OldNames extends Capitals {
  get hint() { return 'What is the place called today? · first to seven' }
  ask() { return pairQuestion(OLD_NAMES, o => `${o} is now…?`) }
  drawStatic(ctx) { this.ground(ctx, 'sea') }
}

export class OddWordOut extends Capitals {
  get hint() { return 'Three belong together, tap the fourth · first to seven' }
  ask() { return oddWordQuestion() }
  drawStatic(ctx) { this.tabletop(ctx, 'room') }
}

export class BridgeWords extends Capitals {
  get hint() { return 'One word ends the first and begins the second: rain-bow-tie · first to seven' }
  ask() { return pairQuestion(BRIDGES, b => b) }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}

export class Festivals extends Capitals {
  get hint() { return 'Where do they celebrate it? · first to seven' }
  ask() { return pairQuestion(FEASTS, f => `${f}: where?`) }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class IntoNouns extends Capitals {
  get hint() { return 'To decide: the decision · first to seven' }
  ask() { return formQuestion(NOUNS, v => `to ${v}: the…?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class UnOrIn extends Capitals {
  get hint() { return 'Which beginning makes the opposite: un-happy, im-possible · first to seven' }
  ask() { return pairQuestion(PREFIXES, w => `The opposite of ${w}?`) }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class Moons extends Capitals {
  get hint() { return 'Round which planet does this moon go? · first to seven' }
  ask() { return pairQuestion(MOONS, m => `${m} goes round…?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class Explorers extends Capitals {
  get hint() { return 'Where did the famous journey go? · first to seven' }
  ask() { return pairQuestion(JOURNEYS, n => `${n} went to…?`) }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class Cheeses extends Capitals {
  get hint() { return 'Where does the cheese come from? · first to seven' }
  ask() { return pairQuestion(CHEESES, c => `${c} comes from…?`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class StarSigns extends Capitals {
  get hint() { return 'What does the star sign show? · first to seven' }
  ask() { return pairQuestion(SIGNS, s => `${s} is the…?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class TwoMeanings extends Capitals {
  get hint() { return 'One word that means both · first to seven' }
  ask() { return pairQuestion(DOUBLES, t => t) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class Trees extends Capitals {
  get hint() { return 'Which tree is it? · first to seven' }
  ask() { return pairQuestion(TREES, t => `${t}: which tree?`) }
  drawStatic(ctx) { this.ground(ctx, 'forest') }
}

export class TeamSize extends Capitals {
  get hint() { return 'How many of a team play at the same time? · first to seven' }
  ask() { return pairQuestion(TEAMS, s => `${s}: how many a side?`) }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class Idioms extends Capitals {
  get hint() { return 'What does the saying mean? · first to seven' }
  ask() { return pairQuestion(IDIOMS, t => `“${t}”`) }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class MusicWords extends Capitals {
  get hint() { return 'What does the music sheet want? · first to seven' }
  ask() { return pairQuestion(SCORES, w => `${w} means…?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class Volcanoes extends Capitals {
  get hint() { return 'Where is the volcano? · first to seven' }
  ask() { return pairQuestion(VOLCANOES, v => `Where is ${v}?`) }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class Firsts extends Capitals {
  get hint() { return 'Who was the first? · first to seven' }
  ask() { return pairQuestion(FIRSTS, t => `First: ${t[0].toLowerCase()}${t.slice(1)}`) }
  drawStatic(ctx) { this.ground(ctx, 'snow') }
}

export class NationalAnimals extends Capitals {
  get hint() { return 'Which country has it as its animal? · first to seven' }
  ask() { return pairQuestion(NATIONAL, a => `${a}: which country?`) }
  drawStatic(ctx) { this.ground(ctx, 'jungle') }
}

export class Phrasal extends Capitals {
  get hint() { return 'One word that says the same · first to seven' }
  ask() { return pairQuestion(PHRASES, p => `“${p}” means…?`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class Prefixes extends Capitals {
  get hint() { return 'How many does the word begin with? · first to seven' }
  ask() { return pairQuestion(COUNTING, p => `${p} means how many?`) }
  drawStatic(ctx) { this.ground(ctx, 'sea') }
}

export class SpaceWhat extends Capitals {
  get hint() { return 'What is it, up there? · first to seven' }
  ask() { return pairQuestion(SPACE, t => `${t}: what is it?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class Winds extends Capitals {
  get hint() { return 'Where does the wind blow? · first to seven' }
  ask() { return pairQuestion(WINDS, w => `Where does the ${w} blow?`) }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class Airports extends Capitals {
  get hint() { return 'Which city does the airport serve? · first to seven' }
  ask() { return pairQuestion(AIRPORTS, a => `${a} airport?`) }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class PastaShapes extends Capitals {
  get hint() { return 'What does the name of the pasta mean? · first to seven' }
  ask() { return pairQuestion(PASTA, p => `${p} means…`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class Odds extends Capitals {
  get hint() { return 'How likely is it? · first to seven' }
  ask() { return pairQuestion(CHANCES, c => c) }
  drawStatic(ctx) { this.ground(ctx, 'arcade') }
}

export class Museums extends Capitals {
  get hint() { return 'Which city is the museum in? · first to seven' }
  ask() { return pairQuestion(MUSEUMS, m => `Where is ${m}?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class ColoursAbroad extends Capitals {
  get hint() { return 'Which colour is it? · first to seven' }
  ask() { return pairQuestion(COLOURS, c => c) }
  drawStatic(ctx) { this.ground(ctx, 'candy') }
}

export class Mythical extends Capitals {
  get hint() { return 'Which creature is it? · first to seven' }
  ask() { return pairQuestion(BEASTS, b => b) }
  drawStatic(ctx) { this.ground(ctx, 'haunted') }
}

export class StateCapitals extends Capitals {
  get hint() { return 'What is the capital of the state? · first to seven' }
  ask() { return pairQuestion(STATES, s => `${s}: the capital?`) }
  drawStatic(ctx) { this.ground(ctx, 'western') }
}

export class GreekLetters extends Capitals {
  get hint() { return 'What is the letter called? · first to seven' }
  ask() { return pairQuestion(GREEK, g => `The letter ${g} is…`) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class Relatives extends Capitals {
  get hint() { return 'Who is it in the family? · first to seven' }
  ask() { return pairQuestion(RELATIVES, r => r) }
  drawStatic(ctx) { this.ground(ctx, 'festival') }
}

export class Bones extends Capitals {
  get hint() { return 'What does the doctor call it? · first to seven' }
  ask() { return pairQuestion(BONES, b => `${b[0].toUpperCase()}${b.slice(1)}`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class Deserts extends Capitals {
  get hint() { return 'In which country is the desert? · first to seven' }
  ask() { return pairQuestion(DESERTS, d => (d === 'Wadi Rum' ? d : `The ${d} Desert`)) }
  drawStatic(ctx) { this.ground(ctx, 'desert') }
}

export class PlantParts extends Capitals {
  get hint() { return 'Which part of the plant is it? · first to seven' }
  ask() { return pairQuestion(PARTS, p => `${p} is a…`.replace(/^(Capers|Cloves) is a/, '$1 are a')) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class NationalFlowers extends Capitals {
  get hint() { return 'Which country does the plant stand for? · first to seven' }
  ask() { return pairQuestion(FLOWERS, f => `${f} stands for…`) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class RomanNames extends Capitals {
  get hint() { return 'What did the Romans call them? · first to seven' }
  ask() { return pairQuestion(ROMANS, g => `${g}, in Rome?`) }
  drawStatic(ctx) { this.ground(ctx, 'courtyard') }
}

export class RadioAlphabet extends Capitals {
  get hint() { return 'Pilots spell with words: which one is it? · first to seven' }
  ask() { return formQuestion(RADIO, l => `${l} on the radio?`) }
  drawStatic(ctx) { this.ground(ctx, 'sky') }
}

export class Anniversaries extends Capitals {
  get hint() { return 'After how many years is that wedding day? · first to seven' }
  ask() { return pairQuestion(ANNIVERSARIES, w => `${w} wedding: after…?`) }
  drawStatic(ctx) { this.tabletop(ctx, 'room') }
}

export class Measures extends Capitals {
  get hint() { return 'What does it measure? · first to seven' }
  ask() { return pairQuestion(MEASURES, m => `${m} measures…`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class Workplaces extends Capitals {
  get hint() { return 'Where do they work? · first to seven' }
  ask() { return pairQuestion(WORKPLACES, w => `${w} works in the…`) }
  drawStatic(ctx) { this.ground(ctx, 'city') }
}

export class FemaleAnimals extends Capitals {
  get hint() { return 'What is she called? · first to seven' }
  ask() { return pairQuestion(COUPLES, m => `Mr ${m} and Mrs…?`) }
  drawStatic(ctx) { this.ground(ctx, 'meadow') }
}

export class SportsTalk extends Capitals {
  get hint() { return 'In which sport do you hear it? · first to seven' }
  ask() { return pairQuestion(SPORT_TALK, w => `“${w[0].toUpperCase()}${w.slice(1)}”: which sport?`) }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class StarPictures extends Capitals {
  get hint() { return 'The stars have Latin names · what do they show? · first to seven' }
  ask() { return pairQuestion(STAR_PICTURES, w => `The stars of ${w}?`) }
  drawStatic(ctx) { this.ground(ctx, 'space') }
}

export class ColourNames extends Capitals {
  get hint() { return 'Which plain colour is it? · first to seven' }
  ask() { return pairQuestion(COLOUR_NAMES, w => `${w} is a kind of…`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class WearIt extends Capitals {
  get hint() { return 'Where on the body does it go? · first to seven' }
  ask() { return pairQuestion(WEAR, w => `Where do you wear ${w}?`) }
  drawStatic(ctx) { this.ground(ctx, 'carnival') }
}

export class WhichDoctor extends Capitals {
  get hint() { return 'What do they look after? · first to seven' }
  ask() { return pairQuestion(DOCTORS, w => `You see ${w} for your…`) }
  drawStatic(ctx) { this.ground(ctx, 'lab') }
}

export class OnBoard extends Capitals {
  get hint() { return 'What is it called on land? · first to seven' }
  ask() { return pairQuestion(ON_BOARD, w => `The ${w} of a ship is the…`) }
  drawStatic(ctx) { this.ground(ctx, 'sea') }
}

export class KitchenChemistry extends Capitals {
  get hint() { return 'What does a chemist write for it? · first to seven' }
  ask() { return pairQuestion(FORMULAS, f => `${f}?`) }
  drawStatic(ctx) { this.ground(ctx, 'kitchen') }
}

export class HeadToToe extends Capitals {
  get hint() { return 'A part of the body hides in the word, letter by letter · first to seven' }
  ask() { return bodyQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'gym') }
}

export class HostCities extends Capitals {
  get hint() { return 'Where were the Summer Games? · first to seven' }
  ask() { return pairQuestion(HOSTS, y => `Summer Games of ${y}?`) }
  drawStatic(ctx) { this.ground(ctx, 'stage') }
}

export class SameBothWays extends Capitals {
  get hint() { return 'One of the four words reads the same from both ends · first to seven' }
  ask() { return bothWaysQuestion() }
  drawStatic(ctx) { this.ground(ctx, 'lake') }
}
