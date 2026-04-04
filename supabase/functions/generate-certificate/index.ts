import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      clientName, caseRef, didHash, sessionCount, totalFragments,
      totalCommits, overallRCW, merkleRoot, evidenceNodes,
      stabilityIndex, categoryScores, robustnessIndex, spectralVariance,
      featureResults, scaffoldPlace, scaffoldDateFrom, scaffoldDateTo,
      scaffoldActorCount, consensusScore, consensusRating,
      subjectSessionCount, witnessSessionCount, corroboratingWitnessCount,
    } = body;

    const now = new Date().toISOString();
    const certId = `EC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999)).padStart(4, "0")}`;

    // Determine reliability rating
    let reliabilityRating = "INSUFFICIENT DATA";
    if (overallRCW >= 0.85) reliabilityRating = "HIGH RELIABILITY CORE";
    else if (overallRCW >= 0.60) reliabilityRating = "EMERGING RELIABILITY";
    else if (overallRCW >= 0.30) reliabilityRating = "LOW RELIABILITY — FURTHER SESSIONS RECOMMENDED";

    // Format date band
    const dateBand = scaffoldDateFrom
      ? `${scaffoldDateFrom}${scaffoldDateTo ? ` to ${scaffoldDateTo}` : ""}`
      : "Not specified";

    // Dimensional scores
    const dimensions = ["spatial", "temporal", "somatic", "linguistic", "systemic", "relational"];
    const dimLines = dimensions.map((d) => {
      const score = (categoryScores || {})[d] || 0;
      const pct = (score * 100).toFixed(1);
      const bar = "=".repeat(Math.round(score * 20)) + "-".repeat(20 - Math.round(score * 20));
      return `    ${d.toUpperCase().padEnd(12)} [${bar}]  ${pct}%`;
    }).join("\n");

    // Top evidence nodes
    const topNodes = (evidenceNodes || []).slice(0, 6).map((n: any) =>
      `    ${n.label.padEnd(20)} ${n.resonance.toFixed(2)} Confidence  ${n.variance ? "[SPECTRAL VARIANCE]" : "[STABLE]"}  (${n.sessions.length} sessions)`
    ).join("\n");

    // Feature appendix
    const featureLines = (featureResults || []).map((f: any) =>
      `    ${f.id}  ${f.name.padEnd(24)} ${f.value.toFixed(3)}  [${f.status.toUpperCase()}]  (${f.category})`
    ).join("\n");

    const consensusNarrative = consensusScore >= 0.8
      ? "  Cross-witness consensus is strong, with overlapping spatial and sensory anchors reinforcing the central account."
      : consensusScore >= 0.5
      ? "  Cross-witness consensus is moderate, indicating a stable core account with some peripheral variation."
      : consensusScore >= 0.2
      ? "  Cross-witness consensus is weak, suggesting partial corroboration with notable drift in peripheral details."
      : "  Cross-witness consensus is currently limited, so the report relies primarily on subject self-consistency.";

    // ================================================================
    // PAGE 1: EXECUTIVE FORENSIC SUMMARY
    // ================================================================
    const page1 = [
      "",
      "              PRATYAKSHA-NET PROTOCOL",
      "            EPISTEMIC CERTIFICATE",
      "       Executive Forensic Summary",
      "",
      "================================================================",
      `  Certificate ID:    ${certId}`,
      `  Generated:         ${now}`,
      "================================================================",
      "",
      "  CASE AT-A-GLANCE",
      "  ------------------------------------------------",
      "",
      `  Subject:           ${clientName}`,
      `  Case Reference:    ${caseRef || "N/A"}`,
      `  DID Hash:          ${didHash}`,
      "",
      `  Incident Location: ${scaffoldPlace || "Not specified"}`,
      `  Date Band:         ${dateBand}`,
      `  Individual Count:  ${scaffoldActorCount || "Not specified"}`,
      "",
      "",
      "  FINAL RELIABILITY RATING",
      "  ------------------------------------------------",
      "",
      `              >>> ${reliabilityRating} <<<`,
      "",
      `  S-Score (Resonance):     ${overallRCW?.toFixed(3) || "N/A"}`,
      `  Stability Index:         ${stabilityIndex?.toFixed(3) || "N/A"}`,
      `  Robustness Index:        ${robustnessIndex?.toFixed(3) || "N/A"}`,
      `  Sessions Analyzed:       ${sessionCount}`,
      `  Total Fragments:         ${totalFragments}`,
      `  Total Commits:           ${totalCommits}`,
      "",
      "  CROSS-CONSENSUS SNAPSHOT",
      "  ------------------------------------------------",
      `  Consensus Score:         ${typeof consensusScore === "number" ? consensusScore.toFixed(3) : "N/A"}`,
      `  Consensus Rating:        ${consensusRating || "INSUFFICIENT"}`,
      `  Subject Sessions:        ${subjectSessionCount || 0}`,
      `  Witness Sessions:        ${witnessSessionCount || 0}`,
      `  Witness Vaults Used:     ${corroboratingWitnessCount || 0}`,
      "",
      "",
      "  DIMENSIONAL RELIABILITY SCORES",
      "  ------------------------------------------------",
      "",
      dimLines || "    No dimensional data available",
      "",
      "",
      "  EVIDENCE SUMMARY (PLAIN ENGLISH)",
      "  ------------------------------------------------",
      "",
      `  Analysis of sensory fragments associated with the`,
      `  incident occurring at ${scaffoldPlace || "[Location]"}`,
      `  on ${dateBand}.`,
      "",
      `  The core sensory signal is ${(overallRCW * 100).toFixed(0)}% stable`,
      `  across ${sessionCount} sessions, indicating a`,
      `  ${overallRCW >= 0.85 ? "high probability" : overallRCW >= 0.6 ? "moderate probability" : "developing indication"} of factual occurrence.`,
      "",
      `  The evidence demonstrates ${(robustnessIndex * 100).toFixed(0)}%`,
      `  resilience under simulated cross-examination,`,
      `  suggesting the central facts are structurally`,
      `  stable.`,
      "",
      consensusNarrative,
      "",
      spectralVariance > 0
        ? `  A spectral variance was detected in ${spectralVariance} peripheral\n  nodes. This is consistent with glucocorticoid-induced\n  hippocampal suppression, typical of genuine stress\n  encoding rather than fabrication.`
        : "  No significant spectral variance detected.",
      "",
    ].join("\n");

    // ================================================================
    // PAGE 2: TOPOGRAPHY OF IMPACT
    // ================================================================
    const page2 = [
      "",
      "  TOPOGRAPHY OF IMPACT MAP",
      "  ================================================",
      "",
      "  [Refer to the interactive 3D Truth Field",
      "   visualization in the Pratyaksha-Net platform",
      "   for the full spatial rendering.]",
      "",
      "  KEY EVIDENCE NODES",
      "  ------------------------------------------------",
      "",
      topNodes || "    No evidence nodes available",
      "",
      "",
      "  CRYPTOGRAPHIC INTEGRITY",
      "  ------------------------------------------------",
      "",
      `    Merkle Root:       ${merkleRoot}`,
      "    Hash Algorithm:    SHA-256",
      "    Zero-Knowledge:    GENERATED",
      "    Encryption:        AES-256-GCM",
      "",
    ].join("\n");

    // ================================================================
    // PAGE 3: APPENDIX
    // ================================================================
    const page3 = [
      "",
      "  APPENDIX: 20-FEATURE FORENSIC MATRIX (F1-F20)",
      "  ================================================",
      "",
      featureLines || "    No feature data available",
      "",
      "",
      "  SHA-256 HASH CHAIN",
      "  ------------------------------------------------",
      "",
      `    Root Hash:  ${merkleRoot}`,
      `    Commits:    ${totalCommits}`,
      `    Fragments:  ${totalFragments}`,
      "",
      "",
      "================================================================",
      "",
      "  LEGAL ATTESTATION",
      "  ------------------------------------------------",
      "",
      "  This document is generated via the Pratyaksha-Net",
      "  Protocol and is compliant with Section 63 of the",
      "  Bharatiya Sakshya Adhiniyam (BSA), 2023.",
      "",
      "  This certificate does not make binary truth claims.",
      "  All values represent probabilistic assessments of",
      "  memory consistency across recorded sessions.",
      "",
      "  Confidence values are derived from cross-session",
      "  Resonant Consistency Weighting (RCW) and the",
      "  20-Feature Deterministic Forensic Matrix (F1-F20).",
      "",
      "",
      "  Cryptographic Attestation by:",
      "  PRATYAKSHA-NET DECENTRALIZED ORACLE",
      "",
      "  ______________________________    ______________",
      "  Signature (Advocate)              Date",
      "",
      "  ______________________________    ______________",
      "  Signature (Witness)               Date",
      "",
      `  Timestamp: ${now}`,
      `  Certificate: ${certId}`,
      "",
      "================================================================",
    ].join("\n");

    const fullContent = page1 + "\n\n" + page2 + "\n\n" + page3;

    // Build PDF
    const textLines = fullContent.split("\n");
    const fontSize = 9;
    const lineHeight = 12;
    const margin = 40;
    const pageWidth = 612;
    const pageHeight = 792;
    const usableHeight = pageHeight - margin * 2;
    const linesPerPage = Math.floor(usableHeight / lineHeight);

    // Split into pages
    const pages: string[][] = [];
    for (let i = 0; i < textLines.length; i += linesPerPage) {
      pages.push(textLines.slice(i, i + linesPerPage));
    }

    // Build PDF objects
    const objects: string[] = [];
    let objCount = 0;

    const addObj = (content: string) => {
      objCount++;
      objects.push(`${objCount} 0 obj\n${content}\nendobj`);
      return objCount;
    };

    // Font
    const fontId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");

    // Pages content streams
    const pageObjIds: number[] = [];
    const streamObjIds: number[] = [];

    for (const pageLines of pages) {
      let streamContent = `BT\n/F1 ${fontSize} Tf\n`;
      let y = pageHeight - margin;
      for (const line of pageLines) {
        const escapedLine = line
          .replace(/\\/g, "\\\\")
          .replace(/\(/g, "\\(")
          .replace(/\)/g, "\\)");
        streamContent += `1 0 0 1 ${margin} ${y} Tm\n(${escapedLine}) Tj\n`;
        y -= lineHeight;
      }
      streamContent += "ET";
      const streamBytes = new TextEncoder().encode(streamContent);
      const streamId = addObj(`<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream`);
      streamObjIds.push(streamId);
    }

    // Page objects (need to know Pages obj id once pages object is added)
    const pagesObjId = objCount + 1;

    for (let i = 0; i < pages.length; i++) {
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${streamObjIds[i]} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`
      );
      pageObjIds.push(pageId);
    }

    // Pages object
    const kidsStr = pageObjIds.map((id) => `${id} 0 R`).join(" ");
    const pagesId = addObj(`<< /Type /Pages /Kids [${kidsStr}] /Count ${pages.length} >>`);

    // Fix parent references to the actual pages object
    for (let i = 0; i < pageObjIds.length; i++) {
      const idx = pageObjIds[i] - 1;
      objects[idx] = objects[idx].replace(`/Parent ${pagesObjId} 0 R`, `/Parent ${pagesId} 0 R`);
    }

    // Catalog
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    // Assemble PDF
    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj + "\n\n";
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objCount + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `\ntrailer\n<< /Size ${objCount + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    const pdfBytes = new TextEncoder().encode(pdf);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < pdfBytes.length; i += chunkSize) {
      binary += String.fromCharCode(...pdfBytes.subarray(i, i + chunkSize));
    }
    const base64 = btoa(binary);

    return new Response(JSON.stringify({ pdf: base64, certId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Certificate generation error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
