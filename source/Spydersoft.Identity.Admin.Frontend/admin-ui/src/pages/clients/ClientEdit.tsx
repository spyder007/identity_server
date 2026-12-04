import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "@heroui/react";
import { faIdBadge } from "@fortawesome/free-solid-svg-icons";

import { EditPage, FieldGrid, NumberInput, Section, SwitchList, SwitchRow } from "../../components/EditPage";
import { TextAreaInput, TextInput } from "../../components/fields";
import { getApiV1ClientsById, postApiV1Clients, putApiV1ClientsById } from "../../api/generated/sdk.gen";
import type { ClientDto, SaveClientDto } from "../../api/generated/types.gen";
import {
  ClaimsPanel,
  CorsOriginsPanel,
  GrantTypesPanel,
  IdpRestrictionsPanel,
  PostLogoutRedirectUrisPanel,
  PropertiesPanel,
  RedirectUrisPanel,
  ScopesPanel,
  SecretsPanel,
} from "./ClientSubResources";

function makeEmptyDraft(): SaveClientDto {
  return {
    clientId: "",
    clientName: "",
    protocolType: "oidc",
    enabled: true,
    requireClientSecret: true,
    requireConsent: true,
    allowRememberConsent: true,
    requirePkce: true,
    accessTokenLifetime: 3600,
    identityTokenLifetime: 300,
    authorizationCodeLifetime: 300,
    deviceCodeLifetime: 300,
  };
}

function toDraft(dto: ClientDto): SaveClientDto {
  return {
    clientId: dto.clientId ?? "",
    clientName: dto.clientName ?? "",
    description: dto.description ?? null,
    clientUri: dto.clientUri ?? null,
    logoUri: dto.logoUri ?? null,
    requireClientSecret: dto.requireClientSecret ?? false,
    requireConsent: dto.requireConsent ?? false,
    requirePkce: dto.requirePkce ?? false,
    allowPlainTextPkce: dto.allowPlainTextPkce ?? false,
    allowOfflineAccess: dto.allowOfflineAccess ?? false,
    allowAccessTokensViaBrowser: dto.allowAccessTokensViaBrowser ?? false,
    allowRememberConsent: dto.allowRememberConsent ?? false,
    alwaysSendClientClaims: dto.alwaysSendClientClaims ?? false,
    alwaysIncludeUserClaimsInIdToken: dto.alwaysIncludeUserClaimsInIdToken ?? false,
    enableLocalLogin: dto.enableLocalLogin ?? true,
    includeJwtId: dto.includeJwtId ?? false,
    nonEditable: dto.nonEditable ?? false,
    updateAccessTokenClaimsOnRefresh: dto.updateAccessTokenClaimsOnRefresh ?? false,
    backChannelLogoutSessionRequired: dto.backChannelLogoutSessionRequired ?? false,
    frontChannelLogoutSessionRequired: dto.frontChannelLogoutSessionRequired ?? false,
    enabled: dto.enabled ?? false,
    absoluteRefreshTokenLifetime: dto.absoluteRefreshTokenLifetime ?? 0,
    accessTokenLifetime: dto.accessTokenLifetime ?? 0,
    accessTokenType: dto.accessTokenType ?? 0,
    authorizationCodeLifetime: dto.authorizationCodeLifetime ?? 0,
    deviceCodeLifetime: dto.deviceCodeLifetime ?? 0,
    identityTokenLifetime: dto.identityTokenLifetime ?? 0,
    refreshTokenExpiration: dto.refreshTokenExpiration ?? 0,
    refreshTokenUsage: dto.refreshTokenUsage ?? 0,
    slidingRefreshTokenLifetime: dto.slidingRefreshTokenLifetime ?? 0,
    consentLifetime: dto.consentLifetime ?? null,
    userSsoLifetime: dto.userSsoLifetime ?? null,
    backChannelLogoutUri: dto.backChannelLogoutUri ?? null,
    clientClaimsPrefix: dto.clientClaimsPrefix ?? null,
    frontChannelLogoutUri: dto.frontChannelLogoutUri ?? null,
    pairWiseSubjectSalt: dto.pairWiseSubjectSalt ?? null,
    protocolType: dto.protocolType ?? "oidc",
    userCodeType: dto.userCodeType ?? null,
  };
}

