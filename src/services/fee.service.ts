export function calculateFee(amount: number): number {
    if (!Number.isFinite(amount)) {
        throw new Error("Amount must be a valid number");
    }

    if (amount < 10 || amount > 1000) {
        throw new Error("Amount must be between USD 10 and USD 1000");
    }

    const feeInCents = Math.round(amount * 3);

    const minimumFeeInCents = 200;

    return Math.max(feeInCents, minimumFeeInCents) / 100;
}