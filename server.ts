import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { SEED_ISSUES, SEED_NOTIFICATIONS, SEED_USERS } from './src/data/seedData';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  generateIssueId,
  suggestDepartmentForCategory,
} from './src/utils/civicLogic';
import type {
  CitizenNotification,
  DepartmentName,
  IssueCategory,
  IssuePriority,
  IssueReport,
  IssueStatus,
  UserProfile,
} from './src/types/civic';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DatabaseState {
  users: StoredUser[];
  issues: IssueReport[];
  notifications: CitizenNotification[];
  adminPasscodeHash?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'civicconnect-db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signSessionToken(payload: { userId: string; role: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): { userId: string; role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      userId: string;
      role: string;
      exp: number;
    };
    if (!parsed.userId || !parsed.role || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function loadDatabase(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (Array.isArray(parsed.issues) && Array.isArray(parsed.users)) {
        return parsed;
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  const initialUsers: StoredUser[] = SEED_USERS.map((u) => ({
    ...u,
    passwordHash: hashPassword(u.role === 'admin' ? 'CivicAdmin2026!' : 'CivicCitizen2026!'),
  }));
  const initial: DatabaseState = {
    users: initialUsers,
    issues: SEED_ISSUES,
    notifications: SEED_NOTIFICATIONS,
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

let db: DatabaseState = loadDatabase();

function saveDatabase(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...profile } = user;
  return profile;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

function attachAuthUser(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      const user = db.users.find((u) => u.id === verified.userId);
      if (user) {
        req.authUser = user;
      }
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));
  app.use(attachAuthUser);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(getGeminiClient()),
      issueCount: db.issues.length,
    });
  });

  // --- Auth Routes ---
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      res.json({ user: null });
      return;
    }
    res.json({ user: sanitizeUser(req.authUser) });
  });

  app.post('/api/auth/demo', (req, res) => {
    const { role } = req.body as { role?: 'citizen' | 'admin' };
    const target =
      role === 'admin'
        ? db.users.find((u) => u.role === 'admin')
        : db.users.find((u) => u.role === 'citizen');
    if (!target) {
      res.status(404).json({ error: 'Demo account unavailable.' });
      return;
    }
    const token = signSessionToken({
      userId: target.id,
      role: target.role,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    });
    res.json({ token, user: sanitizeUser(target) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, neighborhood, phone } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      neighborhood?: string;
      phone?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `citizen-${crypto.randomUUID().slice(0, 8)}`,
      email: normalizedEmail,
      name: name.trim(),
      role: 'citizen',
      neighborhood: neighborhood?.trim() || 'Civic Center',
      phone: phone?.trim() || '',
      joinedAt: new Date().toISOString(),
      notificationsEnabled: true,
      emailAlertsEnabled: true,
      passwordHash: hashPassword(password),
    };

    db.users.push(newUser);
    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: newUser.id,
      title: 'Welcome to CIVICCONNECT',
      message: 'Your citizen account is active. Submit reports and track municipal crews in real time.',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    saveDatabase();

    const token = signSessionToken({
      userId: newUser.id,
      role: newUser.role,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password, expectedRole } = req.body as {
      email?: string;
      password?: string;
      expectedRole?: 'citizen' | 'admin';
    };

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    // Check configured ADMIN_PASSCODE override if logging in as admin
    if (expectedRole === 'admin' && process.env.ADMIN_PASSCODE) {
      const adminUser = user?.role === 'admin' ? user : db.users.find((u) => u.role === 'admin');
      if (adminUser && password === process.env.ADMIN_PASSCODE) {
        const token = signSessionToken({
          userId: adminUser.id,
          role: 'admin',
          exp: Date.now() + 1000 * 60 * 60 * 24,
        });
        res.json({ token, user: sanitizeUser(adminUser) });
        return;
      }
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({
        error:
          expectedRole === 'admin'
            ? 'This account does not have administrator permissions.'
            : 'Please use the Admin Login portal for municipal accounts.',
      });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.patch('/api/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { name, neighborhood, phone, notificationsEnabled, emailAlertsEnabled } = req.body as Partial<UserProfile>;

    if (typeof name === 'string' && name.trim().length >= 2) {
      user.name = name.trim();
    }
    if (typeof neighborhood === 'string' && neighborhood.trim().length > 0) {
      user.neighborhood = neighborhood.trim();
    }
    if (typeof phone === 'string') {
      user.phone = phone.trim();
    }
    if (typeof notificationsEnabled === 'boolean') {
      user.notificationsEnabled = notificationsEnabled;
    }
    if (typeof emailAlertsEnabled === 'boolean') {
      user.emailAlertsEnabled = emailAlertsEnabled;
    }
    saveDatabase();
    res.json({ user: sanitizeUser(user) });
  });

  // --- Issues Routes ---
  app.get('/api/issues', (_req, res) => {
    const sorted = [...db.issues].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    res.json({ issues: sorted });
  });

  app.get('/api/issues/:id', (req, res) => {
    const issue = db.issues.find((i) => i.id === req.params.id);
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    res.json({ issue });
  });

  app.post('/api/issues', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = req.authUser!;
    const body = req.body as {
      title?: string;
      description?: string;
      category?: IssueCategory;
      priority?: IssuePriority;
      locationAddress?: string;
      neighborhood?: string;
      latitude?: number;
      longitude?: number;
      images?: string[];
    };

    if (!body.title || body.title.trim().length < 5) {
      res.status(400).json({ error: 'Issue title must be at least 5 characters.' });
      return;
    }
    if (!body.description || body.description.trim().length < 15) {
      res.status(400).json({ error: 'Description must be at least 15 characters.' });
      return;
    }
    if (!body.category || !ISSUE_CATEGORIES.includes(body.category)) {
      res.status(400).json({ error: 'Valid issue category is required.' });
      return;
    }
    if (!body.locationAddress || body.locationAddress.trim().length < 4) {
      res.status(400).json({ error: 'Location address is required.' });
      return;
    }
    if (typeof body.latitude !== 'number' || typeof body.longitude !== 'number') {
      res.status(400).json({ error: 'Map coordinates are required.' });
      return;
    }

    const priority: IssuePriority =
      body.priority && ISSUE_PRIORITIES.includes(body.priority) ? body.priority : 'Medium';

    const safeImages = Array.isArray(body.images)
      ? body.images.filter(
          (img) =>
            typeof img === 'string' &&
            (img.startsWith('/src/assets/') || img.startsWith('data:image/'))
        ).slice(0, 4)
      : [];

    const now = new Date().toISOString();
    const id = generateIssueId(db.issues.map((i) => i.id));
    const suggestedDept = suggestDepartmentForCategory(body.category);

    const created: IssueReport = {
      id,
      title: body.title.trim(),
      description: body.description.trim(),
      category: body.category,
      status: 'Submitted',
      priority,
      locationAddress: body.locationAddress.trim(),
      neighborhood: body.neighborhood?.trim() || actor.neighborhood || 'Civic Center',
      latitude: body.latitude,
      longitude: body.longitude,
      images: safeImages,
      reporterId: actor.id,
      reporterName: actor.name,
      reporterEmail: actor.email,
      assignedDepartment: suggestedDept,
      adminNotes: [],
      citizenUpdates: [],
      statusHistory: [
        {
          id: `sh-${crypto.randomUUID().slice(0, 8)}`,
          status: 'Submitted',
          note: 'Report logged by citizen and queued for municipal triage.',
          actorName: actor.name,
          actorRole: 'citizen',
          timestamp: now,
        },
      ],
      upvotes: 1,
      createdAt: now,
      updatedAt: now,
    };

    db.issues.unshift(created);
    db.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: actor.id,
      issueId: created.id,
      title: `Report Logged: ${created.id}`,
      message: `Your ${created.category} report at ${created.locationAddress} has been received.`,
      isRead: false,
      createdAt: now,
    });
    saveDatabase();

    res.status(201).json({ issue: created });
  });

  app.post('/api/issues/:id/upvote', (req, res) => {
    const issue = db.issues.find((i) => i.id === req.params.id);
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    issue.upvotes += 1;
    issue.updatedAt = new Date().toISOString();
    saveDatabase();
    res.json({ issue });
  });

  app.post('/api/issues/:id/updates', requireAuth, (req: AuthenticatedRequest, res) => {
    const issue = db.issues.find((i) => i.id === req.params.id);
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    const actor = req.authUser!;
    if (actor.role !== 'admin' && issue.reporterId !== actor.id) {
      res.status(403).json({ error: 'You can only post citizen updates on your own reports.' });
      return;
    }
    const { message } = req.body as { message?: string };
    if (!message || message.trim().length < 3) {
      res.status(400).json({ error: 'Update message cannot be empty.' });
      return;
    }
    const now = new Date().toISOString();
    issue.citizenUpdates.push({
      id: `cu-${crypto.randomUUID().slice(0, 8)}`,
      authorName: actor.name,
      message: message.trim(),
      timestamp: now,
    });
    issue.updatedAt = now;
    saveDatabase();
    res.json({ issue });
  });

  app.patch('/api/issues/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const issue = db.issues.find((i) => i.id === req.params.id);
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    const actor = req.authUser!;
    const { status, assignedDepartment, priority, adminNote, adminSummary, title, description } =
      req.body as {
        status?: IssueStatus;
        assignedDepartment?: DepartmentName;
        priority?: IssuePriority;
        adminNote?: string;
        adminSummary?: string;
        title?: string;
        description?: string;
      };

    const now = new Date().toISOString();

    if (actor.role === 'citizen') {
      if (issue.reporterId !== actor.id) {
        res.status(403).json({ error: 'Citizens can only modify their own reports.' });
        return;
      }
      if (typeof title === 'string' && title.trim().length >= 5) {
        issue.title = title.trim();
      }
      if (typeof description === 'string' && description.trim().length >= 15) {
        issue.description = description.trim();
      }
      issue.updatedAt = now;
      saveDatabase();
      res.json({ issue });
      return;
    }

    // Admin management actions
    if (status && ISSUE_STATUSES.includes(status) && status !== issue.status) {
      issue.status = status;
      if (status === 'Resolved') {
        issue.resolvedAt = now;
      }
      issue.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status,
        note:
          adminNote?.trim() ||
          `Status updated to ${status}${assignedDepartment ? ` (${assignedDepartment})` : ''}.`,
        actorName: actor.name,
        actorRole: 'admin',
        timestamp: now,
      });

      db.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: issue.reporterId,
        issueId: issue.id,
        title: `${issue.id} Updated: ${status}`,
        message: `Your report "${issue.title}" is now marked as ${status}.`,
        isRead: false,
        createdAt: now,
      });
    }

    if (assignedDepartment) {
      issue.assignedDepartment = assignedDepartment;
    }
    if (priority && ISSUE_PRIORITIES.includes(priority)) {
      issue.priority = priority;
    }
    if (adminNote && adminNote.trim().length > 0 && (!status || status === issue.status)) {
      issue.adminNotes.push(adminNote.trim());
    } else if (adminNote && adminNote.trim().length > 0) {
      issue.adminNotes.push(adminNote.trim());
    }
    if (typeof adminSummary === 'string' && adminSummary.trim().length > 0) {
      issue.adminSummary = adminSummary.trim();
    }

    issue.updatedAt = now;
    saveDatabase();
    res.json({ issue });
  });

  app.delete('/api/issues/:id', requireAdmin, (req, res) => {
    const index = db.issues.findIndex((i) => i.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    db.issues.splice(index, 1);
    db.notifications = db.notifications.filter((n) => n.issueId !== req.params.id);
    saveDatabase();
    res.json({ ok: true });
  });

  // --- Notifications & Users ---
  app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const actor = req.authUser!;
    const list = db.notifications
      .filter((n) => n.userId === actor.id || actor.role === 'admin')
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    res.json({ notifications: list });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
    const notif = db.notifications.find((n) => n.id === req.params.id);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (notif.userId !== req.authUser!.id && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized.' });
      return;
    }
    notif.isRead = true;
    saveDatabase();
    res.json({ notification: notif });
  });

  app.get('/api/users', requireAdmin, (_req, res) => {
    const users = db.users.map((u) => {
      const reportCount = db.issues.filter((i) => i.reporterId === u.id).length;
      return { ...sanitizeUser(u), reportCount };
    });
    res.json({ users });
  });

  // --- Server-Side Gemini AI Routes ---
  app.post('/api/ai/suggest-category', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const { title, description } = req.body as { title?: string; description?: string };
    if (!description && !title) {
      res.status(400).json({ error: 'Provide a title or description first.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Classify this civic infrastructure report into one category and priority.
Title: ${title || ''}
Description: ${description || ''}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You classify municipal issue reports into one of the exact allowed categories: Road Damage, Garbage Collection, Streetlights, Water Leakage, Drainage, Public Safety, Other. Also suggest priority (Low, Medium, High, Critical) and a brief 1-sentence justification.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              suggestedPriority: { type: Type.STRING },
              confidenceReason: { type: Type.STRING },
            },
            required: ['category', 'suggestedPriority', 'confidenceReason'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        category?: string;
        suggestedPriority?: string;
        confidenceReason?: string;
      };
      const category = ISSUE_CATEGORIES.includes(parsed.category as IssueCategory)
        ? (parsed.category as IssueCategory)
        : 'Other';
      const suggestedPriority = ISSUE_PRIORITIES.includes(parsed.suggestedPriority as IssuePriority)
        ? (parsed.suggestedPriority as IssuePriority)
        : 'Medium';

      res.json({
        category,
        suggestedPriority,
        confidenceReason: parsed.confidenceReason || 'Matched based on reported infrastructure symptoms.',
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to classify issue with Gemini.',
      });
    }
  });

  app.post('/api/ai/improve-description', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const { title, description, category, locationAddress } = req.body as {
      title?: string;
      description?: string;
      category?: string;
      locationAddress?: string;
    };

    if (!description || description.trim().length < 5) {
      res.status(400).json({ error: 'Write a few rough notes first so AI can clarify them.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Rewrite this citizen report description clearly and concisely for municipal dispatchers without inventing any facts, measurements, or claims that are not in the original text.
Title: ${title || 'Unspecified'}
Category: ${category || 'General'}
Location: ${locationAddress || 'Unspecified'}
Original draft: ${description}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are an editorial civic reporting assistant. Clarify grammar, structure, and operational clarity in 2-3 sentences. Never fabricate measurements, injuries, or verification claims.',
        },
      });

      res.json({ improvedDescription: (response.text ?? '').trim() });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to refine description with Gemini.',
      });
    }
  });

  app.post('/api/ai/detect-duplicates', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const { title, description, category, locationAddress } = req.body as {
      title?: string;
      description?: string;
      category?: string;
      locationAddress?: string;
    };

    const existingDigest = db.issues
      .filter((i) => i.status !== 'Resolved')
      .slice(0, 15)
      .map((i) => ({
        id: i.id,
        title: i.title,
        category: i.category,
        locationAddress: i.locationAddress,
        neighborhood: i.neighborhood,
        status: i.status,
      }));

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Compare this incoming citizen draft against active reports and return any likely duplicates (up to 3). If none match closely, return an empty array.
Incoming Draft:
Title: ${title || ''}
Category: ${category || ''}
Location: ${locationAddress || ''}
Description: ${description || ''}

Active Reports:
${JSON.stringify(existingDigest)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Only flag reports that share similar defect type AND nearby/matching street or neighborhood context. Never invent IDs.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              potentialDuplicates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    similarityLabel: { type: Type.STRING },
                  },
                  required: ['id', 'reason', 'similarityLabel'],
                },
              },
            },
            required: ['potentialDuplicates'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"potentialDuplicates":[]}').trim()) as {
        potentialDuplicates?: Array<{ id: string; reason: string; similarityLabel: string }>;
      };

      const validMatches = (parsed.potentialDuplicates ?? []).filter((m) =>
        db.issues.some((existing) => existing.id === m.id)
      );

      res.json({ potentialDuplicates: validMatches });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to check duplicates with Gemini.',
      });
    }
  });

  app.post('/api/ai/admin-summary', requireAdmin, async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is unavailable until GEMINI_API_KEY is configured in Settings > Secrets.',
      });
      return;
    }

    const { issueId } = req.body as { issueId?: string };
    const issue = db.issues.find((i) => i.id === issueId);
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize this citizen-submitted municipal ticket for an operations dispatcher in 2 crisp sentences, noting priority, location, and recommended department routing. Do not claim the issue has been field-verified or resolved unless status is already Resolved.
Ticket: ${JSON.stringify({
          id: issue.id,
          title: issue.title,
          category: issue.category,
          priority: issue.priority,
          status: issue.status,
          locationAddress: issue.locationAddress,
          neighborhood: issue.neighborhood,
          description: issue.description,
          citizenUpdates: issue.citizenUpdates,
          adminNotes: issue.adminNotes,
        })}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Provide an objective, concise triage brief based strictly on the ticket record. Explicitly frame citizen statements as reported by the resident rather than field-verified.',
        },
      });

      const summary = (response.text ?? '').trim();
      issue.adminSummary = summary;
      issue.updatedAt = new Date().toISOString();
      saveDatabase();

      res.json({ summary, issue });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to generate admin summary.',
      });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Civic Assistant requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { messages } = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Message history is required.' });
      return;
    }

    const activeCount = db.issues.filter((i) => i.status !== 'Resolved').length;
    const resolvedCount = db.issues.filter((i) => i.status === 'Resolved').length;
    const lastUserMessage = messages[messages.length - 1]?.content || '';
    const priorHistory = messages
      .slice(-6, -1)
      .map((m) => `${m.role === 'user' ? 'Citizen' : 'Assistant'}: ${m.content}`)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${priorHistory ? `Recent conversation:\n${priorHistory}\n\n` : ''}User question: ${lastUserMessage}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are the CIVICCONNECT Civic Guide. Help citizens understand how to report issues (multi-step Report an Issue workflow, categories: Road Damage, Garbage Collection, Streetlights, Water Leakage, Drainage, Public Safety, Other), how to track unique CC-YYYY-XXXX IDs across statuses (Submitted -> Under Review -> Assigned -> In Progress -> Resolved), and how to explore the map.
Live platform context: there are currently ${activeCount} active open reports and ${resolvedCount} resolved reports in the city ledger.
Rules: Keep answers concise (2-4 sentences), clear, and helpful. Never pretend you verified a real-world complaint or dispatched a crew yourself.`,
        },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Assistant request failed.',
      });
    }
  });

  // Vite or production static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CIVICCONNECT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CIVICCONNECT server:', err);
  process.exit(1);
});
