import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Icon, iconNames } from "../icons/icons";
import { Alert } from "./alert";
import { Avatar, initialsFrom } from "./avatar";
import { Badge } from "./badge";
import { Breadcrumbs } from "./breadcrumbs";
import { Button, ButtonLink, IconButton, IconLink, buttonClasses } from "./button";
import { Card, CardContent, CardTitle } from "./card";
import { Checkbox, ChoiceGroup, Radio } from "./choice";
import { Field, Input, SearchField, Select, Textarea, describedBy } from "./field";
import { FilterBar } from "./filter-bar";
import { LoadingState, Skeleton, Spinner } from "./loading";
import { PageHeader } from "./page-header";
import { Pagination, paginationRange } from "./pagination";
import { Switch } from "./switch";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./table";

describe("Icon", () => {
  it("is decorative and mirrors directional icons in RTL", () => {
    const { container } = render(
      <>
        <Icon name="home" />
        <Icon name="chevron-right" />
      </>,
    );
    const [home, chevron] = container.querySelectorAll("svg");
    expect(home).toHaveAttribute("aria-hidden", "true");
    expect(home?.getAttribute("class")).not.toContain("rtl:-scale-x-100");
    expect(chevron?.getAttribute("class")).toContain("rtl:-scale-x-100");
    expect(iconNames.length).toBeGreaterThan(30);
  });
});

