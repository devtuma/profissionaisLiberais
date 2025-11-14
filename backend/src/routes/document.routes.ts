import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorize, AuthRequest } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';
import { auditLog } from '../middlewares/audit';
import { DocumentService } from '../services/document.service';

const router = Router();
const documentService = new DocumentService();

// Configure multer for file uploads
const upload = multer({
  dest: 'temp/',
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  },
});

router.use(authenticate);

// Upload document
router.post(
  '/upload',
  upload.single('file'),
  auditLog('UPLOAD', 'Document'),
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const document = await documentService.uploadDocument(req.file, {
      ...req.body,
      userId: req.user!.userId,
    });

    res.status(201).json(document);
  })
);

// Get documents
router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const documents = await documentService.getDocuments(req.query as any);
    res.json(documents);
  })
);

// Get document metadata
router.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const document = await documentService.getDocument(req.params.id, req.user!.userId);
    res.json(document);
  })
);

// Download document
router.get(
  '/:id/download',
  auditLog('DOWNLOAD', 'Document'),
  asyncHandler(async (req: AuthRequest, res) => {
    const document = await documentService.getDocument(req.params.id, req.user!.userId);
    const buffer = await documentService.downloadDocument(req.params.id, req.user!.userId);

    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${document.name}"`);
    res.send(buffer);
  })
);

// Update retention
router.patch(
  '/:id/retention',
  authorize('PROFESSIONAL', 'ADMIN'),
  asyncHandler(async (req: AuthRequest, res) => {
    const { retentionYears } = req.body;
    const document = await documentService.updateRetention(req.params.id, retentionYears);
    res.json(document);
  })
);

// Delete document
router.delete(
  '/:id',
  authorize('PROFESSIONAL', 'ADMIN'),
  auditLog('DELETE', 'Document'),
  asyncHandler(async (req: AuthRequest, res) => {
    await documentService.deleteDocument(req.params.id, req.user!.userId);
    res.status(204).send();
  })
);

// Get access log (LGPD)
router.get(
  '/:id/access-log',
  authorize('PROFESSIONAL', 'ADMIN'),
  asyncHandler(async (req: AuthRequest, res) => {
    const log = await documentService.getDocumentAccessLog(req.params.id);
    res.json(log);
  })
);

export default router;
