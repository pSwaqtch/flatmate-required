export default function AccountLoading() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-slate-200" />
            <div className="space-y-2">
              <div className="h-5 w-36 rounded bg-slate-200" />
              <div className="h-4 w-48 rounded bg-slate-200" />
            </div>
          </div>
          <div className="h-7 w-24 rounded-full bg-slate-200" />
        </div>
      </div>

      <div className="mt-4 flex gap-8 border-b border-slate-100 py-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="h-7 w-10 rounded bg-slate-200" />
            <div className="h-3 w-20 rounded bg-slate-200" />
          </div>
        ))}
      </div>

      <section className="mt-7">
        <div className="h-5 w-24 rounded bg-slate-200" />
        <div className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-200" />
                <div className="space-y-2">
                  <div className="h-4 w-40 rounded bg-slate-200" />
                  <div className="h-3 w-28 rounded bg-slate-200" />
                </div>
              </div>
              <div className="h-7 w-20 rounded-full bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
