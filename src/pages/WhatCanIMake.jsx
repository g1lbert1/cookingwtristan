import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@apollo/client/react";
import { ANALYZE_PANTRY_PHOTOS, MATCH_PANTRY } from "../graphql/mutations";
import { PANTRY_ENABLED } from "../graphql/queries";
import { getErrorMessage } from "../graphql/errors";
import GalleryUpload from "../components/GalleryUpload";
import { RecipeGrid } from "../components/RecipeCard";
import Seo from "../components/Seo";

//"What can I make?": photos of the kitchen -> the ingredients the model saw,
//which the cook corrects -> recipes grouped by how many ingredients are
//missing. Three steps on one page; the page starts empty and each step
//replaces the last. Nothing is stored: the photos are deleted by the server
//once read and the list lives only in this component.

const MAX_PHOTOS = 3;

//Step messages rotate while a model call is in flight, so a ten-second wait
//reads as progress rather than a hang.
const ANALYZING = ["Looking at your photos...", "Reading labels and jars...", "Listing what's there..."];
const MATCHING = ["Checking every recipe...", "Weighing substitutions...", "Sorting by what's missing..."];

const useRotating = (messages, active) => {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % messages.length), 2500);
    return () => clearInterval(t);
  }, [active, messages.length]);
  return messages[active ? i : 0];
};

const Busy = ({ message }) => (
  <div role="status" aria-live="polite" className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/80">
    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" aria-hidden="true" />
    {message}
  </div>
);

//Codes the server uses for "not your fault" outcomes, with calmer copy.
const friendlyError = (err) => {
  const code = err?.graphQLErrors?.[0]?.extensions?.code ?? err?.cause?.errors?.[0]?.extensions?.code;
  if (code === "FEATURE_DISABLED") return "Recipe suggestions aren't switched on for this site yet.";
  if (code === "RATE_LIMITED") return "You've checked your kitchen a lot this hour. Give it a little while and try again.";
  return getErrorMessage(err);
};

const CONFIDENCE_STYLE = {
  HIGH: "border-white/30 text-white",
  MEDIUM: "border-white/20 text-white/85",
  LOW: "border-dashed border-white/30 text-white/70",
};

const Chip = ({ item, onRemove }) => (
  <li className={`inline-flex items-center gap-1.5 rounded-full border bg-white/5 py-0.5 pl-3 pr-1 text-sm ${CONFIDENCE_STYLE[item.confidence] ?? CONFIDENCE_STYLE.HIGH}`}>
    <span>
      {item.name}
      {item.quantity && <span className="text-white/50"> · {item.quantity}</span>}
      {item.confidence === "LOW" && <span className="text-white/50"> · maybe</span>}
    </span>
    <button
      type="button"
      onClick={() => onRemove(item.name)}
      className="rounded-full p-1.5 text-white/60 hover:bg-white/15 hover:text-white"
      aria-label={`Remove ${item.name}`}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
        <path d="M6 6l8 8M14 6l-8 8" />
      </svg>
    </button>
  </li>
);

const SectionHeading = ({ children, count }) => (
  <h2 className="font-display mb-4 text-3xl leading-none tracking-tight text-white">
    {children}
    {count != null && <span className="ml-2 text-xl text-white/50">{count}</span>}
  </h2>
);

