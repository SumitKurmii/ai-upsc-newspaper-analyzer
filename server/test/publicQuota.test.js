"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { createPublicQuota } = require("../middleware/publicQuota");

function attempt(middleware, method = "POST", path = "/pdf") {
    const res = Object.assign(new EventEmitter(), {
        headers: {},
        set(key, value) { this.headers[key] = value; },
        status(code) { this.code = code; return this; },
        json(payload) { this.payload = payload; },
    });
    middleware({ method, path }, res, () => { res.accepted = true; });
    return res;
}

test("limits both text and PDF attempts, ignores reads and unknown routes, resets at UTC midnight", () => {
    let now = 86_400_000 - 1000;
    const check = createPublicQuota({ dailyLimit: 2, now: () => now });
    assert.equal(attempt(check, "GET").accepted, true);
    assert.equal(attempt(check, "POST", "/other").accepted, true);
    const first = attempt(check, "POST", "/");
    assert.equal(first.accepted, true);
    first.emit("finish");
    assert.equal(attempt(check).accepted, true);
    const denied = attempt(check);
    assert.equal(denied.code, 429);
    assert.equal(denied.headers["Retry-After"], "1");
    now += 1000;
    assert.equal(attempt(check).accepted, true);
});

test("concurrency denial does not use an attempt and closing twice only frees one slot", () => {
    const check = createPublicQuota({ dailyLimit: 5, concurrentLimit: 1 });
    const first = attempt(check);
    assert.equal(first.accepted, true);
    assert.equal(attempt(check).code, 429);
    first.emit("finish");
    first.emit("close");
    const next = attempt(check);
    assert.equal(next.accepted, true);
    assert.equal(attempt(check).code, 429);
    next.emit("close");
    assert.equal(attempt(check).accepted, true);
});

test("invalid quotas fail closed", () => {
    for (const value of [0, NaN, 2.5, 201]) {
        assert.throws(() => createPublicQuota({ dailyLimit: value }));
    }
});
