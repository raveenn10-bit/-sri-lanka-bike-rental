export interface SmsDispatchResult {
  status: "sent" | "skipped" | "failed";
  reason: string;
  providerResponse?: Record<string, unknown>;
}

/**
 * Configurable SMSGo.lk adapter.
 * Never hardcodes API keys or activates paid SMS without authorization.
 */
export async function sendViaSmsGo(params: {
  recipientPhone: string;
  messageBody: string;
  idempotencyKey: string;
}): Promise<SmsDispatchResult> {
  const enabled = process.env.SMSGO_ENABLED === "true";
  const apiKey = process.env.SMSGO_API_KEY;
  const senderId = process.env.SMSGO_SENDER_ID || "SLBikeRent";
  const apiUrl = process.env.SMSGO_API_URL || "https://api.smsgo.lk/v1/send";

  if (!enabled || !apiKey) {
    return {
      status: "skipped",
      reason: "SMSGo.lk gateway is not activated or API key is not configured (dry-run logged).",
    };
  }

  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Idempotency-Key": params.idempotencyKey,
      },
      body: JSON.stringify({
        to: params.recipientPhone,
        sender_id: senderId,
        message: params.messageBody,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        status: "failed",
        reason: `SMSGo.lk HTTP ${res.status}`,
        providerResponse: data,
      };
    }

    return {
      status: "sent",
      reason: "Dispatched via SMSGo.lk",
      providerResponse: data,
    };
  } catch (err) {
    return {
      status: "failed",
      reason: err instanceof Error ? err.message : "Network error",
    };
  }
}

export function renderSmsTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(vars[key] ?? ""));
}
