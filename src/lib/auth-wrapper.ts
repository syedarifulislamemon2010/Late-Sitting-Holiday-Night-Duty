import logger from '@/lib/logger';
import { db } from './db';
import { users, cells, userCells, employees } from '../db/schema';
import { eq, ilike } from 'drizzle-orm';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth-options';
import { ensureUserNameEnColumn } from './bilingual-name-helper';

export interface UserSessionData {
  id: number;
  username: string;
  name: string;
  nameEn?: string | null;
  role: 'USER' | 'ADMIN' | 'EMPLOYEE';
  mobile: string | null;
  cells: { id: number; name: string }[];
  primaryCellId?: number | null;
}

interface CachedUser {
  data: UserSessionData;
  expiresAt: number;
}

const userCache = new Map<number, CachedUser>();

export function invalidateUserCache(userId?: number) {
  if (userId) {
    userCache.delete(userId);
  } else {
    userCache.clear();
  }
}

export async function getCurrentUser(): Promise<UserSessionData | null> {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user) {
      const nextAuthUserId = (session.user as { id?: number }).id;
      if (nextAuthUserId) {
        const cached = userCache.get(nextAuthUserId);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.data;
        }

        await ensureUserNameEnColumn(db);

        // Query user details with cells
        const userList = await db.select().from(users).where(eq(users.id, nextAuthUserId));
        const user = userList[0];
        if (user) {
          // Fetch assigned cells (A = cellId, B = userId)
          const assignedCells = await db
            .select({
              id: cells.id,
              name: cells.name,
            })
            .from(userCells)
            .innerJoin(cells, eq(userCells.A, cells.id))
            .where(eq(userCells.B, user.id));

          // Lookup actual primary cell from employees table
          let primaryCellId: number | null = null;
          try {
            const empList = await db
              .select({ cellId: employees.cellId })
              .from(employees)
              .where(eq(employees.bankId, user.username))
              .limit(1);
            if (empList[0]?.cellId) {
              primaryCellId = Number(empList[0].cellId);
            }
          } catch {
            // fail-soft
          }
          if (!primaryCellId && assignedCells.length > 0) {
            primaryCellId = Number(assignedCells[0].id);
          }

          const hasR09 = assignedCells.some(c => c.name.includes('R09'));
          const hasCBS = assignedCells.some(c => c.name.includes('CBS Integrated'));

          if (hasR09 && !hasCBS) {
            const cbsCell = await db
              .select({ id: cells.id, name: cells.name })
              .from(cells)
              .where(ilike(cells.name, '%CBS Integrated%'))
              .limit(1);
            if (cbsCell[0]) assignedCells.push(cbsCell[0]);
          } else if (hasCBS && !hasR09) {
            const r09Cell = await db
              .select({ id: cells.id, name: cells.name })
              .from(cells)
              .where(ilike(cells.name, '%R09%'))
              .limit(1);
            if (r09Cell[0]) assignedCells.push(r09Cell[0]);
          }

          const userData: UserSessionData = {
            id: user.id,
            username: user.username,
            name: user.name,
            nameEn: user.nameEn ?? null,
            role: user.role as 'USER' | 'ADMIN' | 'EMPLOYEE',
            mobile: user.mobile,
            cells: assignedCells,
            primaryCellId,
          };

          userCache.set(nextAuthUserId, {
            data: userData,
            expiresAt: Date.now() + 30000,
          });

          return userData;
        }
      }
    }
    return null;
  } catch (error) {
    logger.error('getCurrentUser Error:', error);
    return null;
  }
}
