import { z } from "zod";
import { isTimezoneInCountry } from "@/lib/country-timezone";
import { isValidPhoneNumber } from "@/lib/phone";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().trim().min(5, "Phone number is required").max(32)
    .refine((value) => isValidPhoneNumber(value), "Enter a valid international phone number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  dob: z.string().min(1, "Date of birth is required"),
  gender: z.string().min(1, "Gender is required"),
  countryCode: z.string().length(2, "Select a country").transform((value) => value.toUpperCase()),
  timezone: z.string().min(1, "Select a time zone"),
}).refine((value) => isTimezoneInCountry(value.countryCode, value.timezone), {
  message: "Choose a time zone that belongs to the selected country",
  path: ["timezone"],
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().trim().optional()
    .refine((value) => !value || isValidPhoneNumber(value), "Enter a valid international phone number"),
  subject: z.string().min(3, "Subject is required"),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

export const newsletterSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export const bookingSchema = z.object({
  sessionTypeId: z.string().min(1, "Please select a session type"),
  guestName: z.string().min(2, "Full name is required"),
  guestEmail: z.string().email("Valid email is required"),
  scheduledDate: z.string().min(1, "Please select a date"),
  scheduledTime: z.string().min(1, "Please select a time"),
  timezone: z.string().min(1, "Please select your US timezone"),
  notes: z.string().optional(),
});
