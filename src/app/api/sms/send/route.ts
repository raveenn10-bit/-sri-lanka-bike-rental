import { NextResponse } from "next/server";
import { z } from "zod";
import { sendViaSmsGo } from "@/lib/sms/smsgo";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

const smsRequestSchema = z.object({
  template_key: z.string().min(1),
  recipient_phone: z.string().min(9),
  message_body: z.string().min(1).max(480),
  related_entity_type: z.string().optional(),
  related_entity_id: z.string().optional(),
  idempotency_key: z.string().min(4),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = smsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid SMS payload" }, { status: 400 });
    }

    if (isServerSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      // Duplicate-send protection via idempotency_key
      const { data: existing } = await supabase
        .from("sms_logs")
        .select("id, status")
        .eq("idempotency_key", parsed.data.idempotency_key)
        .maybeSingle();

      if (existing) {
        return NextResponse.json({
          duplicatePrevented: true,
          message: "Duplicate SMS prevented by idempotency key",
          log: existing,
        });
      }

      const dispatch = await sendViaSmsGo({
        recipientPhone: parsed.data.recipient_phone,
        messageBody: parsed.data.message_body,
        idempotencyKey: parsed.data.idempotency_key,
      });

      const { data: log } = await supabase
        .from("sms_logs")
        .insert({
          template_key: parsed.data.template_key,
          recipient_phone: parsed.data.recipient_phone,
          message_body: parsed.data.message_body,
          status: dispatch.status,
          provider_response: dispatch.providerResponse || { reason: dispatch.reason },
          related_entity_type: parsed.data.related_entity_type || null,
          related_entity_id: parsed.data.related_entity_id || null,
          idempotency_key: parsed.data.idempotency_key,
          sent_by: user.id,
        })
        .select()
        .single();

      return NextResponse.json({ dispatch, log });
    }

    const dispatch = await sendViaSmsGo({
      recipientPhone: parsed.data.recipient_phone,
      messageBody: parsed.data.message_body,
      idempotencyKey: parsed.data.idempotency_key,
    });
    return NextResponse.json({ dispatch });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "SMS dispatch error" },
      { status: 500 }
    );
  }
}
