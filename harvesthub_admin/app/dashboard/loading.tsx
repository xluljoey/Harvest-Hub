export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="flex items-start justify-between">
              <div className="space-y-3">
                <div className="h-4 w-24 rounded-lg bg-gray-200" />
                <div className="h-8 w-32 rounded-lg bg-gray-200" />
                <div className="h-4 w-20 rounded-lg bg-gray-200" />
              </div>
              <div className="h-14 w-14 rounded-2xl bg-gray-200" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card col-span-2 animate-pulse">
          <div className="h-6 w-40 rounded-lg bg-gray-200" />
          <div className="mt-6 h-80 rounded-xl bg-gray-100" />
        </div>
        <div className="card animate-pulse">
          <div className="h-6 w-40 rounded-lg bg-gray-200" />
          <div className="mt-6 h-80 rounded-xl bg-gray-100" />
        </div>
      </div>
    </div>
  );
}
