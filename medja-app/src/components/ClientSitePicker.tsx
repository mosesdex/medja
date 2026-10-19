"use client";

import { useState } from "react";

export type ClientWithSites = { id: string; name: string; client_sites: { id: string; label: string }[] | null };

/**
 * Client select plus a site select that only lists that client's sites, so a
 * job or contract can't be booked at another client's address. Posts
 * `client_id` and `site_id` (empty = no site), as before.
 */
export function ClientSitePicker({ clients, idPrefix }: { clients: ClientWithSites[]; idPrefix: string }) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const sites = clients.find((c) => c.id === clientId)?.client_sites ?? [];

  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-client`} className="label">Client</label>
        <select
          id={`${idPrefix}-client`}
          name="client_id"
          required
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          className="field"
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-site`} className="label">
          Site <span className="font-normal text-muted">(optional)</span>
        </label>
        <select key={clientId} id={`${idPrefix}-site`} name="site_id" className="field" defaultValue="" disabled={!sites.length}>
          <option value="">{sites.length ? "No specific site" : "This client has no saved sites"}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
    </>
  );
}
