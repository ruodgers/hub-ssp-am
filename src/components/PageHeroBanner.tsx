interface PageHeroBannerProps {
  title: string;
  subtitle: string;
}

export function PageHeroBanner({ title, subtitle }: PageHeroBannerProps) {
  return (
    <section className="border-b border-white/10 bg-[#0e2136] pb-10 pt-10 text-white sm:pb-12 sm:pt-12">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h1 className="mx-auto max-w-4xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-200">
          {subtitle}
        </p>
      </div>
    </section>
  );
}
