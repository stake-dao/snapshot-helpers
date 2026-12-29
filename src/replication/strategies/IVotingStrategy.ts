import { TransactionReceipt } from "viem";
import { IProposalMessageForOperationChannel } from "../interfaces/IProposalMessageForOperationChannel";

export const MIN_GAS_LIMIT = BigInt("2000000");

/**
 * Gas limit for a vote transaction: MIN_GAS_LIMIT when the sender can pay for it, else the buffered estimate.
 * The voter contracts swallow a failed inner call, so a tight limit can succeed without recording the vote.
 * A node rejects a transaction whose gas limit * max fee exceeds the balance, whatever gas it really uses.
 */
export const voteGasLimit = (bufferedEstimate: bigint, maxFeePerGas: bigint, balance: bigint): bigint => {
    if (bufferedEstimate >= MIN_GAS_LIMIT || balance < MIN_GAS_LIMIT * maxFeePerGas) return bufferedEstimate;
    return MIN_GAS_LIMIT;
};

export interface IVotingStrategy {
    /**
     * Name of the protocol (for logging/debugging)
     */
    name: string;

    /**
     * Filters the global list of votes to return only those relevant to this protocol.
     */
    filterVotes(votes: IProposalMessageForOperationChannel[]): IProposalMessageForOperationChannel[];

    /**
     * Executes the transaction on-chain (e.g., via Safe Module).
     * Returns the receipt, or undefined/null if failed/not needed.
     */
    execute(votes: IProposalMessageForOperationChannel[]): Promise<TransactionReceipt | undefined | null>;

    /**
     * Verifies if the votes were successfully cast on-chain (after the TX).
     */
    verify(votes: IProposalMessageForOperationChannel[]): Promise<boolean>;

    /**
     * Formats the success message for Telegram.
     * Logic is specific because args (yea/nay/amounts) differ per protocol.
     */
    formatSuccessMessage(votes: IProposalMessageForOperationChannel[], txHash: string): string;
}