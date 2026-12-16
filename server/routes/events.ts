import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import { eventLimiter } from '../middleware/rateLimit.js'
import { validateBody } from '../middleware/validate.js'
import { parseEventInput } from '../models/eventModel.js'
import * as eventController from '../controllers/eventController.js'

const router = Router()
router.post('/', eventLimiter, validateBody(parseEventInput), asyncHandler(eventController.create))

export default router
