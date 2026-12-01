/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

function getFirebaseProjectId(): string {
  try {
    const cfgPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(cfgPath)) {
      const raw = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
      if (raw?.projectId && typeof raw.projectId === "string") {
        return raw.projectId.trim();
      }
    }
  } catch {
    // ignore
  }
  return (process.env.FIREBASE_PROJECT_ID || "").trim();
}

function base64UrlDecodeToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(padLen), "base64");
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${res.status})`);
  }

  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Math.min(86400, Math.max(60, parseInt(maxAgeMatch[1], 10))) : 3600;

  cachedCerts = certs;
  cachedCertsExpiresAt = now + maxAgeSeconds * 1000;
  return certs;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token (JWT, RS256)
 * against Google's official Secure Token public certificates.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.trim().split(".");
  if (parts.length !== 3) return null;

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  try {
    const header = JSON.parse(base64UrlDecodeToBuffer(parts[0]).toString("utf-8"));
    const payload = JSON.parse(base64UrlDecodeToBuffer(parts[1]).toString("utf-8"));

    if (header?.alg !== "RS256" || typeof header?.kid !== "string" || !header.kid) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload?.exp !== "number" || payload.exp <= nowSec - 30) {
      return null;
    }
    if (typeof payload?.iat !== "number" || payload.iat > nowSec + 300) {
      return null;
    }
    if (payload?.aud !== projectId) {
      return null;
    }
    if (payload?.iss !== `https://securetoken.google.com/${projectId}`) {
      return null;
    }
    if (typeof payload?.sub !== "string" || payload.sub.trim().length === 0 || payload.sub.length > 128) {
      return null;
    }

    let certs = await fetchGooglePublicCerts(false);
    let certPem = certs[header.kid];
    if (!certPem) {
      certs = await fetchGooglePublicCerts(true);
      certPem = certs[header.kid];
    }
    if (!certPem) return null;

    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();

    const signature = base64UrlDecodeToBuffer(parts[2]);
    const validSig = verifier.verify(certPem, signature);
    if (!validSig) return null;

    return {
      uid: payload.sub.trim(),
      email: typeof payload.email === "string" ? payload.email : undefined,
      emailVerified: Boolean(payload.email_verified),
      name: typeof payload.name === "string" ? payload.name.slice(0, 80) : undefined,
      picture:
        typeof payload.picture === "string" && payload.picture.startsWith("https://")
          ? payload.picture.slice(0, 400)
          : undefined,
    };
  } catch {
    return null;
  }
}

export async function authenticateBearerRequest(authHeader?: string): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || typeof authHeader !== "string") return null;
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.length > 8192) return null;
  return verifyFirebaseIdToken(token);
}
