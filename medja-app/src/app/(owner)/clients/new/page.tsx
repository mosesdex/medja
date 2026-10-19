import { createClient } from "@/features/clients/actions";
import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

const optional = <span className="font-normal text-muted">(optional)</span>;

export default function NewClientPage() {
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/clients", label: "Clients" }} title="New client" />
      <form action={createClient} className="card flex flex-col gap-4 p-5">
        <div>
          <label htmlFor="client-name" className="label">Name</label>
          <input id="client-name" name="name" required autoComplete="name" className="field" placeholder="e.g. Mrs Adebayo" />
        </div>
        <div>
          <label htmlFor="client-phone" className="label">WhatsApp number {optional}</label>
          <input id="client-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder="0803 123 4567" />
        </div>
        <div>
          <label htmlFor="client-kind" className="label">Client type</label>
          <select id="client-kind" name="kind" className="field" defaultValue="residential">
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
            <option value="developer">Developer</option>
          </select>
        </div>

        <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
          <legend className="sr-only">First site</legend>
          <div>
            <h2 className="text-[17px] font-extrabold">First site {optional}</h2>
            <p id="site-hint" className="hint mt-0.5">Where you clean for this client. Give it a name to save it. You can add more sites later.</p>
          </div>
          <div>
            <label htmlFor="client-site-label" className="label">Site name</label>
            <input id="client-site-label" name="site_label" aria-describedby="site-hint" className="field" placeholder="e.g. Lekki Phase 1 home" />
          </div>
          <div>
            <label htmlFor="client-site-address" className="label">Address</label>
            <input id="client-site-address" name="site_address" autoComplete="street-address" className="field" placeholder="12 Admiralty Way" />
          </div>
          <div>
            <label htmlFor="client-site-access" className="label">Access note</label>
            <input id="client-site-access" name="site_access" className="field" placeholder="Gateman Sunday, call on arrival" />
          </div>
        </fieldset>

        <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">Save client</SubmitButton>
      </form>
    </div>
  );
}
