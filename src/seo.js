/* Page title, description, breadcrumbs and structured data for a route — one source for the
   build-time pre-render (entry-server.jsx) and for the browser tab title (App.jsx). */
import { basePath } from './i18n.jsx';
import { G, fmt } from './data/gpus.js';
import { SC } from './data/scenarios.js';

const PAGES = {
  '/': ['GPU server selection guide for AI, streaming and rendering', '按场景选 GPU 服务器：AI、直播、渲染', 'Pick a GPU server by what you run: LLM inference, image and video generation, live streaming, rendering, vGPU desktops. Real cases, published benchmarks and plan prices.', '按你要跑的业务选 GPU 服务器：大模型推理、AI 生图和视频、直播转码、渲染、vGPU 云桌面。附真实案例、公开测试数据和套餐价格。'],
  '/workloads': ['Workloads', '工作负载', 'Start from what you want to run and see which GPUs fit.', '从你要跑的东西开始，看哪些 GPU 合适。'],
  '/gpus': ['GPU list: memory, bandwidth and workload fit', 'GPU 列表：显存、带宽和适用场景', '26 NVIDIA GPUs compared by memory, bandwidth, power, NVENC and the workloads they suit.', '26 张 NVIDIA GPU，按显存、带宽、功耗、NVENC 和适用场景对比。'],
  '/advisor': ['GPU advisor', '选卡向导', 'Answer four questions and get a recommended GPU with the reasons and GPU Mart plan prices.', '回答四个问题，得到推荐的 GPU、理由和 GPU Mart 套餐价格。'],
  '/models': ['Open models and the GPU each needs', '开源模型和所需 GPU', 'Self-hostable open models with licence and the GPU memory each needs.', '可自托管的开源模型，附许可证和所需显存。'],
  '/benchmarks': ['GPU benchmarks: LLM tokens per second', 'GPU 测试数据：大模型吞吐', 'Published vLLM and Ollama results on GPU Mart servers, by GPU and concurrency.', 'GPU Mart 服务器上公开的 vLLM 和 Ollama 测试结果，按 GPU 和并发对比。'],
  '/scenarios': ['Scenario guides', '场景方案', 'Guides by workload: what it needs, which GPU to start with, real cases and FAQs.', '按业务场景的选型指南：看重什么、从哪张卡起步、真实案例和常见问题。'],
};
export const SITE_NAME = 'DBM GPU Lab';

/* route without the base path, e.g. '/zh/scenarios/streaming' */
export function meta(route) {
  const zh = route === '/zh' || route.startsWith('/zh/'), L = (v) => (v == null ? '' : typeof v === 'object' ? (zh ? v.zh ?? v.en : v.en) : v);
  const seg = basePath(route).split('/').filter(Boolean);
  const crumbs = [[zh ? '首页' : 'Home', zh ? '/zh' : '/']];
  let title, desc, ld = [];
  if (seg[0] === 'scenarios' && seg[1] && SC(seg[1])) {
    const s = SC(seg[1]);
    title = zh ? `${L(s.name)}：GPU 服务器选型指南` : `${L(s.name)}: GPU server guide`;
    desc = L(s.tagline) + (s.kw ? ' ' + (zh ? '常见需求：' : 'Used for: ') + L(s.kw) + (zh ? '。' : '.') : '');
    crumbs.push([zh ? '场景' : 'Scenarios', zh ? '/zh/scenarios' : '/scenarios'], [L(s.name), route]);
    if (s.faq && s.faq.length) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faq.map(([q, a]) => ({ '@type': 'Question', name: L(q), acceptedAnswer: { '@type': 'Answer', text: L(a) } })) });
  } else if (seg[0] === 'gpu' && seg[1] && G(seg[1])) {
    const g = G(seg[1]);
    title = zh ? `${g.full}：规格与适用场景` : `${g.full}: specs and workload fit`;
    desc = `${L(g.introI)} ${g.vtot} GB ${g.mem}, ${fmt(g.bw)} GB/s, ${g.tdp} W.`;
    crumbs.push([zh ? 'GPU 列表' : 'GPUs', zh ? '/zh/gpus' : '/gpus'], [g.name, route]);
    ld.push({ '@context': 'https://schema.org', '@type': 'Product', name: g.full, brand: { '@type': 'Brand', name: 'NVIDIA' }, description: L(g.introI),
      additionalProperty: [['GPU memory', g.vtot + ' GB ' + g.mem], ['Memory bandwidth', fmt(g.bw) + ' GB/s'], ['Architecture', g.arch], ['Max power', g.tdp + ' W']].map(([n, v]) => ({ '@type': 'PropertyValue', name: n, value: v })) });
  } else {
    const p = PAGES['/' + (seg[0] || '')] || PAGES['/'];
    title = zh ? p[1] : p[0];
    desc = zh ? p[3] : p[2];
    if (seg[0]) crumbs.push([title, route]);
  }
  return { zh, title, full: title + ' · ' + SITE_NAME, desc, crumbs, ld };
}
