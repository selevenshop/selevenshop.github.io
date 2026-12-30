export function ShopEmptyState({ title, description }: {
  title: string;
  description: string;
}) {
  return (
    <div role="status" className="flex min-h-full flex-col items-center justify-center gap-1.5 px-4 py-6 text-center">
      <h3 className="text-base font-bold text-[#163832]">{title}</h3>
      <p className="text-sm font-normal text-[#788d88]">{description}</p>
    </div>
  );
}
