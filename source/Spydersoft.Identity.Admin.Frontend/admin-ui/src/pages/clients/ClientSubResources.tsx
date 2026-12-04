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
import {
  SearchSelect,
  SuggestInput,
  TextInput,
} from "../../components/fields";
import {
  deleteApiV1ClientsByClientIdClaimsById,
  deleteApiV1ClientsByClientIdCorsoriginsById,
  deleteApiV1ClientsByClientIdGranttypesById,
  deleteApiV1ClientsByClientIdIdprestrictionsById,
  deleteApiV1ClientsByClientIdPostlogoutredirecturisById,
  deleteApiV1ClientsByClientIdPropertiesById,
  deleteApiV1ClientsByClientIdRedirecturisById,
  deleteApiV1ClientsByClientIdScopesById,
  deleteApiV1ClientsByClientIdSecretsById,
  getApiV1ClientsByClientIdClaims,
  getApiV1ClientsByClientIdCorsorigins,
  getApiV1ClientsByClientIdGranttypes,
  getApiV1ClientsByClientIdIdprestrictions,
  getApiV1ClientsByClientIdPostlogoutredirecturis,
  getApiV1ClientsByClientIdProperties,
  getApiV1ClientsByClientIdRedirecturis,
  getApiV1ClientsByClientIdScopes,
  getApiV1ClientsByClientIdSecrets,
  getApiV1IdentityResources,
  getApiV1Scopes,
  postApiV1ClientsByClientIdClaims,
  postApiV1ClientsByClientIdCorsorigins,
  postApiV1ClientsByClientIdGranttypes,
  postApiV1ClientsByClientIdIdprestrictions,
  postApiV1ClientsByClientIdPostlogoutredirecturis,
  postApiV1ClientsByClientIdProperties,
  postApiV1ClientsByClientIdRedirecturis,
  postApiV1ClientsByClientIdScopes,
  postApiV1ClientsByClientIdSecrets,
} from "../../api/generated/sdk.gen";
import type {
  ClientClaimDto,
  ClientCorsOriginDto,
  ClientGrantTypeDto,
  ClientIdpRestrictionDto,
  ClientPostLogoutRedirectUriDto,
  ClientPropertyDto,
  ClientRedirectUriDto,
  ClientScopeDto,
  ClientSecretDto,
} from "../../api/generated/types.gen";
import { GRANT_TYPES, IDP_PROVIDERS } from "../../utils/knownValues";
import { problemMessage } from "../../utils/apiError";
import { SecretCreateForm, secretColumns } from "../../components/SecretCreateForm";

// Scopes are drawn from existing API scopes / identity resources plus the
// standard "offline_access" scope, since clients can't define new scopes here.
const STANDARD_SCOPES = ["offline_access"];

interface PanelProps {
  clientId: number;
}

// Shared single-value panel for sub-resources whose Save DTO is `{ <field>: string }`.
function SingleValuePanel<T extends { id?: number | string }>({
  title,
  emptyMessage,
  field,
  header,
  fieldType = "text",
  placeholder,
  options,
  load,
  create,
  remove,
  describe,
}: {
  title: string;
  emptyMessage: string;
  field: keyof T & string;
  header: string;
  fieldType?: "text" | "url";
  placeholder?: string;
  /** When provided, renders an editable dropdown of known values instead of a plain text input. */
  options?: string[];
  load: () => Promise<T[]>;
  create: (value: string) => Promise<void>;
  remove: (id: number) => Promise<void>;
  describe: (row: T) => string;
}) {
  const columns: SubResourceColumn<T>[] = [{ field, header }];
  const [error, setError] = useState<string | null>(null);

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
          setError(null);
          try {
            await create(createDraft.value.trim());
            onCreated();
          } catch (e) {
            setError(problemMessage(e, "Failed to add."));
          }
        };
        return (
          <div>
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
                  type={fieldType}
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
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          </div>
        );
      }}
    />
  );
}

