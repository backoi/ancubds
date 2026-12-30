import type { DiemThoiGian } from '@/lib/data/thong-ke'

export function BieuDoCot({
  diem, nhanMoc, donVi,
}: {
  diem: DiemThoiGian[]
  nhanMoc: (moc: string) => string
  donVi: string
}) {
  const dinh = Math.max(1, ...diem.map((d) => d.soTin))

  return (
    <div>
      <div className="flex items-end gap-[2px]" style={{ height: '11rem' }}>
        {diem.map((d) => {
          const caoDang = (d.soTin / dinh) * 100
          const tiLeDuyet = d.soTin ? (d.soDuyet / d.soTin) * 100 : 0
          return (
            <div key={d.moc} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full rounded-t-[3px] transition-opacity"
                style={{ height: `${Math.max(caoDang, d.soTin ? 3 : 0)}%`, background: 'var(--primary-soft)' }}
              >
                <div
                  className="absolute bottom-0 w-full rounded-t-[3px]"
                  style={{ height: `${(caoDang * tiLeDuyet) / 100}%`, background: 'var(--primary)' }}
                />
              </div>
              <span
                className="absolute inset-0"
                title={`${nhanMoc(d.moc)}: ${d.soTin} ${donVi} đăng, ${d.soDuyet} đã duyệt`}
              />
            </div>
          )
        })}
      </div>

      <div className="mt-1.5 flex gap-[2px] text-micro" style={{ color: 'var(--text-subtle)' }}>
        {diem.map((d, i) => (
          <span key={d.moc} className="flex-1 text-center">
            {i % Math.ceil(diem.length / 8) === 0 ? nhanMoc(d.moc) : ''}
          </span>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-body" style={{ color: 'var(--text-muted)' }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[2px]" style={{ background: 'var(--primary)' }} />
          Đã duyệt lên sàn
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[2px]" style={{ background: 'var(--primary-soft)' }} />
          Đăng nhưng chưa lên
        </span>
      </div>
    </div>
  )
}
