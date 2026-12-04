import { faIdBadge } from "@fortawesome/free-solid-svg-icons";

import ResourceList, {
  monoCell,
  mutedCell,
  optionalCell,
  statusChip,
  type ResourceColumn,
} from "../../components/ResourceList";
import { formatDate, asId } from "../../utils/format";
import { deleteApiV1ClientsById, getApiV1Clients } from "../../api/generated/sdk.gen";
import type { ClientSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<ClientSummaryDto>[] = [
  { id: "clientId", header: "Client ID", sortValue: (r) => r.clientId, render: (r) => monoCell(r.clientId) },
  { id: "clientName", header: "Name", sortValue: (r) => r.clientName, render: (r) => optionalCell(r.clientName) },
  {
    id: "protocolType",
    header: "Protocol",
    sortValue: (r) => r.protocolType,
    render: (r) => <span className="text-xs uppercase tracking-wide text-muted">{r.protocolType}</span>,
  },
  { id: "enabled", header: "Status", sortValue: (r) => r.enabled, render: (r) => statusChip(r.enabled) },
  { id: "created", header: "Created", sortValue: (r) => r.created, render: (r) => mutedCell(formatDate(r.created)) },
];

const load = async () => {
  const r = await getApiV1Clients();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: ClientSummaryDto) => {
  const r = await deleteApiV1ClientsById({ path: { id: Number(row.id) } });
  return !r.error;
};

export default function ClientsList() {
  return (
    <ResourceList<ClientSummaryDto>
      icon={faIdBadge}
      eyebrow="Configuration"
      title="Clients"
      subtitle="Manage OAuth 2.0 and OpenID Connect clients"
      noun="client"
      emptyDescription="Register your first OAuth 2.0 or OpenID Connect client to start issuing tokens."
      searchPlaceholder="Search by id or name"
      load={load}
      remove={remove}
      rowId={(r) => asId(r.id)}
      describe={(r) => r.clientName || r.clientId || ""}
      searchText={(r) => [r.clientId, r.clientName]}
      columns={columns}
    />
  );
}
