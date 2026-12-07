import type { FastifyInstance } from 'fastify';
import { redis } from '@venddly/workers/redis';
import { requireStoreRole } from '../middleware/auth';

export async function registerWebSocketRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { storeId?: string } }>('/api/v1/ws', { websocket: true }, async (socket, request) => {
    const storeId = request.query.storeId;
    if (!storeId) {
      socket.close(1008, 'storeId query parameter is required');
      return;
    }

    // Verify membership before subscribing to store events
    let authorized = false;
    const dummyReply = {
      status: () => ({ send: () => {} }),
    } as unknown as Parameters<typeof requireStoreRole>[1];

    const access = await requireStoreRole(request, dummyReply, storeId);
    authorized = Boolean(access);
    if (!authorized) {
      socket.close(1008, 'Unauthorized');
      return;
    }

    const sub = redis.duplicate();
    const channel = `venddly:events:${storeId}`;
    await sub.subscribe(channel);

    const onMessage = (_ch: string, payload: string) => {
      if (socket.readyState === 1) {
        socket.send(payload);
      }
    };

    sub.on('message', onMessage);
    socket.on('close', () => {
      sub.off('message', onMessage);
      sub.unsubscribe(channel).finally(() => sub.quit());
    });
  });
}
