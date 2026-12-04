/** Geçici ekran — ilgili özellik yazılınca kaldırılır. */
export function Stub({ title }: { title: string }) {
  return (
    <section className="flex flex-1 flex-col justify-center gap-gutter-sm py-section">
      <h1 className="font-display text-display-lg-mobile text-primary">{title}</h1>
      <p className="text-body-md text-on-surface-variant">Yapım aşamasında ☕</p>
    </section>
  );
}
