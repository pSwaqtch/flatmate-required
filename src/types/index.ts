export interface UserProfile {
  id: string;
  firebase_uid: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  phone?: string;
  phone_verified: boolean;
  email_verified?: string | null;
  gender?: "male" | "female" | "other";
  year_of_study?: number;
  branch?: string;
  bio?: string;
  is_banned?: boolean;
  is_admin?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Listing {
  id: string;
  user_id: string;
  type: "has_flat";
  title: string;
  description: string;
  location_area: string;
  location_landmark?: string;
  location_link?: string;
  total_rent?: number;
  rent_share_per_person?: number;
  size?: "1rk" | "1bhk" | "2bhk" | "3bhk" | "4bhk";
  deposit?: number;
  share_phone?: boolean;
  broker_phone?: string;
  gender_preference: "male" | "female" | "any";
  room_type: "private" | "shared" | "entire_flat";
  furnishing: "furnished" | "semi_furnished" | "unfurnished";
  has_ac: boolean;
  veg_only: boolean;
  move_in_date?: string;
  photos: string[];
  amenities?: string[];
  highlights?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  
  latitude?: number;
  longitude?: number;

  // Joined fields
  poster_name?: string;
  poster_avatar?: string;
  poster_gender?: string;
  poster_phone?: string;
  broker_phone_visible?: string;
  is_bookmarked?: boolean;
}
