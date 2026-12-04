"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/icons";
import {
  EmptyState,
  ErrorState,
  NotFoundState,
  PermissionDeniedState,
  UnavailableState,
} from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button, IconButton } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, ChoiceGroup, Radio } from "@/components/ui/choice";
import { ConfirmDialog, Dialog, Drawer } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Field, Input, SearchField, Select, Textarea, describedBy } from "@/components/ui/field";
import { FilterBar } from "@/components/ui/filter-bar";
import { LoadingState, Skeleton, Spinner } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { ToastProvider, useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { STUDIO_BUILD_MARKER } from "@/config/studio";
import { experiences, type Experience } from "../tokens/experience";
import { ThemeSwitcher } from "../theme/theme-switcher";

/**
 * Development-only gallery of the shared components (D-003 previews).
 * Labels are illustrative component specimens, not product data.
 */
export function ComponentGallery() {
  const [experience, setExperience] = useState<Experience>("candidate");
  return (
    <ToastProvider>
      <main
        data-studio={STUDIO_BUILD_MARKER}
        className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-10"
      >
        <PageHeader
          title="Shared components"
          description="Development-only specimens of every shared component, rendered with the design tokens. Content is illustrative."
          breadcrumbs={[
            { label: "Design System Studio", href: "/design-system" },
            { label: "Components" },
          ]}
          meta={<Badge tone="warning">Development only</Badge>}
        />
        <div className="flex flex-wrap items-end gap-8">
          <ThemeSwitcher legend="Theme (whole page)" />
          <Field id="gallery-experience" label="Experience density">
            <Select
              id="gallery-experience"
              value={experience}
              onChange={(event) => {
                setExperience(event.target.value as Experience);
              }}
            >
              {Object.keys(experiences).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div
          data-experience={experience}
          className="flex flex-col gap-10"
          data-testid="gallery-preview"
        >
          <Specimens />
        </div>
      </main>
    </ToastProvider>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = `gallery-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-h3 text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Specimens() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const emailError = "Enter an email address in the format name@example.com";

  return (
    <>
      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm" leadingIcon="search">
            Small
          </Button>
          <Button size="lg" trailingIcon="arrow-right">
            Large
          </Button>
          <IconButton label="Settings" icon="settings" variant="outline" />
        </div>
      </Section>

      <Section title="Form fields">
        <div className="grid gap-6 md:grid-cols-2">
          <Field
            id="gallery-name"
            label="Full name"
            description="As it appears on official documents."
            required
          >
            <Input
              id="gallery-name"
              autoComplete="off"
              aria-describedby={describedBy("gallery-name", { description: true })}
              required
            />
          </Field>
          <Field id="gallery-email" label="Email" error={emailError}>
            <Input
              id="gallery-email"
              type="email"
              aria-invalid="true"
              aria-describedby={describedBy("gallery-email", { error: emailError })}
            />
          </Field>
          <Field id="gallery-country" label="Country">
            <Select id="gallery-country" defaultValue="">
              <option value="" disabled>
                Select a country
              </option>
              <option value="ae">United Arab Emirates</option>
              <option value="gb">United Kingdom</option>
            </Select>
          </Field>
          <Field id="gallery-summary" label="Summary">
            <Textarea id="gallery-summary" />
          </Field>
          <ChoiceGroup legend="Work arrangement">
            <Checkbox label="On-site" name="arrangement" value="onsite" />
            <Checkbox label="Hybrid" name="arrangement" value="hybrid" defaultChecked />
            <Checkbox label="Remote" name="arrangement" value="remote" disabled />
          </ChoiceGroup>
          <ChoiceGroup legend="Notice period" orientation="horizontal">
            <Radio label="Immediate" name="notice" value="0" defaultChecked />
            <Radio label="One month" name="notice" value="1" />
            <Radio label="Three months" name="notice" value="3" />
          </ChoiceGroup>
          <Switch label="Email updates" description="Specimen only; nothing is saved." />
        </div>
      </Section>

      <Section title="Cards, badges and avatars">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
              <CardDescription>Card description using the muted foreground token.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {(
                  ["neutral", "primary", "success", "warning", "error", "info", "outline"] as const
                ).map((tone) => (
                  <Badge key={tone} tone={tone}>
                    {tone}
                  </Badge>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Button size="sm">Action</Button>
            </CardFooter>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3">
              <Avatar name="Alex Example" size="sm" />
              <Avatar name="Alex Example" />
              <Avatar name="Alex Example" size="lg" />
              <Avatar />
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs
          label="Specimen tabs"
          items={[
            {
              id: "overview",
              label: "Overview",
              content: <p className="text-body-md text-muted-foreground">Overview panel.</p>,
            },
            {
              id: "details",
              label: "Details",
              content: <p className="text-body-md text-muted-foreground">Details panel.</p>,
            },
            {
              id: "history",
              label: "History",
              content: <p className="text-body-md text-muted-foreground">History panel.</p>,
            },
            { id: "locked", label: "Disabled", content: null, disabled: true },
          ]}
        />
      </Section>

      <Section title="Tables, search, filters and pagination">
        <FilterBar label="Filter specimens" actions={<Button variant="outline">Reset</Button>}>
          <SearchField
            id="gallery-search"
            label="Search specimens"
            placeholder="Search"
            className="min-w-48 flex-1"
          />
          <Field id="gallery-status" label="Status">
            <Select id="gallery-status" defaultValue="all">
              <option value="all">All</option>
              <option value="open">Open</option>
            </Select>
          </Field>
        </FilterBar>
        <Table caption="Specimen table">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-end">Count</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {["Row A", "Row B", "Row C"].map((name, index) => (
              <TableRow key={name}>
                <TableCell>{name}</TableCell>
                <TableCell>
                  <Badge tone={index === 0 ? "success" : "neutral"}>
                    {index === 0 ? "Active" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell className="text-end tabular-nums">{index + 1}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pagination
          currentPage={5}
          totalPages={10}
          hrefFor={(page) => `/design-system/components?page=${String(page)}`}
          label="Specimen pagination"
        />
      </Section>

      <Section title="Overlays">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => {
              setDialogOpen(true);
            }}
          >
            Open dialog
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setDrawerOpen(true);
            }}
          >
            Open drawer
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setConfirmOpen(true);
            }}
          >
            Delete specimen
          </Button>
          <DropdownMenu
            trigger={
              <>
                Options <Icon name="chevron-down" className="size-4" />
              </>
            }
            triggerClassName="border-input bg-card hover:bg-muted inline-flex h-(--control-height) items-center gap-2 rounded-(--control-radius) border px-(--control-padding-x) text-(length:--control-font-size) font-medium"
            align="start"
            items={[
              {
                kind: "action",
                label: "Duplicate",
                icon: "layers",
                onSelect: () => toast({ title: "Duplicate selected" }),
              },
              {
                kind: "action",
                label: "Archive",
                icon: "inbox",
                onSelect: () => toast({ title: "Archive selected" }),
              },
              { kind: "separator" },
              {
                kind: "action",
                label: "Delete",
                icon: "x",
                tone: "destructive",
                onSelect: () => {
                  setConfirmOpen(true);
                },
              },
            ]}
          />
          <Tooltip content="Tooltips hold supplementary text only">
            <Button variant="ghost" leadingIcon="help-circle">
              Hover or focus
            </Button>
          </Tooltip>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Dialog title"
          description="Focus is contained; Escape closes the dialog."
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setDialogOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setDialogOpen(false);
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <Field id="gallery-dialog-input" label="Name">
            <Input id="gallery-dialog-input" />
          </Field>
        </Dialog>
        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          title="Drawer title"
          description="Opens from the inline end side."
        >
          <p className="text-body-md text-muted-foreground">Drawer content.</p>
        </Drawer>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete this specimen?"
          description="Specimen only. Nothing is deleted."
          confirmLabel="Delete"
          tone="destructive"
          onConfirm={() =>
            toast({
              title: "Specimen deleted",
              description: "Nothing was actually deleted.",
              tone: "success",
            })
          }
        />
      </Section>

      <Section title="Alerts and toasts">
        <div className="flex flex-col gap-3">
          <Alert tone="info" title="Information">
            Neutral information.
          </Alert>
          <Alert tone="success" title="Success">
            The action completed.
          </Alert>
          <Alert tone="warning" title="Warning">
            Check this before continuing.
          </Alert>
          <Alert tone="error" title="Error">
            The action failed.
          </Alert>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => toast({ title: "Saved", tone: "success" })}>
            Show success toast
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast({
                title: "Could not save",
                description: "Error toasts stay until dismissed.",
                tone: "error",
              })
            }
          >
            Show error toast
          </Button>
        </div>
      </Section>

      <Section title="Breadcrumbs and loading">
        <Breadcrumbs
          label="Specimen breadcrumb"
          items={[
            { label: "Home", href: "/design-system" },
            { label: "Section", href: "/design-system" },
            { label: "Current page" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-6">
          <Spinner />
          <div className="flex w-64 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <LoadingState rows={1} />
      </Section>

      <Section title="States">
        <div className="grid gap-6 md:grid-cols-2">
          <EmptyState
            headingLevel={3}
            title="Nothing here yet"
            description="Items you add appear here."
          />
          <ErrorState
            headingLevel={3}
            title="Could not load"
            description="Try again later."
            action={<Button variant="outline">Try again</Button>}
          />
          <UnavailableState headingLevel={3} feature="Specimen feature" plannedPackage={4} />
          <PermissionDeniedState headingLevel={3} />
          <NotFoundState headingLevel={3} />
        </div>
      </Section>
    </>
  );
}
