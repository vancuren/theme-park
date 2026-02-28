export interface NpcDialogueResponse {
  message: string
  thought: string
  mood: string
}

export interface NarratorResponse {
  commentary: string
}

export async function fetchNpcDialogue(
  visitorId: string,
  playerMessage?: string,
): Promise<NpcDialogueResponse> {
  const res = await fetch('/api/npc/dialogue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId, playerMessage }),
  })
  if (!res.ok) {
    return { message: 'Hmm, I seem to have lost my train of thought...', thought: '', mood: 'confused' }
  }
  return res.json()
}

export async function* streamNpcDialogue(
  visitorId: string,
  playerMessage?: string,
): AsyncGenerator<string> {
  const res = await fetch('/api/npc/dialogue/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId, playerMessage }),
  })

  if (!res.ok || !res.body) {
    yield 'Hmm, I seem to have lost my train of thought...'
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const text = decoder.decode(value, { stream: true })
    yield text
  }
}

export async function fetchNarratorCommentary(): Promise<NarratorResponse> {
  const res = await fetch('/api/world/narrator', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) {
    return { commentary: '' }
  }
  return res.json()
}

export async function syncWorldState(state: unknown): Promise<void> {
  await fetch('/api/world/state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  })
}
