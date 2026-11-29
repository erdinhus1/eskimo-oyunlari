// 9 oyunun tanıtım bilgileri (kitaplardaki ve çizgi romanlardaki kurallara göre).
export const GAMES = [
  { id: 'bench-reach', icon: '🪑', title: 'Bench Reach', bg: 0xcfe6f5, model: 'bench-reach', comic: 'bench-reach',
    rules: {
      tr: 'Bir kişi seni bankta dizlerinden tutar. Aşağı eğilip tahta bloğu baskı uygulamadan olabildiğince uzağa koyarsın. Blok düşerse ya da baskı uygulanırsa deneme sayılır. 3 hakkın var, rakibini geç!',
      en: 'A helper holds your legs on a bench. Lean down and place the wooden block as far out as you can without pressing on it. A dropped block or pressure counts as an attempt. You get 3 tries — beat your rival!' },
    how: { tr: 'Basılı tut: öne eğil. Bırak: bloğu koy. Çok eğilirsen dengeyi kaybedersin!', en: 'Hold: lean forward. Release: place the block. Lean too far and you tip over!' } },
  { id: 'ear-lift', icon: '👂', title: 'Ear Lift', bg: 0xd8d2c4, model: 'ear-lift',
    rules: {
      tr: 'Ağırlık kulağına ilmikle asılır (5, 10 ve 15 libre). İşaretle ağırlığı yerden kaldırıp kulağının izin verdiği kadar uzağa yürürsün. Ağırlık yere değerse ya da düşerse mesafe ölçülür; en ağır ağırlığı en uzağa taşıyan kazanır.',
      en: 'A weight hangs from a loop on your ear (5, 10 and 15 lb). Walk forward carrying it as far as your ear allows. When the weight touches the floor or drops, the distance is measured — the heaviest weight carried farthest wins.' },
    how: { tr: 'Sol ve Sağ adım düğmelerine sırayla, düzenli bir ritimle bas. Çok hızlı: ağırlık sallanır. Çok yavaş: kulak yorulur.', en: 'Tap Left and Right steps alternately in a steady rhythm. Too fast: the weight swings. Too slow: your ear tires.' } },
  { id: 'hand-pull', icon: '🪢', title: 'Hand Pull', bg: 0xe3dccf, model: 'hand-pull',
    rules: {
      tr: 'İki küçük boynuz parçasının ortasından ip geçirilmiştir. Karşılıklı oturan oyuncular boynuzları tutar; işaretle kolunu yavaş ve sürekli çeker, rakip kolu tamamen uzanana ya da dengesini kaybedene kadar. Her el için üç deneme yapılır.',
      en: 'Two small antler handles are joined by a thong. Seated face to face, players grab the handles and pull slowly and steadily until the opponent\'s arm is fully extended or he is pulled off balance. Three tries for each hand.' },
    how: { tr: 'Çek düğmesine hızlıca art arda bas. Rakip de çeker!', en: 'Tap the Pull button quickly. Your opponent pulls back!' } },
  { id: 'imilugtaq', icon: '💿', title: 'Imilugtaq', bg: 0x1d3550, model: 'imilugtaq',
    rules: {
      tr: 'Karibu boynuzundan küçük bir diskin iki deliğinden ip geçirilir, uçlar birleştirilir. Disk önce ileri ya da geri döndürülür, sonra uçlar dışa çekilerek ip gerilir. Disk dönerken vınlayan bir ses çıkarır.',
      en: 'A small caribou-antler disc has two holes with a string threaded through and tied at the ends. Spin the disc, then pull the ends outward to tighten the string. The disc whirrs as it spins.' },
    how: { tr: 'İpler en çok büküldüğünde ÇEK\'e bas ve basılı tut; ipler düzleşince bırak. Ritmi tutturup diski vınlat!', en: 'Press and hold PULL when the strings are most twisted; let go when they straighten. Keep the rhythm to keep it whirring!' } },
  { id: 'nuqluqtuk', icon: '🎯', title: 'Nuqluqtuk', bg: 0x2b3b4a, model: 'nuqluqtuk',
    rules: {
      tr: 'Delikli, iğ biçimli bir boynuz parça tavandan asılıdır. Oyuncular daire olup yaklaşık 60 cm\'lik mızraklarla aynı anda deliğe saplamaya çalışır; mızrakların çarpması tıkırtı yapar ve iği döndürür. Mızrağını deliğe sokan puan alır.',
      en: 'A spindle-shaped antler piece with a hole hangs from the ceiling. Players in a circle try to spear the hole all at once with 2-foot spears; the clicking spears keep it spinning. Whoever gets a spear in the hole scores a point.' },
    how: { tr: 'Mızrağı sürükleyerek nişan al. Delik sana dönünce SAPLA! Önce 3 puana ulaşan kazanır.', en: 'Drag to aim the spear. THRUST when the hole faces you! First to 3 points wins.' } },
  { id: 'ijuttaut', icon: '🧊', title: 'Ijuttaut', bg: 0xbfe6ff, comic: 'ijuttaut',
    rules: {
      tr: 'Buz üzerinde oynanır. İki oyuncu karşı karşıya geçer ve kamçılarıyla buzun üzerindeki topa vurup topu ilerletmeye çalışır. Topu rakibin çizgisinin ardına geçiren kazanır.',
      en: 'Played on ice. Two players face each other and use whips to hit the ball and drive it forward. The player who drives the ball past the opponent\'s line wins.' },
    how: { tr: 'Önce GÜÇ ölçeri, sonra YÖN ölçeri ortadayken dokun. İkisi de tam isabetli olursa top uzağa gider.', en: 'Tap to stop the POWER meter, then the AIM meter. Perfect timing sends the ball far.' } },
  { id: 'stick-jump', icon: '🦘', title: 'Stick Jump', bg: 0xdff3c8, comic: 'stick-jump',
    rules: {
      tr: 'Ayaklar bitişik, sopa önde tutulur. Sopayı bırakmadan üstünden atlanır, inince geriye doğru yeniden atlanır. Her atlayışta eller sopa üzerinde 2 inç yaklaştırılır. Eller birleşince oyuncu iki kol arasındaki boşluktan atlamalıdır.',
      en: 'Feet together, hold the stick in front. Jump over it without letting go, then jump back. Each jump the hands move 2 inches closer. When the hands meet, jump through the gap between the arms.' },
    how: { tr: 'Atlama düğmesine yeşil bölgedeyken bas. Eller yaklaştıkça bölge daralır!', en: 'Press JUMP while the marker is in the green zone. The zone narrows as the hands close in!' } },
  { id: 'twist-around-stick', icon: '🌀', title: 'Twist Around Stick', bg: 0xffe2a8, comic: 'twist-around-stick',
    rules: {
      tr: 'Oyuncu sopanın iki ucundan tutar, sopayı yere değdirerek uzanır; sonra sopayı tersten tutup geriye uzanır. Sopayı yerde sabit tutarak etrafında yavaşça döner; ayaklar yer değiştirmez. Başarılı olursa eller yaklaştırılır. Eller en yakınken dönen kazanır.',
      en: 'Hold both ends of the stick and reach forward, then turn around it slowly while the stick stays planted and the feet stay put. If you succeed the hands move closer. The player who turns with the hands closest wins.' },
    how: { tr: 'DÖN düğmesini basılı tut, dengen kayarsa SOL / SAĞ ile düzelt.', en: 'Hold TURN; if you start to tip, correct with LEFT / RIGHT.' } },
  { id: 'tunummijuk', icon: '🦵', title: 'Tunummijuk', bg: 0xffd9e6, comic: 'tunummijuk',
    rules: {
      tr: 'İki oyuncu yere çizilen iki çizginin arasına sırt sırta verip dizlerini kırarak oturur. Bacak gücüyle birbirlerini çizginin dışına itmeye çalışır. Rakibi çizginin dışına çıkaran kazanır.',
      en: 'Two players sit back to back between two lines on the ground with knees bent. Using leg strength they push each other toward the line. Whoever pushes the opponent over the line wins.' },
    how: { tr: 'SOL ve SAĞ bacak düğmelerine sırayla hızlı bas — sırayla basmak daha güçlü iter!', en: 'Tap LEFT and RIGHT leg alternately and fast — alternating pushes harder!' } },
];

export const UI = {
  tr: { play: 'Oyna', start: 'Başla', again: 'Tekrar', exit: 'Çık', win: 'Kazandın! 🎉', lose: 'Kaybettin', draw: 'Berabere', rules: 'Kurallar', how: 'Nasıl oynanır', score: 'Skor', best: 'En iyi', games: 'Oyunlar', loading: 'Yükleniyor…' },
  en: { play: 'Play', start: 'Start', again: 'Again', exit: 'Exit', win: 'You win! 🎉', lose: 'You lose', draw: 'Draw', rules: 'Rules', how: 'How to play', score: 'Score', best: 'Best', games: 'Games', loading: 'Loading…' },
};
