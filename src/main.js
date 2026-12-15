import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import { initAnimations } from "./animations.js";

/* Grab the mobile menu and its toggle button. */
const mobileMenu = document.querySelector("#mobile-menu");
const menuToggle = mobileMenu?.querySelector("summary");

/* Keep the announced menu state in sync with the open or closed panel. */
function syncMenuState() {
  if (!menuToggle) return;
  menuToggle.setAttribute("aria-expanded", String(mobileMenu.open));
}

/* Close the mobile menu when a visitor follows one of its navigation links. */
function closeMenuOnSelection(event) {
  if (event.target.closest("a")) mobileMenu.open = false;
}

/* Let Escape dismiss the mobile menu and return focus to its toggle. */
function closeMenuOnEscape(event) {
  if (event.key !== "Escape" || !mobileMenu?.open) return;
  mobileMenu.open = false;
  menuToggle?.focus();
}

/* Dismiss the menu when a visitor clicks elsewhere on the page. */
function closeMenuOnOutsideClick(event) {
  if (mobileMenu?.open && !mobileMenu.contains(event.target)) {
    mobileMenu.open = false;
  }
}

/* Wire up mobile menu events if the menu exists. */
if (mobileMenu) {
  mobileMenu.addEventListener("click", closeMenuOnSelection);
  mobileMenu.addEventListener("toggle", syncMenuState);
}

document.addEventListener("keydown", closeMenuOnEscape);
document.addEventListener("click", closeMenuOnOutsideClick);

initAnimations();
