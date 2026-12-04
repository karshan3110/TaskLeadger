import { env } from "./config/env.js";
import { log } from "./config/logger.js";
import { createApp } from "./app.js";
const app = createApp();
app.listen(env.PORT, () => {
    log("info", `TaskLedger API listening on http://localhost:${env.PORT}`);
});