describe("Button", () => {
  it("defaults to type=button and uses the button component tokens", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toHaveAttribute("type", "button");
    expect(button.className).toContain("bg-(--button-primary-background)");
    expect(button.className).toContain("h-(--control-height)");
  });

  it("handles clicks and disabled state", () => {
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>Go</Button>
        <Button disabled onClick={onClick}>
          Off
        </Button>
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    fireEvent.click(screen.getByRole("button", { name: "Off" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("requires accessible names on icon-only controls", () => {
    render(
      <>
        <IconButton label="Close" icon="x" />
        <IconLink label="Notifications" icon="bell" href="/n" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Notifications" })).toHaveAttribute("href", "/n");
  });

  it("renders navigation as a link, never as a button", () => {
    render(<ButtonLink href="/x">Next</ButtonLink>);
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "/x");
    expect(buttonClasses({ variant: "outline" })).toContain("border-input");
  });
});

describe("Form fields", () => {
  it("associates label, description and error with the control", () => {
    const error = "Required";
    render(
      <Field id="email" label="Email" description="Work address" error={error} required>
        <Input
          id="email"
          aria-invalid="true"
          aria-describedby={describedBy("email", { description: true, error })}
        />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: /Email/ });
    expect(input).toHaveAccessibleDescription("Work address Required");
    expect(input).toBeInvalid();
  });

  it("renders textarea, native select and labelled search", () => {
    render(
      <>
        <Field id="bio" label="Bio">
          <Textarea id="bio" />
        </Field>
        <Field id="country" label="Country">
          <Select id="country" defaultValue="ae">
            <option value="ae">UAE</option>
          </Select>
        </Field>
        <SearchField id="q" label="Search jobs" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Bio" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveValue("ae");
    expect(screen.getByRole("searchbox", { name: "Search jobs" })).toBeInTheDocument();
  });

  it("groups choices in a fieldset and keeps native behaviour", () => {
    render(
      <ChoiceGroup legend="Arrangement">
        <Checkbox label="Remote" />
        <Radio label="Yes" name="r" />
      </ChoiceGroup>,
    );
    expect(screen.getByRole("group", { name: "Arrangement" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Remote" }));
    expect(screen.getByRole("checkbox", { name: "Remote" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked();
  });

  it("names choices and switches from the label only and exposes the description separately", () => {
    render(
      <>
        <Checkbox label="Remote" description="Work from anywhere" />
        <Radio label="Hybrid" name="mode" description="Two office days" aria-describedby="extra" />
        <Switch label="Email updates" description="Weekly digest" />
        <p id="extra">Extra hint</p>
      </>,
    );
    // Exact names: a name that folded in the description would not match.
    expect(screen.getByRole("checkbox", { name: "Remote" })).toHaveAccessibleDescription(
      "Work from anywhere",
    );
    expect(screen.getByRole("radio", { name: "Hybrid" })).toHaveAccessibleDescription(
      "Two office days Extra hint",
    );
    expect(screen.getByRole("switch", { name: "Email updates" })).toHaveAccessibleDescription(
      "Weekly digest",
    );
  });

  it("toggles a switch (native button: Space and Enter activate it) and reports changes", () => {
    const onChange = vi.fn();
    render(<Switch label="Email updates" onCheckedChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Email updates" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe("Display components", () => {
  it("renders cards, badges and avatars", () => {
    render(
      <Card>
        <CardContent>
          <CardTitle>Title</CardTitle>
          <Badge tone="success">Active</Badge>
          <Avatar name="Alex Example" />
          <Avatar decorative />
        </CardContent>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Title" })).toBeInTheDocument();
    expect(screen.getByText("Active").className).toContain("bg-success-surface");
    expect(screen.getByRole("img", { name: "Alex Example" })).toHaveTextContent("AE");
    expect(screen.getAllByRole("img")).toHaveLength(1);
  });

  it("derives initials", () => {
    expect(initialsFrom("alex")).toBe("A");
    expect(initialsFrom("  Alex  Middle  Example ")).toBe("AE");
    expect(initialsFrom("Northwind Analytics (synthetic)")).toBe("NS");
    expect(initialsFrom("(Acme)")).toBe("A");
    expect(initialsFrom("")).toBe("");
  });

  it("names tables with a caption and uses column headers", () => {
    render(
      <Table caption="Jobs" captionHidden>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Name</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Row</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("table", { name: "Jobs" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("scope", "col");
  });

  it("labels the filter region as search", () => {
    render(
      <FilterBar label="Filter jobs">
        <span>filters</span>
      </FilterBar>,
    );
    expect(screen.getByRole("search", { name: "Filter jobs" })).toBeInTheDocument();
  });

  it("renders alerts with the right live behaviour", () => {
    render(
      <>
        <Alert tone="warning" title="Static" />
        <Alert tone="error" title="Failed" live="alert" />
      </>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Static");
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });
});

describe("Navigation helpers", () => {
  it("marks the current breadcrumb and links the others", () => {
    render(<Breadcrumbs items={[{ label: "Admin", href: "/admin" }, { label: "Users" }]} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(nav).toContainElement(screen.getByRole("link", { name: "Admin" }));
    expect(screen.getByText("Users")).toHaveAttribute("aria-current", "page");
  });

  it("renders one h1 in the page header", () => {
    render(<PageHeader title="Jobs" description="All jobs" actions={<Button>New</Button>} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("computes pagination ranges with gaps", () => {
    expect(paginationRange(1, 1)).toEqual([1]);
    expect(paginationRange(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(paginationRange(2, 4)).toEqual([1, 2, 3, 4]);
    expect(paginationRange(1, 0)).toEqual([]);
  });

  it("renders pagination links with the current page and disabled edges", () => {
    render(
      <Pagination currentPage={1} totalPages={3} hrefFor={(page) => `?page=${String(page)}`} />,
    );
    expect(screen.getByRole("link", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Previous").closest("[aria-disabled]")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "?page=2");
  });

  it("renders nothing for a single page", () => {
    const { container } = render(<Pagination currentPage={1} totalPages={1} hrefFor={() => "?"} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Loading", () => {
  it("announces loading with text and keeps skeletons decorative", () => {
    const { container } = render(
      <>
        <Spinner label="Loading jobs" />
        <Skeleton />
        <LoadingState rows={2} />
      </>,
    );
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Loading jobs");
    expect(container.querySelector(".animate-pulse")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });
});
