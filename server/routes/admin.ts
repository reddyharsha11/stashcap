import { Router } from 'express'
import { asyncHandler } from '../utils/ApiError.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { parseBulkResourceInput, parseResourceInput } from '../models/resourceModel.js'
import { parseSeriesInput } from '../models/seriesModel.js'
import { parseCategoryInput } from '../models/categoryModel.js'
import { parseFeaturedInput } from '../models/featuredModel.js'
import { parseMediaCreateInput, parseMediaSignInput } from '../models/mediaModel.js'
import {
  parseGeneralSettingsInput,
  parseHeroSettingsInput,
  parsePagesSettingsInput
} from '../models/settingsModel.js'
import {
  parseInviteUserInput,
  parseProfileUpdateInput,
  parseUpdateUserInput
} from '../models/userModel.js'
import * as resourceController from '../controllers/resourceController.js'
import * as seriesController from '../controllers/seriesController.js'
import * as categoryController from '../controllers/categoryController.js'
import * as featuredController from '../controllers/featuredController.js'
import * as mediaController from '../controllers/mediaController.js'
import * as settingsController from '../controllers/settingsController.js'
import * as analyticsController from '../controllers/analyticsController.js'
import * as userController from '../controllers/userController.js'

const router = Router()
router.use(requireAuth)

// Profile & Overview
router.get('/me', asyncHandler(userController.getMe))
router.put('/profile', validateBody(parseProfileUpdateInput), asyncHandler(userController.updateProfile))
router.get('/overview', asyncHandler(analyticsController.overview))

// Resources CRUD
router.get('/resources', asyncHandler(resourceController.listAdmin))
router.get('/resources/:id', asyncHandler(resourceController.getAdminById))
router.post('/resources', validateBody(parseResourceInput), asyncHandler(resourceController.create))
router.put('/resources/:id', validateBody(parseResourceInput), asyncHandler(resourceController.update))
router.delete('/resources/:id', asyncHandler(resourceController.remove))
router.post('/resources/bulk', validateBody(parseBulkResourceInput), asyncHandler(resourceController.bulk))

// Series CRUD
router.get('/series', asyncHandler(seriesController.listAdmin))
router.get('/series/:id', asyncHandler(seriesController.getAdminById))
router.post('/series', validateBody(parseSeriesInput), asyncHandler(seriesController.create))
router.put('/series/:id', validateBody(parseSeriesInput), asyncHandler(seriesController.update))
router.delete('/series/:id', asyncHandler(seriesController.remove))

// Categories CRUD
router.get('/categories', asyncHandler(categoryController.list))
router.post('/categories', validateBody(parseCategoryInput), asyncHandler(categoryController.create))
router.put('/categories/:id', validateBody(parseCategoryInput), asyncHandler(categoryController.update))
router.delete('/categories/:id', asyncHandler(categoryController.remove))

// Featured CRUD
router.get('/featured', asyncHandler(featuredController.listAdmin))
router.post('/featured', validateBody(parseFeaturedInput), asyncHandler(featuredController.create))
router.put('/featured/:id', validateBody(parseFeaturedInput), asyncHandler(featuredController.update))
router.delete('/featured/:id', asyncHandler(featuredController.remove))

// Media CRUD
router.get('/media', asyncHandler(mediaController.list))
router.post('/media/sign', validateBody(parseMediaSignInput), asyncHandler(mediaController.sign))
router.post('/media', validateBody(parseMediaCreateInput), asyncHandler(mediaController.create))
router.delete('/media/:id', asyncHandler(mediaController.remove))

// Hero, Pages & Analytics
router.get('/hero', asyncHandler(settingsController.getHero))
router.put('/hero', validateBody(parseHeroSettingsInput), asyncHandler(settingsController.updateHero))
router.put('/pages', validateBody(parsePagesSettingsInput), asyncHandler(settingsController.updatePages))
router.get('/analytics', asyncHandler(analyticsController.summary))

// Admin-only: Users & General/SEO Settings
router.get('/users', requireRole('admin'), asyncHandler(userController.list))
router.post('/users/invite', requireRole('admin'), validateBody(parseInviteUserInput), asyncHandler(userController.invite))
router.put('/users/:id', requireRole('admin'), validateBody(parseUpdateUserInput), asyncHandler(userController.update))
router.put('/settings', requireRole('admin'), validateBody(parseGeneralSettingsInput), asyncHandler(settingsController.updateGeneral))

export default router
