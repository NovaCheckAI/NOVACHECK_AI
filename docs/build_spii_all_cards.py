"""Turn the complete SPII pack into short, standalone reading cards."""

from html import escape
from pathlib import Path
import re


# Repeated topics from the earlier documents are merged, not reproduced as prose appendices.
# Each tuple is: question, short speaking points, evidence/status label.
GROUPS = [
    ("Start here", [
        ("What is NovaCheck?", [
            "An app that helps read supported rapid tests from a photograph.",
            "Some tests have several windows for different infections.",
            "We aim to turn each window into a checked reading and a clinical handoff.",
        ], "Purpose"),
        ("What is the problem?", [
            "Faint lines, glare, blur and different layouts can cause reading errors.",
            "Each infection label must match the correct window.",
            "A missing control line must not become a reassuring negative result.",
        ], "Problem"),
        ("What is our funding case?", [
            "We combine AI observations with our own rapid-test checks.",
            "The proposed work makes image evidence independently verifiable on the server.",
            "We will test whether this improves on AI-only reading.",
        ], "Proposed"),
        ("How should I use these cards?", [
            "Read one question and its short answer at a time.",
            "Repeated points from all earlier documents have been merged.",
            "No long reports or source-note appendices are attached here.",
            "This is applicant-prepared material, not an official SPII assessment.",
        ], "Meeting guide"),
    ]),
    ("How the backend works", [
        ("What is the backend?", [
            "The software running on our server.",
            "It checks requests, calls the AI service, applies reading rules and stores records.",
            "It uses Express and TypeScript.",
        ], "Documented prototype"),
        ("What happens to a scan?", [
            "The browser prepares a photo and possible line positions.",
            "The server validates the request and asks AI for three readings.",
            "A supported line-position method or the standard comparison method checks the evidence.",
            "Accepted result fields can then enter a confirmed scan record.",
        ], "Documented prototype"),
        ("What makes our backend distinctive?", [
            "It checks the evidence behind an AI answer, not just the answer itself.",
            "Our custom code checks windows, labels, line positions and control evidence.",
            "These features are implemented, but uniqueness and better accuracy still need proof.",
        ], "Custom contribution"),
        ("What protects the result handoff?", [
            "HMAC-SHA256 signatures protect accepted result fields against changes during handoff.",
            "Results remain tied to the scan.",
            "A signature does not prove the photograph is genuine or the medical reading is correct.",
        ], "Supporting control"),
    ]),
    ("Our custom reading checks", [
        ("Do all the windows match?", [
            "The window count, printed-label count and reported-zone count must agree.",
            "The code also checks label order, recognized disease names and duplicate supported diseases.",
            "Spatial label matching still relies mainly on the AI model.",
        ], "Implemented checks"),
        ("Do the lines support the answer?", [
            "The code checks allowed positions: C, T, IgM and IgG.",
            "Reported control visibility must agree with the reported control band.",
            "Line totals are rebuilt from each window, not trusted from a summary.",
        ], "Implemented checks"),
        ("Why is the control important?", [
            "The control line indicates whether that window's test worked.",
            "Control-only and control-plus-test evidence have different meanings.",
            "Missing controls must produce an invalid reading, not a reassuring negative.",
            "Invalid or uncertain evidence must not authorize treatment.",
        ], "Safety rule"),
        ("Why compare three AI readings?", [
            "In the standard method, two must agree on normalized results and detailed line evidence.",
            "Other successfully normalized readings must not contradict the disease inventory.",
            "All three calls use the same model. They can agree and still be wrong.",
        ], "Standard method"),
        ("Why is this not ordinary majority voting?", [
            "If any raw reading sees a test-position band that an accepted non-positive result would ignore, the standard method rejects it for retake.",
            "It does not simply vote that possible line away.",
            "We still need to measure benefits and unnecessary retakes.",
        ], "Standard method"),
        ("What does the line-position method do?", [
            "A separate method groups red/magenta line candidates into rows and columns.",
            "Typical line height sets row tolerance.",
            "It requires one candidate per window in the presumed top control row.",
            "Lower candidates are assigned to nearby columns; ambiguous or duplicate assignments are rejected.",
        ], "Separate method"),
        ("What are its limits?", [
            "It only supports certain aligned horizontal layouts.",
            "It assumes the top candidate row is the control row.",
            "The browser supplies coordinates; the server does not yet extract them again from the photo.",
            "The standard method's possible-test-line veto does not apply to this separate method.",
        ], "Important limitation"),
        ("How does clinician review fit in?", [
            "Structured scans can enter an authenticated clinician-review process.",
            "Eligible positive, valid active scans can await review.",
            "Only an authorized clinician action publishes approval.",
            "Guidance, an AI reading and a prescription are not the same thing.",
        ], "Documented workflow"),
    ]),
    ("Current stage and novelty", [
        ("What works today?", [
            "A functional software prototype.",
            "Photo analysis, custom reading checks and limited line-position analysis.",
            "Structured scan records, patient summaries and clinician approval routes.",
            "These are documented capabilities, not independent certification.",
        ], "Current"),
        ("What is not proven yet?", [
            "General clinical accuracy, broad kit support and user capacity.",
            "No formal Alpha/Beta or readiness level is assigned here.",
            "Earlier software tests and example-image checks were not rerun for these cards.",
            "Software checks are not clinical validation.",
        ], "Evidence gap"),
        ("Is it new to South Africa or the world?", [
            "That is not established.",
            "We need named competitors, prior-art research and measured comparisons.",
            "Custom code alone does not prove a major technological advance.",
            "Confirm the applicable scheme's current novelty requirements.",
        ], "Evidence needed"),
        ("Could someone build it in two weeks?", [
            "A basic upload-and-AI demo can be built quickly.",
            "The difficult work is proving reliable label matching, faint/control-line reading and retake rules.",
            "That needs verified data and experiments across supported conditions.",
        ], "Assessor answer"),
        ("How complete is the project?", [
            "Define the whole scope and assign weights to work packages.",
            "Count accepted outputs against those weights.",
            "Report spending separately.",
            "Completion: [ ]%. Basis/date: [ ]. Do not guess or reshape scope to fit a cutoff.",
        ], "Applicant to complete"),
    ]),
    ("APIs and external services", [
        ("What is an API?", [
            "A connection that lets software exchange information.",
            "Our own APIs connect the screens to the backend.",
            "External services do specific jobs; connecting them is not itself our invention.",
        ], "Plain-language term"),
        ("What does OpenAI do?", [
            "The server uses Chat Completions with GPT-4o, high-detail images and JSON output.",
            "It returns observations about labels and lines.",
            "Images leave the app for inference.",
            "Provider processing location, retention and terms must be confirmed.",
        ], "Current service"),
        ("What does Neon do?", [
            "Neon PostgreSQL stores structured scan, patient and review records.",
            "The app uses the Neon serverless pool over WebSocket and Drizzle ORM.",
            "This is a database connection, not a medical-reading API.",
            "Region, backups and security settings need verification.",
        ], "Current service"),
        ("What about email and other tools?", [
            "SMTP through Nodemailer exists in older prescription workflows; live delivery is unverified.",
            "SendGrid is installed but active server use was not identified.",
            "Camera/image handling, QR codes and PDFs are local or browser functions.",
            "Camera framing does not certify a valid cassette.",
        ], "Inventory"),
        ("Which scan APIs do we own?", [
            "POST /api/analyze-cassette analyzes a photo.",
            "POST /api/patient-scan-sessions confirms a structured scan.",
            "Scan-specific summary and clinical-context routes support the patient flow.",
            "These are NovaCheck endpoints, not external hospital APIs.",
        ], "Current interfaces"),
        ("Which other APIs do we own?", [
            "Clinician verification, selected reading, sessions and analytics.",
            "Doctor review routes list pending active scans and publish approvals.",
            "Other routes cover accounts, admin reports, pharmacy records and older prescriptions/images.",
            "Older routes are separate and must not be assumed production-ready.",
        ], "Current interfaces"),
        ("What is not integrated?", [
            "No active AWS integration was identified in the reviewed app.",
            "No external EHR/FHIR, laboratory-result, SMS or payment integration was established.",
            "An installed package alone is not a working connection.",
        ], "Not established"),
    ]),
    ("Amazon Web Services", [
        ("Why consider AWS?", [
            "To support private research images, expert review and monitoring.",
            "Keep the existing app and Neon database initially.",
            "All AWS items in this pack are proposals, not live connections.",
            "AWS is supporting infrastructure, not our novelty claim.",
        ], "Proposed"),
        ("How would S3 store images?", [
            "Use private S3 storage for permitted research images.",
            "KMS supports encryption-key controls; IAM restricts access.",
            "Block public access and minimize identifiers.",
            "Keep object references and governance records in PostgreSQL, not image bytes.",
        ], "Proposed"),
        ("How would uploads be protected?", [
            "Use short-lived signed links, restricted browser origins and upload limits.",
            "Validate actual image files, not only names or declared types.",
            "Signed links can be reused until expiry; they are not automatically single-use.",
            "Do not log private links.",
        ], "Proposed"),
        ("What would SQS and Lambda do?", [
            "Process research images in the background.",
            "Handle duplicate events safely, limit retries and isolate failed jobs.",
            "Avoid event loops.",
            "This dataset queue is not an implemented real-time patient-reading queue and must not hold up care.",
        ], "Proposed"),
        ("How would expert review work?", [
            "Use a restricted review portal or an eligible private SageMaker Ground Truth workforce.",
            "Record labels, disagreements, reviewer access and dataset versions.",
            "Confirm agreements and regional availability first.",
        ], "Proposed"),
        ("Would SageMaker or Bedrock replace the reader?", [
            "SageMaker could support later training and evaluation with permitted, verified data.",
            "Bedrock could be a separately tested inference option.",
            "Neither is currently implemented.",
            "A replacement must pass format, safety, accuracy and location checks before use.",
        ], "Optional"),
        ("How would monitoring and email work?", [
            "CloudWatch could monitor failures and performance.",
            "CloudTrail could audit access; S3 object events need explicit configuration.",
            "Redact patient details, tokens and links; set retention and budget alerts.",
            "SES is an optional email replacement with sender and delivery controls.",
        ], "Optional"),
        ("Would the data stay in South Africa?", [
            "Check Cape Town region availability for every service and feature.",
            "South African S3 storage does not make OpenAI, Neon, hosting, email or reviewers local.",
            "Some AI routing can cross regions.",
            "A full data-flow and POPIA review is still needed.",
        ], "Must verify"),
        ("What is the integration order?", [
            "Approve data use, security and retention.",
            "Add private storage and limited access.",
            "Build upload-request, completion, reviewer-label and deletion APIs.",
            "Add background checks, then evaluate offline.",
            "These dataset APIs are proposals, not current endpoints.",
        ], "Proposed sequence"),
        ("Must we move the database or login?", [
            "No migration is assumed.",
            "Cognito, full AWS hosting or RDS would be separate decisions.",
            "RDS would require changes to the Neon-specific connection, migration, backups and cutover tests.",
        ], "Separate future scope"),
    ]),
    ("Image learning and privacy", [
        ("Does the scanner learn today?", [
            "No automatic learning, fine-tuning or research dataset is implemented.",
            "The active scan flow analyzes the photo and stores confirmed structured records, not a cassette-image field.",
            "This does not establish what the inference provider retains.",
        ], "Current limit"),
        ("Can old uploads become a training set?", [
            "Not safely as they stand.",
            "An older route stores images in the database and has access-control gaps.",
            "Fix older image/data access and sensitive response logging before expanding retention.",
        ], "Security gate"),
        ("How could we collect images safely?", [
            "Obtain separate opt-in research permission, not a condition of care.",
            "Record permitted uses and minimize identifiers.",
            "Store privately with access records and retention rules.",
            "Never treat an AI prediction as a verified label.",
        ], "Proposed"),
        ("How would labels and datasets work?", [
            "Experts label kit type, windows, lines, ambiguity and result.",
            "Resolve disagreements and check label quality.",
            "Separate related captures across development and final testing.",
            "Keep the final test set locked and record dataset, prompt, processing and model versions.",
        ], "Proposed"),
        ("What happens when data is deleted?", [
            "Address raw files, stored versions, derived files and dataset references.",
            "Document retention and any justified exceptions.",
            "Deleting a source image does not automatically remove its influence from an already trained model.",
        ], "Proposed governance"),
    ]),
    ("R&D and testing", [
        ("Where is the R&D?", [
            "Making the server reproduce image evidence.",
            "Verifying label-to-window matching across agreed kits.",
            "Improving faint/control-line handling and acceptance rules.",
            "Testing these uncertain outcomes is the proposed applied-development work.",
        ], "Proposed"),
        ("What is routine work instead?", [
            "Ordinary screens, forms, accounts, database setup and generic reporting.",
            "Standard hosting, commercial APIs and cloud setup.",
            "Framework changes, hardware compatibility or configuration alone are not our innovation case.",
            "Cost supporting work separately and confirm eligibility.",
        ], "Funding boundary"),
        ("What is outside the invention claim?", [
            "We are not inventing rapid-test chemistry or a foundation model.",
            "We are not claiming automatic diagnosis or universal cassette support.",
            "Basic academic research and final sales/marketing are distinct from the proposed prototype-development work.",
        ], "Scope boundary"),
        ("How will we compare the methods?", [
            "Test AI-only, geometric and combined reading on the same reference set.",
            "Compare with manual or existing-reader methods where feasible.",
            "Measure errors, retakes, cost and reading time.",
            "Show which custom parts help and where they fail.",
        ], "Proposed experiment"),
        ("What must be agreed before testing?", [
            "Supported kits, intended use, clinical reference standard and sample-size basis.",
            "Data splits, exclusions and independent reviewers.",
            "Clinical and technical acceptance targets.",
            "Expert image agreement alone does not establish diagnostic accuracy.",
        ], "Protocol needed"),
        ("Which results should we report?", [
            "Missed positives, false positives and correct negatives.",
            "Control-validity and label/window errors.",
            "Retake rate and confidence calibration.",
            "Break results down by disease, kit, phone and capture condition, with uncertainty intervals.",
        ], "Evaluation plan"),
        ("Which difficult cases need tests?", [
            "Faint lines, missing controls, blur and glare.",
            "Conflicting labels, duplicate windows and unsupported layouts.",
            "Altered browser coordinates and expired or modified signed claims.",
            "Test each reading method's different acceptance rules separately.",
        ], "Test plan"),
        ("What numbers must we not overclaim?", [
            "The 0.55 model-score cutoff is not 55% accuracy or a calibrated probability.",
            "90% code coverage and 200 ms response time were examples in supplied notes, not our results or agreed targets.",
            "Passing code tests does not prove medical safety.",
        ], "Important qualification"),
    ]),
    ("Security, scale and failure", [
        ("Which safety controls exist?", [
            "Request checks, signed result handoff, scan-bound access and clinician authorization are documented.",
            "They are partial controls, not proof of full security or POPIA compliance.",
            "Verify permissions, encryption, provider contracts and lawful data handling.",
        ], "Partial implementation"),
        ("What else needs a security check?", [
            "Older routes, sensitive logs and key handling.",
            "Retention/deletion, cross-border processing and incident response.",
            "Negative-access tests, backups and restoration.",
            "Attach configuration and test evidence before making compliance claims.",
        ], "Evidence needed"),
        ("What happens when reading fails?", [
            "Expected unreadable or uncertain cases return a retake response: HTTP 422.",
            "Other analysis failures return an error: HTTP 502.",
            "Do not fabricate a result, reuse an old patient reading or silently switch models.",
        ], "Current behavior and rule"),
        ("What could external providers disrupt?", [
            "AI quotas, timeouts or model behavior can affect reading.",
            "Database outages can stop persistence; email can fail separately.",
            "Version prompts/configuration and evaluate provider changes.",
            "Add explicit deadlines, retry budgets and outage drills.",
        ], "Risk and proposed work"),
        ("How many users can it support?", [
            "No audited capacity figure is supplied.",
            "Three AI calls run concurrently per scan and consume quota and memory.",
            "Measure response times, throughput, errors, memory and database load.",
            "Shared rate limits, bounded concurrency and backpressure are proposed.",
        ], "Not yet measured"),
        ("What limits exist today?", [
            "The analysis route allows 20 attempts per minute per IP in one server process.",
            "That limit is not shared across replicas or durable after restart.",
            "The estimated decoded-image cap is 6 MiB inside a 10 MB body limit.",
            "These are limits, not capacity guarantees.",
        ], "Current limits"),
        ("How should a release be controlled?", [
            "Use a tested, versioned reader and approved thresholds.",
            "Start with shadow or limited rollout, then monitor by kit and capture conditions.",
            "Keep a named monitoring owner and a tested rollback plan.",
        ], "Proposed release gate"),
    ]),
    ("Milestones and evidence", [
        ("What is Milestone 1?", [
            "Define supported tests and success criteria.",
            "Approve data permissions and labeling rules.",
            "Deliver architecture/data-flow diagrams, dataset manifest and baseline report.",
            "Owner [ ]. Duration [ ]. Cost R[ ].",
        ], "Proposed baseline"),
        ("What is Milestone 2?", [
            "Build server evidence extraction and verified label/window matching.",
            "Deliver branch-specific tests and AI-only/geometric/hybrid comparisons.",
            "Include faint/control-line, speed and load results.",
            "Owner [ ]. Duration [ ]. Cost R[ ].",
        ], "Proposed development"),
        ("What is Milestone 3?", [
            "Run an approved controlled South African pilot.",
            "Deliver results, limitations, clinical-review checks and security/outage evidence.",
            "Test restoration and rollback; prepare release instructions.",
            "Owner [ ]. Duration [ ]. Cost R[ ].",
        ], "Proposed readiness"),
        ("How can an assessor verify completion?", [
            "Provide versioned code/builds, schema/ERD and relevant migration scripts.",
            "Record dataset versions, environment, commands and dated reports.",
            "For each output: owner, location, acceptance rule and reviewer decision.",
            "'80% of code written' is not a verifiable milestone.",
        ], "Evidence pack"),
    ]),
    ("Budget and people", [
        ("How are developer costs calculated?", [
            "Break each milestone into tasks and outputs.",
            "Name the person, hours, supported rate and estimation basis.",
            "Personnel cost = hours × eligible agreed rate.",
            "Include coding, testing and review effort without double-counting.",
        ], "Applicant schedule"),
        ("What people and cost evidence is needed?", [
            "CVs, relevant experience, rate evidence and quotations.",
            "Approved timesheets linked to outputs, invoices and payment evidence.",
            "Identify management/shareholder time, taxes and operating costs separately.",
            "Repository activity alone is not a timesheet.",
        ], "Evidence needed"),
        ("What if work is subcontracted?", [
            "Record supplier, selection/rate basis and related-party declaration.",
            "Attach technical scope, acceptance terms and IP assignment.",
            "Confirm current arm's-length and eligible-cost requirements.",
        ], "Contract evidence"),
        ("What funding figures must be completed?", [
            "Total project cost: R[ ].",
            "SPII request: R[ ]. Applicant contribution: R[ ].",
            "Start date [ ]. Duration [ ]. Milestone budgets [ ].",
            "No amount or rate can be inferred from the code.",
        ], "Applicant to complete"),
        ("Can we fund the work before payment?", [
            "Show available cash, source and spend/reimbursement timing.",
            "The supplied notes describe retrospective milestone payments.",
            "Confirm current payment mechanics, caps, contribution percentages and eligible costs.",
            "Do not assume the notes' funding tiers or completion cutoffs are current rules.",
        ], "Cash-flow plan"),
    ]),
    ("IP, local benefit and market", [
        ("What project IP could we own?", [
            "Our cassette-specific code, validation logic and new extraction/registration methods.",
            "Assignable evaluation, dataset and annotation assets where rights permit.",
            "Provide founder, employee and contractor assignments.",
            "Data-use permission is separate from code ownership.",
        ], "Ownership to prove"),
        ("What do we not own?", [
            "OpenAI's models, AWS services and third-party libraries.",
            "Their licences and provider terms still apply.",
            "Do not claim ownership of all underlying technology or patient data.",
        ], "Third-party rights"),
        ("What South African evidence is needed?", [
            "Applicant legal name and registration: [ ].",
            "Development and operations locations: [ ].",
            "Local jobs, training, partners and skills transfer: [ ].",
            "Provide verified ownership/B-BBEE information where relevant and confirm current SPII requirements.",
        ], "Applicant to complete"),
        ("Who might buy the app?", [
            "Possible buyers include clinics, diagnostic services, pharmacies and screening programmes.",
            "Confirm the primary buyer and daily user.",
            "Supply pilot letters, purchasing needs and pricing assumptions.",
            "These are candidate markets, not confirmed sales.",
        ], "Market hypothesis"),
        ("What alternatives must we compare?", [
            "Manual reading, kit-specific devices and other digital reading workflows.",
            "Name actual products and document supported kits and capabilities.",
            "Measure accuracy, time, retakes, cost and workflow fit.",
            "Do not describe comparison categories as verified competitors.",
        ], "Commercial evidence"),
        ("How would the product reach market?", [
            "Possible routes include clinic pilots and diagnostic or kit-maker partnerships.",
            "Choose a revenue model, such as site licensing or per-test fees.",
            "Complete sales channel, regulatory needs and three-year adoption/revenue assumptions.",
            "The code does not prove demand or scale.",
        ], "Plan to complete"),
    ]),
    ("Meeting close and references", [
        ("What should we say in one sentence?", [
            "We combine AI observations with custom rapid-test checks, then test whether independently verified evidence improves reliability.",
            "We seek assessment of that technical development—not simply an app or cloud integration.",
        ], "Closing answer"),
        ("What should we avoid saying?", [
            "Do not claim proven world novelty, superior accuracy or automatic diagnosis.",
            "Do not present AWS, training or proposed security controls as completed.",
            "Do not invent costs, readiness levels or grant eligibility.",
            "Show evidence and explain remaining limits.",
        ], "Meeting reminder"),
        ("What must be ready for submission?", [
            "Company/IP evidence, team CVs and local-development details.",
            "Competitor comparison, clinical protocol and data permissions.",
            "Milestone targets, timeline, cost/cash-flow plan and security-risk actions.",
            "Technical lead [ ]. Clinical lead [ ]. Independent reviewer, if appointed [ ].",
        ], "Final checklist"),
        ("Where did these cards come from?", [
            "All five earlier NovaCheck documents and both supplied SPII note files.",
            "Repeated points are merged and dense wording is simplified.",
            "No new code audit, benchmark or clinical study was performed.",
            "Use the detailed originals for implementation evidence and exact source wording.",
        ], "Source and limits"),
        ("Which official programme reference should we check?", [
            "The dtic SPII programme page and its linked Matching Scheme Guidelines.",
            "The detailed linked guide was previously noted to have 2015 file metadata.",
            "Confirm current novelty, IP, local-development, cost and completion rules.",
            "Examples in supplied notes are not verified current requirements.",
        ], "Verify before submission"),
        ("Which AWS references support the proposal?", [
            "S3 signed-upload and event-notification documentation.",
            "SageMaker private-workforce documentation.",
            "Bedrock model/region compatibility documentation.",
            "Confirm service availability and configuration at implementation.",
        ], "Design references"),
    ]),
]

