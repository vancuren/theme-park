import { GoogleGenAI } from '@google/genai'

let ai: GoogleGenAI | null = null

export function getGeminiClient(): GoogleGenAI | null {
  if (ai) return ai

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('Gemini API key not configured, using mock responses')
    return null
  }

  ai = new GoogleGenAI({ apiKey })
  return ai
}

export const GEMINI_MODEL = 'gemini-2.5-flash-preview-05-20'

// Mock responses for when API key isn't set
const MOCK_VISITOR_RESPONSES = [
  "Oh, this park is quite lovely! The rides are thrilling and the food... well, it could use a bit more seasoning if you ask me.",
  "I've been waiting in this queue FOREVER. My feet hurt, I'm hungry, and that ice cream was way too sweet. But the roller coaster was absolutely worth it!",
  "Best day ever! The Ferris wheel gave me the most amazing view. I took at least 50 photos. My friends are going to be SO jealous.",
  "I'm not sure about the haunted house — it was more silly than scary. But the bumper cars? Now THAT was fun!",
  "My kids would love this place. The carousel is charming, though I wish there was somewhere to get a proper cup of tea.",
]

const MOCK_NARRATOR_RESPONSES = [
  "A small crowd has gathered near the entrance, each visitor clutching their ticket with the quiet optimism of someone who hasn't seen the queue for the roller coaster yet.",
  "The park's newest visitor appears to be a self-described 'foodie' — they've already visited every food stall and appear to be taking detailed mental notes on the salt-to-sugar ratio.",
  "An interesting social dynamic is emerging near the Ferris wheel: three visitors who arrived separately are now engaged in what appears to be a heated debate about which ride offers the best value for money.",
  "The janitor seems to be fighting a losing battle against the post-burger-joint litter situation. One might say the park's cleanliness is... on a rollercoaster of its own.",
]

export function getMockVisitorResponse(): string {
  return MOCK_VISITOR_RESPONSES[Math.floor(Math.random() * MOCK_VISITOR_RESPONSES.length)]
}

export function getMockNarratorResponse(): string {
  return MOCK_NARRATOR_RESPONSES[Math.floor(Math.random() * MOCK_NARRATOR_RESPONSES.length)]
}
