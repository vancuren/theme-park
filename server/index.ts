import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { npcRoutes } from './routes/npc.js'
import { worldRoutes } from './routes/world.js'

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: { origin: '*' },
})

app.use(cors())
app.use(express.json({ limit: '10mb' }))

// Routes
app.use('/api/npc', npcRoutes)
app.use('/api/world', worldRoutes)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', geminiConfigured: !!process.env.GEMINI_API_KEY })
})

// Socket.IO for real-time events
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => {
  console.log(`AI Theme Park server running on port ${PORT}`)
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.warn('WARNING: GEMINI_API_KEY not set. AI features will return mock responses.')
  }
})

export { io }
