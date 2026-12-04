import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faUser } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, Section, SwitchList, SwitchRow } from "../../components/EditPage";
import { TextInput } from "../../components/fields";
import { getApiV1UsersById, postApiV1Users, putApiV1UsersById } from "../../api/generated/sdk.gen";
import type { CreateUserDto, SaveUserDto, UserDto } from "../../api/generated/types.gen";
import { RolesPanel, ClaimsPanel } from "./UserSubResources";

interface Draft extends SaveUserDto {
  password: string;
}

function makeEmptyDraft(): Draft {
  return {
    userName: "",
    email: "",
    name: null,
    phoneNumber: null,
    twoFactorEnabled: false,
    lockoutEnabled: true,
    password: "",
  };
}

function toDraft(dto: UserDto): Draft {
  return {
    userName: dto.userName ?? "",
    email: dto.email ?? "",
    name: dto.name ?? null,
    phoneNumber: dto.phoneNumber ?? null,
    twoFactorEnabled: dto.twoFactorEnabled ?? false,
    lockoutEnabled: dto.lockoutEnabled ?? false,
    password: "",
  };
}

export default function UserEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !id;

  const [draft, setDraft] = useState<Draft>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew || !id) return;
    setLoading(true);
    const r = await getApiV1UsersById({ path: { id } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      const body: SaveUserDto = {
        userName: draft.userName,
        email: draft.email,
        name: draft.name ?? null,
        phoneNumber: draft.phoneNumber ?? null,
        twoFactorEnabled: draft.twoFactorEnabled,
        lockoutEnabled: draft.lockoutEnabled,
      };
      if (isNew) {
        const createBody: CreateUserDto = { ...body, password: draft.password };
        const r = await postApiV1Users({ body: createBody });
        if (!r.error && r.data?.id) {
          toast.success("Created", { description: "User created." });
          navigate(`/users/${r.data.id}`, { replace: true });
        }
      } else if (id) {
        const r = await putApiV1UsersById({ path: { id }, body });
        if (!r.error) toast.success("Saved", { description: "Changes saved." });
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
      icon={faUser}
      eyebrow={isNew ? "New" : "User"}
      title={isNew ? "Create user" : draft.userName || draft.email || "Edit user"}
      subtitle={isNew ? "Add a new account" : draft.email}
      backTo="/users"
      saveLabel={isNew ? "Create user" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="User sections"
      tabs={
        isNew || !id
          ? []
          : [
              { id: "roles", label: "Roles", content: <RolesPanel userId={id} /> },
              { id: "claims", label: "Claims", content: <ClaimsPanel userId={id} /> },
            ]
      }
      settings={
        <>
          <Section title="Account" description="Login identity and contact details.">
            <FieldGrid>
              <TextInput
                label="Username"
                isRequired
                isDisabled={!isNew}
                value={draft.userName}
                placeholder="jane.doe"
                onChange={(v) => update("userName", v)}
              />
              <TextInput
                label="Email"
                type="email"
                isRequired
                value={draft.email}
                placeholder="jane@example.com"
                onChange={(v) => update("email", v)}
              />
              <TextInput
                label="Display name"
                value={draft.name ?? ""}
                placeholder="Jane Doe"
                onChange={(v) => update("name", v || null)}
              />
              <TextInput
                label="Phone number"
                value={draft.phoneNumber ?? ""}
                placeholder="+1 555 123 4567"
                onChange={(v) => update("phoneNumber", v || null)}
              />
              {isNew && (
                <TextInput
                  label="Password"
                  type="password"
                  isRequired
                  className="md:col-span-2"
                  value={draft.password}
                  onChange={(v) => update("password", v)}
                />
              )}
            </FieldGrid>
          </Section>

          <Section title="Security" description="Multi-factor and lockout behaviour.">
            <SwitchList>
              <SwitchRow
                label="Two-factor authentication"
                description="Require a second factor when this user signs in."
                checked={draft.twoFactorEnabled ?? false}
                onChange={(v) => update("twoFactorEnabled", v)}
              />
              <SwitchRow
                label="Lockout enabled"
                description="Allow this account to be locked out after repeated failed sign-ins."
                checked={draft.lockoutEnabled ?? false}
                onChange={(v) => update("lockoutEnabled", v)}
              />
            </SwitchList>
          </Section>
        </>
      }
    />
  );
}
