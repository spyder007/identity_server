import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faUserShield } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, Section } from "../../components/EditPage";
import { TextInput } from "../../components/fields";
import { getApiV1RolesById, postApiV1Roles, putApiV1RolesById } from "../../api/generated/sdk.gen";
import type { RoleDto, SaveRoleDto } from "../../api/generated/types.gen";
import { ClaimsPanel } from "./RoleSubResources";

function makeEmptyDraft(): SaveRoleDto {
  return { name: "" };
}

function toDraft(dto: RoleDto): SaveRoleDto {
  return { name: dto.name ?? "" };
}

export default function RoleEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [draft, setDraft] = useState<SaveRoleDto>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew || !id) return;
    setLoading(true);
    const r = await getApiV1RolesById({ path: { id } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const r = await postApiV1Roles({ body: draft });
        if (!r.error && r.data?.id) {
          toast.success("Created", { description: "Role created." });
          navigate(`/roles/${r.data.id}`, { replace: true });
        }
      } else if (id) {
        const r = await putApiV1RolesById({ path: { id }, body: draft });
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
      icon={faUserShield}
      eyebrow={isNew ? "New" : "Role"}
      title={isNew ? "Create role" : draft.name || "Edit role"}
      subtitle={isNew ? "Define a role users can be assigned to" : undefined}
      backTo="/roles"
      saveLabel={isNew ? "Create role" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="Role sections"
      tabs={isNew || !id ? [] : [{ id: "claims", label: "Claims", content: <ClaimsPanel roleId={id} /> }]}
      settings={
        <Section title="Basic information" description="Roles are referenced by name when assigning to users.">
          <FieldGrid>
            <TextInput
              label="Name"
              isRequired
              value={draft.name ?? ""}
              placeholder="administrator"
              onChange={(name) => setDraft({ name })}
            />
          </FieldGrid>
        </Section>
      }
    />
  );
}
