import express from 'express'
import path from 'node:path'
import apiRouter from './routes/index.js'
import { apiLimiter } from './middleware/rateLimit.js'
import { errorHandler } from './middleware/errorHandler.js'

export function createApp() {
  const app = express()
  app.use(express.json({ limit: '512kb' }))

  app.use('/api', apiLimiter, apiRouter)

  const distDir = path.resolve(process.cwd(), 'dist')
  app.use(express.static(distDir))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(distDir, 'index.html'), (err) => {
      if (err) next()
    })
  })

  app.use(errorHandler)
  return app
}
