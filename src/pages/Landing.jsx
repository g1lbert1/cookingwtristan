import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useApolloClient } from "@apollo/client/react";
import { GET_RECIPES } from "../graphql/queries";
import GalleryBackground from "../components/GalleryBackground";
import { useWallShown } from "../wallMotion";
import Seo from "../components/Seo";
import { ArrowRightIcon } from "../components/Icons";

//Landing page: a wall of small photos drifts over the black page, and the
//two doors into the site sit in the middle as white cards that turn plum on
//hover. This route sits outside the shared centered container so the wall
//runs full-bleed. Phone-sized screens get the doors on the plain black page,
//with no wall (useWallShown in src/wallMotion.js).

//The wrapper marks the door's resting place for the photo wall: when a
//hovered photo grows into it, GalleryBackground slides the card inside (not
//the wrapper) up, down, left or right to make room.
const Door = ({ to, title, blurb, cta }) => (
  <div data-gallery-push className="grid">
  <Link
    to={to}
    className="door group flex min-h-60 flex-col justify-end rounded-2xl bg-white p-6 text-black shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] hover:bg-plum hover:text-white sm:min-h-72 sm:p-8"
  >
    <h2 className="font-display text-5xl leading-none tracking-tight sm:text-6xl">{title}</h2>
    <p className="mt-3 max-w-xs text-black/70 transition-colors duration-150 group-hover:text-white/80">{blurb}</p>
    <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold">
      {cta}
      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </span>
  </Link>
  </div>
);

//Asks for the recipe list as soon as the home page is up. The API host spins
//down when idle and takes a while to wake; for a signed-in visitor the
//profile request absorbs that while they look at this page, but an
//anonymous visitor's first request used to be the recipes page itself.
//Fetching here means the server wakes (and the list lands in the Apollo
//cache) before they click through. Any failure is left for the recipes page
//to report properly; this is only a warm-up.
const useWarmRecipes = () => {
  const client = useApolloClient();
  useEffect(() => {
    client.query({ query: GET_RECIPES }).catch(() => {});
  }, [client]);
};

const Landing = () => {
  useWarmRecipes();
  const wallShown = useWallShown();
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12 sm:px-6 sm:py-16">
      <Seo image="/og-image.jpg" />
      {wallShown && <GalleryBackground />}

      <section className="relative z-10 w-full max-w-4xl" aria-labelledby="landing-heading">
        <h1 id="landing-heading" className="sr-only">Cooking with Tristan</h1>

        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <Door
            to="/recipes"
            title="Recipes"
            blurb="Check out my cool and awesome recipes."
            cta="Browse recipes"
          />
          <Door
            to="/about"
            title="About me"
            blurb="Learn more about me."
            cta="Read more"
          />
        </div>
      </section>
    </div>
  );
};
export default Landing;
