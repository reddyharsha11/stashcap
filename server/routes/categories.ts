import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import * as categoryController from '../controllers/categoryController.js'

const router = Router()
router.get('/', asyncHandler(categoryController.list))

export default router
