import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  ExternalLink,
  Home,
  Info,
  LayoutGrid,
  Mail,
  Newspaper,
  Pencil,
  Receipt,
  Stethoscope,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BlogManager } from "./BlogManager";
import { CHAMBERS, DEFAULT_CONTACT, type ContactInfo } from "@/lib/admin-store";
import { invoiceTotal, isOverdue, monthlyIncome, taka } from "@/lib/business";

export type Tab =
  | "dashboard"
  | "contact"
  | "requests"
  | "patients"
  | "appointments"
  | "invoices"
  | "reports"
  | "blog"
  | "account";

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid },
  { id: "requests", label: "Appointment Requests", icon: CalendarCheck },
  { id: "appointments", label: "Schedule", icon: CalendarDays },
  { id: "patients", label: "Patients", icon: Users },
  { id: "invoices", label: "Invoices", icon: Receipt },
  { id: "blog", label: "Blog", icon: Newspaper },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "contact", label: "Contact Info", icon: Building2 },
  { id: "account", label: "Account", icon: UserCog },
];

export const EDITABLE_PAGES = [
  { slug: "index", label: "Home", desc: "Hero, about the dietician, services, before & after, FAQ", icon: Home },
  { slug: "about", label: "About", desc: "Dietician Sanzida Sharmeen's story, training and values", icon: Info },
  { slug: "service", label: "Services", desc: "All nutrition services", icon: Stethoscope },
  { slug: "contact", label: "Contact", desc: "Contact details and form", icon: Mail },
] as const;

const btnOutline =
  "inline-flex items-center justify-center gap-2 border border-foreground bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-admin-accent-soft";
const btnAccent =
  "inline-flex items-center justify-center gap-2 border border-admin-accent bg-admin-accent px-3 py-1.5 text-sm text-admin-accent-foreground transition-opacity hover:opacity-90";
