/* "Our measurements" section of a GPU page, read from src/data/measured/<gpu>.json.
   The JSON is generated from the benchmark script's HTML report by scripts/report-to-json.py.
   Layout follows that report: hardware card, then 01 LLM · 02 transcoding · 03 rendering · 04 image generation,
   each with a chart, the full table and the skipped / failed list. Suspicious numbers stay visible, marked "unverified". */
import { useLang } from '../i18n.jsx';
import { St } from '../ui.jsx';

const FILES = import.meta.glob('../data/measured/*.json', { eager: true, import: 'default' });
const BY_GPU = Object.fromEntries(Object.values(FILES).map((d) => [d.run.gpu, d]));
export const measuredOf = (id) => BY_GPU[id] || null;

const n = (v, d = 1) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const gb = (mib) => n(mib / 1024, 1) + ' GB';
const MISSING = { 'software versions': ['software versions', '软件版本'], 'plan CPU / RAM': ['plan CPU and RAM', '套餐 CPU 和内存'], 'input / output token counts': ['input and output token counts', '输入输出 token 数'], 'number of runs': ['number of runs', '重复次数'] };

function Flag({ k }) {
  const { tr } = useLang();
  const t = { cpu: tr('Unverified: may be partly on CPU', '待核实：可能部分跑在 CPU 上'), wait: tr('First token over 10 s', '首 token 超过 10 秒'), power: tr('Unverified power', '功耗待核实') }[k];
  return <span className={'ms-flag' + (k === 'wait' ? ' q' : '')}>{t}</span>;
}

/* Horizontal bars, one row per item: [label, value, unit, flagged?] */
function Bars({ rows, title, note }) {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <figure className="ms-chart"><figcaption>{title}</figcaption>
      {rows.map(([l, v, u, f, c], i) => (
        <div className={'ms-bar' + (f ? ' dim' : '')} key={i}><span className="l">{l}</span>
          <span className="b"><i className={c || ''} style={{ width: Math.max(2, v / max * 100) + '%' }} /></span><span className="v">{n(v, v < 100 ? 2 : 1)} {u}</span></div>
      ))}
      {note && rows.some((r) => r[3]) && <p className="ms-note" style={{ margin: 0 }}><span className="ms-key" /> {note}</p>}
    </figure>
  );
}

function Skipped({ rows }) {
  const { tr } = useLang();
  if (!rows.length) return null;
  const why = (r) => {
    const m = r.reason.match(/Requires VRAM>=(\d+)GB & CC>=([\d.]+)/);
    if (m) return tr(`Needs ≥ ${m[1]} GB VRAM and CC ≥ ${m[2]}`, `需要显存 ≥ ${m[1]} GB、CC ≥ ${m[2]}`);
    if (/GatedRepo/.test(r.reason)) return tr('Download refused: the model page requires accepting its terms (test setup, not the card)', '下载被拒：模型页要求先同意协议（测试环境问题，不是卡的限制）');
    if (/out of memory/i.test(r.reason)) return tr('Ran out of GPU memory', '显存不够，运行中爆显存');
    if (/failed to become healthy/.test(r.reason)) return tr('vLLM container did not start; cause not recorded', 'vLLM 容器没能启动，原因没有记录');
    return r.reason;
  };
  const failed = rows.filter((r) => r.status !== 'skipped').length;
  return (
    <details className="ms-more"><summary>{failed ? tr(`Skipped or failed: ${rows.length} (${failed} failed while running)`, `跳过或失败：${rows.length} 项（运行中失败 ${failed} 项）`) : tr(`Skipped: ${rows.length}`, `跳过：${rows.length} 项`)}</summary>
      <div className="ms-tw"><table className="t ms-t"><thead><tr><th>{tr('Engine', '引擎')}</th><th>{tr('Model / target', '模型 / 目标')}</th><th>{tr('Status', '状态')}</th><th>{tr('Reason', '原因')}</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td className="m">{r.engine}</td><td className="m">{r.target}</td><td>{r.status === 'skipped' ? tr('Skipped', '跳过') : <span className="ms-flag">{tr('Failed', '失败')}</span>}</td><td className="ms-why">{why(r)}</td></tr>)}</tbody></table></div>
      <p className="ms-note">{tr('Skipped = the test script did not run it because the card is below the memory or CUDA threshold; it was not attempted.', '跳过 = 测试脚本判断这张卡显存或 CUDA 版本不够，没有实际运行。')}</p>
    </details>
  );
}

