import type { Contact, Filters, Listing, ListingInput, ListingStatus, Me, ProfilePatch, Report, ReportReason, SignUpInput } from "@/lib/types";

export const PAGE_SIZE = 24;

/** Everything the pages need. Implemented by Supabase (live) and by localStorage (preview). */
export interface Backend {
  live: boolean;
  photoUrl(path: string): string;

  getMe(): Promise<Me | null>;
  onAuthChange(cb: () => void): () => void;
  allowedEmailDomains(): Promise<string[]>;
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  updateMe(patch: ProfilePatch): Promise<void>;
  deleteAccount(): Promise<void>;

  listListings(filters: Filters, offset: number): Promise<{ items: Listing[]; total: number }>;
  getListing(id: string): Promise<Listing | null>;
  myListings(): Promise<Listing[]>;
  createListing(input: ListingInput, photos: Blob[]): Promise<string>;
  /** Photos are the final set, in order: kept paths and new files. */
  updateListing(id: string, input: ListingInput, photos: (string | Blob)[]): Promise<void>;
  setStatus(id: string, status: ListingStatus): Promise<void>;
  deleteListing(id: string): Promise<void>;

  getContact(listingId: string): Promise<Contact>;
  savedListings(): Promise<Listing[]>;
  setSaved(listingId: string, saved: boolean): Promise<void>;
  report(listingId: string, reason: ReportReason, details: string): Promise<void>;

  listReports(): Promise<Report[]>;
  resolveReport(id: string): Promise<void>;
  setBlocked(userId: string, blocked: boolean): Promise<void>;
}
