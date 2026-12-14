import { APP_NAME } from "@/config/constants"

/**
 * The shared look of every transactional email. Mail clients support only a
 * fraction of CSS, so it is built from tables and inline styles. The classes
 * only serve the dark mode of clients that read `<style>` (such as Apple Mail).
 */

const FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
// Mail clients read neither CSS variables nor Tailwind, so these repeat
// `--primary` and `--destructive` from `globals.css` (see DESIGN.md)
const BRAND_COLOR = "#e00b41"
const DANGER_COLOR = "#c13515"

export type EmailContent = {
  locale: string
  /** Where the app is reachable, for the logo and the footer links. */
  appUrl: string
  /** Inbox preview next to the subject, not visible in the email itself. */
  preview: string
  title: string
  greeting: string
  intro: string
  /** Consequences to know about, shown above the button. */
  notice?: { title: string; paragraphs: string[] }
  button: { label: string; url: string; tone?: "primary" | "danger" }
  closing: string
  /** Validity of the link and what to do if the email was unexpected. */
  note: string
  /** Footer line: why this email was sent. */
  reason: string
  tagline: string
  fallback: string
  privacy: string
  imprint: string
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char)
}

function paragraph(text: string, style = "") {
  return `<p class="text" style="margin: 0 0 16px; font-size: 16px; line-height: 1.6; color: #3f3f3f; ${style}">${text}</p>`
}

/** A titled block between two thin lines. `rows` are HTML paragraphs. */
function section(title: string, rows: string[]) {
  return `
    <div class="divider" style="margin: 0 0 24px; padding: 24px 0 10px; border-top: 1px solid #dddddd; border-bottom: 1px solid #dddddd;">
      <p class="strong" style="margin: 0 0 16px; font-size: 16px; font-weight: 700; color: #222222;">${escapeHtml(title)}</p>
      ${rows.map((row) => paragraph(row, "margin-bottom: 14px; font-size: 15px;")).join("")}
    </div>`
}

export function renderEmailHtml(content: EmailContent) {
  const { button, appUrl } = content
  const color = button.tone === "danger" ? DANGER_COLOR : BRAND_COLOR
  const url = escapeHtml(button.url)
  const base = escapeHtml(appUrl.replace(/\/$/, ""))
  const footerLink = (path: string, label: string) =>
    `<a class="muted" href="${base}${path}" style="color: #6a6a6a; text-decoration: underline;">${escapeHtml(label)}</a>`

  return `<!doctype html>
<html lang="${escapeHtml(content.locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${escapeHtml(content.title)}</title>
  <style>
    @media (max-width: 480px) {
      .card-body { padding: 28px 20px !important; }
    }
    @media (prefers-color-scheme: dark) {
      .page { background-color: #101010 !important; }
      .card { background-color: #171717 !important; border-color: #333333 !important; }
      .divider { border-color: #333333 !important; }
      .strong { color: #f5f5f5 !important; }
      .text { color: #d4d4d4 !important; }
      .muted { color: #a3a3a3 !important; }
      .link { color: #ff6b8b !important; }
    }
  </style>
</head>
<body class="page" style="margin: 0; padding: 0; background-color: #f7f7f7;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0;">${escapeHtml(content.preview)}</div>
  <table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f7f7f7; font-family: ${FONT};">
    <tr>
      <td align="center" style="padding: 32px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px;">
          <tr>
            <td align="center" style="padding: 0 0 20px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding-right: 12px;">
                    <img src="${base}/api/pwa-icon?size=96" width="44" height="44" alt="" style="display: block; border: 0; border-radius: 10px;">
                  </td>
                  <td class="strong" style="font-size: 22px; font-weight: 700; color: #222222;">${APP_NAME}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="card" style="background-color: #ffffff; border: 1px solid #dddddd; border-radius: 14px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="card-body" style="padding: 36px 40px;">
                    <h1 class="strong" style="margin: 0 0 20px; font-size: 26px; line-height: 1.3; color: #222222;">${escapeHtml(content.title)}</h1>
                    ${paragraph(escapeHtml(content.greeting), "margin-bottom: 8px;")}
                    ${paragraph(escapeHtml(content.intro))}
                    ${content.notice ? section(content.notice.title, content.notice.paragraphs.map(escapeHtml)) : ""}
                    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 28px auto;">
                      <tr>
                        <td align="center" bgcolor="${color}" style="border-radius: 8px; background-color: ${color};">
                          <a href="${url}" style="display: inline-block; padding: 14px 24px; font-size: 16px; font-weight: 500; color: #ffffff; text-decoration: none; border-radius: 8px;">${escapeHtml(button.label)}</a>
                        </td>
                      </tr>
                    </table>
                    ${paragraph(escapeHtml(content.closing))}
                    <p class="muted" style="margin: 24px 0 8px; font-size: 13px; line-height: 1.6; color: #6a6a6a;">${escapeHtml(content.note)}</p>
                    <p class="muted" style="margin: 0; font-size: 13px; line-height: 1.6; color: #6a6a6a;">${escapeHtml(content.fallback)}<br>
                      <a class="link" href="${url}" style="color: ${BRAND_COLOR}; word-break: break-all;">${url}</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="muted" align="center" style="padding: 24px 20px 0; font-size: 12px; line-height: 1.7; color: #6a6a6a;">
              ${APP_NAME}<br>
              ${escapeHtml(content.tagline)}
              <p style="margin: 12px 0;">${escapeHtml(content.reason)}</p>
              ${footerLink("/privacy", content.privacy)}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${footerLink("/imprint", content.imprint)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

/** The plain text part, for clients without HTML (and for spam filters). */
export function renderEmailText(content: EmailContent) {
  const base = content.appUrl.replace(/\/$/, "")
  return [
    content.title,
    `${content.greeting}\n${content.intro}`,
    ...(content.notice
      ? [[content.notice.title, ...content.notice.paragraphs].join("\n")]
      : []),
    `${content.button.label}:\n${content.button.url}`,
    content.closing,
    content.note,
    `--\n${APP_NAME}\n${content.tagline}\n${content.reason}\n${content.privacy}: ${base}/privacy\n${content.imprint}: ${base}/imprint`,
  ].join("\n\n")
}
