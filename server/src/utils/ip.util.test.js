import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRemoteAddress } from "./ip.util.js";
import Menu from "../modules/menu/menu.model.js";
import MenuLog from "../modules/menu/menuLog.model.js";

test("normalizeRemoteAddress converts IPv4-mapped IPv6 and preserves IPv4/IPv6", () => {
  assert.equal(normalizeRemoteAddress("::ffff:127.0.0.1"), "127.0.0.1");
  assert.equal(normalizeRemoteAddress("::ffff:192.168.1.10"), "192.168.1.10");
  assert.equal(normalizeRemoteAddress("203.0.113.5"), "203.0.113.5");
  assert.equal(normalizeRemoteAddress("2001:db8::1"), "2001:db8::1");
  assert.equal(normalizeRemoteAddress("::1"), "::1");
  assert.equal(normalizeRemoteAddress(null), null);
  assert.equal(normalizeRemoteAddress(""), null);
  assert.equal(normalizeRemoteAddress("not-an-ip"), null);
});

test("Menu and MenuLog schemas accept normalized IPv4 and native IPv6 addresses", () => {
  const menu = new Menu({
    id: 9999,
    menu_name: "Test Menu",
    menu_url: "test/menu",
    icon_class: "fa-circle",
    remote_address: normalizeRemoteAddress("::ffff:127.0.0.1"),
  });
  assert.equal(menu.validateSync(), undefined);

  const menuIpv6 = new Menu({
    id: 9998,
    menu_name: "Test Menu IPv6",
    menu_url: "test/menu-v6",
    icon_class: "fa-circle",
    remote_address: normalizeRemoteAddress("2001:0db8:85a3:0000:0000:8a2e:0370:7334"),
  });
  assert.equal(menuIpv6.validateSync(), undefined);

  const log = new MenuLog({
    id: 9999,
    log_id: 1,
    menu_name: "Test Menu",
    log_created_date: new Date(),
    remote_address: normalizeRemoteAddress("::ffff:127.0.0.1"),
  });
  assert.equal(log.validateSync(), undefined);
});
