//Keyboard movement for a role="tablist": Left and Right move to the
//neighbouring tab (wrapping at the ends), Home and End to the first and
//last. Moving selects, the same as a click. Put it on the tablist's
//onKeyDown and give only the selected tab tabIndex 0, so Tab enters the
//list once and the arrows do the rest.
const STEP = { ArrowRight: 1, ArrowLeft: -1 };

export const onTabListKeyDown = (event) => {
  const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
  const at = tabs.indexOf(document.activeElement);
  let next;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = tabs.length - 1;
  else if (STEP[event.key] && at !== -1) next = (at + STEP[event.key] + tabs.length) % tabs.length;
  else return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
};
