const PUBLIC_ICON_CLASSES = {
  "bi bi-award": "fa fa-trophy",
  "bi bi-award-fill": "fa fa-trophy",
  "bi bi-book": "fa fa-book",
  "bi bi-building": "fa fa-building",
  "bi bi-calendar-event": "fa fa-calendar",
  "bi bi-calendar3": "fa fa-calendar",
  "bi bi-cloud-arrow-down-fill": "fa fa-download",
  "bi bi-file-earmark-text": "fa fa-file-text-o",
  "bi bi-headset": "fa fa-headphones",
  "bi bi-geo-alt-fill": "fa fa-map-marker",
  "bi bi-journal-bookmark-fill": "fa fa-book",
  "bi bi-journal-text": "fa fa-book",
  "bi bi-laptop-fill": "fa fa-laptop",
  "bi bi-mortarboard": "fa fa-graduation-cap",
  "bi bi-mortarboard-fill": "fa fa-graduation-cap",
  "bi bi-patch-check-fill": "fa fa-check-circle",
  "bi bi-pencil-square": "fa fa-pencil-square-o",
  "bi bi-people": "fa fa-users",
  "bi bi-people-fill": "fa fa-users",
  "bi bi-person-check": "fa fa-user",
  "bi bi-person-plus": "fa fa-user-plus",
  "bi bi-globe-central-south-asia": "fa fa-globe",
  "bi bi-person-workspace": "fa fa-users",
};

export function formatStatisticValue(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  return text.endsWith("+") ? text : `${text}+`;
}

export function getPublicIconClass(value) {
  const iconClass = String(value ?? "").trim();
  return PUBLIC_ICON_CLASSES[iconClass] || iconClass;
}
