export * from './redis';
export * from './queues';
export * from './mailer';
export { startInboundWorker } from './inboundWorker';
export { startReservationWorker, startMaintenanceSweeps } from './maintenanceWorkers';

import { startInboundWorker } from './inboundWorker';
import { startMaintenanceSweeps, startReservationWorker } from './maintenanceWorkers';

export function bootAllWorkers() {
  const inbound = startInboundWorker();
  const reservation = startReservationWorker();
  const stopSweeps = startMaintenanceSweeps();
  console.log('[Venddly Workers] Inbound, SoftReservation, and Maintenance workers active');
  return async () => {
    stopSweeps();
    await Promise.all([inbound.close(), reservation.close()]);
  };
}

if (import.meta.main) {
  bootAllWorkers();
}
