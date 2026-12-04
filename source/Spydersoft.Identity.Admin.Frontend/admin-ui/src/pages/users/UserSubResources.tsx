import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

import { SubResourceCard, SubResourceTable } from "../../components/SubResourceList";
import { useConfirm } from "../../components/ConfirmProvider";
import { SelectInput } from "../../components/fields";
import {
  deleteApiV1UsersByIdRolesByRoleName,
  getApiV1Roles,
  getApiV1UsersByIdClaims,
  getApiV1UsersByIdRoles,
  postApiV1UsersByIdRoles,
} from "../../api/generated/sdk.gen";
import type { RoleSummaryDto, UserClaimDto, UserRoleDto } from "../../api/generated/types.gen";

interface PanelProps {
  userId: string;
}

export function RolesPanel({ userId }: PanelProps) {
  const confirm = useConfirm();
  const [assigned, setAssigned] = useState<UserRoleDto[]>([]);
  const [allRoles, setAllRoles] = useState<RoleSummaryDto[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [rolesResult, allResult] = await Promise.all([
      getApiV1UsersByIdRoles({ path: { id: userId } }),
      getApiV1Roles(),
    ]);
    if (!rolesResult.error) setAssigned(rolesResult.data ?? []);
    if (!allResult.error) setAllRoles(allResult.data ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const assignedNames = new Set(assigned.map((r) => r.roleName));
  const available = allRoles
    .filter((r) => r.name && !assignedNames.has(r.name))
    .map((r) => ({ label: r.name as string, value: r.name as string }));

  const handleDelete = async (row: UserRoleDto) => {
    if (!row.roleName) return;
    const roleName = row.roleName;
    const ok = await confirm({
      title: "Confirm removal",
      message: (
        <span>
          Remove role <strong>{roleName}</strong> from this user?
        </span>
      ),
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    await deleteApiV1UsersByIdRolesByRoleName({ path: { id: userId, roleName } });
    await refresh();
  };

  const handleAdd = async () => {
    if (!selected) return;
    setAdding(true);
    try {
      await postApiV1UsersByIdRoles({ path: { id: userId }, body: { roleName: selected } });
      setSelected(null);
      await refresh();
    } finally {
      setAdding(false);
    }
  };

  return (
    <SubResourceCard
      title="Roles"
      loading={loading}
      count={assigned.length}
      noun="role"
      footerTitle="Assign role"
      footer={
        <div className="flex items-end gap-2">
          <SelectInput
            ariaLabel="Role"
            className="flex-1"
            value={selected ?? ""}
            options={available}
            onChange={setSelected}
            placeholder={available.length === 0 ? "All roles already assigned" : "Select a role"}
            isDisabled={available.length === 0}
          />
          <Button onPress={() => void handleAdd()} isDisabled={!selected} isPending={adding}>
            <FontAwesomeIcon icon={faPlus} />
            Add
          </Button>
        </div>
      }
    >
      <SubResourceTable<UserRoleDto>
        label="Roles"
        items={assigned}
        loading={loading}
        emptyMessage="No roles assigned."
        columns={[{ field: "roleName", header: "Role" }]}
        rowKey={(row) => row.roleName ?? ""}
        onDelete={(row) => void handleDelete(row)}
        deleteLabel="Remove"
      />
    </SubResourceCard>
  );
}

export function ClaimsPanel({ userId }: PanelProps) {
  const [claims, setClaims] = useState<UserClaimDto[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const r = await getApiV1UsersByIdClaims({ path: { id: userId } });
    if (!r.error) setClaims(r.data ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <SubResourceCard title="Claims" loading={loading} count={claims.length} noun="claim" countSuffix=" (read-only)">
      <SubResourceTable<UserClaimDto>
        label="Claims"
        items={claims}
        loading={loading}
        emptyMessage="No claims."
        columns={[
          { field: "type", header: "Type" },
          { field: "value", header: "Value" },
        ]}
        rowKey={(row) => `${row.type ?? ""}|${row.value ?? ""}`}
      />
    </SubResourceCard>
  );
}
