import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faShield } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, Section, SwitchList, SwitchRow } from "../../components/EditPage";
import { TextAreaInput, TextInput } from "../../components/fields";
import {
  getApiV1IdentityResourcesById,
  postApiV1IdentityResources,
  putApiV1IdentityResourcesById,
} from "../../api/generated/sdk.gen";
import type { IdentityResourceDto, SaveIdentityResourceDto } from "../../api/generated/types.gen";
import { ClaimsPanel, PropertiesPanel } from "./IdentityResourceSubResources";

function makeEmptyDraft(): SaveIdentityResourceDto {
  return {
    name: "",
    displayName: "",
    enabled: true,
    emphasize: false,
    required: false,
    showInDiscoveryDocument: true,
    nonEditable: false,
  };
}

function toDraft(dto: IdentityResourceDto): SaveIdentityResourceDto {
  return {
    name: dto.name ?? "",
    displayName: dto.displayName ?? null,
    description: dto.description ?? null,
    enabled: dto.enabled ?? false,
    emphasize: dto.emphasize ?? false,
    required: dto.required ?? false,
    showInDiscoveryDocument: dto.showInDiscoveryDocument ?? false,
    nonEditable: dto.nonEditable ?? false,
  };
}

export default function IdentityResourceEdit() {
  const { id: idParam } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !idParam;
  const numericId = idParam ? Number(idParam) : 0;

  const [draft, setDraft] = useState<SaveIdentityResourceDto>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    const r = await getApiV1IdentityResourcesById({ path: { id: numericId } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, numericId]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof SaveIdentityResourceDto>(
    key: K,
    value: SaveIdentityResourceDto[K],
  ) => setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const r = await postApiV1IdentityResources({ body: draft });
        if (!r.error && r.data?.id !== undefined) {
          toast.success("Created", { description: "Identity resource created." });
          navigate(`/identity-resources/${r.data.id}`, { replace: true });
        }
      } else {
        const r = await putApiV1IdentityResourcesById({ path: { id: numericId }, body: draft });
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
      icon={faShield}
      eyebrow={isNew ? "New" : "Identity resource"}
      title={isNew ? "Create identity resource" : draft.displayName || draft.name || "Edit identity resource"}
      subtitle={isNew ? "Define a claim group (scope) that clients can request" : `Name: ${draft.name}`}
      backTo="/identity-resources"
      saveLabel={isNew ? "Create identity resource" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="Identity resource sections"
      tabs={
        isNew
          ? []
          : [
              { id: "claims", label: "User claims", content: <ClaimsPanel identityResourceId={numericId} /> },
              { id: "properties", label: "Properties", content: <PropertiesPanel identityResourceId={numericId} /> },
            ]
      }
      settings={
        <>
          <Section title="Basic information" description="Identity and display details for this identity resource.">
            <FieldGrid>
              <TextInput
                label="Name"
                isRequired
                isDisabled={!isNew}
                value={draft.name}
                placeholder="profile"
                onChange={(v) => update("name", v)}
              />
              <TextInput
                label="Display name"
                value={draft.displayName ?? ""}
                placeholder="User profile"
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
                description="Disabled identity resources cannot be requested."
                checked={draft.enabled ?? false}
                onChange={(v) => update("enabled", v)}
              />
            </SwitchList>
          </Section>

          <Section title="Consent behaviour" description="How this resource appears on the consent screen.">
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
              <SwitchRow
                label="Non-editable"
                description="Mark as read-only to prevent further changes."
                checked={draft.nonEditable ?? false}
                onChange={(v) => update("nonEditable", v)}
              />
            </SwitchList>
          </Section>
        </>
      }
    />
  );
}
