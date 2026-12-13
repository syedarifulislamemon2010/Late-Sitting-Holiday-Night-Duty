import { auditRbacRequest } from '@/lib/rbac-audit';
import logger from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, invalidateUserCache } from '@/lib/auth-wrapper';
import { logActivity } from '@/lib/audit';
import { db } from '@/lib/db';
import * as schema from '@/db/schema';
import { sql } from 'drizzle-orm';

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { backupRestoreSchema } from '@/validations/backup.schema';

const BACKUP_DIR = path.join(process.cwd(), 'backups');
const HISTORY_FILE = path.join(BACKUP_DIR, 'history.json');

function ensureBackupStorage() {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
    if (!fs.existsSync(HISTORY_FILE)) {
      fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
    }
  } catch (err) {
    logger.error('Failed to initialize backup directory', err);
  }
}

const isBuildOrTest =
  process.env.NEXT_PHASE === 'phase-production-build' ||
  process.env.NODE_ENV === 'test' ||
  !!process.env.CI ||
  process.env.npm_lifecycle_event === 'build';

const rawKey = process.env.BACKUP_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET;
if (!rawKey && process.env.NODE_ENV === 'production' && !isBuildOrTest) {
  throw new Error('🚨 [Critical Security Error]: BACKUP_ENCRYPTION_KEY or NEXTAUTH_SECRET is required in production.');
}
const effectiveKey = rawKey || (isBuildOrTest || process.env.NODE_ENV !== 'production' ? 'ci-build-temporary-nextauth-secret-key-2026' : undefined);
if (!effectiveKey) {
  throw new Error('🚨 [Critical Security Error]: Backup encryption key is missing.');
}
const ENCRYPTION_KEY = crypto.createHash('sha256').update(effectiveKey).digest();

function encryptData(data: string) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    encryptedData: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64')
  };
}

function decryptData(encryptedData: string, ivBase64: string, authTagBase64: string) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivBase64, 'base64'));
  decipher.setAuthTag(Buffer.from(authTagBase64, 'base64'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(encryptedData, 'base64')), decipher.final()]);
  return decrypted.toString('utf8');
}

