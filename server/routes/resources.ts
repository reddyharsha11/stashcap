import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import * as resourceController from '../controllers/resourceController.js'

const router = Router()
router.get('/', asyncHandler(resourceController.listPublic))
router.get('/:slug', asyncHandler(resourceController.getPublicBySlug))

export default router
