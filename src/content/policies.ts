/**
 * Wording for the How it works, Terms and Privacy pages.
 * This is a starting draft, not legal advice: read it through before launch.
 */
import { SITE } from "@/lib/site";

export const POLICY_UPDATED = "24 December 2026";
type Section = { h: string; body: (string | string[])[] };
const contact = SITE.email ? `Email ${SITE.email}.` : "Contact the people who run this site.";

export const FAQ = [
  { q: "Do I need an account?", a: "You can browse without one. You need a free account to contact a seller, save items or list something for sale." },
  { q: "What's the difference between a buyer and a seller account?", a: "Both can browse, save items and contact sellers. A seller account can also list items, so it needs a phone number. Buyers can switch on selling at any time." },
  { q: "How do I pay?", a: `You pay the seller directly when you meet, in whatever way you both agree. ${SITE.name} never asks for money. If someone says they're collecting a payment for us, it's a scam.` },
  { q: "Does it cost anything to sell?", a: "No. Listing is free and we don't take a cut." },
  { q: "Who can see my phone number?", a: "Only members who are signed in and tap Contact on one of your items. It isn't shown on the public page. Your email is never shown." },
  { q: "I sold my item. What now?", a: "Go to My account and choose Mark as sold. It leaves the list straight away, and you can put it back if the sale falls through." },
  { q: "Can I get a refund through the site?", a: "No. The sale is between you and the seller, so check the item carefully before you pay." },
];

export const SAFETY = [
  "Meet in a busy place in daylight, such as the library entrance or main gate.",
  "Bring a friend, especially for expensive items.",
  "Check and test the item before you hand over any money.",
  "Don't send a deposit, delivery fee or MoMo payment for something you haven't seen.",
  "For phones and laptops, ask for proof of purchase and make sure the seller's account is signed out.",
  "Never share a MoMo PIN or a one-time code with anyone.",
  "If something feels wrong, walk away and report the item.",
];

export const TERMS: { title: string; intro: string; sections: Section[] } = {
  title: "Rules and terms",
  intro: `${SITE.name} is a noticeboard where students find each other to buy and sell. By using it, you agree to these rules.`,
  sections: [
    { h: "What we do", body: ["We show listings and put buyers in touch with sellers. We don't own, check, sell or deliver any item, and we don't take or hold payments. Any sale is an agreement between the buyer and the seller."] },
    { h: "If you're selling", body: [["Only list things you own and are allowed to sell.", "Describe the item honestly, including any faults, and use your own photos of it.", "Keep the price up to date and mark items as sold."]] },
    { h: "What you can't list", body: [["Stolen or counterfeit goods", "Weapons, illegal drugs, or alcohol and tobacco", "Prescription medicine", "Exam papers, or essays and assignments written for others", "Adult content or services", "Live animals", "Bank, MoMo or SIM accounts, or anyone's personal data", "Anything else that is illegal or against your university's rules"]] },
    { h: "Treating people well", body: ["Don't harass, threaten or mislead anyone, and only use a seller's phone number to ask about their items."] },
    { h: "Removing items and accounts", body: ["We can remove a listing or block an account that breaks these rules or looks unsafe. To report an item, use the Report button on its page."] },
    { h: "Problems with a sale", body: ["Because we aren't part of the sale, we can't refund you or settle a dispute. If you've been the victim of a crime, contact campus security or the police."] },
  ],
};

export const PRIVACY: { title: string; intro: string; sections: Section[] } = {
  title: "Privacy",
  intro: "What we collect, who sees it, and how to remove it.",
  sections: [
    { h: "What we collect", body: [["Your name, university, email and password. The password is stored scrambled, so we can't read it.", "A phone number, and a WhatsApp number if you give one, for sellers.", "The items you list, with their photos, and the items you save.", "Which listings you opened a seller's contact for, so we can stop people collecting phone numbers in bulk.", "Reports you send about an item."]] },
    { h: "Who sees it", body: [["Everyone: your name, university, the month you joined and your listings.", "Signed-in members who tap Contact on your item: your phone and WhatsApp number.", "Site admins: all of the above, and reports.", "Nobody else on the site: your email and your saved items."], "We don't sell your data or use it for advertising. Accounts, listings and photos are stored with Supabase, the database service that runs the site."] },
    { h: "Photos", body: ["We shrink photos before they're uploaded, which also removes hidden details such as the place where they were taken."] },
    { h: "Changing or deleting your information", body: ["You can edit your details, delete an item or delete your whole account under My account. Deleting your account removes your details, items, photos and saved list. If one of your items was reported, we keep its title and the report.", `For anything else about your data, contact us. ${contact}`] },
  ],
};
