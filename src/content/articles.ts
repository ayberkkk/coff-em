// Kahve Günlüğü (/gunluk/) yazıları. Yalnızca web; derlemede statik sayfa olur (landing/journal.ts).
// Yeni yazı: diziye ekle (en yeni en üstte), `published` bugünün tarihi. İçeriği anlamlı biçimde
// değiştirince `updated` yaz. Paragraflarda [metin](/yol) bağlantı, **metin** kalın olur.

export type ArticleBlock =
  | { h2: string }
  | { p: string }
  | { ul: string[] }
  /** Veriden üretilen tablo: içecek kafeinleri ya da demleme yöntemine göre öğütme */
  | { table: 'caffeine' | 'grind' | 'ratio' | 'milk' };

export interface Article {
  slug: string;
  /** Sayfadaki başlık (h1) */
  title: string;
  /** <title> — " | Coff'em" eklenir; 60 karakteri geçmesin */
  seoTitle: string;
  description: string;
  /** Başlığın altındaki giriş cümlesi */
  lead: string;
  published: string;
  updated?: string;
  /** Kapak görseli bu tarifin kapak fotoğrafı */
  coverRecipe: string;
  blocks: ArticleBlock[];
  /** Yazının sonunda önerilen tarifler */
  recipeIds: string[];
}

