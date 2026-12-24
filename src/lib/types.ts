export type Role = "buyer" | "seller";
export type Category = "books" | "electronics" | "phones" | "furniture" | "hostel" | "clothing" | "transport" | "sports" | "other";
export type Condition = "new" | "like-new" | "good" | "fair";
export type ListingStatus = "available" | "sold" | "removed";
export type ReportReason = "scam" | "prohibited" | "wrong-info" | "offensive" | "other";

export const CATEGORIES: Record<Category, string> = {
  books: "Textbooks & notes",
  electronics: "Laptops & electronics",
  phones: "Phones & accessories",
  furniture: "Furniture",
  hostel: "Hostel & kitchen",
  clothing: "Clothes & shoes",
  transport: "Bikes & transport",
  sports: "Sports & hobbies",
  other: "Everything else",
};
export const CONDITIONS: Record<Condition, string> = { new: "Brand new", "like-new": "Like new", good: "Good", fair: "Fair" };
export const REPORT_REASONS: Record<ReportReason, string> = {
  scam: "Looks like a scam",
  prohibited: "Item isn't allowed",
  "wrong-info": "Wrong price or description",
  offensive: "Offensive content",
  other: "Something else",
};
export const SORTS = { newest: "Newest first", cheap: "Price: low to high", pricey: "Price: high to low" } as const;
export type Sort = keyof typeof SORTS;

export interface Person {
  id: string;
  full_name: string;
  university: string;
  created_at: string;
  is_blocked: boolean;
}
/** The signed-in member. */
export interface Me extends Person {
  email: string;
  role: Role;
  phone: string | null;
  whatsapp: string | null;
  is_admin: boolean;
}
export interface ListingInput {
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  category: Category;
  condition: Condition;
  meetup: string;
}
export interface Listing extends ListingInput {
  id: string;
  seller_id: string;
  photos: string[];
  status: ListingStatus;
  created_at: string;
  seller: Person;
}
export interface Filters {
  q?: string;
  category?: Category;
  condition?: Condition;
  university?: string;
  min?: number;
  max?: number;
  seller?: string;
  sort?: Sort;
}
export interface Contact {
  name: string;
  phone: string;
  whatsapp: string | null;
}
export interface Report {
  id: string;
  listing_id: string | null;
  seller_id: string | null;
  listing_title: string;
  reason: ReportReason;
  details: string;
  resolved: boolean;
  created_at: string;
  listing: { status: ListingStatus } | null;
  seller: { full_name: string; is_blocked: boolean } | null;
}
export interface SignUpInput {
  email: string;
  password: string;
  full_name: string;
  role: Role;
  university: string;
  phone: string | null;
  whatsapp: string | null;
}
export interface ProfilePatch {
  full_name?: string;
  university?: string;
  role?: Role;
  phone?: string;
  whatsapp?: string | null;
}
