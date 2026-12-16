import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import * as seriesController from '../controllers/seriesController.js'

const router = Router()
router.get('/', asyncHandler(seriesController.listPublic))
router.get('/:slug', asyncHandler(seriesController.getPublicBySlug))

export default router
