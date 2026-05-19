import fs from "node:fs";
import path from "node:path";
import { GoogleAuth } from "google-auth-library";

const root = path.resolve(import.meta.dirname, "..");
const saPath = path.join(root, "firebase-service-account.json");
const sa = JSON.parse(fs.readFileSync(saPath, "utf8"));
const projectId = sa.project_id;

const auth = new GoogleAuth({
  keyFile: saPath,
  scopes: ["https://www.googleapis.com/auth/datastore", "https://www.googleapis.com/auth/cloud-platform"]
});

const client = await auth.getClient();
const token = await client.getAccessToken();

const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases`;
const res = await fetch(url, {
  headers: { Authorization: `Bearer ${token.token}` }
});

console.log("HTTP", res.status, res.statusText);
const body = await res.text();
console.log(body.slice(0, 2000));
