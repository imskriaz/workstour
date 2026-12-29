export function offerCampusGuide(guide, contact, actions, entry) {
  if (!guide || !contact?.guide) {
    actions.hidden = true;
    return;
  }
  guide.setCampus({
    slug: contact.campus,
    name: contact.name.replace(/^Campus liaison officer Â· /, ""),
  });
  const offer = guide.offer();
  actions.hidden = !offer?.changed;
  if (offer?.blocked && offer.event === "guide:purchase-needed")
    entry(
      "Guide",
      "Campus Guide is an optional add-on. Buy it from the pass page to ask this liaison office for an escort.",
    );
}
