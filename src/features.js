//Switches for parts of the site that are built but hidden for now. Nothing
//behind a switch has been deleted: flip it to true and the feature is back,
//with its data intact (the API still stores and serves it).

//The Favorite button on recipe cards and the recipe page, and the Favorites
//tab on the profile page. Favorites already saved stay in the database.
export const FAVORITES_ENABLED = false;

//The Profile button in the nav bar. While off, the bar shows Log in / Log
//out instead; the profile page itself still works at /profile.
export const PROFILE_NAV_ENABLED = false;
