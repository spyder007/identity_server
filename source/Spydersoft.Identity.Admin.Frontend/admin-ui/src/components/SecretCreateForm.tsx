import { useState } from "react";
import { Button } from "@heroui/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

import { DateTimeInput, SelectInput, TextAreaInput, TextInput } from "./fields";
import { SECRET_TYPES, validateSecretValue } from "../utils/secretTypes";
import { formatDate } from "../utils/format";

export interface NewSecret {
  type: string;
  value: string;
  description?: string | null;
  expiration?: string;
}

const emptySecret = (): NewSecret => ({ type: "SharedSecret", value: "" });

/** Create form for client and API resource secrets. `create` returns an error message, or null on success. */
export function SecretCreateForm({
  create,
  onCreated,
}: Readonly<{ create: (secret: NewSecret) => Promise<string | null>; onCreated: () => void }>) {
  const [draft, setDraft] = useState<NewSecret>(emptySecret);
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedType = SECRET_TYPES.find((t) => t.value === draft.type) ?? SECRET_TYPES[0];

  const submit = async () => {
    if (!draft.type.trim() || !draft.value.trim()) return;
    const validationError = validateSecretValue(draft.type, draft.value);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const failure = await create({ ...draft, expiration: expiresAt ? expiresAt.toISOString() : undefined });
    if (failure) {
      setError(failure);
      return;
    }
    setDraft(emptySecret());
    setExpiresAt(null);
    onCreated();
  };

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <SelectInput
        label="Type"
        options={SECRET_TYPES}
        value={draft.type}
        onChange={(type) => setDraft({ ...draft, type })}
      />
      {selectedType.multiline ? (
        <TextAreaInput
          label={`Value${selectedType.valueHint}`}
          className="md:col-span-2"
          rows={4}
          value={draft.value}
          placeholder={selectedType.placeholder}
          onChange={(value) => setDraft({ ...draft, value })}
        />
      ) : (
        <TextInput
          label={`Value${selectedType.valueHint}`}
          value={draft.value}
          placeholder={selectedType.placeholder}
          onChange={(value) => setDraft({ ...draft, value })}
        />
      )}
      <TextInput
        label="Description (optional)"
        value={draft.description ?? ""}
        onChange={(description) => setDraft({ ...draft, description })}
      />
      <DateTimeInput label="Expires (optional)" value={expiresAt} onChange={setExpiresAt} />
      <div className="md:col-span-2">
        <Button onPress={() => void submit()} isDisabled={!draft.type.trim() || !draft.value.trim()}>
          <FontAwesomeIcon icon={faPlus} />
          Add secret
        </Button>
      </div>
      {error && <p className="text-sm text-danger md:col-span-2">{error}</p>}
    </div>
  );
}

export const secretColumns = <T extends { type?: string | null; description?: string | null; expiration?: string | null }>() => [
  { field: "type" as keyof T & string, header: "Type" },
  { field: "description" as keyof T & string, header: "Description" },
  {
    field: "expiration" as keyof T & string,
    header: "Expires",
    body: (row: T) => (row.expiration ? formatDate(row.expiration) : <span className="text-muted">Never</span>),
  },
];
