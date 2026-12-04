import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faServer } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, Section, SwitchList, SwitchRow } from "../../components/EditPage";
import { TextAreaInput, TextInput } from "../../components/fields";
import {
  getApiV1ApiResourcesById,
  postApiV1ApiResources,
  putApiV1ApiResourcesById,
} from "../../api/generated/sdk.gen";
import type { ApiResourceDto, SaveApiResourceDto } from "../../api/generated/types.gen";
import {
  ClaimsPanel,
  PropertiesPanel,
  ScopesPanel,
  SecretsPanel,
} from "./ApiResourceSubResources";

function makeEmptyDraft(): SaveApiResourceDto {
  return {
    name: "",
    displayName: "",
    enabled: true,
    nonEditable: false,
  };
}

function toDraft(dto: ApiResourceDto): SaveApiResourceDto {
  return {
    name: dto.name ?? "",
    displayName: dto.displayName ?? null,
    description: dto.description ?? null,
    enabled: dto.enabled ?? false,
    nonEditable: dto.nonEditable ?? false,
  };
}

export default function ApiResourceEdit() {
  const { id: idParam } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !idParam;
  const numericId = idParam ? Number(idParam) : 0;

  const [draft, setDraft] = useState<SaveApiResourceDto>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    const r = await getApiV1ApiResourcesById({ path: { id: numericId } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, numericId]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof SaveApiResourceDto>(key: K, value: SaveApiResourceDto[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const r = await postApiV1ApiResources({ body: draft });
        if (!r.error && r.data?.id !== undefined) {
          toast.success("Created", { description: "API resource created." });
          navigate(`/api-resources/${r.data.id}`, { replace: true });
        }
      } else {
        const r = await putApiV1ApiResourcesById({ path: { id: numericId }, body: draft });
        if (!r.error) {
          toast.success("Saved", { description: "Changes saved." });
        }
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-muted">Loading…</div>;
  }

  return (
    <EditPage
      icon={faServer}
      eyebrow={isNew ? "New" : "API resource"}
      title={isNew ? "Create API resource" : draft.displayName || draft.name || "Edit API resource"}
      subtitle={isNew ? "Define a protected API and the scopes it issues" : `Name: ${draft.name}`}
      backTo="/api-resources"
      saveLabel={isNew ? "Create API resource" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="API resource sections"
      tabs={
        isNew
          ? []
          : [
              { id: "scopes", label: "Scopes", content: <ScopesPanel apiResourceId={numericId} /> },
              { id: "claims", label: "User claims", content: <ClaimsPanel apiResourceId={numericId} /> },
              { id: "secrets", label: "Secrets", content: <SecretsPanel apiResourceId={numericId} /> },
              { id: "properties", label: "Properties", content: <PropertiesPanel apiResourceId={numericId} /> },
            ]
      }
      settings={
        <Section title="Basic information" description="Identity and display details for this API resource.">
          <FieldGrid>
            <TextInput
              label="Name"
              isRequired
              isDisabled={!isNew}
              value={draft.name}
              placeholder="my.api"
              onChange={(v) => update("name", v)}
            />
            <TextInput
              label="Display name"
              value={draft.displayName ?? ""}
              placeholder="My API"
              onChange={(v) => update("displayName", v || null)}
            />
            <TextAreaInput
              label="Description"
              className="md:col-span-2"
              rows={2}
              value={draft.description ?? ""}
              onChange={(v) => update("description", v || null)}
            />
          </FieldGrid>
          <SwitchList>
            <SwitchRow
              label="Enabled"
              description="Disabled API resources cannot be requested."
              checked={draft.enabled ?? false}
              onChange={(v) => update("enabled", v)}
            />
            <SwitchRow
              label="Non-editable"
              description="Mark as read-only to prevent further changes."
              checked={draft.nonEditable ?? false}
              onChange={(v) => update("nonEditable", v)}
            />
          </SwitchList>
        </Section>
      }
    />
  );
}
