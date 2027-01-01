import { drawOutdoor } from "./outdoor-forms.js";
export { CART_COLOURS } from "./outdoor-cart.js";
export function cartModel(car, wheels = []) {
  return drawOutdoor(car, "cart", { wheels });
}
