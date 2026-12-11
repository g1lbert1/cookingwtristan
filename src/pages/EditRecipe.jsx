import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_RECIPE_BY_SLUG } from "../graphql/queries";
import { UPDATE_RECIPE } from "../graphql/mutations";
import { getErrorMessage, isNotFound } from "../graphql/errors";
import RecipeForm from "../components/RecipeForm";
import { recipeToForm } from "../components/recipeFormState";
import DeleteRecipeButton from "../components/DeleteRecipeButton";
import Seo from "../components/Seo";
import { useMe } from "../hooks/useMe";

export default function EditRecipe() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, loading, error } = useQuery(GET_RECIPE_BY_SLUG, { variables: { slug } });
  const { canManage, loading: meLoading } = useMe();

  const [updateRecipe] = useMutation(UPDATE_RECIPE, {
    //Changing the title changes the slug, and this page is addressed by slug.
    //Seed the cache for the new slug so the redirect below renders instantly
    //instead of unmounting the form behind a loading state.
    update(cache, { data: result }) {
      const updated = result?.updateRecipe;
      if (!updated) return;
      cache.writeQuery({
        query: GET_RECIPE_BY_SLUG,
        variables: { slug: updated.slug },
        data: { getRecipeBySlug: updated },
      });
    },
  });

  if (loading || meLoading) return <p role="status" className="text-white/60">Loading recipe...</p>;

  if (error) {
    return (
      <div role="alert">
        <h1 className="font-display text-4xl leading-none tracking-tight text-white">
          {isNotFound(error) ? "Recipe not found" : "Couldn't load recipe"}
        </h1>
        <p className="mt-3 text-white/70">{getErrorMessage(error)}</p>
        <Link to="/recipes" className="mt-4 inline-block text-sm font-medium text-white underline underline-offset-4 hover:text-white/80">
          Back to all recipes
        </Link>
      </div>
    );
  }

  const recipe = data.getRecipeBySlug;

  //The server enforces this too; checking here means the form never appears
  //for a recipe the viewer cannot save.
  if (!canManage(recipe)) {
    return (
      <div>
        <h1 className="font-display text-4xl leading-none tracking-tight text-white">Not your recipe</h1>
        <p className="mt-3 text-white/70">You can only edit recipes you posted.</p>
        <Link to={`/recipes/${recipe.slug}`} className="mt-4 inline-block text-sm font-medium text-white underline underline-offset-4 hover:text-white/80">
          View recipe
        </Link>
      </div>
    );
  }

  const handleSubmit = async (input) => {
    const { data: result } = await updateRecipe({ variables: { _id: recipe._id, input } });
    const updated = result.updateRecipe;
    if (updated.slug !== slug) {
      navigate(`/recipes/${updated.slug}/edit`, { replace: true });
    }
    return `Saved "${updated.title}".`;
  };

  return (
    <>
      <Seo title="Edit recipe" noindex />
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-4xl leading-none tracking-tight text-white sm:text-5xl">Edit recipe</h1>
        <Link to={`/recipes/${recipe.slug}`} className="text-sm font-medium text-white/80 underline underline-offset-4 hover:text-white">
          View recipe
        </Link>
      </div>

      {/* Keyed by _id so a slug change keeps the form state; a different
          recipe at this route starts fresh. */}
      <RecipeForm
        key={recipe._id}
        initialValues={recipeToForm(recipe)}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        submittingLabel="Saving..."
      />

      <section className="mt-12 max-w-2xl border-t border-white/15 pt-6">
        <h2 className="text-lg font-semibold text-white">Delete this recipe</h2>
        <p className="mb-3 mt-1 text-sm text-white/65">This cannot be undone.</p>
        <DeleteRecipeButton recipe={recipe} onDeleted={() => navigate("/recipes")} />
      </section>
    </>
  );
}
