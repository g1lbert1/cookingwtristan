import { useEffect, useId, useRef, useState } from "react";
import { useMutation } from "@apollo/client/react";
import { DELETE_RECIPE } from "../graphql/mutations";
import { getErrorMessage } from "../graphql/errors";

//Two-step delete rendered inline, so no window.confirm() dialog. On success
//the recipe is evicted from the Apollo cache, which drops it from any list
//already on screen without a refetch.
//
//Keyboard focus follows the swap: opening the question lands on Cancel (the
//safe answer), and cancelling goes back to the Delete button, so focus is
//never dropped when one set of buttons replaces the other.
//
//Light tone sits on the white recipe cards; dark tone on the black edit page.
const toneClass = {
  light: { trigger: "text-red-700", text: "text-black/80", cancel: "btn-ink", error: "text-red-700" },
  dark: { trigger: "text-red-300", text: "text-white/80", cancel: "btn-secondary", error: "text-red-300" },
};

export default function DeleteRecipeButton({ recipe, onDeleted, tone = "dark" }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);
  const classes = toneClass[tone];
  const questionId = useId();
  const triggerRef = useRef(null);
  const cancelRef = useRef(null);
  const wasConfirming = useRef(false);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
    else if (wasConfirming.current) triggerRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  const [deleteRecipe, { loading }] = useMutation(DELETE_RECIPE, {
    update(cache) {
      cache.evict({ id: cache.identify({ __typename: "Recipe", _id: recipe._id }) });
      cache.gc();
    },
  });

  const confirm = async () => {
    setError(null);
    try {
      await deleteRecipe({ variables: { _id: recipe._id } });
      onDeleted?.();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (!confirming) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setConfirming(true)}
        className={`min-h-6 text-sm font-medium hover:underline ${classes.trigger}`}
      >
        Delete
      </button>
    );
  }

  return (
    <span role="group" aria-labelledby={questionId} className="flex flex-wrap items-center gap-2 text-sm">
      <span id={questionId} className={classes.text}>Delete "{recipe.title}"?</span>
      <button type="button" onClick={confirm} disabled={loading} className="btn btn-danger btn-sm">
        {loading ? "Deleting..." : "Yes, delete"}
      </button>
      <button
        ref={cancelRef}
        type="button"
        onClick={() => setConfirming(false)}
        disabled={loading}
        className={`btn btn-sm ${classes.cancel}`}
      >
        Cancel
      </button>
      {error && <span role="alert" className={classes.error}>{error}</span>}
    </span>
  );
}
