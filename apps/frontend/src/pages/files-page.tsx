import { DataTable } from '@primereact/ui/datatable';
import { Link } from 'react-router';
import { AgentName } from '../components/agent-name';
import { AppTable } from '../components/app-table';
import { ErrorNotice } from '../components/error-notice';
import { FileActions } from '../components/file-actions';
import { FilePicture } from '../components/file-picture';
import { RemoveFileButton } from '../components/remove-file-button';
import { TableRow } from '../components/table-row';
import { usePolled } from '../hooks/use-polled';
import type { TableColumn } from '../interfaces/table-column.interface';
import { fetchFiles } from '../services/files.service';
import { fileSize } from '../utils/size.util';
import { fullTime } from '../utils/time.util';

const REFRESH_MS = 30_000;

const COLUMNS: TableColumn[] = [
  { label: 'Name', sortBy: 'name' },
  { label: 'Thread', sortBy: 'title' },
  { label: 'From', sortBy: 'from' },
  { label: 'Size', sortBy: 'size' },
  { label: 'Added', sortBy: 'createdAt' },
  { label: 'Actions', hasButtons: true },
];

/** The newest files of all threads. */
export function FilesPage() {
  const { data: files, error, reload } = usePolled(fetchFiles, REFRESH_MS);
  return (
    <main className="page">
      <header className="page__header">
        <h1 className="page__title">Files</h1>
      </header>
      <div className="page__body">
        <ErrorNotice message={error} onRetry={() => void reload()} />
        {files?.length === 0 && (
          <p className="page__note">
            No files yet. Files that you or your agents add to a message appear here.
          </p>
        )}
        {files && files.length > 0 && (
          <AppTable label="Files" columns={COLUMNS} rows={files}>
            {(file) => (
              <TableRow key={file.id}>
                <DataTable.Cell>
                  <div className="table__entry">
                    <FilePicture file={file} />
                    <div>
                      <strong>{file.name}</strong>
                      {file.summary && <p className="table__small">{file.summary}</p>}
                    </div>
                  </div>
                </DataTable.Cell>
                <DataTable.Cell>
                  <Link to={`/threads/${file.threadId}#message-${file.seq}`}>{file.title}</Link>
                </DataTable.Cell>
                <DataTable.Cell>
                  <AgentName id={file.from} />
                </DataTable.Cell>
                <DataTable.Cell className="table__small table__nowrap">
                  {fileSize(file.size)}
                </DataTable.Cell>
                <DataTable.Cell className="table__small table__nowrap">
                  {fullTime(file.createdAt)}
                </DataTable.Cell>
                <DataTable.Cell className="table__buttons">
                  <div className="table__actions">
                    <FileActions file={file} />
                    <RemoveFileButton file={file} onChanged={reload} />
                  </div>
                </DataTable.Cell>
              </TableRow>
            )}
          </AppTable>
        )}
      </div>
    </main>
  );
}
