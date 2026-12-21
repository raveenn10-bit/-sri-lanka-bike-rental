export function RentalRequirements({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
        <p className="font-extrabold text-brand-charcoal">🇱🇰 Sri Lankan customers</p>
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-slate-600">
          <li>Security deposit: <b>LKR 10,000</b></li><li>Customer NIC copy</li><li>Valid driving licence copy</li><li>Guarantor NIC copy</li><li>Utility bill or paysheet</li>
        </ul>
        <p className="mt-2 text-xs text-slate-500">At least three documents must be provided before the rental starts. Customer and guarantor phone verification (OTP) at first registration.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
        <p className="font-extrabold text-brand-charcoal">🌍 Foreign customers</p>
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-slate-600">
          <li>Security deposit: <b>LKR 30,000</b> or USD equivalent</li><li>Passport</li><li>Valid driving licence</li><li>No guarantor required</li><li>No local utility bill or paysheet required</li>
        </ul>
      </div>
    </div>
  );
}
