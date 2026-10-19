import { createStaff } from "@/features/staff/actions";
import { PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

const optional = <span className="font-normal text-muted">(optional)</span>;

export default function NewStaffPage() {
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/staff", label: "Staff" }} title="Add staff" />
      <form action={createStaff} className="card flex flex-col gap-4 p-5">
        <div>
          <label htmlFor="staff-name" className="label">Full name</label>
          <input id="staff-name" name="name" required autoComplete="off" className="field" placeholder="e.g. Chidinma Okafor" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="staff-phone" className="label">Phone {optional}</label>
            <input id="staff-phone" name="phone" type="tel" inputMode="tel" autoComplete="off" className="field" placeholder="0803 123 4567" />
          </div>
          <div>
            <label htmlFor="staff-role" className="label">Role</label>
            <input id="staff-role" name="role_title" className="field" placeholder="Cleaner" defaultValue="Cleaner" />
          </div>
        </div>

        <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
          <legend className="sr-only">Vetting record</legend>
          <div>
            <h2 className="text-[17px] font-extrabold">Vetting record {optional}</h2>
            <p className="hint mt-0.5">You can fill these in later from the staff page.</p>
          </div>
          <div>
            <label htmlFor="staff-nin" className="label">NIN</label>
            <input id="staff-nin" name="nin" inputMode="numeric" autoComplete="off" aria-describedby="staff-nin-hint" className="field" placeholder="11-digit number" />
            <p id="staff-nin-hint" className="hint">National Identification Number.</p>
          </div>
          <div>
            <label htmlFor="staff-g-name" className="label">Guarantor name</label>
            <input id="staff-g-name" name="guarantor_name" autoComplete="off" className="field" placeholder="e.g. Mr Emeka Okafor" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-g-phone" className="label">Guarantor phone</label>
              <input id="staff-g-phone" name="guarantor_phone" type="tel" inputMode="tel" autoComplete="off" className="field" placeholder="0803 123 4567" />
            </div>
            <div>
              <label htmlFor="staff-bg" className="label">Background check</label>
              <input id="staff-bg" name="background_check" autoComplete="off" className="field" placeholder="e.g. Cleared Feb 2026" />
            </div>
          </div>
          <div>
            <label htmlFor="staff-g-address" className="label">Guarantor address</label>
            <input id="staff-g-address" name="guarantor_address" autoComplete="off" className="field" />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4 border-t border-line pt-4">
          <legend className="sr-only">Pay</legend>
          <h2 className="text-[17px] font-extrabold">Pay {optional}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-pay" className="label">Pay rate (₦)</label>
              <input id="staff-pay" name="pay_naira" type="number" inputMode="numeric" min="0" step="500" className="field" placeholder="4500" />
            </div>
            <div>
              <label htmlFor="staff-basis" className="label">Paid</label>
              <select id="staff-basis" name="pay_basis" className="field" defaultValue="per_job">
                <option value="per_job">Per job</option>
                <option value="per_day">Per day</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
        </fieldset>

        <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">Save staff</SubmitButton>
      </form>
    </div>
  );
}
