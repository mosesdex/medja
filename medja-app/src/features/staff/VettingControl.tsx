"use client";

import { useTransition } from "react";
import { setVettingStatus } from "./actions";

export function VettingControl({
  staffId,
  status,
}: {
  staffId: string;
  status: string;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Vetting status"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(() => setVettingStatus(staffId, e.target.value))}
      className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-sm font-semibold focus:border-primary focus:outline-none disabled:opacity-60"
    >
      <option value="pending">Pending</option>
      <option value="in_progress">In progress</option>
      <option value="vetted">Vetted</option>
      <option value="rejected">Rejected</option>
    </select>
  );
}
