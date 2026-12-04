import type { Key } from "react";
import {
  Calendar,
  ComboBox,
  DateField,
  DatePicker,
  Input,
  Label,
  ListBox,
  Select,
  TextArea,
  TextField,
} from "@heroui/react";
import { fromDate, getLocalTimeZone, toCalendarDateTime, type DateValue } from "@internationalized/date";

export interface Option {
  label: string;
  value: string;
}

const toOptions = (options: readonly (string | Option)[]): Option[] =>
  options.map((o) => (typeof o === "string" ? { label: o, value: o } : o));

interface BaseFieldProps {
  /** Visible label; when omitted, `ariaLabel` names the field. */
  label?: string;
  ariaLabel?: string;
  className?: string;
  placeholder?: string;
  isDisabled?: boolean;
}

export function TextInput({
  label,
  ariaLabel,
  className,
  placeholder,
  isDisabled,
  isRequired,
  value,
  onChange,
  onEnter,
  type,
}: Readonly<
  BaseFieldProps & {
    value: string;
    onChange: (next: string) => void;
    onEnter?: () => void;
    type?: string;
    isRequired?: boolean;
  }
>) {
  return (
    <TextField
      aria-label={label ? undefined : ariaLabel}
      className={className}
      value={value}
      onChange={onChange}
      type={type}
      isDisabled={isDisabled}
      isRequired={isRequired}
    >
      {label && <Label>{label}</Label>}
      <Input
        placeholder={placeholder}
        onKeyDown={onEnter ? (e) => e.key === "Enter" && onEnter() : undefined}
      />
    </TextField>
  );
}

export function TextAreaInput({
  label,
  ariaLabel,
  className,
  placeholder,
  value,
  onChange,
  rows = 3,
}: Readonly<BaseFieldProps & { value: string; onChange: (next: string) => void; rows?: number }>) {
  return (
    <TextField aria-label={label ? undefined : ariaLabel} className={className}>
      {label && <Label>{label}</Label>}
      <TextArea
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </TextField>
  );
}

/** Free-text input with a dropdown of suggested values. */
export function SuggestInput({
  label,
  ariaLabel,
  className,
  placeholder,
  value,
  onChange,
  options,
}: Readonly<BaseFieldProps & { value: string; onChange: (next: string) => void; options: readonly (string | Option)[] }>) {
  return (
    <ComboBox
      aria-label={label ? undefined : ariaLabel}
      className={className}
      allowsCustomValue
      inputValue={value}
      onInputChange={onChange}
      onSelectionChange={(key) => key != null && onChange(String(key))}
    >
      {label && <Label>{label}</Label>}
      <ComboBox.InputGroup>
        <Input placeholder={placeholder} />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>
          {toOptions(options).map((o) => (
            <ListBox.Item key={o.value} id={o.value} textValue={o.label}>
              {o.label}
            </ListBox.Item>
          ))}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );
}

/** Searchable pick-one list; only listed values can be chosen. */
export function SearchSelect({
  label,
  ariaLabel,
  className,
  placeholder,
  isDisabled,
  value,
  onChange,
  options,
}: Readonly<
  BaseFieldProps & { value: string | null; onChange: (next: string | null) => void; options: readonly (string | Option)[] }
>) {
  return (
    <ComboBox
      aria-label={label ? undefined : ariaLabel}
      className={className}
      isDisabled={isDisabled}
      selectedKey={value}
      onSelectionChange={(key: Key | null) => onChange(key == null ? null : String(key))}
    >
      {label && <Label>{label}</Label>}
      <ComboBox.InputGroup>
        <Input placeholder={placeholder} />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>
          {toOptions(options).map((o) => (
            <ListBox.Item key={o.value} id={o.value} textValue={o.label}>
              {o.label}
            </ListBox.Item>
          ))}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );
}

export function SelectInput({
  label,
  ariaLabel,
  className,
  placeholder,
  isDisabled,
  value,
  onChange,
  options,
}: Readonly<BaseFieldProps & { value: string; onChange: (next: string) => void; options: readonly (string | Option)[] }>) {
  return (
    <Select
      aria-label={label ? undefined : ariaLabel}
      className={className}
      isDisabled={isDisabled}
      placeholder={placeholder}
      value={value}
      onChange={(key) => key != null && !Array.isArray(key) && onChange(String(key))}
    >
      {label && <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {toOptions(options).map((o) => (
            <ListBox.Item key={o.value} id={o.value} textValue={o.label}>
              {o.label}
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

const toDateValue = (date: Date | null) =>
  date ? toCalendarDateTime(fromDate(date, getLocalTimeZone())) : null;

/** Local date + time (to the minute), exposed as a JS Date. */
export function DateTimeInput({
  label,
  ariaLabel,
  className,
  value,
  onChange,
}: Readonly<BaseFieldProps & { value: Date | null; onChange: (next: Date | null) => void }>) {
  return (
    <DatePicker
      aria-label={label ? undefined : ariaLabel}
      className={className}
      granularity="minute"
      hourCycle={24}
      value={toDateValue(value)}
      onChange={(v: DateValue | null) => onChange(v ? v.toDate(getLocalTimeZone()) : null)}
    >
      {label && <Label>{label}</Label>}
      <DateField.Group>
        <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
        <DateField.Suffix>
          <DatePicker.Trigger>
            <DatePicker.TriggerIndicator />
          </DatePicker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      <DatePicker.Popover>
        <Calendar aria-label={label ?? ariaLabel ?? "Choose date"}>
          <Calendar.Header>
            <Calendar.Heading />
            <Calendar.NavButton slot="previous" />
            <Calendar.NavButton slot="next" />
          </Calendar.Header>
          <Calendar.Grid>
            <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
            <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
          </Calendar.Grid>
        </Calendar>
      </DatePicker.Popover>
    </DatePicker>
  );
}
