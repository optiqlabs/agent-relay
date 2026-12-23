import { Button } from '@primereact/ui/button';
import { DataTable } from '@primereact/ui/datatable';
import { useAction } from '../hooks/use-action';
import { useAgents } from '../hooks/use-agents';
import { usePolled } from '../hooks/use-polled';
import type { TableColumn } from '../interfaces/table-column.interface';
import { endReservation, fetchReservations } from '../services/reservations.service';
import { fullTime } from '../utils/time.util';
import { AgentName } from './agent-name';
import { AppTable } from './app-table';
import { ErrorNotice } from './error-notice';
import { TableRow } from './table-row';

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
    <section>
      <header className="page__section">
        <h2 className="page__title">Reserved files</h2>
        <p className="quiet">
          Agents reserve files before they change them, so that two do not edit the same one.
        </p>
      </header>
      <ErrorNotice message={error ?? actionError} />
      {reservations?.length === 0 && <p className="page__note">Nothing is reserved now.</p>}
      {reservations && reservations.length > 0 && (
        <AppTable label="Reserved files" columns={COLUMNS} rows={reservations}>
          {({ id, project, path, agentId, until }) => (
            <TableRow key={id}>
              <DataTable.Cell>
                <strong>{path === '.' ? 'Everything' : path}</strong>
              </DataTable.Cell>
              <DataTable.Cell>{project}</DataTable.Cell>
              <DataTable.Cell>
                <AgentName id={agentId} />
              </DataTable.Cell>
              <DataTable.Cell className="table__small table__nowrap">
                {fullTime(until)}
              </DataTable.Cell>
              <DataTable.Cell className="table__buttons">
                <div className="table__actions">
                  <Button
                    size="small"
                    variant="outlined"
                    severity="secondary"
                    disabled={busy}
                    aria-label={`End the reservation of ${path} by ${nameOf(agentId)}`}
                    onClick={() => void end(id)}
                  >
                    End
                  </Button>
                </div>
              </DataTable.Cell>
            </TableRow>
          )}
        </AppTable>
      )}
    </section>
  );
}
