import express from "express";
import { initDb } from "./db";
import routes from "./routes";

const app = express();
app.use(express.json());
app.use(routes); 

(async () => {
  await initDb();
  app.listen(process.env.APP_PORT || 3000, () => {
    console.log(`File service running on http://localhost:${process.env.APP_PORT || 3000}`);
  });
})();
