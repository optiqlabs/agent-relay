import { Button, EmptyState } from '@agentrelay/ui';
import { Lock } from 'lucide-react';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import type { TableColumn } from '../interfaces/table-column.interface';
import { endReservation, fetchReservations } from '../services/reservations.service';
import { fullTime } from '../utils/time.util';
import { AgentName } from './agent-name';
import { AppTable } from './app-table';
import { ButtonsCell } from './buttons-cell';
import { ErrorNotice } from './error-notice';
import { NameCell } from './name-cell';
import { TableRow } from './table-row';
import { TextCell } from './text-cell';

const REFRESH_MS = 30_000;

const COLUMNS: TableColumn[] = [
  { label: 'Path', sortBy: 'path' },
  { label: 'Project', sortBy: 'project' },
  { label: 'Agent', sortBy: 'agentId' },
  { label: 'Until', sortBy: 'until' },
  { label: 'Actions', hasButtons: true },
];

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
    <section className="grid gap-3">
      <header>
        <h2 className="text-lg font-bold tracking-tight">Reserved files</h2>
        <p className="quiet">
          Agents reserve files before they change them, so that two do not edit the same one.
        </p>
      </header>
      <ErrorNotice message={error ?? actionError} />
      {reservations?.length === 0 && (
        <EmptyState icon={<Lock />} title="Nothing is reserved now." />
      )}
      {reservations && reservations.length > 0 && (
        <AppTable label="Reserved files" columns={COLUMNS} rows={reservations}>
          {({ id, project, path, agentId, until }) => (
            <TableRow key={id}>
              <NameCell name={path === '.' ? 'Everything' : path} />
              <TextCell>{project}</TextCell>
              <TextCell>
                <AgentName id={agentId} />
              </TextCell>
              <TextCell quiet>{fullTime(until)}</TextCell>
              <ButtonsCell>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  aria-label={`End the reservation of ${path} by ${nameOf(agentId)}`}
                  onClick={() => void end(id)}
                >
                  End
                </Button>
              </ButtonsCell>
            </TableRow>
          )}
        </AppTable>
      )}
    </section>
  );
}
