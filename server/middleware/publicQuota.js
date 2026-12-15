"use strict";

const DAY = 86_400_000;

function createPublicQuota({ dailyLimit, concurrentLimit = 2, now = Date.now }) {
    if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 200) {
        throw new Error("PUBLIC_ANALYSES_PER_DAY must be an integer from 1 to 200.");
    }

    let day = -1;
    let attempts = 0;
    let running = 0;

    return (req, res, next) => {
        if (req.method !== "POST" || !/^\/(?:pdf\/?)?$/i.test(req.path)) return next();

        const time = now();
        const today = Math.floor(time / DAY);
        if (today !== day) {
            day = today;
            attempts = 0;
        }
        if (attempts >= dailyLimit) {
            res.set("Retry-After", String(Math.ceil(((today + 1) * DAY - time) / 1000)));
            return res.status(429).json({ success: false, message: "Today's public analysis limit is reached. Please try again tomorrow (UTC)." });
        }
        if (running >= concurrentLimit) {
            res.set("Retry-After", "15");
            return res.status(429).json({ success: false, message: "The analyzer is busy. Try again in about 15 seconds." });
        }

        attempts += 1;
        running += 1;
        let released = false;
        const release = () => {
            if (!released) {
                released = true;
                running -= 1;
            }
        };
        res.once("finish", release);
        res.once("close", release);
        return next();
    };
}
module.exports = { createPublicQuota };
