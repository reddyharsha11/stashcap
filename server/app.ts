import express from 'express'
import helmet from 'helmet'
import path from 'node:path'
import apiRouter from './routes/index.js'
import { createSsrMetaHandler, seoRouter } from './routes/seo.js'
import { apiLimiter } from './middleware/rateLimit.js'
import { errorHandler } from './middleware/errorHandler.js'

export function createApp() {
  const app = express()
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  )
  app.use(express.json({ limit: '512kb' }))

  app.use('/api', apiLimiter, apiRouter)
  app.use('/', seoRouter)

  const distDir = path.resolve(process.cwd(), 'dist')
  app.use(express.static(distDir, { index: false }))

  const ssrMetaHandler = createSsrMetaHandler(distDir)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    void ssrMetaHandler(req, res).catch(next)
  })

  app.use(errorHandler)
  return app
}
