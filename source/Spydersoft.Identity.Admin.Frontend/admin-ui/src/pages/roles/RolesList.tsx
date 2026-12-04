import { faUserShield } from "@fortawesome/free-solid-svg-icons";

import ResourceList, { monoCell, type ResourceColumn } from "../../components/ResourceList";
import { deleteApiV1RolesById, getApiV1Roles } from "../../api/generated/sdk.gen";
import type { RoleSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<RoleSummaryDto>[] = [
  { id: "name", header: "Name", sortValue: (r) => r.name, render: (r) => monoCell(r.name) },
];

const load = async () => {
  const r = await getApiV1Roles();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: RoleSummaryDto) => {
  if (!row.id) return false;
  const r = await deleteApiV1RolesById({ path: { id: row.id } });
  return !r.error;
};

export default function RolesList() {
  return (
    <ResourceList<RoleSummaryDto>
      icon={faUserShield}
      eyebrow="People"
      title="Roles"
      subtitle="Named groups that grant claims to assigned users"
      noun="role"
      emptyDescription="Define roles to group users and attach claims."
      load={load}
      remove={remove}
      rowId={(r) => r.id}
      describe={(r) => r.name ?? ""}
      searchText={(r) => [r.name]}
      columns={columns}
    />
  );
}
