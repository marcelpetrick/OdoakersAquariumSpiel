// SPDX-FileCopyrightText: 2026 Marcel Petrick <mail@marcelpetrick.it>
// SPDX-License-Identifier: GPL-3.0-or-later

/**
 * Every word a player reads. German is the game's language; English exists so the texts stay
 * separate from the code and more languages can follow. `{name}` placeholders are filled by `t()`.
 */
const de = {
  title: 'Odoakers Aquarium',
  'error.noWebgl': 'Dieses Gerät kann das Aquarium leider nicht zeigen. Bitte probiere einen anderen Browser.',
  'btn.feed': 'Füttern',
  'btn.treat': 'Leckerli',
  'btn.red': 'Rotes Futter',
  'btn.clean': 'Putzen',
  'btn.water': 'Wasser',
  'btn.shop': 'Laden',
  'btn.zoomIn': 'Näher',
  'btn.zoomOut': 'Weiter weg',
  'btn.soundOn': 'Ton an',
  'btn.soundOff': 'Ton aus',
  'btn.menu': 'Menü',
  'hud.coins': 'Münzen',
  'hud.clean': 'Sauberkeit',
  'hud.water': 'Wasser',
  'hud.happy': 'Stimmung',
  'animal.crab': 'Krebs',
  'animal.crabNice': 'Lieber Krebs',
  'animal.crabThief': 'Frecher Krebs',
  'animal.fish': 'Fisch',
  'animal.turtle': 'Schildkröte',
  'shop.title': 'Laden',
  'shop.close': 'Fertig',
  'shop.buy': 'Kaufen',
  'shop.sell': 'Verkaufen',
  'sell.empty': 'Noch keine Tiere zum Verkaufen.',
  'sell.age': '{minutes} Min.',
  'sell.confirm': 'Nochmal tippen!',
  'sell.hint': 'Ältere Tiere, die viel gefressen haben, sind mehr wert.',
  'hud.allowance': 'Nächste Münze',
  'hint.sold': 'Verkauft! +{coins} Münzen',
  'shop.food': 'Futter',
  'shop.eggs': 'Eier',
  'shop.decor': 'Deko',
  'shop.pellet': '5× Futter',
  'shop.treat': 'Leckerli',
  'shop.red': 'Rotes Futter',
  'shop.crabEgg': 'Krebs-Ei',
  'shop.fishEgg': 'Fisch-Ei',
  'shop.turtleEgg': 'Schildkröten-Ei',
  'shop.plant': 'Pflanze',
  'shop.rock': 'Stein',
  'shop.shell': 'Muschel',
  'shop.chest': 'Schatztruhe',
  'shop.castle': 'Burg',
  'menu.title': 'Menü',
  'menu.newGame': 'Neues Spiel',
  'menu.confirm': 'Wirklich neu anfangen? Alle Tiere sind dann weg.',
  'menu.yes': 'Ja, neu anfangen',
  'menu.no': 'Nein, weiterspielen',
  'menu.close': 'Weiterspielen',
  'menu.hotkeys': 'Tasten: F Füttern · L Leckerli · R Rotes Futter · P Putzen · W Wasser · E Laden · M Ton · +/− Zoom',
  'hatched.crab': 'Ein Krebs ist geschlüpft!',
  'hatched.fish': 'Ein Fisch ist geschlüpft!',
  'hatched.turtle': 'Eine Schildkröte ist geschlüpft!',
  'hint.eggLaid': 'Juhu, ein neues Ei!',
  'hint.noStock': 'Kein {food} mehr – ab in den Laden!',
  'hint.noMoney': 'Dafür reichen die Münzen noch nicht.',
  'hint.full': 'Dafür ist kein Platz mehr im Aquarium.',
  'hint.thief': 'Ein frecher Krebs klaut Futter! Rotes Futter vertreibt ihn.',
  'hint.fled': 'Die frechen Krebse laufen weg!',
  'hint.cleaned': 'Blitzblank!',
  'hint.water': 'Frisches Wasser!',
  'hint.bought': 'Gekauft: {item}',
  'died.crab': 'Oh nein! Ein Krebs ist gestorben.',
  'died.fish': 'Oh nein! Ein Fisch ist gestorben.',
  'died.turtle': 'Oh nein! Eine Schildkröte ist gestorben.',
  'warn.hungry': 'Die Tiere haben Hunger!',
  'warn.dirty': 'Das Aquarium ist schmutzig!',
  'warn.murky': 'Das Wasser ist trüb!',
  'warn.verySad': 'Ein Tier ist sehr traurig – schnell kümmern!',
  'food.pellet': 'Futter',
  'food.treat': 'Leckerli',
  'food.red': 'rotes Futter',
} as const;

