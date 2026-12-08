/* Scenario guides. Content paraphrased from GPU Mart public pages (sources on each page).
   Plan prices come from prices.json (list prices; promotions are not used). */
import { SCENARIOS2, P, usd } from './scenarios2.js';
const b = (en, zh) => ({ en, zh });
const LLM_SRC = 'https://www.gpu-mart.com/guides/self-hosted-llm';
const HOST_SRC = 'https://www.gpu-mart.com/llm-hosting';
const V_SRC = 'https://www.gpu-mart.com/gpu-virtualization';
const S_SRC = 'https://www.gpu-mart.com/gpu-for-streaming';

const FIRST = [
  {
    id: 'llm', img: 'wl-llm', wl: 'llm',
    name: b('LLM inference', '大模型推理'),
    tagline: b('Run open models on your own GPU: private, predictable cost, no per-token bill.', '在自己的 GPU 上跑开源模型：数据私有、成本可控、不按 token 计费。'),
    kw: b('Private ChatGPT-style chat, LLM API server, Ollama or vLLM hosting, RAG knowledge base, coding assistant', '私有化部署大模型、自建 ChatGPT、Ollama / vLLM 服务器、RAG 知识库、本地编程助手'),
    kpis: [['144', b('tok/s · Qwen3-8B on RTX 5090', 'tok/s · RTX 5090 跑 Qwen3-8B')], ['2,890', b('tok/s · 32 users on one RTX 5090', 'tok/s · 一张 RTX 5090 服务 32 人')], ['< 0.5 s', b('first token in a customer case', '客户案例的首 token 延迟')]],
    how: {
      flow: [[b('Weights', '模型权重'), b('Parameters × bits ÷ 8. A 14B model is ~28 GB at FP16, ~7 GB at 4-bit.', '参数量 × 位数 ÷ 8。14B 模型 FP16 约 28 GB，4-bit 约 7 GB。')], [b('KV cache', 'KV 缓存'), b('Grows with context length × users. Size for peak load, not one chat.', '随上下文长度 × 用户数增长。按高峰算，不是按一次对话算。')], [b('Headroom', '余量'), b('Keep 20–30% free for the runtime and bursts.', '留 20–30% 给运行时和突发请求。')]],
      cards: [
        [b('Bandwidth sets speed', '带宽决定速度'), b('Generating each token reads all the weights, so memory bandwidth, not TFLOPS, caps single-user speed.', '每生成一个 token 都要读一遍权重，所以单用户速度受显存带宽限制，而不是算力。')],
        [b('Precision sets size', '精度决定大小'), b('FP8 halves weight memory versus FP16; 4-bit quarters it. Blackwell runs FP8 and FP4 natively.', 'FP8 比 FP16 省一半权重显存，4-bit 省四分之三。Blackwell 原生支持 FP8 和 FP4。')],
        [b('Ollama vs vLLM', 'Ollama 还是 vLLM'), b('Ollama for testing and one user; vLLM for production APIs with many users (continuous batching).', 'Ollama 适合测试和单人使用；vLLM 适合多用户的生产 API（连续批处理）。')],
      ],
    },
    pick: {
      cols: [b('Workload', '工作'), b('GPU memory', '显存'), b('Start with', '推荐起步')],
      rows: [
        [b('7B–14B, testing', '7B–14B，测试'), '16–24 GB', ['rtx-a4000', 'rtx-pro-2000', 'rtx-pro-4000']],
        [b('14B–35B, production', '14B–35B，生产'), '24–48 GB', ['rtx-5090', 'rtx-a6000', 'rtx-pro-5000']],
        [b('RAG, agents, several models', 'RAG、智能体、多模型'), '48 GB+', ['rtx-pro-5000', 'rtx-a6000', 'a40']],
        [b('70B class, quantized', '70B 级，量化'), '48–96 GB+', ['rtx-pro-6000', 'a100-80', 'h100-pcie']],
        [b('High-concurrency API', '高并发 API'), b('80 GB+ or multi-GPU', '80 GB 以上或多卡'), ['h100-pcie', 'a100-80']],
      ],
      plans: [
        P('rtx-pro-4000', b('7B–27B with Ollama', 'Ollama 跑 7B–27B')),
        P('rtx-pro-5000', b('35B with long context', '35B 长上下文')),
        P('rtx-a6000', b('48 GB for long-running services', '48 GB，适合长期运行的服务')),
        P('rtx-pro-6000', b('Up to ~120B at 4-bit', '4-bit 最大约 120B')),
      ],
      src: HOST_SRC,
    },
    test: { kind: 'vllm' },
    cases: [
      { t: b('AI app company: private agent platform', 'AI 应用公司：私有智能体平台'), need: b('A private agent platform without per-token cloud API bills', '做私有智能体平台，不想再按 token 付云 API 的钱'), gpu: 'rtx-a6000', stack: 'vLLM · Qwen3.5-27B GPTQ-Int4', res: [b('First token < 500 ms', '首 token < 500 ms'), '40–50 tok/s', b('168 h, zero failures', '连续 168 小时零故障')], note: b('Moved off per-token cloud billing.', '从按 token 计费的云 API 迁出。') },
      { t: b('Enterprise knowledge base (RAG)', '企业知识库（RAG）'), need: b('An internal knowledge base with the LLM, embedding and reranker on one server', '企业内部知识库，大模型、向量和重排序模型放在一台服务器上'), gpu: null, stack: 'vLLM · gpt-oss-20b · Qwen3-Embedding-8B · bge-reranker · Dify', res: [b('1.5–2.5 s average answer', '平均回答 1.5–2.5 秒'), b('P99 < 3.5 s', 'P99 < 3.5 秒'), b('5–8 concurrent users', '5–8 人并发')], note: b('LLM, embedding and reranker on one server.', '大模型、向量和重排序模型放在同一台服务器。') },
      { t: b('Dev team: local coding assistant', '研发团队：本地编程助手'), need: b('A coding assistant for the team, with code that never leaves the server', '给团队用的编程助手，代码不能离开自己的服务器'), gpu: 'rtx-pro-6000', stack: 'vLLM · GLM-4.7-Flash', res: [b('1–2 s average', '平均 1–2 秒'), b('P99 < 3 s', 'P99 < 3 秒'), b('Code never leaves', '代码不出服务器')], note: null },
    ],
    faq: [
      [b('Can I run GPT-4 or Claude myself?', '能自己部署 GPT-4 或 Claude 吗？'), b('No, those are API-only. Use open models such as Qwen, Llama, GLM or DeepSeek.', '不能，它们只提供 API。可以用 Qwen、Llama、GLM、DeepSeek 等开源模型。')],
      [b('One GPU or several?', '一张卡还是多张卡？'), b('One, if the model plus KV cache fit with headroom. Go multi-GPU only when they do not.', '模型加 KV 缓存放得下并有余量，就用一张。放不下才上多卡。')],
      [b('Is self-hosting cheaper than an API?', '自己部署比 API 便宜吗？'), b('For steady, high-utilisation traffic, often yes. For a few hours a month, an API or hourly GPU is cheaper.', '流量稳定、利用率高时通常更便宜；每月只用几小时的话，API 或按小时租更划算。')],
      [b('GPU VPS or dedicated server?', 'GPU 云服务器还是独立服务器？'), b('A VPS gives you a whole GPU inside a VM and is quicker to start. A dedicated server is the whole machine.', '云服务器在虚拟机里给你一整张卡，开通快；独立服务器是整台物理机。')],
      [b('How many users per card?', '一张卡能服务多少人？'), b('It depends on model size, context length and the response time you need. Our vLLM tests cover 1, 8 and 32 concurrent requests: with Gemma-4-31B, first-token time on an H100 averaged about 5 s at 8 requests and about 71 s at 32.', '取决于模型大小、上下文长度和你能接受的响应时间。我们的 vLLM 测试覆盖 1、8、32 个并发：Gemma-4-31B 在 H100 上，8 并发时平均首 token 约 5 秒，32 并发时约 71 秒。')],
    ],
    sources: [[LLM_SRC, 'GPU Mart · Self-hosted LLM guide'], [HOST_SRC, 'GPU Mart · LLM hosting']],
  },
  {
    id: 'vgpu', img: 'wl-cad', wl: 'cad',
    name: b('GPU virtualization', 'GPU 虚拟化'),
    tagline: b('Share one GPU across several users or virtual machines, or give each one a whole card.', '让一张 GPU 给多个用户或虚拟机共用，或者每台各占一整张卡。'),
    kw: b('vGPU cloud desktops, one GPU shared by several VMs, MIG slices, GPU passthrough on Proxmox or ESXi', 'vGPU 云桌面、一张卡给多台虚拟机用、MIG 切分、Proxmox / ESXi 显卡直通'),
    kpis: [['4', b('ways to split or assign a GPU', '种切分或分配 GPU 的方式')], ['6', b('CAD workstations on one RTX A6000', '台 CAD 工作站共用一张 RTX A6000')], ['10', b('Windows VMs on one A40', '台 Windows 虚拟机共用一张 A40')]],
    how: {
      methods: [
        { k: 'vgpu', n: b('NVIDIA vGPU', 'NVIDIA vGPU'), d: b('Each VM gets a fixed slice of GPU memory; compute is time-shared.', '每台虚拟机分到固定的显存，算力分时共享。'), iso: b('Memory', '显存隔离'), lic: b('Paid NVIDIA licence', '需 NVIDIA 付费授权'), os: 'Proxmox · VMware · KVM · Hyper-V', best: b('Design teams, CAD and cloud desktops', '设计团队、CAD、云桌面') },
        { k: 'mig', n: b('MIG', 'MIG'), d: b('Hardware slices with their own memory and compute.', '硬件级切分，每份有独立的显存和算力。'), iso: b('Full hardware', '硬件完全隔离'), lic: b('No extra licence', '无需额外授权'), os: 'Linux', best: b('Several AI services or students on one card', '多个 AI 服务或学生共用一张卡') },
        { k: 'gpupv', n: b('Hyper-V GPU-PV', 'Hyper-V GPU-PV'), d: b('Windows VMs share the GPU as needed, without fixed slices.', 'Windows 虚拟机按需共享 GPU，没有固定切分。'), iso: b('None', '无隔离'), lic: b('No NVIDIA licence', '无需 NVIDIA 授权'), os: 'Windows', best: b('Budget Windows labs and light gaming', '低成本 Windows 实验室和轻度游戏') },
        { k: 'pass', n: b('Passthrough', '直通'), d: b('One VM owns one or more whole GPUs.', '一台虚拟机独占一张或多张整卡。'), iso: b('Whole GPU', '整卡独占'), lic: b('No extra licence', '无需额外授权'), os: 'KVM · Proxmox · ESXi', best: b('Training, heavy inference, one tenant per GPU', '训练、重负载推理、一卡一租户') },
      ],
    },
    pick: {
      cols: [b('You need', '你的需求'), b('Method', '方式'), b('Supported GPUs', '支持的 GPU')],
      rows: [
        [b('Several CAD / design desktops with set memory', '多台 CAD / 设计桌面，显存固定'), 'NVIDIA vGPU', ['rtx-a6000', 'a40', 'rtx-a5000']],
        [b('Isolated AI services on Linux', 'Linux 上互相隔离的 AI 服务'), 'MIG', ['rtx-pro-6000', 'rtx-pro-5000', 'a100-40', 'h100-pcie']],
        [b('Cheap Windows VMs sharing a GPU', '低成本 Windows 虚拟机共享 GPU'), 'Hyper-V GPU-PV', ['rtx-a5000', 'a40', 'rtx-a6000']],
        [b('Each VM gets whole GPUs', '每台虚拟机独占整卡'), b('Passthrough', '直通'), ['rtx-5090', 'rtx-a6000', 'rtx-a5000', 'v100']],
      ],
      plans: [
        ['rtx-pro-5000', b('GPU VPS · MIG', 'GPU 云服务器 · MIG'), usd('rtx-pro-5000'), b('24 vCPU · 56 GB RAM · 320 GB SSD', '24 vCPU · 56 GB 内存 · 320 GB SSD'), b('Up to 2 × 24 GB slices', '最多 2 份 24 GB')],
        ['rtx-a6000', b('Dedicated · vGPU', '独立服务器 · vGPU'), usd('rtx-a6000'), b('2 × 18-core Xeon · 256 GB RAM', '2 × 18 核 Xeon · 256 GB 内存'), b('6 × 8 GB design VMs in a case', '案例中 6 台 8 GB 设计虚拟机')],
        ['rtx-pro-6000', b('GPU VPS · MIG', 'GPU 云服务器 · MIG'), usd('rtx-pro-6000'), b('32 vCPU · 84 GB RAM · 400 GB SSD', '32 vCPU · 84 GB 内存 · 400 GB SSD'), b('Up to 4 × 24 GB slices', '最多 4 份 24 GB')],
      ],
      src: V_SRC,
    },
    test: {
      kind: 'list',
      items: [
        { t: b('MIG memory isolation on H100', 'H100 的 MIG 显存隔离'), gpu: 'h100-pcie', setup: 'Ubuntu 24.04 · Docker · PyTorch · 1g.10gb', res: [b('8 GB job fits its slice', '8 GB 任务正常运行'), b('12 GB job stops with out-of-memory', '12 GB 任务显存不足，被拦住'), b('Two slices compute at once', '两个切片同时计算')], note: b('A memory-allocation test, not a speed benchmark.', '这是显存分配测试，不是速度测试。') },
        { t: b('Ten Windows VMs on one A40', '一张 A40 跑 10 台 Windows 虚拟机'), gpu: 'a40', setup: 'Windows · Hyper-V GPU-PV · 8 vCPU + 12 GB RAM per VM', res: [b('10 VMs running', '10 台虚拟机同时运行'), b('~28 GB GPU memory used', '占用约 28 GB 显存'), b('24 FPS cap per VM', '每台限 24 FPS')], note: b('24 FPS is a configured cap, not a measured frame rate.', '24 FPS 是设定的上限，不是实测帧率。') },
      ],
    },
    cases: [
      { t: b('Architecture firm: six design workstations', '建筑公司：6 台设计工作站'), need: b('Six design workstations with fixed GPU memory, plus light VMs for office work', '6 台显存固定的设计工作站，外加不需要 GPU 的办公虚拟机'), gpu: 'rtx-a6000', stack: 'Proxmox VE · Windows · vGPU profile A6000-8Q', res: [b('6 VMs × 8 GB', '6 台 × 8 GB'), b('14 light VMs without GPU', '另有 14 台无 GPU 轻量虚拟机')], note: null },
      { t: b('GPU VPS platform: one GPU per tenant', 'GPU 云平台：每个租户一张卡'), need: b('Rent out whole GPUs, with each tenant choosing their own OS and driver', '把整张卡租给客户，每个租户自选系统和驱动'), gpu: null, stack: 'KVM · IOMMU + VFIO passthrough', res: [b('Each tenant picks its own OS and driver', '每个租户自选系统和驱动')], note: null },
      { t: b('Streaming team: five creator desktops', '直播团队：5 个主播桌面'), need: b('Cloud desktops for a streaming team growing from 3 to 5 creators', '直播团队从 3 个主播扩到 5 个，需要云端直播桌面'), gpu: null, stack: 'Windows · OBS · TikTok LIVE Studio · Sunshine', res: [b('From 3 to 5 creators', '从 3 个主播扩到 5 个')], note: null, link: '/scenarios/streaming' },
    ],
    faq: [
      [b('Which needs a paid licence?', '哪种方式要付授权费？'), b('Only NVIDIA vGPU. MIG, passthrough and Hyper-V GPU-PV need no extra NVIDIA licence; Windows licensing still applies.', '只有 NVIDIA vGPU 要。MIG、直通和 Hyper-V GPU-PV 不需要额外的 NVIDIA 授权，但 Windows 授权照常需要。')],
      [b('Can I split an RTX 5090 VPS into ten VMs?', '能把一台 RTX 5090 云服务器拆成 10 台虚拟机吗？'), b('Not as a VPS. Building your own VMs needs a dedicated server, and a supported card for vGPU.', '云服务器不行。自己建虚拟机需要独立服务器，做 vGPU 还要用支持的显卡。')],
      [b('Several AI services on one GPU?', '一张卡上跑多个 AI 服务？'), b('Yes. MIG gives each service an isolated slice; time-slicing works for light loads but heavy ones interfere.', '可以。MIG 给每个服务一个隔离的切片；分时共享适合轻负载，重负载会互相影响。')],
      [b('Is GPU memory pooled across cards?', '多张卡的显存会合并吗？'), b('No. Each card keeps its own memory; your software must split the work.', '不会。每张卡的显存独立，需要软件自己分配任务。')],
      [b('Can I try first?', '能先试用吗？'), b('Yes, a 24-hour free trial: order, write "24-hour free trial" in the notes, then submit a trial request.', '可以，24 小时免费试用：下单时在备注写"24-hour free trial"，然后提交试用申请。')],
    ],
    sources: [[V_SRC, 'GPU Mart · GPU virtualization']],
  },
  {
    id: 'streaming', img: 'wl-video', wl: 'video',
    name: b('Live streaming & transcoding', '直播与转码'),
    tagline: b('Cloud OBS, 24/7 restreaming and adaptive-bitrate transcoding. Check NVENC and bandwidth before raw GPU power.', '云端 OBS、7×24 转推和多码率转码。选卡先看 NVENC 和带宽，再看 GPU 算力。'),
    kw: b('Live streaming server, cloud OBS, 24/7 restreaming to YouTube or TikTok, multi-stream FFmpeg NVENC transcoding, HLS adaptive bitrate', '直播服务器、云端 OBS 推流、7×24 无人直播转推 YouTube / TikTok、FFmpeg NVENC 多路转码、HLS 多码率'),
    kpis: [['8', b('encode sessions to plan per GeForce card such as the RTX 5090', '路编码：RTX 5090 等 GeForce 卡按此规划')], ['67–76', b('fps per feed in our 10-feed RTX 5090 test (50 needed)', 'fps 每路：RTX 5090 实测 10 路（只需 50）')], ['$' + usd('rtx-5060'), b('/mo on a 24-month term · RTX 5060 GPU VPS', '/月（24 月付）· RTX 5060 云服务器')]],
    how: {
      flow: [[b('Input', '输入'), b('Live source, e.g. 1080p from OBS or a camera.', '直播源，例如 OBS 或摄像头的 1080p。')], [b('Decode · scale · encode', '解码 · 缩放 · 编码'), b('NVDEC, GPU scaling and NVENC do the heavy work.', 'NVDEC、GPU 缩放和 NVENC 承担主要负载。')], [b('Outputs', '输出'), b('One encode per rendition: 1080p, 720p, 480p…', '每个码率档一路编码：1080p、720p、480p……')]],
      cards: [
        [b('Count encodes, not inputs', '数编码路数，不是输入路数'), b('8 sources × 5 renditions = 40 encoding outputs. Each one counts.', '8 路输入 × 5 个码率档 = 40 路编码输出，每一路都要算。')],
        [b('Forwarding needs no GPU', '只转发不需要 GPU'), b('Repackaging an already-encoded stream skips decode and re-encode.', '只是重新封装已编码的流，就不用解码和重新编码。')],
        [b('Sessions vs throughput', '路数上限和吞吐量'), b('The driver caps how many encodes open; throughput caps how many keep real time. Check both.', '驱动限制能开几路编码，吞吐量决定几路能保持实时。两个都要看。')],
      ],
    },
    pick: {
      cols: [b('Workload', '工作'), b('Watch for', '重点看'), b('Start with', '推荐起步')],
      rows: [
        [b('One OBS desktop in the cloud', '云端一台 OBS 桌面'), b('NVENC, Windows, bandwidth', 'NVENC、Windows、带宽'), ['rtx-5060', 'rtx-pro-4000']],
        [b('3–5 creators on shared desktops', '3–5 个主播共享桌面'), b('6–10 encode jobs at once', '同时 6–10 路编码'), ['rtx-pro-4000', 'rtx-5090']],
        [b('24/7 channels (FFmpeg)', '7×24 频道（FFmpeg）'), b('Encode sessions per driver', '驱动的编码路数上限'), ['rtx-a5000', 'rtx-5090']],
        [b('ABR ladders, many renditions', '多码率阶梯，大量输出'), b('Total outputs, port speed', '总输出路数、端口带宽'), ['rtx-5090', 'a40', 'rtx-pro-5000']],
        [b('Browser or chart rendered, then streamed', '网页 / 图表画面渲染后推流'), b('NVENC with a current driver, CPU single-core speed', '有 NVENC 且驱动够新、CPU 单核'), ['rtx-pro-2000', 'rtx-a4000']],
        [b('Remote desktop or game streaming', '远程桌面 / 云游戏串流'), b('NVENC, CPU single-core, VRAM for each instance', 'NVENC、CPU 单核、每个实例的显存'), ['rtx-a4000', 'rtx-pro-4000']],
      ],
      /* What this workload uses: h high · m medium · l low, per sub-workload */
      profile: {
        cols: [b('OBS desktop', 'OBS 桌面'), b('24/7 restream', '7×24 转推'), b('ABR ladder', '多码率'), b('Browser to stream', '网页画面直播'), b('Remote desktop', '远程桌面串流')],
        rows: [
          [b('Has NVENC', '有没有 NVENC'), 'hhhhh'], [b('Encode session limit', 'NVENC 并发路数'), 'mhhlm'], [b('Encoder throughput', 'NVENC 编码吞吐'), 'mhhlm'],
          [b('CPU single-core', 'CPU 单核'), 'hmmhh'], [b('CPU cores', 'CPU 核数'), 'hmmmm'], [b('RAM', '内存'), 'mllmm'],
          [b('VRAM', '显存'), 'llmlm'], [b('CUDA / Tensor', 'CUDA / Tensor'), 'lllll'], [b('Outbound bandwidth', '出站带宽'), 'mhhlm'], [b('Network stability', '网络稳定性'), 'hhhhh'],
        ],
        note: b('From customer cases and NVIDIA documentation; to be calibrated with our own tests. CUDA matters only when you add AI effects.', '依据客户案例和 NVIDIA 文档整理，待我们自己的实测校准。只有加 AI 特效时才需要看 CUDA。'),
      },
      plans: [
        P('rtx-5060', b('Entry OBS / single channel', '入门 OBS / 单频道')),
        P('rtx-pro-4000', b('Several creators or channels', '多个主播或频道')),
        P('rtx-pro-5000', b('Heavy scenes, AI effects', '复杂场景、AI 特效')),
        P('rtx-5090', b('Plan on 8 feeds; 10 × 1080p50 ran in our test', '按 8 路规划；实测跑过 10 路 1080p50')),
      ],
      src: S_SRC,
    },
    test: {
      kind: 'list',
      items: [
        { t: b('Ten live TV feeds on one RTX 5090', '一张 RTX 5090 转码 10 路电视直播'), gpu: 'rtx-5090', setup: 'FFmpeg · NVENC P5 · 1080p50 · 6 Mbps', res: [b('All 10 jobs at once', '10 路同时运行'), b('67–76 fps per job', '每路 67–76 fps'), b('50 fps needed', '实时只需 50 fps')], note: b('On the original driver only 8 jobs started; a driver update fixed it. GeForce drivers limit encode sessions, so we plan and quote 8 per card.', '旧驱动只能开 8 路，更新驱动后解决。GeForce 驱动限制编码路数，所以我们按每张卡 8 路规划和报价。') },
      ],
    },
    cases: [
      { t: b('Live TV transcoding', '电视直播转码'), by: 'dbm', need: b('Transcode 10 live TV feeds at 1080p50 in real time on one server', '一台服务器实时转码 10 路 1080p50 电视直播'), gpu: 'rtx-5090', stack: 'FFmpeg · NVENC', res: [b('10 feeds, real time', '10 路实时')], note: null },
      { t: b('ABR streaming: 8 feeds × 5 renditions', '多码率直播：8 路 × 5 档'), need: b('The old encoder hit full load and stopped producing segments; 8 feeds × 5 renditions needed', '原编码服务器满载、停止输出切片，需要 8 路输入 × 5 档输出'), gpu: 'a40', stack: 'FFmpeg · origin server', res: [b('40 encode outputs', '40 路编码输出'), b('48-hour trial, 1 Gbps port', '48 小时试用，1 Gbps 端口')], note: b('Old encoder hit full load and stopped producing segments.', '原编码器满载，停止输出切片。') },
      { t: b('24/7 channels: 15 → 30', '7×24 频道：15 → 30 路'), need: b('24/7 channels that cannot stop, growing from 15–17 to 30 on a new machine', '频道 7×24 不能停，要从 15–17 路扩到 30 路并换新机器'), gpu: 'rtx-a5000', stack: 'Windows · H.264 / HEVC in · 480p30 out', res: [b('15–17 channels today', '目前 15–17 路'), b('Planning 30', '计划扩到 30 路')], note: null },
      { t: b('Creator desktops', '主播桌面'), need: b('Shared cloud desktops for 3–5 TikTok creators', '3–5 个 TikTok 主播共用的云端直播桌面'), gpu: null, stack: 'OBS · TikTok LIVE Studio · Sunshine', res: [b('6 encodes for 3 creators', '3 个主播 6 路编码'), b('10 for 5', '5 个主播 10 路')], note: b('Planning figures, not a measured test.', '规划值，不是实测。') },
    ],
    faq: [
      [b('Do I need a GPU just to forward a stream?', '只转发直播流需要 GPU 吗？'), b('Not always. Forwarding or repackaging keeps the encoded video; a GPU is needed to decode, re-encode or render.', '不一定。转发或重新封装不改编码；需要解码、重新编码或渲染时才要 GPU。')],
      [b('How many streams can one GPU handle?', '一张卡能跑几路？'), b('No single number: it depends on format, frame rate, filters, encoder settings and driver limits. Test your full output set.', '没有固定数字，取决于格式、帧率、滤镜、编码参数和驱动限制。要按完整的输出组合实测。')],
      [b('Will more GPU memory fix slow transcoding?', '显存大了转码就快吗？'), b('Only if memory is the bottleneck. Usually it is encoder throughput or the session limit.', '只有显存是瓶颈时才有用，通常卡在编码吞吐量或路数上限。')],
      [b('How much bandwidth?', '需要多少带宽？'), b('Add up every encoded bitrate leaving the server, plus audio and overhead. Count ingress separately.', '把所有流出服务器的编码码率加起来，再加音频和协议开销；入口带宽另算。')],
      [b('Does the server include a CDN?', '服务器包含 CDN 吗？'), b('No. Origin software, CDN and licences are separate.', '不包含。源站软件、CDN 和授权另算。')],
      [b('Which GPUs cannot hardware-encode?', '哪些 GPU 不能硬件编码？'), b('A100 and H100 have no NVENC. Some older entry cards lack it or need a driver too old for current FFmpeg. Check the table on the Benchmarks page before ordering.', 'A100 和 H100 没有 NVENC。部分老款入门卡没有，或者驱动太老带不动新版 FFmpeg。下单前先看测试页的 NVENC 表。')],
      [b('Is my bottleneck the GPU?', '我的瓶颈是 GPU 吗？'), b('Often not. Check outbound bandwidth first, then encode sessions and encoder load (nvidia-smi), then whether one CPU core is at 100%.', '常常不是。先看出站带宽，再看编码路数和编码器负载（nvidia-smi），最后看有没有某个 CPU 核跑满。')],
    ],
    sources: [[S_SRC, 'GPU Mart · GPU for streaming']],
  },
];

/* Guides in workload order; the first three keep their place */
const ORDER = ['llm', 'vgpu', 'streaming', 'img', 'vgen', 'speech', 'train', 'cv', 'render', 'game', 'cad', 'data', 'bio', 'robot', 'hpc'];
export const SCENARIOS = [...FIRST, ...SCENARIOS2].sort((a, c) => ORDER.indexOf(a.id) - ORDER.indexOf(c.id));
/* Workload id → its guide */
export const WL_GUIDE = { llm: 'llm', video: 'streaming', ...Object.fromEntries(SCENARIOS2.map((s) => [s.wl, s.id])) };

export const SC = (id) => SCENARIOS.find((s) => s.id === id);
