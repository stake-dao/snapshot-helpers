import assert from "node:assert";

const BOT = "0xb4542526AfeE2FdA1D584213D1521272a398B42a";
const ADMIN = "0x2949C8B8522B3e096DEeB8865fccc17c64f20CC0";
const OUTSIDER = "0x000000000000000000000000000000000000dEaD";
// The hub returns checksummed authors but roles in the case typed by the admin.
const space = { id: "sd-yieldbasis.eth", admins: [ADMIN.toLowerCase()], members: [BOT.toLowerCase()] };

let proposals: any[] = [];
(globalThis as any).fetch = async () =>
    new Response(JSON.stringify({ data: { proposals } }), { headers: { "content-type": "application/json" } });

const main = async () => {
    // Loaded after the stub: request.ts captures fetch at import time.
    const { fetchSDProposal } = await import("./request");
    const { fetchActiveProposalsInSpace } = await import("./snapshotUtils");
    const titles = (list: { title: string }[]) => list.map((p) => p.title);

    proposals = [
        { title: "forged", author: OUTSIDER, space },
        { title: "bot", author: BOT, space },
        { title: "admin", author: ADMIN, space },
    ];
    assert.deepStrictEqual(titles(await fetchSDProposal({ space: space.id })), ["bot", "admin"]);
    assert.deepStrictEqual(titles(await fetchActiveProposalsInSpace(space.id)), ["bot", "admin"]);

    // Without roles, dropping our own proposals would make the mirror create them again.
    proposals = [{ title: "bot", author: BOT, space: { id: space.id, admins: null, members: null } }];
    await assert.rejects(() => fetchSDProposal({ space: space.id }));

    console.log("authors.test.ts: all assertions passed");
};

main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
});
