'use client';

interface Day { date: string; uploads: number; comments: number }

export function ActivityChart({ data }: { data: Day[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.uploads, d.comments)));

  return (
    <div>
      <div className="flex h-48 items-end gap-1.5">
        {data.map((d) => (
          <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end gap-0.5">
            <div className="flex w-full items-end justify-center gap-0.5" style={{ height: '100%' }}>
              <div
                className="w-1/2 rounded-t bg-primary transition-all"
                style={{ height: `${(d.uploads / max) * 100}%` }}
                title={`${d.uploads} uploads`}
              />
              <div
                className="w-1/2 rounded-t bg-amber-500 transition-all"
                style={{ height: `${(d.comments / max) * 100}%` }}
                title={`${d.comments} comments`}
              />
            </div>
            <span className="absolute -bottom-5 text-[9px] text-muted-foreground">
              {d.date.slice(5)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-8 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-primary" /> Uploads</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-500" /> Comments</span>
      </div>
    </div>
  );
}
