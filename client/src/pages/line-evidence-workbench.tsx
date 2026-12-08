import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import type { EvidenceInput, EvidenceRegion, EvidenceReport } from "@shared/line-evidence";
import { Activity, ArrowLeft, Download, ImagePlus, ScanLine, ShieldAlert } from "lucide-react";
import { Link } from "wouter";

type DemoKind = "faint" | "spot" | "blank";
type WorkImage = { dataUrl: string; width: number; height: number; label: string; demo?: DemoKind };

const DEFAULT_REGION: EvidenceRegion = { x: 0, y: 0, width: 1, height: 1 };

function makeDemo(kind: DemoKind): WorkImage {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 240;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not create a synthetic demonstration image.");
  context.fillStyle = "rgb(232,232,232)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  if (kind === "faint") {
    context.fillStyle = "rgb(217,205,215)";
    context.fillRect(0, 120 - 5, canvas.width, 11);
  } else if (kind === "spot") {
    context.fillStyle = "rgb(217,205,215)";
    context.beginPath();
    context.arc(240, 120, 8, 0, Math.PI * 2);
    context.fill();
  }
  return { dataUrl: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height, label: "Synthetic demonstration", demo: kind };
}

function clampRegion(region: EvidenceRegion): EvidenceRegion {
  const width = Math.max(.03, Math.min(1, region.width));
  const height = Math.max(.03, Math.min(1, region.height));
  return {
    x: Math.max(0, Math.min(1 - width, region.x)),
    y: Math.max(0, Math.min(1 - height, region.y)),
    width,
    height,
  };
}

function fixed(value: number) {
  return Number.isFinite(value) ? value.toFixed(4) : "—";
}

