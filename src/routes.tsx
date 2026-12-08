import { createBrowserRouter } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { NotFound } from './components/NotFound';
import { homeRoutes } from './features/home/routes';
import { suggestRoutes } from './features/suggest/routes';
import { guideRoutes } from './features/guide/routes';
import { journalRoutes } from './features/journal/routes';
import { meRoutes } from './features/me/routes';
import { adminRoutes } from './features/admin/routes';
import { authRoutes, WelcomeGate } from './features/auth/routes';
import { AdminHomeRedirect } from './features/admin/adminHome';
import { KitchenScreen } from './features/kitchen/KitchenScreen';

/*
 * URL sözleşmesi (özellikler arası linkler bunlara göre):
 *  /                         Ana sayfa
 *  /oner                     Soru akışı
 *  /oner/sonuc?mood=wake&milk=any&time=5&eq=v60,cezve   Sonuç (girdi URL'de)
 *  /rehber?tab=tarifler|sozluk|bolgeler
 *  /rehber/tarif/:recipeId   Tarif detayı
 *  /rehber/tarif/:recipeId/demle   Demleme modu → bitince /gunluk/yeni?recipe=:recipeId
 *  /gunluk?f=hepsi|favoriler|asla
 *  /gunluk/yeni?recipe=&drink=   Puanla / yeni kayıt
 *  /gunluk/:entryId, /gunluk/:entryId/duzenle, /gunluk/:entryId/paylas
 *  /ben                      Zevk profili, istatistik, kafein, ekipmanlarım, kahvelerim, rozetler, cihaz eşleştirme
 *  /ben/kahve/yeni, /ben/kahve/:beanId   Kahve (çekirdek) ekle / düzenle
 *  /hosgeldin                İlk açılış (bir kez; yalnızca / buraya yönlendirir)
 *  /mutfak                   Mutfağın: ekipman + evdeki malzemeler (ilk açılışta sorulur; state: { from })
 *  /kayit, /giris            Hesap oluştur / giriş (state: { from, email })
 *  /sifre-yenile#token=…     E-postadaki şifre yenileme bağlantısı
 *  /yonetim, /yonetim/uyeler?q=&filtre=, /yonetim/kayit, /yonetim/uye/:userId   Süper admin paneli (ayrı düzen;
 *                            yalnızca ADMIN_EMAILS; admin ana sayfayı açınca oturum başına bir kez buraya yönlenir)
 */
export const router = createBrowserRouter(
  [
    {
      element: <AppLayout />,
      children: [{ element: <WelcomeGate />, children: [{ element: <AdminHomeRedirect />, children: homeRoutes }] }, ...authRoutes, { path: 'mutfak', element: <KitchenScreen />, handle: { hideNav: true } }, ...suggestRoutes, ...guideRoutes, ...journalRoutes, ...meRoutes, { path: '*', element: <NotFound /> }],
    },
    // Yönetim paneli: uygulamadan ayrı düzen (yan menü, açık tema)
    ...adminRoutes,
  ],
  { basename: '/app' },
);
