// verifier-ui/src/app/types.ts

export type VerificationStatus =
    | "VERIFIED_INTACT"
    | "TAMPERED"
    | "UNSIGNED"
    | "UNVERIFIABLE"
    | "UNSUPPORTED";

export type VerificationReason =
    | "UNSUPPORTED_MIME"
    | "C2PA_PARSE_ERROR"
    | "C2PA_REMOTE_MANIFEST"
    | "C2PA_NO_MANIFEST"
    | "WASM_INIT_FAILED"
    | "UNEXPECTED_ERROR";

export type OutputFormat = 
    | "HUMAN" 
    | "JSON_PRETTY" 
    | "JSON_COMPACT" 
    | "JSONL"
    | "CSV"
    | "HTML"
    | "MD";

export type ResultsLayout = "cards" | "list";

export type CheckResult =
    | "pass"
    | "fail"
    | "warn";

export type VerificationCheck =
{
    type: "c2pa_integrity";
    result: CheckResult;
};

export type VerificationWarning =
{
    type: string;
    message: string;
};

// --- Schema 1.1 context, derived by verifier-core from the SDK manifest report ---

export type CheckOutcome = "passed" | "failed" | "mixed" | "not_reported";
export type PolicyOutcome = "recognized" | "not_accepted" | "mixed" | "not_reported";

export type ValidationEvidence =
{
    code: string;
    location: string | null;
    explanation: string | null;
    category: "success" | "informational" | "failure" | "unspecified";
    scope: "active" | "ingredient" | "unscoped";
};

export type CheckSummary =
{
    binding: CheckOutcome;
    signature: CheckOutcome;
    timestamp: CheckOutcome;
    credential: PolicyOutcome;
    timestamp_authority: PolicyOutcome;
};

export type Validation = CheckSummary & { evidence: ValidationEvidence[] };

export type SignerInfo =
{
    common_name: string | null;
    issuer: string | null;
    cert_serial_number: string | null;
    time: string | null;
    alg: string | null;
};

/** Supplied chain facts; acceptance is reported in `validation.credential`. */
export type CertificateInfo =
{
    subject: string;
    issuer: string;
    common_name: string | null;
    organization: string | null;
    issuer_common_name: string | null;
    serial_number: string;
    not_before: string;
    not_after: string;
    is_ca: boolean;
};

export type Certificates = { chain: CertificateInfo[] };

/** Decoded from CAWG identity assertions; never confirmed by the verifier. */
export type ReportedIdentity =
{
    type: string | null;
    name: string | null;
    username: string | null;
    uri: string | null;
    method: string | null;
    provider_id: string | null;
    provider_name: string | null;
    verified_at: string | null;
};

export type IdentityClaim =
{
    label: string;
    sig_type: string | null;
    issuer: string | null;
    valid_from: string | null;
    identities: ReportedIdentity[];
    certificate: CertificateInfo | null;
};

export type HistoryAction = { code: string; when: string | null; tool: string | null; actors: string[] };

export type HistoryRecord =
{
    id: string;
    relationship: "current" | "previous" | "source";
    available: boolean;
    title: string | null;
    signer: string | null;
    issuer: string | null;
    signing_time: string | null;
    recording_tool: string | null;
    actions: HistoryAction[];
    validation: CheckSummary;
};

export type VerificationResult =
{
    schema_version: string;
    media_type: string | null;

    status: VerificationStatus;
    reason: VerificationReason | null;

    byte_length: number;
    manifest_json: string | null;

    // --- Section 6 schema plumbing (always present) ---
    checks: VerificationCheck[];
    warnings: VerificationWarning[];

    // --- Reported provenance context (schema 1.1; null/empty when absent) ---
    signer: SignerInfo | null;
    certificates: Certificates | null;
    assertions: unknown[] | null;
    identities: IdentityClaim[];
    validation: Validation | null;
    history: HistoryRecord[];
};

export type OutputRecord = VerificationResult &
{
    path: string;
};

export type StagedFile =
{
    id: string;
    file: File;
    path: string;
};

export type RunInputCounts =
{
    staged_total: number;
    accepted: number;
    skipped_unsupported: number;
    skipped_too_large: number;
    skipped_limit_exceeded: number;
    accepted_total_bytes: number;
};

export type RunViewSnapshot =
{
    selected_statuses: VerificationStatus[]; // snapshot at time of run
    sort_mode: string; // keep string until sort controller exposes a typed mode
};

export type RunSnapshot =
{
    run_id: string;
    created_at_utc: string;

    schema_version: "1.2";
    ui_version?: string;

    input: RunInputCounts;
    view: RunViewSnapshot;

    results: OutputRecord[];
};
