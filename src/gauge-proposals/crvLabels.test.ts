import assert from "node:assert";
import axios from "axios";
import { CrvCreateProposal } from "./protocols/CrvCreateProposal";

process.env.DATA_HUB_URL = "http://hub.test";

const address = (byte: string) => `0x${byte.repeat(20)}`;
const target = "0x26f7786de3e6d9bd…4a";
const gauge = (byte: string, symbols: string[], extra = {}) => ({
    name: "", pool: address("99"), chainId: 1, gauge: address(byte), isKilled: false,
    coins: symbols.map((symbol) => ({ symbol })), ...extra,
});

const gauges = [
    gauge("a1", ["crvUSD", "0xBTC-f"]),
    gauge("a2", ["wstETH", "crvUSD"], { name: "Curve Lending" }),
    gauge("a3", ["USDC"], { chainId: 42161 }),
    // Unreadable: the address no longer stands out from the coin symbols.
    gauge("b1", [`X - ${target}`, "crvUSD"]),
    gauge("b2", [`X) - ${target}`, "crvUSD"], { name: "Curve Lending" }),
    gauge("b3", [` ${target}`], { chainId: 42161 }), // "arbitrum-" supplies the dash
    gauge("b4", ["A\nB"]),
    gauge("b5", ["Paste"]),
];

(globalThis as any).fetch = async (url: string) =>
    new Response(JSON.stringify(url.includes("chainlist")
        ? [{ isTestnet: false, chainId: 42161, chainSlug: "arbitrum" }]
        : { gauges }));

const alerts: string[] = [];
(axios as any).post = async (_url: string, payload: { text: string }) => {
    alerts.push(payload.text);
    return { data: {} };
};

const main = async () => {
    const labels: string[] = await (new CrvCreateProposal() as any).getGauges(0);
    assert.deepStrictEqual(labels, [
        "crvUSD+0xBTC-f (0x9999…9999) - 0xa1a1a1a1a1a1a1a…a1",
        "Lending: Borrow crvUSD (wstETH collateral) (0x9999…9999) - 0xa2a2a2a2a2a2a2a…a2",
        "arbitrum-USDC (0x9999…9999) - 0xa3a3a3a3a3a3a3a…a3",
    ]);
    // One alert per refused gauge, by address, without its symbols.
    assert.deepStrictEqual(alerts.map((text) => text.match(/Gauge (0x\w{40}) /)?.[1]), ["b1", "b2", "b3", "b4", "b5"].map(address));
    assert.ok(!alerts.some((text) => text.includes(target)));
    console.log("crvLabels.test.ts: all assertions passed");
};

main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
