//Photos for the landing page's scrolling background. They live in Cloudinary
//under cookingwtristan/gallery and are served resized by imageSrc() in
//src/cloudinary.js, so the site never ships the full-size originals.
//
//`name` is the dish, shown in the speech bubble when a visitor rests the
//mouse on the photo. null means no bubble (for a photo that is not a dish).
//
//Each photo has its own link: `to` is the page a click on it opens. They all
//start on the recipes page. Once a photo's recipe is posted on the live site,
//change its `to` to that recipe's address, which is /recipes/ followed by the
//recipe's slug (the end of the URL when you open the recipe), for example
//"/recipes/blueberry-focaccia".
//
//To add a photo: upload it to that folder in the Cloudinary media library and
//add a line here with its URL, the dish name and where it should link.
const GALLERY = "https://res.cloudinary.com/unkkf9qr/image/upload";

export const GALLERY_IMAGES = [
  { src: `${GALLERY}/v1789336960/cookingwtristan/gallery/antico.jpg`, name: "Mortadella Focaccia Sandwich", to: "/recipes" },
  { src: `${GALLERY}/v1789336960/cookingwtristan/gallery/blueberryfocaccia.jpg`, name: "Blueberry Focaccia", to: "/recipes" },
  { src: `${GALLERY}/v1789336961/cookingwtristan/gallery/carbonara.jpg`, name: "Carbonara", to: "/recipes" },
  { src: `${GALLERY}/v1789336962/cookingwtristan/gallery/chickencarbonara.jpg`, name: "Chicken Carbonara", to: "/recipes" },
  { src: `${GALLERY}/v1789336962/cookingwtristan/gallery/chilaquiles.jpg`, name: "Chilaquiles", to: "/recipes/chilaquiles" },
  { src: `${GALLERY}/v1789336963/cookingwtristan/gallery/classic.jpg`, name: "Creamy Chicken Rigatoni", to: "/recipes/creamy-tuscan-chicken-pasta" },
  { src: `${GALLERY}/v1789336963/cookingwtristan/gallery/creamy-garlic-chicken.jpg`, name: "Creamy Garlic Chicken", to: "/recipes" },
  { src: `${GALLERY}/v1789336964/cookingwtristan/gallery/cutlets.jpg`, name: "Chicken Cutlets", to: "/recipes" },
  { src: `${GALLERY}/v1789336964/cookingwtristan/gallery/garlicfocaccia.jpg`, name: "Garlic Focaccia", to: "/recipes" },
  { src: `${GALLERY}/v1789336965/cookingwtristan/gallery/gnocchimarinara.jpg`, name: "Gnocchi Marinara", to: "/recipes" },
  { src: `${GALLERY}/v1789336966/cookingwtristan/gallery/original.jpg`, name: "Sausage Rigatoni", to: "/recipes" },
  { src: `${GALLERY}/v1789336966/cookingwtristan/gallery/risotto.jpg`, name: "Risotto", to: "/recipes" },
  { src: `${GALLERY}/v1789336967/cookingwtristan/gallery/salmonbake.jpg`, name: "Salmon Bake", to: "/recipes" },
  { src: `${GALLERY}/v1789336967/cookingwtristan/gallery/shakshuka.jpg`, name: "Shakshuka", to: "/recipes/shakshuka" },
  { src: `${GALLERY}/v1789336968/cookingwtristan/gallery/slowscramble.jpg`, name: "Slow Scrambled Eggs", to: "/recipes" },
  { src: `${GALLERY}/v1789336969/cookingwtristan/gallery/sushibake1.jpg`, name: "Sushi Bake", to: "/recipes/salmon-sushi-bake" },
  { src: `${GALLERY}/v1789336970/cookingwtristan/gallery/sushibake2.jpg`, name: "Sushi Bake", to: "/recipes/salmon-sushi-bake" },
  { src: `${GALLERY}/v1789336974/cookingwtristan/gallery/sam3.jpg`, name: null, to: "/recipes" },
  { src: `${GALLERY}/v1789336975/cookingwtristan/gallery/tortillas.jpg`, name: "Tortillas", to: "/recipes" },
];