export default function WhatCanIMake() {
  const [photos, setPhotos] = useState([]);
  const [items, setItems] = useState(null); // [{ name, confidence, quantity }] once analysed
  const [notes, setNotes] = useState([]);
  const [draft, setDraft] = useState("");
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState(null);

  //Say up front when the server has no model key, instead of failing on
  //the first upload.
  const { data: enabledData } = useQuery(PANTRY_ENABLED);
  const unavailable = enabledData?.pantryEnabled === false;

  const [analyze, { loading: analyzing }] = useMutation(ANALYZE_PANTRY_PHOTOS);
  const [match, { loading: matching }] = useMutation(MATCH_PANTRY);
  const analyzingMsg = useRotating(ANALYZING, analyzing);
  const matchingMsg = useRotating(MATCHING, matching);

  const runAnalysis = async () => {
    setError(null);
    setMatches(null);
    try {
      const { data } = await analyze({ variables: { photoUrls: photos } });
      setItems(data.analyzePantryPhotos.ingredients);
      setNotes(data.analyzePantryPhotos.notes);
      //The server has deleted the photos; drop them here too.
      setPhotos([]);
    } catch (err) {
      setError(friendlyError(err));
    }
  };

  const runMatch = async () => {
    setError(null);
    try {
      const { data } = await match({ variables: { ingredients: items.map((i) => i.name) } });
      setMatches(data.matchPantry);
    } catch (err) {
      setError(friendlyError(err));
    }
  };

  const addDraft = (e) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    if (!items.some((i) => i.name.toLowerCase() === name.toLowerCase())) {
      setItems([...items, { name, confidence: "HIGH", quantity: null }]);
    }
    setDraft("");
  };
  const removeItem = (name) => setItems(items.filter((i) => i.name !== name));

  const startOver = () => {
    setPhotos([]);
    setItems(null);
    setNotes([]);
    setMatches(null);
    setError(null);
  };

  const busy = analyzing || matching;
  const total = matches ? matches.exact.length + matches.missingOne.length + matches.missingTwo.length : 0;

  return (
    <div className="max-w-5xl">
      <Seo title="What can I make?" noindex />
      <h1 className="font-display text-4xl leading-none tracking-tight text-white sm:text-5xl">What can I make?</h1>
      <p className="mt-3 max-w-2xl text-white/70">
        Snap your fridge, your pantry or whatever is on the counter. We read what's there and find the recipes you can cook with it.
      </p>

      {unavailable && (
        <div role="status" className="mt-6 max-w-2xl rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/80">
          Recipe suggestions aren't switched on for this site yet, so photos can't be checked right now.
        </div>
      )}

      {/* STEP 1: PHOTOS */}
      {items === null && (
        <section className="mt-8 max-w-2xl" aria-labelledby="step-photos">
          <h2 id="step-photos" className="text-sm font-semibold text-white/60">Step 1 of 3 · Your photos</h2>
          <div className="mt-3">
            <GalleryUpload
              value={photos}
              onChange={setPhotos}
              disabled={busy || unavailable}
              max={MAX_PHOTOS}
              purpose="PANTRY"
              noun="photo"
              addLabel="+ Add a photo"
              hint="A fridge, a pantry, a counter: one each works best."
            />
          </div>
          <p className="mt-3 text-xs text-white/50">Photos are deleted the moment they've been read. Nothing is kept.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={runAnalysis} disabled={busy || unavailable || photos.length === 0} className="btn btn-primary">
              {analyzing ? "Checking..." : "Check my kitchen"}
            </button>
            {analyzing && <Busy message={analyzingMsg} />}
          </div>
        </section>
      )}

      {/* STEP 2: WHAT WE SAW */}
      {items !== null && (
        <section className="mt-8 max-w-3xl" aria-labelledby="step-list">
          <h2 id="step-list" className="text-sm font-semibold text-white/60">
            {matches ? "Your ingredients" : "Step 2 of 3 · Here's what we saw"}
          </h2>
          {items.length === 0 ? (
            <p className="mt-3 text-white/70">We couldn't make out any ingredients. Add what you have below, or start over with clearer photos.</p>
          ) : (
            <p className="mt-3 text-sm text-white/60">Remove anything that's wrong and add what we missed. Dashed items are guesses.</p>
          )}
          <ul className="mt-3 flex flex-wrap gap-2">
            {items.map((item) => <Chip key={item.name} item={item} onRemove={removeItem} />)}
          </ul>
          {notes.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-white/60">
              {notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}
          <form onSubmit={addDraft} className="mt-4 flex max-w-md gap-2">
            <label htmlFor="pantry-add" className="sr-only">Add an ingredient</label>
            <input
              id="pantry-add"
              className="field"
              placeholder="Add something we missed, e.g. eggs"
              value={draft}
              maxLength={60}
              onChange={(e) => setDraft(e.target.value)}
              disabled={busy}
            />
            <button type="submit" className="btn btn-secondary btn-sm" disabled={busy || !draft.trim()}>Add</button>
          </form>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={runMatch} disabled={busy || items.length === 0} className="btn btn-primary">
              {matching ? "Finding..." : matches ? "Check again" : "Find recipes"}
            </button>
            <button type="button" onClick={startOver} disabled={busy} className="btn btn-secondary">
              Start over
            </button>
            {matching && <Busy message={matchingMsg} />}
          </div>
        </section>
      )}

      {error && (
        <div role="alert" className="alert-error mt-6 max-w-3xl">
          <p className="font-medium">That didn't work.</p>
          <p className="mt-1 text-sm text-red-200/80">{error}</p>
        </div>
      )}

      {/* STEP 3: RESULTS */}
      {matches && (
        <div className="mt-12 space-y-14" aria-live="polite">
          {total === 0 ? (
            <section className="max-w-3xl rounded-2xl border border-dashed border-white/25 p-8 text-center">
              <p className="text-white/80">Nothing on the site is within two ingredients of what you have.</p>
              <p className="mt-2 text-sm text-white/60">Add a few more things above and check again, or browse everything.</p>
              <Link to="/recipes" className="btn btn-primary mt-5">Browse all recipes</Link>
            </section>
          ) : (
            <>
              <section aria-labelledby="exact-heading">
                <SectionHeading count={matches.exact.length}><span id="exact-heading">You can make these now</span></SectionHeading>
                {matches.exact.length === 0 ? (
                  <p className="text-white/60">Nothing you can make without a trip to the shop, but you're close on a few.</p>
                ) : (
                  <RecipeGrid recipes={matches.exact} />
                )}
              </section>
              {matches.missingOne.length > 0 && (
                <section aria-labelledby="one-heading">
                  <SectionHeading count={matches.missingOne.length}><span id="one-heading">Off by 1 ingredient</span></SectionHeading>
                  <RecipeGrid
                    recipes={matches.missingOne.map((m) => m.recipe)}
                    footerFor={(recipe) => `Missing: ${matches.missingOne.find((m) => m.recipe._id === recipe._id)?.missing.join(", ")}`}
                  />
                </section>
              )}
              {matches.missingTwo.length > 0 && (
                <section aria-labelledby="two-heading">
                  <SectionHeading count={matches.missingTwo.length}><span id="two-heading">Off by 2 ingredients</span></SectionHeading>
                  <RecipeGrid
                    recipes={matches.missingTwo.map((m) => m.recipe)}
                    footerFor={(recipe) => `Missing: ${matches.missingTwo.find((m) => m.recipe._id === recipe._id)?.missing.join(", ")}`}
                  />
                </section>
              )}
            </>
          )}
          <p className="text-xs text-white/50">Salt, pepper, oil, water and sugar are assumed to be on hand.</p>
        </div>
      )}
    </div>
  );
}
