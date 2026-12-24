import {listed} from "@/lib/seo";
import {LegalPage, type Section} from "@/components/legal-page";
export const metadata = listed("/terms", "Terms of Service", "The terms for using Ella Life.");

const sections: Section[] = [
  {title: "About these terms", text: [
    "These terms cover the Ella Life website and app at ellalife.org. When you create an account, you agree to them and to our Privacy Policy.",
  ]},
  {title: "Your account", text: [
    "Please give correct details and keep them up to date, so Ella can support you and deliver your orders. Keep your password private and don't share your account.",
    "You can ask us to close your account at any time.",
  ]},
  {title: "Emails from Ella", text: [
    "When you create an account, Ella emails you her welcome series and occasional updates about programs and the community.",
    "Every email in the series has an unsubscribe link. You can also turn emails off in your profile. We may still write to you about something you asked for, such as an order, a payment or a consultation.",
  ]},
  {title: "What coaching is, and isn't", text: [
    "Ella's programs, consultations, journaling prompts and other content are for personal growth. They are not medical, mental health, legal or financial advice, and they don't replace a qualified professional.",
    "Your results depend on you and your circumstances, so we can't promise a particular outcome. If you feel unsafe or in crisis, please contact your local emergency services or a health professional straight away.",
  ]},
  {title: "Programs and consultations", text: [
    "Your access to a program is for you personally. Please don't copy, share or sell the lessons, workbooks or other materials.",
    "If you can't make a consultation, let Ella know in the app as early as you can so another time can be arranged.",
  ]},
  {title: "Payments and orders", text: [
    "Prices are in Uganda shillings. For mobile money, send the payment to the number shown in the app and enter the number and name you paid with. Your access or order is confirmed once Ella has checked the payment.",
    "Shop products can also be paid for in cash on delivery. We need a delivery location for every order, and any delivery fee is added to your order total.",
    "If there is a problem with a payment or an order, contact us and we will work with you to put it right. Nothing in these terms takes away rights you have by law.",
  ]},
  {title: "Community and chats", text: [
    "Be kind and respectful. Please don't:",
    ["harass, threaten or insult anyone", "share someone else's private information", "post anything unlawful, misleading or sexual", "advertise or send spam"],
    "Ella can remove messages or close an account that breaks these rules.",
  ]},
  {title: "What you share", text: [
    "Your words stay yours. If you send a story for the website, you allow Ella to show it there with the name you gave. You can ask for it to be taken down at any time.",
  ]},
  {title: "The service", text: [
    "We work to keep Ella running well, but it may sometimes be unavailable or change. We'll tell members about important changes to these terms in the app or by email.",
  ]},
];
export default function Terms() {
  return <LegalPage title="Terms of Service" intro="The simple rules for using Ella, written in plain language." sections={sections} other={{href: "/privacy", label: "Read the Privacy Policy"}} />;
}
