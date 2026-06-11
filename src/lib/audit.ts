import { prisma } from './prisma';

export async function audit(params: {
  actorId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId ?? null,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        ip: params.ip ?? null,
      },
    });
  } catch (e) {
    // Audit logging must never break the main flow.
    console.error('[audit] failed', e);
  }
}

export async function notify(params: {
  userId: string;
  actorId?: string | null;
  type: 'LIKE' | 'COMMENT' | 'FOLLOW' | 'FAVORITE' | 'SYSTEM';
  message: string;
  link?: string;
}) {
  // Don't notify users about their own actions.
  if (params.actorId && params.actorId === params.userId) return;
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        actorId: params.actorId ?? null,
        type: params.type,
        message: params.message,
        link: params.link,
      },
    });
  } catch (e) {
    console.error('[notify] failed', e);
  }
}
