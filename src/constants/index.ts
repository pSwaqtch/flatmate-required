export const NIRMA_BRANCHES = [
  "Computer Science",
  "Information Technology",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Electrical Engineering",
  "Electronics and Communication",
  "Architecture",
  "Law",
  "Management",
  "Pharmacy",
  "Science"
];

export const SUPPORTED_UNIVERSITIES = [
  {
    name: "Nirma University",
    emailDomain: "nirmauni.ac.in",
  },
  {
    name: "Adani University",
    emailDomain: "adaniuni.ac.in",
  },
  {
    name: "Ahmedabad University",
    emailDomain: "ahduni.edu.in",
  },
  {
    name: "CEPT University",
    emailDomain: "cept.ac.in",
  },
  {
    name: "Silver Oak University",
    emailDomain: "silveroakuni.ac.in",
  },
] as const;

export const SUPPORTED_EMAIL_DOMAINS = SUPPORTED_UNIVERSITIES.map((university) => university.emailDomain);
export const ADMIN_EMAIL_EXCEPTIONS = ["krupalvirani@gmail.com"] as const;

export function isSupportedUniversityEmail(email: string | null | undefined) {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  return (
    ADMIN_EMAIL_EXCEPTIONS.includes(normalizedEmail as (typeof ADMIN_EMAIL_EXCEPTIONS)[number]) ||
    SUPPORTED_EMAIL_DOMAINS.some((domain) => normalizedEmail.endsWith(`@${domain}`))
  );
}

export function getSupportedUniversityName(email: string | null | undefined) {
  if (!email) return null;
  const normalizedEmail = email.trim().toLowerCase();
  return SUPPORTED_UNIVERSITIES.find((university) => normalizedEmail.endsWith(`@${university.emailDomain}`))?.name || null;
}

export const SUPPORTED_UNIVERSITY_LABEL = SUPPORTED_UNIVERSITIES.map((university) => university.name).join(" or ");

export const LISTING_SIZE_OPTIONS = [
  { value: "1rk", label: "1 RK" },
  { value: "1bhk", label: "1 BHK" },
  { value: "2bhk", label: "2 BHK" },
  { value: "3bhk", label: "3 BHK" },
  { value: "4bhk", label: "4 BHK" },
] as const;

export const AREAS_AROUND_NIRMA = [
  "Gota",
  "Chandkheda",
  "Adalaj",
  "Sola",
  "SG Road",
  "Vaishnodevi Circle",
  "Zundal",
  "Tragad"
];

export const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" }
];

export const PREFERENCE_OPTIONS = [
  { value: "any", label: "Any (Default)" },
  { value: "male", label: "Male Only" },
  { value: "female", label: "Female Only" }
];

export const FURNISHING_OPTIONS = [
  { value: "furnished", label: "Fully Furnished" },
  { value: "semi_furnished", label: "Semi Furnished" },
  { value: "unfurnished", label: "Unfurnished" }
];

export const ROOM_TYPE_OPTIONS = [
  { value: "private", label: "Private Room" },
  { value: "shared", label: "Shared Room" },
  { value: "entire_flat", label: "Entire Flat" }
];
