import * as StellarSdk from "@stellar/stellar-sdk";
import { getHumanReadableError } from "../../lib/soroban/errors";
import {
  extractSimulationReturnValue,
  getErrorMessage,
  isDiagnosticEventLike,
  isRawSorobanEvent,
  isSorobanError,
} from "../../lib/soroban/types";

describe("Soroban type guards and error helpers", () => {
  describe("isSorobanError", () => {
    it("returns true for Error instances and RPC error objects", () => {
      expect(isSorobanError(new Error("boom"))).toBe(true);
      expect(isSorobanError({ code: -32600, message: "Invalid request" })).toBe(true);
      expect(isSorobanError({ message: "RPC failure" })).toBe(true);
      expect(isSorobanError({ code: 400 })).toBe(true);
    });

    it("returns false for primitives and unrelated objects", () => {
      expect(isSorobanError(null)).toBe(false);
      expect(isSorobanError(undefined)).toBe(false);
      expect(isSorobanError("error string")).toBe(false);
      expect(isSorobanError(42)).toBe(false);
      expect(isSorobanError({})).toBe(false);
      expect(isSorobanError({ message: 123, code: "bad" })).toBe(false);
    });
  });

  describe("getErrorMessage", () => {
    it("extracts messages from strings and error objects with fallback", () => {
      expect(getErrorMessage("explicit error", "fallback")).toBe("explicit error");
      expect(getErrorMessage("", "fallback")).toBe("fallback");
      expect(getErrorMessage(new Error("boom"), "fallback")).toBe("boom");
      expect(getErrorMessage({ code: 500, message: "rpc down" }, "fallback")).toBe("rpc down");
      expect(getErrorMessage({ code: 500 }, "fallback")).toBe("fallback");
      expect(getErrorMessage(null, "fallback")).toBe("fallback");
    });
  });

  describe("getHumanReadableError", () => {
    it("maps known messages and handles unknown inputs safely", () => {
      expect(getHumanReadableError(new Error("User rejected signing"))).toBe(
        "Transaction was cancelled by the user.",
      );
      expect(getHumanReadableError({ message: "Simulation failed: bad args" })).toBe(
        "Contract simulation failed. This usually means the contract execution would trigger an assertion or error with current parameters.",
      );
      expect(getHumanReadableError("Insufficient balance")).toBe(
        "Your account does not have enough XLM to cover the transaction fees.",
      );
      expect(getHumanReadableError("HostError: trap")).toBe(
        "The Soroban host encountered an error. Check contract logs for details.",
      );
      expect(getHumanReadableError(undefined)).toBe(
        "An unexpected error occurred during contract interaction.",
      );
      expect(getHumanReadableError(404)).toBe("404");
    });
  });

  describe("event and simulation guards", () => {
    it("narrows raw events and diagnostic events", () => {
      expect(isRawSorobanEvent({ topic: ["abc"], value: "def" })).toBe(true);
      expect(isRawSorobanEvent({ value: "def" })).toBe(true);
      expect(isRawSorobanEvent({ topic: [123] })).toBe(false);
      expect(isRawSorobanEvent(null)).toBe(false);
      expect(isRawSorobanEvent({})).toBe(false);

      expect(isDiagnosticEventLike({ type: "diagnostic" })).toBe(true);
      expect(isDiagnosticEventLike({ type: "contract" })).toBe(false);
      expect(isDiagnosticEventLike(null)).toBe(false);
    });

    it("extracts simulation return value from legacy and SDK v14 shapes", () => {
      const scVal = StellarSdk.nativeToScVal(7);
      const encoded = scVal.toXDR("base64");

      expect(
        StellarSdk.scValToNative(
          extractSimulationReturnValue({ results: [{ xdr: encoded }] }),
        ),
      ).toBe(BigInt(7));

      expect(
        StellarSdk.scValToNative(
          extractSimulationReturnValue({
            result: { auth: [], retval: scVal },
          }),
        ),
      ).toBe(BigInt(7));

      expect(() => extractSimulationReturnValue({})).toThrow(
        "Simulation succeeded without a return value",
      );
    });
  });
});
