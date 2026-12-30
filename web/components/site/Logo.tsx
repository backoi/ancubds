import Image from 'next/image'

const TI_LE = 3.5
const CAO = 40

export function Logo({ compact = false }: { compact?: boolean }) {
  const cao = compact ? 32 : CAO
  return (
    <Image
      src="/logo/an-cu.png"
      alt="An Cư — sàn giao dịch bất động sản"
      width={Math.round(cao * TI_LE)}
      height={cao}
      priority
      className="shrink-0 object-contain"
      style={{ height: cao, width: 'auto', transform: 'translateY(-7.5%)' }}
    />
  )
}
