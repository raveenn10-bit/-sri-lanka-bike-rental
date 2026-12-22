import { z } from "zod";

export const bookingRequestSchema = z
  .object({
    model_id: z.string().min(1, "Please select a bike model"),
    rental_plan: z.enum(["daily", "weekly", "monthly"]),
    pickup_at: z.string().min(1, "Pickup date and time is required"),
    return_at: z.string().min(1, "Return date and time is required"),
    customer_name: z.string().trim().min(2, "Full name is required"),
    customer_phone: z
      .string()
      .trim()
      .min(9, "Valid phone number is required")
      .max(20, "Phone number is too long"),
    customer_email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
    additional_requirements: z.string().max(500).optional().default(""),
    pickup_location: z.string().max(60).optional().default("office"),
    dropoff_location: z.string().max(60).optional().default("office"),
    pickup_address: z.string().max(200).optional().default(""),
    dropoff_address: z.string().max(200).optional().default(""),
    customer_type: z.enum(["local", "foreign"]).optional().default("local"),
    otp_id: z.string().max(64).optional().default(""),
  })
  .refine((data) => new Date(data.return_at) > new Date(data.pickup_at), {
    message: "Return date/time must be after pickup date/time",
    path: ["return_at"],
  });

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

export const customerSchema = z.object({
  full_name: z.string().trim().min(2, "Customer name is required"),
  phone: z.string().trim().min(9, "Phone number is required"),
  whatsapp_number: z.string().trim().optional().default(""),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  address: z.string().trim().optional().default(""),
  id_type: z.enum(["nic", "passport"]),
  id_number: z.string().trim().min(5, "NIC or Passport number is required"),
  driving_licence_no: z.string().trim().min(4, "Driving licence number is required"),
  emergency_contact_name: z.string().trim().optional().default(""),
  emergency_contact_phone: z.string().trim().optional().default(""),
  guarantor_name: z.string().trim().optional().default(""),
  guarantor_phone: z.string().trim().optional().default(""),
  guarantor_nic: z.string().trim().optional().default(""),
});

export type CustomerInput = z.infer<typeof customerSchema>;
