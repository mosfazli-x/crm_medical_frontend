<template>
  <div class="app-rise sup">
    <!-- Header -->
    <div class="sup-head">
      <span class="sup-head__title"><Icon name="lucide:life-buoy" size="18" /> پشتیبانی هوشمند</span>
      <button v-if="messages.length" type="button" class="app-iconbtn" aria-label="پاک کردن گفتگو" @click="clearMessages">
        <Icon name="lucide:trash-2" size="16" />
      </button>
    </div>

    <!-- Messages -->
    <div class="sup-list">
      <div v-if="!messages.length" class="sup-empty">
        <span class="app-empty__icon"><Icon name="lucide:sparkles" size="26" /></span>
        <p>سلام! سوال خود را بپرسید؛ دستیار هوشمند کلینیک پاسخ می‌دهد.</p>
        <div class="sup-prompts">
          <button v-for="p in prompts" :key="p" type="button" class="sup-prompt" @click="ask(p)">{{ p }}</button>
        </div>
      </div>

      <template v-for="m in messages" :key="m.id">
        <div class="sup-msg" :class="`sup-msg--${m.role}`">
          <div class="sup-bubble">
            <p class="sup-bubble__text">{{ m.content }}</p>
            <div v-if="m.role === 'assistant' && m.needsConfirmation && !m.confirmed" class="sup-feedback">
              <span>این پاسخ مفید بود؟</span>
              <button type="button" class="sup-fb sup-fb--up" @click="confirmAnswer(m.ticketId || '', true)">
                <Icon name="lucide:thumbs-up" size="15" />
              </button>
              <button type="button" class="sup-fb sup-fb--down" @click="confirmAnswer(m.ticketId || '', false)">
                <Icon name="lucide:thumbs-down" size="15" />
              </button>
            </div>
          </div>
        </div>
      </template>

      <div v-if="isLoading" class="sup-msg sup-msg--assistant">
        <div class="sup-bubble sup-bubble--typing">
          <span class="sup-dot" /><span class="sup-dot" /><span class="sup-dot" />
        </div>
      </div>
      <div ref="bottom" />
    </div>

    <!-- Composer -->
    <div class="sup-compose">
      <input
        v-model="draft"
        class="sup-input"
        type="text"
        placeholder="سوال خود را بنویسید…"
        :disabled="isLoading"
        @keydown.enter.prevent="send"
      >
      <button type="button" class="sup-send" :disabled="isLoading || !draft.trim()" aria-label="ارسال" @click="send">
        <Icon :name="isLoading ? 'lucide:loader-2' : 'lucide:send'" size="18" :class="{ 'app-spin': isLoading }" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'

definePageMeta({ layout: 'app', appTitle: 'پشتیبانی', appSubtitle: 'دستیار هوشمند کلینیک' })

const { messages, isLoading, askQuestion, confirmAnswer, clearMessages } = useSupportChat()

const draft = ref('')
const bottom = ref<HTMLElement | null>(null)

const prompts = [
  'چطور یک نوبت جدید ثبت کنم؟',
  'چطور کاربر جدید اضافه کنم؟',
  'گزارش مالی را از کجا ببینم؟',
]

function ask(text: string) {
  void askQuestion(text)
}

function send() {
  const text = draft.value.trim()
  if (!text || isLoading.value) return
  draft.value = ''
  void askQuestion(text)
}

function scrollToBottom() {
  void nextTick(() => bottom.value?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
}

watch(() => messages.value.length, scrollToBottom)
watch(isLoading, (v) => { if (v) scrollToBottom() })
</script>

<style scoped>
.sup {
  display: flex;
  flex-direction: column;
  min-height: calc(100dvh - var(--app-topbar-h) - var(--app-nav-h) - 80px);
}

.sup-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.sup-head__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14.5px;
  font-weight: 800;
  color: var(--app-text);
}

.sup-list {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sup-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 16px;
  text-align: center;
}

.sup-empty p {
  font-size: 13.5px;
  color: var(--app-text-2);
  line-height: 1.8;
}

.sup-prompts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 360px;
}

.sup-prompt {
  padding: 11px 14px;
  border-radius: 12px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 13px;
  text-align: start;
  cursor: pointer;
}

.sup-prompt:active {
  transform: scale(0.98);
}

.sup-msg {
  display: flex;
}

.sup-msg--user {
  justify-content: flex-start;
}

.sup-msg--assistant,
.sup-msg--system {
  justify-content: flex-end;
}

.sup-msg--system {
  justify-content: center;
}

.sup-bubble {
  max-width: 82%;
  padding: 11px 14px;
  border-radius: 16px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
}

.sup-msg--user .sup-bubble {
  background: var(--app-brand);
  border-color: transparent;
  color: #fff;
  border-end-start-radius: 5px;
}

.sup-msg--assistant .sup-bubble {
  border-end-end-radius: 5px;
}

.sup-msg--system .sup-bubble {
  background: var(--app-surface-2);
  border-color: transparent;
  max-width: 90%;
  text-align: center;
}

.sup-bubble__text {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
}

.sup-msg--user .sup-bubble__text {
  color: #fff;
}

.sup-feedback {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--app-border);
  font-size: 11.5px;
  color: var(--app-muted);
}

.sup-fb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  border: 1px solid var(--app-border);
  background: var(--app-surface-2);
  color: var(--app-text-2);
  cursor: pointer;
}

.sup-fb--up {
  color: var(--app-income);
}

.sup-fb--down {
  color: var(--app-expense);
}

.sup-bubble--typing {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.sup-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--app-muted);
  animation: sup-blink 1.2s infinite ease-in-out;
}

.sup-dot:nth-child(2) { animation-delay: 0.2s; }
.sup-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes sup-blink {
  0%, 80%, 100% { opacity: 0.3; }
  40% { opacity: 1; }
}

.sup-compose {
  position: sticky;
  bottom: calc(var(--app-nav-h) + env(safe-area-inset-bottom, 0px) + 8px);
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding-top: 10px;
  background: var(--app-bg);
}

.sup-input {
  flex: 1 1 auto;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  color: var(--app-text);
  font-family: inherit;
  font-size: 14px;
  outline: none;
}

.sup-input:focus {
  border-color: var(--app-brand);
  box-shadow: 0 0 0 3px var(--app-brand-soft);
}

.sup-send {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  border: none;
  background: var(--app-brand);
  color: #fff;
  cursor: pointer;
}

.sup-send:disabled {
  opacity: 0.5;
  pointer-events: none;
}
</style>
