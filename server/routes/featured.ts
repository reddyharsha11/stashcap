import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import * as featuredController from '../controllers/featuredController.js'

const router = Router()
router.get('/', asyncHandler(featuredController.listPublic))

export default router