REFERENCES = [
    ("The dtic SPII programme", "https://www.thedtic.gov.za/financial-and-non-financial-support/incentives/support-programme-for-industrial-innovation-spii/"),
    ("Linked Matching Scheme Guidelines", "https://www.thedtic.gov.za/wp-content/uploads/SPII_Guidelines_Matching_Scheme.pdf"),
    ("S3 signed uploads", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html"),
    ("S3 events", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/EventNotifications.html"),
    ("Private labeling workforce", "https://docs.aws.amazon.com/sagemaker/latest/dg/sms-workforce-private.html"),
    ("Bedrock regions", "https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html"),
]

CSS = """
*{box-sizing:border-box}body{margin:0;background:#edf1f5;color:#203044;font:18px/1.6 Arial,Helvetica,sans-serif}
main{max-width:1120px;margin:auto;padding:32px}header{margin-bottom:26px}h1{font-size:34px;line-height:1.2}
.intro{font-size:16px;max-width:850px}nav{background:white;border:1px solid #cfdae3;padding:18px 24px;margin:24px 0;font-size:15px}
nav ol{columns:2;padding-left:24px}nav li{margin:5px 0;break-inside:avoid}a{color:#20516a;overflow-wrap:anywhere}
.group{margin-top:35px}.group>h2{color:#20516a;font-size:25px;line-height:1.3}.cards{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.card{min-width:0;padding:23px;background:white;border:1px solid #cdd9e2;border-top:5px solid #246078;border-radius:8px}
.number{font-size:12px;font-weight:bold;color:#496779;letter-spacing:.7px;text-transform:uppercase}
.card h3{font-size:23px;line-height:1.3;margin:10px 0 18px}.card p{margin:11px 0;overflow-wrap:anywhere}
.links{font-size:14px;padding-top:10px;border-top:1px solid #dce5eb}.links a{display:block;margin:5px 0}
@media(max-width:650px){main{padding:20px}.cards{grid-template-columns:1fr}nav ol{columns:1}h1{font-size:29px}}
@media print{@page{size:A4;margin:14mm}body{background:white;font-size:12px;line-height:1.5}main{padding:0}h1{font-size:25px}
.intro,nav{font-size:10px}nav{padding:10px 16px}.group{margin-top:22px}.group>h2{font-size:19px;break-after:avoid}
.cards{display:block}.card{border-radius:0;border-top-width:3px;padding:13px 17px;margin-bottom:12px;break-inside:avoid}
.number{font-size:9px}.card h3{font-size:17px;margin:7px 0 10px}.card p{margin:7px 0}.links{font-size:9px}
a{color:inherit;text-decoration:none}}
"""


def build():
    rendered_groups = []
    contents = []
    count = 0
    for group_index, (title, cards) in enumerate(GROUPS, 1):
        contents.append(f'<li><a href="#group-{group_index}">{escape(title)}</a></li>')
        rendered_cards = []
        for question, points, status in cards:
            count += 1
            words = len(re.findall(r"\S+", " ".join([question, *points])))
            if words > 85:
                raise ValueError(f"Card {count} is too long: {words} words")
            paragraphs = "".join(f"<p>{escape(point)}</p>" for point in points)
            links = ""
            if question == "Which official programme reference should we check?":
                links = "".join(f'<a href="{escape(url, quote=True)}">{escape(label)}</a>' for label, url in REFERENCES[:2])
            elif question == "Which AWS references support the proposal?":
                links = "".join(f'<a href="{escape(url, quote=True)}">{escape(label)}</a>' for label, url in REFERENCES[2:])
            rendered_cards.append(
                f'<article class="card" id="card-{count}">'
                f'<div class="number">Card {count:02d} · {escape(status)}</div>'
                f'<h3>{escape(question)}</h3>{paragraphs}'
                + (f'<div class="links">{links}</div>' if links else "")
                + '</article>'
            )
        rendered_groups.append(
            f'<section class="group" id="group-{group_index}">'
            f'<h2>{escape(title)}</h2><div class="cards">'
            + "".join(rendered_cards)
            + '</div></section>'
        )
    html = (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>NovaCheck — Everything in Reading Cards</title>'
        f'<style>{CSS}</style></head><body><main>'
        '<header><h1>NovaCheck: Everything in Reading Cards</h1>'
        f'<p class="intro"><strong>{count} short cards.</strong> One question at a time. '
        'All topics from the earlier documents are covered, with repeated points merged.</p>'
        '<p class="intro">Applicant-prepared SPII meeting material · 21 October 2026. '
        'Read the status on each card: existing features, proposed work and evidence gaps are different. '
        'Not an official funding decision or medical approval.</p></header>'
        '<nav aria-label="Card topics"><strong>Jump to a topic</strong><ol>'
        + "".join(contents) + '</ol></nav>'
        + "".join(rendered_groups)
        + '</main></body></html>'
    )
    size = len(html.encode("utf-8"))
    assert size < 5_242_880
    path = Path(__file__).with_name("novacheck-everything-reading-cards.html")
    path.write_text(html, encoding="utf-8")
    print(f"Built {path.name}: {count} cards, {len(GROUPS)} topics, {size:,} bytes; all cards <=85 words.")


if __name__ == "__main__":
    build()
