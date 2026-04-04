// Cryptographic utilities for Pratyaksha-Net

export async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return "0x" + hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function generateDID(clientId: string, lawyerId: string): Promise<string> {
  return sha256(`${clientId}:${lawyerId}`);
}

export function generateMerkleHash(data: string, parentHash: string | null): Promise<string> {
  return sha256(`${parentHash || "GENESIS"}:${data}:${Date.now()}`);
}

export function shortHash(hash: string): string {
  if (!hash) return "N/A";
  return hash.length > 14 ? `${hash.substring(0, 8)}...${hash.substring(hash.length - 4)}` : hash;
}
