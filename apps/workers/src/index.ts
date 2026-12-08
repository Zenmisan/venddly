export * from './redis';
export * from './queues';
export * from './mailer';
export { startInboundWorker } from './inboundWorker';
export { startReservationWorker, startEmbedProductWorker, startMaintenanceSweeps } from './maintenanceWorkers';

import { startInboundWorker } from './inboundWorker';
import { startEmbedProductWorker, startMaintenanceSweeps, startReservationWorker } from './maintenanceWorkers';

export function bootAllWorkers() {
  const inbound = startInboundWorker();
  const reservation = startReservationWorker();
  const embedder = startEmbedProductWorker();
  const stopSweeps = startMaintenanceSweeps();
  console.log('[Venddly Workers] Inbound, SoftReservation, EmbedProduct, and Maintenance workers active');
  return async () => {
    stopSweeps();
    await Promise.all([inbound.close(), reservation.close(), embedder.close()]);
  };
}

if (import.meta.main) {
  bootAllWorkers();
}
