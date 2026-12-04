import { faServer } from "@fortawesome/free-solid-svg-icons";

import ResourceList, {
  monoCell,
  mutedCell,
  optionalCell,
  statusChip,
  type ResourceColumn,
} from "../../components/ResourceList";
import { formatDate, asId } from "../../utils/format";
import { deleteApiV1ApiResourcesById, getApiV1ApiResources } from "../../api/generated/sdk.gen";
import type { ApiResourceSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<ApiResourceSummaryDto>[] = [
  { id: "name", header: "Name", sortValue: (r) => r.name, render: (r) => monoCell(r.name) },
  { id: "displayName", header: "Display name", sortValue: (r) => r.displayName, render: (r) => optionalCell(r.displayName) },
  { id: "enabled", header: "Status", sortValue: (r) => r.enabled, render: (r) => statusChip(r.enabled) },
  { id: "created", header: "Created", sortValue: (r) => r.created, render: (r) => mutedCell(formatDate(r.created)) },
];

const load = async () => {
  const r = await getApiV1ApiResources();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: ApiResourceSummaryDto) => {
  const r = await deleteApiV1ApiResourcesById({ path: { id: Number(row.id) } });
  return !r.error;
};

export default function ApiResourcesList() {
  return (
    <ResourceList<ApiResourceSummaryDto>
      icon={faServer}
      eyebrow="Configuration"
      title="API Resources"
      subtitle="Protected APIs that clients can request access to"
      noun="API resource"
      emptyDescription="Define APIs that issue access tokens for clients to call."
      load={load}
      remove={remove}
      rowId={(r) => asId(r.id)}
      describe={(r) => r.displayName || r.name || ""}
      searchText={(r) => [r.name, r.displayName]}
      columns={columns}
    />
  );
}
