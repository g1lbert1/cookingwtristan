import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_DAILY_MESSAGE } from "../graphql/queries";
import { SET_DAILY_MESSAGE } from "../graphql/mutations";
import { getErrorMessage } from "../graphql/errors";
import { useMe } from "../hooks/useMe";
import GradientASCII from "../components/GradientASCII";
import Seo from "../components/Seo";
import { PauseIcon, PlayIcon } from "../components/Icons";
import { linkParts } from "../linkParts";
import { setWallPaused, useReducedMotion, useWallPaused } from "../wallMotion";

//The daily message page: a black hole drawn in characters, the site's one
//message underneath it, and (for an admin only) a box at the bottom to
//change that message. The server decides who is an admin; hiding the box is
//a courtesy, not the protection.
//
//The drawing never stops by itself, so it has a pause button in its corner
//(WCAG 2.2.2). It shares the home page photo wall's flag: pausing either
//one holds both. The drawing is already still for visitors who prefer
//reduced motion, so they get no button.
//
//This page loads on its own (see App.jsx) so the WebGL drawing code is only
//downloaded by visitors who come here.

//Whether this browser is drawing WebGL on the processor instead of a
//graphics card (graphics acceleration switched off, or no usable card). The
//black hole is cheap for a graphics card and heavy without one, so those
//visitors get a lighter version. Unknown counts as "has a card".
const drawsOnProcessor = () => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|basic render|llvmpipe|software/i.test(String(renderer));
  } catch {
    return false;
  }
};

//Full: with the glow, up to 60 drawings a second (a 120Hz screen gains
//nothing from more). Light: no glow pass and 30 a second. The glow is what
//costs the most without a graphics card; measured that way on a 896x522
//drawing, full quality managed about 37 frames a second with 50ms stalls,
//light holds 60 with none. The characters stay just as sharp.
const FULL = { maxFps: 60 };
const LIGHT = { maxFps: 30, glow: 0 };

//Mirrors DAILY_MESSAGE_MAX in the API's helpers.js.
const MAX_LENGTH = 500;

//The site purple at the faint edge of the glow, rising to near-white at the
//rim of the hole.
const HOLE_COLORS = ["#67009e", "#b45cf0", "#f4eaff"];
//Roboto Mono for the characters the hole is drawn in, the same face as the
//message under it. Loaded from Google Fonts in index.html.
const HOLE_FONT = '"Roboto Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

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
      <p className="mt-1 text-sm text-white/70">Only you see this box. Links you paste become clickable. Save it empty to remove the message.</p>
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

//The message as written, with any web address in it made a link. The address
//is shown without its https:// since the type here is large.
const MessageText = ({ text }) =>
  linkParts(text).map((part, index) =>
    part.href ? (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline decoration-white/50 underline-offset-4 hover:decoration-white"
      >
        {part.text.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    ) : (
      part.text
    )
  );

const DailyMessage = () => {
  const { data, loading, error } = useQuery(GET_DAILY_MESSAGE, { fetchPolicy: "cache-and-network" });
  const { isAdmin } = useMe();
  const [quality] = useState(() => (drawsOnProcessor() ? LIGHT : FULL));
  const paused = useWallPaused();
  const reducedMotion = useReducedMotion();
  const motionLabel = paused ? "Play animation" : "Pause animation";
  const message = data?.dailyMessage ?? null;
  //The first answer can take a while when the API has been idle.
  const waiting = loading && !data;

  return (
    <div className="flex flex-col items-center pb-10 text-center">
      <Seo title="Daily message" description={message?.text} />
      <h1 className="sr-only">Daily message</h1>

      {/* The drawing fills whatever box it is given, so the box sets the size. */}
      <div className="relative h-[min(58vh,34rem)] min-h-72 w-full max-w-4xl">
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setWallPaused(!paused)}
            className="btn btn-secondary absolute right-0 top-2 z-10 bg-black px-2.5"
            aria-label={motionLabel}
            title={motionLabel}
          >
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
        )}
        <GradientASCII shape="eclipse" colors={HOLE_COLORS} fontFamily={HOLE_FONT} paused={paused} {...quality} />
      </div>

      <section aria-live="polite" className="-mt-2 w-full max-w-2xl">
        {waiting ? (
          <p className="text-white/60">Fetching today&rsquo;s message…</p>
        ) : error && !data ? (
          <p role="alert" className="text-red-300">Couldn&rsquo;t load the message. Try again in a moment.</p>
        ) : message ? (
          <p className="whitespace-pre-line text-balance break-words font-mono text-2xl font-medium leading-snug text-white sm:text-3xl">
            <MessageText text={message.text} />
          </p>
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
