import { z } from "zod";

export const ListingSchema = z.object({
  title: z.string().min(10).max(100),
  description: z.string().optional(),
  locationArea: z.string().min(3),
  locationLandmark: z.string().optional(),
  locationLink: z.string().url().optional().or(z.literal("")),
  genderPreference: z.enum(["any", "male", "female"]),
  moveInDate: z.string().optional(),
  totalRent: z.coerce.number().positive().optional(),
  rentSharePerPerson: z.coerce.number().positive(),
  size: z.enum(["1rk", "1bhk", "2bhk", "3bhk", "4bhk"]),
  roomType: z.enum(["private", "shared", "entire_flat"]),
  furnishing: z.enum(["unfurnished", "semi_furnished", "furnished"]),
  deposit: z.coerce.number().optional(),
  sharePhone: z.boolean().default(true),
  photos: z.array(z.string().min(1)).min(1, "At least 1 photo required"),
  amenities: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),
});

export const ProfileSchema = z.object({
  full_name: z.string().min(2).max(50).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  year_of_study: z.coerce.number().min(1).max(5).optional().nullable(),
  branch: z.string().max(100).optional().nullable(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().url().optional(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format").optional(),
});

export const FlatmateProfileSchema = z.object({
  is_visible: z.boolean(),
  budget_min: z.coerce.number().nonnegative().optional().nullable(),
  budget_max: z.coerce.number().nonnegative().optional().nullable(),
  preferred_areas: z.array(z.string()),
  gender_preference: z.enum(["any", "male", "female"]),
  move_in_date: z.string().optional().nullable(),
  room_type: z.enum(["private", "shared", "any"]).optional().nullable(),
  about: z.string().max(500).optional().nullable(),
  share_phone: z.boolean().default(true),
  amenities: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),
});
