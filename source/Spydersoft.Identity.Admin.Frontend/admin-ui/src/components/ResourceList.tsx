import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, buttonVariants, Chip, Pagination, SearchField, Table, toast } from "@heroui/react";
import type { SortDescriptor } from "react-aria-components";
import { FontAwesomeIcon, type FontAwesomeIconProps } from "@fortawesome/react-fontawesome";
import { faPencil, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";

import PageHeader from "./PageHeader";
import EmptyState from "./EmptyState";
import { useConfirm } from "./ConfirmProvider";

const PAGE_SIZE = 20;

export interface ResourceColumn<T> {
  id: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Value used for sorting; omit to make the column unsortable. */
  sortValue?: (row: T) => string | number | boolean | null | undefined;
  className?: string;
}

export interface ResourceListProps<T> {
  icon: FontAwesomeIconProps["icon"];
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Singular noun for counts, buttons and messages, e.g. "API resource". */
  noun: string;
  pluralNoun?: string;
  emptyDescription: string;
  searchPlaceholder?: string;
  load: () => Promise<T[] | null>;
  /** Returns true when the delete succeeded. */
  remove: (row: T) => Promise<boolean>;
  rowId: (row: T) => string | undefined;
  describe: (row: T) => string;
  searchText: (row: T) => (string | null | undefined)[];
  columns: ResourceColumn<T>[];
  defaultSort?: SortDescriptor;
}

const compareValues = (a: unknown, b: unknown): number => {
  if (typeof a === "boolean" || typeof b === "boolean") return Number(a ?? false) - Number(b ?? false);
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a ?? "").localeCompare(String(b ?? ""), undefined, { sensitivity: "base" });
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ResourceList<T extends object>({
  icon,
  eyebrow,
  title,
  subtitle,
  noun,
  pluralNoun = `${noun}s`,
  emptyDescription,
  searchPlaceholder = "Search by name",
  load,
  remove,
  rowId,
  describe,
  searchText,
  columns,
  defaultSort,
}: Readonly<ResourceListProps<T>>) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortDescriptor | undefined>(
    defaultSort ?? (columns[0]?.sortValue ? { column: columns[0].id, direction: "ascending" } : undefined),
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    const result = await load();
    if (result) setItems(result);
    setLoading(false);
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const f = filter.toLowerCase();
    const rows = f
      ? items.filter((row) => searchText(row).some((t) => (t ?? "").toLowerCase().includes(f)))
      : items;
    const sortCol = columns.find((c) => c.id === sort?.column);
    if (!sortCol?.sortValue) return rows;
    const dir = sort?.direction === "descending" ? -1 : 1;
    const value = sortCol.sortValue;
    return [...rows].sort((a, b) => compareValues(value(a), value(b)) * dir);
  }, [items, filter, sort, columns, searchText]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleDelete = async (row: T) => {
    const name = describe(row);
    const ok = await confirm({
      title: `Delete ${noun}?`,
      message: (
        <span>
          Delete {noun} <strong>{name}</strong>? This cannot be undone.
        </span>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    if (await remove(row)) {
      toast.success("Deleted", { description: `${capitalize(noun)} "${name}" removed.` });
      await refresh();
    }
  };

  const newButton = (
    <Link to="new" className={buttonVariants()}>
      <FontAwesomeIcon icon={faPlus} />
      New {noun}
    </Link>
  );

  const header = (
    <PageHeader icon={icon} eyebrow={eyebrow} title={title} subtitle={subtitle} actions={newButton} />
  );

  if (!loading && items.length === 0) {
    return (
      <div>
        {header}
        <EmptyState icon={icon} title={`No ${pluralNoun} yet`} description={emptyDescription} action={newButton} />
      </div>
    );
  }

  return (
    <div>
      {header}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-muted">
          {filtered.length} of {items.length} {items.length === 1 ? noun : pluralNoun}
        </span>
        <SearchField
          aria-label={`Search ${pluralNoun}`}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={searchPlaceholder} className="w-64" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>

      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label={title}
            sortDescriptor={sort}
            onSortChange={setSort}
            onRowAction={(key) => navigate(String(key))}
          >
            <Table.Header>
              {[
                ...columns.map((col, i) => (
                  <Table.Column
                    key={col.id}
                    id={col.id}
                    allowsSorting={!!col.sortValue}
                    isRowHeader={i === 0}
                    className={col.className}
                  >
                    {col.sortValue
                      ? ({ sortDirection }) => (
                          <Table.SortableColumnHeader sortDirection={sortDirection}>
                            {col.header}
                          </Table.SortableColumnHeader>
                        )
                      : col.header}
                  </Table.Column>
                )),
                <Table.Column key="actions" id="actions" className="w-28">
                  <span className="sr-only">Actions</span>
                </Table.Column>,
              ]}
            </Table.Header>
            <Table.Body
              items={pageRows.map((row) => ({ key: rowId(row) ?? "", row }))}
              renderEmptyState={() => (
                <div className="py-8 text-center text-sm text-muted">
                  {loading ? "Loading…" : `No ${pluralNoun} match your search.`}
                </div>
              )}
            >
              {({ key, row }) => (
                <Table.Row id={key} className="cursor-pointer">
                  {[
                    ...columns.map((col) => <Table.Cell key={col.id}>{col.render(row)}</Table.Cell>),
                    <Table.Cell key="actions">
                      <div className="flex justify-end gap-1">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          aria-label="Edit"
                          onPress={() => navigate(key)}
                        >
                          <FontAwesomeIcon icon={faPencil} />
                        </Button>
                        <Button
                          isIconOnly
                          size="sm"
                          variant="danger-soft"
                          aria-label="Delete"
                          onPress={() => void handleDelete(row)}
                        >
                          <FontAwesomeIcon icon={faTrash} />
                        </Button>
                      </div>
                    </Table.Cell>,
                  ]}
                </Table.Row>
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
        {pageCount > 1 && (
          <Table.Footer>
            <Pagination size="sm">
              <Pagination.Summary>
                Page {currentPage} of {pageCount}
              </Pagination.Summary>
              <Pagination.Content>
                <Pagination.Item>
                  <Pagination.Previous isDisabled={currentPage === 1} onPress={() => setPage(currentPage - 1)}>
                    <Pagination.PreviousIcon />
                  </Pagination.Previous>
                </Pagination.Item>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                  <Pagination.Item key={p}>
                    <Pagination.Link isActive={p === currentPage} onPress={() => setPage(p)}>
                      {p}
                    </Pagination.Link>
                  </Pagination.Item>
                ))}
                <Pagination.Item>
                  <Pagination.Next isDisabled={currentPage === pageCount} onPress={() => setPage(currentPage + 1)}>
                    <Pagination.NextIcon />
                  </Pagination.Next>
                </Pagination.Item>
              </Pagination.Content>
            </Pagination>
          </Table.Footer>
        )}
      </Table>
    </div>
  );
}

/* Common cell renderers */

export const monoCell = (value: string | null | undefined) => (
  <span className="font-mono text-[0.85rem]">{value}</span>
);

export const optionalCell = (value: string | null | undefined) =>
  value || <span className="text-muted">—</span>;

export const statusChip = (enabled: boolean | null | undefined) => (
  <Chip size="sm" variant="soft" color={enabled ? "success" : "danger"}>
    {enabled ? "Enabled" : "Disabled"}
  </Chip>
);

export const mutedCell = (value: ReactNode) => <span className="text-sm text-muted">{value}</span>;
