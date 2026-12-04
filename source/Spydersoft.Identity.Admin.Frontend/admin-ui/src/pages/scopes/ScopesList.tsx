import { faKey } from "@fortawesome/free-solid-svg-icons";

import ResourceList, { monoCell, optionalCell, statusChip, type ResourceColumn } from "../../components/ResourceList";
import { asId } from "../../utils/format";
import { deleteApiV1ScopesById, getApiV1Scopes } from "../../api/generated/sdk.gen";
import type { ScopeSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<ScopeSummaryDto>[] = [
  { id: "name", header: "Name", sortValue: (r) => r.name, render: (r) => monoCell(r.name) },
  { id: "displayName", header: "Display name", sortValue: (r) => r.displayName, render: (r) => optionalCell(r.displayName) },
  { id: "enabled", header: "Status", sortValue: (r) => r.enabled, render: (r) => statusChip(r.enabled) },
];

const load = async () => {
  const r = await getApiV1Scopes();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: ScopeSummaryDto) => {
  const r = await deleteApiV1ScopesById({ path: { id: Number(row.id) } });
  return !r.error;
};

export default function ScopesList() {
  return (
    <ResourceList<ScopeSummaryDto>
      icon={faKey}
      eyebrow="Configuration"
      title="Scopes"
      subtitle="Permissions clients can request"
      noun="scope"
      emptyDescription="Define the API scopes available for clients to request."
      load={load}
      remove={remove}
      rowId={(r) => asId(r.id)}
      describe={(r) => r.displayName || r.name || ""}
      searchText={(r) => [r.name, r.displayName]}
      columns={columns}
    />
  );
}
