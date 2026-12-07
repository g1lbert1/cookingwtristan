import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { GALLERY_IMAGES } from "../galleryImages";
import { imageSrc } from "../cloudinary";
import { useWallPaused } from "../wallMotion";

//Wall of small photos drifting over the landing page's black ground. Each
//column lists its photos twice and is animated by exactly half its height,
//so the loop is seamless. The space between photos is padding on each tile,
//not a flex gap, so half the column is exactly one set of photos. Odd
//columns drift up, even columns drift down. Keyframes live in index.css,
//which also stops the motion when the user prefers reduced motion.
//
//Every column shows PER_COLUMN photos, starting STRIDE further into the list
//than the column before it, so neighbours never line up on the same photo
//and one set is always taller than the viewport (a shorter set would leave a
//hole at the loop point). Phones show the first four columns; six would make
//the photos thumbnail-sized.
//
//Every photo is a link to its own page, set per photo in galleryImages.js
//(all the recipes page until their recipes are posted). With a mouse,
//resting on a photo eases the whole wall to a stop, the photo grows, and
//everything around it makes room: the photos above and below and the columns
//either side slide away (transforms in index.css, so the column's height and
//the loop never change), and anything on the page marked data-gallery-push
//(the home page doors) slides up, down, left or right out from over it. A
//speech bubble then pops out of the photo and types the dish's name (name in
//galleryImages.js); it comes up unhurried and leaves fast.
//The wall is decoration to assistive tech: it is aria-hidden and
//its links are out of the tab order, since the recipes page is reachable
//from the door in front of it.
//
//The pause button in the nav bar (src/wallMotion.js) stops the drift for
//good, with the same easing; hovering still grows a photo while paused.
//
//Photos render at most ~350px wide when grown, so 400px is plenty.

const COLUMNS = 6;
const PER_COLUMN = 10;
const STRIDE = 3;
//Seconds for the drift to ease most of the way to a stop or back to speed.
const EASE_TIME = 0.22;
//Clear space kept between a grown photo and a door it pushed, in px. Also
//absorbs the few px the wall still drifts while it eases to a stop.
const ROOM = 20;
//How far the dish-name bubble overlaps the grown photo's edge, in px. Matches
//the 0.875rem in the .gallery-bubble rules in index.css.
const BUBBLE_OVERLAP = 14;
//Clear space the bubble needs above it to be placed on top of its photo, px.
const HEADROOM = 16;
//How long after a photo is first hovered its placement is measured again, ms:
//by then the wall has stopped and the photos around it have slid away.
const SETTLE = 500;

//Where each door has to go so the grown photo is not under it. A door moves
//along whichever axis needs the shorter trip, away from the photo. Its
//wrapper never moves, so the wrapper's box is the door's resting place even
//mid-slide. A door standing in the path of a moving one moves with it, so
//the doors never slide over each other.
const makeRoom = (wall, link) => {
  const grow = parseFloat(getComputedStyle(wall).getPropertyValue("--gallery-grow")) || 1;
  const box = link.getBoundingClientRect();
  //Where the photo will settle, not where it is this instant: coming straight
  //from another photo, its column and tile are still sliding back from
  //making room for that one, so take those leftover offsets out.
  const slide = (el) => new DOMMatrix(getComputedStyle(el).transform);
  const cx = box.left + box.width / 2 - slide(link.closest(".gallery-col")).m41;
  const cy = box.top + box.height / 2 - slide(link.closest(".gallery-tile")).m42;
  const halfW = (link.offsetWidth * grow) / 2 + ROOM;
  const halfH = (link.offsetHeight * grow) / 2 + ROOM;
  const photo = { left: cx - halfW, right: cx + halfW, top: cy - halfH, bottom: cy + halfH };

  //The dish-name bubble sits on the photo's top edge and sticks out above
  //it. If that would run off the top of the wall, or under the nav bar, it
  //goes underneath instead. HEADROOM covers what the wall still drifts while
  //it eases to a stop. Either way the doors make room for it as well as for
  //the photo.
  const bubble = link.nextElementSibling;
  if (bubble) {
    const overhang = bubble.offsetHeight - BUBBLE_OVERLAP;
    const navBottom = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
    const ceiling = Math.max(0, navBottom, wall.getBoundingClientRect().top) + HEADROOM;
    const below = photo.top + ROOM - overhang < ceiling;
    bubble.toggleAttribute("data-below", below);
    if (below) photo.bottom += overhang;
    else photo.top -= overhang;
  }

  const doors = [...document.querySelectorAll("[data-gallery-push]")].map((el) => {
    const d = el.getBoundingClientRect();
    const door = { el, left: d.left, right: d.right, top: d.top, bottom: d.bottom, x: 0, y: 0 };
    const overlapX = Math.min(photo.right, d.right) - Math.max(photo.left, d.left);
    const overlapY = Math.min(photo.bottom, d.bottom) - Math.max(photo.top, d.top);
    if (overlapX <= 0 || overlapY <= 0) return door;
    const dx = cx < (d.left + d.right) / 2 ? photo.right - d.left : photo.left - d.right;
    const dy = cy < (d.top + d.bottom) / 2 ? photo.bottom - d.top : photo.top - d.bottom;
    if (Math.abs(dx) <= Math.abs(dy)) door.x = dx;
    else door.y = dy;
    return door;
  });

  doors.forEach((a) => {
    if (!a.x && !a.y) return;
    doors.forEach((b) => {
      if (b === a || b.x || b.y) return;
      const sameRow = b.top < a.bottom && b.bottom > a.top;
      const sameColumn = b.left < a.right && b.right > a.left;
      if (a.x && sameRow && Math.sign(b.left - a.left) === Math.sign(a.x)) b.pushX = a.x;
      if (a.y && sameColumn && Math.sign(b.top - a.top) === Math.sign(a.y)) b.pushY = a.y;
    });
  });

  doors.forEach((d) => {
    const x = Math.round(d.x || d.pushX || 0);
    const y = Math.round(d.y || d.pushY || 0);
    const card = d.el.firstElementChild;
    if (card) card.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : "";
  });
};

