import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_DAILY_MESSAGE } from "../graphql/queries";
import { SET_DAILY_MESSAGE } from "../graphql/mutations";
import { getErrorMessage } from "../graphql/errors";
import { useMe } from "../hooks/useMe";
import GradientASCII from "../components/GradientASCII";
import Seo from "../components/Seo";

//The daily message page: a black hole drawn in characters, the site's one
//message underneath it, and (for an admin only) a box at the bottom to
//change that message. The server decides who is an admin; hiding the box is
//a courtesy, not the protection.
//
//This page loads on its own (see App.jsx) so the WebGL drawing code is only
//downloaded by visitors who come here.

//Mirrors DAILY_MESSAGE_MAX in the API's helpers.js.
const MAX_LENGTH = 500;

//The site purple at the faint edge of the glow, rising to near-white at the
//rim of the hole.
const HOLE_COLORS = ["#67009e", "#b45cf0", "#f4eaff"];

const formatDate = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
};

//Admin only. Starts from the current message; saving an empty box removes it.
const MessageEditor = ({ current }) => {
  const [text, setText] = useState(current?.text ?? "");
  const [status, setStatus] = useState(null);
  const [save, { loading }] = useMutation(SET_DAILY_MESSAGE, {
    update: (cache, { data }) => {
      cache.writeQuery({ query: GET_DAILY_MESSAGE, data: { dailyMessage: data.setDailyMessage } });
    },
  });

  const trimmed = text.trim();
  const unchanged = trimmed === (current?.text ?? "");

  const onSubmit = async (event) => {
    event.preventDefault();
    setStatus(null);
    try {
      const { data } = await save({ variables: { text } });
      setText(data.setDailyMessage?.text ?? "");
      setStatus({ kind: "ok", message: data.setDailyMessage ? "Saved. Everyone sees it now." : "Message removed." });
    } catch (err) {
      setStatus({ kind: "error", message: getErrorMessage(err) });
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      aria-labelledby="daily-editor"
      className="mt-16 w-full max-w-2xl rounded-2xl border border-white/15 bg-white/5 p-5 text-left"
    >
      <h2 id="daily-editor" className="font-display text-2xl text-white">Change the message</h2>
      <p className="mt-1 text-sm text-white/70">Only you see this box. Save it empty to remove the message.</p>
      <label htmlFor="daily-text" className="sr-only">Daily message</label>
      <textarea
        id="daily-text"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setStatus(null);
        }}
        rows={4}
        maxLength={MAX_LENGTH}
        placeholder="Today's message"
        className="field mt-4 w-full resize-y"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm tabular-nums text-white/60">
          {text.length} / {MAX_LENGTH}
        </span>
        <button type="submit" disabled={loading || unchanged} className="btn btn-solid">
          {loading ? "Saving…" : trimmed ? "Save message" : "Remove message"}
        </button>
      </div>
      {status && (
        <p
          role={status.kind === "error" ? "alert" : "status"}
          className={`mt-3 text-sm ${status.kind === "error" ? "text-red-300" : "text-white/80"}`}
        >
          {status.message}
        </p>
      )}
    </form>
  );
};

const DailyMessage = () => {
  const { data, loading, error } = useQuery(GET_DAILY_MESSAGE, { fetchPolicy: "cache-and-network" });
  const { isAdmin } = useMe();
  const message = data?.dailyMessage ?? null;
  const date = message ? formatDate(message.updatedAt) : null;
  //The first answer can take a while when the API has been idle.
  const waiting = loading && !data;

  return (
    <div className="flex flex-col items-center pb-10 text-center">
      <Seo title="Daily message" description={message?.text} />
      <h1 className="sr-only">Daily message</h1>

      {/* The drawing fills whatever box it is given, so the box sets the size. */}
      <div className="h-[min(58vh,34rem)] min-h-72 w-full">
        <GradientASCII shape="eclipse" colors={HOLE_COLORS} />
      </div>

      <section aria-live="polite" className="-mt-2 w-full max-w-2xl">
        {waiting ? (
          <p className="text-white/60">Fetching today&rsquo;s message…</p>
        ) : error && !data ? (
          <p role="alert" className="text-red-300">Couldn&rsquo;t load the message. Try again in a moment.</p>
        ) : message ? (
          <>
            <p className="font-display whitespace-pre-line text-balance break-words text-3xl leading-tight tracking-tight text-white sm:text-4xl">
              {message.text}
            </p>
            {date && <p className="mt-4 text-sm text-white/60">{date}</p>}
          </>
        ) : (
          <p className="text-white/60">No message yet. Check back soon.</p>
        )}
      </section>

      {/* Waits for the server's answer so the box starts from the real message. */}
      {isAdmin && data && !loading && <MessageEditor current={message} />}
    </div>
  );
};
export default DailyMessage;
