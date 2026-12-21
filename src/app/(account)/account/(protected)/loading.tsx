export default function AccountLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-64 bg-av-panel rounded-sm" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-28 bg-av-panel border border-pb-border rounded-sm" />
        <div className="h-28 bg-av-panel border border-pb-border rounded-sm" />
        <div className="h-28 bg-av-panel border border-pb-border rounded-sm" />
      </div>
      <div className="h-64 bg-av-panel border border-pb-border rounded-sm" />
    </div>
  )
}
