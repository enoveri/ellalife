"use client";
import { useActionState } from "react";
import { CalendarSync, RefreshCw } from "lucide-react";
import { googleAction } from "@/app/studio/calendar/google-actions";
export function GoogleConnection({
  connected,
  owner,
  failed,
  synced,
}: {
  connected: boolean;
  owner: boolean;
  failed: boolean;
  synced: string;
}) {
  const [message, submit, pending] = useActionState(googleAction, "");
  return (
    <div className="ui-card p-4 space-y-3">
      <h2 className="flex items-center gap-2 font-display text-xl">
        <CalendarSync size={21} /> Google Calendar
      </h2>
      {connected ? (
        <>
          <p className="text-sm">
            Busy times imported through the next 365 days · Last sync {synced}{" "}
            EAT
          </p>
          {failed && (
            <p role="alert">
              Sync failed. Bookings are paused until the calendar refreshes or
              is disconnected.
            </p>
          )}
          <p className="text-sm">
            Only published availability can be booked. Google blocks overlapping
            times.{" "}
            {owner
              ? "Select an event to allow bookings for that occurrence."
              : "Only the connected admin can change Google exceptions."}{" "}
            Existing appointments stay on your schedule.
          </p>
          {owner && (
            <form
              action={submit}
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                if (
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) === "disconnect" &&
                  !confirm(
                    "Disconnect Google Calendar? Published slots previously blocked by Google will become bookable.",
                  )
                )
                  e.preventDefault();
              }}
            >
              <button
                name="action"
                value="refresh"
                className="ui-chip"
                disabled={pending}
              >
                <RefreshCw size={15} />
                Sync now
              </button>
              <button
                name="action"
                value="disconnect"
                className="ui-link"
                disabled={pending}
              >
                Disconnect
              </button>
            </form>
          )}
        </>
      ) : (
        <details>
          <summary className="cursor-pointer font-semibold">
            Connect Stella’s Google Calendar
          </summary>
          <form className="mt-3 space-y-3 text-sm" action={submit}>
            <p>
              In{" "}
              <a
                className="ui-link"
                href="https://calendar.google.com/calendar/u/0/r/settings"
                target="_blank"
                rel="noreferrer"
              >
                Google Calendar settings
              </a>
              , select your calendar, open <strong>Integrate calendar</strong>{" "}
              and copy <strong>Secret address in iCal format</strong>.
            </p>
            <p>
              Paste it only here. This gives Ella read-only access to the feed.
              Ella encrypts the address and saves busy times without titles,
              meeting links or attendees. Studio admins can see the times.
            </p>
            <input type="hidden" name="action" value="connect" />
            <label className="block">
              Secret iCal address
              <input
                className="ui-input"
                type="password"
                name="address"
                autoComplete="off"
                required
                maxLength={2048}
                placeholder="https://calendar.google.com/calendar/ical/…"
              />
            </label>
            <button className="ui-btn" disabled={pending}>
              {pending ? "Checking calendar…" : "Connect calendar"}
            </button>
          </form>
        </details>
      )}
      <p role="status" className="text-sm">
        {message}
      </p>
    </div>
  );
}
export function EventOverride({
  event,
  ignored,
}: {
  event: string;
  ignored: boolean;
}) {
  const [msg, submit, pending] = useActionState(googleAction, "");
  return (
    <form
      action={submit}
      onSubmit={(e) => {
        if (
          !ignored &&
          !confirm(
            "Ignore this Google event in Ella? Overlapping published times may immediately become bookable.",
          )
        )
          e.preventDefault();
      }}
    >
      <input type="hidden" name="event" value={event} />
      <input
        type="hidden"
        name="action"
        value={ignored ? "restore" : "allow"}
      />
      <button disabled={pending} className="ui-link">
        {pending ? "Saving…" : ignored ? "Restore block" : "Allow bookings"}
      </button>
      <small role="status">{msg}</small>
    </form>
  );
}
