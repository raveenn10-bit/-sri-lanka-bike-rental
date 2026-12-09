"use client";
export function CustomerLogout() {
  return <button onClick={async () => { await fetch("/api/customer/login", { method: "POST", body: JSON.stringify({ action: "logout" }) }); location.href = "/customer/login"; }} className="rounded-xl border px-4 py-2 text-xs font-bold">Sign out</button>;
}
