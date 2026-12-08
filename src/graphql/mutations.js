import { gql } from "@apollo/client";
import { COMMENT_FIELDS, RECIPE_CARD_FIELDS, RECIPE_FIELDS } from "./queries";
import { WHAT_CAN_I_MAKE_ENABLED } from "../features";

export const CREATE_RECIPE = gql`
  ${RECIPE_FIELDS}
  mutation CreateRecipe($input: RecipeInput!) {
    createRecipe(input: $input) {
      ...RecipeFields
    }
  }
`;

export const UPDATE_RECIPE = gql`
  ${RECIPE_FIELDS}
  mutation UpdateRecipe($_id: String!, $input: RecipeInput!) {
    updateRecipe(_id: $_id, input: $input) {
      ...RecipeFields
    }
  }
`;

//Each returns the recipe with fresh likeCount and viewer flags. Apollo keys
//Recipe objects by _id, so every card and page showing it updates in place.
const REACTION_RESULT = `
  _id
  likeCount
  likedByMe
  favoritedByMe
`;

export const LIKE_RECIPE = gql`
  mutation LikeRecipe($_id: String!) {
    likeRecipe(_id: $_id) { ${REACTION_RESULT} }
  }
`;

export const UNLIKE_RECIPE = gql`
  mutation UnlikeRecipe($_id: String!) {
    unlikeRecipe(_id: $_id) { ${REACTION_RESULT} }
  }
`;

export const FAVORITE_RECIPE = gql`
  mutation FavoriteRecipe($_id: String!) {
    favoriteRecipe(_id: $_id) { ${REACTION_RESULT} }
  }
`;

export const UNFAVORITE_RECIPE = gql`
  mutation UnfavoriteRecipe($_id: String!) {
    unfavoriteRecipe(_id: $_id) { ${REACTION_RESULT} }
  }
`;

export const ADD_COMMENT = gql`
  ${COMMENT_FIELDS}
  mutation AddComment($recipeId: String!, $body: String!) {
    addComment(recipeId: $recipeId, body: $body) {
      ...CommentFields
    }
  }
`;

export const DELETE_COMMENT = gql`
  mutation DeleteComment($_id: String!) {
    deleteComment(_id: $_id)
  }
`;

export const DELETE_RECIPE = gql`
  mutation DeleteRecipe($_id: String!) {
    deleteRecipe(_id: $_id)
  }
`;

//Returns the renamed User; Apollo merges it into the cached `me` by _id.
export const UPDATE_USERNAME = gql`
  mutation UpdateUsername($username: String!) {
    updateUsername(username: $username) {
      _id
      username
    }
  }
`;

//Any signed-in user. Everything the browser needs to upload one photo straight to
//Cloudinary; see hooks/useCloudinaryUpload.js. PANTRY uploads go to a folder
//that is wiped as soon as the photos have been read.
//
//The purpose argument arrived with "What can I make?". While that feature is
//switched off (src/features.js) the mutation is sent without it, which is a
//plain recipe upload and is understood by an API from before the feature.
export const CREATE_IMAGE_UPLOAD_SIGNATURE = WHAT_CAN_I_MAKE_ENABLED
  ? gql`
      mutation CreateImageUploadSignature($purpose: UploadPurpose) {
        createImageUploadSignature(purpose: $purpose) {
          cloudName
          apiKey
          fields {
            name
            value
          }
        }
      }
    `
  : gql`
      mutation CreateImageUploadSignature {
        createImageUploadSignature {
          cloudName
          apiKey
          fields {
            name
            value
          }
        }
      }
    `;

//"What can I make?", step one: pantry photo URLs -> what the model saw.
export const ANALYZE_PANTRY_PHOTOS = gql`
  mutation AnalyzePantryPhotos($photoUrls: [String!]!) {
    analyzePantryPhotos(photoUrls: $photoUrls) {
      ingredients {
        name
        confidence
        quantity
      }
      notes
    }
  }
`;

//Step two: the corrected ingredient list -> recipes grouped by how many
//ingredients are missing. Cards need the same fields as any grid.
export const MATCH_PANTRY = gql`
  ${RECIPE_CARD_FIELDS}
  mutation MatchPantry($ingredients: [String!]!) {
    matchPantry(ingredients: $ingredients) {
      exact {
        ...RecipeCardFields
      }
      missingOne {
        missing
        recipe {
          ...RecipeCardFields
        }
      }
      missingTwo {
        missing
        recipe {
          ...RecipeCardFields
        }
      }
    }
  }
`;

//Admins only (the server checks). An empty text removes the message and
//returns null.
export const SET_DAILY_MESSAGE = gql`
  mutation SetDailyMessage($text: String!) {
    setDailyMessage(text: $text) {
      text
      updatedAt
    }
  }
`;
