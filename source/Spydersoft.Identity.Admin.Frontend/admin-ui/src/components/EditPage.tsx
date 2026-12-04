import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, buttonVariants, Description, Label, NumberField, Switch, Tabs } from "@heroui/react";
import { FontAwesomeIcon, type FontAwesomeIconProps } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faSave, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";

import PageHeader from "./PageHeader";

export interface EditTab {
  id: string;
  label: string;
  content: ReactNode;
}

/** Shell for create/edit pages: header with Back, a Settings tab plus sub-resource tabs, and a sticky save bar. */
export function EditPage({
  icon,
  eyebrow,
  title,
  subtitle,
  backTo,
  saveLabel,
  saving,
  onSave,
  settings,
  tabs = [],
  tabsLabel,
}: Readonly<{
  icon: FontAwesomeIconProps["icon"];
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  backTo: string;
  saveLabel: string;
  saving: boolean;
  onSave: () => void;
  settings: ReactNode;
  /** Extra tabs after Settings; pass none on create pages. */
  tabs?: EditTab[];
  tabsLabel: string;
}>) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("settings");
  const tabClass = "w-auto! shrink-0 whitespace-nowrap";

  return (
    <div className="pb-24">
      <PageHeader
        icon={icon}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          <Link to={backTo} className={buttonVariants({ variant: "outline" })}>
            <FontAwesomeIcon icon={faArrowLeft} />
            Back
          </Link>
        }
      />

      <Tabs variant="secondary" selectedKey={activeTab} onSelectionChange={(k) => setActiveTab(String(k))}>
        <Tabs.ListContainer>
          <Tabs.List aria-label={tabsLabel}>
            <Tabs.Tab id="settings" className={tabClass}>
              Settings
              <Tabs.Indicator />
            </Tabs.Tab>
            {tabs.map(({ id, label }) => (
              <Tabs.Tab key={id} id={id} className={tabClass}>
                {label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>
        <Tabs.Panel id="settings" className="pt-6">
          <div className="space-y-6">{settings}</div>
        </Tabs.Panel>
        {tabs.map(({ id, content }) => (
          <Tabs.Panel key={id} id={id} className="pt-6">
            {content}
          </Tabs.Panel>
        ))}
      </Tabs>

      <div className="fixed inset-x-0 bottom-0 left-60 z-10 border-t border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-end gap-2 px-6 py-3 md:px-8">
          <Button variant="secondary" onPress={() => navigate(backTo)}>
            Cancel
          </Button>
          <Button onPress={onSave} isPending={saving}>
            <FontAwesomeIcon icon={faSave} />
            {saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Section({
  title,
  description,
  children,
}: Readonly<{ title: string; description?: string; children: ReactNode }>) {
  return (
    <section className="rounded-2xl bg-surface p-5 shadow-surface md:p-6">
      <header className="mb-5">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function FieldGrid({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>;
}

export function SwitchList({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="divide-y divide-separator rounded-xl border border-border">{children}</div>;
}

export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  warn,
  isDisabled,
}: Readonly<{
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  warn?: boolean;
  isDisabled?: boolean;
}>) {
  return (
    <Switch
      isSelected={checked}
      onChange={onChange}
      isDisabled={isDisabled}
      className="w-full flex-row! items-center! justify-between gap-4 px-4 py-3"
    >
      <Switch.Content className="flex-col items-start! gap-0.5!">
        <Label className="flex items-center gap-2">
          {warn && <FontAwesomeIcon icon={faTriangleExclamation} className="text-warning" aria-hidden />}
          {label}
        </Label>
        {description && <Description>{description}</Description>}
      </Switch.Content>
      <Switch.Control>
        <Switch.Thumb />
      </Switch.Control>
    </Switch>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  nullable,
  minValue = 0,
}: Readonly<{
  label: string;
  value: number | null;
  onChange: (next: number | null) => void;
  nullable?: boolean;
  minValue?: number;
}>) {
  return (
    <NumberField
      value={value ?? Number.NaN}
      onChange={(v) => onChange(Number.isNaN(v) ? (nullable ? null : 0) : v)}
      minValue={minValue}
      formatOptions={{ useGrouping: false }}
    >
      <Label>{label}</Label>
      <NumberField.Group>
        <NumberField.DecrementButton />
        <NumberField.Input />
        <NumberField.IncrementButton />
      </NumberField.Group>
    </NumberField>
  );
}