export default function Measured({ d, name }) {
  const { tr, lang } = useLang();
  const r = d.run, zh = lang === 'zh';
  const models = [...new Set(d.llm.map((x) => x.model))];
  const one = models.map((m) => d.llm.find((x) => x.model === m && x.conc === 1)).filter(Boolean).sort((a, b) => b.tok_s - a.tok_s);
  const clean = one.filter((x) => !x.flags.length);
  const rank = Object.fromEntries(one.map((x, i) => [x.model, i]));
  const llm = [...d.llm].sort((a, b) => rank[a.model] - rank[b.model] || a.conc - b.conc);
  const top = d.llm.find((x) => x.model === clean[0].model && x.conc === 32);
  const h264 = d.nvenc.filter((x) => x.res === '1080p60' && x.codec === 'h264_nvenc');
  const rtMax = (p) => Math.max(0, ...h264.filter((x) => x.preset === p && x.rt >= 1).map((x) => x.streams));
  const k4 = d.nvenc.find((x) => x.res === '4K60' && x.codec === 'h264_nvenc' && x.preset === 'p1');
  const bl = d.blender[0], cu = d.comfyui;
  const needs = d.llm_skipped.filter((x) => x.engine === 'ollama').map((x) => +((x.reason.match(/VRAM>=(\d+)/) || [])[1] || 0)).filter(Boolean);
  const miss = (r.missing || []).map((k) => (MISSING[k] ? MISSING[k][zh ? 1 : 0] : k)).join(zh ? '、' : ', ');

  return (
    <section className="dsec" id="d-meas"><div className="dgrid">
      <div><h2>{tr('Our measurements', '我们的实测')}</h2>
        <p className="pm-lede">{tr(`Run by our automated benchmark script on a ${name} in our data centre, ${r.date}.`, `我们的自动测试脚本在自己机房的 ${name} 上运行，${r.date}。`)}</p>
        <div style={{ marginTop: 12 }}><St t="dbm" /></div>
        <nav className="ms-toc" aria-label={tr('Measurements', '实测目录')}>
          <a href="#ms-llm">01 {tr('Text generation', '文本生成')}</a><a href="#ms-enc">02 {tr('Transcoding', '转码')}</a><a href="#ms-render">03 {tr('3D rendering', '3D 渲染')}</a><a href="#ms-img">04 {tr('Image generation', '生图')}</a>
        </nav>
      </div>
      <div className="ms">
        <div className="panel ms-hw">
          <b>{name}</b>
          <span>{tr('VRAM', '显存')} <b>{r.vram_gb} GB</b></span><span>CUDA CC <b>{r.cc}</b></span><span>{tr('Driver', '驱动')} <b>{r.driver}</b></span><span>{tr('Power limit', '功耗上限')} <b>{n(r.power_limit_w, 0)} W</b></span><span>{tr('Engines', '硬件单元')} <b>{r.caps}</b></span>
          {miss && <p className="ms-note" style={{ flexBasis: '100%', margin: 0 }}>{tr(`Not yet recorded for this run: ${miss}.`, `这次测试还没记录：${miss}。`)}</p>}
        </div>

        <div className="panel ms-blk" id="ms-llm">
          <h3>01 · {tr(`Which LLMs run on the ${name}, and how fast?`, `${name} 能跑哪些大模型，多快？`)}</h3>
          <p className="ms-ans">{tr(`${clean.map((x) => `${x.model} ${n(x.tok_s, 0)} tok/s`).join(', ')} for one user (Ollama, 4-bit). Larger Ollama models (the script requires ≥ ${Math.min(...needs)} GB) were skipped, and no vLLM model ran.`, `单用户：${clean.map((x) => `${x.model} ${n(x.tok_s, 0)} tok/s`).join('，')}（Ollama，4-bit 量化）。更大的 Ollama 模型（脚本要求 ≥ ${Math.min(...needs)} GB）被跳过，vLLM 一个也没跑成。`)}</p>
          <Bars note={tr('Striped = unverified, may be partly on CPU', '斜纹 = 待核实，可能部分跑在 CPU 上')} title={tr('Output speed, 1 user (blue) vs 32 at once (dark) · Ollama', '输出速度：1 个用户（蓝）vs 32 个同时（深色）· Ollama')} rows={one.flatMap((x) => { const m = d.llm.find((y) => y.model === x.model && y.conc === 32); return [[`${x.model} · 1`, x.tok_s, 'tok/s', x.flags.length], ...(m ? [[`${x.model} · 32`, m.tok_s, 'tok/s', m.flags.includes('cpu'), 'alt']] : [])]; })} />
          <p className="ms-note">{tr(`With 32 requests at once, ${top.model} puts out ${n(top.tok_s, 0)} tok/s in total, but each user gets only ${n(top.tok_s_user, 1)} tok/s and waits ${n(top.ttft_ms / 1000, 1)} s on average for the first token. Ollama's parallel setting was not recorded, and vLLM did not start on this card.`, `32 个请求同时进来：${top.model} 总输出 ${n(top.tok_s, 0)} tok/s，但每个用户只有 ${n(top.tok_s_user, 1)} tok/s，首 token 平均要等 ${n(top.ttft_ms / 1000, 1)} 秒。Ollama 的并行设置没有记录；vLLM 在这张卡上没能启动。`)}</p>
          <details className="ms-more"><summary>{tr(`All ${d.llm.length} LLM results (concurrency 1–32)`, `全部 ${d.llm.length} 条大模型结果（并发 1–32）`)}</summary>
            <div className="ms-tw"><table className="t ms-t"><thead><tr><th>{tr('Model', '模型')}</th><th>{tr('Quant', '量化')}</th><th className="num">{tr('Users', '并发')}</th><th className="num">{tr('Total', '总吞吐')}</th><th className="num">{tr('Per user', '每用户')}</th><th className="num">{tr('First token', '首 token')}</th><th className="num">P99</th><th className="num">{tr('Peak VRAM', '峰值显存')}</th><th className="num">{tr('Avg power', '平均功耗')}{d.power_suspect.llm && ' *'}</th><th>{tr('Note', '备注')}</th></tr></thead>
              <tbody>{llm.map((x, i) => <tr key={i}><td className="m">{x.model}</td><td className="m">{x.quant}</td><td className="num m">{x.conc}</td><td className="num m"><b>{n(x.tok_s, 2)}</b></td><td className="num m">{n(x.tok_s_user, 2)}</td><td className="num m">{n(x.ttft_ms / 1000, 2)} s</td><td className="num m">{n(x.ttft_p99_ms / 1000, 2)} s</td><td className="num m">{gb(x.peak_mib)}</td><td className="num m">{n(x.power_w, 1)} W</td><td>{x.flags.includes('cpu') && <Flag k="cpu" />}{x.ttft_ms > 10000 && <Flag k="wait" />}</td></tr>)}</tbody></table></div>
            <p className="ms-note">{tr(`Ollama, context ${d.llm[0].ctx.toLocaleString('en-US')} tokens, tok/s = output tokens per second. “May be partly on CPU”: the model used about 15 GB of 16 GB and the CPU/GPU split was not recorded. * Power is unverified: every concurrency level of a model shows the same average, so it was probably sampled once.`, `Ollama，上下文 ${d.llm[0].ctx.toLocaleString('en-US')} token，tok/s 指每秒输出 token 数。"可能部分跑在 CPU 上"：模型占了约 15 GB / 16 GB，没有记录 CPU/GPU 占比。* 功耗待核实：同一模型各并发档的平均功耗完全一样，可能只采样了一次。`)}</p>
          </details>
          <Skipped rows={d.llm_skipped} />
        </div>

        <div className="panel ms-blk" id="ms-enc">
          <h3>02 · {tr(`How many live streams can the ${name} encode?`, `${name} 能实时转几路直播？`)}</h3>
          <p className="ms-ans">{tr(`Up to ${rtMax('p1')} streams of 1080p60 H.264 in real time (preset p1 or p3). Total throughput levels off at about ${n(Math.max(...h264.map((x) => x.fps_total)), 0)} fps. One 4K60 stream encodes at ${n(k4.rt, 2)}× real time.`, `1080p60 H.264 最多实时 ${rtMax('p1')} 路（p1 和 p3 预设都是）。总吞吐在约 ${n(Math.max(...h264.map((x) => x.fps_total)), 0)} fps 封顶。单路 4K60 编码速度是实时的 ${n(k4.rt, 2)} 倍。`)}</p>
          <Bars title={tr('1080p60 H.264 total throughput by number of streams', '1080p60 H.264 总吞吐（按路数）')} rows={h264.map((x) => [`${x.preset} · ${x.streams} ${tr(x.streams > 1 ? 'streams' : 'stream', '路')}`, x.fps_total, 'fps', false, x.preset === 'p3' ? 'alt' : ''])} />
          <details className="ms-more"><summary>{tr(`All ${d.nvenc.length} encoding results (H.264, HEVC, 4K)`, `全部 ${d.nvenc.length} 条编码结果（H.264、HEVC、4K）`)}</summary>
            <div className="ms-tw"><table className="t ms-t"><thead><tr><th>{tr('Resolution', '分辨率')}</th><th>{tr('Encoder', '编码器')}</th><th>{tr('Preset', '预设')}</th><th className="num">{tr('Streams', '路数')}</th><th className="num">{tr('Each', '每路')}</th><th className="num">{tr('Total', '总吞吐')}</th><th className="num">{tr('× real time', '实时倍速')}</th><th className="num">{tr('Peak VRAM', '峰值显存')}</th><th className="num">{tr('Avg power', '平均功耗')}</th></tr></thead>
              <tbody>{d.nvenc.map((x, i) => <tr key={i}><td className="m">{x.res}</td><td className="m">{x.codec}</td><td className="m">{x.preset}</td><td className="num m">{x.streams}</td><td className="num m">{n(x.fps_each, 1)} fps</td><td className="num m"><b>{n(x.fps_total, 1)}</b> fps</td><td className={'num m' + (x.rt < 1 ? ' ms-low' : '')}>{n(x.rt, 2)}×</td><td className="num m">{gb(x.peak_mib)}</td><td className="num m">{n(x.power_w, 1)} W</td></tr>)}</tbody></table></div>
            <p className="ms-note">{tr(`FFmpeg NVENC, ${d.nvenc[0].fmt} input, encode only. Real time = at least 60 fps per stream (1.00×). p1 is the fastest preset; p3 gives better quality.`, `FFmpeg NVENC，输入 ${d.nvenc[0].fmt}，只测编码。实时 = 每路至少 60 fps（1.00×）。p1 是最快的预设，p3 画质更好。`)}</p>
          </details>
        </div>

        {bl && <div className="panel ms-blk" id="ms-render">
          <h3>03 · {tr(`How fast does the ${name} render in Blender?`, `${name} 用 Blender 渲染多快？`)}</h3>
          <p className="ms-ans">{tr(`${n(bl.total, 0)} samples/min across the three Blender Benchmark scenes (${bl.backend}), using ${gb(bl.peak_mib)} of VRAM and ${n(bl.power_w, 0)} W on average.`, `Blender Benchmark 三个场景合计 ${n(bl.total, 0)} samples/min（${bl.backend}），峰值显存 ${gb(bl.peak_mib)}，平均功耗 ${n(bl.power_w, 0)} W。`)}</p>
          <Bars title={tr('Samples per minute by scene', '各场景每分钟采样数')} rows={['monster', 'junkshop', 'classroom'].map((k) => [k, bl[k], ''])} />
          <p className="ms-note">{tr(`Blender ${bl.version}, ${bl.precision}. Same scenes as `, `Blender ${bl.version}，${bl.precision}。与 `)}<a className="link" href="https://opendata.blender.org/" target="_blank" rel="noopener">Blender Open Data</a>{tr(', so the score can be compared with public submissions.', ' 用的是同一组场景，分数可以和公开成绩对照。')}</p>
        </div>}

        <div className="panel ms-blk" id="ms-img">
          <h3>04 · {tr(`How fast does the ${name} generate images?`, `${name} 生图多快？`)}</h3>
          {cu.length > 0 && <p className="ms-ans">{tr(`In ComfyUI, one 1024×1024 image takes ${cu.map((x) => `${n(x.sec, 1)} s with ${x.model} ${x.quant}`).join(' and ')}.`, `ComfyUI 出一张 1024×1024：${cu.map((x) => `${x.model} ${x.quant} 约 ${n(x.sec, 1)} 秒`).join('，')}。`)}</p>}
          {cu.length > 0 && <Bars title={tr('Images per minute (ComfyUI)', '每分钟出图张数（ComfyUI）')} rows={cu.map((x) => [`${x.model} ${x.quant}`, x.img_min, ''])} />}
          {cu.length > 0 && <div className="ms-tw"><table className="t ms-t"><thead><tr><th>{tr('Model', '模型')}</th><th>{tr('Precision', '精度')}</th><th>{tr('Size', '分辨率')}</th><th className="num">{tr('Steps', '步数')}</th><th>{tr('Sampler', '采样器')}</th><th className="num">{tr('Per image', '每张')}</th><th className="num">img/min</th><th className="num">{tr('Peak VRAM', '峰值显存')}</th><th className="num">{tr('Avg power', '平均功耗')}</th></tr></thead>
            <tbody>{cu.map((x, i) => <tr key={i}><td>{x.model}</td><td className="m">{x.quant}</td><td className="m">{x.res}</td><td className="num m">{x.steps}</td><td className="m">{x.sampler}</td><td className="num m"><b>{n(x.sec, 2)}</b> s</td><td className="num m">{n(x.img_min, 2)}</td><td className="num m">{gb(x.peak_mib)}</td><td className="num m">{n(x.power_w, 1)} W {d.power_suspect.comfyui && i === 0 && <Flag k="power" />}</td></tr>)}</tbody></table></div>}
          {d.power_suspect.comfyui && <p className="ms-note">{tr('Peak VRAM and power are identical for both models, so they were probably sampled once for the whole run.', '两个模型的峰值显存和功耗完全一样，可能整轮只采样了一次。')}</p>}
          <Skipped rows={d.comfyui_skipped} />
          <h4>{tr('Diffusers (PyTorch)', 'Diffusers（PyTorch）')}</h4>
          <p className="ms-note" style={{ marginTop: 0 }}>{d.diffusers.length ? '' : tr('No model finished on this card. FLUX.1-schnell could not be downloaded (the model page requires accepting its terms first); Qwen-Image ran out of memory on 16 GB.', '这张卡上没有模型跑完。FLUX.1-schnell 没能下载（模型页要求先同意协议）；Qwen-Image 在 16 GB 上爆显存。')}</p>
          <Skipped rows={d.diffusers_skipped} />
        </div>
      </div>
    </div></section>
  );
}
