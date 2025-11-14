import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';
import { CouncilService } from '../services/council.service';

const router = Router();
const councilService = new CouncilService();

router.use(authenticate);

// Validate council registration
router.get(
  '/validate/:councilType/:number/:state',
  asyncHandler(async (req, res) => {
    const { councilType, number, state } = req.params;
    const result = await councilService.validateCouncil(councilType, number, state);
    res.json(result);
  })
);

export default router;
