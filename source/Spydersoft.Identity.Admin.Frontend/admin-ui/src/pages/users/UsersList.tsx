import { Chip } from "@heroui/react";
import { faUsers } from "@fortawesome/free-solid-svg-icons";

import ResourceList, { monoCell, optionalCell, type ResourceColumn } from "../../components/ResourceList";
import { deleteApiV1UsersById, getApiV1Users } from "../../api/generated/sdk.gen";
import type { UserSummaryDto } from "../../api/generated/types.gen";

const columns: ResourceColumn<UserSummaryDto>[] = [
  { id: "userName", header: "Username", sortValue: (r) => r.userName, render: (r) => monoCell(r.userName) },
  { id: "email", header: "Email", sortValue: (r) => r.email, render: (r) => optionalCell(r.email) },
  { id: "name", header: "Name", sortValue: (r) => r.name, render: (r) => optionalCell(r.name) },
  {
    id: "status",
    header: "Status",
    render: (r) => (
      <div className="flex flex-wrap gap-1">
        <Chip size="sm" variant="soft" color={r.emailConfirmed ? "success" : "warning"}>
          {r.emailConfirmed ? "Email verified" : "Email unverified"}
        </Chip>
        {r.twoFactorEnabled && (
          <Chip size="sm" variant="soft" color="accent">
            2FA
          </Chip>
        )}
        {r.lockoutEnabled && (
          <Chip size="sm" variant="soft" color="danger">
            Lockout
          </Chip>
        )}
      </div>
    ),
  },
];

const load = async () => {
  const r = await getApiV1Users();
  return r.error ? null : (r.data ?? []);
};

const remove = async (row: UserSummaryDto) => {
  if (!row.id) return false;
  const r = await deleteApiV1UsersById({ path: { id: row.id } });
  return !r.error;
};

export default function UsersList() {
  return (
    <ResourceList<UserSummaryDto>
      icon={faUsers}
      eyebrow="People"
      title="Users"
      subtitle="Accounts that can authenticate with this identity server"
      noun="user"
      emptyDescription="Create the first user account."
      searchPlaceholder="Search by name or email"
      load={load}
      remove={remove}
      rowId={(r) => r.id}
      describe={(r) => r.userName || r.email || ""}
      searchText={(r) => [r.userName, r.email, r.name]}
      columns={columns}
    />
  );
}
