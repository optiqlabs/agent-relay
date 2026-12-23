import { Button } from '@primereact/ui/button';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import { endReservation, fetchReservations } from '../services/reservations.service';
import { fullTime } from '../utils/time.util';
import { ErrorNotice } from './error-notice';
import './reservation-list.css';

const REFRESH_MS = 30_000;

/** The files that agents say they are changing now. */
export function ReservationList() {
  const { data: reservations, error, reload } = usePolled(fetchReservations, REFRESH_MS);
  const { nameOf } = useAgents();
  const { busy, error: actionError, run } = useAction();

  const end = (id: string) =>
    run(async () => {
      try {
        await endReservation(id);
      } finally {
        await reload();
      }
    });

  return (
    <section className="reservations">
      <h2 className="reservations__title">Reserved files</h2>
      <p className="quiet">
        Agents reserve files before they change them, so that two do not edit the same one.
      </p>
      <ErrorNotice message={error ?? actionError} />
      {reservations?.length === 0 && <p>Nothing is reserved now.</p>}
      <ul>
        {reservations?.map(({ id, project, path, agentId, until }) => (
          <li key={id} className="reservations__item">
            <div>
              <strong>{path === '.' ? 'Everything' : path}</strong> in {project}
              <p className="quiet">
                {nameOf(agentId)}, until {fullTime(until)}
              </p>
            </div>
            <Button
              size="small"
              variant="outlined"
              disabled={busy}
              aria-label={`End the reservation of ${path} by ${nameOf(agentId)}`}
              onClick={() => void end(id)}
            >
              End
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
