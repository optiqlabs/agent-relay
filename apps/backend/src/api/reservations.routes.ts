import { Hono } from 'hono';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { endReservation, listReservations } from '../reservations/reservations.service.js';

export function reservationRoutes({ db }: AppDependencies): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json(await listReservations(db)));

  app.delete('/:id', async (c) => {
    await endReservation(db, c.req.param('id'));
    return c.body(null, 204);
  });

  return app;
}
