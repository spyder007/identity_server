import { faShield } from "@fortawesome/free-solid-svg-icons";

import ResourceList, {
  monoCell,
  mutedCell,
  optionalCell,
  statusChip,
  type ResourceColumn,
} from "../../components/ResourceList";
import { formatDate, asId } from "../../utils/format";
import { deleteApiV1IdentityResourcesById, getApiV1IdentityResources } from "../../api/generated/sdk.gen";
import type { IdentityResourceSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<IdentityResourceSummaryDto>[] = [
  { id: "name", header: "Name", sortValue: (r) => r.name, render: (r) => monoCell(r.name) },
  { id: "displayName", header: "Display name", sortValue: (r) => r.displayName, render: (r) => optionalCell(r.displayName) },
  { id: "enabled", header: "Status", sortValue: (r) => r.enabled, render: (r) => statusChip(r.enabled) },
  { id: "created", header: "Created", sortValue: (r) => r.created, render: (r) => mutedCell(formatDate(r.created)) },
];

const load = async () => {
  const r = await getApiV1IdentityResources();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: IdentityResourceSummaryDto) => {
  const r = await deleteApiV1IdentityResourcesById({ path: { id: Number(row.id) } });
  return !r.error;
};

export default function IdentityResourcesList() {
  return (
    <ResourceList<IdentityResourceSummaryDto>
      icon={faShield}
      eyebrow="Configuration"
      title="Identity Resources"
      subtitle="User claim groups returned in id tokens"
      noun="identity resource"
      emptyDescription="Define claim groups (e.g. profile, email) that clients can request via scopes."
      load={load}
      remove={remove}
      rowId={(r) => asId(r.id)}
      describe={(r) => r.displayName || r.name || ""}
      searchText={(r) => [r.name, r.displayName]}
      columns={columns}
    />
  );
}
