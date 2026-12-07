//Switches for parts of the site that are built but hidden for now. Nothing
//behind a switch has been deleted: flip it to true and the feature is back,
//with its data intact (the API still stores and serves it).

//The Favorite button on recipe cards and the recipe page, and the Favorites
//tab on the profile page. Favorites already saved stay in the database.
export const FAVORITES_ENABLED = false;

//The signed-in visitor's own profile page (/profile) and the Profile button
//in the nav bar. While off, the bar shows Log in / Log out instead, /profile
//sends visitors to the home page and nothing links to it. Posting, editing,
//liking and commenting do not depend on it; public pages at /u/<username>
//are separate and stay on.
export const PROFILE_ENABLED = false;

//"What can I make?": the nav button and the /what-can-i-make page. While
//off, the address sends visitors to the home page, and photo uploads ask the
//API for a signature the way they did before the feature existed, so the
//site works against an API that does not have the feature yet. Turn it on
//only once the API with the pantry mutations is deployed.
export const WHAT_CAN_I_MAKE_ENABLED = false;