// Two-field panel for {type, value} or {key, value} style sub-resources.
function KeyValuePanel<T extends { id?: number | string }>({
  title,
  emptyMessage,
  keyField,
  valueField,
  keyHeader,
  valueHeader,
  keyPlaceholder,
  valuePlaceholder,
  load,
  create,
  remove,
  describe,
}: {
  title: string;
  emptyMessage: string;
  keyField: keyof T & string;
  valueField: keyof T & string;
  keyHeader: string;
  valueHeader: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  load: () => Promise<T[]>;
  create: (key: string, value: string) => Promise<void>;
  remove: (id: number) => Promise<void>;
  describe: (row: T) => string;
}) {
  const columns: SubResourceColumn<T>[] = [
    { field: keyField, header: keyHeader },
    { field: valueField, header: valueHeader },
  ];
  const [error, setError] = useState<string | null>(null);

  return (
    <SubResourceList<T, { key: string; value: string }>
      title={title}
      emptyMessage={emptyMessage}
      load={load}
      remove={remove}
      describe={describe}
      columns={columns}
      emptyCreateDraft={{ key: "", value: "" }}
      renderCreateForm={({ onCreated, createDraft, setCreateDraft }) => {
        const submit = async () => {
          if (!createDraft.key.trim() || !createDraft.value.trim()) return;
          setError(null);
          try {
            await create(createDraft.key.trim(), createDraft.value.trim());
            onCreated();
          } catch (e) {
            setError(problemMessage(e, "Failed to add."));
          }
        };
        return (
          <div>
            <div className="flex items-end gap-2">
              <TextInput
                ariaLabel={keyHeader}
                className="flex-1"
                value={createDraft.key}
                placeholder={keyPlaceholder ?? keyHeader}
                onChange={(key) => setCreateDraft({ ...createDraft, key })}
                onEnter={() => void submit()}
              />
              <TextInput
                ariaLabel={valueHeader}
                className="flex-1"
                value={createDraft.value}
                placeholder={valuePlaceholder ?? valueHeader}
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
            {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          </div>
        );
      }}
    />
  );
}

export function ClaimsPanel({ clientId }: PanelProps) {
  return (
    <KeyValuePanel<ClientClaimDto>
      title="Client claims"
      emptyMessage="No claims defined."
      keyField="type"
      valueField="value"
      keyHeader="Type"
      valueHeader="Value"
      keyPlaceholder="claim_type"
      valuePlaceholder="value"
      load={async () => {
        const r = await getApiV1ClientsByClientIdClaims({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (type, value) => {
        const r = await postApiV1ClientsByClientIdClaims({ path: { clientId }, body: { type, value } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdClaimsById({ path: { clientId, id } });
      }}
      describe={(row) => `${row.type ?? ""} = ${row.value ?? ""}`}
    />
  );
}

export function CorsOriginsPanel({ clientId }: PanelProps) {
  return (
    <SingleValuePanel<ClientCorsOriginDto>
      title="CORS origins"
      emptyMessage="No CORS origins configured."
      field="origin"
      header="Origin"
      fieldType="url"
      placeholder="https://app.example.com"
      load={async () => {
        const r = await getApiV1ClientsByClientIdCorsorigins({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (origin) => {
        const r = await postApiV1ClientsByClientIdCorsorigins({ path: { clientId }, body: { origin } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdCorsoriginsById({ path: { clientId, id } });
      }}
      describe={(row) => row.origin ?? ""}
    />
  );
}

export function GrantTypesPanel({ clientId }: PanelProps) {
  return (
    <SingleValuePanel<ClientGrantTypeDto>
      title="Grant types"
      emptyMessage="No grant types configured."
      field="grantType"
      header="Grant type"
      placeholder="authorization_code"
      options={GRANT_TYPES}
      load={async () => {
        const r = await getApiV1ClientsByClientIdGranttypes({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (grantType) => {
        const r = await postApiV1ClientsByClientIdGranttypes({ path: { clientId }, body: { grantType } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdGranttypesById({ path: { clientId, id } });
      }}
      describe={(row) => row.grantType ?? ""}
    />
  );
}

export function IdpRestrictionsPanel({ clientId }: PanelProps) {
  return (
    <SingleValuePanel<ClientIdpRestrictionDto>
      title="Identity provider restrictions"
      emptyMessage="No restrictions configured (any IdP allowed)."
      field="provider"
      header="Provider"
      placeholder="Google"
      options={IDP_PROVIDERS}
      load={async () => {
        const r = await getApiV1ClientsByClientIdIdprestrictions({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (provider) => {
        const r = await postApiV1ClientsByClientIdIdprestrictions({ path: { clientId }, body: { provider } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdIdprestrictionsById({ path: { clientId, id } });
      }}
      describe={(row) => row.provider ?? ""}
    />
  );
}

export function PostLogoutRedirectUrisPanel({ clientId }: PanelProps) {
  return (
    <SingleValuePanel<ClientPostLogoutRedirectUriDto>
      title="Post-logout redirect URIs"
      emptyMessage="No URIs configured."
      field="postLogoutRedirectUri"
      header="URI"
      fieldType="url"
      placeholder="https://app.example.com/logout-callback"
      load={async () => {
        const r = await getApiV1ClientsByClientIdPostlogoutredirecturis({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (postLogoutRedirectUri) => {
        const r = await postApiV1ClientsByClientIdPostlogoutredirecturis({
          path: { clientId },
          body: { postLogoutRedirectUri },
        });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdPostlogoutredirecturisById({ path: { clientId, id } });
      }}
      describe={(row) => row.postLogoutRedirectUri ?? ""}
    />
  );
}

export function PropertiesPanel({ clientId }: PanelProps) {
  return (
    <KeyValuePanel<ClientPropertyDto>
      title="Custom properties"
      emptyMessage="No custom properties."
      keyField="key"
      valueField="value"
      keyHeader="Key"
      valueHeader="Value"
      load={async () => {
        const r = await getApiV1ClientsByClientIdProperties({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (key, value) => {
        const r = await postApiV1ClientsByClientIdProperties({ path: { clientId }, body: { key, value } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdPropertiesById({ path: { clientId, id } });
      }}
      describe={(row) => `${row.key ?? ""} = ${row.value ?? ""}`}
    />
  );
}

export function RedirectUrisPanel({ clientId }: PanelProps) {
  return (
    <SingleValuePanel<ClientRedirectUriDto>
      title="Redirect URIs"
      emptyMessage="No redirect URIs configured."
      field="redirectUri"
      header="URI"
      fieldType="url"
      placeholder="https://app.example.com/signin-oidc"
      load={async () => {
        const r = await getApiV1ClientsByClientIdRedirecturis({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      create={async (redirectUri) => {
        const r = await postApiV1ClientsByClientIdRedirecturis({ path: { clientId }, body: { redirectUri } });
        if (r.error) throw r.error;
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdRedirecturisById({ path: { clientId, id } });
      }}
      describe={(row) => row.redirectUri ?? ""}
    />
  );
}

export function ScopesPanel({ clientId }: PanelProps) {
  const confirm = useConfirm();
  const [assigned, setAssigned] = useState<ClientScopeDto[]>([]);
  const [allScopeNames, setAllScopeNames] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [assignedResult, apiScopesResult, identityResourcesResult] = await Promise.all([
      getApiV1ClientsByClientIdScopes({ path: { clientId } }),
      getApiV1Scopes(),
      getApiV1IdentityResources(),
    ]);
    if (!assignedResult.error) setAssigned(assignedResult.data ?? []);
    const names = new Set(STANDARD_SCOPES);
    for (const s of apiScopesResult.data ?? []) if (s.name) names.add(s.name);
    for (const r of identityResourcesResult.data ?? []) if (r.name) names.add(r.name);
    setAllScopeNames([...names].sort((a, b) => a.localeCompare(b)));
    setLoading(false);
  }, [clientId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const assignedNames = new Set(assigned.map((s) => s.scope));
  const available = allScopeNames
    .filter((name) => !assignedNames.has(name))
    .map((name) => ({ label: name, value: name }));

  const handleDelete = async (row: ClientScopeDto) => {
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
    await deleteApiV1ClientsByClientIdScopesById({ path: { clientId, id: Number(row.id) } });
    await refresh();
  };

  const handleAdd = async () => {
    if (!selected) return;
    setAdding(true);
    setError(null);
    try {
      const r = await postApiV1ClientsByClientIdScopes({ path: { clientId }, body: { scope: selected } });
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
      title="Allowed scopes"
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
      <SubResourceTable<ClientScopeDto>
        label="Allowed scopes"
        items={assigned}
        loading={loading}
        emptyMessage="No scopes configured."
        columns={[{ field: "scope", header: "Scope" }]}
        onDelete={(row) => void handleDelete(row)}
      />
    </SubResourceCard>
  );
}

export function SecretsPanel({ clientId }: PanelProps) {
  return (
    <SubResourceList<ClientSecretDto, null>
      title="Client secrets"
      emptyMessage="No secrets configured."
      load={async () => {
        const r = await getApiV1ClientsByClientIdSecrets({ path: { clientId } });
        return r.error ? [] : (r.data ?? []);
      }}
      remove={async (id) => {
        await deleteApiV1ClientsByClientIdSecretsById({ path: { clientId, id } });
      }}
      describe={(row) => row.description || row.type || `Secret #${row.id}`}
      columns={secretColumns<ClientSecretDto>()}
      emptyCreateDraft={null}
      renderCreateForm={({ onCreated }) => (
        <SecretCreateForm
          onCreated={onCreated}
          create={async (body) => {
            const r = await postApiV1ClientsByClientIdSecrets({ path: { clientId }, body });
            return r.error ? problemMessage(r.error, "Failed to add secret.") : null;
          }}
        />
      )}
    />
  );
}