const input = "mt-1 w-full border border-input bg-background px-3 py-2 text-sm text-foreground";
const heading = "font-['Teko','Oswald',sans-serif] tracking-wide";
const today = () => new Date().toISOString().slice(0, 10);

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-card p-5 shadow-sm ${className}`}>{children}</div>;
}

function Flash({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return <p className={`text-sm ${msg.ok ? "text-muted-foreground" : "text-destructive"}`}>{msg.text}</p>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
type TableName = "appointment_requests" | "patients" | "appointments" | "invoices";

function useTable(table: TableName) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from(table).select("*").order("created_at", { ascending: false });
    if (err) setError("Could not load data.");
    else {
      setError("");
      setRows((data ?? []) as Row[]);
    }
  }, [table]);
  useEffect(() => {
    void load();
  }, [load]);
  return { rows, load, error };
}

export function AdminDashboard({
  onEditPage,
  onSignOut,
}: {
  onEditPage: (slug: string) => void;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<Tab>("dashboard");
  const requests = useTable("appointment_requests");
  const patients = useTable("patients");
  const appointments = useTable("appointments");
  const invoices = useTable("invoices");

  const newCount = requests.rows.filter((r) => r.status === "new").length;
  const todays = appointments.rows.filter((a) => a.appointment_date === today() && a.status !== "cancelled");
  const unpaid = invoices.rows.filter((i) => i.status !== "paid" && i.status !== "cancelled");

  return (
    <div lang="en" dir="ltr" className="min-h-dvh bg-admin-canvas text-foreground">
      <header className="sticky top-0 z-10 bg-admin-bar text-admin-bar-foreground">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <span className={`${heading} truncate text-2xl`}>
            Dietician Sanzida Sharmeen <span className="text-admin-accent">Admin</span>
          </span>
          <div className="flex shrink-0 items-center gap-3">
            <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-admin-bar-foreground px-2 py-1 text-sm">
              <ExternalLink className="size-4" /> View site
            </a>
            <button type="button" onClick={onSignOut} className="border border-admin-bar-foreground px-2 py-1 text-sm">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <nav className="mb-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={tab === t.id ? btnAccent : btnOutline}>
              <t.icon className="size-4" /> {t.label}
              {t.id === "requests" && newCount > 0 ? (
                <span className="bg-destructive px-1.5 text-xs text-destructive-foreground">{newCount}</span>
              ) : null}
            </button>
          ))}
        </nav>

        {tab === "dashboard" && (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { n: String(newCount), label: "New appointment requests", go: "requests" as Tab },
                { n: String(todays.length), label: "Appointments today", go: "appointments" as Tab },
                { n: String(patients.rows.length), label: "Patients", go: "patients" as Tab },
                { n: taka(unpaid.reduce((s, i) => s + invoiceTotal(i as never), 0)), label: "Unpaid invoices", go: "invoices" as Tab },
              ].map((s) => (
                <button key={s.label} type="button" onClick={() => setTab(s.go)} className="bg-card p-5 text-left shadow-sm">
                  <div className={`${heading} text-4xl text-admin-accent`}>{s.n}</div>
                  <div className="text-sm text-muted-foreground">{s.label}</div>
                </button>
              ))}
            </div>

            <h2 className={`${heading} mt-8 text-2xl`}>Which page do you want to edit?</h2>
            <p className="text-sm text-muted-foreground">Click any text or picture on the page to change it. Saved changes go live on the website.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {EDITABLE_PAGES.map((p) => (
                <button key={p.slug} type="button" onClick={() => onEditPage(p.slug)} className="flex gap-3 bg-card p-5 text-left shadow-sm hover:ring-2 hover:ring-admin-accent">
                  <p.icon className="size-6 shrink-0 text-admin-accent" />
                  <span className="min-w-0">
                    <span className={`${heading} block text-xl`}>{p.label}</span>
                    <span className="block text-sm text-muted-foreground">{p.desc}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm text-admin-accent">
                      <Pencil className="size-3.5" /> Edit page
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              <Card>
                <h3 className={`${heading} text-xl`}>Latest appointment requests</h3>
                {requests.rows.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No requests yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border text-sm">
                    {requests.rows.slice(0, 5).map((r) => (
                      <li key={r.id} className="flex justify-between gap-2 py-2">
                        <span className="min-w-0 truncate">
                          {r.status === "new" ? <b className="mr-2 text-admin-accent">New</b> : null}
                          {r.name} · {r.phone}
                        </span>
                        <span className="shrink-0 text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card>
                <h3 className={`${heading} text-xl`}>Today's schedule</h3>
                {todays.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No appointments today.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border text-sm">
                    {todays.map((a) => (
                      <li key={a.id} className="flex justify-between gap-2 py-2">
                        <span className="min-w-0 truncate">{a.appointment_time || "—"} · {a.patient_name}</span>
                        <span className="shrink-0 text-muted-foreground">{a.chamber}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </>
        )}

        {tab === "contact" && <ContactForm />}

        {tab === "requests" && (
          <CrudTable
            title="Appointment requests"
            table="appointment_requests"
            data={requests}
            fields={[
              { key: "name", label: "Name", required: true },
              { key: "phone", label: "Phone", required: true },
              { key: "preferred_date", label: "Preferred date" },
              { key: "status", label: "Status", type: "select", options: ["new", "contacted", "booked", "done", "cancelled"] },
              { key: "message", label: "Message / symptoms", type: "textarea" },
              { key: "notes", label: "Private notes", type: "textarea" },
            ]}
            defaults={{ status: "new" }}
            columns={[
              { label: "Received", render: (r) => new Date(r.created_at).toLocaleString() },
              { label: "Name", render: (r) => r.name },
              { label: "Phone", render: (r) => <a className="underline" href={`tel:${r.phone}`}>{r.phone}</a> },
              { label: "Date", render: (r) => r.preferred_date || "—" },
              { label: "Message", render: (r) => <span className="line-clamp-2">{r.message || "—"}</span> },
              { label: "Status", render: (r) => <StatusBadge s={r.status} /> },
            ]}
            extra={(r) =>
              r.status !== "booked" && r.status !== "done" ? (
                <button
                  type="button"
                  className="text-xs text-admin-accent underline"
                  onClick={async () => {
                    await supabase.from("appointments").insert({
                      patient_name: r.name,
                      phone: r.phone,
                      appointment_date: /^\d{4}-\d{2}-\d{2}$/.test(r.preferred_date ?? "") ? r.preferred_date : null,
                      notes: r.message,
                    });
                    await supabase.from("appointment_requests").update({ status: "booked" }).eq("id", r.id);
                    void requests.load();
                    void appointments.load();
                  }}
                >
                  Add to schedule
                </button>
              ) : null
            }
          />
        )}

        {tab === "appointments" && (
          <CrudTable
            title="Appointment schedule"
            table="appointments"
            data={appointments}
            fields={[
              { key: "patient_name", label: "Patient name", required: true },
              { key: "phone", label: "Phone" },
              { key: "chamber", label: "Chamber", type: "select", options: CHAMBERS },
              { key: "visit_type", label: "Visit type", type: "select", options: ["In-person", "Online", "Follow-up"] },
              { key: "appointment_date", label: "Date", type: "date" },
              { key: "appointment_time", label: "Time", type: "time" },
              { key: "status", label: "Status", type: "select", options: ["scheduled", "completed", "no-show", "cancelled"] },
              { key: "fee", label: "Fee (৳)", type: "number" },
              { key: "notes", label: "Notes", type: "textarea" },
            ]}
            defaults={{ chamber: CHAMBERS[0], visit_type: "In-person", status: "scheduled", appointment_date: today() }}
            columns={[
              { label: "Date", render: (r) => r.appointment_date || "—" },
              { label: "Time", render: (r) => r.appointment_time || "—" },
              { label: "Patient", render: (r) => r.patient_name },
              { label: "Phone", render: (r) => r.phone || "—" },
              { label: "Chamber", render: (r) => r.chamber || "—" },
              { label: "Type", render: (r) => r.visit_type },
              { label: "Status", render: (r) => <StatusBadge s={r.status} /> },
            ]}
          />
        )}

        {tab === "patients" && (
          <CrudTable
            title="Patients"
            table="patients"
            data={patients}
            fields={[
              { key: "name", label: "Name", required: true },
              { key: "phone", label: "Phone" },
              { key: "email", label: "Email" },
              { key: "age", label: "Age", type: "number" },
              { key: "gender", label: "Gender", type: "select", options: ["", "Female", "Male", "Other"] },
              { key: "weight_kg", label: "Weight (kg)", type: "number" },
              { key: "height_cm", label: "Height (cm)", type: "number" },
              { key: "health_condition", label: "Health condition (e.g. diabetes, kidney)" },
              { key: "address", label: "Address" },
              { key: "diet_plan", label: "Diet plan", type: "textarea" },
              { key: "notes", label: "Notes", type: "textarea" },
            ]}
            columns={[
              { label: "Name", render: (r) => r.name },
              { label: "Phone", render: (r) => r.phone || "—" },
              { label: "Age", render: (r) => r.age ?? "—" },
              { label: "Condition", render: (r) => r.health_condition || "—" },
              { label: "BMI", render: (r) => bmi(r.weight_kg, r.height_cm) },
              { label: "Added", render: (r) => new Date(r.created_at).toLocaleDateString() },
            ]}
          />
        )}

        {tab === "invoices" && (
          <CrudTable
            title="Invoices"
            table="invoices"
            data={invoices}
            fields={[
              { key: "invoice_no", label: "Invoice no.", required: true },
              { key: "patient_name", label: "Patient name", required: true },
              { key: "description", label: "Description (e.g. consultation, diet plan)" },
              { key: "amount", label: "Amount (৳)", type: "number", required: true },
              { key: "discount", label: "Discount (৳)", type: "number" },
              { key: "status", label: "Status", type: "select", options: ["unpaid", "paid", "cancelled"] },
              { key: "issue_date", label: "Issue date", type: "date", required: true },
              { key: "due_date", label: "Due date", type: "date" },
              { key: "paid_date", label: "Paid date", type: "date" },
              { key: "notes", label: "Notes", type: "textarea" },
            ]}
            defaults={() => ({
              invoice_no: `INV-${String(invoices.rows.length + 1).padStart(4, "0")}`,
              status: "unpaid",
              discount: 0,
              issue_date: today(),
            })}
            columns={[
              { label: "No.", render: (r) => r.invoice_no },
              { label: "Patient", render: (r) => r.patient_name },
              { label: "Issued", render: (r) => r.issue_date },
              { label: "Total", render: (r) => taka(invoiceTotal(r as never)) },
              {
                label: "Status",
                render: (r) => (isOverdue(r as never) ? <StatusBadge s="overdue" /> : <StatusBadge s={r.status} />),
              },
            ]}
            extra={(r) => (
              <span className="flex gap-2">
                {r.status !== "paid" ? (
                  <button
                    type="button"
                    className="text-xs text-admin-accent underline"
                    onClick={async () => {
                      await supabase.from("invoices").update({ status: "paid", paid_date: today() }).eq("id", r.id);
                      void invoices.load();
                    }}
                  >
                    Mark paid
                  </button>
                ) : null}
                <button type="button" className="text-xs underline" onClick={() => printInvoice(r)}>
                  Print
                </button>
              </span>
            )}
          />
        )}

        {tab === "reports" && <Reports invoices={invoices.rows} appointments={appointments.rows} patients={patients.rows} requests={requests.rows} />}

        {tab === "blog" && <BlogManager />}

        {tab === "account" && <AccountForm />}
      </main>
    </div>
  );
}

function bmi(w: unknown, h: unknown) {
  const kg = Number(w);
  const m = Number(h) / 100;
  if (!kg || !m) return "—";
  return (kg / (m * m)).toFixed(1);
}

function StatusBadge({ s }: { s: string }) {
  const strong = ["new", "overdue", "unpaid"].includes(s);
  return (
    <span className={`inline-block px-2 py-0.5 text-xs ${strong ? "bg-admin-accent text-admin-accent-foreground" : "bg-muted text-muted-foreground"}`}>
      {s}
    </span>
  );
}

type Field = {
  key: string;
  label: string;
  type?: "text" | "date" | "time" | "number" | "textarea" | "select";
  options?: string[];
  required?: boolean;
};

function CrudTable({
  title,
  table,
  data,
  fields,
  columns,
  defaults = {},
  extra,
}: {
  title: string;
  table: TableName;
  data: { rows: Row[]; load: () => Promise<void>; error: string };
  fields: Field[];
  columns: { label: string; render: (r: Row) => ReactNode }[];
  defaults?: Row | (() => Row);
  extra?: (r: Row) => ReactNode;
}) {
  const [edit, setEdit] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const shown = useMemo(
    () => data.rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())),
    [data.rows, q],
  );

  async function save() {
    if (!edit) return;
    for (const f of fields) {
      if (f.required && (edit[f.key] === undefined || edit[f.key] === null || edit[f.key] === "")) {
        setMsg({ ok: false, text: `${f.label} is required.` });
        return;
      }
    }
    const payload: Row = {};
    for (const f of fields) {
      const v = edit[f.key];
      payload[f.key] = v === "" || v === undefined ? null : f.type === "number" ? Number(v) : v;
    }
    const res = edit["id"]
      ? await supabase.from(table).update(payload as never).eq("id", edit["id"])
      : await supabase.from(table).insert(payload as never);
    if (res.error) {
      setMsg({ ok: false, text: "Could not save. Please check the fields." });
      return;
    }
    setMsg({ ok: true, text: "Saved." });
    setEdit(null);
    void data.load();
  }

  async function del(id: string) {
    if (!window.confirm("Delete this record?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) setMsg({ ok: false, text: "Could not delete." });
    else void data.load();
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className={`${heading} mr-auto text-2xl`}>
          {title} <span className="text-base text-muted-foreground">({data.rows.length})</span>
        </h2>
        <input aria-label="Search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="w-48 border border-input bg-background px-3 py-1.5 text-sm" />
        <button type="button" className={btnAccent} onClick={() => setEdit(typeof defaults === "function" ? defaults() : { ...defaults })}>
          + Add new
        </button>
      </div>
      <Flash msg={data.error ? { ok: false, text: data.error } : msg} />

      {edit && (
        <div className="mb-5 border border-border bg-muted/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map((f) => (
              <label key={f.key} className={`text-xs font-medium text-muted-foreground ${f.type === "textarea" ? "sm:col-span-2 lg:col-span-3" : ""}`}>
                {f.label}
                {f.required ? " *" : ""}
                {f.type === "textarea" ? (
                  <textarea rows={3} className={input} value={edit[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
                ) : f.type === "select" ? (
                  <select className={input} value={edit[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })}>
                    {f.options!.map((o) => (
                      <option key={o} value={o}>
                        {o || "—"}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type={f.type ?? "text"} className={input} value={edit[f.key] ?? ""} onChange={(e) => setEdit({ ...edit, [f.key]: e.target.value })} />
                )}
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" className={btnAccent} onClick={() => void save()}>
              Save
            </button>
            <button type="button" className={btnOutline} onClick={() => setEdit(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              {columns.map((c) => (
                <th key={c.label} className="px-2 py-2 font-medium">
                  {c.label}
                </th>
              ))}
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-2 py-6 text-center text-muted-foreground">
                  Nothing here yet.
                </td>
              </tr>
            ) : (
              shown.map((r) => (
                <tr key={r["id"]} className="border-b border-border align-top">
                  {columns.map((c) => (
                    <td key={c.label} className="px-2 py-2">
                      {c.render(r)}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    <span className="inline-flex items-center gap-3">
                      {extra?.(r)}
                      <button type="button" aria-label="Edit" onClick={() => setEdit({ ...r })}>
                        <Pencil className="size-4" />
                      </button>
                      <button type="button" aria-label="Delete" onClick={() => void del(r["id"])}>
                        <Trash2 className="size-4 text-destructive" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function printInvoice(r: Row) {
  const w = window.open("", "_blank", "width=720,height=900");
  if (!w) return;
  const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  w.document.write(`<!doctype html><title>${esc(r["invoice_no"])}</title>
