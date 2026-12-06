export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
        <p className="font-medium text-slate-700 dark:text-slate-300">
          RainCast &mdash; ConvLSTM radar nowcast research demo
        </p>
        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          Nha Be C-Band Radar · 512×512 · Z = 61.75·R^1.61 · R ≥ 10 mm/h
        </p>
      </div>
    </footer>
  );
}
