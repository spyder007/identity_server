import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

import SubResourceList, {
  SubResourceCard,
  SubResourceTable,
  type SubResourceColumn,
} from "../../components/SubResourceList";
import { useConfirm } from "../../components/ConfirmProvider";
import { SearchSelect, SuggestInput, TextInput } from "../../components/fields";
import { SecretCreateForm, secretColumns } from "../../components/SecretCreateForm";
import {
  deleteApiV1ApiresourcesByApiResourceIdClaimsById,
  deleteApiV1ApiresourcesByApiResourceIdPropertiesById,
  deleteApiV1ApiresourcesByApiResourceIdScopesById,
  deleteApiV1ApiresourcesByApiResourceIdSecretsById,
  getApiV1ApiresourcesByApiResourceIdClaims,
  getApiV1ApiresourcesByApiResourceIdProperties,
  getApiV1ApiresourcesByApiResourceIdScopes,
  getApiV1ApiresourcesByApiResourceIdSecrets,
  getApiV1Scopes,
  postApiV1ApiresourcesByApiResourceIdClaims,
  postApiV1ApiresourcesByApiResourceIdProperties,
  postApiV1ApiresourcesByApiResourceIdScopes,
  postApiV1ApiresourcesByApiResourceIdSecrets,
} from "../../api/generated/sdk.gen";
import type {
  ApiResourceClaimDto,
  ApiResourcePropertyDto,
  ApiResourceScopeDto,
  ApiResourceSecretDto,
} from "../../api/generated/types.gen";
import { CLAIM_TYPES } from "../../utils/knownValues";
import { problemMessage } from "../../utils/apiError";

interface PanelProps {
  apiResourceId: number;
}

function SingleValuePanel<T extends { id?: number | string }>({
  title,
  emptyMessage,
  field,
  header,
  placeholder,
  options,
  load,
  create,
  remove,
  describe,
}: Readonly<{
  title: string;
  emptyMessage: string;
  field: keyof T & string;
  header: string;
  placeholder?: string;
  /** When provided, renders free text with a dropdown of known values. */
  options?: string[];
  load: () => Promise<T[]>;
  create: (value: string) => Promise<void>;
  remove: (id: number) => Promise<void>;
  describe: (row: T) => string;
}>) {
  const columns: SubResourceColumn<T>[] = [{ field, header }];

  return (
    <SubResourceList<T, { value: string }>
      title={title}
      emptyMessage={emptyMessage}
      load={load}
      remove={remove}
      describe={describe}
      columns={columns}
      emptyCreateDraft={{ value: "" }}
      renderCreateForm={({ onCreated, createDraft, setCreateDraft }) => {
        const submit = async () => {
          if (!createDraft.value.trim()) return;
          await create(createDraft.value.trim());
          onCreated();
        };
        return (
          <div className="flex items-end gap-2">
            {options ? (
              <SuggestInput
                ariaLabel={header}
                className="flex-1"
                value={createDraft.value}
                options={options}
                placeholder={placeholder}
                onChange={(value) => setCreateDraft({ value })}
              />
            ) : (
              <TextInput
                ariaLabel={header}
                className="flex-1"
                value={createDraft.value}
                placeholder={placeholder}
                onChange={(value) => setCreateDraft({ value })}
                onEnter={() => void submit()}
              />
            )}
            <Button onPress={() => void submit()} isDisabled={!createDraft.value.trim()}>
              <FontAwesomeIcon icon={faPlus} />
              Add
            </Button>
          </div>
        );
      }}
    />
  );
}