export default function LineEvidenceWorkbench() {
  const [image, setImage] = useState<WorkImage | null>(null);
  const [region, setRegion] = useState<EvidenceRegion>(DEFAULT_REGION);
  const [orientation, setOrientation] = useState<EvidenceInput["orientation"]>("horizontal");
  const [channel, setChannel] = useState<EvidenceInput["channel"]>("magenta");
  const [report, setReport] = useState<EvidenceReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const versionRef = useRef(0);
  const runLockRef = useRef(false);
  const dragRef = useRef<{ x: number; y: number; region: EvidenceRegion } | null>(null);

  useEffect(() => {
    try { setImage(makeDemo("faint")); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not create the demonstration image."); }
  }, []);

  const invalidate = () => {
    versionRef.current += 1;
    setReport(null);
    setError("");
  };

  const chooseDemo = (kind: DemoKind) => {
    invalidate();
    try {
      setImage(makeDemo(kind));
      setRegion(DEFAULT_REGION);
    } catch (caught) {
      setImage(null);
      setError(caught instanceof Error ? caught.message : "Could not create the demonstration image.");
    }
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const requestVersion = ++versionRef.current;
    setReport(null);
    setError("");
    setImage(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Unsupported image. Choose a JPG, PNG or WebP file.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("This file is larger than 3 MB. Choose a smaller image.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      if (requestVersion !== versionRef.current) { bitmap.close(); return; }
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not prepare this image in your browser.");
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const mime = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
      const dataUrl = canvas.toDataURL(mime, .92);
      if (Math.ceil(dataUrl.split(",")[1].length * .75) > 3_000_000) {
        throw new Error("The prepared image exceeds 3 MB. Resize or compress it, then try again.");
      }
      setImage({ dataUrl, width, height, label: "User upload" });
      setRegion(DEFAULT_REGION);
    } catch (caught) {
      if (requestVersion !== versionRef.current) return;
      setImage(null);
      setError(caught instanceof Error ? caught.message : "Could not read this image. Try another JPG, PNG or WebP file.");
    }
  };

  const updateRegion = (key: keyof EvidenceRegion, value: number) => {
    invalidate();
    setRegion(current => clampRegion({ ...current, [key]: value }));
  };

  const runMeasurement = async () => {
    if (!image || runLockRef.current) return;
    runLockRef.current = true;
    const requestVersion = versionRef.current;
    setBusy(true);
    setError("");
    setReport(null);
    const body: EvidenceInput = { image: image.dataUrl, region, orientation, channel };
    try {
      const response = await fetch("/api/development/line-evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        let detail = "";
        try {
          const payload = await response.json();
          detail = payload?.message || payload?.error || "";
        } catch { /* response may not contain JSON */ }
        if (response.status === 429) throw new Error(detail || "The service is rate-limiting requests. Wait a moment, then try again.");
        throw new Error(detail || `Measurement request failed (${response.status}). Check the image window and try again.`);
      }
      const result = await response.json() as EvidenceReport;
      if (requestVersion === versionRef.current) setReport(result);
    } catch (caught) {
      if (requestVersion === versionRef.current) {
        setError(caught instanceof Error ? caught.message : "Could not reach the measurement service. Check your connection and retry.");
      }
    } finally {
      runLockRef.current = false;
      setBusy(false);
    }
  };

  const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current || !image) return;
    dragRef.current = { x: event.clientX, y: event.clientY, region };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const bounds = stageRef.current?.getBoundingClientRect();
    if (!drag || !bounds) return;
    const dx = (event.clientX - drag.x) / bounds.width;
    const dy = (event.clientY - drag.y) / bounds.height;
    invalidate();
    setRegion(clampRegion({ ...drag.region, x: drag.region.x + dx, y: drag.region.y + dy }));
  };
  const endDrag = () => { dragRef.current = null; };

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `novacheck-line-evidence-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const demoButtons: { kind: DemoKind; text: string }[] = [
    { kind: "faint", text: "Faint band" }, { kind: "spot", text: "Isolated spot" }, { kind: "blank", text: "Blank window" },
  ];

  return (
    <main className="evidence-workbench">
      <div className="ev-shell">
        <header className="ev-topline">
          <Link href="/" className="ev-brand"><span className="ev-mark"><ScanLine size={18} /></span><span>NovaCheck <span style={{ fontWeight: 500, color: "#61777b" }}>/ Evidence</span></span></Link>
          <span className="ev-badge">Developmental stage · Not for clinical use</span>
        </header>
        <section className="ev-heading">
          <div>
            <div className="ev-eyebrow">Optical evidence workbench / 01</div>
            <h1>Inspect the signal.<br />Keep the evidence visible.</h1>
            <p>A non-clinical demonstration for funding assessors to inspect real optical evidence from an image window — not a black-box answer.</p>
          </div>
          <div className="ev-notice"><strong>Measurement only.</strong> Every status describes signal behaviour in the selected image region. It is not a positive, negative, or invalid infection result.</div>
        </section>
        <div className="ev-grid">
          <section className="ev-panel" aria-labelledby="input-title">
            <div className="ev-panel-head">
              <div><div className="ev-eyebrow">01 / Input & region</div><h2 id="input-title">Choose evidence and window</h2></div>
              <span className="ev-badge">{image?.label ?? "No image"}</span>
            </div>
            <div className="ev-panel-body">
              <span className="ev-section-label" style={{ marginTop: 0 }}>Deterministic synthetic examples</span>
              <div className="ev-demo-row">
                {demoButtons.map(item => <button type="button" key={item.kind} className={`ev-button ${image?.demo === item.kind ? "selected" : ""}`} aria-pressed={image?.demo === item.kind} onClick={() => chooseDemo(item.kind)}>{item.text}</button>)}
              </div>
              <div className="ev-file-drop">
                <p><strong>Or inspect an image you provide</strong>JPG, PNG or WebP · maximum 3 MB · resized in browser to 1400 px max edge</p>
                <label className="ev-button ev-file-label"><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} aria-label="Upload JPG PNG or WebP image" /><span><ImagePlus size={14} style={{ verticalAlign: "-3px", marginRight: 5 }} />Choose file</span></label>
              </div>

              {image ? (
                <>
                  <div
                    className="ev-image-stage"
                    ref={stageRef}
                    style={{ aspectRatio: `${image.width} / ${image.height}` }}
                    onPointerDown={beginDrag}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    aria-label="Image with selected measurement window"
                  >
                    <img src={image.dataUrl} alt={`${image.label}; selected window is outlined`} />
                    <div className="ev-image-overlay" style={{ left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.width * 100}%`, height: `${region.height * 100}%` }} aria-hidden="true">
                      <span className="ev-overlay-label">MEASUREMENT WINDOW</span>
                    </div>
                  </div>
                  <p className="ev-hint">Drag the outlined window to reposition it. Region coordinates below are normalised to the displayed image.</p>
                </>
              ) : <div className="ev-result-empty"><div className="ev-empty-mark"><ImagePlus size={21} /></div><h3>No image selected</h3><p>Choose a synthetic demonstration or upload a supported image to continue.</p></div>}

              <span className="ev-section-label">Normalised rectangular window · 0–1</span>
              <div className="ev-control-grid">
                {(["x", "y", "width", "height"] as const).map(key => (
                  <label key={key}>{key}
                    <input className="ev-work-input" type="number" min={key === "width" || key === "height" ? .03 : 0} max={1} step=".01" value={region[key]} onChange={event => updateRegion(key, Number(event.target.value))} aria-label={`Window ${key}`} />
                  </label>
                ))}
              </div>
              <span className="ev-section-label">Measurement configuration</span>
              <div className="ev-choice-row" role="group" aria-label="Orientation">
                {(["horizontal", "vertical"] as const).map(value => <label className="ev-choice" key={value}><input type="radio" name="orientation" value={value} checked={orientation === value} onChange={() => { invalidate(); setOrientation(value); }} />{value}</label>)}
              </div>
              <div className="ev-choice-row" role="group" aria-label="Signal channel" style={{ marginTop: 12 }}>
                {(["darkness", "magenta"] as const).map(value => <label className="ev-choice" key={value}><input type="radio" name="channel" value={value} checked={channel === value} onChange={() => { invalidate(); setChannel(value); }} />{value === "magenta" ? "Magenta response" : "Darkness"}</label>)}
              </div>
              <button className="ev-run" type="button" onClick={runMeasurement} disabled={!image || busy}>{busy ? "Measuring selected window…" : "Run measurement"}</button>
              {error && <div className="ev-error" role="alert">{error}</div>}
            </div>
          </section>

          <section className="ev-panel" aria-labelledby="report-title">
            <div className="ev-panel-head">
              <div><div className="ev-eyebrow">02 / Inspection report</div><h2 id="report-title">Evidence report</h2></div>
              {report && <span className={`ev-status ${report.status}`}>{report.status.replaceAll("-", " ")}</span>}
            </div>
            {!report ? (
              <div className="ev-result-empty">
                <div className="ev-empty-mark">{busy ? <Activity size={21} /> : <ScanLine size={21} />}</div>
                <h3>{busy ? "Reading the selected region" : "Report appears here"}</h3>
                <p>{busy ? "The image and its visible window are being measured by the development endpoint." : "Run a measurement to inspect contrast, background noise, spatial support and perturbation stability."}</p>
              </div>
            ) : (
              <div className="ev-panel-body">
                <div className="ev-result-actions">
                  <small>STATUS: {report.status.toUpperCase().replaceAll("-", "_")}</small>
                  <button type="button" className="ev-button" onClick={downloadReport}><Download size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />Download JSON</button>
                </div>
                <div className="ev-metrics">
                  <div className="ev-metric"><span>Measured contrast</span><strong>{fixed(report.contrast)}</strong></div>
                  <div className="ev-metric"><span>Background noise</span><strong>{fixed(report.backgroundNoise)}</strong></div>
                  <div className="ev-metric"><span>Signal / noise ratio</span><strong>{fixed(report.signalToNoise)}</strong></div>
                  <div className="ev-metric"><span>Spatial support</span><strong>{report.spatialSupport} <small style={{ fontSize: 11, fontWeight: 500 }}>out of 5</small></strong></div>
                </div>
                <div className="ev-explanation">{report.explanation}</div>
                {report.flags.length > 0 && <><h3 className="ev-subhead">Flags</h3><ul className="ev-flags">{report.flags.map((flag, index) => <li key={`${index}-${flag}`}>{flag}</li>)}</ul></>}
                <h3 className="ev-subhead">Nine perturbations</h3>
                <div className="ev-table-wrap">
                  <table className="ev-table">
                    <thead><tr><th>Offset</th><th>Scale</th><th>Contrast</th><th>Ratio</th><th>Supported</th></tr></thead>
                    <tbody>{report.perturbations.map((row, index) => <tr key={`${row.offset}-${row.scale}-${index}`}><td>{fixed(row.offset)}</td><td>{fixed(row.scale)}</td><td>{fixed(row.contrast)}</td><td>{fixed(row.signalToNoise)}</td><td>{row.supported ? "Yes" : "No"}</td></tr>)}</tbody>
                  </table>
                </div>
                <h3 className="ev-subhead">Engineering thresholds</h3>
                <div className="ev-thresholds">
                  <div className="ev-threshold"><strong>Minimum contrast</strong>{fixed(report.parameters.minimumContrast)}</div>
                  <div className="ev-threshold"><strong>Minimum signal / noise</strong>{fixed(report.parameters.minimumSignalToNoise)}</div>
                  <div className="ev-threshold"><strong>Stable variants required</strong>{report.parameters.requiredStableVariants}</div>
                  <div className="ev-threshold"><strong>Spatial segments required</strong>{report.parameters.requiredSpatialSegments}</div>
                </div>
                {report.limitations.length > 0 && <><h3 className="ev-subhead">Limitations</h3><ul className="ev-flags">{report.limitations.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></>}
                <div className="ev-hashes">
                  <div><b>Algorithm</b> {report.algorithmVersion} · <b>Purpose</b> {report.purpose}</div>
                  <div><b>Image</b> {report.imageSize.width} × {report.imageSize.height} · <b>Peak fraction</b> {fixed(report.peakFraction)}</div>
                  <div><b>Image hash</b> {report.imageHash}</div><div><b>Input hash</b> {report.inputHash}</div><div><b>Report hash</b> {report.reportHash}</div>
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="ev-disclosure">
          <strong><ShieldAlert size={14} style={{ verticalAlign: "-3px", marginRight: 5 }} />Read this as engineering evidence, not a clinical answer.</strong> A stable optical artifact may pass the measurement checks. This workbench does not validate kit controls, provide clinical calibration, determine infection status, or recommend treatment. It does not store patient data or write to patient records. Client images remain in memory and are sent only to the relative development endpoint when you run a measurement. The custom method inspects a selected region's signal profile, local contrast and noise, then tests stability across nine controlled perturbations; thresholds are engineering parameters, not clinical cut-offs.
          <div style={{ marginTop: 7 }}>Implementation references: <code>server/line-evidence.ts</code> and <code>server/line-evidence-routes.ts</code>.</div>
        </section>
        <footer className="ev-footer"><Link href="/" style={{ color: "inherit", textDecoration: "none" }}><ArrowLeft size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />Back to NovaCheck welcome</Link><span style={{ float: "right" }}>Non-clinical demonstration · No patient data</span></footer>
      </div>
    </main>
  );
}
