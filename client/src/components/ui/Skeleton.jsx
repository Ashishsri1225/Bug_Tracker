export function Skeleton({ height = 20, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}

export function PageSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="kpi-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="card">
            <Skeleton height={14} width="50%" style={{ marginBottom: 10 }} />
            <Skeleton height={28} width="35%" />
          </div>
        ))}
      </div>
      <div className="card">
        <Skeleton height={220} />
      </div>
    </div>
  );
}
