/** Made-up people and items for preview mode only. They never appear on the live site. */
import { UNIVERSITIES } from "@/lib/site";
import type { Category, Condition } from "@/lib/types";
import type { DemoListing, DemoUser } from "./demo";

export const SAMPLE_PASSWORD = "preview123";
const passwordHash = "1652cb87465bb13d09f714401650d30c08b4d99ef0f743350f74af9d92a7dc5e"; // SAMPLE_PASSWORD

const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();
const user = (id: string, full_name: string, uni: number, extra: Partial<DemoUser> = {}): DemoUser => ({
  id, full_name, email: `${id}@example.com`, role: "seller", university: UNIVERSITIES[uni],
  // 0200 000 00X: placeholder numbers, not real people.
  phone: "233200000001", whatsapp: "233200000001", is_blocked: false, created_at: ago(24 * 60), passwordHash, ...extra,
});

export const SAMPLE_USERS: DemoUser[] = [
  user("seller", "Ama (sample)", 0),
  user("seller2", "Kojo (sample)", 0, { phone: "233200000002", whatsapp: null }),
  user("seller3", "Memuna (sample)", 1, { phone: "233200000003", whatsapp: "233200000003" }),
  user("buyer", "Yaw (sample)", 0, { role: "buyer", phone: null, whatsapp: null }),
  user("admin", "Site admin (sample)", 0, { role: "buyer", phone: null, whatsapp: null, is_admin: true }),
];

let n = 0;
const item = (
  seller_id: string, hours: number, title: string, price: number, category: Category, condition: Condition, meetup: string, description: string, negotiable = false,
): DemoListing => ({ id: `sample-${++n}`, seller_id, title, price, category, condition, meetup, description, negotiable, photos: [], status: "available", created_at: ago(hours) });

export const SAMPLE_LISTINGS: DemoListing[] = [
  item("seller", 1, "Table-top fridge, 90 litres", 850, "hostel", "good", "Main gate", "Cools well and runs quietly. Used for two semesters in a hostel room. I'm moving out at the end of the month, so you'd need to pick it up before then.", true),
  item("seller2", 3, "Casio fx-991 scientific calculator", 120, "electronics", "like-new", "Library entrance", "Bought for one maths course and barely used since. Comes with the slide cover."),
  item("seller3", 5, "Engineering Mathematics textbook, 7th edition", 95, "books", "good", "Lecture hall block", "Some pencil notes in the first four chapters. No missing pages."),
  item("seller", 9, "HP laptop, 8GB RAM, 256GB SSD", 2600, "electronics", "good", "Main gate", "Battery lasts about three hours. Small scratch on the lid. Charger included. You can test it before you decide.", true),
  item("seller2", 20, "Mountain bike with lock", 700, "transport", "fair", "Hostel car park", "Rides well. The back brake pads need changing soon."),
  item("seller3", 26, "Study desk and chair", 380, "furniture", "good", "Off-campus hostel", "Solid wood desk with one drawer, and a plastic chair. You'll need someone to help carry it.", true),
  item("seller", 30, "Rechargeable standing fan", 320, "hostel", "like-new", "Main gate", "Runs about six hours on a full charge. Good for lights-out nights."),
  item("seller2", 48, "White sneakers, size 43", 150, "clothing", "like-new", "Library entrance", "Worn twice. They're a bit small for me."),
  item("seller3", 52, "Phone case and screen protector bundle", 40, "phones", "new", "Lecture hall block", "Still sealed. I ordered the wrong size for my phone."),
  item("seller", 75, "Football boots, size 42", 110, "sports", "good", "Sports field", "Moulded studs. Cleaned and ready to play."),
  item("seller2", 98, "Level 100 lecture notes, printed", 0, "books", "good", "Library entrance", "Free to anyone who can use them. First come, first served."),
  item("seller3", 120, "Electric rice cooker, 1.8 litres", 140, "hostel", "good", "Off-campus hostel", "Works perfectly. The measuring cup is missing."),
];
