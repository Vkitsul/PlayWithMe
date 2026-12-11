// Word quizzes on the Clock Time scene: a prompt and four answers, one right. Capitals, Opposites, Baby Animals and
// Spelling Bee each pick from their own list; wrong answers come from the other entries (or, for spelling, from
// common misspellings), so there is only ever one right one.

import { C, label } from '../draw.js'
import { ClockTime } from './clocktime.js'

export const CAPITALS = [['France', 'Paris'], ['Italy', 'Rome'], ['Spain', 'Madrid'], ['Germany', 'Berlin'], ['Portugal', 'Lisbon'], ['Greece', 'Athens'], ['Austria', 'Vienna'], ['Hungary', 'Budapest'], ['Poland', 'Warsaw'], ['Ireland', 'Dublin'], ['Norway', 'Oslo'], ['Sweden', 'Stockholm'], ['Finland', 'Helsinki'], ['Denmark', 'Copenhagen'], ['Russia', 'Moscow'], ['Ukraine', 'Kyiv'], ['Egypt', 'Cairo'], ['Kenya', 'Nairobi'], ['Japan', 'Tokyo'], ['China', 'Beijing'], ['India', 'New Delhi'], ['Thailand', 'Bangkok'], ['Peru', 'Lima'], ['Chile', 'Santiago'], ['Cuba', 'Havana'], ['Canada', 'Ottawa'], ['Australia', 'Canberra'], ['Turkey', 'Ankara'], ['Belgium', 'Brussels'], ['the Netherlands', 'Amsterdam'], ['Switzerland', 'Bern'], ['Czechia', 'Prague'], ['Iceland', 'Reykjavik'], ['Morocco', 'Rabat'], ['Nigeria', 'Abuja'], ['Ghana', 'Accra'], ['Vietnam', 'Hanoi'], ['South Korea', 'Seoul'], ['Indonesia', 'Jakarta'], ['the Philippines', 'Manila'], ['Iran', 'Tehran'], ['Iraq', 'Baghdad'], ['Brazil', 'Brasília'], ['Colombia', 'Bogotá'], ['Venezuela', 'Caracas'], ['Romania', 'Bucharest'], ['Bulgaria', 'Sofia'], ['Serbia', 'Belgrade'], ['Croatia', 'Zagreb'], ['New Zealand', 'Wellington'], ['Pakistan', 'Islamabad'], ['Saudi Arabia', 'Riyadh'], ['the UK', 'London'], ['the USA', 'Washington']]

export const OPPOSITES = [['hot', 'cold'], ['tall', 'short'], ['early', 'late'], ['full', 'empty'], ['wet', 'dry'], ['loud', 'quiet'], ['heavy', 'light'], ['push', 'pull'], ['win', 'lose'], ['rich', 'poor'], ['thick', 'thin'], ['day', 'night'], ['first', 'last'], ['inside', 'outside'], ['above', 'below'], ['always', 'never'], ['buy', 'sell'], ['laugh', 'cry'], ['open', 'closed'], ['clean', 'dirty'], ['asleep', 'awake'], ['smooth', 'rough'], ['friend', 'enemy'], ['give', 'take'], ['wide', 'narrow'], ['deep', 'shallow'], ['tight', 'loose'], ['true', 'false'], ['north', 'south'], ['east', 'west']]

export const BABIES = [['cat', 'kitten'], ['dog', 'puppy'], ['cow', 'calf'], ['horse', 'foal'], ['sheep', 'lamb'], ['goat', 'kid'], ['pig', 'piglet'], ['duck', 'duckling'], ['frog', 'tadpole'], ['kangaroo', 'joey'], ['bear', 'cub'], ['swan', 'cygnet'], ['owl', 'owlet'], ['goose', 'gosling'], ['eagle', 'eaglet']]

export const SPELLING = [['necessary', 'necesary', 'neccessary', 'necessery'], ['separate', 'seperate', 'separete', 'saperate'], ['definitely', 'definately', 'definitly', 'defenitely'], ['receive', 'recieve', 'receve', 'receeve'], ['believe', 'beleive', 'belive', 'beleave'], ['friend', 'freind', 'frend', 'friand'], ['weird', 'wierd', 'weerd', 'wiered'], ['tomorrow', 'tommorow', 'tomorow', 'tommorrow'], ['beautiful', 'beautifull', 'beutiful', 'beatiful'], ['library', 'libary', 'liberry', 'librery'], ['February', 'Febuary', 'Februery', 'Febrary'], ['Wednesday', 'Wensday', 'Wednesdey', 'Wedensday'], ['calendar', 'calender', 'calandar', 'calander'], ['island', 'iland', 'ilsand', 'islend'], ['knowledge', 'knowlege', 'nowledge', 'knowledg'], ['rhythm', 'rythm', 'rhythym', 'rythym'], ['truly', 'truely', 'truley', 'trully'], ['argument', 'arguement', 'argumant', 'arguemant'], ['government', 'goverment', 'govermant', 'governmant'], ['address', 'adress', 'addres', 'adresss'], ['across', 'accross', 'acros', 'acrross'], ['until', 'untill', 'untile', 'untel'], ['foreign', 'foriegn', 'foreing', 'forein'], ['science', 'sciense', 'sience', 'scence'], ['ceiling', 'cieling', 'celing', 'ceilling'], ['occasion', 'ocassion', 'occassion', 'ocasion'], ['restaurant', 'restaraunt', 'resturant', 'restaurent']]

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
  return { text: ask(q), ...four(a, list.map(p => p[1]).filter(x => x !== a), random) }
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
    label(ctx, this.q.text, p.x, p.y, this.q.text.length > 22 ? 22 : 28, { angle: a, fill: C.yellow })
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
