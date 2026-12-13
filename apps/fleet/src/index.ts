export * from './transport';
export * from './redisAuth';
export * from './baileysTransport';

import { prisma } from '@venddly/db';
import { redis } from '@venddly/workers/redis';
import { baileysTransport, startOutboundWorker } from './baileysTransport';

export async function bootFleet() {
  const outbound = startOutboundWorker();

  const connections = await prisma.whatsAppConnection.findMany({
    where: { transport: 'BAILEYS_V7', status: { in: ['CONNECTED', 'DISCONNECTED'] } },
    select: { storeId: true },
  });
  await Promise.allSettled(connections.map((c) => baileysTransport.startForStore(c.storeId)));

  const controlSub = redis.duplicate();
  await controlSub.subscribe('venddly:fleet:control');
  controlSub.on('message', async (_channel, raw) => {
    try {
      const cmd = JSON.parse(raw) as { action: string; storeId: string; phoneNumber?: string };
      if (cmd.action === 'start') {
        await baileysTransport.stopForStore(cmd.storeId);
        await prisma.whatsAppAuthKey.deleteMany({ where: { storeId: cmd.storeId } });
        await redis.del(`wa_auth:${cmd.storeId}`);
        await baileysTransport.startForStore(cmd.storeId);
      }
      if (cmd.action === 'stop') await baileysTransport.stopForStore(cmd.storeId);
      if (cmd.action === 'pair_code' && cmd.phoneNumber) {
        await baileysTransport.requestPairingCode(cmd.storeId, cmd.phoneNumber);
      }
    } catch (err) {
      console.error('[FleetControl] Command failed:', err);
    }
  });

  console.log(`[Venddly Fleet] Active for ${connections.length} store(s)`);
  return async () => {
    await outbound.close();
    await controlSub.quit();
  };
}

if (import.meta.main) {
  bootFleet().catch(console.error);
}