export const articles: Article[] = [
  {
    slug: 'latte-cappuccino-flat-white-farki',
    title: 'Latte, cappuccino ve flat white arasındaki fark ne?',
    seoTitle: 'Latte, cappuccino, flat white farkı nedir?',
    description: 'Üçü de espresso ve sütten yapılır; farkı süt miktarı, köpük kalınlığı ve fincan boyutu yapar. Oranlar, tat farkları ve evde hangisini nasıl yapacağın.',
    lead: 'Aynı espresso, aynı süt; ama üç ayrı içecek. Farkın tamamı sütün ne kadar olduğunda ve nasıl köpürtüldüğünde saklı.',
    published: '2026-12-08',
    coverRecipe: 'cappuccino',
    blocks: [
      { p: 'Latte, cappuccino ve flat white kafelerin en çok sipariş edilen üç sütlü kahvesi ve üçü de aynı temelle başlar: bir çift shot espresso. Onları ayıran üç şey var: **ne kadar süt eklendiği**, **sütün ne kadar havayla köpürtüldüğü** ve **fincanın boyutu**. Süt arttıkça kahve tadı yumuşar; köpük kalınlaştıkça içecek hafifler ve kadifemsi bir doku kazanır.' },
      { h2: 'Kısaca fark' },
      { ul: [
        '**Latte:** En sütlü olanı. Büyük bardak (~300 ml), bol süt ve üstte yaklaşık 1 cm ince köpük. Yumuşak, tatlımsı, kahve tadı geri planda.',
        '**Cappuccino:** Daha küçük fincan (150-180 ml), daha az süt ve 1,5-2 cm kalın, kadifemsi köpük. Kahve tadı lattedan belirgin, ağızda daha hafif ve havadar.',
        '**Flat white:** En küçüğü (~150 ml) ve en az süt. Köpük neredeyse yok; süt ince, parlak bir mikroköpükle espressoya karışır. Kahve tadı en öne çıkan sütlü içecek.',
      ] },
      { h2: 'Oranlar: espresso ve süt' },
      { p: 'Rehberdeki tariflerin bir porsiyonu için kullandığı ölçüler. Mocha ve café au lait de karşılaştırma için tabloda:' },
      { table: 'milk' },
      { p: 'Flat white tarifinde shot biraz daha kısa (yaklaşık 30 g) çekilir. Bu "ristretto"ya yakın shot daha yoğun ve tatlımsıdır; az sütle birleşince kahvenin karakteri kaybolmaz.' },
      { h2: 'Köpük neden bu kadar önemli?' },
      { p: 'Süt köpürtülürken iki şey olur: buhar çubuğu önce sütün yüzeyine **hava verir**, sonra sütü **girdapla** döndürerek büyük kabarcıkları küçük, parlak bir mikroköpüğe çevirir. Cappuccinoda hava verme süresi uzun tutulur ve süt hacmi üçte bir kadar artar; köpük kalın olur. Flat white\'ta ise hava çok kısa verilir, neredeyse yalnızca girdap kullanılır. Latte ikisinin arasında durur.' },
      { p: 'Sıcaklık da tadı değiştirir. Süt 60-65°C\'de en tatlı hâlindedir; 70°C\'yi geçince doğal şekeri bozulur ve pişmiş süt tadı alır. Pitcher elinde rahatsız edici derecede sıcak hissettirdiği anda durmak iyi bir ölçüdür.' },
      { h2: 'Hangisini seçmeli?' },
      { ul: [
        'Kahveyi yumuşak ve sütlü seviyorsan, yanında bir şey yiyeceksen: **latte**.',
        'Hem kahve tadını hem kremamsı bir köpüğü istiyorsan: **cappuccino**.',
        'Sütlü ama kahvesi belirgin, küçük ve yoğun bir fincan istiyorsan: **flat white**.',
        'Tatlı bir şey arıyorsan: çikolatalı [mocha](/rehber/tarif/mocha/) ya da [karamel latte](/rehber/tarif/karamel-latte/).',
      ] },
      { h2: 'Espresso makinem yok, ne yapayım?' },
      { p: 'Üçünün de kafedeki hâli espresso makinesi ister ama evde çok yakın sonuçlar alabilirsin. [Moka pot ile latte](/rehber/tarif/moka-latte/) yoğun bir kahve tabanı verir; [French press ile latte](/rehber/tarif/french-press-latte/) tarifinde French press\'in pistonu sütü köpürtmek için de kullanılır. Hiç ekipman yoksa [kavanozda köpüklü latte](/rehber/tarif/kavanoz-latte/) sütü kapaklı bir kavanozda çalkalayarak köpürtür.' },
      { p: 'Bu içeceklerin hepsinin tat profillerini ve kafein miktarlarını [kahve çeşitleri](/rehber/kahve-cesitleri/#latte) sayfasında yan yana görebilirsin.' },
    ],
    recipeIds: ['latte', 'cappuccino', 'flat-white', 'moka-latte'],
  },
  {
    slug: 'kahve-demleme-oranlari',
    title: 'Kahve demleme oranları: kaç gram kahveye kaç ml su?',
    seoTitle: 'Kahve oranı: kaç gram kahveye kaç ml su?',
    description: 'Türk kahvesi, V60, French press, moka pot, espresso ve soğuk demleme için kahve-su oranları tek tabloda. Terazisiz ölçüler ve oranı damak zevkine göre ayarlama.',
    lead: 'İyi kahvenin en tekrarlanabilir sırrı bir sayı: kahve ile suyun oranı. Doğru oranı bulduğunda her sabah aynı fincanı yaparsın.',
    published: '2026-12-08',
    coverRecipe: 'aeropress',
    blocks: [
      { p: 'Demleme oranı, bir gram kahve için kaç gram (ya da mililitre) su kullandığını söyler. **1:15** oranı, 1 gram kahveye 15 ml su demektir: 20 gram kahve için 300 ml. Oran küçüldükçe (1:10 gibi) kahve yoğunlaşır, büyüdükçe (1:17 gibi) hafifler. Her demleme yönteminin işe yarayan bir aralığı vardır çünkü süre, öğütme ve basınç kahveden ne kadar şey çözüleceğini değiştirir.' },
      { h2: 'Yönteme göre oranlar' },
      { p: 'Rehberdeki tariflerin kullandığı ölçüler ve bunlardan çıkan oranlar:' },
      { table: 'ratio' },
      { p: 'Tabloda iki uç dikkat çekiyor. Espressoda oran 1:2\'dir; az su yüksek basınçla kısa sürede geçtiği için içecek çok yoğundur. Soğuk demleme ise 1:8 civarında bir **konsantre** çıkarır ve içmeden önce aynı miktarda su ya da sütle inceltilir; içtiğin fincanın gerçek oranı 1:16\'ya yaklaşır.' },
      { h2: 'Terazin yoksa' },
      { ul: [
        'Bir **tepeleme tatlı kaşığı** Türk kahvesi yaklaşık 7 gramdır: bir Türk kahvesi fincanına (70 ml) bir kaşık.',
        'Bir **düz yemek kaşığı** filtre çekim kahve yaklaşık 5-6 gramdır. 250 ml su için 3 yemek kaşığı iyi bir başlangıç.',
        'Bir **su bardağı** yaklaşık 200 ml, bir **çay bardağı** yaklaşık 100 ml\'dir.',
        'Kaşık ölçüsü öğütmeye ve çekirdeğe göre değişir; ilk seferde ölçüyü bir kez tartıp kaşığını "kalibre" etmek işini çok kolaylaştırır.',
      ] },
      { p: 'Yine de kahveyle ciddi ilgilenmeye başlıyorsan en iyi yatırım ucuz bir mutfak terazisidir. Gramla ölçmek, sonucun neden değiştiğini anlamanın tek yolu.' },
      { h2: 'Oranı damak zevkine göre ayarlamak' },
      { p: 'Tablodaki oranlar başlangıç noktasıdır. Kahve fazla sert ya da acı geliyorsa önce **suyu biraz artır**; sulu ve yavan geliyorsa **kahveyi biraz artır**. Her seferinde yalnızca bir şeyi, küçük adımlarla değiştir: filtre için 1 gram kahve ya da 20 ml su yeterince fark yaratır.' },
      { p: 'Ekşilik ve acılık oran değil çoğu zaman **öğütme** sorunudur: ekşi kahve az demlenmiş, acı kahve fazla demlenmiş demektir. Bu ayrım için [öğütme rehberine](/gunluk/kahve-ogutme-rehberi/) bak. Tariflerin hepsinde kişi sayısını artırınca ölçüler oranı koruyarak kendiliğinden ayarlanır; örneğin [V60 tarifinde](/rehber/tarif/v60/) iki kişilik demleme için ölçüleri ikiye katlamak yeter.' },
    ],
    recipeIds: ['v60', 'french-press', 'turk-kahvesi', 'aeropress'],
  },
  {
    slug: 'soguk-kahve-cesitleri',
    title: 'Soğuk kahve çeşitleri: evde yapabileceğin 8 buzlu kahve',
    seoTitle: 'Soğuk kahve çeşitleri: evde 8 buzlu kahve tarifi',
    description: 'Cold brew, buzlu latte, frappe, shakerato, kahve tonik ve daha fazlası: evde soğuk kahve yapmanın 8 yolu, farkları ve hangisinin sana uygun olduğu.',
    lead: 'Sıcak kahveyi buzun üstüne dökmek soğuk kahve yapmanın en kötü yolu. Daha iyileri var, çoğu da birkaç dakika sürüyor.',
    published: '2026-12-08',
    updated: '2026-12-15',
    coverRecipe: 'buzlu-latte',
    blocks: [
      { p: 'Soğuk kahvenin iki temel yolu var. Birincisi **soğuk demleme**: kahve hiç ısı görmeden saatlerce soğuk suda bekler ve yumuşak, az asidik bir konsantre çıkar. İkincisi **sıcak demleyip hızla soğutmak**: espresso ya da moka kahvesi buzla buluşturulur. İlki hazırlık ister ama sabah anında hazırdır; ikincisi beş dakikada olur ve daha parlak, daha kahve tadı belirgin bir sonuç verir.' },
      { p: 'Sıcak kahveyi buzlu bardağa doğrudan dökmek ise buzun büyük kısmını eritir ve kahveyi sulandırır. Aşağıdaki tariflerin hepsi bunu bir şekilde önler: ya yoğun bir kahveyle başlar, ya kahveyi buzla çalkalayarak bir anda soğutur, ya da hiç ısı kullanmaz.' },
      { h2: '1. Cold brew (soğuk demleme)' },
      { p: 'Kalın çekilmiş kahve soğuk suda 12-16 saat demlenir. Çıkan konsantre bir hafta dayanır; sabah su ya da sütle 1:1 inceltip buzla içersin. Tatlımsı ve çikolatamsıdır, acılığı düşüktür. [Soğuk demleme tarifi](/rehber/tarif/soguk-demleme/) French press ile, [kavanozda cold brew](/rehber/tarif/kavanoz-cold-brew/) hiç ekipmansız yapılır.' },
      { h2: '2. Buzlu latte' },
      { p: 'Taze espresso, soğuk süt ve buz. Sütlü soğuk kahvelerin en sevileni. Bardağa önce buzu ve soğuk sütü koyup espressoyu en son, yavaşça üstüne dökmek buzun erimesini azaltır ve güzel katmanlar oluşturur. [Buzlu latte tarifi](/rehber/tarif/buzlu-latte/)' },
      { h2: '3. Buzlu americano' },
      { p: 'Sade soğuk kahve sevenler için: yoğun bir moka kahvesi soğuk su ve bol buzla uzatılır. Şekersiz ve sütsüz, en serinletici seçeneklerden biri. [Buzlu americano tarifi](/rehber/tarif/buzlu-americano/)' },
      { h2: '4. Frappe' },
      { p: 'Hazır kahve, şeker ve az soğuk suyu kapaklı bir kavanozda çalkalayınca kalın bir köpük oluşur; buz ve sütle tamamlanır. Hiç ekipman gerektirmez, iki dakika sürer. [Frappe tarifi](/rehber/tarif/frappe/)' },
      { h2: '5. Shakerato' },
      { p: 'İtalyan yaz klasiği: sıcak kahve şeker ve buzla birlikte kuvvetlice çalkalanır. Kahve bir anda soğur ve üstünde ince, ipeksi bir köpük oluşur. Şık bir bardakta servis edilir, sade içilir. [Shakerato tarifi](/rehber/tarif/shakerato/)' },
      { h2: '6. Kahve tonik' },
      { p: 'Soğuk demleme konsantresi tonik suyun üstüne yavaşça dökülür. Gazlı, acımsı ve narenciyemsi; kahve ile kokteyl arasında bir yerde. Bir dilim portakal çok yakışır. [Kahve tonik tarifi](/rehber/tarif/kahve-tonik/)' },
      { h2: '7. Vietnam usulü buzlu kahve' },
      { p: 'Yoğun kahve şekerli kondens sütle karıştırılır ve buzla servis edilir. Çok tatlı, çok güçlü ve çok doyurucu. [Vietnam kahvesi tarifi](/rehber/tarif/vietnam-kahvesi/)' },
      { h2: '8. Dalgona' },
      { p: 'Hazır kahve ve şekeri çırparak elde edilen kremamsı köpük, buzlu sütün üstüne kaşıklanır. Fotoğrafı da tadı kadar güzeldir. [Dalgona tarifi](/rehber/tarif/dalgona/)' },
      { h2: 'Soğuk kahve hangi kahveyle yapılır?' },
      { p: 'Kısa cevap: yapacağın içeceğe göre değişir. Soğuk kahvede kullanılan üç kahve türü var ve her biri farklı tariflere uyar:' },
      { ul: [
        '**Kalın çekilmiş filtre kahve:** Cold brew ve kahve tonik için. Orta ya da koyu kavrulmuş çekirdek, French press kalınlığında öğütülür; ince öğütülmüş kahve soğuk suda bulanık ve acı bir sonuç verir.',
        '**Espresso ya da moka pot kahvesi:** Buzlu latte, buzlu americano, shakerato ve Vietnam kahvesi için. Buz kahveyi sulandıracağı için yoğun bir kahveyle başlamak gerekir.',
        '**Granül hazır kahve:** Frappe ve dalgona için. Köpük, hazır kahvenin şekerle çalkalanıp çırpılmasından oluşur; filtre ya da Türk kahvesiyle bu köpük çıkmaz.',
      ] },
      { p: 'Türk kahvesi gibi pudra inceliğinde çekilmiş kahve soğuk demlemeye uygun değildir; süzülmesi zordur ve tortulu kalır. Hangi yönteme hangi öğütmenin uyduğunu [öğütme rehberinde](/gunluk/kahve-ogutme-rehberi/) tablo hâlinde bulabilirsin.' },
      { h2: 'Hangisi sana göre?' },
      { ul: [
        'Sabah hiç uğraşmak istemiyorsan: akşamdan hazırlanan **cold brew**.',
        'Sütlü ve dengeli: **buzlu latte**. Tatlı ve yoğun: **Vietnam kahvesi** ya da **dalgona**.',
        'Sade ve ferah: **buzlu americano** ya da **kahve tonik**.',
        'Makinen yoksa: **frappe**, **dalgona** ve **kavanozda cold brew**.',
      ] },
      { p: 'Soğuk demleme kafein açısından en güçlüsü olabilir; içecekleri kafein miktarına göre karşılaştırmak için [kafein yazısına](/gunluk/kahvede-kafein-miktari/) bak.' },
    ],
    recipeIds: ['soguk-demleme', 'buzlu-latte', 'shakerato', 'kahve-tonik'],
  },
  {
    slug: 'kahvede-kafein-miktari',
    title: 'Hangi kahvede ne kadar kafein var?',
    seoTitle: 'Kahvede kafein miktarı: hangi kahvede kaç mg?',
    description: 'Türk kahvesi, filtre kahve, espresso, latte ve cold brew: bir fincanda yaklaşık kaç mg kafein var, günde ne kadarı fazla ve kafeini ne değiştirir?',
    lead: 'Espresso en sert kahve gibi görünür ama fincan başına kafeinde çoğu zaman bir kupa filtre kahvenin gerisinde kalır. Rakamlar ve nedenleri.',
    published: '2026-12-08',
    coverRecipe: 'espresso',
    blocks: [
      { p: 'Kafein miktarı kahvenin "sertliğinden" çok, fincana ne kadar kahve girdiğine ve suyun kahveyle ne kadar süre temas ettiğine bağlıdır. Bir shot espresso yoğun ve acı olduğu için güçlü hissettirir ama 30-40 ml\'lik bir içecektir. Bir kupa filtre kahvede ise daha fazla kahve, daha fazla suyla demlenir; toplamda daha çok kafein fincana geçer.' },
      { h2: 'Fincan başına yaklaşık kafein' },
      { p: 'Aşağıdaki değerler rehberdeki tariflerin bir porsiyonu için yaklaşık rakamlardır. Aynı içecek farklı kafede, farklı çekirdekle ya da farklı ölçüyle yapıldığında rahatlıkla %30-50 oynayabilir.' },
      { table: 'caffeine' },
      { h2: 'Kafein miktarını ne değiştirir?' },
      { ul: [
        '**Kahve miktarı:** En belirleyici etken. Bir Türk kahvesine 7 g, bir French press\'e 20 g kahve girer; kafein de aşağı yukarı bu oranda artar.',
        '**Çekirdek türü:** Robusta, arabicanın yaklaşık iki katı kafein içerir. Hazır kahvelerde ve bazı espresso harmanlarında robusta oranı yüksektir.',
        '**Demleme süresi:** Su kahveyle ne kadar uzun kalırsa o kadar çok kafein çözülür. Soğuk demleme bu yüzden soğuk suya rağmen güçlü bir konsantre çıkarır.',
        '**Porsiyon:** Çift shot latte ile tek shot latte arasındaki fark sütte değil, shot sayısındadır. Büyük boy bir kafe içeceğinde çoğu zaman iki, bazen üç shot vardır.',
        '**Kavrum derecesi:** Sanıldığı kadar etkili değil. Koyu kavrum daha sert tadar ama kafein farkı küçüktür.',
      ] },
      { h2: 'Günde ne kadar kafein fazla?' },
      { p: 'Avrupa Gıda Güvenliği Otoritesi (EFSA) sağlıklı yetişkinler için günde 400 mg\'a kadar, tek seferde 200 mg\'a kadar kafeini güvenli kabul ediyor. Hamilelikte ve emzirirken önerilen üst sınır günde 200 mg. Bu, aşağı yukarı iki kupa filtre kahve ya da üç sütlü espresso içeceği demek. Kafeine duyarlılık kişiden kişiye çok değişir; çarpıntı, uykusuzluk ya da huzursuzluk hissediyorsan sınırın senin için daha aşağıdadır. Bir sağlık sorunun ya da kullandığın bir ilaç varsa doktoruna danış.' },
      { p: 'Kafeinin vücuttaki yarılanma süresi ortalama 5 saat civarında. Öğleden sonra üçte içilen bir kahvenin yarısı akşam sekizde hâlâ kandadır; uykunla sorun yaşıyorsan son kahveyi öğlene çekmek çoğu zaman işe yarar.' },
      { h2: 'Daha az kafein, aynı keyif' },
      { ul: [
        'Sütlü içeceklerde çift shot yerine tek shot iste ya da kendin yaparken shot sayısını azalt.',
        'Akşamları [Menengiç kahvesi](/rehber/tarif/menengic-kahvesi/) dene: kahve değil, yabani fıstıktan yapılır ve kafein içermez.',
        '[Dibek kahvesi](/rehber/tarif/dibek-kahvesi/) gibi sütlü ve harmanlı geleneksel kahveler, sade bir Türk kahvesinden daha hafiftir.',
        'Kafeinsiz (decaf) çekirdek kullan; kafeinin yaklaşık %97\'si alınmıştır ama tadı büyük ölçüde korunur.',
      ] },
      { p: 'Hangi içeceğin tadının ve gövdesinin sana uyduğunu merak ediyorsan [kahve çeşitleri](/rehber/kahve-cesitleri/) sayfasında hepsini yan yana görebilirsin.' },
    ],
    recipeIds: ['menengic-kahvesi', 'dibek-kahvesi', 'v60', 'latte'],
  },
  {
    slug: 'kahve-ogutme-rehberi',
    title: 'Kahve öğütme rehberi: hangi demleme için hangi çekim?',
    seoTitle: 'Kahve öğütme rehberi: hangi demlemeye hangi çekim?',
    description: 'Türk kahvesinden French press\'e her demleme yöntemi için doğru öğütme kalınlığı, çekimin tada etkisi ve öğütücü seçimi. Tablo ve ipuçlarıyla.',
    lead: 'Aynı çekirdek, yanlış çekimle hem ekşi hem acı olabilir. Öğütme, evde kahvenin en çok göz ardı edilen ayarı.',
    published: '2026-12-08',
    coverRecipe: 'v60',
    blocks: [
      { p: 'Kahveyi öğütmek, suyun temas edeceği yüzeyi belirlemektir. Çekim inceldikçe yüzey büyür ve su kahveden daha hızlı, daha çok şey çözer. Bu yüzden kısa süren demlemeler (espresso, Türk kahvesi) ince, uzun süren demlemeler (French press, soğuk demleme) kalın çekim ister. Kural basit: **temas süresi uzadıkça çekim kalınlaşır.**' },
      { h2: 'Yönteme göre öğütme' },
      { p: 'Rehberdeki tariflerin kullandığı çekimler ve aşağı yukarı neye benzedikleri:' },
      { table: 'grind' },
      { h2: 'Çekim yanlışsa kahve nasıl tadar?' },
      { ul: [
        '**Fazla ince:** Kahve aşırı demlenir. Acı, kuru ve buruk bir tat; filtrede süzülme uzar, French press\'te piston zor iner, fincanda tortu olur.',
        '**Fazla kalın:** Kahve yeterince demlenmez. Ekşi, sulu ve yavan bir tat; filtrede su çok hızlı akar, espresso birkaç saniyede biter.',
        '**Hem ekşi hem acı:** Çoğu zaman çekim düzensizdir. Bıçaklı öğütücülerde ince toz ile iri parçalar bir arada olur; ince kısım acılaşırken iri kısım ekşi kalır.',
      ] },
      { p: 'Ayar yaparken her seferinde tek bir şeyi değiştir. Oranı ve suyun sıcaklığını sabit tut, yalnızca çekimi bir kademe oynat ve tadına bak. [V60 tarifindeki](/rehber/tarif/v60/) toplam süre gibi bir ölçüt varsa işin kolaylaşır: süre hedefin üstündeyse kalınlaştır, altındaysa incelt.' },
      { h2: 'Hangi öğütücü?' },
      { p: '**Değirmenli (burr) öğütücü**, kahveyi iki aşındırıcı yüzey arasında ezerek eşit parçalara ayırır; ayarlanabilir ve tutarlıdır. Elde çevrilen modeller uygun fiyatlıdır ve filtre ile French press için fazlasıyla yeterlidir. Espresso ve Türk kahvesi gibi çok ince çekimler için ise bu inceliği verebilen bir model gerekir; her öğütücü Türk kahvesi kıvamına inemez.' },
      { p: '**Bıçaklı öğütücü**, baharat öğütücüsü gibi çalışır: kahveyi doğrar. Ucuzdur ama çekim düzensizdir ve süreyle ayarlanır. Tek seçeneğin buysa kısa aralıklarla çalıştırıp arada sallamak sonucu biraz düzeltir.' },
      { p: 'Öğütücün yoksa kahveni aldığın yerde kullanacağın yönteme göre çektir ve "ne için" olduğunu söyle. Çekilmiş kahve çekirdekten çok daha hızlı aroma kaybeder; küçük paketler al ve kapalı kapta sakla. Ayrıntılar için [kahve saklama rehberine](/gunluk/kahve-nasil-saklanir/) bak.' },
    ],
    recipeIds: ['v60', 'french-press', 'espresso', 'turk-kahvesi'],
  },
  {
    slug: 'kahve-nasil-saklanir',
    title: 'Kahve nasıl saklanır? Çekirdek ve çekilmiş kahvede tazelik',
    seoTitle: 'Kahve nasıl saklanır? Tazelik için 7 kural',
    description: 'Kahve çekirdeği ve çekilmiş kahve kaç gün taze kalır, buzdolabına konur mu, dondurulur mu? Kahveyi taze tutmanın kuralları ve sık yapılan hatalar.',
    lead: 'Kahvenin dört düşmanı var: hava, nem, ısı ve ışık. İyi saklanan sıradan bir kahve, kötü saklanan pahalı bir kahveden daha iyi tadar.',
    published: '2026-12-08',
    coverRecipe: 'french-press',
    blocks: [
      { p: 'Kavrulan kahve çekirdeği yüzlerce aroma bileşeni taşır ve bunların çoğu uçucudur. Kavrulduktan sonra çekirdek bir süre karbondioksit salar, ardından havayla temas ettikçe oksitlenir: önce parlak meyvemsi notalar kaybolur, sonra kahve düzleşir ve kartonumsu, bayat bir tat alır. Saklamanın amacı bu süreci yavaşlatmaktır.' },
      { h2: 'Kahve ne kadar taze kalır?' },
      { ul: [
        '**Çekirdek kahve:** Kavrulduktan sonraki 2-4 hafta en lezzetli dönemidir. Kapalı ve serin bir yerde 1-2 ay içilebilir ama giderek sönükleşir.',
        '**Çekilmiş kahve:** Yüzey alanı çok büyüdüğü için aromasını günler içinde kaybeder. Açılan paketi 1-2 haftada bitirmeye çalış.',
        '**Türk kahvesi:** Çok ince çekildiği için en hassas olanıdır. Köpüğün azalması bayatlamanın ilk işaretidir; [Türk kahvesi tarifindeki](/rehber/tarif/turk-kahvesi/) püf noktalarına da bak.',
        '**Yeni kavrulmuş kahve:** İlk 2-5 gün fazla gaz salar. Filtrede kabarır, espressoda düzensiz akar; birkaç gün dinlendirmek tadı dengeler.',
      ] },
      { p: 'Paketin üzerinde son kullanma tarihi değil, **kavrum tarihi** ara. Son kullanma tarihi güvenlikle ilgilidir; kahve o tarihten çok önce lezzetini kaybetmiş olabilir.' },
      { h2: 'Tazelik için 7 kural' },
      { ul: [
        'Mümkünse çekirdek al ve demlemeden hemen önce öğüt.',
        'Hava almayan, ışık geçirmeyen bir kap kullan. Cam kavanoz şık durur ama tezgâhta güneş alıyorsa kahve için kötü bir yerdir.',
        'Kahvenin geldiği tek yönlü valfli paket iyi bir saklama kabıdır; her kullanımdan sonra havasını alıp sıkıca kapat.',
        'Ocak, fırın ve bulaşık makinesi gibi ısı kaynaklarından uzak, serin ve karanlık bir dolapta sakla.',
        'Bir seferde 2-3 haftada bitirebileceğin kadar al.',
        'Kabı her gün açıp kapatmak yerine haftalık bir miktarı küçük bir kaba ayır.',
        'Kaşığın ıslak olmasın; nem, kahvenin aromasını hızla bozar.',
      ] },
      { h2: 'Buzdolabı ve dondurucu' },
      { p: '**Buzdolabına koyma.** Kahve kokuları ve nemi kolayca emer; her çıkarışında yüzeyinde yoğuşma olur. Buzdolabı kahveyi korumaz, aksine çabuk bayatlatır.' },
      { p: '**Dondurucu uzun süre için işe yarar**, ama doğru yapılırsa: kahveyi bir-iki haftalık porsiyonlara ayır, her porsiyonu hava almayacak şekilde kapat ve dondur. Çıkardığın porsiyonu kapağını açmadan oda sıcaklığına gelene kadar beklet, sonra kullan ve tekrar dondurma. Her gün açılıp kapanan bir paketi dondurucuda saklamak ise buzdolabındaki sorunun aynısını yaşatır.' },
      { h2: 'Bayat kahve çöpe mi gider?' },
      { p: 'Hayır. Aroması azalmış kahve sütlü içeceklerde ve soğuk demlemede çok daha az belli olur. [Soğuk demleme](/rehber/tarif/soguk-demleme/) uzun ve yumuşak bir demleme olduğu için biraz sönükleşmiş çekirdekten bile tatlımsı bir konsantre çıkarır. Telveyi de bitki diplerinde ya da buzdolabı koku gidericisi olarak kullanabilirsin.' },
    ],
    recipeIds: ['soguk-demleme', 'turk-kahvesi', 'french-press', 'kavanoz-cold-brew'],
  },
  {
    slug: 'makinesiz-evde-kahve',
    title: 'Makine olmadan evde kahve: 6 kolay yol',
    seoTitle: 'Makine olmadan evde kahve nasıl yapılır? 6 yol',
    description: 'Kahve makinen yoksa da evde iyi kahve yapabilirsin: tencerede kahve, kavanozda soğuk demleme, dalgona, sütlü hazır kahve ve daha fazlası. Adım adım tariflerle.',
    lead: 'İyi bir fincan için pahalı bir makine şart değil. Bir tencere, bir kavanoz ya da bir çırpma teli çoğu zaman yeter.',
    published: '2026-12-08',
    coverRecipe: 'dalgona',
    blocks: [
      { p: 'Evde kahve denince akla önce espresso makinesi geliyor ama dünyanın büyük kısmında kahve yüzyıllardır basit kaplarla demleniyor. Önemli olan ekipman değil üç şey: **doğru oran, doğru sıcaklık ve doğru süre.** Aşağıdaki yolların hepsi mutfağında zaten bulunan şeylerle yapılabiliyor.' },
      { h2: '1. Tencerede kahve' },
      { p: 'Kampçıların "kovboy kahvesi" de dediği yöntem: suyu kaynatıp 30 saniye beklet, orta-kalın çekilmiş kahveyi ekle ve kapağı kapalı 4 dakika demle. Yüzeye bir kaşık soğuk su serpince telve dibe çöker; kahveyi karıştırmadan, yavaşça fincana dök. [Tencerede kahve tarifi](/rehber/tarif/tencerede-kahve/)' },
      { h2: '2. Kavanozda soğuk demleme' },
      { p: 'Kalın çekilmiş kahveyi bir kavanozda soğuk suyla karıştır, buzdolabında bir gece beklet, sabah çay süzgecine koyduğun bir kâğıt havludan ya da filtre kâğıdından süz. Hiç ısı gerekmez; çıkan konsantre yumuşak, tatlımsı ve az asidiktir. Bir hafta dayanır, sabahları sadece buz ve su eklersin. [Kavanozda cold brew tarifi](/rehber/tarif/kavanoz-cold-brew/)' },
      { h2: '3. Dalgona' },
      { p: 'Eşit ölçüde hazır kahve ve şekeri biraz sıcak suyla çırpınca koyu, kremamsı bir köpük oluşur; soğuk sütün üstüne kaşıkla koyarsın. Mikser varsa 2-3 dakika, çırpma teliyle biraz kol gücü ister. [Dalgona tarifi](/rehber/tarif/dalgona/)' },
      { h2: '4. Sütlü hazır kahve, ama iyisi' },
      { p: 'Hazır kahveyi doğrudan sütün içine atmak yerine önce kaynayıp biraz soğumuş suda erit, sonra ayrı ısıttığın sütü ekle. Kahve topaklanmaz, tadı daha dengeli olur. Sütü kaynatmadan ılıtmak da önemli: kaynayan süt hem taşar hem tadını kaybeder. [Sütlü hazır kahve tarifi](/rehber/tarif/sutlu-hazir-kahve/)' },
      { h2: '5. Hazır kahveyle mocha' },
      { p: 'Biraz kakao ya da eritilmiş çikolatayla hazır kahve, kafede ödediğin paranın çok altında bir mochaya dönüşür. [Hazır kahve mocha tarifi](/rehber/tarif/hazir-kahve-mocha/)' },
      { h2: '6. Soğuk ve hızlı: frappe' },
      { p: 'Hazır kahve, şeker, biraz su ve buzu kapaklı bir kavanozda ya da shaker\'da çalkala; köpüklü, soğuk bir kahve hazır. Yaz için en pratik yol. [Frappe tarifi](/rehber/tarif/frappe/)' },
      { h2: 'Bir sonraki adım' },
      { p: 'Ekipman almayı düşünüyorsan en çok şey değiştiren iki parça bir **French press** ve bir **cezve**. İkisi de uygun fiyatlı, bozulacak parçası yok ve tamamen farklı iki kahve dünyası açıyor. Hangisinin sana uygun olduğuna karar vermek için [kahve çeşitleri](/rehber/kahve-cesitleri/) sayfasındaki tat profillerine göz at.' },
    ],
    recipeIds: ['tencerede-kahve', 'kavanoz-cold-brew', 'dalgona', 'frappe'],
  },
];
