import { Router } from 'express'
import { getGeminiClient, GEMINI_MODEL, getMockVisitorResponse } from '../gemini.js'
import { getWorldSnapshot, getVisitorFromSnapshot } from '../worldState.js'

export const npcRoutes = Router()

// Full NPC dialogue endpoint
npcRoutes.post('/dialogue', async (req, res) => {
  try {
    const { visitorId, playerMessage } = req.body
    const snapshot = getWorldSnapshot()
    const visitor = snapshot ? getVisitorFromSnapshot(visitorId) : null

    const ai = getGeminiClient()

    if (!ai || !visitor || !snapshot) {
      res.json({
        message: getMockVisitorResponse(),
        thought: 'Just enjoying the park',
        mood: 'content',
      })
      return
    }

    // Build context with visitor details
    const context = buildVisitorContext(snapshot.worldState, visitor, snapshot.visitors, playerMessage)

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: context,
      config: {
        temperature: 0.9,
        maxOutputTokens: 300,
      },
    })

    const text = response.text || getMockVisitorResponse()
    const mood = visitor.happiness > 70 ? 'happy' : visitor.happiness > 40 ? 'neutral' : 'unhappy'

    res.json({
      message: text,
      thought: `Feeling ${mood} about the park`,
      mood,
    })
  } catch (error) {
    console.error('NPC dialogue error:', error)
    res.json({
      message: getMockVisitorResponse(),
      thought: 'Lost in thought',
      mood: 'confused',
    })
  }
})

// Streaming NPC dialogue endpoint
npcRoutes.post('/dialogue/stream', async (req, res) => {
  try {
    const { visitorId, playerMessage } = req.body
    const snapshot = getWorldSnapshot()
    const visitor = snapshot ? getVisitorFromSnapshot(visitorId) : null

    const ai = getGeminiClient()

    if (!ai || !visitor || !snapshot) {
      res.setHeader('Content-Type', 'text/plain')
      res.write(getMockVisitorResponse())
      res.end()
      return
    }

    const context = buildVisitorContext(snapshot.worldState, visitor, snapshot.visitors, playerMessage)

    res.setHeader('Content-Type', 'text/plain')
    res.setHeader('Transfer-Encoding', 'chunked')

    const response = await ai.models.generateContentStream({
      model: GEMINI_MODEL,
      contents: context,
      config: {
        temperature: 0.9,
        maxOutputTokens: 300,
      },
    })

    for await (const chunk of response) {
      if (chunk.text) {
        res.write(chunk.text)
      }
    }

    res.end()
  } catch (error) {
    console.error('NPC streaming error:', error)
    res.setHeader('Content-Type', 'text/plain')
    res.write(getMockVisitorResponse())
    res.end()
  }
})

function buildVisitorContext(
  worldState: string,
  visitor: NonNullable<ReturnType<typeof getVisitorFromSnapshot>>,
  allVisitors: NonNullable<ReturnType<typeof getWorldSnapshot>>['visitors'],
  playerMessage?: string,
): string {
  const memoriesText = visitor.memories
    .map(m => {
      const sign = m.happiness_impact > 0 ? '+' : m.happiness_impact < 0 ? '-' : '~'
      return `  [${sign}] ${m.event}: ${m.details}`
    })
    .join('\n')

  const nearbyVisitors = allVisitors
    .filter(v => v.id !== visitor.id)
    .slice(0, 8)
    .map(v => `${v.name}: ${v.happiness > 70 ? 'happy' : v.happiness > 40 ? 'okay' : 'unhappy'}, doing: ${v.state}`)
    .join('\n  ')

  return `# AI THEME PARK - NPC DIALOGUE

You are roleplaying as a theme park visitor. Stay fully in character.
Respond naturally based on personality and actual experiences from the memory log.
Reference specific rides, shops, and events by name. Be specific, not generic.
Keep response to 2-4 sentences. Be expressive and entertaining.
Never break character or mention being an AI.

${worldState}

## YOUR CHARACTER
- Name: ${visitor.name}
- Personality: ${visitor.personality}
- Traits: ${visitor.traits.join(', ')}
- Current mood: ${visitor.happiness > 70 ? 'Happy' : visitor.happiness > 40 ? 'Okay' : 'Unhappy'} (${Math.round(visitor.happiness)}/100)
- Hunger: ${Math.round(visitor.hunger)}/100
- Thirst: ${Math.round(visitor.thirst)}/100
- Energy: ${Math.round(visitor.energy)}/100
- Nausea: ${Math.round(visitor.nausea)}/100
- Money left: $${Math.round(visitor.money)}
- Time in park: ${Math.round(visitor.timeInPark)}s
- Currently: ${visitor.state}

## YOUR MEMORIES
${memoriesText || '  No experiences yet — just arrived!'}

## PEOPLE AROUND YOU
  ${nearbyVisitors || 'No one nearby'}

${playerMessage ? `## THE PARK MANAGER ASKS YOU: "${playerMessage}"` : '## Share your current thoughts about the park.'}

Respond as ${visitor.name} in first person:`
}