export function ClaimsPanel({ apiResourceId }: Readonly<PanelProps>) {
  return (
    <SingleValuePanel<ApiResourceClaimDto>
      title="User claims"
      emptyMessage="No user claims defined."
      field="type"
      header="Type"
      placeholder="email"
      options={CLAIM_TYPES}
      load={async () => {
        const r = await getApiV1ApiresourcesByApiResourceIdClaims({ path: { apiResourceId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (type) => {
        await postApiV1ApiresourcesByApiResourceIdClaims({
          path: { apiResourceId },
          body: { type },
        });
      }}
      remove={async (id) => {
        await deleteApiV1ApiresourcesByApiResourceIdClaimsById({ path: { apiResourceId, id } });
      }}
      describe={(row) => row.type ?? ""}
    />
  );
}

export function ScopesPanel({ apiResourceId }: Readonly<PanelProps>) {
  const confirm = useConfirm();
  const [assigned, setAssigned] = useState<ApiResourceScopeDto[]>([]);
  const [allScopeNames, setAllScopeNames] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [assignedResult, apiScopesResult] = await Promise.all([
      getApiV1ApiresourcesByApiResourceIdScopes({ path: { apiResourceId } }),
      getApiV1Scopes(),
    ]);
    if (!assignedResult.error) setAssigned(assignedResult.data ?? []);
    const names = new Set<string>();
    for (const s of apiScopesResult.data ?? []) if (s.name) names.add(s.name);
    setAllScopeNames([...names].sort((a, b) => a.localeCompare(b)));
    setLoading(false);
  }, [apiResourceId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const assignedNames = new Set(assigned.map((s) => s.scope));
  const available = allScopeNames
    .filter((name) => !assignedNames.has(name))
    .map((name) => ({ label: name, value: name }));

  const handleDelete = async (row: ApiResourceScopeDto) => {
    const ok = await confirm({
      title: "Confirm removal",
      message: (
        <span>
          Remove scope <strong>{row.scope}</strong>?
        </span>
      ),
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    await deleteApiV1ApiresourcesByApiResourceIdScopesById({ path: { apiResourceId, id: Number(row.id) } });
    await refresh();
  };

  const handleAdd = async () => {
    if (!selected) return;
    setAdding(true);
    setError(null);
    try {
      const r = await postApiV1ApiresourcesByApiResourceIdScopes({ path: { apiResourceId }, body: { scope: selected } });
      if (r.error) {
        setError(problemMessage(r.error, "Failed to add scope."));
        return;
      }
      setSelected(null);
      await refresh();
    } finally {
      setAdding(false);
    }
  };

  return (
    <SubResourceCard
      title="Scopes"
      loading={loading}
      count={assigned.length}
      footer={
        <>
          <div className="flex items-end gap-2">
            <SearchSelect
              ariaLabel="Scope"
              className="flex-1"
              value={selected}
              options={available}
              onChange={setSelected}
              placeholder={available.length === 0 ? "All scopes already added" : "Select a scope"}
              isDisabled={available.length === 0}
            />
            <Button onPress={() => void handleAdd()} isDisabled={!selected} isPending={adding}>
              <FontAwesomeIcon icon={faPlus} />
              Add
            </Button>
          </div>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </>
      }
    >
      <SubResourceTable<ApiResourceScopeDto>
        label="Scopes"
        items={assigned}
        loading={loading}
        emptyMessage="No scopes associated with this API."
        columns={[{ field: "scope", header: "Scope" }]}
        onDelete={(row) => void handleDelete(row)}
      />
    </SubResourceCard>
  );
}

export function PropertiesPanel({ apiResourceId }: PanelProps) {
  return (
    <SubResourceList<ApiResourcePropertyDto, { key: string; value: string }>
      title="Custom properties"
      emptyMessage="No custom properties."
      load={async () => {
        const r = await getApiV1ApiresourcesByApiResourceIdProperties({ path: { apiResourceId } });
        return r.error ? [] : (r.data ?? []);
      }}
      remove={async (id) => {
        await deleteApiV1ApiresourcesByApiResourceIdPropertiesById({ path: { apiResourceId, id } });
      }}
      describe={(row) => `${row.key ?? ""} = ${row.value ?? ""}`}
      columns={[
        { field: "key", header: "Key" },
        { field: "value", header: "Value" },
      ]}
      emptyCreateDraft={{ key: "", value: "" }}
      renderCreateForm={({ onCreated, createDraft, setCreateDraft }) => {
        const submit = async () => {
          if (!createDraft.key.trim() || !createDraft.value.trim()) return;
          await postApiV1ApiresourcesByApiResourceIdProperties({
            path: { apiResourceId },
            body: { key: createDraft.key.trim(), value: createDraft.value.trim() },
          });
          onCreated();
        };
        return (
          <div className="flex items-end gap-2">
            <TextInput
              ariaLabel="Key"
              className="flex-1"
              value={createDraft.key}
              placeholder="key"
              onChange={(key) => setCreateDraft({ ...createDraft, key })}
              onEnter={() => void submit()}
            />
            <TextInput
              ariaLabel="Value"
              className="flex-1"
              value={createDraft.value}
              placeholder="value"
              onChange={(value) => setCreateDraft({ ...createDraft, value })}
              onEnter={() => void submit()}
            />
            <Button
              onPress={() => void submit()}
              isDisabled={!createDraft.key.trim() || !createDraft.value.trim()}
            >
              <FontAwesomeIcon icon={faPlus} />
              Add
            </Button>
          </div>
        );
      }}
    />
  );
}

export function SecretsPanel({ apiResourceId }: PanelProps) {
  return (
    <SubResourceList<ApiResourceSecretDto, null>
      title="API resource secrets"
      emptyMessage="No secrets configured."
      load={async () => {
        const r = await getApiV1ApiresourcesByApiResourceIdSecrets({ path: { apiResourceId } });
        return r.error ? [] : (r.data ?? []);
      }}
      remove={async (id) => {
        await deleteApiV1ApiresourcesByApiResourceIdSecretsById({ path: { apiResourceId, id } });
      }}
      describe={(row) => row.description || row.type || `Secret #${row.id}`}
      columns={secretColumns<ApiResourceSecretDto>()}
      emptyCreateDraft={null}
      renderCreateForm={({ onCreated }) => (
        <SecretCreateForm
          onCreated={onCreated}
          create={async (body) => {
            const r = await postApiV1ApiresourcesByApiResourceIdSecrets({ path: { apiResourceId }, body });
            return r.error ? problemMessage(r.error, "Failed to add secret.") : null;
          }}
        />
      )}
    />
  );
}
