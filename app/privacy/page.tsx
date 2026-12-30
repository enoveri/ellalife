import {listed} from "@/lib/seo";
import {LegalPage, type Section} from "@/components/legal-page";
export const metadata = listed("/privacy", "Privacy Policy", "What Ella Life keeps about you, why, and your choices.");

const sections: Section[] = [
  {title: "What we keep", text: [
    "We keep what you give us and what you do in the app:",
    [
      "your name, email, phone number, city, country, gender and photo",
      "your interests, intentions, goals, check-ins and journal",
      "your program progress, answers, consultations and chat messages",
      "your orders, delivery location, and the mobile money number, name and transaction ID you enter when paying",
      "what you send through the contact page, including your phone number and picture if you add them",
      "your email and notification choices, and whether you opened a link in Ella's email series",
    ],
    "We never ask for your mobile money PIN. Please don't share it with anyone.",
  ]},
  {title: "How we use it", text: [
    "We use it to run your account, support you in programs and consultations, confirm payments, deliver orders, and send the emails and notifications you've agreed to. We don't sell your information.",
  ]},
  {title: "Who can see it", text: [
    "Ella and the people who help her run the app can see your profile, orders, payments, progress, consultations and messages.",
    "Journal entries are private. They are not shown to Ella in the app unless you choose to share one.",
    "Other members can see your name and what you post in the community and program chats.",
  ]},
  {title: "Services we use", text: [
    "Trusted companies store or send information for us so the app can work:",
    ["Neon, for the database and sign-in", "Vercel, for hosting the app", "Resend, for sending email", "Google, if you choose to sign in with Google"],
    "Some of them keep information outside Uganda. Our database is in the European Union.",
  ]},
  {title: "Cookies", text: [
    "We use cookies to keep you signed in, and storage on your device for things like your shopping bag. We don't use advertising cookies.",
  ]},
  {title: "Your choices", text: [
    "You can:",
    ["change your details and photo in your profile", "turn emails off in your profile, or use the unsubscribe link in the email series", "turn off notifications in your phone's settings", "ask for a copy of your information, or ask us to correct or delete it"],
    "We keep your information while you have an account. If you ask us to delete it, we may need to keep some records, such as payments, where the law requires it.",
  ]},
];
export default function Privacy() {
  return <LegalPage title="Privacy Policy" intro="What we keep about you, why we keep it, and the choices you have." sections={sections} other={{href: "/terms", label: "Read the Terms of Service"}} />;
}
