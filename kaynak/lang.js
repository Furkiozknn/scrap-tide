import { save } from './core.js';
// Every word of the game, Turkish and English.
export const T = {
  tr: {
    play: 'OYNA', cont: 'DEVAM', fresh: 'Baştan', look: 'Minyatürü gez', diff: ['Kolay', 'Orta', 'Zor'], tide: 'DALGA', boss: 'KALE!', endless: 'Sonsuz dalga', best: 'En iyi',
    rule: t => (t ? 'Dokun, ateş et. Gemiyi batırma!' : 'Tıkla, ateş et. Gemiyi batırma!'), tap: t => (t ? 'DOKUN!' : 'TIKLA!'), hold: 'Basılı tut: durmadan ateş',
    now: 'ŞİMDİ VUR!',
    sub: { raft: 'Akıncılar geliyor!', runner: 'Hızlılar! Fıçıyı patlat!', balloon: 'Balonlar bomba atar!', iron: 'Zırhlıya üç atış!', drill: 'Matkaplar suyun altında!', mix: 'Hepsi birden!', boss: 'Ağzı açılınca vur!', end: 'Sonu yok!' },
    sharkTip: 'Köpek balığını çağır!', volleyTip: 'Ocak doldu: yaylım ateşi!', shut: 'Ağzı kapalı!', pick: 'BİRİNİ SEÇ', plate: 'Bir zırh onarıldı', clean: 'TERTEMİZ!',
    cards: { reload: ['Hızlı Dolum', 'Toplar daha sık atar'], big: ['Koca Mermi', 'Patlama büyür'], armor: ['Yedek Zırh', 'İki zırh onarır, bir yer açar'], shark: ['Aç Köpek Balığı', 'Daha çabuk döner'], bite: ['İki Lokma', 'Köpek balığı iki kez ısırır'], furnace: ['Kızgın Ocak', 'Hurda ocağı çabuk doldurur'], gunner: ['Nişancı Tayfa', 'Tayfa kendi ateş eder'], pilot: ['Bombacı Pilot', 'Helikopter bomba atar'], powder: ['Barut Yükü', 'Vurulan akıncı patlar'], tar: ['Zift', 'Akıncılar yavaşlar'] },
    sunk: 'BATTIK!', retry: 'TEKRAR', home: 'Ana ekran', win: 'KALE DÜŞTÜ!', winSub: 'Hurda bizim!', again: 'YENİDEN', more: 'SONSUZ DALGA', score: 'Puan', pause: 'MOLA', resume: 'DEVAM', calm: 'Sarsıntı', on: 'açık', off: 'kapalı', sinks: n => (n ? n + ' kez battın' : 'Hiç batmadın!'), record: 'YENİ REKOR!',
    tip: { sound: 'Ses', full: 'Tam ekran', lang: 'Dil', foundry: 'Dökümhane', ship: 'Gemi', fortress: 'Kale', shark: 'Köpek balığını izle', all: 'Tüm şişe', storm: 'Fırtına', volley: 'Yaylım ateşi', over: 'Tam gaz', flare: 'İşaret fişeği', leap: 'Köpek balığı', swell: 'Dalga', clear: 'Temizle', play: 'Oynat / durdur', speed: 'Hız', time: 'Zaman', orbit: 'Kendi dönsün', day: 'Gündüz / gece', hide: 'Gizle', back: 'Geri', pause: 'Mola' },
    load: 'Şişe dolduruluyor', noGl: 'Tarayıcın WebGL 2 açamadı. Başka bir tarayıcıyla dene.', hidden: 'Göster: H ya da dokun',
  },
  en: {
    play: 'PLAY', cont: 'CONTINUE', fresh: 'Start over', look: 'Explore the bottle', diff: ['Easy', 'Normal', 'Hard'], tide: 'TIDE', boss: 'THE FORTRESS!', endless: 'Endless tide', best: 'Best',
    rule: t => (t ? 'Tap to fire. Keep the ship afloat!' : 'Click to fire. Keep the ship afloat!'), tap: t => (t ? 'TAP!' : 'CLICK!'), hold: 'Hold to keep firing',
    now: 'FIRE NOW!',
    sub: { raft: 'Raiders incoming!', runner: 'Fast ones! Blow the barrel!', balloon: 'Balloons drop bombs!', iron: 'Ironclads take three hits!', drill: 'Drills under the water!', mix: 'All of them at once!', boss: 'Hit it when the mouth opens!', end: 'There is no end!' },
    sharkTip: 'Call the shark!', volleyTip: 'Furnace full: fire a volley!', shut: 'Mouth shut!', pick: 'PICK ONE', plate: 'One plate repaired', clean: 'SPOTLESS!',
    cards: { reload: ['Fast Reload', 'Guns fire more often'], big: ['Big Shells', 'Bigger blasts'], armor: ['Spare Plates', 'Repairs two, adds a slot'], shark: ['Hungry Shark', 'Comes back sooner'], bite: ['Double Bite', 'The shark bites twice'], furnace: ['Hot Furnace', 'Scrap fills it faster'], gunner: ['Deck Gunner', 'Fires on his own'], pilot: ['Bomber Pilot', 'The helicopter drops bombs'], powder: ['Powder Load', 'Sunk raiders explode'], tar: ['Tar', 'Raiders slow down'] },
    sunk: 'WE SANK!', retry: 'RETRY', home: 'Main screen', win: 'THE FORTRESS FELL!', winSub: 'The scrap is ours!', again: 'PLAY AGAIN', more: 'ENDLESS TIDE', score: 'Score', pause: 'PAUSED', resume: 'RESUME', calm: 'Screen shake', on: 'on', off: 'off', sinks: n => (n ? 'Sank ' + n + (n > 1 ? ' times' : ' time') : 'Never sank!'), record: 'NEW RECORD!',
    tip: { sound: 'Sound', full: 'Fullscreen', lang: 'Language', foundry: 'Foundry', ship: 'Ship', fortress: 'Fortress', shark: 'Follow the shark', all: 'Whole bottle', storm: 'Storm', volley: 'Volley', over: 'Overdrive', flare: 'Flares', leap: 'Shark', swell: 'Swell', clear: 'Clear', play: 'Play / pause', speed: 'Speed', time: 'Timeline', orbit: 'Auto orbit', day: 'Day / night', hide: 'Hide', back: 'Back', pause: 'Pause' },
    load: 'Filling the bottle', noGl: 'Your browser could not start WebGL 2. Please try another one.', hidden: 'Show: H or tap',
  },
};
export const L = () => T[save.lang] || T.en;
