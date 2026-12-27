import * as StellarSdk from "@stellar/stellar-sdk";

/**
 * Primitive and recursive native values converted to/from Soroban ScVal.
 */
export type ScValNative =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | Uint8Array
  | Buffer
  | StellarSdk.Address
  | StellarSdk.xdr.ScVal
  | ScValNative[]
  | { [key: string]: ScValNative };

/**
 * Alias for arguments passed into Soroban contract invocations.
 */
export type SorobanContractArg = ScValNative;

/**
 * JSON contract specification shapes consumed by SorobanSpecLoader.
 */
export interface SorobanSpecInputJson {
  name: string;
  type: string;
}

export interface SorobanSpecFunctionJson {
  name: string;
  inputs?: SorobanSpecInputJson[];
  output?: string;
}

export interface SorobanContractSpecJson {
  name?: string;
  functions?: SorobanSpecFunctionJson[];
}

/**
 * Optional cost breakdown present on legacy simulation payloads.
 */
export interface SimulationCost {
  cpuInsns?: string | number;
  memBytes?: string | number;
}

/**
 * Raw host-function result entry present on legacy simulation payloads.
 */
export interface RawSimulationResultEntry {
  xdr: string;
}

/**
 * Combined structural view covering both parsed SDK v14 responses and legacy
 * raw simulation payloads returned by older RPC nodes and test mocks.
 */
export interface SimulationResponseLike {
  results?: RawSimulationResultEntry[];
  result?: StellarSdk.rpc.Api.SimulateHostFunctionResult;
  minResourceFee?: string | number;
  cost?: SimulationCost;
  events?: unknown[];
  error?: string;
}

/**
 * Narrowed representation of a JSON-RPC / Soroban error object.
 */
export interface SorobanRpcErrorResponse {
  code?: number;
  message?: string;
  data?: unknown;
}

/**
 * Raw contract/diagnostic event shape returned before XDR decoding.
 */
export interface RawSorobanEvent {
  type?: string;
  contractId?: string;
  topic?: string[];
  value?: string;
}

/**
 * Decoded Soroban event returned by SorobanTestingEngine.
 */
export interface DecodedSorobanEvent {
  type?: string;
  contractId?: string;
  topics: unknown[];
  value: unknown;
}

/**
 * Structural type guard for Soroban RPC / SDK errors.
 * Note: @stellar/stellar-sdk v14.6.1 does not export `isSdkError`, so error
 * objects are validated structurally at the boundary.
 */
export function isSorobanError(
  error: unknown
): error is SorobanRpcErrorResponse {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  if (error instanceof Error) {
    return true;
  }

  const candidate = error as Record<string, unknown>;
  const hasMessage = typeof candidate.message === "string";
  const hasNumericCode = typeof candidate.code === "number";

  return hasMessage || hasNumericCode;
}

/**
 * Extract a message string from an unknown caught value without unsafe casts.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "string") {
    return error.length > 0 ? error : fallback;
  }

  if (
    isSorobanError(error) &&
    typeof error.message === "string" &&
    error.message.length > 0
  ) {
    return error.message;
  }

  return fallback;
}

/**
 * Guard for legacy raw event objects carrying base64 XDR topic/value fields.
 */
export function isRawSorobanEvent(event: unknown): event is RawSorobanEvent {
  if (typeof event !== "object" || event === null) {
    return false;
  }

  const candidate = event as Record<string, unknown>;
  if ("topic" in candidate && candidate.topic !== undefined) {
    if (
      !Array.isArray(candidate.topic) ||
      !candidate.topic.every((topic) => typeof topic === "string")
    ) {
      return false;
    }
  }

  return "topic" in candidate || "value" in candidate;
}

/**
 * Guard for event entries tagged as diagnostic logs.
 */
export function isDiagnosticEventLike(
  event: unknown
): event is { type: "diagnostic" } {
  return (
    typeof event === "object" &&
    event !== null &&
    "type" in event &&
    (event as Record<string, unknown>).type === "diagnostic"
  );
}

/**
 * Narrow a simulation response to extract the return ScVal from either a
 * legacy raw `results[0].xdr` entry or an SDK v14 `result.retval` field.
 */
export function extractSimulationReturnValue(
  response: SimulationResponseLike
): StellarSdk.xdr.ScVal {
  const rawEntry = response.results?.[0];
  if (rawEntry && typeof rawEntry.xdr === "string") {
    return StellarSdk.xdr.ScVal.fromXDR(rawEntry.xdr, "base64");
  }

  if (response.result?.retval) {
    return response.result.retval;
  }

  throw new Error("Simulation succeeded without a return value");
}
