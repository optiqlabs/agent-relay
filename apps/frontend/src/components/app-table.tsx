import { SortDown } from '@primeicons/react/sort-down';
import { SortUp } from '@primeicons/react/sort-up';
import { DataTable } from '@primereact/ui/datatable';
import type { AppTableProps } from '../interfaces/app-table-props.interface';
import './app-table.css';

/** A table over the full width of the page. On a phone each row becomes a short block. */
export function AppTable<T extends { id: string }>(props: AppTableProps<T>) {
  const { label, columns, rows, children } = props;
  return (
    <DataTable.Root className="app-table" data={rows} dataKey="id" removableSort>
      <DataTable.TableContainer>
        <DataTable.Table aria-label={label}>
          <DataTable.THead>
            <DataTable.THeadRow>
              {columns.map((column) => (
                <DataTable.THeadCell
                  key={column.label}
                  scope="col"
                  className={column.hasButtons && 'table__buttons'}
                >
                  {column.sortBy ? (
                    <DataTable.Sort field={column.sortBy}>
                      {column.label}
                      <DataTable.SortIndicator match="asc">
                        <SortUp />
                      </DataTable.SortIndicator>
                      <DataTable.SortIndicator match="desc">
                        <SortDown />
                      </DataTable.SortIndicator>
                    </DataTable.Sort>
                  ) : (
                    column.label
                  )}
                </DataTable.THeadCell>
              ))}
            </DataTable.THeadRow>
          </DataTable.THead>
          <DataTable.TBody>{({ item }: { item: T }) => children(item)}</DataTable.TBody>
        </DataTable.Table>
      </DataTable.TableContainer>
    </DataTable.Root>
  );
}
