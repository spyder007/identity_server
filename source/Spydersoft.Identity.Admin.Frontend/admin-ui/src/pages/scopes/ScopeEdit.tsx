import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faKey } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, Section, SwitchList, SwitchRow } from "../../components/EditPage";
import { TextAreaInput, TextInput } from "../../components/fields";
import {
  getApiV1ScopesById,
  postApiV1Scopes,
  putApiV1ScopesById,
} from "../../api/generated/sdk.gen";
import type { ScopeDto, SaveScopeDto } from "../../api/generated/types.gen";
import { ClaimsPanel, PropertiesPanel } from "./ScopeSubResources";

function makeEmptyDraft(): SaveScopeDto {
  return {
    name: "",
    displayName: "",
    enabled: true,
    emphasize: false,
    required: false,
    showInDiscoveryDocument: true,
  };
}

function toDraft(dto: ScopeDto): SaveScopeDto {
  return {
    name: dto.name ?? "",
    displayName: dto.displayName ?? null,
    description: dto.description ?? null,
    enabled: dto.enabled ?? false,
    emphasize: dto.emphasize ?? false,
    required: dto.required ?? false,
    showInDiscoveryDocument: dto.showInDiscoveryDocument ?? false,
  };
}

export default function ScopeEdit() {
  const { id: idParam } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !idParam;
  const numericId = idParam ? Number(idParam) : 0;

  const [draft, setDraft] = useState<SaveScopeDto>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    const r = await getApiV1ScopesById({ path: { id: numericId } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, numericId]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof SaveScopeDto>(key: K, value: SaveScopeDto[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const r = await postApiV1Scopes({ body: draft });
        if (!r.error && r.data?.id !== undefined) {
          toast.success("Created", { description: "Scope created." });
          navigate(`/scopes/${r.data.id}`, { replace: true });
        }
      } else {
        const r = await putApiV1ScopesById({ path: { id: numericId }, body: draft });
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
      icon={faKey}
      eyebrow={isNew ? "New" : "Scope"}
      title={isNew ? "Create scope" : draft.displayName || draft.name || "Edit scope"}
      subtitle={isNew ? "Define a permission clients can request" : `Name: ${draft.name}`}
      backTo="/scopes"
      saveLabel={isNew ? "Create scope" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="Scope sections"
      tabs={
        isNew
          ? []
          : [
              { id: "claims", label: "User claims", content: <ClaimsPanel scopeId={numericId} /> },
              { id: "properties", label: "Properties", content: <PropertiesPanel scopeId={numericId} /> },
            ]
      }
      settings={
        <>
          <Section title="Basic information" description="Identity and display details for this scope.">
            <FieldGrid>
              <TextInput
                label="Name"
                isRequired
                isDisabled={!isNew}
                value={draft.name}
                placeholder="my.api.read"
                onChange={(v) => update("name", v)}
              />
              <TextInput
                label="Display name"
                value={draft.displayName ?? ""}
                placeholder="Read access to My API"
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
                description="Disabled scopes cannot be requested."
                checked={draft.enabled ?? false}
                onChange={(v) => update("enabled", v)}
              />
            </SwitchList>
          </Section>

          <Section
            title="Consent behaviour"
            description="How this scope appears on the consent screen and discovery document."
          >
            <SwitchList>
              <SwitchRow
                label="Required"
                description="User cannot deconsent this scope on the consent screen."
                checked={draft.required ?? false}
                onChange={(v) => update("required", v)}
              />
              <SwitchRow
                label="Emphasize"
                description="Highlight this scope on the consent screen as sensitive."
                checked={draft.emphasize ?? false}
                onChange={(v) => update("emphasize", v)}
              />
              <SwitchRow
                label="Show in discovery document"
                description="Advertise this scope on the OIDC discovery endpoint."
                checked={draft.showInDiscoveryDocument ?? false}
                onChange={(v) => update("showInDiscoveryDocument", v)}
              />
            </SwitchList>
          </Section>
        </>
      }
    />
  );
}
