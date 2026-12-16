import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import * as settingsController from '../controllers/settingsController.js'

const router = Router()
router.get('/', asyncHandler(settingsController.getPublic))

export default router
