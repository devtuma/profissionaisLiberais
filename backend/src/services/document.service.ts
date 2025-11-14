import prisma from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler';
import { encryption } from '../utils/encryption';
import { DocumentType } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export class DocumentService {
  private uploadDir: string;

  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || './uploads';
    this.ensureUploadDirs();
  }

  private ensureUploadDirs() {
    const dirs = ['documents', 'documents/professional', 'documents/patient'];
    dirs.forEach((dir) => {
      const fullPath = path.join(this.uploadDir, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    });
  }

  // ============================================
  // UPLOAD E ARMAZENAMENTO (LGPD)
  // ============================================

  async uploadDocument(
    file: Express.Multer.File,
    data: {
      professionalId?: string;
      patientId?: string;
      type: DocumentType;
      name: string;
      description?: string;
      retentionYears?: number;
      userId: string; // Para auditoria
    }
  ) {
    if (!data.professionalId && !data.patientId) {
      throw new AppError('Either professionalId or patientId is required', 400);
    }

    // Determinar diretório baseado no tipo de usuário
    const subDir = data.professionalId ? 'professional' : 'patient';
    const ownerId = data.professionalId || data.patientId;

    // Gerar nome de arquivo único e criptografado
    const fileExt = path.extname(file.originalname);
    const encryptedFileName = crypto.randomBytes(32).toString('hex') + fileExt;
    const filePath = path.join(this.uploadDir, 'documents', subDir, encryptedFileName);

    // Criptografar conteúdo do arquivo
    const fileBuffer = fs.readFileSync(file.path);
    const encryptedContent = encryption.encrypt(fileBuffer.toString('base64'));
    fs.writeFileSync(filePath, encryptedContent);

    // Remover arquivo temporário
    fs.unlinkSync(file.path);

    // Calcular data de retenção (LGPD)
    let retentionDate: Date | null = null;
    if (data.retentionYears) {
      retentionDate = new Date();
      retentionDate.setFullYear(retentionDate.getFullYear() + data.retentionYears);
    }

    // Criar registro no banco
    const document = await prisma.document.create({
      data: {
        professionalId: data.professionalId,
        patientId: data.patientId,
        type: data.type,
        name: data.name,
        description: data.description,
        filePath: encryptedFileName, // Armazenamos apenas o nome do arquivo
        fileSize: file.size,
        mimeType: file.mimetype,
        encrypted: true,
        retentionDate,
        accessLog: {
          created: {
            userId: data.userId,
            timestamp: new Date().toISOString(),
          },
        },
      },
    });

    return document;
  }

  // ============================================
  // ACESSO A DOCUMENTOS (com auditoria LGPD)
  // ============================================

  async getDocument(id: string, userId: string) {
    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      throw new AppError('Document not found', 404);
    }

    // Registrar acesso (LGPD)
    await this.logAccess(id, userId);

    return document;
  }

  async downloadDocument(id: string, userId: string): Promise<Buffer> {
    const document = await this.getDocument(id, userId);

    // Determinar caminho
    const subDir = document.professionalId ? 'professional' : 'patient';
    const filePath = path.join(this.uploadDir, 'documents', subDir, document.filePath);

    if (!fs.existsSync(filePath)) {
      throw new AppError('File not found', 404);
    }

    // Ler e descriptografar arquivo
    const encryptedContent = fs.readFileSync(filePath, 'utf8');
    const decryptedBase64 = encryption.decrypt(encryptedContent);
    const buffer = Buffer.from(decryptedBase64, 'base64');

    return buffer;
  }

  async getDocuments(filters: {
    professionalId?: string;
    patientId?: string;
    type?: DocumentType;
  }) {
    const documents = await prisma.document.findMany({
      where: filters,
      orderBy: { createdAt: 'desc' },
    });

    return documents;
  }

  // ============================================
  // GESTÃO DE RETENÇÃO (LGPD)
  // ============================================

  async updateRetention(id: string, retentionYears: number) {
    const retentionDate = new Date();
    retentionDate.setFullYear(retentionDate.getFullYear() + retentionYears);

    const document = await prisma.document.update({
      where: { id },
      data: { retentionDate },
    });

    return document;
  }

  async deleteDocument(id: string, userId: string) {
    const document = await prisma.document.findUnique({
      where: { id },
    });

    if (!document) {
      throw new AppError('Document not found', 404);
    }

    // Deletar arquivo físico
    const subDir = document.professionalId ? 'professional' : 'patient';
    const filePath = path.join(this.uploadDir, 'documents', subDir, document.filePath);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Registrar exclusão (LGPD)
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'DELETE',
        entity: 'Document',
        entityId: id,
        changes: {
          document: {
            id: document.id,
            name: document.name,
            type: document.type,
          },
        },
      },
    });

    // Deletar registro
    await prisma.document.delete({
      where: { id },
    });
  }

  // ============================================
  // LIMPEZA AUTOMÁTICA (cronjob)
  // ============================================

  async cleanExpiredDocuments() {
    const expiredDocs = await prisma.document.findMany({
      where: {
        retentionDate: {
          lte: new Date(),
        },
      },
    });

    let deleted = 0;

    for (const doc of expiredDocs) {
      try {
        await this.deleteDocument(doc.id, 'system-cleanup');
        deleted++;
      } catch (error) {
        console.error(`Failed to delete expired document ${doc.id}:`, error);
      }
    }

    return { total: expiredDocs.length, deleted };
  }

  // ============================================
  // AUDITORIA (LGPD)
  // ============================================

  private async logAccess(documentId: string, userId: string) {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) return;

    const accessLog = (document.accessLog as any) || {};
    if (!accessLog.accesses) {
      accessLog.accesses = [];
    }

    accessLog.accesses.push({
      userId,
      timestamp: new Date().toISOString(),
    });

    await prisma.document.update({
      where: { id: documentId },
      data: { accessLog },
    });

    // Também criar log de auditoria
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'ACCESS',
        entity: 'Document',
        entityId: documentId,
      },
    });
  }

  async getDocumentAccessLog(documentId: string) {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { accessLog: true },
    });

    return document?.accessLog || {};
  }
}
