import { db } from '@/lib/db'

export const FEEDS = [
  {
    sourceName: 'VnExpress',
    url: 'https://vnexpress.net/rss/bat-dong-san.rss',
    expectChannelTitle: 'Bất động sản',
  },
] as const

export type FeedItem = {
  guid: string
  title: string
  excerpt: string
  imageUrl: string | null
  url: string
  publishedAt: Date
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&nbsp;': ' ',
}

function decode(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&[a-z]+;|&#39;/gi, (m) => ENTITIES[m.toLowerCase()] ?? m)
}

function tag(xml: string, name: string): string | null {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
  if (!m) return null
  const raw = m[1].trim()
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  return (cdata ? cdata[1] : raw).trim()
}

function attr(xml: string, name: string, key: string): string | null {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*\\b${key}="([^"]*)"`, 'i'))
  return m ? decode(m[1]) : null
}

export function parseRss(xml: string): { channelTitle: string; items: FeedItem[] } {
  const channelTitle = tag(xml.split('<item>')[0] ?? '', 'title') ?? ''
  const items: FeedItem[] = []

  for (const block of xml.split('<item>').slice(1)) {
    const chunk = block.split('</item>')[0]
    const title = tag(chunk, 'title')
    const link = tag(chunk, 'link')
    const pub = tag(chunk, 'pubDate')
    if (!title || !link || !pub) continue

    const publishedAt = new Date(pub)
    if (Number.isNaN(publishedAt.getTime())) continue

    const description = tag(chunk, 'description') ?? ''
    const excerpt = decode(description.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()

    items.push({
      guid: tag(chunk, 'guid') ?? link,
      title: decode(title),
      excerpt,
      imageUrl: attr(chunk, 'enclosure', 'url') ?? attr(description, 'img', 'src'),
      url: decode(link),
      publishedAt,
    })
  }

  return { channelTitle: decode(channelTitle), items }
}

export type SyncReport = {
  sourceName: string
  url: string
  ok: boolean
  reason?: string
  fetched: number
  inserted: number
}

export async function syncFeeds(): Promise<SyncReport[]> {
  const reports: SyncReport[] = []

  for (const feed of FEEDS) {
    const report: SyncReport = { sourceName: feed.sourceName, url: feed.url, ok: false, fetched: 0, inserted: 0 }
    try {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'AnCu-RealEstate/1.0 (+https://ancu.vn) RSS reader' },
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      })
      if (!res.ok) {
        report.reason = `HTTP ${res.status}`
        reports.push(report)
        continue
      }

      const { channelTitle, items } = parseRss(await res.text())

      if (!channelTitle.includes(feed.expectChannelTitle)) {
        report.reason = `Tiêu đề kênh không khớp: nhận "${channelTitle}", chờ "${feed.expectChannelTitle}" — có thể feed đã đổi đường dẫn, KHÔNG nạp để tránh lẫn tin ngoài chuyên mục`
        reports.push(report)
        continue
      }

      report.fetched = items.length

      const known = new Set(
        (await db.externalNews.findMany({
          where: { guid: { in: items.map((i) => i.guid) } },
          select: { guid: true },
        })).map((r) => r.guid)
      )

      for (const it of items) {
        await db.externalNews.upsert({
          where: { guid: it.guid },
          create: {
            sourceName: feed.sourceName, sourceFeed: feed.url,
            guid: it.guid, title: it.title, excerpt: it.excerpt,
            imageUrl: it.imageUrl, url: it.url, publishedAt: it.publishedAt,
          },
          update: { title: it.title, excerpt: it.excerpt, imageUrl: it.imageUrl },
        })
        if (!known.has(it.guid)) report.inserted++
      }
      report.ok = true
    } catch (e) {
      report.reason = e instanceof Error ? e.message : String(e)
    }
    reports.push(report)
  }

  return reports
}

export async function getMarketNews(take = 8) {
  return db.externalNews.findMany({
    orderBy: { publishedAt: 'desc' },
    take,
    select: { id: true, sourceName: true, title: true, excerpt: true, imageUrl: true, url: true, publishedAt: true },
  })
}
