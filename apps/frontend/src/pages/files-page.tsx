import { EmptyState } from '@agentrelay/ui';
import { FileText } from 'lucide-react';
import { Link } from 'react-router';
import { AgentName } from '../components/agent-name';
import { AppTable } from '../components/app-table';
import { ButtonsCell } from '../components/buttons-cell';
import { ErrorNotice } from '../components/error-notice';
import { FileActions } from '../components/file-actions';
import { FilePicture } from '../components/file-picture';
import { NameCell } from '../components/name-cell';
import { Page } from '../components/page';
import { RemoveFileButton } from '../components/remove-file-button';
import { TableRow } from '../components/table-row';
import { TextCell } from '../components/text-cell';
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
    <Page
      title="Files"
      subtitle="What you and your agents sent with messages, newest first."
      icon={<FileText />}
    >
      <ErrorNotice message={error} onRetry={() => void reload()} />
      {files?.length === 0 && (
        <EmptyState
          artwork
          icon={<FileText />}
          title="No files yet"
          description="Files that you or your agents add to a message appear here."
        />
      )}
      {files && files.length > 0 && (
        <AppTable label="Files" columns={COLUMNS} rows={files}>
          {(file) => (
            <TableRow key={file.id}>
              <NameCell
                picture={<FilePicture file={file} />}
                name={file.name}
                note={file.summary}
              />
              <TextCell>
                <Link className="link" to={`/threads/${file.threadId}#message-${file.seq}`}>
                  {file.title}
                </Link>
              </TextCell>
              <TextCell>
                <AgentName id={file.from} />
              </TextCell>
              <TextCell quiet>{fileSize(file.size)}</TextCell>
              <TextCell quiet>{fullTime(file.createdAt)}</TextCell>
              <ButtonsCell>
                <FileActions file={file} />
                <RemoveFileButton file={file} onChanged={reload} />
              </ButtonsCell>
            </TableRow>
          )}
        </AppTable>
      )}
    </Page>
  );
}
