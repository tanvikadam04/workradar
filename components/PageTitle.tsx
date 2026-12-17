/** The big heading at the top of every screen. */
export default function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="mt-6 mb-6 font-heading text-[38px] leading-tight font-bold text-ink">
      {children}
    </h1>
  );
}