const subTabs = [
  { id: "scopes", label: "Scopes", Panel: ScopesPanel },
  { id: "grant-types", label: "Grant types", Panel: GrantTypesPanel },
  { id: "redirect-uris", label: "Redirect URIs", Panel: RedirectUrisPanel },
  { id: "post-logout-uris", label: "Post-logout URIs", Panel: PostLogoutRedirectUrisPanel },
  { id: "cors-origins", label: "CORS origins", Panel: CorsOriginsPanel },
  { id: "claims", label: "Claims", Panel: ClaimsPanel },
  { id: "secrets", label: "Secrets", Panel: SecretsPanel },
  { id: "properties", label: "Properties", Panel: PropertiesPanel },
  { id: "idp-restrictions", label: "IdP restrictions", Panel: IdpRestrictionsPanel },
];

export default function ClientEdit() {
  const { id: idParam } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = !idParam;
  const numericId = idParam ? Number(idParam) : 0;

  const [draft, setDraft] = useState<SaveClientDto>(makeEmptyDraft);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    const r = await getApiV1ClientsById({ path: { id: numericId } });
    if (!r.error && r.data) setDraft(toDraft(r.data));
    setLoading(false);
  }, [isNew, numericId]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof SaveClientDto>(key: K, value: SaveClientDto[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      if (isNew) {
        const r = await postApiV1Clients({ body: draft });
        if (!r.error && r.data?.id !== undefined) {
          toast.success("Created", { description: "Client created." });
          navigate(`/clients/${r.data.id}`, { replace: true });
        }
      } else {
        const r = await putApiV1ClientsById({ path: { id: numericId }, body: draft });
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

  const text = (key: keyof SaveClientDto) => ({
    value: (draft[key] as string | null | undefined) ?? "",
    onChange: (v: string) => update(key, (v || null) as never),
  });
  const flag = (key: keyof SaveClientDto) => ({
    checked: Boolean(draft[key]),
    onChange: (v: boolean) => update(key, v as never),
  });
  const num = (key: keyof SaveClientDto) => ({
    value: Number(draft[key]) || 0,
    onChange: (v: number | null) => update(key, (v ?? 0) as never),
  });
  const nullableNum = (key: keyof SaveClientDto) => ({
    value: draft[key] == null ? null : Number(draft[key]),
    onChange: (v: number | null) => update(key, v as never),
  });

  return (
    <EditPage
      icon={faIdBadge}
      eyebrow={isNew ? "New" : "Client"}
      title={isNew ? "Create client" : draft.clientName || draft.clientId || "Edit client"}
      subtitle={isNew ? "Register a new OAuth 2.0 / OIDC client" : `Client ID: ${draft.clientId}`}
      backTo="/clients"
      saveLabel={isNew ? "Create client" : "Save changes"}
      saving={saving}
      onSave={() => void submit()}
      tabsLabel="Client sections"
      tabs={isNew ? [] : subTabs.map(({ id, label, Panel }) => ({ id, label, content: <Panel clientId={numericId} /> }))}
      settings={
        <>
        <Section title="Basic information" description="Identity and display details for this client.">
          <FieldGrid>
            <TextInput
              label="Client ID"
              isRequired
              isDisabled={!isNew}
              value={draft.clientId}
              placeholder="unique-client-id"
              onChange={(v) => update("clientId", v)}
            />
            <TextInput
              label="Display name"
              isRequired
              value={draft.clientName}
              placeholder="My Application"
              onChange={(v) => update("clientName", v)}
            />
            <TextInput label="Client URI" type="url" placeholder="https://example.com" {...text("clientUri")} />
            <TextInput label="Logo URI" type="url" placeholder="https://example.com/logo.png" {...text("logoUri")} />
            <TextAreaInput
              label="Description"
              className="md:col-span-2"
              rows={2}
              value={draft.description ?? ""}
              onChange={(v) => update("description", v || null)}
            />
            <TextInput label="Protocol type" value={draft.protocolType} onChange={(v) => update("protocolType", v)} />
          </FieldGrid>
          <SwitchList>
            <SwitchRow label="Enabled" description="Disabled clients cannot obtain tokens." {...flag("enabled")} />
          </SwitchList>
        </Section>

        <Section title="Authentication & security" description="How this client proves its identity.">
          <SwitchList>
            <SwitchRow label="Require client secret" {...flag("requireClientSecret")} />
            <SwitchRow label="Require PKCE" {...flag("requirePkce")} />
            <SwitchRow label="Allow plain-text PKCE" warn {...flag("allowPlainTextPkce")} />
            <SwitchRow label="Enable local login" {...flag("enableLocalLogin")} />
          </SwitchList>
        </Section>

        <Section title="Token configuration" description="Lifetimes and claim behaviour for issued tokens.">
          <FieldGrid>
            <NumberInput label="Access token lifetime (s)" {...num("accessTokenLifetime")} />
            <NumberInput label="Identity token lifetime (s)" {...num("identityTokenLifetime")} />
            <NumberInput label="Authorization code lifetime (s)" {...num("authorizationCodeLifetime")} />
            <NumberInput label="Device code lifetime (s)" {...num("deviceCodeLifetime")} />
          </FieldGrid>
          <SwitchList>
            <SwitchRow label="Allow access tokens via browser" warn {...flag("allowAccessTokensViaBrowser")} />
            <SwitchRow label="Include JWT id" {...flag("includeJwtId")} />
            <SwitchRow label="Always send client claims" {...flag("alwaysSendClientClaims")} />
            <SwitchRow label="Always include user claims in id token" {...flag("alwaysIncludeUserClaimsInIdToken")} />
          </SwitchList>
        </Section>

        <Section title="Consent & refresh tokens" description="User consent prompts and refresh token rotation.">
          <FieldGrid>
            <NumberInput label="Consent lifetime (s, blank = never)" nullable {...nullableNum("consentLifetime")} />
            <NumberInput label="Absolute refresh token lifetime (s)" {...num("absoluteRefreshTokenLifetime")} />
            <NumberInput label="Sliding refresh token lifetime (s)" {...num("slidingRefreshTokenLifetime")} />
          </FieldGrid>
          <SwitchList>
            <SwitchRow label="Require consent" {...flag("requireConsent")} />
            <SwitchRow label="Allow remember consent" {...flag("allowRememberConsent")} />
            <SwitchRow label="Allow offline access" {...flag("allowOfflineAccess")} />
          </SwitchList>
        </Section>

        <Section title="Advanced" description="Logout endpoints, claim prefixes, and other less common options.">
          <FieldGrid>
            <TextInput label="Back-channel logout URI" {...text("backChannelLogoutUri")} />
            <TextInput label="Front-channel logout URI" {...text("frontChannelLogoutUri")} />
            <TextInput label="Client claims prefix" {...text("clientClaimsPrefix")} />
            <TextInput label="Pairwise subject salt" {...text("pairWiseSubjectSalt")} />
            <TextInput label="User code type" {...text("userCodeType")} />
            <NumberInput label="User SSO lifetime (s, blank = default)" nullable {...nullableNum("userSsoLifetime")} />
          </FieldGrid>
          <SwitchList>
            <SwitchRow label="Back-channel logout session required" {...flag("backChannelLogoutSessionRequired")} />
            <SwitchRow label="Front-channel logout session required" {...flag("frontChannelLogoutSessionRequired")} />
            <SwitchRow label="Update access token claims on refresh" {...flag("updateAccessTokenClaimsOnRefresh")} />
            <SwitchRow label="Non-editable" {...flag("nonEditable")} />
          </SwitchList>
        </Section>
        </>
      }
    />
  );
}
