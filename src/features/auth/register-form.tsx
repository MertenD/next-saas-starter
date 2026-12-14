"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { usePlausible } from "next-plausible"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { PASSWORD_MIN_LENGTH } from "@/config/model/password"
import { isEmailError } from "@/features/auth/model/auth-errors"
import { OAuthButtons } from "@/features/auth/oauth-buttons"
import { UPGRADE_PATH } from "@/features/subscriptions/model/pro-start"
import { useErrorMessage } from "@/hooks/use-error-message"
import type { PlausibleEvents } from "@/lib/analytics"
import { authClient } from "@/lib/auth-client"
import type { OAuthProvider } from "@/lib/oauth-providers"

type RegisterFormProps = {
  oauthProviders: OAuthProvider[]
  /** From "Start with Pro": after the sign-up straight on to the payment. */
  startWithPro?: boolean
}

export default function RegisterForm({
  oauthProviders,
  startWithPro = false,
}: RegisterFormProps) {
  // Also the target of the confirmation email's link
  const afterSignUp = startWithPro ? UPGRADE_PATH : "/dashboard"
  const router = useRouter()
  const plausible = usePlausible<PlausibleEvents>()
  const [oauthLoading, setOauthLoading] = useState<OAuthProvider | null>(null)
  const t = useTranslations("auth.register")
  const tLegal = useTranslations("legal")
  const getErrorMessage = useErrorMessage()

  const registerSchema = z
    .object({
      name: z.string().min(1, t("validation.nameRequired")),
      email: z.email(t("validation.emailInvalid")),
      password: z
        .string()
        .min(1, t("validation.passwordRequired"))
        .min(
          PASSWORD_MIN_LENGTH,
          t("validation.passwordMinLength", { min: PASSWORD_MIN_LENGTH }),
        ),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordsMismatch"),
      path: ["confirmPassword"],
    })
  type RegisterFormValues = z.infer<typeof registerSchema>

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  })

  async function onSubmit(values: RegisterFormValues) {
    await authClient.signUp.email(
      {
        name: values.name,
        email: values.email,
        password: values.password,
        callbackURL: afterSignUp,
      },
      {
        onSuccess: () => {
          plausible("Sign Up")
          router.push(afterSignUp)
        },
        onError: (context) => {
          const message = getErrorMessage(context.error)
          // About the address: say it where it can be fixed
          if (isEmailError(context.error.code)) {
            form.setError("email", { message }, { shouldFocus: true })
          } else {
            toast.error(message)
          }
        },
      },
    )
  }

  async function signInWith(provider: OAuthProvider) {
    setOauthLoading(provider)
    plausible("Sign Up")
    await authClient.signIn.social(
      { provider, callbackURL: afterSignUp },
      {
        onError: (ctx) => {
          toast.error(getErrorMessage(ctx.error))
          setOauthLoading(null)
        },
      },
    )
  }

  const isPending = form.formState.isSubmitting || oauthLoading !== null

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>
            {t(startWithPro ? "proDescription" : "description")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid gap-6">
                <OAuthButtons
                  providers={oauthProviders}
                  loading={oauthLoading}
                  disabled={isPending}
                  onSignIn={signInWith}
                  namespace="auth.register"
                />
                <div className="grid gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("nameLabel")}</FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            autoComplete="name"
                            placeholder={t("namePlaceholder")}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("emailLabel")}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            autoComplete="email"
                            placeholder={t("emailPlaceholder")}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("passwordLabel")}</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            autoComplete="new-password"
                            placeholder={t("passwordPlaceholder")}
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          {t("passwordHint", { min: PASSWORD_MIN_LENGTH })}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("confirmPasswordLabel")}</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            autoComplete="new-password"
                            placeholder={t("passwordPlaceholder")}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={isPending}>
                    {t(startWithPro ? "proSubmitButton" : "submitButton")}
                  </Button>
                </div>
                <p className="text-center text-body-sm text-muted-foreground">
                  {tLegal("notice")}{" "}
                  <Link
                    href="/privacy"
                    className="underline underline-offset-4"
                  >
                    {tLegal("noticeLink")}
                  </Link>
                  .
                </p>
                {startWithPro && (
                  <div className="text-center text-sm">
                    <Link
                      href="/signup"
                      className="underline underline-offset-4"
                    >
                      {t("freeInstead")}
                    </Link>
                  </div>
                )}
                <div className="text-center text-sm">
                  {t("alreadyHaveAccount")}{" "}
                  <Link href="/login" className="underline underline-offset-4">
                    {t("loginLink")}
                  </Link>
                </div>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