<body style="font-family:sans-serif;padding:40px;color:#111">
<h2 style="margin:0">Dietician Sanzida Sharmeen</h2>
<p style="margin:4px 0 24px;color:#555">Senior Clinical Dietician & Nutritionist · Uttara, Dhaka · +880 1766-662606</p>
<h3>Invoice ${esc(r["invoice_no"])}</h3>
<p>Patient: <b>${esc(r["patient_name"])}</b><br>Issue date: ${esc(r["issue_date"])}${r["due_date"] ? `<br>Due date: ${esc(r["due_date"])}` : ""}</p>
<table style="width:100%;border-collapse:collapse;margin-top:16px">
<tr><td style="border-bottom:1px solid #ccc;padding:8px">${esc(r["description"] || "Consultation")}</td><td style="border-bottom:1px solid #ccc;padding:8px;text-align:right">${taka(Number(r["amount"] ?? 0))}</td></tr>
<tr><td style="padding:8px">Discount</td><td style="padding:8px;text-align:right">-${taka(Number(r["discount"] ?? 0))}</td></tr>
<tr><td style="padding:8px"><b>Total</b></td><td style="padding:8px;text-align:right"><b>${taka(invoiceTotal(r as never))}</b></td></tr>
</table>
<p style="margin-top:24px">Status: <b>${esc(r["status"])}</b></p>
<script>window.print()</script></body>`);
  w.document.close();
}

function Reports({ invoices, appointments, patients, requests }: { invoices: Row[]; appointments: Row[]; patients: Row[]; requests: Row[] }) {
  const income = monthlyIncome(invoices as never);
  const months = Object.keys(income).sort().reverse().slice(0, 12);
  const max = Math.max(1, ...months.map((m) => income[m] ?? 0));
  const month = today().slice(0, 7);
  const byChamber: Record<string, number> = {};
  for (const a of appointments) if (a.status !== "cancelled") byChamber[a.chamber || "—"] = (byChamber[a.chamber || "—"] ?? 0) + 1;
  const stats = [
    { n: taka(income[month] ?? 0), label: "Income this month" },
    { n: String(appointments.filter((a) => (a.appointment_date ?? "").startsWith(month)).length), label: "Appointments this month" },
    { n: String(patients.filter((p) => (p.created_at ?? "").startsWith(month)).length), label: "New patients this month" },
    { n: String(requests.filter((r) => (r.created_at ?? "").startsWith(month)).length), label: "Website requests this month" },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className={`${heading} text-3xl text-admin-accent`}>{s.n}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className={`${heading} text-xl`}>Monthly income (paid invoices)</h3>
          {months.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No paid invoices yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {months.map((m) => (
                <li key={m} className="grid grid-cols-[5rem_minmax(0,1fr)_6rem] items-center gap-2">
                  <span>{m}</span>
                  <span className="h-3 bg-admin-accent" style={{ width: `${((income[m] ?? 0) / max) * 100}%` }} />
                  <span className="text-right">{taka(income[m] ?? 0)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h3 className={`${heading} text-xl`}>Appointments by chamber</h3>
          {Object.keys(byChamber).length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No appointments yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {Object.entries(byChamber).map(([k, n]) => (
                <li key={k} className="flex justify-between py-2">
                  <span>{k}</span>
                  <b>{n}</b>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function ContactForm() {
  const [contact, setContact] = useState<ContactInfo>(DEFAULT_CONTACT);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    void supabase
      .from("site_content")
      .select("value")
      .eq("key", "contact")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) setContact({ ...DEFAULT_CONTACT, ...(data.value as Partial<ContactInfo>) });
      });
  }, []);
  const fields: [keyof ContactInfo, string][] = [
    ["doctor", "Name"],
    ["title", "Title"],
    ["phone", "Phone (call buttons)"],
    ["whatsapp", "WhatsApp number (optional)"],
    ["email", "Email (email links)"],
    ["facebook", "Facebook page link"],
    ["address", "Address"],
    ["hours", "Working hours"],
  ];
  return (
    <Card>
      <h2 className={`${heading} text-2xl`}>Contact info</h2>
      <p className="text-sm text-muted-foreground">
        Phone, email, WhatsApp and Facebook here update every call, email and Facebook button on the website. To change the written text on a page, use “Edit page” on the Dashboard.
      </p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase
            .from("site_content")
            .upsert({ key: "contact", value: contact as never, updated_at: new Date().toISOString() });
          setMsg(error ? { ok: false, text: "Could not save." } : { ok: true, text: "Saved. The website is updated." });
        }}
      >
        {fields.map(([k, label]) => (
          <label key={k} className="text-xs font-medium text-muted-foreground">
            {label}
            <input className={input} value={contact[k]} onChange={(e) => setContact({ ...contact, [k]: e.target.value })} />
          </label>
        ))}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="submit" className={btnAccent}>
            Save contact info
          </button>
          <Flash msg={msg} />
        </div>
      </form>
    </Card>
  );
}

function AccountForm() {
  const [email, setEmail] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);
  return (
    <Card className="max-w-md">
      <h2 className={`${heading} text-2xl`}>Change password</h2>
      <p className="text-sm text-muted-foreground">Signed in as {email}. Username: admin</p>
      <form
        className="mt-4 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (next.length < 8) return setMsg({ ok: false, text: "New password must be at least 8 characters." });
          if (next !== confirm) return setMsg({ ok: false, text: "The new passwords do not match." });
          const check = await supabase.auth.signInWithPassword({ email, password: current });
          if (check.error) return setMsg({ ok: false, text: "Current password is wrong." });
          const { error } = await supabase.auth.updateUser({ password: next });
          if (error) return setMsg({ ok: false, text: "Could not change password. Try a stronger, less common password." });
          setCurrent("");
          setNext("");
          setConfirm("");
          setMsg({ ok: true, text: "Password changed." });
        }}
      >
        <label className="text-xs font-medium text-muted-foreground">
          Current password
          <input type="password" autoComplete="current-password" className={input} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-muted-foreground">
          New password
          <input type="password" autoComplete="new-password" className={input} value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-muted-foreground">
          Confirm new password
          <input type="password" autoComplete="new-password" className={input} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <div className="flex items-center gap-3">
          <button type="submit" className={btnAccent}>
            Change password
          </button>
          <Flash msg={msg} />
        </div>
      </form>
    </Card>
  );
}
