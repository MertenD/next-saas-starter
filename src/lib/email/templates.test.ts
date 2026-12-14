import { describe, expect, it } from "vitest"
import { SUPPORTED_LOCALES } from "@/config/model/locale"
import { getEmailLocale } from "./locale"
import {
  deleteAccountEmail,
  greetingName,
  resetPasswordEmail,
  verifyEmail,
} from "./templates"

const params = {
  appUrl: "https://app.test/",
  url: "https://app.test/verify?token=a&callbackURL=%2F",
  name: "Anna Muster",
}

describe("email templates", () => {
  it.each(SUPPORTED_LOCALES)("fill every text in %s", (locale) => {
    for (const build of [verifyEmail, resetPasswordEmail, deleteAccountEmail]) {
      const email = build({ ...params, locale })
      for (const part of [email.subject, email.html, email.text]) {
        // A missing message shows its key, a missing value its placeholder
        expect(part).not.toMatch(/emails\.|\{(app|name)\}/)
      }
      expect(email.html).toContain("Anna")
      expect(email.html).toContain("https://app.test/api/pwa-icon?size=96")
      expect(email.html).toContain("token=a&amp;callbackURL")
      expect(email.text).toContain(params.url)
    }
  })

  it("only greets with a plain first name", () => {
    expect(greetingName("  Zoë Müller ")).toBe("Zoë")
    expect(greetingName("www.evil.test")).toBeUndefined()
    expect(greetingName("<b>")).toBeUndefined()
    expect(greetingName("")).toBeUndefined()
  })
})

describe("getEmailLocale", () => {
  const request = (headers: Record<string, string>) =>
    new Request("https://app.test", { headers })

  it("prefers the user, then the cookie, then the default", () => {
    const headers = { cookie: "a=1; ui-locale=de" }
    expect(getEmailLocale("en", request(headers))).toBe("en")
    expect(getEmailLocale(null, request(headers))).toBe("de")
    expect(getEmailLocale("fr", request({}))).toBe("en")
    expect(getEmailLocale(undefined, undefined)).toBe("en")
  })
})
