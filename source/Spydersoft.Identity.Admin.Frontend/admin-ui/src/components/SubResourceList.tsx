import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button, Table } from "@heroui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { useConfirm } from "./ConfirmProvider";

export interface SubResourceColumn<T> {
  field: keyof T & string;
  header: string;
  body?: (row: T) => ReactNode;
  className?: string;
}

export interface SubResourceListProps<T extends { id?: number | string }, TCreate> {
  title: string;
  emptyMessage?: string;
  load: () => Promise<T[]>;
  remove: (id: number) => Promise<void>;
  columns: SubResourceColumn<T>[];
  describe: (row: T) => string;
  /** Form children render the create form. Calls onCreated() after a successful POST to refresh the table. */
  renderCreateForm: (args: { onCreated: () => void; createDraft: TCreate; setCreateDraft: (next: TCreate) => void }) => ReactNode;
  emptyCreateDraft: TCreate;
}

export default function SubResourceList<T extends { id?: number | string }, TCreate>(
  {
    title,
    emptyMessage = "Nothing here yet.",
    load,
    remove,
    columns,
    describe,
    renderCreateForm,
    emptyCreateDraft,
  }: Readonly<SubResourceListProps<T, TCreate>>,
) {
  const confirm = useConfirm();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDraft, setCreateDraft] = useState<TCreate>(emptyCreateDraft);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await load());
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleDelete = async (row: T) => {
    const ok = await confirm({
      title: "Confirm deletion",
      message: (
        <span>
          Delete <strong>{describe(row)}</strong>?
        </span>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    await remove(Number(row.id));
    await refresh();
  };

  return (
    <SubResourceCard
      title={title}
      loading={loading}
      count={items.length}
      footer={renderCreateForm({
        onCreated: () => {
          setCreateDraft(emptyCreateDraft);
          void refresh();
        },
        createDraft,
        setCreateDraft,
      })}
    >
      <SubResourceTable
        label={title}
        items={items}
        loading={loading}
        emptyMessage={emptyMessage}
        columns={columns}
        onDelete={(row) => void handleDelete(row)}
      />
    </SubResourceCard>
  );
}

export function SubResourceCard({
  title,
  loading,
  count,
  noun = "entry",
  pluralNoun,
  countSuffix,
  footerTitle = "Add new",
  footer,
  children,
}: Readonly<{
  title: string;
  loading: boolean;
  count: number;
  noun?: string;
  pluralNoun?: string;
  countSuffix?: string;
  footerTitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}>) {
  const plural = pluralNoun ?? (noun === "entry" ? "entries" : `${noun}s`);
  const summary = loading ? "Loading…" : `${count} ${count === 1 ? noun : plural}${countSuffix ?? ""}`;
  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-surface">
      <header className="px-5 pt-4 pb-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted">{summary}</p>
      </header>
      <div className={footer ? "px-3" : "px-3 pb-3"}>{children}</div>
      {footer && (
        <div className="mt-3 border-t border-separator px-5 py-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{footerTitle}</h4>
          {footer}
        </div>
      )}
    </div>
  );
}

export function SubResourceTable<T extends object>({
  label,
  items,
  loading,
  emptyMessage,
  columns,
  rowKey = (row) => String((row as { id?: number | string }).id),
  onDelete,
  deleteLabel = "Delete",
}: Readonly<{
  label: string;
  items: T[];
  loading: boolean;
  emptyMessage: string;
  columns: SubResourceColumn<T>[];
  rowKey?: (row: T) => string;
  /** Omit for a read-only table. */
  onDelete?: (row: T) => void;
  deleteLabel?: string;
}>) {
  const keyed = items.map((row) => ({ key: rowKey(row), row }));
  return (
    <Table variant="secondary">
      <Table.ScrollContainer>
        <Table.Content aria-label={label}>
          <Table.Header>
            {[
              ...columns.map((col, i) => (
                <Table.Column key={col.field} id={col.field} isRowHeader={i === 0} className={col.className}>
                  {col.header}
                </Table.Column>
              )),
              ...(onDelete
                ? [
                    <Table.Column key="actions" id="actions" className="w-16">
                      <span className="sr-only">Actions</span>
                    </Table.Column>,
                  ]
                : []),
            ]}
          </Table.Header>
          <Table.Body
            items={keyed}
            renderEmptyState={() => (
              <div className="py-6 text-center text-sm text-muted">{loading ? "Loading…" : emptyMessage}</div>
            )}
          >
            {({ key, row }) => (
              <Table.Row id={key}>
                {[
                  ...columns.map((col) => (
                    <Table.Cell key={col.field} className="break-all">
                      {col.body ? col.body(row) : String(row[col.field] ?? "")}
                    </Table.Cell>
                  )),
                  ...(onDelete
                    ? [
                        <Table.Cell key="actions">
                          <div className="flex justify-end">
                            <Button
                              isIconOnly
                              size="sm"
                              variant="danger-soft"
                              aria-label={deleteLabel}
                              onPress={() => onDelete(row)}
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </Button>
                          </div>
                        </Table.Cell>,
                      ]
                    : []),
                ]}
              </Table.Row>
            )}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

export { asId } from "../utils/format";
