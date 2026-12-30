import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'

export type ThuCanGui = {
  den: string
  tieuDe: string
  text: string
  html?: string
}

function bien(ten: string): string | null {
  const v = process.env[ten]?.trim()
  return v ? v : null
}

const HOST_MAC_DINH = 'smtp.gmail.com'
const PORT_MAC_DINH = 465

function cauHinh() {
  const user = bien('SMTP_USER')
  const pass = bien('SMTP_PASS')
  if (!user || !pass) return null

  const thoPort = bien('SMTP_PORT')
  const soPort = thoPort ? Number(thoPort) : NaN
  const port = Number.isInteger(soPort) && soPort > 0 && soPort <= 65535 ? soPort : PORT_MAC_DINH

  return {
    host: bien('SMTP_HOST') ?? HOST_MAC_DINH,
    port,
    secure: port === 465,
    auth: { user, pass },
  }
}

let transporter: Transporter | null = null
function layTransporter(cfg: NonNullable<ReturnType<typeof cauHinh>>): Transporter {
  transporter ??= nodemailer.createTransport(cfg)
  return transporter
}

export async function guiMail(thu: ThuCanGui): Promise<void> {
  const cfg = cauHinh()

  if (!cfg) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Chưa cấu hình SMTP_USER/SMTP_PASS — không gửi được thư.')
    }
    console.log(
      `\n[thư giả lập — chưa cấu hình SMTP]\n  tới:      ${thu.den}\n  tiêu đề:  ${thu.tieuDe}\n  nội dung: ${thu.text}\n`
    )
    return
  }

  await layTransporter(cfg).sendMail({
    from: bien('SMTP_FROM') ?? cfg.auth.user,
    to: thu.den,
    subject: thu.tieuDe,
    text: thu.text,
    html: thu.html,
  })
}

export function coCauHinhSmtp(): boolean {
  return cauHinh() !== null
}
