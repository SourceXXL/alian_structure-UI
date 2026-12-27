import * as StellarSdk from "@stellar/stellar-sdk";
import { ResourceMetrics } from "../db/types";
import { StellarNetwork } from "../types";
import { STELLAR_NETWORKS } from "../stellar-constants";
import {
  DecodedSorobanEvent,
  SimulationResponseLike,
  SorobanContractArg,
  extractSimulationReturnValue,
  isDiagnosticEventLike,
  isRawSorobanEvent,
} from "./types";

/**
 * Soroban Simulation Engine for testing contracts
 */
export class SorobanTestingEngine {
  private server: StellarSdk.rpc.Server;
  private networkPassphrase: string;

  constructor(network: StellarNetwork) {
    const config = STELLAR_NETWORKS[network];
    const rpcUrl =
      config.rpcUrl || config.horizonUrl.replace("horizon", "soroban-rpc");
    this.server = new StellarSdk.rpc.Server(rpcUrl);
    this.networkPassphrase = config.networkPassphrase;
  }

  /**
   * Simulate a contract invocation to get resource metrics and results
   */
  async simulateInvocation(
    contractId: string,
    functionName: string,
    args: SorobanContractArg[] = [],
    invokerAddress: string = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF", // Mock address
  ): Promise<{
    result: unknown;
    metrics: ResourceMetrics;
    events: Array<DecodedSorobanEvent | unknown>;
    logs: string[];
    rawResponse: StellarSdk.rpc.Api.SimulateTransactionSuccessResponse;
  }> {
    try {
      // Mock account for simulation
      const account = new StellarSdk.Account(invokerAddress, "0");

      // Build the contract invocation
      const contract = new StellarSdk.Contract(contractId);
      const tx = new StellarSdk.TransactionBuilder(account, {
        fee: "100",
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation(contract.call(functionName, ...this.prepareArgs(args)))
        .setTimeout(StellarSdk.TimeoutInfinite)
        .build();

      const response = await this.server.simulateTransaction(tx);

      if (StellarSdk.rpc.Api.isSimulationSuccess(response)) {
        const simResponse = response as StellarSdk.rpc.Api.SimulateTransactionSuccessResponse &
          SimulationResponseLike;
        const xdrResult = extractSimulationReturnValue(simResponse);
        const decodedResult = this.decodeScVal(xdrResult);

        const metrics = this.extractMetrics(simResponse);
        const rawEvents: unknown[] = Array.isArray(simResponse.events)
          ? simResponse.events
          : [];

        return {
          result: decodedResult,
          metrics,
          events: rawEvents.map((e: unknown) => this.decodeEvent(e)),
          logs: rawEvents
            .filter(isDiagnosticEventLike)
            .map((e) => e.type), // Simple log extraction
          rawResponse: response,
        };
      } else if (StellarSdk.rpc.Api.isSimulationError(response)) {
        throw new Error(`Simulation failed: ${response.error}`);
      } else {
        throw new Error("Simulation returned unknown status");
      }
    } catch (error: unknown) {
      console.error("Soroban Simulation Error:", error);
      throw error;
    }
  }

  /**
   * Extract resource metrics from simulation response
   */
  private extractMetrics(response: SimulationResponseLike): ResourceMetrics {
    // In SDK 14, minResourceFee is in stroops
    const costXlm = (Number(response.minResourceFee || 0) / 10000000).toFixed(
      7,
    );

    // Default metrics if not explicitly provided in response
    return {
      cpuInstructions: 0,
      ramBytes: 0,
      ledgerReadBytes: 0,
      ledgerWriteBytes: 0,
      readCount: 0,
      writeCount: 0,
      costXlm,
    };
  }

  /**
   * Helper to prepare arguments for contract call
   */
  private prepareArgs(args: SorobanContractArg[]): StellarSdk.xdr.ScVal[] {
    // This is a simplified version. A real one would use the contract's spec (Wasm/IDL)
    return args.map((arg) => {
      if (typeof arg === "string") return StellarSdk.nativeToScVal(arg);
      if (typeof arg === "number") return StellarSdk.nativeToScVal(arg);
      if (typeof arg === "boolean") return StellarSdk.nativeToScVal(arg);
      return StellarSdk.nativeToScVal(arg);
    });
  }

  /**
   * Simple ScVal decoder
   */
  private decodeScVal(scVal: StellarSdk.xdr.ScVal): unknown {
    return StellarSdk.scValToNative(scVal);
  }

  /**
   * Decode contract events
   */
  private decodeEvent(event: unknown): DecodedSorobanEvent | unknown {
    if (!isRawSorobanEvent(event)) {
      return event;
    }

    try {
      return {
        type: event.type,
        contractId: event.contractId,
        topics: (event.topic ?? []).map((t: string) =>
          StellarSdk.scValToNative(StellarSdk.xdr.ScVal.fromXDR(t, "base64")),
        ),
        value:
          typeof event.value === "string"
            ? StellarSdk.scValToNative(
                StellarSdk.xdr.ScVal.fromXDR(event.value, "base64"),
              )
            : event.value,
      };
    } catch {
      return event;
    }
  }

  /**
   * Calculate Quality Score based on efficiency
   */
  calculateQualityScore(metrics: ResourceMetrics): number {
    let score = 100;

    // Penalize high resource usage (arbitrary thresholds for demonstration)
    if (metrics.cpuInstructions > 1000000) score -= 10;
    if (metrics.ramBytes > 500000) score -= 10;
    if (parseFloat(metrics.costXlm) > 0.1) score -= 20;

    return Math.max(0, score);
  }
}
