import { Router } from 'express'
import resourcesRouter from './resources.js'
import seriesRouter from './series.js'
import categoriesRouter from './categories.js'
import featuredRouter from './featured.js'
import settingsRouter from './settings.js'
import eventsRouter from './events.js'
import adminRouter from './admin.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.json({ ok: true })
})

router.use('/resources', resourcesRouter)
router.use('/series', seriesRouter)
router.use('/categories', categoriesRouter)
router.use('/featured', featuredRouter)
router.use('/settings', settingsRouter)
router.use('/events', eventsRouter)
router.use('/admin', adminRouter)

export default router
