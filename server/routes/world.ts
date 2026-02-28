import { Router } from 'express'
import { getGeminiClient, GEMINI_MODEL, getMockNarratorResponse } from '../gemini.js'
import { updateWorldSnapshot, getWorldSnapshot } from '../worldState.js'

export const worldRoutes = Router()

// Sync world state from client
worldRoutes.post('/state', (req, res) => {
  updateWorldSnapshot(req.body)
  res.json({ ok: true })
})

// Narrator commentary
worldRoutes.post('/narrator', async (_req, res) => {
  try {
    const snapshot = getWorldSnapshot()
    const ai = getGeminiClient()

    if (!ai || !snapshot) {
      res.json({ commentary: getMockNarratorResponse() })
      return
    }

    const visitorSummary = snapshot.visitors
      .slice(0, 20)
      .map(v => {
        const mood = v.happiness > 70 ? 'happy' : v.happiness > 40 ? 'neutral' : 'unhappy'
        const recentMemory = v.memories.length > 0 ? v.memories[v.memories.length - 1].details : 'just arrived'
        return `${v.name} (${mood}, ${v.state}): ${recentMemory}`
      })
      .join('\n  ')

    const context = `# AI THEME PARK - NARRATOR

You are a witty, observant park narrator — imagine David Attenborough narrating a nature documentary, but about theme park visitors. Provide 1-2 sentences of entertaining commentary about what's happening right now.

Reference specific visitors by name, specific rides, and notable events.
Be funny, insightful, and occasionally sarcastic. Point out interesting patterns.
If something is going wrong, mention it wryly. If things are going well, celebrate it dryly.
Max 100 words.

${snapshot.worldState}

## CURRENT VISITORS
  ${visitorSummary || 'The park stands empty, waiting for its first brave visitor.'}

Your observation:`

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: context,
      config: {
        temperature: 1.0,
        maxOutputTokens: 150,
      },
    })

    res.json({ commentary: response.text || getMockNarratorResponse() })
  } catch (error) {
    console.error('Narrator error:', error)
    res.json({ commentary: getMockNarratorResponse() })
  }
})
