"use client"

import { PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isPaidPlan, PRO_REQUIRED_ERROR } from "@/config/model/plan"
import { ChatInput } from "@/features/demo/ai/components/chat-input"
import { ChatMessages } from "@/features/demo/ai/components/chat-messages"
import { useAiChat } from "@/features/demo/ai/hooks/use-ai-chat"
import {
  type ChatSession,
  clearChatSession,
  createChatSession,
  loadChatSession,
} from "@/features/demo/ai/model/chat-session"
import { UpgradeDialog } from "@/features/subscriptions/components/upgrade-dialog"
import { useSubscription } from "@/features/subscriptions/hooks/use-subscription"
import { useFitAboveKeyboard } from "@/hooks/use-fit-above-keyboard"

/** One chat. Remounted (via `key`) for every new chat id; `useAiChat` then gets the `Chat` of that id. */
function ChatSessionView({
  session,
  model,
  onNewChat,
}: {
  session: ChatSession
  model: string
  onNewChat: () => void
}) {
  const t = useTranslations("demo.ai")
  const {
    messages,
    sendMessage,
    stop,
    regenerate,
    retry,
    edit,
    isLoading,
    error,
  } = useAiChat(session)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  useFitAboveKeyboard(rootRef)
  // Id of the user message being edited inline (ArrowUp in the empty composer or the pencil button).
  const [editingId, setEditingId] = useState<string | null>(null)

  // The AI chat is a Pro feature: on the free plan, everything that would ask
  // the model opens the upgrade dialog instead. The server enforces it; while
  // the plan is still unknown the request goes through and the server decides.
  const { data: billing, refetch: refetchPlan } = useSubscription()
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const needsUpgrade = billing !== undefined && !isPaidPlan(billing.planId)

  /** Runs `action` on Pro. Returns `false` after opening the upgrade dialog instead. */
  const askModel = (action: () => void) => {
    if (needsUpgrade) {
      setUpgradeOpen(true)
      return false
    }
    action()
    return true
  }

  // The server refused although the UI let the request through (plan not loaded
  // yet, or cached from before it ended)
  const refused = error?.message.includes(PRO_REQUIRED_ERROR) ?? false
  // biome-ignore lint/correctness/useExhaustiveDependencies: react to a new refusal only, not to a new refetch function
  useEffect(() => {
    if (!refused) return
    setUpgradeOpen(true)
    refetchPlan()
  }, [refused])

  const startEditLast = () => {
    const last = messages.findLast((m) => m.role === "user")
    if (last) setEditingId(last.id)
  }

  return (
    <div ref={rootRef} className="flex h-full w-full flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
          <span className="hidden sm:inline">{t("streamIdLabel")}</span>
          <code className="rounded bg-muted px-1 font-mono">
            {session.id.slice(0, 8)}...
          </code>
          <Badge variant="secondary" className="hidden text-xs sm:inline-flex">
            {t("cachedInRedisBadge")}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="hidden font-mono text-xs md:flex">
            {model}
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onNewChat}
            disabled={isLoading}
          >
            <PlusIcon className="size-4" />
            {t("newChat")}
          </Button>
        </div>
      </div>

      <ChatMessages
        messages={messages}
        isLoading={isLoading}
        error={error}
        editingId={editingId}
        onStartEdit={setEditingId}
        onCancelEdit={() => setEditingId(null)}
        onEdit={(messageId, text) => {
          // On the free plan the editor stays open, so the text is not lost
          if (askModel(() => edit(messageId, text))) setEditingId(null)
        }}
        onRegenerate={(messageId) => {
          askModel(() => regenerate(messageId))
        }}
        onRetry={() => {
          askModel(retry)
        }}
        onSuggestion={(text) => {
          if (askModel(() => sendMessage({ text }))) inputRef.current?.focus()
        }}
      />
      <ChatInput
        onSend={(text) => askModel(() => sendMessage({ text }))}
        onStop={stop}
        onEditLast={startEditLast}
        isLoading={isLoading}
        textareaRef={inputRef}
      />
      <UpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  )
}

/**
 * Chat demo container. The chat id lives in `sessionStorage` (see
 * `model/chat-session.ts`), so it stays the same across page refreshes and a
 * mid-stream refresh can resume the response from Redis. "New chat" swaps in a
 * fresh id. The session is read after mount, because storage does not exist
 * during server rendering.
 */
export function AiChat({ model }: { model: string }) {
  const [session, setSession] = useState<ChatSession | null>(null)

  useEffect(() => {
    setSession(loadChatSession())
  }, [])

  const startNewChat = () => {
    clearChatSession()
    setSession(createChatSession())
  }

  if (!session) {
    return (
      <div className="flex h-full flex-col gap-4 p-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-full w-full" />
      </div>
    )
  }

  return (
    <ChatSessionView
      key={session.id}
      session={session}
      model={model}
      onNewChat={startNewChat}
    />
  )
}
