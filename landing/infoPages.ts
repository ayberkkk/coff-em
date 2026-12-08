// Statik bilgi sayfaları: /hakkinda/ ve /gizlilik/. Derlemede prerender.ts rehber şablonuyla yazar;
// guide.ts bu sayfalarda (#guide-root[data-static]) hiçbir şey çizmez.
// Gizlilik metni kodun gerçekte yaptığını anlatır (server/, src/db/). Veri akışı değişirse burayı da güncelle.
import { recipes, regions } from '../src/content';

export const ABOUT_URL = '/hakkinda/';
export const PRIVACY_URL = '/gizlilik/';

/** Sayfanın son güncellenme tarihi (schema ve sitemap). */
export const INFO_UPDATED = '2026-12-08';

export const aboutTitle = "Coff'em hakkında: evde kahve rehberi ve uygulaması | Coff'em";
export const aboutDescription =
  `Coff'em, evde kahve demlemeyi kolaylaştıran ücretsiz bir Türkçe rehber ve uygulama: ${recipes.length} tarif, ${regions.length} kahve bölgesi, kişisel öneri ve kahve günlüğü. wutify tarafından yapılıyor.`;

export const privacyTitle = "Gizlilik: hangi veriyi tutuyoruz? | Coff'em";
export const privacyDescription =
  "Coff'em'in hangi verileri tuttuğu, neden tuttuğu ve nasıl sildirebileceğin: analitik yok, reklam yok, çerez yok; kayıtların cihazında ve yedek için sunucumuzda.";

const hero = (cap: string, title: string, lead: string) => `
  <section class="wrap g-hero">
    <p class="cap cap--accent">${cap}</p>
    <h1 class="serif g-hero__title">${title}</h1>
    <p class="g-hero__lead">${lead}</p>
  </section>`;

export function aboutView(): string {
  return `${hero("Coff'em", 'Hakkında <em>biz kimiz?</em>', 'Evde iyi kahve yapmak için pahalı bir makineye değil, doğru orana, doğru ısıya ve biraz sabra ihtiyacın var. Coff\'em bunları sade bir dille anlatmak için var.')}
  <article class="wrap g-prose">
    <h2 class="serif g-h2">Ne <em>yapıyoruz?</em></h2>
    <p>Coff'em iki parçadan oluşuyor. <a href="/rehber/">Demleme rehberi</a>, Türk kahvesinden soğuk demlemeye ${recipes.length} tarifi gramaj, su sıcaklığı, öğütme ve süreli adımlarla anlatıyor. <a href="/rehber/bolgeler/">Kahve bölgeleri</a> bölümü, ${regions.length} üretim bölgesinin tat karakterini ve kahvenin kirazdan fincana yolculuğunu özetliyor. Rehberin tamamı ücretsiz, reklamsız ve giriş gerektirmiyor.</p>
    <p><a href="/app/">Coff'em uygulaması</a> ise ruh haline, elindeki ekipmana ve vaktine göre bir kahve öneriyor, demleme modunda zamanlayıcılarla adım adım eşlik ediyor ve içtiğin kahveleri puanlayıp not alabileceğin bir günlük tutuyor. Günlük zamanla damak zevkini öğrenir ve önerileri ona göre ayarlar.</p>

    <h2 class="serif g-h2">Tarifler nasıl <em>hazırlanıyor?</em></h2>
    <p>Ölçüler, demleme yöntemlerinin yaygın kabul gören oranlarından yola çıkıyor: V60 ve French press için 1:15-1:16, espresso için 1:2, Türk kahvesi için fincan başına 7 gram gibi. Her tarifi bir evde, sıradan ekipmanla tekrarlanabilir olacak şekilde yazıyoruz; terazi olmayanlar için kaşık karşılıklarını da veriyoruz. Bir tarifte hata görürsen ya da daha iyi bir yol biliyorsan duymak isteriz.</p>
    <p>İçerik değiştiğinde sayfanın tarihini de güncelliyoruz; arama motorlarına ve sana gösterilen tarih, metnin gerçekten değiştiği gündür.</p>

    <h2 class="serif g-h2">Kim <em>yapıyor?</em></h2>
    <p>Coff'em'i <a href="https://wutify.com/" rel="noopener">wutify</a> yapıyor. Tarif ve sayfa fotoğrafları <a href="https://www.freepik.com" rel="noopener">Freepik</a>, <a href="https://www.pexels.com" rel="noopener">Pexels</a> ve <a href="https://unsplash.com" rel="noopener">Unsplash</a> kaynaklı.</p>
    <p>Verilerini nasıl ele aldığımızı merak ediyorsan <a href="${PRIVACY_URL}">gizlilik sayfasına</a> bak. Kısaca: analitik, reklam ve çerez yok.</p>
  </article>`;
}

