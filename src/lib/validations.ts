import { z } from "zod";

export const ListingSchema = z.object({
  title: z.string().min(10).max(100),
  description: z.string().optional(),
  locationArea: z.string().min(3),
  locationLandmark: z.string().optional(),
  locationLink: z.string().url().optional().or(z.literal("")),
  genderPreference: z.enum(["any", "male", "female"]),
  moveInDate: z.string().optional(), // YYYY-MM-DD
  totalRent: z.number().positive(),
  rentSharePerPerson: z.number().positive(),
  roomType: z.enum(["private", "shared"]),
  hasAc: z.boolean(),
  furnishing: z.enum(["unfurnished", "semi_furnished", "furnished"]),
  deposit: z.number().optional(),
  vegOnly: z.boolean(),
  photos: z.array(z.string().url()).min(2, "At least 2 photos required"),
});

export const ProfileSchema = z.object({
  full_name: z.string().min(2).max(50).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  year_of_study: z.number().min(1).max(5).optional(),
  branch: z.string().optional(),
  bio: z.string().max(500).optional(),
  avatar_url: z.string().url().optional(),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format").optional(),
});

export const FlatmateProfileSchema = z.object({
  is_visible: z.boolean(),
  budget_min: z.number().nonnegative().optional().nullable(),
  budget_max: z.number().nonnegative().optional().nullable(),
  preferred_areas: z.array(z.string()),
  gender_preference: z.enum(["any", "male", "female"]),
  move_in_date: z.string().optional().nullable(),
  room_type: z.enum(["private", "shared"]).optional().nullable(),
  has_ac: z.boolean(),
  veg_only: z.boolean(),
  about: z.string().max(500).optional().nullable(),
});
