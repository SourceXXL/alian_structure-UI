import * as StellarSdk from "@stellar/stellar-sdk";
import { StellarNetwork, SorobanEvent } from "../types";
import { STELLAR_NETWORKS } from "../stellar-constants";

/**
 * Utility to subscribe to contract events via Horizon
 */
export class SorobanEventManager {
    private server: StellarSdk.Horizon.Server;

    constructor(network: StellarNetwork) {
        this.server = new StellarSdk.Horizon.Server(STELLAR_NETWORKS[network].horizonUrl);
    }

    /**
     * Listen for events on a specific contract
     */
    subscribeToContractEvents(
        contractId: string,
        onEvent: (event: SorobanEvent) => void
    ): () => void {
        // Horizon event streaming for transactions involving the contract
        const closeStream = this.server
            .transactions()
            .forAccount(contractId) // Soroban contracts are also accounts
            .cursor("now")
            .stream({
                onmessage: (tx: StellarSdk.Horizon.ServerApi.TransactionRecord) => {
                    // Parse transaction meta to find Soroban events
                    try {
                        if (tx.result_meta_xdr) {
                            const meta = StellarSdk.xdr.TransactionMeta.fromXDR(tx.result_meta_xdr, "base64");
                            // In newer SDKs, meta for Soroban is often in v3
                            const v3 = meta.switch() === 3 ? meta.v3() : undefined;
                            const sorobanMeta = v3?.sorobanMeta();
                            if (sorobanMeta) {
                                const events = sorobanMeta.events() || [];
                                events.forEach((e: StellarSdk.xdr.ContractEvent) => {
                                    const isContract = e.type().name === "contract";
                                    const eventBody = isContract ? e.body().v0() : undefined;
                                    onEvent({
                                        type: "contract_event",
                                        contractId: contractId,
                                        topics: eventBody
                                            ? eventBody.topics().map((t: StellarSdk.xdr.ScVal) => StellarSdk.scValToNative(t))
                                            : [],
                                        value: eventBody ? StellarSdk.scValToNative(eventBody.data()) : null,
                                    });
                                });
                            }
                        }
                    } catch (e: unknown) {
                        console.error("Error parsing Soroban events from transaction:", e);
                    }
                },
                onerror: (err: unknown) => {
                    console.error("Event stream error:", err);
                },
            });

        return closeStream;
    }
}
