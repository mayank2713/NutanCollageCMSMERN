import assert from "node:assert/strict";
import test from "node:test";
import {
  formatStatisticValue,
  getPublicIconClass,
} from "./statisticPresentation.js";

test("formats populated statistic values without duplicating plus signs", () => {
  assert.equal(formatStatisticValue("75+"), "75+");
  assert.equal(formatStatisticValue("5 Lakh+"), "5 Lakh+");
  assert.equal(formatStatisticValue("52"), "52+");
  assert.equal(formatStatisticValue("0"), "0+");
});

test("does not render a plus sign for missing statistic values", () => {
  assert.equal(formatStatisticValue(""), "");
  assert.equal(formatStatisticValue("   "), "");
  assert.equal(formatStatisticValue(null), "");
  assert.equal(formatStatisticValue(undefined), "");
});

test("maps original Bootstrap module icons to the loaded Font Awesome set", () => {
  assert.equal(getPublicIconClass("bi bi-building"), "fa fa-building");
  assert.equal(
    getPublicIconClass("bi bi-mortarboard-fill"),
    "fa fa-graduation-cap"
  );
  assert.equal(
    getPublicIconClass("bi bi-geo-alt-fill"),
    "fa fa-map-marker"
  );
  assert.equal(
    getPublicIconClass("bi bi-award-fill"),
    "fa fa-trophy"
  );
  assert.equal(
    getPublicIconClass("bi bi-person-workspace"),
    "fa fa-users"
  );
  assert.equal(
    getPublicIconClass("bi bi-journal-bookmark-fill"),
    "fa fa-book"
  );
  assert.equal(getPublicIconClass("bi bi-person-check"), "fa fa-user");
  assert.equal(
    getPublicIconClass("bi bi-file-earmark-text"),
    "fa fa-file-text-o"
  );
  assert.equal(
    getPublicIconClass("bi bi-calendar3"),
    "fa fa-calendar"
  );
  assert.equal(
    getPublicIconClass("bi bi-pencil-square"),
    "fa fa-pencil-square-o"
  );
  assert.equal(getPublicIconClass("bi bi-person-plus"), "fa fa-user-plus");
});
