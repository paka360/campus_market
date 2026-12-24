/** Site-wide settings. Change the name, contact or universities here and every page updates. */
export const SITE = {
  name: "Campus Market",
  tagline: "Buy and sell with students at KNUST",
  description:
    "Students list what they want to sell and buyers contact them directly. Textbooks, phones, hostel gear and more. No fees, no payments on the site.",
  /** Shown on the help, terms and privacy pages. Leave "" to hide. */
  email: "",
};

/** Shown in sign-up and in the campus filter. The first one is already picked for new members. Anyone can join. */
export const UNIVERSITIES = [
  "Kwame Nkrumah University of Science and Technology (KNUST)",
  "University for Development Studies (UDS)",
  "Tamale Technical University (TaTU)",
  "University of Ghana (UG)",
  "University of Cape Coast (UCC)",
  "University of Education, Winneba (UEW)",
  "University of Professional Studies, Accra (UPSA)",
  "Ghana Communication Technology University (GCTU)",
  "Ashesi University",
  "Other university",
];

/** "University of Ghana (UG)" → "UG" */
export const shortUni = (u: string) => u.match(/\(([^)]+)\)/)?.[1] ?? u;