export type TextKey = keyof typeof de;
export type Language = 'de' | 'en';

const en: Record<TextKey, string> = {
  title: "Odoaker's Aquarium",
  'error.noWebgl': 'This device cannot show the aquarium, sorry. Please try another browser.',
  'btn.feed': 'Feed',
  'btn.treat': 'Treat',
  'btn.red': 'Red food',
  'btn.clean': 'Clean',
  'btn.water': 'Water',
  'btn.shop': 'Shop',
  'btn.zoomIn': 'Closer',
  'btn.zoomOut': 'Further',
  'btn.soundOn': 'Sound on',
  'btn.soundOff': 'Sound off',
  'btn.menu': 'Menu',
  'hud.coins': 'Coins',
  'hud.clean': 'Cleanliness',
  'hud.water': 'Water',
  'hud.happy': 'Mood',
  'animal.crab': 'crab',
  'animal.crabNice': 'Nice crab',
  'animal.crabThief': 'Cheeky crab',
  'animal.fish': 'fish',
  'animal.turtle': 'turtle',
  'shop.title': 'Shop',
  'shop.close': 'Done',
  'shop.buy': 'Buy',
  'shop.sell': 'Sell',
  'sell.empty': 'No animals to sell yet.',
  'sell.age': '{minutes} min',
  'sell.confirm': 'Tap again!',
  'sell.hint': 'Older animals that ate a lot are worth more.',
  'hud.allowance': 'Next coin',
  'hint.sold': 'Sold! +{coins} coins',
  'shop.food': 'Food',
  'shop.eggs': 'Eggs',
  'shop.decor': 'Decoration',
  'shop.pellet': '5× food',
  'shop.treat': 'Treat',
  'shop.red': 'Red food',
  'shop.crabEgg': 'Crab egg',
  'shop.fishEgg': 'Fish egg',
  'shop.turtleEgg': 'Turtle egg',
  'shop.plant': 'Plant',
  'shop.rock': 'Rock',
  'shop.shell': 'Shell',
  'shop.chest': 'Treasure chest',
  'shop.castle': 'Castle',
  'menu.title': 'Menu',
  'menu.newGame': 'New game',
  'menu.confirm': 'Really start again? All animals will be gone.',
  'menu.yes': 'Yes, start again',
  'menu.no': 'No, keep playing',
  'menu.close': 'Keep playing',
  'menu.hotkeys': 'Keys: F feed · L treat · R red food · P clean · W water · E shop · M sound · +/− zoom',
  'hatched.crab': 'A crab hatched!',
  'hatched.fish': 'A fish hatched!',
  'hatched.turtle': 'A turtle hatched!',
  'hint.eggLaid': 'Hooray, a new egg!',
  'hint.noStock': 'No {food} left – off to the shop!',
  'hint.noMoney': 'Not enough coins for that yet.',
  'hint.full': 'There is no room left in the tank.',
  'hint.thief': 'A cheeky crab is stealing food! Red food chases it away.',
  'hint.fled': 'The cheeky crabs run away!',
  'hint.cleaned': 'Sparkling clean!',
  'hint.water': 'Fresh water!',
  'hint.bought': 'Bought: {item}',
  'died.crab': 'Oh no! A crab died.',
  'died.fish': 'Oh no! A fish died.',
  'died.turtle': 'Oh no! A turtle died.',
  'warn.hungry': 'The animals are hungry!',
  'warn.dirty': 'The tank is dirty!',
  'warn.murky': 'The water is cloudy!',
  'warn.verySad': 'An animal is very sad – quick, look after it!',
  'food.pellet': 'food',
  'food.treat': 'treats',
  'food.red': 'red food',
};

export const CATALOGUES: Record<Language, Record<TextKey, string>> = { de, en };

let current: Language = 'de';

/** German unless `?lang=en` asks for English. */
export function languageFrom(search: string): Language {
  return new URLSearchParams(search).get('lang') === 'en' ? 'en' : 'de';
}

export function setLanguage(language: Language): void {
  current = language;
}

export function language(): Language {
  return current;
}

/** The text for `key` with `{name}` placeholders filled in. */
export function t(key: TextKey, params: Record<string, string | number> = {}): string {
  return CATALOGUES[current][key].replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
