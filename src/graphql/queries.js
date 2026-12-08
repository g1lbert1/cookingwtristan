import { gql } from "@apollo/client";

//Every field the forms and pages need. Shared with the mutations so the
//results write straight into the Apollo cache.
export const RECIPE_FIELDS = gql`
  fragment RecipeFields on Recipe {
    _id
    title
    slug
    prepTime
    content
    imageUrl
    ingredients {
      name
      amount
      unit
      notes
    }
    instructions
    story
    gallery
    layout
    accent
    likeCount
    likedByMe
    favoritedByMe
    commentCount
    createdAt
    author {
      _id
      username
      avatar
    }
  }
`;

export const COMMENT_FIELDS = gql`
  fragment CommentFields on Comment {
    _id
    body
    createdAt
    canDelete
    author {
      _id
      username
      avatar
    }
  }
`;

//What a card in any grid needs: the recipes page and the profile tabs.
export const RECIPE_CARD_FIELDS = gql`
  fragment RecipeCardFields on Recipe {
    _id
    title
    slug
    prepTime
    imageUrl
    likeCount
    likedByMe
    favoritedByMe
    commentCount
    author {
      _id
      username
    }
    ingredients {
      name
    }
  }
`;

export const GET_ME = gql`
  query GetMe {
    me {
      _id
      username
      email
      avatar
      role
    }
  }
`;

//Someone's public page: /u/:username. Null user means nobody has that name.
//cache-and-network so a profile seen earlier still picks up new posts.
export const GET_USER_PROFILE = gql`
  ${RECIPE_CARD_FIELDS}
  query GetUserProfile($username: String!) {
    user(username: $username) {
      _id
      username
      avatar
      recipeCount
      recipes {
        ...RecipeCardFields
      }
    }
  }
`;

//Whether "What can I make?" is switched on for this server.
export const PANTRY_ENABLED = gql`
  query PantryEnabled {
    pantryEnabled
  }
`;

//Live feedback while renaming. Always fetched from the network.
export const CHECK_USERNAME = gql`
  query CheckUsername($username: String!) {
    checkUsername(username: $username) {
      available
      message
    }
  }
`;

export const GET_RECIPES = gql`
  ${RECIPE_CARD_FIELDS}
  query GetRecipes {
    recipes {
      ...RecipeCardFields
    }
  }
`;

//The profile tabs. Fetched only on the profile page; the reaction buttons
//evict these fields from the cached User after a change so the tabs refetch.
export const GET_MY_RECIPES = gql`
  ${RECIPE_CARD_FIELDS}
  query GetMyRecipes {
    me {
      _id
      recipes {
        ...RecipeCardFields
      }
      likedRecipes {
        ...RecipeCardFields
      }
      favoriteRecipes {
        ...RecipeCardFields
      }
    }
  }
`;

//The thread, loaded by the Comments section below the recipe. It lands on
//the same cached Recipe object as GET_RECIPE_BY_SLUG, so adding or deleting
//a comment updates commentCount on the page and the cards together.
export const GET_RECIPE_COMMENTS = gql`
  ${COMMENT_FIELDS}
  query GetRecipeComments($slug: String!) {
    getRecipeBySlug(slug: $slug) {
      _id
      commentCount
      comments {
        ...CommentFields
      }
    }
  }
`;

export const GET_RECIPE_BY_SLUG = gql`
  ${RECIPE_FIELDS}
  query GetRecipeBySlug($slug: String!) {
    getRecipeBySlug(slug: $slug) {
      ...RecipeFields
    }
  }
`;

//The site's one daily message, for anyone. Null when none is set.
export const GET_DAILY_MESSAGE = gql`
  query GetDailyMessage {
    dailyMessage {
      text
      updatedAt
    }
  }
`;
