export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12 leading-relaxed">
      <div className="text-lg font-bold">BestLife <span className="text-pink">·</span></div>
      {children}
    </main>
  );
}
