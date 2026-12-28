"use client";
import { Card, CardHeader, CardDescription, CardTitle } from "./ui/card";
import { useState } from "react";
import {
  tableFeatures,
  type ColumnDef,
  useTable,
  flexRender,
} from "@tanstack/react-table";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  Tooltip,
  Legend,
} from "recharts";
import { api, run, useData, Item } from "./api";
type Row = Item & { role: string; active: boolean };
const features = tableFeatures({});
const columns: ColumnDef<typeof features, Row>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: (c) => c.row.original.name || c.row.original.id,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: (c) => c.row.original.status || c.row.original.role,
  },
];
function DataTable({ data, edit }: { data: Row[]; edit: (row: Row) => void }) {
  const table = useTable({ features, data, columns });
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.original.id}>
              {r.getAllCells().map((c) => (
                <td key={c.id}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
              <td>
                <button onClick={() => edit(r.original)}>Review</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Editor({
  text,
  set,
  type,
}: {
  text: string;
  set: (v: string) => void;
  type: string;
}) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!value || value.kind !== type || !value.details) return null;
  const fields = [
    "id",
    "name",
    "category",
    "source",
    ...(type === "medicines"
      ? ["generic", "manufacturer", "strength", "form"]
      : type === "schemes"
        ? ["authority", "region", "application"]
        : ["region", "address", "phone", "hours"]),
    "summary",
  ];
  return (
    <div className="gridset">
      {fields.map((k) => {
        const nested = [
          "strength",
          "form",
          "application",
          "address",
          "phone",
          "hours",
          "summary",
        ].includes(k);
        return (
          <label key={k}>
            {k}
            <input
              value={(nested ? value.details : value)[k] ?? ""}
              onChange={(e) => {
                (nested ? value.details : value)[k] = e.target.value;
                set(JSON.stringify(value, null, 2));
              }}
            />
          </label>
        );
      })}
    </div>
  );
}
function Manager({ type, actor }: { type: string; actor: string }) {
  const [q, search] = useState(""),
    [page, go] = useState(1),
    [status, filter] = useState(""),
    [text, set] = useState(""),
    [selected, edit] = useState<Row>(),
    [report, show] = useState("");
  const path = "admin/" + type;
  const result = useData<{ items: Row[]; hasNext: boolean }>(
    path +
      "?pagination=cursor&page=" +
      page +
      "&q=" +
      encodeURIComponent(q) +
      (status ? "&status=" + status : ""),
  );
  const logs = useData("admin/logs?page=" + page);
  const mutate = (p: string, body: unknown, method = "POST") =>
    run(async () => {
      await api(p, method, body);
      location.reload();
    });
  return (
    <article>
      <h2>Manage {type}</h2>
      <div className="row">
        <input
          placeholder="Filter by name"
          onChange={(e) => {
            edit(undefined);
            search(e.target.value);
            go(1);
          }}
        />
        {type !== "users" && (
          <select
            aria-label="Publication"
            onChange={(e) => {
              filter(e.target.value);
              go(1);
            }}
          >
            <option value="">All statuses</option>
            <option>DRAFT</option>
            <option>PUBLISHED</option>
            <option>ARCHIVED</option>
          </select>
        )}
      </div>
      {result.status}
      <DataTable
        data={result.data?.items ?? []}
        edit={(r) => {
          edit(r);
          const {
            id,
            kind,
            name,
            category,
            region,
            authority,
            manufacturer,
            generic,
            details,
          } = r;
          set(
            JSON.stringify(
              {
                id,
                kind,
                name,
                category,
                region,
                authority,
                manufacturer,
                generic,
                details,
                source: r.source?.url,
              },
              null,
              2,
            ),
          );
        }}
      />
      <div className="row">
        <button
          disabled={page === 1}
          onClick={() => {
            edit(undefined);
            go(page - 1);
          }}
        >
          Previous
        </button>
        {page}
        <button
          disabled={!result.data?.hasNext}
          onClick={() => {
            edit(undefined);
            go(page + 1);
          }}
        >
          Next
        </button>
      </div>
      {type === "users" ? (
        selected && (
          <div className="row">
            {selected.id}
            {selected.id === actor && (
              <span>Your account · Access changes disabled</span>
            )}
            <button
              disabled={selected.id === actor}
              onClick={() =>
                mutate(
                  path + "/" + selected.id,
                  {
                    role: selected.role === "ADMIN" ? "USER" : "ADMIN",
                    active: selected.active,
                  },
                  "PATCH",
                )
              }
            >
              Make {selected.role === "ADMIN" ? "user" : "admin"}
            </button>
            <button
              disabled={selected.id === actor}
              onClick={() =>
                mutate(
                  path + "/" + selected.id,
                  { role: selected.role, active: !selected.active },
                  "PATCH",
                )
              }
            >
              {selected.active ? "Suspend" : "Enable"}
            </button>
          </div>
        )
      ) : (
        <>
          <h3>Record editor</h3>
          <p>
            Review the source, formulation, price, inventory authorization and
            translations before publishing. Saving a draft removes it from
            public view.
          </p>
          <button
            onClick={() => {
              edit(undefined);
              set(
                JSON.stringify(
                  {
                    id: "",
                    kind: type,
                    name: "",
                    category: "",
                    source: "",
                    details: {},
                  },
                  null,
                  2,
                ),
              );
            }}
          >
            New record
          </button>
          <Editor text={text} set={set} type={type} />
          <p>Advanced fields and batch data · JSON or CSV</p>
          <textarea
            aria-label="Record JSON or batch"
            rows={12}
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <div className="row">
            {selected && (
              <a href={selected.source.url} target="_blank" rel="noreferrer">
                Check source ↗
              </a>
            )}
            <button
              onClick={() =>
                run(async () => {
                  await api(path, "POST", JSON.parse(text));
                  location.reload();
                })
              }
            >
              Save draft
            </button>
            <button
              onClick={() =>
                run(async () => {
                  if (
                    confirm("Confirm independent verification of all fields?")
                  ) {
                    await api(path + "?publish", "POST", JSON.parse(text));
                    location.reload();
                  }
                })
              }
            >
              Verify & publish
            </button>
            {selected && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Archive " +
                        selected.name +
                        " and remove it from public search?",
                    )
                  )
                    void mutate(path + "/" + selected.id, {}, "DELETE");
                }}
              >
                Archive
              </button>
            )}
          </div>
          <h3>Batch import</h3>
          <input
            type="file"
            accept=".csv,.json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) set(await file.text());
            }}
          />
          <div className="row">
            {["Preview", "Import drafts"].map((v, i) => (
              <button
                key={v}
                onClick={() =>
                  run(async () =>
                    show(
                      JSON.stringify(
                        await api(
                          "admin/import" + (i ? "" : "?preview"),
                          "POST",
                          text,
                        ),
                      ),
                    ),
                  )
                }
              >
                {v}
              </button>
            ))}
            {report}
          </div>
        </>
      )}
      <details>
        <summary>Audit, sync and API logs</summary>
        {logs.status}
        <pre>{JSON.stringify(logs.data, null, 2)}</pre>
      </details>
    </article>
  );
}
export default function Admin({ actor }: { actor: string }) {
  const [type, set] = useState("medicines");
  const { data, status } = useData<{
    services: {
      action: string;
      last: { createdAt: string; success: boolean } | null;
    }[];
    failureHistory: {
      action: string;
      _count: { _all: number };
      _max: { createdAt: string };
    }[];
    counts: Record<string, number>;
    trend: Record<string, number>[];
    configured: { name: string; ready: boolean }[];
    logs: { success: boolean; createdAt: string }[];
  }>("admin/analytics");
  return (
    <div className="@container/main flex flex-1 flex-col gap-4">
      <h1>Administration</h1>
      {status}
      {data && (
        <>
          <div className="gridset">
            {Object.entries(data.counts).map(([k, v]) => (
              <Card key={k}>
                <CardHeader>
                  <CardDescription>
                    {k === "publishedSchemes"
                      ? "Published schemes"
                      : k === "live"
                        ? "Published medicines"
                        : k === "pending"
                          ? "Pending verification"
                          : k === "failures"
                            ? "Failed requests · all time"
                            : k}
                  </CardDescription>
                  <CardTitle className="text-3xl">{v}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>
          <article>
            <h3>Daily activity · 14 days</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data.trend}>
                <XAxis dataKey="day" />
                <Tooltip />
                <Legend />
                {[
                  "users",
                  "medicines",
                  "schemes",
                  "requests",
                  "failures",
                  "syncs",
                ].map((k, i) => (
                  <Line
                    key={k}
                    dataKey={k}
                    stroke={
                      [
                        "#13786c",
                        "#475569",
                        "#cc7722",
                        "#2563eb",
                        "#be123c",
                        "#9333ea",
                      ][i]
                    }
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </article>
          <details open>
            <summary>Service health · latest request</summary>
            <div className="gridset">
              {data.services.map(({ action, last }) => (
                <article key={action}>
                  <strong>{action}</strong>
                  <p>
                    {last
                      ? last.success
                        ? "Succeeded"
                        : "Failed"
                      : "No recorded request"}
                  </p>
                  {last && (
                    <small>{new Date(last.createdAt).toLocaleString()}</small>
                  )}
                </article>
              ))}
            </div>
            {data.failureHistory.map((f) => (
              <p key={f.action}>
                {f.action} · {f._count._all} failed requests · Last failure{" "}
                {new Date(f._max.createdAt).toLocaleString()}
              </p>
            ))}
            <button onClick={() => location.reload()}>Refresh status</button>
          </details>
          <details>
            <summary>Integrations</summary>
            {data.configured.map((v) => (
              <p key={v.name}>
                {v.name} ·{" "}
                {v.ready
                  ? "Configured"
                  : v.name === "OPENFDA_API_KEY"
                    ? "Public access (no key)"
                    : "Unset"}
              </p>
            ))}
            <button
              onClick={() =>
                run(async () => {
                  await api("admin/check-openfda", "POST");
                  location.reload();
                }, "openFDA responded")
              }
            >
              Test openFDA
            </button>
            <p>
              Government sync requires a compatible resource and imports new
              records as drafts.
            </p>
            <button
              disabled={data.configured.some(
                (v) => v.name.startsWith("DATA_GOV_") && !v.ready,
              )}
              onClick={() =>
                run(async () => {
                  await api("admin/sync", "POST");
                  location.reload();
                })
              }
            >
              Sync data.gov.in
            </button>
            {data.logs.map((l) => (
              <p key={l.createdAt}>
                {l.createdAt} · {l.success ? "Success" : "Failed"}
              </p>
            ))}
          </details>
        </>
      )}
      <div className="row">
        {["medicines", "schemes", "pharmacies", "users"].map((k) => (
          <button key={k} aria-pressed={type === k} onClick={() => set(k)}>
            {k}
          </button>
        ))}
      </div>
      <Manager actor={actor} key={type} type={type} />
    </div>
  );
}
