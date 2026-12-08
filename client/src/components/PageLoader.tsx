/** Suspense fallback for lazy routes — verbatim from live (docs/_spec/11-misc.md §M.4). */
export default function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-10 h-10 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}