export function privacyView(): string {
  return `${hero('Gizlilik', 'Verilerin <em>sende kalır</em>', 'Coff\'em\'in hangi veriyi tuttuğu, neden tuttuğu ve nasıl sildirebileceğin. Son güncelleme: 8 Aralık 2026.')}
  <article class="wrap g-prose">
    <h2 class="serif g-h2">Kısaca</h2>
    <ul>
      <li>Ziyaretçi analitiği, reklam, takip pikseli ya da üçüncü taraf betik kullanmıyoruz. (Tek istisna: oynatmayı seçtiğin bir YouTube videosu.)</li>
      <li>Çerez kullanmıyoruz. Uygulama verilerini tarayıcının kendi depolamasında (IndexedDB ve localStorage) tutar.</li>
      <li>Kayıtların, cihaz değiştirdiğinde ya da telefonunu kaybettiğinde kaybolmasın diye sunucumuza yedeklenir. Bu yedek, hesap açmasan bile rastgele bir cihaz anahtarına bağlıdır; adını ya da e-postanı bilmeyiz.</li>
      <li>Verilerini satmıyor, kimseyle paylaşmıyor ve reklam için kullanmıyoruz.</li>
      <li>Destek ve kötüye kullanımı önlemek için yöneticilerimiz sunucudaki kayıtlarını görebilir; ayrıntısı aşağıda.</li>
    </ul>

    <h2 class="serif g-h2">Rehberi <em>okurken</em></h2>
    <p>Rehber ve bölge sayfaları düz HTML sayfalarıdır; okurken hiçbir şey kaydetmezler. Site, Cloudflare üzerinden sunulur: her web sitesinde olduğu gibi, isteğin (IP adresin ve tarayıcı bilgin dahil) sayfayı sana ulaştırmak ve saldırıları engellemek için Cloudflare'dan geçer.</p>
    <p>Bazı tarif ve Günlük sayfalarında video bulunur. Videolar YouTube'un çerezsiz (youtube-nocookie.com) oynatıcısıyla gösterilir ve sen oynat'a basana kadar YouTube'a hiçbir bağlantı kurulmaz. Oynattığında video YouTube'dan yüklenir ve <a href="https://policies.google.com/privacy" rel="noopener">Google'ın gizlilik politikası</a> geçerli olur.</p>

    <h2 class="serif g-h2">Uygulamada <em>tuttuklarımız</em></h2>
    <dl class="g-mistakes__list g-prose__facts">
      <div class="g-mistake"><dt class="serif">Kahve günlüğü</dt><dd>Kaydettiğin kahveler: adı, tarif, yer (ev ya da kafe adı), çekirdek, puan, tat notları, yazdığın not, eklediğin fotoğraf ve tahmini kafein. Önerileri sana göre ayarlamak ve senkron için.</dd></div>
      <div class="g-mistake"><dt class="serif">Kahvelerim</dt><dd>Eklediğin çekirdekler: adı, kavurucu, bölge, işleme yöntemi, kavrum derecesi ve notlar.</dd></div>
      <div class="g-mistake"><dt class="serif">Tercihler</dt><dd>Uygulama ayarların. Tema, ekipman ve kısa test cevapların yalnızca bu cihazda kalır, sunucuya gitmez.</dd></div>
      <div class="g-mistake"><dt class="serif">Hesap (isteğe bağlı)</dt><dd>Hesap açarsan e-posta adresin, isteğe bağlı görünen adın ve şifren. Şifreni düz metin olarak saklamayız; yalnızca geri çevrilemeyen bir özetini (scrypt) tutarız.</dd></div>
      <div class="g-mistake"><dt class="serif">Şifre sıfırlama</dt><dd>Sıfırlama istediğinde, bağlantının özeti, geçerlilik süresi (30 dakika) ve isteğin geldiği IP adresi kaydedilir. IP, kötüye kullanımı fark edebilmek için tutulur.</dd></div>
      <div class="g-mistake"><dt class="serif">Sunucu kayıtları</dt><dd>Hataları bulabilmek için isteklerin yöntemi, adresi, durum kodu ve süresi kaydedilir. Aşırı istekleri sınırlamak için IP adresin yalnızca bellekte, kısa süreliğine tutulur.</dd></div>
    </dl>

    <h2 class="serif g-h2">Kimler <em>görebilir?</em></h2>
    <p>Hizmeti yürütmek ve destek verebilmek için yöneticilerimiz basit bir üye listesi görebilir: hesap açtıysan e-posta adresin ve görünen adın, hesabın ne zaman oluşturulduğu, uygulamayı en son ne zaman kullandığın, kaç kayıt tuttuğun ve kaç cihaz bağladığın. Hesap açmadıysan bu listede yalnızca "anonim cihaz" olarak sayılırsın.</p>
    <p>Destek verebilmek ve kötüye kullanımı fark edebilmek için yöneticilerimiz gerektiğinde hesabına bağlı kayıtları da görebilir: kahve günlüğün (yazdığın notlar ve eklediğin fotoğraflar dahil), kahvelerin ve bağlı cihazlarının ne zaman eklenip en son ne zaman kullanıldığı. Bu erişim yalnızca birkaç yöneticiyle sınırlıdır ve her görüntüleme sunucu kayıtlarına yazılır. Tercihlerin (tema, ekipman, test cevapları) cihazında kaldığı için onları göremeyiz.</p>

    <h2 class="serif g-h2">Nerede ve ne <em>kadar süre?</em></h2>
    <p>Veriler kendi sunucumuzdaki veritabanında durur. Veritabanının yedekleri 14 gün saklanıp silinir. Şifre sıfırlama e-postaları bir e-posta gönderim hizmeti üzerinden gönderilir; bu hizmet yalnızca e-posta adresini ve sıfırlama bağlantısını görür.</p>
    <p>Kayıtların, sen silene ya da silinmesini isteyene kadar saklanır. Uygulamada sildiğin bir kayıt sunucuda da silinmiş olarak işaretlenir ve diğer cihazlarından kalkar.</p>

    <h2 class="serif g-h2">Haklarını <em>kullanmak</em></h2>
    <p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında verilerine erişmeyi, düzeltilmesini ya da silinmesini isteme hakkın var. Hesabının ve sunucudaki bütün kayıtlarının silinmesini istersen <a href="https://wutify.com/" rel="noopener">wutify.com</a> üzerinden bize yaz; hesabını ve ona bağlı her şeyi (günlük, fotoğraflar, çekirdekler, ayarlar) kalıcı olarak sileriz. Silme işlemi yedeklerden de en geç 14 gün içinde düşer.</p>
    <p>Bu sayfa değişirse üstteki tarihi güncelleriz.</p>
  </article>`;
}
