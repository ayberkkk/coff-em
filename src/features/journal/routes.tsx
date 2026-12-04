import type { RouteObject } from 'react-router';
import { JournalScreen } from './JournalScreen';
import { EditEntryScreen, NewEntryScreen } from './EntryFormScreen';
import { EntryDetailScreen } from './EntryDetailScreen';
import { ShareScreen } from './ShareScreen';

// Sahibi: journal özelliği. Rotalar /app altında, göreli yazılır.
export const journalRoutes: RouteObject[] = [
  { path: 'gunluk', element: <JournalScreen /> },
  { path: 'gunluk/yeni', element: <NewEntryScreen />, handle: { hideNav: true } },
  { path: 'gunluk/:entryId', element: <EntryDetailScreen /> },
  { path: 'gunluk/:entryId/duzenle', element: <EditEntryScreen />, handle: { hideNav: true } },
  { path: 'gunluk/:entryId/paylas', element: <ShareScreen />, handle: { hideNav: true } },
];
