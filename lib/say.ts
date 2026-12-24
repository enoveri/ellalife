import {unstable_rethrow} from "next/navigation";

/** A problem worded for the person using the form. Anything else that goes wrong is logged and shown as a general message. */
export class Say extends Error {}

/** Runs a form action. Returns null when it worked, or the message to show beside the form, which keeps what was typed. */
export async function tell(work: () => Promise<unknown>): Promise<string | null> {
  try {
    await work();
    return null;
  } catch (e) {
    unstable_rethrow(e); // redirects and "not found" are not problems
    if (e instanceof Say) return e.message;
    console.error("Form action failed", e);
    return "Something went wrong and this wasn't saved. Please try again.";
  }
}
