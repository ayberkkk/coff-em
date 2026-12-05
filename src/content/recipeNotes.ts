// Web rehberindeki en çok aranan tarifler için ek içerik: "Kısaca" (sorunun doğrudan cevabı)
// ve sık yapılan hatalar. Uygulama kullanmaz; yalnızca /rehber/tarif/<id>/ sayfalarında görünür.
// İçeriği değiştirince src/content/dates.ts → `updated`'a tarifin id'sini ve tarihi yaz.

export interface RecipeMistake {
  /** Ne oluyor (kullanıcının gördüğü belirti) */
  problem: string;
  /** Neden olur ve nasıl düzelir */
  fix: string;
}

export interface RecipeNotes {
  /** 2-4 cümle: tarifin özü, oran ve püf noktası */
  intro: string;
  mistakes: RecipeMistake[];
}

export const recipeNotes: Record<string, RecipeNotes> = {
  'turk-kahvesi': {
    intro:
      'Bir fincan Türk kahvesi için 7 gram (bir tepeleme tatlı kaşığı) çok ince çekilmiş kahve ve 70 ml soğuk su yeterli. ' +
      'Kahveyi soğuk suyla cezvede karıştır, sonra kaşığı bırak ve en kısık ateşte 3-4 dakika ısıt. ' +
      'Köpük kabarınca kaynatmadan ocaktan al: köpüğün güzel olması ateşin kısıklığına ve sabra bağlı.',
    mistakes: [
      { problem: 'Köpük yok ya da hemen sönüyor.', fix: 'Kahve kaynamış ya da ateş yüksek. En kısık ateşi kullan, kabarmaya başladığı an al. Bayat kahve de köpürmez; kapalı kapta sakla, açılan paketi 2-3 haftada bitir.' },
      { problem: 'Tadı acı ve yanık.', fix: 'Kaynamış kahve acılaşır. Bir de cezve fincan sayısına göre büyükse kahve ince bir tabakada çabuk ısınır; tek fincan için küçük cezve kullan.' },
      { problem: 'Ağızda telve kalıyor.', fix: 'Fincanı servis etmeden önce bir dakika dinlendir ki telve dibe çöksün. Son yudumu içme.' },
      { problem: 'Kahve sulu ve yavan.', fix: 'Oranı kontrol et: fincan başına 7 g kahve. Göz kararı konan yarım kaşık çoğu zaman yetmez.' },
    ],
  },
  v60: {
    intro:
      'V60 için 15 gram orta-ince çekilmiş kahveye 250 ml, yaklaşık 93°C su kullan; oran 1:16 civarında. ' +
      'Önce 30 ml suyla 40 saniye "bloom" yap, sonra suyu iki seferde küçük dairelerle dök. ' +
      'Bütün demleme 3 dakika civarında bitmeli; süre, öğütmenin doğru olup olmadığını gösteren en iyi işaret.',
    mistakes: [
      { problem: 'Süzülme 4 dakikayı geçiyor, kahve acı ve kuru.', fix: 'Öğütme fazla ince. Bir kademe kalınlaştır. Filtrenin kenarına su dökmek de akışı bozar; ortadan dışa doğru dök.' },
      { problem: 'Süzülme 2 dakikada bitiyor, kahve ekşi ve sulu.', fix: 'Öğütme fazla kalın ya da su yeterince sıcak değil. Bir kademe incelt, suyu kaynattıktan sonra 30 saniyeden fazla bekletme.' },
      { problem: 'Kâğıt tadı geliyor.', fix: 'Filtreyi kahveyi koymadan önce sıcak suyla ıslat ve o suyu dök.' },
      { problem: 'Her seferinde farklı tat.', fix: 'Göz kararı yerine terazi kullan: 15 g kahve, 250 g su. Teraziyi kahveyi koyduktan sonra sıfırla.' },
    ],
  },
  'french-press': {
    intro:
      'French press için 20 gram kalın çekilmiş kahveye 300 ml, kaynadıktan 30 saniye sonraki suyu dök; oran 1:15. ' +
      'Kapağı kapat, 4 dakika beklet, yüzeydeki kabuğu kır, sonra pistonu yavaşça bastır. ' +
      'Kahveyi hemen başka bir kaba aktar: telveyle temas sürdükçe demlenme de sürer ve kahve acılaşır.',
    mistakes: [
      { problem: 'Fincanda çamur gibi telve var.', fix: 'Öğütme fazla ince. French press için iri, deniz tuzu kalınlığında çekim gerekir. Pistonu da sert bastırma; yavaş bastırınca telve kalkmaz.' },
      { problem: 'Kahve acı.', fix: 'Demlikte bekletilmiş. Dört dakika sonunda bastır ve hepsini hemen fincana ya da termosa aktar.' },
      { problem: 'Kahve sulu ve yavan.', fix: 'Kahve az ya da su soğuk. 300 ml suya 20 g kahve koy; daha gövdeli istersen 22 g.' },
      { problem: 'Piston zor iniyor.', fix: 'İnce telve süzgeci tıkıyor. Biraz daha kalın çek, süzgeci sökerek yıka.' },
    ],
  },
  'moka-pot': {
    intro:
      'Moka pot için hazneyi önceden ısıtılmış suyla valfin hemen altına kadar doldur ve huniyi yaklaşık 17 gram, espressodan biraz kalın çekilmiş kahveyle bastırmadan doldur. ' +
      'Orta-kısık ateşte kahve bal kıvamında akmaya başlar; rengi açılıp fokurdama duyulunca ocaktan al. ' +
      'Sıcak su ve erken almak, moka potun meşhur acılığını önleyen iki şey.',
    mistakes: [
      { problem: 'Kahve acı ve metalik.', fix: 'Hazneye soğuk su konmuş: kahve ısınma süresince ocakta pişer. Sıcak suyla başla ve fokurdama başlar başlamaz alt hazneyi soğuk suya tut.' },
      { problem: 'Kahve hiç akmıyor ya da valften buhar kaçıyor.', fix: 'Kahve bastırılmış ya da çok ince çekilmiş. Huniyi tepeleme doldur, parmakla düzle ama bastırma; espressodan bir kademe kalın çek.' },
      { problem: 'Kahve sulu.', fix: 'Huni tam dolmamış ya da su valfin üstüne çıkmış. Huniyi tam doldur, suyu valfin altında tut.' },
      { problem: 'Tadında bayat bir yağ var.', fix: 'Moka pot deterjanla yıkanmaz ama her kullanımdan sonra suyla iyice durulanıp kurutulmalı; contayı ve süzgeci ara ara sökerek temizle.' },
    ],
  },
  espresso: {
    intro:
      'Çift shot espresso için 18 gram ince çekilmiş kahveden 25-30 saniyede yaklaşık 36 gram espresso al; oran 1:2. ' +
      'Makineyi ve portafiltreyi en az 15 dakika ısıt, kahveyi düzgün dağıt ve düz bir baskıyla tamp et. ' +
      'Akış süresi öğütmeyi ayarlamak için en iyi rehber: hızlıysa incelt, yavaşsa kalınlaştır.',
    mistakes: [
      { problem: 'Espresso ekşi, ince ve 20 saniyede bitiyor.', fix: 'Az ekstrakte. Öğütmeyi bir kademe incelt ya da dozu 0,5 g artır.' },
      { problem: 'Espresso acı, kuru ve damla damla akıyor.', fix: 'Aşırı ekstrakte. Öğütmeyi kalınlaştır; 30 saniyeyi geçmesin.' },
      { problem: 'Krema yok ya da hemen kayboluyor.', fix: 'Kahve bayat (kavrulma tarihinden 4-5 haftadan eski) ya da makine yeterince ısınmamış. Taze kavrulmuş çekirdek kullan, makineyi tam ısıt.' },
      { problem: 'Kahve bir köşeden fışkırıyor.', fix: 'Kanallaşma: kahve eşit dağılmamış ya da eğik tamp edilmiş. Tamp etmeden önce kahveyi dağıt, baskıyı düz yap.' },
    ],
  },
  'soguk-demleme': {
    intro:
      'Soğuk demleme (cold brew) için 100 gram kalın çekilmiş kahveyi 800 ml soğuk suyla karıştırıp buzdolabında 12-16 saat demle; oran 1:8 ve çıkan şey bir konsantre. ' +
      'Süzdükten sonra 1:1 oranında su ya da sütle incelterek bol buzla servis et. ' +
      'Sıcak su kullanılmadığı için asiditesi düşük, tadı yumuşak ve tatlımsı olur.',
    mistakes: [
      { problem: 'Kahve bulanık ve tortulu.', fix: 'Öğütme fazla ince. Kalın çekim kullan; daha berrak olsun istersen pistonla süzdükten sonra bir de kâğıt filtreden geçir.' },
      { problem: 'Tadı odunsu ve acı.', fix: 'Fazla uzun demlenmiş. 16 saati geçme; süzdükten sonra telveyle bekletme.' },
      { problem: 'Kahve çok sert ya da çok hafif.', fix: 'Konsantre doğrudan içilmez. 1:1 incelterek başla, damak zevkine göre suyu artır ya da azalt.' },
      { problem: 'Birkaç gün sonra tadı bozuldu.', fix: 'Konsantreyi temiz, kapalı bir şişede buzdolabında sakla ve bir hafta içinde bitir.' },
    ],
  },
  aeropress: {
    intro:
      'AeroPress için 15 gram orta-ince çekilmiş kahveye 220 ml, 85-90°C su kullan. ' +
      'Suyu döküp 10 saniye karıştır, pistonu hafifçe yerleştirerek 2 dakika demle, sonra 30 saniyede yavaşça bastır. ' +
      'Kısa demleme ve kâğıt filtre sayesinde temiz, düşük acılıkta bir fincan verir; hata payı da geniştir.',
    mistakes: [
      { problem: 'Pistonu bastırmak çok zor.', fix: 'Öğütme fazla ince. Bir kademe kalınlaştır; zorlayarak bastırmak hem acılaştırır hem filtreyi yırtar.' },
      { problem: 'Kahve damlayarak kupaya kaçıyor.', fix: 'Suyu döktükten hemen sonra pistonu 1 cm yerleştir; oluşan vakum damlamayı durdurur.' },
      { problem: 'Kahve sulu.', fix: 'Demleme süresini 2 dakikanın altına indirme. Daha yoğun istersen suyu 150 ml\'ye indir, sonra sıcak su ekle.' },
    ],
  },
};
