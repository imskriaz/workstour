// The company's page: the way to the app while it is open, and how to reach
// the company where the site has been told.
import { watchPark } from "./park.js";

const told = (name) =>
    document.querySelector(`meta[name="contact-${name}"]`).content,
  reach = (name, scheme) => {
    const link = document.querySelector("#contact-" + name),
      text = told(name);
    link.textContent = text;
    link.href = scheme + text.replace(/\s+/g, "");
    link.hidden = !text;
    return Boolean(text);
  },
  reached = [reach("email", "mailto:"), reach("phone", "tel:")];
for (const part of document.querySelectorAll("[data-contact]"))
  part.hidden = !reached.includes(true);

watchPark(() => {});
