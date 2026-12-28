// node sim.js [spins=3000000] [folder with Rules.ts and Odds.ts]
// Plays the real rules without pictures and prints what the game gives back. Set TYPESCRIPT to a typescript.js if none is found.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os');
if (isMainThread) {
    const N = +process.argv[2] || 3e6, src = path.resolve(process.argv[3] || __dirname), K = Math.min(6, Math.max(1, os.cpus().length - 2));
    const find = () => {
        for (const p of [process.env.TYPESCRIPT, 'typescript']) try { if (p) return require(p); } catch { }
        const base = 'C:/ProgramData/cocos/editors/Creator';
        for (const v of fs.existsSync(base) ? fs.readdirSync(base) : [])
            try { return require(`${base}/${v}/resources/app.asar.unpacked/node_modules/typescript`); } catch { }
        throw Error('typescript not found: set TYPESCRIPT to the path of typescript.js');
    };
    const ts = find(), out = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-sim-'));
    for (const f of ['Rules', 'Odds'])
        fs.writeFileSync(path.join(out, f + '.js'), ts.transpileModule(fs.readFileSync(path.join(src, f + '.ts'), 'utf8'),
            { compilerOptions: { target: 'es2020', module: 'commonjs' } }).outputText);
    const t = {}; let left = K;
    for (let i = 0; i < K; i++)
        new Worker(__filename, { workerData: { n: Math.ceil(N / K), out } }).on('error', e => { throw e; }).on('message', m => {
            for (const k in m) t[k] = (t[k] || 0) + m[k];
            if (--left) return;
            fs.rmSync(out, { recursive: true });
            const p = (a, b) => (100 * a / b).toFixed(2) + '%';
            console.log(`RTP ${p(t.base + t.bon, t.n)} = lines ${p(t.base, t.n)} + bonus ${p(t.bon, t.n)}`);
            console.log(`a line pays in ${p(t.hit, t.n)} of spins; bonus 1 in ${(t.n / t.b).toFixed(1)}, average ${(t.bon / t.b).toFixed(1)} x bet, ${(t.rs / t.b).toFixed(1)} presses, full boards ${t.gr}`);
            for (const k of ['0', '1', '2', '01', '02', '12', '012'])
                if (t['c' + k]) console.log(`powers ${k.padEnd(3)} ${t['c' + k]} times, average ${(t['s' + k] / t['c' + k]).toFixed(1)} x bet`);
            for (let q = 0; t['p' + q]; q++)
                console.log(`buy ${q}: price ${t['p' + q] / K}, average ${(t['b' + q] / t.bn).toFixed(1)}, gives back ${p(t['b' + q] / t.bn, t['p' + q] / K)}`);
        });
} else {
    const R = require(path.join(workerData.out, 'Rules.js')), { Odds } = require(path.join(workerData.out, 'Odds.js'));
    const t = { n: 0, base: 0, bon: 0, hit: 0, b: 0, rs: 0, gr: 0, bn: 0 };
    const play = h => { let r = 0; while (!h.over) { h.step(); if (++r > 1e4) throw Error('a bonus never ends'); } return r; };
    for (let i = 0; i < workerData.n; i++) {
        t.n++;
        const s = R.spin(1);
        t.base += s.wins.reduce((a, w) => a + w.pay, 0);
        if (s.wins.length) t.hit++;
        if (!s.opens.length) continue;
        const h = new R.Hold(s.opens, s.coins), k = s.opens.join('');
        t.b++; t.rs += play(h); t.bon += h.total; t.gr += h.boards.filter(b => b.full).length;
        t['c' + k] = (t['c' + k] || 0) + 1; t['s' + k] = (t['s' + k] || 0) + h.total;
    }
    Odds.buy.forEach((o, q) => { t['p' + q] = o.price; t['b' + q] = 0; });
    for (let i = 0; i < 15000; i++) { t.bn++; Odds.buy.forEach((_, q) => { const h = R.buy(q); play(h); t['b' + q] += h.total; }); }
    parentPort.postMessage(t);
}