function addHistoryLog(log: Record<string, unknown>) {
  try {
    ensureBackupStorage();
    let history: Record<string, unknown>[] = [];
    if (fs.existsSync(HISTORY_FILE)) {
      history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
    }
    history.push(log);
    // Keep maximum 100 recent backup logs to avoid runaway file size
    if (history.length > 100) {
      history = history.slice(-100);
    }
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
  } catch (error) {
    logger.error('Failed to write backup history', error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) auditRbacRequest('GET', '/api/backup', currentUser);
    // Allow cron secret bypass with constant-time comparison
    let isCron = false;
    const CRON_SECRET = process.env.CRON_SECRET;
    if (CRON_SECRET) {
      const authHeader = req.headers.get('authorization');
      const bearerSecret = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
      const headerSecret = req.headers.get('x-cron-secret') || req.headers.get('cron_secret') || bearerSecret;
      if (headerSecret && headerSecret.length === CRON_SECRET.length) {
        isCron = crypto.timingSafeEqual(Buffer.from(headerSecret, 'utf-8'), Buffer.from(CRON_SECRET, 'utf-8'));
      }
    }
    
    if (!isCron && (!currentUser || currentUser.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'unauthorized', message: 'অননুমোদিত প্রবেশ!' }, { status: 401 });
    }

    const action = req.nextUrl.searchParams.get('action');
    if (action === 'history') {
      const history = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
      return NextResponse.json(history);
    }

    // Fetch all tables
    const allData = {
      cells: await db.select().from(schema.cells),
      users: await db.select().from(schema.users),
      userCells: await db.select().from(schema.userCells),
      employees: await db.select().from(schema.employees),
      duties: await db.select().from(schema.duties),
      holidays: await db.select().from(schema.holidays),
      officeOrders: await db.select().from(schema.officeOrders),
      leaveApplications: await db.select().from(schema.leaveApplications),
      lunchBills: await db.select().from(schema.lunchBills),
      executives: await db.select().from(schema.executives),
      documents: await db.select().from(schema.documents),
      manualDocuments: await db.select().from(schema.manualDocuments),
      auditLogs: await db.select().from(schema.auditLogs),
      hardwareRequisitions: await db.select().from(schema.hardwareRequisitions),
      hardwareRequisitionItems: await db.select().from(schema.hardwareRequisitionItems),
      tazCommitteeForms: await db.select().from(schema.tazCommitteeForms),
      trash: await db.select().from(schema.trash),
    };

    const format = req.nextUrl.searchParams.get('format');
    if (format === 'raw' || req.nextUrl.searchParams.get('includeRaw') === 'true') {
      return NextResponse.json(
        { error: 'raw_export_disabled', message: 'নিরাপত্তার স্বার্থে আনএনক্রিপ্টেড কাঁচা ব্যাকআপ ডাউনলোড বন্ধ রাখা হয়েছে।' },
        { status: 403 }
      );
    }

    const dataString = JSON.stringify(allData);
    const checksum = crypto.createHash('sha256').update(dataString).digest('hex');
    const recordCounts: Record<string, number> = {};
    Object.entries(allData).forEach(([key, val]) => {
      recordCounts[key] = Array.isArray(val) ? val.length : 0;
    });

    const encrypted = encryptData(dataString);

    const responseData = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      checksum,
      tablesCount: Object.keys(allData).length,
      recordCounts,
      payload: encrypted, // Always encrypted with AES-256-GCM
    };

    // Save locally
    const fileName = `backup-${new Date().toISOString().split('T')[0]}-${Date.now()}.json`;
    const filePath = path.join(BACKUP_DIR, fileName);
    fs.writeFileSync(filePath, JSON.stringify(responseData, null, 2));

    // Log to history & audit log
    addHistoryLog({
      id: fileName,
      date: new Date().toISOString(),
      size: fs.statSync(filePath).size,
      status: 'success',
      tablesCount: Object.keys(allData).length,
    });

    await logActivity({
      username: currentUser ? currentUser.username : 'CRON_BACKUP',
      action: 'BACKUP_EXPORT',
      entityType: 'BACKUP',
      entityId: fileName,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1',
      userAgent: req.headers.get('user-agent') || 'Unknown',
      details: `${currentUser ? `${currentUser.name} (@${currentUser.username})` : 'Scheduled Cron'} এনক্রিপ্টেড ডাটাবেস ব্যাকআপ ডাউনলোড/তৈরি করেছেন (${fileName})।`
    }).catch((e) => logger.warn('Audit log failed on backup export:', e));

    return new NextResponse(JSON.stringify(responseData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="backup-${new Date().toISOString().split('T')[0]}.json"`,
      },
    });
  } catch (error) {
    logger.error('Backup generation error:', error);
    return NextResponse.json({ error: 'internal_error', message: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (currentUser) auditRbacRequest('POST', '/api/backup', currentUser);
    if (!currentUser || currentUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'unauthorized', message: 'অননুমোদিত প্রবেশ!' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'bad_request', message: 'No file provided' }, { status: 400 });
    }

    const text = await file.text();
    const parsedInput = JSON.parse(text);
    const schemaCheck = backupRestoreSchema.safeParse(parsedInput);
    if (!schemaCheck.success) {
      return NextResponse.json({ error: 'invalid_format', message: 'Invalid backup JSON payload structure.' }, { status: 400 });
    }
    
    let backupData = parsedInput;
    let isManifest = false;
    
    if (parsedInput.version === '1.0') {
      isManifest = true;
      
      if (parsedInput.payload && parsedInput.payload.encryptedData) {
        try {
          const decryptedStr = decryptData(parsedInput.payload.encryptedData, parsedInput.payload.iv, parsedInput.payload.authTag);
          backupData = JSON.parse(decryptedStr);
        } catch {
          return NextResponse.json({ error: 'decryption_failed', message: 'Failed to decrypt backup data. Invalid key or corrupted data.' }, { status: 400 });
        }
      } else if (parsedInput.data) {
        backupData = parsedInput.data;
      } else {
         return NextResponse.json({ error: 'invalid_format', message: 'No valid data payload found in backup file.' }, { status: 400 });
      }
      
      const dataString = JSON.stringify(backupData);
      const computedChecksum = crypto.createHash('sha256').update(dataString).digest('hex');
      
      if (computedChecksum !== parsedInput.checksum) {
        return NextResponse.json({ error: 'integrity_error', message: 'Backup file checksum validation failed. Data may be corrupted or tampered with.' }, { status: 400 });
      }
    }

    // This is a highly destructive operation. We use transactions to ensure all or nothing.
    // Drizzle doesn't easily support dynamic truncate across all tables in order, 
    // but we can just use raw sql for the truncate.
    
    const recordCounts: Record<string, number> = {};

    await db.transaction(async (tx) => {
      // Temporarily disable foreign key constraints for bulk loading
      // For Postgres, we can TRUNCATE with CASCADE
      const tableNames = [
        'HardwareRequisitionItem', 'HardwareRequisition', 'TazCommitteeForm',
        'LeaveApplication', 'LunchBill', 'Duty', 'Employee', '_UserCells',
        'User', 'Cell', 'Holiday', 'OfficeOrder', 'Executive', 'Document',
        'ManualDocument', 'AuditLog', 'Trash'
      ];

      for (const tableName of tableNames) {
        await tx.execute(sql.raw(`TRUNCATE TABLE "${tableName}" CASCADE`));
      }

      // Re-insert data in correct order to respect foreign keys (User and Cell first, then dependents)
      if (backupData.cells?.length) { await tx.insert(schema.cells).values(backupData.cells); recordCounts.cells = backupData.cells.length; }
      if (backupData.users?.length) { await tx.insert(schema.users).values(backupData.users); recordCounts.users = backupData.users.length; }
      if (backupData.userCells?.length) { await tx.insert(schema.userCells).values(backupData.userCells); recordCounts.userCells = backupData.userCells.length; }
      if (backupData.employees?.length) { await tx.insert(schema.employees).values(backupData.employees); recordCounts.employees = backupData.employees.length; }
      if (backupData.duties?.length) { await tx.insert(schema.duties).values(backupData.duties); recordCounts.duties = backupData.duties.length; }
      if (backupData.holidays?.length) { await tx.insert(schema.holidays).values(backupData.holidays); recordCounts.holidays = backupData.holidays.length; }
      if (backupData.officeOrders?.length) { await tx.insert(schema.officeOrders).values(backupData.officeOrders); recordCounts.officeOrders = backupData.officeOrders.length; }
      if (backupData.leaveApplications?.length) { await tx.insert(schema.leaveApplications).values(backupData.leaveApplications); recordCounts.leaveApplications = backupData.leaveApplications.length; }
      if (backupData.lunchBills?.length) { await tx.insert(schema.lunchBills).values(backupData.lunchBills); recordCounts.lunchBills = backupData.lunchBills.length; }
      if (backupData.executives?.length) { await tx.insert(schema.executives).values(backupData.executives); recordCounts.executives = backupData.executives.length; }
      if (backupData.documents?.length) { await tx.insert(schema.documents).values(backupData.documents); recordCounts.documents = backupData.documents.length; }
      if (backupData.manualDocuments?.length) { await tx.insert(schema.manualDocuments).values(backupData.manualDocuments); recordCounts.manualDocuments = backupData.manualDocuments.length; }
      if (backupData.auditLogs?.length) { await tx.insert(schema.auditLogs).values(backupData.auditLogs); recordCounts.auditLogs = backupData.auditLogs.length; }
      if (backupData.hardwareRequisitions?.length) { await tx.insert(schema.hardwareRequisitions).values(backupData.hardwareRequisitions); recordCounts.hardwareRequisitions = backupData.hardwareRequisitions.length; }
      if (backupData.hardwareRequisitionItems?.length) { await tx.insert(schema.hardwareRequisitionItems).values(backupData.hardwareRequisitionItems); recordCounts.hardwareRequisitionItems = backupData.hardwareRequisitionItems.length; }
      if (backupData.tazCommitteeForms?.length) { await tx.insert(schema.tazCommitteeForms).values(backupData.tazCommitteeForms); recordCounts.tazCommitteeForms = backupData.tazCommitteeForms.length; }
      if (backupData.trash?.length) { await tx.insert(schema.trash).values(backupData.trash); recordCounts.trash = backupData.trash.length; }
      
      // Update sequences to max ID
      for (const tableName of tableNames) {
        if (tableName === '_UserCells') continue; // No ID sequence
        try {
          await tx.execute(sql.raw(`SELECT setval('"${tableName}_id_seq"', COALESCE((SELECT MAX(id)+1 FROM "${tableName}"), 1), false)`));
        } catch (e) {
          logger.warn(`Could not set sequence for ${tableName}:`, e);
        }
      }
    });

    invalidateUserCache();

    await logActivity({
      username: currentUser.username,
      action: 'BACKUP_RESTORE',
      entityType: 'BACKUP',
      entityId: file.name,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1',
      userAgent: req.headers.get('user-agent') || 'Unknown',
      details: `${currentUser.name} (@${currentUser.username}) ব্যাকআপ ফাইল (${file.name}) থেকে ডাটাবেস রিস্টোর করেছেন।`
    }).catch((e) => logger.warn('Audit log failed on backup restore:', e));

    return NextResponse.json({ 
      success: true, 
      message: 'Database restored successfully',
      restoredRecords: recordCounts,
      isManifest
    });
  } catch (error) {
    logger.error('Restore error:', error);
    return NextResponse.json({ error: 'internal_error', message: 'Internal Server Error' }, { status: 500 });
  }
}
