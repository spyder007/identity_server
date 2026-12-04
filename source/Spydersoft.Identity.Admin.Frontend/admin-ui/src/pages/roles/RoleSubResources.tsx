import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

import { SubResourceCard, SubResourceTable } from "../../components/SubResourceList";
import { useConfirm } from "../../components/ConfirmProvider";
import { TextInput } from "../../components/fields";
import {
  deleteApiV1RolesByIdClaimsByClaimType,
  getApiV1RolesByIdClaims,
  postApiV1RolesByIdClaims,
} from "../../api/generated/sdk.gen";
import type { RoleClaimDto } from "../../api/generated/types.gen";

interface PanelProps {
  roleId: string;
}

export function ClaimsPanel({ roleId }: PanelProps) {
  const confirm = useConfirm();
  const [claims, setClaims] = useState<RoleClaimDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("");
  const [value, setValue] = useState("");
  const [adding, setAdding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const r = await getApiV1RolesByIdClaims({ path: { id: roleId } });
    if (!r.error) setClaims(r.data ?? []);
    setLoading(false);
  }, [roleId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleDelete = async (row: RoleClaimDto) => {
    if (!row.type) return;
    const claimType = row.type;
    const ok = await confirm({
      title: "Confirm deletion",
      message: (
        <span>
          Delete claim <strong>{claimType}</strong>?
        </span>
      ),
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    await deleteApiV1RolesByIdClaimsByClaimType({ path: { id: roleId, claimType } });
    await refresh();
  };

  const handleAdd = async () => {
    if (!type.trim()) return;
    setAdding(true);
    try {
      await postApiV1RolesByIdClaims({
        path: { id: roleId },
        body: { type: type.trim(), value: value.trim() },
      });
      setType("");
      setValue("");
      await refresh();
    } finally {
      setAdding(false);
    }
  };

  return (
    <SubResourceCard
      title="Role claims"
      loading={loading}
      count={claims.length}
      noun="claim"
      footerTitle="Add claim"
      footer={
        <div className="flex items-end gap-2">
          <TextInput
            ariaLabel="Claim type"
            className="flex-1"
            value={type}
            placeholder="type"
            onChange={setType}
            onEnter={() => void handleAdd()}
          />
          <TextInput
            ariaLabel="Claim value"
            className="flex-1"
            value={value}
            placeholder="value"
            onChange={setValue}
            onEnter={() => void handleAdd()}
          />
          <Button onPress={() => void handleAdd()} isDisabled={!type.trim()} isPending={adding}>
            <FontAwesomeIcon icon={faPlus} />
            Add
          </Button>
        </div>
      }
    >
      <SubResourceTable<RoleClaimDto>
        label="Role claims"
        items={claims}
        loading={loading}
        emptyMessage="No claims defined."
        columns={[
          { field: "type", header: "Type" },
          { field: "value", header: "Value" },
        ]}
        rowKey={(row) => row.type ?? ""}
        onDelete={(row) => void handleDelete(row)}
      />
    </SubResourceCard>
  );
}