const clearRoom = () => {
  document.querySelectorAll("[data-gallery-push]").forEach((el) => {
    if (el.firstElementChild) el.firstElementChild.style.transform = "";
  });
};

const columns = Array.from({ length: COLUMNS }, (_, c) =>
  Array.from(
    { length: Math.min(PER_COLUMN, GALLERY_IMAGES.length) },
    (_, i) => GALLERY_IMAGES[(c * STRIDE + i) % GALLERY_IMAGES.length],
  ),
);

//Eases the drift's speed instead of freezing it: the columns keep their CSS
//animations (so the browser still runs them off the main thread) and this
//only steers their playback rate toward 0 while a photo is hovered or the
//visitor has paused the wall, and back to 1 otherwise. The loop runs for the fraction of a second a change takes
//and is otherwise idle.
const useEasedPause = (wallRef, paused) => {
  const pausedRef = useRef(paused);
  const setPausedRef = useRef(null);

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    let hovering = false;
    let held = pausedRef.current;
    let rate = held ? 0 : 1;
    let target = rate;
    let raf = 0;
    let last = 0;

    const apply = () => {
      wall.querySelectorAll(".gallery-track").forEach((track) => {
        track.getAnimations().forEach((animation) => {
          animation.playbackRate = rate;
        });
      });
    };
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      rate += (target - rate) * (1 - Math.exp(-dt / EASE_TIME));
      if (Math.abs(target - rate) < 0.01) rate = target;
      apply();
      raf = rate === target ? 0 : requestAnimationFrame(step);
    };
    const steer = (next) => {
      target = next;
      if (raf || rate === target) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const retarget = () => steer(hovering || held ? 0 : 1);
    //Arriving already paused: start still, with no drift to ease out of.
    if (held) apply();
    setPausedRef.current = (next) => {
      held = next;
      retarget();
    };

    //Follows the browser's own idea of which photo is hovered (the same
    //:hover that grows it in index.css) rather than keeping a separate tally
    //from pointer events, so the wall can never be left drifting with a
    //grown photo and its bubble riding off the top. It is asked whenever the
    //pointer crosses a photo's edge and whenever a photo starts to grow or
    //shrink, which also catches hover changes that arrive without a pointer
    //event. Devices with no hover never grow a photo, so they are left out.
    const canHover = window.matchMedia("(hover: hover)");
    let current = null;
    let settle = 0;
    const sync = () => {
      const link = canHover.matches ? wall.querySelector(".gallery-tile a:hover") : null;
      if (link === current) return;
      current = link;
      clearTimeout(settle);
      hovering = Boolean(link);
      retarget();
      if (!link) {
        clearRoom();
        return;
      }
      makeRoom(wall, link);
      //Measure once more when everything has come to rest, in case the first
      //reading (taken with the wall still moving) put the bubble where it
      //ends up cut off.
      settle = setTimeout(() => {
        if (current === link) makeRoom(wall, link);
      }, SETTLE);
    };
    const onRun = (event) => {
      if (event.propertyName === "transform" && event.target.tagName === "A") sync();
    };
    wall.addEventListener("pointerover", sync);
    wall.addEventListener("pointerout", sync);
    wall.addEventListener("transitionrun", onRun);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      setPausedRef.current = null;
      clearRoom();
      wall.removeEventListener("pointerover", sync);
      wall.removeEventListener("pointerout", sync);
      wall.removeEventListener("transitionrun", onRun);
    };
  }, [wallRef]);

  useEffect(() => {
    pausedRef.current = paused;
    setPausedRef.current?.(paused);
  }, [paused]);
};

//The speech bubble naming the dish. One span per character: index.css shows
//them one after another (each waits its turn through --i), which is the
//typing. The whole name is always in the bubble, so it has its full size
//from the start and only the ink arrives.
const Bubble = ({ name }) => (
  <span className="gallery-bubble">
    {[...name].map((char, i) => (
      <span key={i} style={{ "--i": i }}>{char}</span>
    ))}
  </span>
);

const GalleryBackground = () => {
  const wallRef = useRef(null);
  useEasedPause(wallRef, useWallPaused());

  return (
    <div ref={wallRef} className="gallery-wall absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="flex h-full w-full gap-3 px-3">
        {columns.map((images, c) => (
          <div key={c} className={`gallery-col min-w-0 flex-1 ${c >= 4 ? "hidden sm:block" : ""}`}>
            <div
              className={`gallery-track flex flex-col ${c % 2 === 0 ? "gallery-scroll-up" : "gallery-scroll-down"}`}
              style={{ animationDuration: `${70 + c * 10}s` }}
            >
              {[0, 1].map((copy) =>
                images.map(({ src, name, to }, i) => (
                  <div key={`${copy}-${i}`} className="gallery-tile relative pb-8">
                    <div className="relative mx-auto w-[81%]">
                      <Link
                        to={to}
                        tabIndex={-1}
                        draggable="false"
                        className="block overflow-hidden rounded-xl"
                      >
                        <img
                          src={imageSrc(src, { width: 400 })}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable="false"
                          className="aspect-[4/5] w-full object-cover"
                        />
                      </Link>
                      {name && <Bubble name={name} />}
                    </div>
                  </div>
                )),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
export default GalleryBackground;
